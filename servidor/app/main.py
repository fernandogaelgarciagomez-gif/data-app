"""Servidor de partituras de Data Piano (docs/06-modelo-de-datos.md, "API del servidor").

POST /omr recibe un PDF y lo pone en la cola; un solo trabajo pesado a la vez. La app consulta
GET /estado/{id} hasta que esté listo y pide GET /resultado/{id}. Los archivos se borran después de una hora.
"""

from __future__ import annotations

import os
import shutil
import tempfile
import threading
import time
import uuid
from dataclasses import dataclass, field
from pathlib import Path
from queue import Queue

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from .omr import OmrError, engine_from_env, measure_confidence
from .tuplets import fix_false_tuplets

# Un compás corregido se marca en la revisión (la app resalta los de menos de 0.7)
FIXED_CONFIDENCE = 0.6

MAX_MB = 20
MAX_PAGES = 10
KEEP_SECONDS = 3600
# Segundos estimados por página, solo para la barra de progreso
SECONDS_PER_PAGE = 60

app = FastAPI(title="Data Piano · servidor de partituras", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in os.environ.get("ALLOWED_ORIGINS", "http://localhost:5173").split(",") if origin.strip()],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

engine = engine_from_env()
work_dir = Path(os.environ.get("WORK_DIR", tempfile.gettempdir())) / "data-servidor"
work_dir.mkdir(parents=True, exist_ok=True)


@dataclass
class Task:
    id: str
    folder: Path
    pages: list[int]
    created: float = field(default_factory=time.time)
    started: float | None = None
    state: str = "en_cola"  # en_cola | procesando | listo | error
    message: str | None = None
    musicxml: str | None = None
    confidence: list[float] = field(default_factory=list)


tasks: dict[str, Task] = {}
queue: Queue[str] = Queue()
lock = threading.Lock()


def parse_pages(text: str) -> list[int]:
    """'1-3,5' → [1, 2, 3, 5]. Vacío = todas (lista vacía)."""
    pages: set[int] = set()
    for part in (item.strip() for item in text.split(",")):
        if not part:
            continue
        if "-" in part:
            start, end = (int(value) for value in part.split("-", 1))
            pages.update(range(min(start, end), max(start, end) + 1))
        else:
            pages.add(int(part))
    result = sorted(page for page in pages if page > 0)
    if len(result) > MAX_PAGES:
        raise ValueError(f"Máximo {MAX_PAGES} páginas por partitura.")
    return result


def worker() -> None:
    while True:
        task_id = queue.get()
        task = tasks.get(task_id)
        if not task:
            continue
        task.state, task.started = "procesando", time.time()
        try:
            xml = engine.read(task.folder / "partitura.pdf", task.pages, task.folder)
            # El dedo 3 leído como tresillo descuadra el compás: se corrige y el compás queda marcado para revisarlo
            xml, fixed = fix_false_tuplets(xml)
            task.musicxml = xml
            task.confidence = [min(value, FIXED_CONFIDENCE) if index in fixed else value for index, value in enumerate(measure_confidence(xml))]
            task.state = "listo"
        except OmrError as error:
            task.state, task.message = "error", str(error)
        except Exception:  # noqa: BLE001 - cualquier falla del lector se reporta igual
            task.state, task.message = "error", "El lector de partituras falló con este archivo."


def cleaner() -> None:
    while True:
        time.sleep(300)
        limit = time.time() - KEEP_SECONDS
        with lock:
            for task_id, task in list(tasks.items()):
                if task.created < limit and task.state in ("listo", "error"):
                    shutil.rmtree(task.folder, ignore_errors=True)
                    del tasks[task_id]


threading.Thread(target=worker, daemon=True).start()
threading.Thread(target=cleaner, daemon=True).start()


@app.get("/salud")
def health() -> dict:
    return {"ok": engine.available(), "audiveris": engine.version(), "motor": engine.name}


@app.post("/omr")
async def submit(archivo: UploadFile = File(...), paginas: str = Form("")) -> dict:
    data = await archivo.read()
    if len(data) > MAX_MB * 1024 * 1024:
        raise HTTPException(413, f"El archivo pesa más de {MAX_MB} MB.")
    if not data.startswith(b"%PDF"):
        raise HTTPException(400, "El archivo no es un PDF.")
    try:
        pages = parse_pages(paginas)
    except ValueError as error:
        raise HTTPException(400, str(error) if "Máximo" in str(error) else "No se entienden las páginas.") from error
    task_id = uuid.uuid4().hex
    folder = work_dir / task_id
    folder.mkdir(parents=True)
    (folder / "partitura.pdf").write_bytes(data)
    with lock:
        tasks[task_id] = Task(id=task_id, folder=folder, pages=pages)
    queue.put(task_id)
    return {"tareaId": task_id}


def get_task(task_id: str) -> Task:
    task = tasks.get(task_id)
    if not task:
        raise HTTPException(404, "No existe esa tarea (o ya se borró).")
    return task


@app.get("/estado/{task_id}")
def status(task_id: str) -> dict:
    task = get_task(task_id)
    if task.state == "listo":
        progress = 100
    elif task.state == "procesando" and task.started:
        expected = SECONDS_PER_PAGE * max(1, len(task.pages) or 1)
        progress = min(95, int((time.time() - task.started) / expected * 95))
    else:
        progress = 0
    body = {"estado": task.state, "progreso": progress}
    if task.message:
        body["mensaje"] = task.message
    return body


@app.get("/resultado/{task_id}")
def result(task_id: str) -> dict:
    task = get_task(task_id)
    if task.state != "listo" or task.musicxml is None:
        raise HTTPException(409, "La partitura todavía no está lista.")
    return {"musicxml": task.musicxml, "confianza": task.confidence}
