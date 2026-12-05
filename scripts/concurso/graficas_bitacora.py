# -*- coding: utf-8 -*-
"""Dibuja las gráficas y los diagramas del guion de la bitácora.

Se llama desde bitacora.py: graficas(raiz_del_proyecto, carpeta_de_salida).
Devuelve un diccionario {nombre: (archivo, ancho/alto)}. Necesita matplotlib.
"""
import io, os, json, subprocess, collections
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import matplotlib.ticker
from matplotlib.patches import FancyBboxPatch

plt.rcParams.update({'font.family': 'Arial', 'font.size': 10, 'axes.edgecolor': '#b8b7b2', 'axes.labelcolor': '#52514e',
                     'xtick.color': '#52514e', 'ytick.color': '#52514e', 'axes.spines.top': False, 'axes.spines.right': False})
AZUL, NARANJA, AQUA, VIOLETA = '#2a78d6', '#eb6834', '#1baf7a', '#6250d6'
TINTA, TINTA2, GRIS, FONDO = '#0b0b0b', '#52514e', '#d9d8d3', '#f3f2ef'
CLARO = {AZUL: '#e3eefb', NARANJA: '#fde9e0', AQUA: '#ddf4ea', VIOLETA: '#e9e6fa', GRIS: FONDO}
MES = {1: 'ene', 2: 'feb', 3: 'mar', 4: 'abr', 5: 'may', 6: 'jun', 7: 'jul', 8: 'ago', 9: 'sep', 10: 'oct', 11: 'nov', 12: 'dic'}


def _guardar(fig, carpeta, nombre, salida):
    ruta = os.path.join(carpeta, nombre + '.png')
    w, h = fig.get_size_inches()
    fig.savefig(ruta, dpi=200, bbox_inches='tight', facecolor='white')
    plt.close(fig)
    salida[nombre] = (ruta, w / h)


def _caja(ax, x, y, w, h, texto, color=AZUL, tam=9.5, negrita=False):
    ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle='round,pad=0.02,rounding_size=0.12', linewidth=1.6,
                                edgecolor=color, facecolor=CLARO.get(color, 'white')))
    ax.text(x + w / 2, y + h / 2, texto, ha='center', va='center', fontsize=tam, color=TINTA,
            fontweight='bold' if negrita else 'normal', wrap=True)


def _flecha(ax, a, b, texto=None, color=TINTA2):
    ax.annotate('', xy=b, xytext=a, arrowprops=dict(arrowstyle='-|>', color=color, lw=1.4, shrinkA=2, shrinkB=2))
    if texto:
        ax.text((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.12, texto, ha='center', va='bottom', fontsize=8, color=TINTA2)


def _lienzo(w, h, xmax, ymax):
    fig, ax = plt.subplots(figsize=(w, h))
    ax.set_xlim(0, xmax)
    ax.set_ylim(0, ymax)
    ax.axis('off')
    return fig, ax


def graficas(raiz, carpeta, pruebas):
    os.makedirs(carpeta, exist_ok=True)
    s = {}

    # 1. Cambios guardados por día (Git)
    fechas = subprocess.run(['git', '-C', raiz, 'log', '--date=format:%m-%d', '--format=%ad'], capture_output=True, text=True).stdout.split()
    cuenta = collections.Counter(fechas)
    dias = sorted(cuenta)
    fig, ax = plt.subplots(figsize=(7.2, 3.0))
    etiquetas = ['%d %s' % (int(d[3:]), MES[int(d[:2])]) for d in dias]
    barras = ax.bar(etiquetas, [cuenta[d] for d in dias], color=AZUL, width=0.6)
    for b in barras:
        ax.text(b.get_x() + b.get_width() / 2, b.get_height() + 0.3, str(int(b.get_height())), ha='center', fontsize=9, color=TINTA)
    ax.set_ylabel('Cambios guardados')
    ax.yaxis.set_major_locator(matplotlib.ticker.MaxNLocator(integer=True))
    ax.yaxis.grid(True, color='#ecebe7')
    ax.set_axisbelow(True)
    ax.set_title('Cambios guardados en Git por día', loc='left', fontsize=11, color=TINTA, fontweight='bold')
    _guardar(fig, carpeta, 'cambios_por_dia', s)

    # 2. Crecimiento de las pruebas automáticas
    fig, ax = plt.subplots(figsize=(7.2, 3.2))
    xs = list(range(len(pruebas)))
    uni = [int(p[1]) for p in pruebas]
    ui = [int(p[3]) if p[3].isdigit() else None for p in pruebas]
    ax.plot(xs, uni, color=AZUL, lw=2, marker='o', ms=5)
    xi = [x for x, v in zip(xs, ui) if v is not None]
    ax.plot(xi, [v for v in ui if v is not None], color=NARANJA, lw=2, marker='o', ms=5)
    ax.text(xs[-1] + 0.2, uni[-1], 'Unitarias (%d)' % uni[-1], va='center', fontsize=9, color=TINTA)
    ax.text(xi[-1] + 0.2, ui[xi[-1]], 'De interfaz (%d)' % ui[xi[-1]], va='center', fontsize=9, color=TINTA)
    ax.set_xticks(xs)
    ax.set_xticklabels([p[0].replace(' de octubre', ' oct').replace(' de noviembre', ' nov') for p in pruebas], rotation=45, ha='right', fontsize=8)
    ax.set_xlim(-0.3, len(xs) + 1.6)
    ax.yaxis.grid(True, color='#ecebe7')
    ax.set_axisbelow(True)
    ax.set_ylabel('Pruebas')
    ax.set_ylim(0, 600)
    ax.set_title('Cómo crecieron las pruebas automáticas', loc='left', fontsize=11, color=TINTA, fontweight='bold')
    _guardar(fig, carpeta, 'pruebas', s)

    # 3. Tipos de paso en las 45 lecciones
    unidades = json.load(io.open(os.path.join(raiz, 'public/contenido/unidades.json'), encoding='utf-8'))
    unidades = unidades if isinstance(unidades, list) else unidades['unidades']
    tipos = collections.Counter()
    for u in unidades:
        for lid in u['lecciones']:
            lid = lid if isinstance(lid, str) else lid['id']
            for p in json.load(io.open(os.path.join(raiz, 'public/contenido/lecciones', lid + '.json'), encoding='utf-8'))['pasos']:
                tipos[p['tipo']] += 1
    nombres = {'explicacion': 'Explicación de Bit', 'pruebalo': 'Pruébalo', 'ejercicio': 'Ejercicio con partitura', 'quiz': 'Pregunta',
               'lectura': 'Lectura', 'ritmo': 'Ritmo', 'capsula': 'Cápsula de cultura', 'cancion': 'Canción', 'oido': 'Oído'}
    orden = sorted(tipos, key=lambda t: tipos[t])
    fig, ax = plt.subplots(figsize=(7.2, 3.3))
    barras = ax.barh([nombres.get(t, t) for t in orden], [tipos[t] for t in orden], color=AQUA, height=0.6)
    for b in barras:
        ax.text(b.get_width() + 2, b.get_y() + b.get_height() / 2, str(int(b.get_width())), va='center', fontsize=9, color=TINTA)
    ax.xaxis.grid(True, color='#ecebe7')
    ax.set_axisbelow(True)
    ax.set_xlabel('Pasos')
    ax.set_title('De qué están hechas las lecciones (%d pasos en total)' % sum(tipos.values()), loc='left', fontsize=11, color=TINTA, fontweight='bold')
    _guardar(fig, carpeta, 'tipos_de_paso', s)

    # 4. Acierto del lector de video por estilo
    estilos = [('Bloques de color', 98.1, 99.8), ('Todos los estilos', 91.7, 94.4), ('Bloques blancos o grises', 63.7, 72.7)]
    fig, ax = plt.subplots(figsize=(7.2, 2.8))
    y = range(len(estilos))
    ax.barh([i + 0.18 for i in y], [e[1] for e in estilos], height=0.34, color=GRIS, label='Primera medición')
    ax.barh([i - 0.18 for i in y], [e[2] for e in estilos], height=0.34, color=VIOLETA, label='Segunda medición')
    for i, e in enumerate(estilos):
        ax.text(e[1] + 1, i + 0.18, '%.1f %%' % e[1], va='center', fontsize=8.5, color=TINTA2)
        ax.text(e[2] + 1, i - 0.18, '%.1f %%' % e[2], va='center', fontsize=8.5, color=TINTA)
    ax.set_yticks(list(y))
    ax.set_yticklabels([e[0] for e in estilos])
    ax.invert_yaxis()
    ax.set_xlim(0, 112)
    ax.set_xlabel('Acierto (F1)')
    ax.legend(loc='lower right', frameon=False, fontsize=8.5)
    ax.set_title('Video a partitura: acierto el 8 de noviembre', loc='left', fontsize=11, color=TINTA, fontweight='bold')
    _guardar(fig, carpeta, 'video_acierto', s)

    # 5. Línea de tiempo del proyecto
    hitos = [('28 oct', 'Idea y\nprueba del\nteclado'), ('29 oct', 'App base,\ncalificación\ny 10 unidades'),
             ('31 oct', 'Teclado real,\nMP3 a piano'), ('2 nov', 'Publicada\nen Vercel,\nlectura de PDF'),
             ('4 nov', 'Notas\nque caen'), ('5 nov', 'Lección\nautomática'), ('7-8 nov', 'Video a\npartitura'),
             ('10 nov', 'Revisión\ndel asesor'), ('14 nov', 'Formato del\nconcurso y\nmanuales'),
             ('21 nov', 'Laptop nueva,\nMis canciones'), ('25 nov', 'Bitácora\nmás clara')]
    fig, ax = _lienzo(7.4, 3.4, len(hitos) + 0.5, 4)
    ax.plot([0.4, len(hitos) + 0.1], [2, 2], color=GRIS, lw=3, solid_capstyle='round')
    for i, (f, t) in enumerate(hitos):
        x = i + 0.75
        arriba = i % 2 == 0
        ax.plot([x], [2], 'o', ms=9, color=AZUL, markeredgecolor='white', markeredgewidth=1.5)
        ax.plot([x, x], [2.15 if arriba else 1.85, 2.55 if arriba else 1.45], color=GRIS, lw=1)
        ax.text(x, 2.6 if arriba else 1.4, f, ha='center', va='bottom' if arriba else 'top', fontsize=8.5, fontweight='bold', color=TINTA)
        ax.text(x, 2.95 if arriba else 1.05, t, ha='center', va='bottom' if arriba else 'top', fontsize=7.5, color=TINTA2)
    _guardar(fig, carpeta, 'linea_de_tiempo', s)

    # 6. Arquitectura general
    fig, ax = _lienzo(7.4, 3.6, 10, 5)
    _caja(ax, 0.1, 3.4, 2.0, 1.1, 'Teclado\nYamaha PSR-E383', NARANJA, negrita=True)
    _caja(ax, 0.1, 0.5, 2.0, 1.1, 'Ratón o teclado\nde la computadora', GRIS)
    _caja(ax, 3.0, 0.4, 4.0, 4.2, '', AZUL)
    ax.text(5.0, 4.3, 'Data Piano en el navegador (Chrome)', ha='center', fontsize=9.5, fontweight='bold', color=TINTA)
    for i, t in enumerate(['Lecciones, ruta y progreso', 'Partituras y notas que caen', 'Motor de calificación', 'Metrónomo, ejercicios y Bit']):
        _caja(ax, 3.3, 3.3 - i * 0.82, 3.4, 0.62, t, AZUL, tam=8.5)
    _caja(ax, 7.9, 3.4, 2.0, 1.1, 'Servidor de PDF\n(Audiveris, Docker)', VIOLETA)
    _caja(ax, 7.9, 0.5, 2.0, 1.1, 'Guardado en el\nnavegador', AQUA)
    _flecha(ax, (2.1, 4.2), (3.0, 4.2), 'Web MIDI')
    _flecha(ax, (3.0, 3.6), (2.1, 3.6))
    ax.text(2.55, 3.45, 'sonido', ha='center', va='top', fontsize=8, color=TINTA2)
    _flecha(ax, (2.1, 1.05), (3.0, 1.05))
    _flecha(ax, (7.0, 4.2), (7.9, 4.2), 'PDF')
    _flecha(ax, (7.9, 3.6), (7.0, 3.6))
    ax.text(7.45, 3.45, 'MusicXML', ha='center', va='top', fontsize=8, color=TINTA2)
    _flecha(ax, (7.0, 1.05), (7.9, 1.05), 'progreso')
    _guardar(fig, carpeta, 'arquitectura', s)

    # 7. De dónde sale una canción
    fig, ax = _lienzo(7.4, 3.4, 10, 5)
    fuentes = ['Partituras incluidas', 'MusicXML o MIDI', 'PDF', 'MP3', 'Video de notas\nque caen', 'Grabar']
    for i, t in enumerate(fuentes):
        y = 4.3 - i * 0.78
        _caja(ax, 0.1, y, 2.3, 0.6, t, NARANJA if i else GRIS, tam=8.5)
        _flecha(ax, (2.4, y + 0.3), (3.6, 2.5))
    _caja(ax, 3.6, 2.0, 2.2, 1.0, 'MusicXML\n(formato único)', AZUL, negrita=True)
    for y in (3.7, 2.5, 1.3):
        _flecha(ax, (5.8, 2.5), (6.6, y))
    _caja(ax, 6.6, 3.3, 3.2, 0.8, 'A mi ritmo\n(espera la nota correcta)', AQUA, tam=8.5)
    _caja(ax, 6.6, 2.1, 3.2, 0.8, 'Con el pulso\n(se califica el tiempo)', AQUA, tam=8.5)
    _caja(ax, 6.6, 0.9, 3.2, 0.8, 'Paso a paso\n(lección automática)', AQUA, tam=8.5)
    _guardar(fig, carpeta, 'flujo_cancion', s)

    # 8. Pestañas antes y después del 21 de noviembre
    fig, ax = _lienzo(7.4, 3.0, 10, 4.4)
    antes = ['Inicio', 'Lecciones', 'Mi teclado', 'Tocar libre', 'Partituras', 'Progreso', 'Metrónomo', 'Herramientas', 'Ajustes']
    despues = ['Inicio', 'Lecciones', 'Canciones', 'Ejercicios', 'Metrónomo', 'Progreso']
    ax.text(0.1, 4.15, 'Antes: 9 pestañas', fontsize=10, fontweight='bold', color=TINTA)
    for i, t in enumerate(antes):
        _caja(ax, 0.1 + i * 1.1, 3.0, 1.0, 0.7, t, GRIS, tam=6.8)
    ax.text(0.1, 1.85, 'Después: 6 pestañas (Ajustes en un engrane y Mi teclado en el indicador)', fontsize=10, fontweight='bold', color=TINTA)
    for i, t in enumerate(despues):
        _caja(ax, 0.1 + i * 1.65, 0.7, 1.5, 0.75, t, AZUL, tam=8.5)
    _flecha(ax, (5.0, 2.9), (5.0, 2.15))
    _guardar(fig, carpeta, 'pestanas', s)

    # 9. Cómo trabajo cada sesión
    fig, ax = _lienzo(7.4, 2.2, 10, 2.0)
    ax.set_ylim(-0.75, 1.9)
    pasos = [('Programar', AZUL), ('Probar', AQUA), ('Documentar', VIOLETA), ('Subir a GitHub', NARANJA), ('Escribir en\nla bitácora', GRIS)]
    for i, (t, c) in enumerate(pasos):
        _caja(ax, 0.1 + i * 2.0, 0.7, 1.7, 1.0, t, c, tam=9)
        if i:
            _flecha(ax, (i * 2.0 - 0.2, 1.2), (i * 2.0 + 0.1, 1.2))
    ax.annotate('', xy=(0.95, 0.65), xytext=(8.95, 0.65), arrowprops=dict(arrowstyle='-|>', color=TINTA2, lw=1.2, connectionstyle='arc3,rad=-0.25'))
    ax.text(5.0, 0.2, 'y en la siguiente sesión empiezo otra vez', ha='center', fontsize=8, color=TINTA2)
    _guardar(fig, carpeta, 'ciclo_de_trabajo', s)

    return s
