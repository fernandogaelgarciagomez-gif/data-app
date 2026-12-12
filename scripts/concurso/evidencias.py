"""Hojas de evidencias para recortar y pegar en la bitácora (libro florete, forma francesa).

Uso, desde la raíz del proyecto:
    python -X utf8 scripts/concurso/evidencias.py
    node scripts/concurso/evidencias_pdf.mjs

Lee las imágenes de bitacora/evidencias/ (capturas de la app tomadas de la versión de cada día,
reconstruida con el historial de Git) y de bitacora/graficas/, y escribe
bitacora/evidencias/evidencias.html. El segundo comando lo imprime en
bitacora/Evidencias_para_pegar_Data_Piano.pdf (hojas carta, a color).
"""
import html
import re
import subprocess
import zipfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
EV = RAIZ / 'bitacora' / 'evidencias'
GR = RAIZ / 'bitacora' / 'graficas'

CH, MED, GRANDE, VERT = 6.0, 9.0, 11.0, 5.0  # anchos en cm


def esc(t):
    return html.escape(t, quote=False)


def img(ruta, ancho, fecha, entrada, que, origen=''):
    rel = Path(ruta).relative_to(EV.parent).as_posix()
    return dict(tipo='img', src='../' + rel, ancho=ancho, fecha=fecha, entrada=entrada, que=que, origen=origen)


def texto(contenido, ancho, fecha, entrada, que, origen='', oscuro=False):
    return dict(tipo='texto', html=contenido, ancho=ancho, fecha=fecha, entrada=entrada, que=que, origen=origen, oscuro=oscuro)


def git(*args):
    return subprocess.run(['git', *args], cwd=RAIZ, capture_output=True, text=True, encoding='utf-8').stdout


def docx_parrafos(contenido_docx):
    x = contenido_docx.decode('utf-8')
    return [''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', p)) for p in re.findall(r'<w:p[ >].*?</w:p>', x, re.S)]


def tabla(filas, cabeza=None, clase=''):
    h = f'<table class="{clase}">'
    if cabeza:
        h += '<tr>' + ''.join(f'<th>{esc(c)}</th>' for c in cabeza) + '</tr>'
    for f in filas:
        h += '<tr>' + ''.join(f'<td>{esc(c)}</td>' for c in f) + '</tr>'
    return h + '</table>'


# ---------- contenidos de texto, sacados del proyecto ----------

decisiones = [l.split('|')[2].strip().replace('**', '').replace('*', '')
              for l in git('show', '9a7f95b:docs/14-decisiones.md').splitlines() if l.startswith('| 2026-10-28')]
dec_html = '<ol class="dos">' + ''.join(f'<li>{esc(d)}</li>' for d in decisiones) + '</ol>'

indice = [l.split('|')[1:3] for l in git('show', '9a7f95b:docs/README.md').splitlines() if l.startswith('| `')]
ind_html = tabla([(a.strip().strip('`'), b.strip()) for a, b in indice], ('Archivo', 'Contenido'), 'mini')

tabla7 = [
    ('Reconocimiento en Windows 11', 'Sí, como «Digital Keyboard»; no requiere instalar nada'),
    ('Puertos en el navegador', 'Una entrada y una salida, ambas conectadas'),
    ('Fabricante reportado', '«Microsoft Corporation», no «Yamaha»'),
    ('Canal de las teclas', 'Canal 1 en todas las notas'),
    ('Fuerza registrada', 'Entre 30 y 124, de un máximo de 127'),
    ('Notas casi simultáneas', 'Llegaron todas, con 1 a 5 ms de separación'),
    ('Do central', 'Llega como nota 60'),
    ('Acompañamiento automático', 'Sí se envía por USB, en los canales 9 y 10'),
    ('Navegadores', 'Funciona en Chrome y en Brave'),
]
t7_html = '<p class="tit">Tabla 7. Prueba de conexión del teclado (28 de octubre de 2026)</p>' + tabla(tabla7, ('Aspecto', 'Resultado'))

pdf_html = ('<p class="tit">Lectura real de PDF con Audiveris 5.11.0 (2 de noviembre de 2026)</p>' + tabla([
    ('Partituras leídas', '4, de una página, en PDF digital (LilyPond)'),
    ('Notas en total', '169'),
    ('Tiempo por página', '15 a 18 segundos, en Docker'),
    ('Aciertos en altura', '100 %'),
    ('Aciertos en altura y figura', '92.9 % (el dedo 3 se leyó como tresillo)'),
    ('Sin digitación', '100 % en las dos partituras afectadas'),
], ('Indicador', 'Resultado')))

lineas = [l for l in (EV / 'pruebas_2nov.txt').read_text(encoding='utf-8').splitlines()
          if l.strip() and not l.startswith('[WebServer]')]
e2e_html = '<pre>' + esc('$ pnpm exec playwright test\n' + '\n'.join(lineas)) + '</pre>'

comentarios = ['Va en bibliografía', 'Falta la pregunta inicial', 'Quitar las palabras, se tienen que ver como un texto uniforme',
               'Va al principio del texto', 'Quitar palabra y dejar como párrafos continuos', 'Colocar un salto de página por título',
               'Ampliar la información, debido a que es escasa la explicación', 'Ampliar la información para alcanzar las 3 hojas',
               'Falta el cronograma de actividades', 'Ajustar a 4 hojas', '¿Cuál es la propuesta de valor?',
               'No me dices por qué el usuario se alegraría con este software', 'Explica la tabla según los beneficios hacia el usuario',
               'Explica de otra forma', '¿De qué teclado hablas?', 'Colocar los costos', 'Corrige el texto, quita sin fines de lucro',
               'Corrige el párrafo completo', 'Costo bajo o mínimo',
               '¿Cómo se protege la metodología de enseñanza del sistema? ¿Cuál es el método?', 'Quitar anexos']
com_html = '<p class="tit">Los 21 comentarios del asesor en la revisión 1 del informe</p><ol class="dos">' + ''.join(
    f'<li>«{esc(c)}»</li>' for c in comentarios) + '</ol>'

med_html = '<p class="tit">Medición de Video a partitura con videos reales (11 de noviembre de 2026)</p>' + tabla([
    ('Videos nuevos probados', '13'),
    ('Tempo correcto', '78 de 86 videos (antes, 73)'),
    ('Lectura de respaldo', 'Ya no inventa notas: acierta entre 71.6 y 91 %'),
], ('Indicador', 'Resultado'))

log = git('log', '--reverse', '--date=format:%d/%m %H:%M', '--format=%h|%ad|%s', 'a98880d').splitlines()
log_html = '<pre class="log">' + esc('$ git log  (repositorio en GitHub)\n' + '\n'.join(
    f'{h} {d}  {s[:74] + ("…" if len(s) > 74 else "")}' for h, d, s in (l.split('|', 2) for l in log))) + '</pre>'

pars = docx_parrafos(zipfile.ZipFile(__import__('io').BytesIO(
    subprocess.run(['git', 'show', 'b277be1:Proyecto_final_Data.docx'], cwd=RAIZ, capture_output=True).stdout)).read('word/document.xml'))
i = next(k for k, p in enumerate(pars) if p.startswith('Referencias'))
refs = [p.replace('&amp;', '&') for p in pars[i + 1:] if p.strip()]
ref_html = '<p class="tit">Referencias del informe, de 2023 en adelante (28 de noviembre de 2026)</p>' + ''.join(
    f'<p class="ref">{esc(r)}</p>' for r in refs)

demo_html = ('<p class="tit">La demostración en 4 pasos (ensayada el 6 de diciembre de 2026)</p><ol>'
             '<li><b>Conectar:</b> cable USB del teclado y aparece CONECTADO en verde.</li>'
             '<li><b>Video a partitura:</b> enseñar cómo se elige el video y abrir la canción ya importada en Mis canciones.</li>'
             '<li><b>A mi ritmo:</b> tocarla con las notas que caen y fallar una nota a propósito para que salga la pista.</li>'
             '<li><b>Con el pulso:</b> tocarla con metrónomo y enseñar precisión, estrellas y el mapa de compases.</li>'
             '</ol><p>La app se sirve desde la laptop, sin internet. Plan B: tocar con las teclas A S D F… de la laptop.</p>')

expo_html = ('<p class="tit">Exposición en el salón (martes 8 de diciembre de 2026)</p>' + tabla([
    ('Grupo', '5D, materia de Desarrollo web'),
    ('Duración', 'Una hora y media'),
    ('Qué se presentó', 'Por qué se hizo la app, cómo funciona con el teclado, lecciones, canciones, metrónomo y demostración en vivo'),
    ('Usuarios', 'Cinco compañeros probaron lecciones de la Unidad 1 y las cinco las aprobaron'),
    ('Problemas', 'Algunos detalles del internet del salón; no detuvieron la demostración'),
], ('Dato', 'Resultado')) + '<p class="tit" style="margin-top:2mm">Quién probó qué lección (llénalo a mano)</p>'
    + tabla([('', '', '')] * 5, ('Compañero', 'Lección', '¿La aprobó?'), 'renglones'))

# ---------- las evidencias, en el orden del guion ----------

E = EV
D = [
    ('Al inicio del libro', [
        img(GR / 'linea_de_tiempo.png', GRANDE, 'Primeras hojas', 'Figura 2', 'Los días más importantes del proyecto'),
        img(GR / 'ciclo_de_trabajo.png', MED, 'Primeras hojas', 'Figura 1', 'Lo que hago en cada sesión de trabajo'),
    ]),
    ('Miércoles 28 de octubre', [
        texto(dec_html, GRANDE, '28 oct', 'Cambié de idea (16:00)', 'Las decisiones del día', 'docs/14-decisiones.md del primer commit'),
        texto(ind_html, MED, '28 oct', 'Escribí todo antes de programar (17:30)', 'Índice de la documentación', 'docs/README.md del primer commit'),
        texto(t7_html, MED, '28 oct', 'La prueba que más me preocupaba (19:30)', 'Tabla 7 del informe'),
    ]),
    ('Jueves 29 de octubre', [
        img(E / '1029a_mi_teclado.jpg', CH, '29 oct', 'Los cimientos (7:50)', 'Mi teclado', 'versión 9a7f95b'),
        img(E / '1029b_inicio.jpg', CH, '29 oct', 'No me gustó cómo se veía (8:00)', 'Inicio rediseñado en morado', 'versión fcbe4ab'),
        img(E / '1029c_tocar_libre.jpg', CH, '29 oct', 'Ver lo que toco en un pentagrama (8:22)', 'Tocar libre', 'versión 4b07978'),
        img(E / '1029d_modo_espera.jpg', CH, '29 oct', 'La app aprende a calificar (8:35)', 'Oda a la alegría en modo espera', 'versión 4401820'),
        img(E / '1029e_unidad3.jpg', CH, '29 oct', 'Unidades 3, 4 y 5 (9:03)', 'Partitura de la Unidad 3', 'versión c4f9c98'),
        img(E / '1029f_resultado_tiempo.jpg', MED, '29 oct', 'Metrónomo y modo tiempo (16:39)', 'Resultado del modo tiempo con el mapa de compases', 'versión 116ad58'),
        img(E / '1029g_calibracion.jpg', CH, '29 oct', 'Medir el retraso (16:42)', 'Calibración de latencia', 'versión d3674d5'),
        img(E / '1029h_ruta_lecciones.jpg', CH, '29 oct', 'Lecciones con Bit (17:37)', 'Ruta de lecciones', 'versión 9fb2841'),
        img(E / '1029i_progreso.jpg', CH, '29 oct', 'Lecciones con Bit (17:37)', 'Progreso', 'versión 9fb2841'),
        img(E / '1029j_tus_partituras.jpg', CH, '29 oct', 'Traer tus propias partituras (18:45)', 'Tus partituras', 'versión 2bddab5'),
        img(GR / 'arquitectura.png', MED, '29 oct', 'Cómo terminó el día (19:05)', 'Figura 3. Cómo se conectan las partes'),
    ]),
    ('Sábado 31 de octubre', [
        img(E / '1031a_herramientas.jpg', CH, '31 oct', 'Herramientas y MP3 a piano (8:30)', 'Herramientas', 'versión 170ca4b'),
        img(E / '1031b_metronomo.jpg', CH, '31 oct', 'El metrónomo se merecía su lugar (8:59)', 'Metrónomo', 'versión 87b9412'),
        img(E / '1031c_componer.jpg', CH, '31 oct', 'Componer mis propias piezas (9:37)', 'Componer', 'versión 123cffb'),
        img(E / '1031d_sin_internet.jpg', CH, '31 oct', 'Que funcione sin internet (10:01)', 'Ajustes → Sin internet', 'versión a89135c'),
        img(E / '1031e_bit_leccion.jpg', CH, '31 oct', 'Bit cobra vida (15:39)', 'Bit en la lección 1.1', 'versión 10308cd'),
    ]),
    ('Domingo 1 y lunes 2 de noviembre', [
        img(E / '1101_imagenes_lecciones.jpg', MED, '1 nov', 'Pulir (11:05)', 'Dos imágenes de las lecciones', 'versión 6023519'),
        img(E / '1102a_publicada.jpg', CH, '2 nov', '¡Publicada! (11:12)', 'Inicio de la versión publicada en Vercel', 'versión 66b83eb'),
        texto(pdf_html, MED, '2 nov', 'Leer un PDF de verdad (12:13)', 'Resultados de la lectura de PDF'),
        texto(e2e_html, GRANDE, '2 nov', 'Que la computadora pruebe sola (13:01)', 'Las pruebas de interfaz corriendo',
              'salida real de Playwright en la versión 3271ea6', oscuro=True),
    ]),
    ('Del 4 al 8 de noviembre', [
        img(E / '1104_notas_que_caen.jpg', MED, '4 nov', 'Las notas caen sobre el teclado (13:48)', 'Notas que caen', 'versión 583dfa8'),
        img(E / '1105_leccion_automatica.jpg', CH, '5 nov', 'La lección automática (17:45)', 'Lección automática', 'versión 9837818'),
        img(E / '1107_video_a_partitura.jpg', CH, '7 nov', 'La app aprende a leer videos (14:44)', 'Video a partitura', 'versión 28c9f17'),
        img(GR / 'video_acierto.png', MED, '8 nov', '¿Qué tan bien lee? (10:00)', 'Figura 5. Acierto del lector de video'),
        img(GR / 'flujo_cancion.png', MED, '8 nov', 'Figura 4', 'De dónde puede salir una canción'),
    ]),
    ('Martes 10 y miércoles 11 de noviembre', [
        texto(com_html, GRANDE, '10 nov', 'Los 21 comentarios (16:00)', 'Comentarios del asesor',
              'revision/Proyecto_final_Data_revision_profesor_v1.docx'),
        texto(med_html, MED, '11 nov', 'El lector de video sale a la calle (8:28)', 'La medición del día'),
    ]),
    ('Viernes 13 al domingo 15 de noviembre', [
        img(E / '1114a_mi_pasada.jpg', MED, '14 nov', 'Escalas, ritmo y escucharme (8:33)', 'Resultado con «Mi pasada» sonando', 'versión 995ec9a'),
        img(E / '1114b_practica_de_hoy.jpg', CH, '14 nov', 'La Práctica de hoy (9:10)', 'Inicio con la Práctica de hoy', 'versión 4bef3f6'),
        img(E / '1114c_informe_p1.jpg', VERT, '14 nov', 'Rumbo al concurso (14:14)', 'Primera hoja del informe', 'versión 7468f29'),
        img(E / '1114d_manual_portada.jpg', VERT, '14 nov', 'Rumbo al concurso (14:14)', 'Portada del manual de usuario', 'versión 7468f29'),
        img(E / '1114e_cartel.jpg', MED, '15 nov', 'Rumbo al concurso', 'El cartel, reducido', 'versión 2d303c4'),
        img(GR / 'linea_de_tiempo.png', MED, '15 nov', 'Juntar la historia (8:00)', 'Línea de tiempo'),
    ]),
    ('Sábado 21 de noviembre', [
        texto(log_html, GRANDE, '21 nov', 'Laptop nueva (10:30)', 'Historial de cambios en GitHub', 'git log hasta el commit a98880d', oscuro=True),
        img(GR / 'pestanas.png', MED, '21 nov', 'Menos pestañas, más claridad (12:31)', 'Figura 6. Cómo cambió la barra de pestañas'),
        img(E / '1121a_panel_lateral.jpg', CH, '21 nov', 'Notas que se pueden leer (13:00)', 'Una canción con el panel lateral', 'versión e4e75c6'),
        img(E / '1121_01-inicio.jpg', CH, '21 nov', 'Adiós al scroll (13:42)', 'Inicio completo en una pantalla', 'captura de los manuales, f40f209'),
        img(E / '1121_02-lecciones.jpg', CH, '21 nov', 'Adiós al scroll (13:42)', 'Lecciones completo en una pantalla', 'captura de los manuales, f40f209'),
        img(E / '1121_10-metronomo.jpg', CH, '21 nov', 'Adiós al scroll (13:42)', 'Metrónomo completo en una pantalla', 'captura de los manuales, f40f209'),
    ]),
    ('Miércoles 25 y sábado 28 de noviembre', [
        img(GR / 'cambios_por_dia.png', MED, '25 nov', 'Reescribí el guion (18:57)', 'Figura 7. Cambios guardados en Git cada día'),
        img(GR / 'pruebas.png', MED, '25 nov', 'Reescribí el guion (18:57)', 'Figura 8. Cómo crecieron las pruebas'),
        texto(ref_html, GRANDE, '28 nov', 'Fuentes de los últimos tres años (16:58)', 'La lista nueva de referencias'),
    ]),
    ('Del 3 al 8 de diciembre', [
        img(E / '1203_exposicion_portada.png', MED, '3 dic', 'La exposición para el salón (15:12)', 'Portada de la exposición', 'exposicion/Exposicion_Data_Piano.pdf'),
        texto(demo_html, MED, '6 dic', 'Preparar la demostración (10:45)', 'Los cuatro pasos de la demo', 'exposicion/demo/README.md'),
        texto(expo_html, GRANDE, '8 dic', 'Presentar el prototipo y Cinco compañeros la usaron', 'La exposición y la primera prueba con otras personas'),
    ]),
    ('Sábado 12 de diciembre', [
        img(E / '1212_voz.jpg', CH, '12 dic', 'Que Bit no se quede callado (7:59)', 'Ajustes → Práctica y Bit, con el botón Probar la voz', 'versión del 12 dic'),
        img(E / '1212_modo_exposicion.jpg', CH, '12 dic', 'Modo exposición (8:05)', 'Los tres niveles para las visitas del puesto', 'versión del 12 dic'),
        img(E / '1212_escalera.jpg', CH, '12 dic', 'Subir de velocidad poco a poco (8:25)', 'La escalera de 40 a 72 BPM en la Oda a la alegría', 'versión del 12 dic'),
        img(E / '1212_piezas_conocidas.jpg', CH, '12 dic', 'Aprender y tocar algo conocido (9:29)', 'Las piezas que Bit acompaña en el modo exposición', 'versión del 12 dic'),
    ]),
    ('Anexos, al final del libro', [
        img(GR / 'tipos_de_paso.png', MED, 'Anexo', 'Figura 9', 'De qué tipos de paso están hechas las 45 lecciones'),
    ]),
]

PROPIAS = [
    ('28 oct', 'Cambié de idea', 'Un boceto de Bit, dibujado por ti.'),
    ('28 oct', 'La prueba que más me preocupaba', 'Foto del teclado conectado a la laptop.'),
    ('31 oct', 'La prueba con mi teclado', 'Foto de la prueba con el PSR-E383.'),
    ('10 nov', 'Los 21 comentarios', 'Una hoja del informe con los comentarios del asesor (imprímela de revision/Proyecto_final_Data_revision_profesor_v1.docx).'),
    ('16 nov', 'Usar la app como alumno', 'La captura que guardaste antes de que fallara la laptop.'),
    ('5 dic', 'Registro en el SIGPE', 'Copia del FOREG con el registro 27-AD1596.'),
    ('7 dic', 'Probar lo nuevo con el PSR-E383', 'Foto de la prueba con el teclado.'),
    ('8 dic', 'Presentar el prototipo', 'Una foto de la exposición y una de un compañero tocando.'),
    ('Pendiente', 'Medir la latencia y la detección', 'Tabla con las mediciones contra las metas de 50 ms y 2 s.'),
    ('14 dic', 'Pruebas con principiantes y maestro', 'Guía de observación, fotos con permiso y notas del maestro.'),
    ('14 dic', 'Fase local', 'Foto del stand.'),
]


def tarjeta(e):
    pie = f'<div class="pie"><b>{esc(e["fecha"])}</b> · {esc(e["entrada"])}<br>{esc(e["que"])}'
    if e['origen']:
        pie += f' <span class="origen">({esc(e["origen"])})</span>'
    pie += '</div>'
    if e['tipo'] == 'img':
        cuerpo = f'<img src="{e["src"]}">'
    else:
        cuerpo = f'<div class="texto{" oscuro" if e.get("oscuro") else ""}">{e["html"]}</div>'
    return f'<div class="tarjeta" style="width:{e["ancho"]}cm">{cuerpo}{pie}</div>'


cuerpo = ''
for titulo, items in D:
    cuerpo += f'<div class="dia">{esc(titulo)}</div><div class="fila">' + ''.join(tarjeta(e) for e in items) + '</div>'

propias = ''.join(f'<tr><td>☐</td><td><b>{esc(f)}</b></td><td>{esc(en)}</td><td>{esc(q)}</td></tr>' for f, en, q in PROPIAS)

HTML = f'''<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><title>Evidencias para pegar · Data Piano</title>
<style>
@page {{ size: letter; margin: 1cm; }}
* {{ box-sizing: border-box; }}
body {{ font-family: Arial, Helvetica, sans-serif; color: #1d1530; margin: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }}
.portada {{ border: 2px solid #7c3aed; border-radius: 6px; padding: 10px 14px; margin-bottom: 10px; background: #f6f1ff; }}
.portada h1 {{ margin: 0 0 4px; font-size: 18pt; color: #5b21b6; letter-spacing: 1px; }}
.portada p {{ margin: 3px 0; font-size: 9pt; }}
.dia {{ break-after: avoid; font-size: 9pt; font-weight: bold; color: #fff; background: #6d28d9; padding: 3px 8px; border-radius: 3px; margin: 8px 0 5px; }}
.fila {{ display: flex; flex-wrap: wrap; gap: 4mm; align-items: flex-start; }}
.tarjeta {{ break-inside: avoid; border: 1px dashed #8a7fa3; padding: 2.5mm; background: #fff; }}
.tarjeta img {{ display: block; width: 100%; border: 0.3px solid #ccc; }}
.pie {{ font-size: 6.5pt; line-height: 1.25; margin-top: 1.5mm; color: #2a2140; }}
.pie b {{ color: #6d28d9; }}
.origen {{ color: #6b6480; }}
.texto {{ font-size: 6.5pt; line-height: 1.3; }}
.texto .tit {{ font-weight: bold; font-size: 7.5pt; margin: 0 0 2mm; color: #5b21b6; }}
.texto table {{ width: 100%; border-collapse: collapse; }}
.texto th, .texto td {{ border: 0.5px solid #b9b0cc; padding: 1mm 1.5mm; text-align: left; vertical-align: top; }}
.texto th {{ background: #ede7fb; }}
.texto table.mini td, .texto table.mini th {{ padding: 0.4mm 1.2mm; font-size: 6pt; }}
.texto table.renglones td {{ height: 6mm; }}
.texto ol {{ margin: 0 0 1.5mm; padding-left: 4mm; }}
.texto ol.dos {{ columns: 2; column-gap: 5mm; margin: 0; padding-left: 4mm; }}
.texto ol.dos li {{ break-inside: avoid; margin-bottom: 0.6mm; }}
.texto .ref {{ margin: 0 0 1mm; padding-left: 4mm; text-indent: -4mm; font-size: 6pt; }}
.texto.oscuro {{ background: #120c22; color: #e6dcff; padding: 2mm; border-radius: 2px; }}
.texto pre {{ margin: 0; white-space: pre-wrap; font-family: Consolas, "Courier New", monospace; font-size: 5.6pt; line-height: 1.35; }}
.texto pre.log {{ font-size: 5.3pt; }}
.final {{ break-before: page; }}
.final h2 {{ font-size: 13pt; color: #5b21b6; margin: 0 0 6px; }}
.final table {{ width: 100%; border-collapse: collapse; font-size: 9pt; }}
.final td {{ border-bottom: 1px solid #ddd; padding: 5px 4px; vertical-align: top; }}
</style></head><body>
<div class="portada">
  <h1>EVIDENCIAS PARA PEGAR · DATA PIANO</h1>
  <p><b>Registro SIGPE 27-AD1596</b> · Autor: Fernando Gael García Gómez · Acompaña al guion de la bitácora de unas 40 hojas.</p>
  <p>Recorta por la línea punteada y pega cada tarjeta en el día que dice su pie, en el mismo orden que el guion. Están medidas para el libro florete de forma francesa: las pequeñas miden 6 cm de ancho y las medianas de 9 a 11 cm.</p>
  <p>Las capturas de la app son de la <b>versión de cada día</b>: se reconstruyó con el historial de Git (el código entre paréntesis es el commit) y se tomaron el 5 de diciembre de 2026 (las del 12 de diciembre, ese mismo día), sin teclado físico, tocando con el teclado de la computadora. Por eso los primeros días todavía dicen «Data» y «gratuito»: así era la app entonces.</p>
</div>
{cuerpo}
<div class="final">
  <h2>Lo que falta y solo tú puedes poner</h2>
  <p style="font-size:9pt">Estas evidencias son fotos o papeles reales; no se generan. Pégalas en su día cuando las tengas.</p>
  <table>{propias}</table>
</div>
</body></html>'''

(EV / 'evidencias.html').write_text(HTML, encoding='utf-8')
print('Listo: bitacora/evidencias/evidencias.html')
