"""Tresillos falsos: Audiveris lee a veces el dedo 3 de la digitación como un tresillo (docs/10-pruebas.md).

La nota marcada queda con una `time-modification` 3:2 y dura dos tercios de lo que dice su figura, así que su
voz se queda corta y el compás ya no suma lo que pide su fracción. Un tresillo de verdad deja la voz completa.
Por eso solo se tocan las voces que se quedan cortas: se prueba quitar sus tresillos (un grupo, luego dos… y al
final todos) y se acepta el cambio si con eso la voz llega justo al final del compás. Los compases corregidos se
devuelven para marcarlos en la revisión.
"""

from __future__ import annotations

from dataclasses import dataclass
from fractions import Fraction
from itertools import combinations
from xml.etree import ElementTree

# Más grupos que esto en una voz: no se prueban todas las combinaciones, solo quitarlos todos
MAX_GROUPS = 6

Element = ElementTree.Element


@dataclass
class _Note:
    element: Element
    duration: int
    actual: int
    normal: int
    chord: bool


def _duration(element: Element) -> int:
    return int(element.findtext("duration") or 0)


def _tuplet_groups(notes: list[Element]) -> list[list[_Note]]:
    """Notas con tresillo (o cualquier grupo irregular), agrupadas por sus marcas de inicio y fin.
    Una nota con `time-modification` sin marca de inicio forma su propio grupo."""
    groups: list[list[_Note]] = []
    current: list[_Note] | None = None
    started = False  # el grupo abierto empezó con una marca "start" y espera su "stop"
    previous_in_tuplet = False
    for element in notes:
        modification = element.find("time-modification")
        if modification is None:
            previous_in_tuplet = False
            continue
        note = _Note(
            element=element,
            duration=_duration(element),
            actual=int(modification.findtext("actual-notes") or 1),
            normal=int(modification.findtext("normal-notes") or 1),
            chord=element.find("chord") is not None,
        )
        types = [tuplet.get("type") for tuplet in element.findall("notations/tuplet")]
        if note.chord and previous_in_tuplet:
            groups[-1].append(note)  # otra nota del mismo acorde: va con su grupo
            continue
        previous_in_tuplet = True
        if current is None:
            current = [note]
            groups.append(current)
            started = "start" in types
        else:
            current.append(note)
        if "stop" in types or not started:
            current = None
    return groups


def _restored(groups: list[list[_Note]]) -> dict[int, int] | None:
    """Duración que tendría cada nota sin el tresillo; None si no da un número entero de divisiones."""
    durations: dict[int, int] = {}
    for group in groups:
        for note in group:
            value = Fraction(note.duration * note.actual, note.normal)
            if value.denominator != 1:
                return None
            durations[id(note.element)] = int(value)
    return durations


def _growth(groups: list[list[_Note]], durations: dict[int, int]) -> int:
    """Cuánto avanza de más la voz (en divisiones): las notas de acorde no cuentan, suenan con la anterior."""
    return sum(durations[id(note.element)] - note.duration for group in groups for note in group if not note.chord)


def _remove_tuplet(element: Element, duration: int) -> None:
    element.find("duration").text = str(duration)
    modification = element.find("time-modification")
    if modification is not None:
        element.remove(modification)
    notations = element.find("notations")
    if notations is not None:
        for tuplet in notations.findall("tuplet"):
            notations.remove(tuplet)
        if len(notations) == 0:
            element.remove(notations)


def _fix_measure(measure: Element, divisions: int, expected: Fraction) -> bool:
    """Corrige cada voz del compás (los tramos entre un <backup> y otro). True si cambió algo."""
    voices: list[tuple[list[Element], Element | None]] = []
    current: list[Element] = []
    for child in measure:
        if child.tag == "backup":
            voices.append((current, child))
            current = []
        else:
            current.append(child)
    voices.append((current, None))

    changed = False
    position = 0  # en divisiones, dónde empieza la voz
    for elements, backup in voices:
        advance = sum(_duration(child) for child in elements if child.tag == "forward" or (child.tag == "note" and child.find("chord") is None))
        end = position + advance
        position = end - (_duration(backup) if backup is not None else 0)
        missing = expected * divisions - end
        if missing <= 0 or missing.denominator != 1:
            continue
        groups = _tuplet_groups([child for child in elements if child.tag == "note"])
        if not groups:
            continue
        candidates = [list(combo) for size in range(1, min(len(groups), MAX_GROUPS) + 1) for combo in combinations(groups, size)]
        if len(groups) > MAX_GROUPS:
            candidates.append(groups)
        for candidate in candidates:
            durations = _restored(candidate)
            if durations is None or _growth(candidate, durations) != missing:
                continue
            for group in candidate:
                for note in group:
                    _remove_tuplet(note.element, durations[id(note.element)])
            # La voz siguiente debe seguir empezando en el mismo lugar
            if backup is not None:
                backup.find("duration").text = str(_duration(backup) + int(missing))
            changed = True
            break
    return changed


def fix_false_tuplets(xml: str) -> tuple[str, list[int]]:
    """Quita los tresillos que dejan corta su voz. Devuelve el MusicXML y los índices (desde 0) de los compases
    corregidos, en cualquier parte."""
    root = ElementTree.fromstring(xml.encode("utf-8"))
    fixed: set[int] = set()
    for part in root.findall("part"):
        divisions = 1
        expected: Fraction | None = None
        for index, measure in enumerate(part.findall("measure")):
            for attributes in measure.findall("attributes"):
                if attributes.findtext("divisions"):
                    divisions = int(attributes.findtext("divisions"))
                beats, beat_type = attributes.findtext("time/beats"), attributes.findtext("time/beat-type")
                if beats and beat_type:
                    expected = Fraction(int(beats) * 4, int(beat_type))
            if expected is not None and _fix_measure(measure, divisions, expected):
                fixed.add(index)
    if not fixed:
        return xml, []
    declaration = '<?xml version="1.0" encoding="UTF-8"?>\n' if xml.lstrip().startswith("<?xml") else ""
    return declaration + ElementTree.tostring(root, encoding="unicode"), sorted(fixed)
