import os
import time

os.environ["OMR_ENGINE"] = "fake"

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app, parse_pages  # noqa: E402
from app.omr import FAKE_SCORE, AudiverisEngine, measure_confidence  # noqa: E402

client = TestClient(app)
PDF = b"%PDF-1.4\n% partitura de prueba\n"


def wait_ready(task_id: str) -> dict:
    for _ in range(50):
        status = client.get(f"/estado/{task_id}").json()
        if status["estado"] in ("listo", "error"):
            return status
        time.sleep(0.05)
    raise AssertionError("la tarea no terminó")


def test_salud():
    assert client.get("/salud").json() == {"ok": True, "audiveris": None, "motor": "prueba"}


def test_flujo_completo():
    response = client.post("/omr", files={"archivo": ("partitura.pdf", PDF, "application/pdf")}, data={"paginas": "1-2"})
    assert response.status_code == 200
    task_id = response.json()["tareaId"]
    assert wait_ready(task_id) == {"estado": "listo", "progreso": 100}
    result = client.get(f"/resultado/{task_id}").json()
    assert result["musicxml"].startswith("<?xml")
    # El compás 2 suma 3 tiempos en un 4/4: baja confianza
    assert result["confianza"] == [1.0, 0.4, 1.0]


def test_rechaza_lo_que_no_es_pdf_y_demasiadas_paginas():
    assert client.post("/omr", files={"archivo": ("a.pdf", b"hola", "application/pdf")}).status_code == 400
    response = client.post("/omr", files={"archivo": ("a.pdf", PDF, "application/pdf")}, data={"paginas": "1-11"})
    assert response.status_code == 400
    assert "Máximo" in response.json()["detail"]


def test_tarea_inexistente():
    assert client.get("/estado/nada").status_code == 404
    assert client.get("/resultado/nada").status_code == 404


def test_paginas():
    assert parse_pages("1-3, 5") == [1, 2, 3, 5]
    assert parse_pages("") == []


def test_confianza():
    assert measure_confidence(FAKE_SCORE) == [1.0, 0.4, 1.0]


def test_audiveris_recibe_el_pdf_separado_de_las_paginas(monkeypatch, tmp_path):
    calls = []

    def fake_run(args, **_kwargs):
        calls.append(args)
        (tmp_path / "salida" / "partitura.musicxml").write_text(FAKE_SCORE, encoding="utf-8")

    monkeypatch.setattr("app.omr.subprocess.run", fake_run)
    pdf = tmp_path / "partitura.pdf"
    assert AudiverisEngine("audiveris").read(pdf, [1, 3], tmp_path) == FAKE_SCORE
    assert calls[0][-4:] == ["-sheets", "1 3", "--", str(pdf)]


def test_el_resultado_trae_corregido_el_tresillo_falso_y_su_compas_marcado(monkeypatch):
    from app import main
    from tests.test_tuplets import note, score

    xml = score(note("G", 24), note("C", 6) + note("D", 4, tuplet="start+stop") + note("E", 6) + note("F", 6))
    monkeypatch.setattr(main.engine, "read", lambda pdf, pages, folder: xml)
    task_id = client.post("/omr", files={"archivo": ("partitura.pdf", PDF, "application/pdf")}).json()["tareaId"]
    assert wait_ready(task_id)["estado"] == "listo"
    result = client.get(f"/resultado/{task_id}").json()
    assert "time-modification" not in result["musicxml"]
    assert result["confianza"] == [1.0, main.FIXED_CONFIDENCE]
