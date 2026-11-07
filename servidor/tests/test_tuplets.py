from xml.etree import ElementTree

from app.omr import measure_confidence
from app.tuplets import fix_false_tuplets

# divisions = 6: negra 6, corchea 3, corchea de tresillo 2, negra de tresillo 4


def note(step: str, duration: int, *, tuplet: str | None = None, chord: bool = False, voice: int = 1, fingering: str | None = None) -> str:
    # tuplet=None: nota normal; "": de tresillo sin marcas; "start", "stop" o "start+stop": con sus marcas
    modification = "<time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification>" if tuplet is not None else ""
    marks = "".join(f'<tuplet type="{kind}"/>' for kind in (tuplet or "").split("+") if kind)
    technical = f"<technical><fingering>{fingering}</fingering></technical>" if fingering else ""
    notations = f"<notations>{marks}{technical}</notations>" if marks or technical else ""
    return (
        f"<note>{'<chord/>' if chord else ''}<pitch><step>{step}</step><octave>4</octave></pitch>"
        f"<duration>{duration}</duration><voice>{voice}</voice>{modification}{notations}</note>"
    )


def score(*measures: str) -> str:
    body = "".join(
        f'<measure number="{i + 1}">'
        + ("<attributes><divisions>6</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes>" if i == 0 else "")
        + content
        + "</measure>"
        for i, content in enumerate(measures)
    )
    return f'<?xml version="1.0" encoding="UTF-8"?><score-partwise version="4.0"><part-list><score-part id="P1"/></part-list><part id="P1">{body}</part></score-partwise>'


def durations(xml: str, measure: int = 0) -> list[int]:
    root = ElementTree.fromstring(xml.encode("utf-8"))
    return [int(n.findtext("duration")) for n in root.findall("part/measure")[measure].findall("note")]


def tuplets_left(xml: str) -> int:
    return len(ElementTree.fromstring(xml.encode("utf-8")).findall(".//time-modification"))


def test_el_dedo_3_leido_como_tresillo_se_corrige_y_se_marca():
    # En el compás 2 (el primero puede ser una anacrusa corta y no se marcaría)
    xml = score(note("G", 24), note("C", 6) + note("D", 4, tuplet="start+stop") + note("E", 6) + note("F", 6), note("G", 24))
    assert measure_confidence(xml) == [1.0, 0.4, 1.0]
    fixed, measures = fix_false_tuplets(xml)
    assert measures == [1]
    assert durations(fixed, 1) == [6, 6, 6, 6]
    assert tuplets_left(fixed) == 0
    assert measure_confidence(fixed) == [1.0, 1.0, 1.0]
    assert fixed.startswith("<?xml")


def test_un_tresillo_de_verdad_no_se_toca():
    # Tres corcheas de tresillo (la del medio sin marcas) y tres negras: el compás está completo
    xml = score(note("C", 2, tuplet="start") + note("D", 2, tuplet="") + note("E", 2, tuplet="stop") + note("F", 6) * 3)
    assert fix_false_tuplets(xml) == (xml, [])


def test_solo_se_quita_el_tresillo_falso_y_se_queda_el_de_verdad():
    real = note("C", 2, tuplet="start") + note("D", 2, tuplet="") + note("E", 2, tuplet="stop")
    xml = score(real + note("F", 4, tuplet="start+stop") + note("G", 6) * 2)
    fixed, measures = fix_false_tuplets(xml)
    assert measures == [0]
    assert durations(fixed) == [2, 2, 2, 6, 6, 6]
    assert tuplets_left(fixed) == 3


def test_con_dos_voces_corrige_la_que_se_quedo_corta_y_ajusta_el_regreso():
    voice_1 = note("C", 6) + note("D", 4, tuplet="start+stop") + note("E", 6) + note("F", 6)
    voice_2 = note("C", 24, voice=2)
    xml = score(voice_1 + "<backup><duration>22</duration></backup>" + voice_2)
    fixed, measures = fix_false_tuplets(xml)
    assert measures == [0]
    assert durations(fixed) == [6, 6, 6, 6, 24]
    assert ElementTree.fromstring(fixed.encode("utf-8")).findtext(".//backup/duration") == "24"


def test_un_acorde_de_tresillo_falso_se_corrige_entero():
    xml = score(note("C", 4, tuplet="start+stop") + note("E", 4, tuplet="start+stop", chord=True) + note("G", 6) * 3)
    fixed, measures = fix_false_tuplets(xml)
    assert measures == [0]
    assert durations(fixed) == [6, 6, 6, 6, 6]


def test_si_quitar_el_tresillo_no_completa_el_compas_no_se_cambia():
    # Falta una negra entera: no es culpa del tresillo
    xml = score(note("C", 4, tuplet="start+stop") + note("D", 6))
    assert fix_false_tuplets(xml) == (xml, [])


def test_la_digitacion_se_conserva():
    xml = score(note("C", 6) + note("D", 4, tuplet="start+stop", fingering="3") + note("E", 6) * 2)
    fixed, _ = fix_false_tuplets(xml)
    root = ElementTree.fromstring(fixed.encode("utf-8"))
    assert root.findtext(".//fingering") == "3"
    assert root.find(".//tuplet") is None
