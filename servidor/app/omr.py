"""Lectura de partituras (OMR) con Audiveris, y un motor de prueba para desarrollar sin instalarlo."""

from __future__ import annotations

import os
import shutil
import subprocess
import zipfile
from fractions import Fraction
from pathlib import Path
from xml.etree import ElementTree

TIMEOUT_SECONDS = 15 * 60


class OmrError(Exception):
    """Falla con un mensaje que se puede mostrar al alumno."""


class AudiverisEngine:
    name = "audiveris"

    def __init__(self, command: str) -> None:
        self.command = command

    def available(self) -> bool:
        return shutil.which(self.command) is not None or Path(self.command).exists()

    def version(self) -> str | None:
        return os.environ.get("AUDIVERIS_VERSION")

    def read(self, pdf: Path, pages: list[int], folder: Path) -> str:
        output = folder / "salida"
        output.mkdir(exist_ok=True)
        args = [self.command, "-batch", "-export", "-output", str(output)]
        if pages:
            args += ["-sheets", " ".join(str(page) for page in pages)]
        # Sin "--", -sheets toma también la ruta del PDF como si fuera un número de página
        args += ["--", str(pdf)]
        try:
            subprocess.run(args, check=True, capture_output=True, timeout=TIMEOUT_SECONDS)
        except subprocess.TimeoutExpired as error:
            raise OmrError("La partitura tardó demasiado en leerse. Prueba con menos páginas.") from error
        except subprocess.CalledProcessError as error:
            print(f"Audiveris terminó con {error.returncode}: {error.stdout[-2000:]!r} {error.stderr[-2000:]!r}", flush=True)
            raise OmrError("Audiveris no pudo leer el PDF. Revisa que sea una partitura clara.") from error
        exported = sorted(output.rglob("*.mxl")) + sorted(output.rglob("*.musicxml"))
        if not exported:
            raise OmrError("No se encontraron notas en el PDF.")
        return read_musicxml(exported[0])


class FakeEngine:
    """Devuelve siempre la misma partitura: para probar la app y el servidor sin Audiveris."""

    name = "prueba"

    def available(self) -> bool:
        return True

    def version(self) -> str | None:
        return None

    def read(self, pdf: Path, pages: list[int], folder: Path) -> str:
        return FAKE_SCORE


def engine_from_env() -> AudiverisEngine | FakeEngine:
    if os.environ.get("OMR_ENGINE", "audiveris") == "fake":
        return FakeEngine()
    return AudiverisEngine(os.environ.get("AUDIVERIS_CMD", "audiveris"))


def read_musicxml(path: Path) -> str:
    """Lee un .musicxml, o el MusicXML de dentro de un .mxl (el que indica META-INF/container.xml)."""
    if path.suffix.lower() != ".mxl":
        return path.read_text(encoding="utf-8")
    with zipfile.ZipFile(path) as archive:
        names = archive.namelist()
        target = None
        if "META-INF/container.xml" in names:
            container = ElementTree.fromstring(archive.read("META-INF/container.xml"))
            rootfile = container.find(".//rootfile")
            target = rootfile.get("full-path") if rootfile is not None else None
        target = target or next((name for name in names if not name.startswith("META-INF/") and name.endswith((".xml", ".musicxml"))), None)
        if not target:
            raise OmrError("El resultado de Audiveris no trae MusicXML.")
        return archive.read(target).decode("utf-8")


def measure_confidence(xml: str) -> list[float]:
    """Confianza por compás (0–1). Audiveris no la reporta, así que se estima: un compás cuya duración
    no coincide con el compás de la pieza probablemente tiene notas mal leídas (0.4); si coincide, 1.
    El primero y el último pueden ser incompletos (anacrusa): en ellos solo se baja si se pasan."""
    root = ElementTree.fromstring(xml.encode("utf-8") if xml.startswith("<?xml") else xml)
    part = root.find("part")
    if part is None:
        return []
    divisions = 1
    expected: Fraction | None = None
    measures = part.findall("measure")
    confidence: list[float] = []
    for index, measure in enumerate(measures):
        for attributes in measure.findall("attributes"):
            if attributes.findtext("divisions"):
                divisions = int(attributes.findtext("divisions"))
            beats, beat_type = attributes.findtext("time/beats"), attributes.findtext("time/beat-type")
            if beats and beat_type:
                expected = Fraction(int(beats) * 4, int(beat_type))
        # La voz más larga del compás, en negras
        longest = Fraction(0)
        position = Fraction(0)
        for child in measure:
            duration = Fraction(int(child.findtext("duration") or 0), divisions)
            if child.tag == "backup":
                position -= duration
            elif child.tag == "forward":
                position += duration
            elif child.tag == "note" and child.find("chord") is None:
                position += duration
            longest = max(longest, position)
        if expected is None:
            confidence.append(1.0)
        elif longest == expected:
            confidence.append(1.0)
        elif index in (0, len(measures) - 1) and longest < expected:
            confidence.append(1.0)
        else:
            confidence.append(0.4)
    return confidence


FAKE_SCORE = """<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0">
  <work><work-title>Partitura de prueba del servidor</work-title></work>
  <part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list>
  <part id="P1">
    <measure number="1">
      <attributes><divisions>1</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>
      <note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration><type>quarter</type></note>
      <note><pitch><step>D</step><octave>4</octave></pitch><duration>1</duration><type>quarter</type></note>
      <note><pitch><step>E</step><octave>4</octave></pitch><duration>1</duration><type>quarter</type></note>
      <note><pitch><step>F</step><octave>4</octave></pitch><duration>1</duration><type>quarter</type></note>
    </measure>
    <measure number="2">
      <note><pitch><step>G</step><octave>4</octave></pitch><duration>2</duration><type>half</type></note>
      <note><pitch><step>E</step><octave>4</octave></pitch><duration>1</duration><type>quarter</type></note>
    </measure>
    <measure number="3">
      <note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>whole</type></note>
    </measure>
  </part>
</score-partwise>
"""
