# -*- coding: utf-8 -*-
import sys
sys.path.insert(0, sys.argv[1])
from manual_gen import build

base, out = sys.argv[2], sys.argv[3]
import subprocess as _sp
N_CAMBIOS = len(_sp.run(['git', '-C', sys.argv[4], 'log', '--format=%h'], capture_output=True, text=True).stdout.split())
B = []


def dia(titulo):
    B.append(('h1', titulo))


def sesion(titulo, hizo, decisiones=None, problemas=None, evidencia=None):
    B.append(('h2', titulo))
    for h in hizo:
        B.append(('step', '•\t' + h))
    if decisiones:
        B.append(('p', '**Decisiones y por qué.**'))
        for d in decisiones:
            B.append(('step', '•\t' + d))
    if problemas:
        B.append(('p', '**Problemas encontrados.**'))
        for p in problemas:
            B.append(('step', '•\t' + p))
    if evidencia:
        B.append(('p', '**Evidencia para pegar.** ' + evidencia))


def asesor(texto=None):
    B.append(('note', '**Observaciones del asesor.** ' + (texto or 'Dejar de 4 a 6 renglones en blanco para que el asesor escriba su comentario y firme.')))


B += [
    ('cover', 'GUION PARA LA BITÁCORA', 'Data: aplicación web para aprender piano desde cero con un teclado MIDI', [
        'Versión extendida · Todo el proyecto, día por día',
        'Este documento NO es la bitácora: es la guía para escribirla a mano en el libro de actas.',
        '',
        'Autor: Fernando Gael García Gómez',
        'Asesor: Mtro. Gustavo Arturo Martínez Ríos',
        'Elaborado el 15 de noviembre de 2026 · actualizado el 21 de noviembre',
    ]),
    ('toc',),

    ('h1', '1. Cómo usar este guion'),
    ('p', 'La guía del concurso pide que la bitácora sea un libro de actas foliado, escrito a mano, con las actividades del proyecto, evidencias pegadas y la participación continua del asesor. Este guion reúne, por fecha y por sesión de trabajo, lo que consta en el historial de Git (%d cambios), en el registro' % N_CAMBIOS + ' de decisiones y en la documentación del proyecto.'),
    ('step', '1.\tCompre un libro de actas y numere todas las hojas arriba a la derecha, a mano o con foliador, de preferencia en rojo.'),
    ('step', '2.\tHaga la portada con el nombre del proyecto, el autor y los asesores. Lleva la firma del titular del departamento de vinculación y el sello del plantel.'),
    ('step', '3.\tEscriba cada sesión con sus palabras. Use este guion como recordatorio, no como texto para copiar. No tiene que pasar todos los puntos: elija los que mejor cuenten lo que pasó ese día.'),
    ('step', '4.\tPegue la evidencia que se sugiere, impresa en pequeño: capturas, tablas, fotos.'),
    ('step', '5.\tAl final de cada día deje el espacio «Observaciones del asesor».'),
    ('step', '6.\tPida al asesor que escriba sus comentarios y firme todas las hojas, por ambos lados.'),
    ('step', '7.\tDe aquí en adelante, escriba el mismo día en que trabaje.'),
    ('note', '**Sobre las fechas.** Las fechas y las horas de las actividades son las reales, tomadas del historial. Las entradas anteriores al 15 de noviembre se pasan al libro a partir de estos registros: dígaselo al asesor. Las firmas y los comentarios del asesor llevan la fecha en que de verdad se escriben.'),
    ('p', 'Las sanciones de la guía por la bitácora son de hasta 3 puntos: 1 si no se ve la retroalimentación continua del asesor, 1 si no es congruente con el desarrollo del proyecto y 1 si no tiene el formato de libro de actas foliado. Además vale 5 puntos de la rúbrica.'),

    ('h1', '2. Datos generales para las primeras hojas'),
    ('table', ['Dato', 'Información'], [
        ['Proyecto', 'Data: aplicación web para aprender piano desde cero con un teclado MIDI. En la aplicación, el nombre es Data Piano.'],
        ['Concurso', 'XXIX Concurso Nacional de Prototipos y Proyectos de Emprendimiento 2027, DGETI. Prototipo didáctico, categoría alumno.'],
        ['Autor', 'Fernando Gael García Gómez.'],
        ['Asesor', 'Mtro. Gustavo Arturo Martínez Ríos.'],
        ['Plantel', 'Centro de Bachillerato Tecnológico industrial y de servicios No. 82, Taxco de Alarcón, Guerrero.'],
        ['Número de registro', '[N.º DE REGISTRO], cuando lo asigne el SIGPE.'],
        ['Equipo', 'Laptop HP 15 con AMD Ryzen, 8 GB de RAM y Windows 11. Teclado Yamaha PSR-E383 de 61 teclas con cable USB A-B.'],
        ['Herramientas', 'Node 24, pnpm, Git, Docker Desktop, Visual Studio Code, Python 3.11, MuseScore 4 y Playwright. React, TypeScript, Tone.js, OpenSheetMusicDisplay, VexFlow y Audiveris.'],
        ['Dedicación', 'De 3 a 4 horas diarias.'],
        ['Aplicación publicada', 'https://data-app-mocha.vercel.app'],
    ], [2600, 6748]),
    ('h2', 'Plan de 8 semanas (para pegar o copiar al inicio)'),
    ('table', ['Semana', 'Código', 'Contenido', 'Entregable'], [
        ['1', 'Proyecto base, Web MIDI, teclado virtual, pantalla de prueba', 'Unidades 1 y 2', 'Tocas y se ilumina la tecla'],
        ['2', 'Partituras, modo libre, sonido', 'Unidades 2 y 3', 'Lo que tocas aparece en el pentagrama'],
        ['3', 'Motor de calificación, modo espera', 'Unidades 4 y 5', 'Practicar un ejercicio en modo espera'],
        ['4', 'Modo tiempo, metrónomo, repetición, velocidad, resultados, calibración', 'Unidad 6', 'Tocar y calificar una canción'],
        ['5', 'Motor de lecciones, ruta, progreso', 'Unidades 7 y 8', 'Unidades 1 a 6 jugables'],
        ['6', 'Importar MusicXML y MIDI, servidor de PDF, corrección', 'Unidades 9 y 10', 'Importar un PDF y practicarlo'],
        ['7', 'MP3 a piano, herramientas, composición', 'Canciones finales y cápsulas', 'Las 10 unidades completas'],
        ['8', 'Uso sin internet, Docker, pulido visual, Bit 3D, pruebas con usuarios', 'Presentación, video y cartel', 'Prototipo completo'],
    ], [1000, 3700, 2300, 2348]),
    ('h2', 'Las 11 unidades del contenido'),
    ('table', ['Unidad', 'Tema', 'Lecciones'], [
        ['1', 'El teclado y el sonido', '4'],
        ['2', 'Pentagrama y clave de Sol', '4'],
        ['3', 'Clave de Fa y mano izquierda', '4'],
        ['4', 'Legato y manos juntas', '4'],
        ['5', 'Sostenidos, bemoles y medios tonos', '4'],
        ['6', 'Sol mayor y transporte', '4'],
        ['7', 'Corcheas y puntillos', '4'],
        ['8', 'Intervalos', '4'],
        ['9', 'Tríadas y acompañamiento', '4'],
        ['10', 'Expresión', '4'],
        ['Extra', 'Acordes para acompañar canciones (se abre al terminar la Unidad 9)', '5'],
    ], [1300, 6548, 1500]),
]

# ---------------------------------------------------------------- 28 oct
dia('3. Miércoles 28 de octubre de 2026 · Idea, planeación y prueba del teclado')
sesion('3.1 Cambio de idea y decisiones generales', [
    'Se cambió la idea del proyecto: de una app de mecánica de motos a una app para aprender piano.',
    'Se definió el público: principiantes en general, sin edad mínima, con lecciones desde cero absoluto.',
    'Se eligió el nombre Data y un guía original: Bit, un oso androide.',
    'Se definió la dedicación: de 3 a 4 horas diarias.',
], [
    'App web para laptop y no para Android: el navegador Chrome ya trae Web MIDI y el desarrollo es más rápido.',
    'Lecciones escritas con palabras propias, sin copiar ejercicios de los libros guía, por derechos de autor.',
    'Libros guía para el orden de los temas: Michael Aaron (Libro 1), Vanesa Cordantonopulos y Beyer Op. 101.',
    'Solo piezas de dominio público, canciones tradicionales con arreglos propios y piezas originales.',
    'MusicXML como formato interno único: todo funciona igual sin importar de dónde venga la partitura.',
    'Guitarra para una segunda fase: no manda MIDI y requiere detección por audio.',
    'Nombres de notas Do-Re-Mi por defecto y A-B-C opcional; teclado de 61 teclas y 88 opcional.',
    'Se puede usar sin teclado físico, con el ratón o con las teclas de la computadora.',
    'Gamificación discreta: estrellas, racha, logros y evolución de Bit.',
    'Estilo visual de ciencia ficción, oscuro.',
    'React y TypeScript para programar; Vercel para publicar; repositorio privado.',
    'Servidor pesado en Hugging Face Spaces con respaldo local en Docker, porque la laptop de 8 GB se queda corta.',
    'Código en inglés y textos de la aplicación en español.',
    'Documentar todo antes de programar.',
], evidencia='Lista de decisiones del día. Un dibujo o boceto de Bit.')
sesion('3.2 Documentación del proyecto', [
    'Se escribió la documentación antes de programar: visión, alcance, arquitectura, contenidos, derechos de autor, modelo de datos, pantallas, plan de trabajo, riesgos, pruebas, glosario, decisiones, diseño visual, guía de redacción y entorno de desarrollo, más un documento por módulo.',
    'Se escribió la guía de redacción de las lecciones: una idea por pantalla y frases cortas.',
    'Se redactó el borrador de las Unidades 1 y 2.',
], [
    'El texto de cada explicación va dentro del archivo de la lección: son textos de 60 palabras o menos y sirven para la pantalla y para la narración.',
    'Canción y cápsula de cultura solo en la última lección de cada unidad.',
    '«Los pollitos dicen» queda fuera de la Unidad 2 hasta verificar su melodía.',
], evidencia='Índice de la documentación. Una hoja del guion de lecciones.')
sesion('3.3 Prueba de conexión del teclado', [
    'Se conectó el Yamaha PSR-E383 a la laptop por USB y se abrió una página de prueba con Web MIDI en Chrome.',
    'Windows 11 lo reconoció como «Digital Keyboard» con el controlador MIDI de Microsoft, sin instalar nada.',
    'El navegador mostró una entrada y una salida, ambas conectadas.',
    'Todas las notas llegaron por el canal 1.',
    'La fuerza registrada fue de 30 a 124, de un máximo de 127.',
    'Las notas casi simultáneas llegaron todas, con 1 a 5 milisegundos de separación.',
    'El Do central llegó como la nota 60.',
    'Funcionó en Chrome y en Brave.',
], [
    'Calificar solo el canal 1: el ritmo del acompañamiento automático sale por USB en los canales 9 y 10, y contaría como errores del alumno.',
    'Identificar el teclado por el nombre del puerto y no por el fabricante: Windows reporta «Microsoft Corporation», no «Yamaha».',
    'Usar Node 24 en lugar de Node 20: es la versión instalada en la laptop.',
], [
    'El acompañamiento automático sí se envía por USB. Se descubrió en la prueba, antes de programar.',
], 'Foto del teclado conectado a la laptop. Tabla 7 del informe (resultados de la prueba de conexión).')
asesor()

# ---------------------------------------------------------------- 29 oct
dia('4. Jueves 29 de octubre de 2026 · Aplicación base')
sesion('4.1 Proyecto base (7:50)', [
    'Proyecto con Vite, React, TypeScript y Tailwind, con los colores y las fuentes del diseño.',
    'Conexión con el teclado por Web MIDI: reconoce el PSR-E383 por el nombre del puerto, califica solo el canal 1 y detecta cuando se conecta o desconecta.',
    'Teclado virtual de 61 u 88 teclas que se ilumina con lo que se toca.',
    'Tocar sin teclado, con el ratón o con el teclado de la computadora.',
    'Pantalla «Mi teclado» con estado, última nota, fuerza, canales MIDI e historial.',
    'Lecciones de las Unidades 1 y 2 y programas para generar el contenido.',
    '27 pruebas unitarias.',
    'Se instalaron Python 3.11 y pnpm.',
], [
    'Las fuentes tipográficas se instalan como paquetes y no desde Google Fonts, porque la aplicación debe funcionar sin internet.',
    'El permiso MIDI se pide en la pantalla «Mi teclado» y no al abrir la aplicación, para explicar antes para qué es.',
    'Los libros de referencia en PDF no se suben al repositorio: tienen derechos de autor.',
], [
    'La instalación silenciosa de Python falló; se instaló con doble clic.',
    'En Windows, pnpm no funcionaba sin su script de instalación; se instaló con otro comando.',
], 'Captura de la pantalla Mi teclado.')
sesion('4.2 Rediseño visual (8:00)', [
    'Paleta morada y magenta con toques cian.',
    'Fondo animado: nebulosas, estrellas, piso de cuadrícula y líneas de escaneo.',
    'Haces de luz sobre el teclado que crecen mientras se sostiene la tecla.',
    'Respeta la opción «reducir movimiento» del sistema.',
], ['La primera versión visual, en cian, no gustó: se rehízo en morado neón con más movimiento.'],
    evidencia='Captura de la pantalla de Inicio.')
sesion('4.3 Pentagrama en vivo, partituras y sonido (8:22)', [
    'Tocar libre: lo que se toca aparece en un pentagrama, con acordes y sostenidos.',
    'Partituras: biblioteca con las 9 partituras de la Unidad 2 y visor con cursor. La tecla siguiente se marca en el teclado.',
    'Sonido de piano en la laptop y salida por las bocinas del teclado.',
    'Ajustes en su propia pantalla: nombres de notas, teclas, salida de sonido y volumen.',
    'Navegación por pestañas, una por sección.',
    '41 pruebas unitarias.',
], [
    'Lo que se toca en el teclado no se repite en sus bocinas: el teclado ya suena solo y repetirlo duplicaría la nota.',
    'Las pantallas pesadas se cargan aparte: el archivo principal bajó de 2.6 MB a 0.5 MB.',
], evidencia='Captura de Tocar libre con notas escritas.')
sesion('4.4 Motor de calificación y modo espera (8:35)', [
    'Línea de tiempo: convierte una partitura en las notas esperadas, con su tiempo, duración, mano, dedo y compás.',
    'Motor de calificación: a tiempo, fuera de tiempo, equivocada, omitida y extra, con precisión y estrellas.',
    'Modo espera: el cursor solo avanza con la nota correcta; la tecla equivocada parpadea en rojo con una pista.',
    '67 pruebas unitarias.',
], [
    'En nivel principiante, una nota está a tiempo si llega a 100 milisegundos o menos, y fuera de tiempo si llega a 250 o menos.',
    'Estrellas: una con 60 % o más, dos con 80 % o más y tres con 95 % o más.',
], evidencia='Captura de una partitura en modo espera.')
sesion('4.5 Contenido de las Unidades 3, 4 y 5 (9:03)', [
    'Unidad 3: clave de Fa, posición de Do de la mano izquierda, silencios, tres cuartos y blanca con puntillo. Canción: «El vals de Bit». Cápsula: el vals y Juventino Rosas.',
    'Unidad 4: legato, ligadura de valor, tiempos fuertes y acentos, movimiento paralelo y contrario. Canción: Martinillo a dos manos. Cápsula: el canon y la ronda.',
    'Unidad 5: tono y semitono, sostenido, bemol, enarmonía, becuadro y escala mayor. Canciones: inicio de Para Elisa y «Tres teclas negras». Cápsula: por qué doce teclas.',
    'El generador de partituras ahora escribe clave de Fa, dos manos, 3/4, silencios, puntillos, alteraciones, ligaduras, acentos y digitación. 24 partituras nuevas.',
    'El guion de revisión llega a 20 lecciones.',
], [
    'La canción de la Unidad 3 es propia porque la Canción de cuna de Brahms no cabe en la posición de Do.',
    'Martinillo con «Sol La Sol Fa» en negras, porque la corchea llega hasta la Unidad 7.',
    'Las escalas de la Unidad 5 a dos manos, porque el paso del pulgar llega en la Unidad 6.',
], evidencia='Una partitura de la Unidad 3 impresa en pequeño.')
sesion('4.6 Documentación de las semanas 1 a 3 (9:06)', [
    'Índice de la documentación y estado actual.',
    'Plan de trabajo con la tabla de avance por semana.',
    '102 pruebas unitarias documentadas.',
    'Lista de puntos concretos para la revisión del maestro de música.',
])
sesion('4.7 La partitura cabe en la pantalla (16:25)', [
    'La partitura abierta ocupa justo el alto de la ventana y se desplaza por dentro siguiendo al cursor.',
], ['Había que bajar la página para ver el teclado: se ajustó para que quepan juntos.'])
sesion('4.8 Metrónomo y pestaña Herramientas (16:31)', [
    'Metrónomo con tempo, compás y clic.',
    'Nueva pestaña Herramientas.',
], ['Un solo reloj para el metrónomo, la práctica y la calibración: todo lo que se califica mide el tiempo con el mismo reloj.'])
sesion('4.9 Modo tiempo (16:39)', [
    'Modo tiempo con conteo previo, repetición de un tramo, velocidad y manos.',
    'Resultados con mapa de compases.',
], [
    'Los resultados aparecen encima de la partitura para poder repetir al momento.',
    '«Repetir» vuelve a hacer el conteo en cada pasada: da un respiro y vuelve a marcar el tempo.',
    '«Subir sola» no pasa del 100 % del tempo original.',
    'El cursor llega a cada nota un cuarto de tiempo antes, para que el alumno la vea antes de tocarla.',
    'El mejor intento solo cuenta la pieza completa, con ambas manos y al 100 % del tempo.',
], evidencia='Captura del resultado del modo tiempo.')
sesion('4.10 Calibración de latencia (16:42)', [
    'Calibración en Mi teclado → Latencia.',
], ['Se usan 12 clics, 4 para escuchar y 8 para tocar, y la mediana de las diferencias: un toque distraído no debe mover el resultado.'],
    evidencia='Captura de la calibración de latencia.')
sesion('4.11 Contenido de la Unidad 6 (16:48)', [
    'Unidad 6: Sol mayor y transporte.',
    'La escala de Sol mayor de la lección 6.2 es el primer ejercicio en modo tiempo de una lección.',
], [
    'Posición de Sol: derecha de Sol4 a Re5 e izquierda de Sol2 a Re3.',
    'Minueto en Sol solo para la mano derecha y sin corcheas, porque la corchea llega en la Unidad 7.',
])
sesion('4.12 El clic del metrónomo por el teclado (16:56)', [
    'El clic del metrónomo suena por el teclado, por el canal 10, con opción de laptop o ambos.',
], ['El clic se agenda con la marca de tiempo de Web MIDI: suena a tiempo aunque la página esté ocupada.'])
sesion('4.13 Lecciones, ruta, progreso, Bit y perfiles (17:37)', [
    'Motor de lecciones, con sus distintos tipos de paso.',
    'Ruta con candados y estrellas.',
    'Progreso guardado en el navegador: racha, minutos y logros.',
    'Bit que evoluciona y perfiles locales.',
    'Narración con la voz del navegador.',
    'Pestañas Lecciones y Progreso.',
], [
    'Perfiles guardados en el navegador antes que cuentas en línea: así el progreso funciona desde ya y sin internet.',
    'Los ajustes son de la computadora y no del perfil: el teclado, el sonido y la latencia dependen del equipo.',
    'Las estrellas de una lección son las del paso calificado más bajo: tres estrellas deben significar que todo salió bien.',
    'Las pestañas se compactan para que quepan en una laptop de 1366 px.',
], evidencia='Captura de la ruta de lecciones. Captura de Progreso.')
sesion('4.14 Contenido de las Unidades 7 y 8 (17:46)', [
    'Unidad 7: corcheas y puntillos. Unidad 8: intervalos.',
    'Paso de oído en las lecciones y notas dobles en las partituras.',
], ['La cucaracha, Can-can y Aura Lee se reemplazan por piezas propias, El son de Bit y el Vals de las terceras, hasta verificar sus melodías con el maestro.'])
sesion('4.15 Importar partituras y editor de corrección (18:40)', [
    'Importar MusicXML, .mxl y MIDI.',
    'Explicación automática de cualquier partitura.',
    'Editor de corrección con la lista de notas por compás y mano.',
], [
    'Lo importado se guarda tal cual hasta que se corrige: editar cualquier MusicXML es muy complejo.',
    'En MIDI, los tiempos se redondean a semicorcheas y las manos se separan en el Do central.',
    'Detector de acordes propio: solo se necesitan tríadas y séptimas.',
], evidencia='Captura de la tarjeta Tus partituras.')
sesion('4.16 Servidor de partituras (18:45)', [
    'Servidor con FastAPI y Audiveris para leer PDF, en la carpeta servidor.',
    'Un solo trabajo a la vez; los archivos se borran una hora después.',
], [
    'La opción de PDF solo aparece si el servidor está configurado: mejor no ofrecer algo que va a fallar.',
    'La confianza de cada compás se estima con su duración, porque Audiveris no la reporta.',
])
sesion('4.17 Contenido de las Unidades 9 y 10 (18:55)', [
    'Unidad 9: tríadas y acompañamiento. Unidad 10: expresión.',
    'Matices, staccato y repeticiones en el generador de partituras y en la calificación.',
], [
    'Barcarola, Sobre las olas, Minueto K. 2 y la melodía de La bamba se reemplazan por piezas propias hasta verificarlas.',
    'La fuerza se califica con pasos «Pruébalo» y no dentro de una partitura.',
], evidencia='Figura 1 del informe (arquitectura general).')
sesion('4.18 Pruebas hechas ese día', [
    'Tocar sin teclado, con el ratón y con el teclado de la computadora, probado en el navegador.',
    'Tocar libre probado con el ratón y el teclado de la computadora.',
    'Modo espera probado con la Oda a la alegría.',
    'Lección 1.1 completada de principio a fin en el navegador.',
    'Calibración de latencia probada con toques simulados: con 60 ms de retraso, midió 52 ms, con 2 de margen.',
    'Motor de calificación con 14 pruebas; lectura de MusicXML con 6 pruebas; servidor con 6 pruebas.',
])
sesion('4.19 Cuánto contenido quedó al cerrar el día', [
    'Unidad 6: 4 lecciones, 9 partituras y la cápsula «Un minueto con el autor equivocado».',
    'Unidades 7 y 8: 8 lecciones, 9 partituras y 2 cápsulas.',
    'Unidades 9 y 10: 8 lecciones, 11 partituras y 2 cápsulas.',
    'Las 10 unidades ya tienen borrador. Falta la prueba en el teclado y la revisión del maestro.',
])
asesor()

# ---------------------------------------------------------------- 31 oct
dia('5. Sábado 31 de octubre de 2026 · Prueba con el teclado real y herramientas')
sesion('5.1 Prueba de la aplicación con el Yamaha PSR-E383', [
    'Se probó en Chrome, con el teclado real, lo programado hasta el 29 de octubre.',
    'Funcionaron la conexión, el sonido por las bocinas del teclado, el clic del metrónomo, el modo espera, el modo tiempo, la calibración de latencia y las lecciones.',
], problemas=[
    'No se cronometraron la detección ni la latencia: quedan por medir las metas en números.',
    'Queda pendiente una prueba con el acompañamiento automático encendido.',
], evidencia='Foto de la prueba con el teclado.')
sesion('5.2 Documentación y documento del proyecto (7:57)', [
    'Se registró la prueba con el teclado y se corrigieron incoherencias de la documentación.',
    'Se actualizó el documento de Word con el avance de las semanas 1 a 6, los resultados y las conclusiones.',
], ['La Barcarola de Bit pasa a ejercicio de la lección 10.1; la canción de la Unidad 10 es La despedida de Bit.',
    'Al menos un paso de repaso en cada unidad; se agregaron los que faltaban en las Unidades 8 y 9.'])
sesion('5.3 Herramientas, MP3 a piano y unidad extra (8:30)', [
    'Detector de acordes con diccionario.',
    'Entrenamiento de oído: intervalos, acordes y melodías, con el logro Oído fino.',
    'Lectura a primera vista contrarreloj.',
    'MP3 a piano en el navegador con Basic Pitch: tempo, compás, tonalidad, melodía, acordes y tres niveles de arreglo.',
    'Unidad extra de acordes, A.1 a A.5: 10 partituras, la canción Canta con Bit y una cápsula.',
], [
    'MP3 a piano corre en el navegador: funciona sin servidor y sin subir el audio.',
    'Sin separación de voz, la melodía es la nota más aguda de cada momento, con un aviso al alumno.',
    'El nivel más bajo se llama «Básico» y no «Fácil»: la guía de redacción evita decir que algo es fácil.',
], evidencia='Captura de la pestaña Herramientas.')
sesion('5.4 Pestaña Metrónomo (8:59)', [
    'El metrónomo pasa a su propia pestaña; la barra queda con 9 pestañas.',
    '8 sonidos, acentos por pulso, compases de 5/4 y 12/8, semicorcheas, subida automática, compases mudos y temporizador.',
    'Tu pulso: cada nota tocada se califica como a tiempo, adelantada o atrasada.',
], [
    'El metrónomo es la herramienta que más se usa al practicar.',
    'Las luces del pulso se encienden cuando el clic sale por las bocinas: si no, se adelantan al sonido.',
], ['Un arranque del reloj que se quedaba atrás lo dejaba sonando después de detenerlo. Se corrigió.'],
    'Captura de la pestaña Metrónomo.')
sesion('5.5 Componer y exportar (9:37)', [
    'Pestaña Componer: graba con metrónomo y escribe la partitura al detener.',
    'Exportar a MusicXML, MIDI y PDF.',
], [
    'Al componer, una nota soltada un poco antes se alarga hasta la siguiente: al tocar legato casi siempre se suelta la tecla antes.',
    'El PDF se genera con el diálogo de impresión del navegador.',
], ['La biblioteca que escribe MIDI codificaba mal la armadura; se escribe a mano.'])
sesion('5.6 Uso sin internet y respaldo con Docker (10:01)', [
    'La aplicación funciona sin internet y se puede instalar como programa.',
    'Se guardan las lecciones, las partituras, las cápsulas y el modelo de MP3 a piano: 5.9 MB en total.',
    'Íconos nuevos con el rombo y el punto del logotipo.',
    'Respaldo local con Docker: un solo comando levanta la aplicación y el servidor.',
], [
    'La versión nueva se aplica cuando el alumno pulsa Actualizar: recargar sola podría cortar una lección.',
    'Las muestras del piano no se copian al repositorio: se guardan al sonar o todas juntas desde Ajustes → Sin internet.',
], evidencia='Captura de Ajustes → Sin internet.')
sesion('5.7 Bit en 3D (15:39)', [
    'Bit armado en 3D en el código, con las 10 mejoras por unidad y el boceto 2D de respaldo.',
    'Explica las lecciones con su voz, celebra o da ánimo en los resultados y baila en Tocar libre.',
    'Se esconde con un clic o desde Ajustes.',
], ['Bit grande antes y después de tocar y mini Bit en una orilla mientras se toca: la atención al tocar va en la partitura.'],
    evidencia='Captura de Bit en una lección.')
sesion('5.8 Qué se probó y qué quedó sin probar', [
    'Con el PSR-E383: reconocer el teclado, iluminar la tecla, la salida de sonido por el teclado, el modo tiempo con metrónomo, la partitura completa en una pantalla y la calibración de latencia.',
    'Demostración interna: tocar y calificar una canción con el PSR-E383 en modo tiempo. Todo funcionó.',
    'MP3 a piano se probó con un audio generado: tempo, tonalidad y acordes exactos. Falta probarlo con canciones reales.',
    'Tu pulso se probó con el teclado de la computadora.',
    'Las herramientas, Componer y Bit 3D quedaron sin probar con el teclado real.',
])
asesor()

# ---------------------------------------------------------------- 1 nov
dia('6. Domingo 1 de noviembre de 2026 · Pulido visual')
sesion('6.1 Pulido visual y documentación (11:05)', [
    'Ajustes → Pantalla: tamaño de texto de 100 a 150 %, partitura en papel y movimiento tranquilo.',
    'Sonidos de interfaz, con interruptor en Ajustes → Sonido.',
    'El número de compás aparece solo al inicio de cada renglón, y el cursor ya no mueve la página.',
    'Las pestañas se desvanecen en la orilla cuando no caben.',
    'Versión única de la aplicación, 0.8.0.',
    'Se dibujaron las 69 imágenes de las lecciones.',
    'Se escribieron el guion de la demostración y el primer borrador del cartel.',
    '277 pruebas unitarias.',
], [
    'La versión sale de un solo lugar: había tres versiones distintas escritas a mano.',
    'Las imágenes de las lecciones se dibujan en el código y no como archivos sueltos.',
    'El movimiento tranquilo sirve también en laptops lentas.',
], evidencia='Dos o tres imágenes de las lecciones. Captura de Ajustes → Pantalla.')
asesor()

# ---------------------------------------------------------------- 2 nov
dia('7. Lunes 2 de noviembre de 2026 · Publicación, lectura de PDF y pruebas de interfaz')
sesion('7.1 Imágenes, letra mínima y galería (10:32)', [
    'Las 69 imágenes en la aplicación y una galería para revisarlas juntas.',
    'Letra mínima de 14 px en toda la interfaz.',
    'Barra de arriba más ancha para que quepan las 9 pestañas.',
    'Se corrigieron datos falsos o desfasados de la documentación, contrastándola con el código.',
], ['El diseño pedía 14 px y contraste de 4.5 a 1, y no se cumplían: se corrigió el color de las notas omitidas.'])
sesion('7.2 Repositorio en GitHub y publicación en Vercel (11:12)', [
    'Se creó el repositorio privado en GitHub.',
    'Se publicó la aplicación en Vercel: https://data-app-mocha.vercel.app',
], ['En Vercel se publica solo la aplicación: el servidor necesita Docker y Audiveris, que no caben ahí.'],
    evidencia='Captura de la aplicación publicada.')
sesion('7.3 Lectura real de PDF con Audiveris (12:13)', [
    'Se construyó el servidor en Docker con Audiveris 5.11.0.',
    'Se leyeron 4 partituras de la aplicación convertidas a PDF, de una página cada una y con 169 notas en total.',
    'Cada página tardó de 15 a 18 segundos.',
    'Acertó el 100 % de las alturas y el 92.9 % de altura y figura.',
    'Se probó el respaldo: con la aplicación apagada, el navegador abrió las lecciones y dibujó una partitura.',
], [
    'Docker Desktop se abre con un script propio y nunca con «Reset to factory defaults», que borraría las imágenes.',
], [
    'La prueba reveló un error que impedía leer cualquier PDF. Se corrigió.',
    'Audiveris confunde el dedo 3 de la digitación con un tresillo; sin digitación, las dos partituras afectadas dieron 100 %.',
    'Docker Desktop se cerraba al abrir con «El sistema no tiene acceso al archivo».',
], 'Tabla con los resultados de la lectura de PDF.')
sesion('7.4 Pruebas de interfaz con teclado simulado (13:01 y 13:35)', [
    'Pruebas de interfaz con Playwright y un teclado MIDI simulado.',
    'Pruebas del modo tiempo.',
], ['Las pruebas corren contra la versión de producción: así prueban lo que de verdad se publica.'],
    evidencia='Captura de las pruebas de interfaz corriendo.')
sesion('7.5 Ideas del día', [
    'Idea: una vista cascada para cualquier partitura, en la que las notas caigan sobre el teclado.',
    'Idea: una lección automática para cualquier partitura, por tramos, cada mano, lento y luego a tiempo.',
    'Las pruebas de interfaz encontraron 6 errores, 3 de ellos anteriores a la cascada. Se corrigieron.',
])
asesor()

# ---------------------------------------------------------------- 3-4 nov
dia('8. Martes 3 y miércoles 4 de noviembre de 2026 · Vista cascada')
sesion('8.1 Vista cascada y correcciones (commit del 4 de noviembre, 13:48)', [
    'Vista cascada: las notas caen sobre el teclado, en modo espera y en modo tiempo.',
    'Una tanda de pruebas toca completas las 72 partituras siguiendo solo la cascada, sin un error.',
    'Tercera actualización del documento del proyecto, con el avance al 4 de noviembre.',
    '304 pruebas unitarias, 7 del servidor y 60 de interfaz.',
], [
    'La cascada es una vista de la práctica y no un modo aparte: usa el mismo cursor y la misma calificación.',
    'En modo espera no se pide tocar una nota que sigue por una ligadura de valor: lo dice la lección 4.2.',
    'Recorrer las 72 partituras va en un comando aparte, porque tarda unos 8 minutos.',
], [
    'El modo espera pedía volver a tocar una nota ligada, cuando la lección enseña a tocarla una sola vez.',
    'Importar fallaba con «No hay un perfil activo» si llegaba antes que la base de datos. Ahora espera, con un límite de 15 segundos.',
], 'Captura de la vista cascada.')
asesor()

# ---------------------------------------------------------------- 5 nov
dia('9. Jueves 5 de noviembre de 2026 · Lección automática')
sesion('9.1 Lección automática para cualquier partitura (17:45)', [
    'La lección automática parte la pieza en tramos de 2 a 4 compases.',
    'Pasos: nota por nota, cada mano despacio mientras la aplicación toca la otra, las dos juntas, los tramos unidos de dos en dos y toda la pieza lenta y a tiempo.',
    'Funciona con las partituras incluidas y con las importadas, y guarda el avance por perfil.',
    'Manos, Desde y Hasta también en modo espera.',
    'Tocar libre con ritmo cuando el metrónomo está encendido.',
    'El servidor quita el tresillo falso y marca ese compás para revisarlo.',
    'Cuarta actualización del documento: la Introducción abre con la motivación del proyecto.',
], [
    'Cada mano al 60 % del tempo, juntas al 70 %, unir de dos en dos al 80 %.',
    'Aprender las notas sin prisa antes del metrónomo: por eso se agregó el paso nota por nota.',
    'El servidor corrige un tresillo solo si su voz se queda corta, y marca el compás para que el alumno lo confirme.',
    'Video a partitura solo acepta archivos y no enlaces: descargar de YouTube o TikTok va contra sus reglas.',
], [
    'En una pieza que repite los compases 1 a 8, el tramo 1 a 4 se volvía 1 a 8. Se corrigió.',
    'En las partituras de una sola mano, los pasos de mano izquierda de cinco lecciones se aprobaban sin tocar nada. Se corrigió.',
], 'Captura de la lección automática.')
asesor()

# ---------------------------------------------------------------- 7-8 nov
dia('10. Sábado 7 y domingo 8 de noviembre de 2026 · Video a partitura')
sesion('10.1 Video a partitura (7 de noviembre, 14:44)', [
    'Función experimental: lee en el navegador un video de notas que caen sobre un teclado.',
    'Localiza el teclado por los grupos de dos y de tres teclas negras, sigue cada bloque mientras cae y calcula cuándo empieza y cuánto dura cada nota.',
    'Separa las manos por el color de los bloques.',
    'Con un video real de TikTok de 1:42 salieron 290 notas, 132 BPM y 52 compases.',
    'Al guardar se escribe el nombre de la pieza.',
    '55 casos de prueba del detector de acordes; 427 pruebas unitarias.',
], [
    'La nota sale del lugar de la tecla y no de los letreros del video: da igual Do-Re-Mi o C-D-E.',
    'El video se lee en la computadora del alumno y no se sube a ningún lado.',
    'Si hay dos colores de bloque, la mano izquierda es la del color con las notas más graves.',
    'La octava la confirma el alumno, porque el video no la dice.',
], [
    'Un logo quieto o un bloque que crece sin caer se contaban como notas.',
    'El navegador repite o se salta cuadros en algunos videos; hubo que corregir el instante de cada cuadro.',
    'Algunas grabaciones se congelan a la mitad.',
], 'Captura de la herramienta Video a partitura.')
sesion('10.2 Medición del lector (8 de noviembre)', [
    'Se hicieron videos a partir de notas conocidas, en 9 estilos, y se leyeron sin ajustar el programa al ver los resultados.',
    'Bloques de color: F1 de 98.1 % en la primera medición y de 99.8 % en la segunda; 14 de 14 videos arriba de 90 %.',
    'Todos los estilos: 91.7 % y 94.4 %.',
    'Bloques blancos o grises: 63.7 % y 72.7 %.',
    'Solo se encienden las teclas: 71.7 %.',
    'Tempo correcto en 11 de 18 videos; compás correcto en 16 de 18.',
    '448 pruebas unitarias, 15 del servidor y 71 de interfaz.',
], ['Una nota cuenta como correcta si es la misma tecla y empieza a menos de 50 milisegundos de la original.'],
    ['Medir con notas conocidas, en lugar de revisarlo a ojo, mostró fallas que no aparecían en los videos con los que se programó.',
     'El tempo puede salir al doble o a la mitad: se pusieron botones para corregirlo.'],
    'Tabla 10 del informe (acierto de video a partitura).')
sesion('10.3 Cómo avanzó el lector de video, paso por paso', [
    '7 de noviembre: en un video de TikTok salían notas de las teclas vecinas por el destello blanco sobre cada tecla. Se cambió la altura a la que se leen los bloques.',
    '7 de noviembre: lectura por la zona de caída, con cada bloque completo en cada cuadro.',
    '7 de noviembre: grabaciones que se congelan y luego saltan; el lector reconoce el salto y no pierde la primera nota. Las 30 pruebas de video pasan solas.',
    '7 de noviembre: se probó con 3 videos más, de estilos distintos, de otros canales.',
    '8 de noviembre, primera medición: F1 de 98.1 % con bloques de color, 11 de 14 videos arriba de 90 %.',
    '8 de noviembre: una tecla que suena casi todo el video ya no desaparece. Con 18 videos nuevos: 99.8 % y 14 de 14 arriba de 90 %.',
    '8 de noviembre: mejor tempo y compás, con botones de mitad y doble. Tempo correcto en 11 videos, antes 10; equivocado en 1, antes 3.',
    '8 de noviembre: los bloques blancos y grises se leen como bloques. En 4 estilos nuevos sin efectos, de 99.8 a 100 %; antes, de 44 a 79 %.',
])
asesor()

# ---------------------------------------------------------------- 10 nov
dia('11. Martes 10 de noviembre de 2026 · Primera revisión del asesor')
sesion('11.1 Los 21 comentarios del asesor', [
    '«Va en bibliografía».',
    '«Falta la pregunta inicial».',
    '«Quitar las palabras, se tienen que ver como un texto uniforme».',
    '«Va al principio del texto».',
    '«Quitar palabra y dejar como párrafos continuos».',
    '«Colocar un salto de página por título».',
    '«Ampliar la información, debido a que es escasa la explicación».',
    '«Ampliar la información para alcanzar las 3 hojas».',
    '«Falta el cronograma de actividades».',
    '«Ajustar a 4 hojas».',
    '«¿Cuál es la propuesta de valor?».',
    '«No me dices por qué el usuario se alegraría con este software».',
    '«Explica la tabla según los beneficios hacia el usuario».',
    '«Explica de otra forma».',
    '«¿De qué teclado hablas?».',
    '«Colocar los costos».',
    '«Corrige el texto, quita sin fines de lucro».',
    '«Corrige el párrafo completo».',
    '«Costo bajo o mínimo».',
    '«¿Cómo se protege la metodología de enseñanza del sistema? ¿Cuál es el método?».',
    '«Quitar anexos».',
], evidencia='Una hoja de la copia del documento con los comentarios (revision/Proyecto_final_Data_revision_profesor_v1.docx).')
sesion('11.2 Cómo se atendieron', [
    'Las fuentes pasaron a las Referencias.',
    'El planteamiento del problema abre con la pregunta de investigación.',
    'Se quitaron las etiquetas en negritas al inicio de los párrafos.',
    'Un salto de página por título.',
    'Marco teórico en 3 hojas y Descripción del desarrollo en 4.',
    'Cronograma por fechas: lo hecho, según Git, y lo planeado hasta el 23 de diciembre.',
    'Propuesta de valor explicada con los beneficios para el usuario.',
    'Se nombró el teclado: Yamaha PSR-E383.',
    'Costos con total de $20,000: laptop $10,000, cable $300, teclado $5,349 y otros gastos $4,351.',
    '«Gratuita» pasó a «costo bajo o mínimo» y se quitó «sin fines de lucro».',
    'Se explicó el método de enseñanza y cómo se protege.',
    'Sin anexos.',
    'Quinta y sexta actualización del documento.',
], ['El método de enseñanza se protege por su expresión concreta, con registro en INDAUTOR y marca, y no como método: la ley de derecho de autor excluye los métodos.'])
sesion('11.3 Otros trabajos del día', [
    'La aplicación avisa cuando el teclado se desconecta a media sesión. Probado con el teclado simulado; falta con el PSR-E383.',
    'La prueba de interfaz de video usa una grabación fija, para que no falle con la computadora ocupada.',
    'Las pruebas unitarias corren sin navegador simulado donde no hace falta.',
    'Se propusieron las fechas planeadas del cronograma, hasta el 23 de diciembre.',
])
asesor('El asesor puede anotar aquí lo que observó al revisar el documento y firmar.')

# ---------------------------------------------------------------- 11 nov
dia('12. Miércoles 11 de noviembre de 2026 · Video a partitura con videos reales')
sesion('12.1 Lector de video y aviso de desconexión (8:28)', [
    'El lector ahora entiende intros y finales sin teclado, teclados con sombra o en 3D, marcas de agua, colores apagados y fondos que cambian de imagen.',
    'Tempo a la mitad o al doble y selector de compás en la pantalla.',
    'Un comando mide el lector con videos de notas conocidas y reales, antes y después de cada cambio.',
    'La aplicación avisa cuando el teclado se desconecta: «Se desconectó tu teclado. Revisa el cable USB y que esté encendido.» En modo tiempo la pasada se detiene sin calificarse.',
], [
    'Medir y probar con el mismo código que usa el alumno.',
    'Un video cuyo fondo cambia se lee por tramos: con un solo fondo, un recopilatorio de 3 minutos y medio daba 5 notas.',
    'Para probar con videos de internet se usan archivos con descarga directa de Wikimedia Commons e Internet Archive, no de YouTube ni de TikTok.',
], ['Con un video real de un estilo nuevo, la primera lectura explicó solo el 36 % de los bloques. Por eso la función se presenta como experimental.'],
    'Captura de la medición.')
sesion('12.2 Mediciones del día', [
    'Se validó la corrección del halo: los estilos con halo, destello o chispas se midieron completos.',
    'Se probaron 13 videos nuevos de Wikimedia Commons e Internet Archive.',
    'La lectura de respaldo, solo por las teclas, ya no da notas de más: F1 de 71.6 a 91.0 % en 6 videos.',
    'Tempo correcto en 78 de 86 videos, antes 73; equivocado en 1, antes 5.',
])
asesor()

# ---------------------------------------------------------------- 13-14 nov
dia('13. Viernes 13 y sábado 14 de noviembre de 2026 · Calidad, práctica y concurso')
sesion('13.1 Calidad del código (trabajo del 13, commit del 14 a las 7:44)', [
    'Revisión automática del código, de los tipos, de las pruebas y de la documentación con un solo comando.',
    'GitHub corre esa revisión en cada subida.',
    'Un programa compara la documentación con el código: rutas, comandos y cifras.',
    'Si una pantalla falla, sale un aviso con «Intentar otra vez» en lugar de quedarse en blanco.',
    'El alumno solo ve mensajes de error en español.',
    'El respaldo se revisa completo antes de importarlo.',
    'El título de la pestaña del navegador cambia con la sección.',
    '480 pruebas unitarias y 75 de interfaz.',
], [
    'Guardar o borrar nunca falla en silencio: si algo sale mal, aparece un aviso.',
    'La aplicación pide al navegador que no borre lo guardado cuando falte espacio.',
], ['Trece lugares mostraban al alumno mensajes de error en inglés.',
    'Si fallaba el guardado, el editor se quedaba en «Guardando…» para siempre.'])
sesion('13.2 Escalas, ritmo y escuchar la pasada (14 de noviembre, 8:33)', [
    'Herramientas → Escalas: 12 escalas mayores, 7 menores y 9 arpegios, con el dedo de cada nota.',
    'Herramientas → Ritmo: dos compases en tres niveles; cada golpe se califica.',
    'El resultado del modo tiempo deja escuchar la propia pasada y cómo va la partitura.',
    '18 lecciones empiezan con un calentamiento de repaso; hay 18 pasos de lectura y 9 de oído.',
    '513 pruebas unitarias y 77 de interfaz.',
], [
    'Las escalas se practican nota por nota: lo primero es la digitación.',
    'En la lectura de ritmo cuenta cualquier tecla: se califica cuándo se toca, no qué nota.',
    'La digitación de las escalas va escrita en una tabla; una prueba revisa que el pulgar nunca caiga en tecla negra.',
], evidencia='Captura del resultado con el botón «Mi pasada».')
sesion('13.3 Práctica de hoy (14 de noviembre, 9:10)', [
    'Inicio → Práctica de hoy: hasta tres repasos cortos hechos con el progreso del alumno.',
    '7 escalas menores armónicas y práctica de escalas con metrónomo.',
    'Saltar al contenido con el teclado de la computadora.',
    '528 pruebas unitarias y 79 de interfaz.',
], ['El repaso ya no depende de que el alumno se acuerde: la aplicación lo propone.'],
    evidencia='Captura de la Práctica de hoy.')
sesion('13.4 Convocatoria del concurso (14 de noviembre, tarde)', [
    'Se revisaron la convocatoria del XXIX Concurso Nacional de Prototipos y Proyectos de Emprendimiento 2027 y la guía de operación.',
    'Fechas: registro en el SIGPE del 9 al 20 de noviembre; fase local del 30 de noviembre al 18 de diciembre de 2026.',
    'El informe se adaptó al formato: sin portada ni índice, encabezado con número de registro y nombre, títulos en Arial 11, citas sin números y 26 páginas.',
    'Se agregó al informe el apartado de instrumentos de evaluación.',
    'Se elaboraron el manual de usuario, de 19 páginas, y el manual de instalación, de 13, con capturas reales de la aplicación.',
    'La aplicación cambió de nombre a Data Piano.',
    'Se corrieron las 79 pruebas de interfaz, se subió todo a GitHub y la versión publicada se actualizó (14:14).',
    'Se elaboró el cartel de 120 × 90 cm en tres paneles.',
], [
    'El asesor indicó que el proyecto participa como prototipo didáctico.',
    'El asesor indicó que el informe va sin anexos y que se trabaja con la guía que él entregó.',
    'Se acordó con el asesor el nombre Data Piano para la protección del proyecto.',
], evidencia='Primera hoja del informe con el encabezado nuevo. Vista reducida del cartel. Portada de los manuales.')
asesor('El asesor puede anotar aquí las indicaciones que dio ese día: modalidad didáctica, sin anexos y el nombre Data Piano.')

dia('14. Domingo 15 de noviembre de 2026 · Bitácora')
sesion('14.1 Guion de la bitácora', [
    'Se reunió el historial del proyecto para pasarlo a mano al libro de actas.',
    'Desde este día la bitácora se escribe el mismo día de cada actividad.',
])
sesion('14.2 Documentación al día y regla de trabajo', [
    'Se revisó qué documentación se había desfasado con los cambios del 14 de noviembre y se corrigió: el nombre Data Piano, el logotipo, dos referencias y el estado del cartel.',
    'Se anotaron en el registro de decisiones las 13 decisiones del 14 y 15 de noviembre que faltaban.',
    'Los programas que generan los manuales y este guion se guardaron en el repositorio, en la carpeta scripts/concurso.',
    'Se subió todo a GitHub.',
], [
    'Regla nueva: cada vez que se trabaja en el proyecto se actualizan, en la misma sesión, la documentación, la bitácora, los manuales y el informe.',
    'La bitácora del concurso es el libro de actas escrito a mano; este guion solo sirve para pasarla.',
], evidencia='Hoja con la regla de trabajo (docs/17-entorno-de-desarrollo.md).')
asesor()

dia('15. Lunes 16 de noviembre de 2026 · Mis canciones y pantalla de práctica')
sesion('15.1 Pedido de Fer: canciones propias y notas más grandes', [
    'Fer revisó la aplicación en su computadora y pidió tres cambios: un apartado propio para sus canciones, notas más grandes y legibles en la vista de notas que caen, y que no hubiera que bajar con el ratón para ver todo.',
    'Se propuso: el apartado Mis canciones con tarjetas; un panel lateral con los controles de la práctica; las notas con un alto mínimo para que su nombre siempre quepa; y pantallas que quepan sin scroll.',
    'Se programó en la laptop de ese día, con la documentación al día y una entrada nueva en esta bitácora.',
], [
    'Las notas cortas deben mostrar su nombre: un principiante se guía por el nombre, no solo por la columna.',
], problemas=[
    'Ese trabajo no se subió a GitHub en ese momento. Después la laptop se descompuso y se perdió; se rehízo el 21 de noviembre (abajo).',
], evidencia='Captura de la pantalla de práctica que Fer guardó antes de que fallara la laptop.')
asesor()

dia('16. Sábado 21 de noviembre de 2026 · Laptop nueva y trabajo rehecho')
sesion('16.1 Preparar la laptop nueva', [
    'La laptop de trabajo se descompuso. En una laptop nueva se bajó el proyecto de GitHub y se comprobó que estaba igual que la última versión subida, del 15 de noviembre.',
    'Se instalaron Node 24, pnpm y Python, y las dependencias del proyecto.',
    'Se confirmó que el trabajo del 16 de noviembre no estaba en GitHub y se decidió rehacerlo con lo que Fer recordaba y con sus capturas.',
], [
    'Regla nueva: los cambios se suben a GitHub en una rama apenas cada parte funciona, para no volver a perder trabajo.',
], evidencia='Captura del historial de GitHub con el último cambio del 15 de noviembre.')
sesion('16.2 Pestañas nuevas y Mis canciones', [
    'La barra pasó de 9 pestañas a 6: Inicio, Lecciones, Canciones, Ejercicios, Metrónomo y Progreso. Ajustes quedó en un engrane y Mi teclado en el indicador de conexión.',
    'Herramientas se repartió: los ejercicios (leer notas, ritmo, oído, escalas, acordes y tocar libre) en Ejercicios, y Grabar, MP3 a piano y Video a partitura en Canciones.',
    'Mis canciones quedó como apartado propio: una tarjeta por canción con su origen en color, fecha, tempo y mejor resultado; botones Tocar, Paso a paso, Corregir y Borrar; buscador y filtros.',
    'Las direcciones viejas de la aplicación llevan a su nuevo lugar.',
], [
    'Cada cosa queda junto a lo que se hace con ella: lo que se practica en Ejercicios y lo que crea una canción en Canciones.',
], evidencia='Captura de la barra con las seis pestañas y de Mis canciones.')
sesion('16.3 Práctica con panel lateral y notas que caen', [
    'Los controles de la práctica pasaron a un panel a la izquierda que se pliega; la partitura o las notas que caen ocupan todo el alto, con el teclado abajo.',
    'A 1366 × 768 la vista de notas que caen pasó de unos 200 a 480 píxeles de alto.',
    'Cada nota mide al menos 18 píxeles y su nombre llega a 14; en las teclas negras angostas el sostenido va en un segundo renglón.',
    'Se agregó Tamaño − / + para agrandar las notas o la partitura.',
    'Los modos se llaman A mi ritmo, Con el pulso y Solo ver, y la vista Cascada se llama Notas que caen.',
], [
    'Nombres que dicen qué pasa, para que un principiante entienda cada modo sin explicación.',
], evidencia='Captura de una canción en Notas que caen con el panel lateral.')
sesion('16.4 Ninguna pantalla con scroll', [
    'Toda pantalla ocupa justo la ventana. Si algo no cabe, primero se achica un poco (hasta 85 %) y, si ni así, se desplaza dentro de su panel, nunca la página.',
    'Lecciones muestra la lista de unidades a la izquierda y las lecciones de la elegida a la derecha. Progreso, Ajustes y el Metrónomo se partieron en pestañas.',
    'Se midieron todas las pantallas y el primer paso de las 45 lecciones a 1366 × 768: ninguna tiene scroll de página.',
    'Se actualizaron la documentación, los manuales (22 páginas el de usuario, con 14 capturas nuevas) y este guion. Quedan 539 pruebas unitarias y 83 de interfaz; se agregó una prueba de interfaz para las pestañas, Mis canciones, el panel y que no haya scroll.',
], [
    'No se achica más de 85 %: más abajo la letra quedaría demasiado pequeña.',
], evidencia='Capturas de Inicio, Lecciones y el Metrónomo, cada una completa en una sola pantalla.')
asesor()

# ---------------------------------------------------------------- resumen
B += [
    ('h1', '17. Cifras del proyecto (para una hoja de resumen)'),
    ('h2', 'Cómo crecieron las pruebas automáticas'),
    ('table', ['Fecha', 'Unitarias', 'Del servidor', 'De interfaz'], [
        ['29 de octubre, 7:50', '27', '—', '—'],
        ['29 de octubre, 8:22', '41', '—', '—'],
        ['29 de octubre, 8:35', '67', '—', '—'],
        ['29 de octubre, 9:06', '102', '—', '—'],
        ['1 de noviembre', '277', '—', '—'],
        ['4 de noviembre', '304', '7', '60'],
        ['7 de noviembre', '427', '—', '—'],
        ['8 de noviembre', '448', '15', '71'],
        ['13 de noviembre', '480', '15', '75'],
        ['14 de noviembre, 8:33', '513', '15', '77'],
        ['14 de noviembre, 9:10', '528', '15', '79'],
        ['21 de noviembre', '539', '15', '83'],
    ], [3300, 2000, 2000, 2048]),
    ('h2', 'Contenido'),
    ('table', ['Indicador', 'Cantidad'], [
        ['Lecciones en borrador', '45 (40 de las 10 unidades y 5 de la unidad extra)'],
        ['Partituras', '72, con digitación'],
        ['Cápsulas de cultura', '11'],
        ['Imágenes de las lecciones', '69'],
        ['Términos del glosario', '59'],
        ['Cambios registrados en Git', '%d, desde el 29 de octubre' % N_CAMBIOS],
    ], [4200, 5148]),
    ('h2', 'Errores que encontraron las pruebas'),
    ('step', '•\tEl modo espera pedía volver a tocar una nota ligada.'),
    ('step', '•\tLos pasos de mano izquierda de cinco lecciones se aprobaban sin tocar nada.'),
    ('step', '•\tUn error impedía leer cualquier PDF.'),
    ('step', '•\tUn tramo con repeticiones tomaba compases de más.'),
    ('step', '•\tImportar fallaba si llegaba antes que la base de datos.'),
    ('step', '•\tEl reloj del metrónomo podía quedarse sonando después de detenerlo.'),
    ('p', 'Para comprobar que las pruebas detectan fallas, el código se rompió a propósito de 16 maneras, y dos de ellas obligaron a reforzar las pruebas.'),

    ('h1', '18. Entradas que faltan por escribir'),
    ('p', 'Estas actividades todavía no ocurren. Se escriben en el libro el día en que se hagan, con lo que de verdad pase.'),
    ('table', ['Actividad', 'Qué anotar', 'Evidencia'], [
        ['Registro del proyecto en el SIGPE', 'Fecha y número de registro.', 'Copia del FOREG.'],
        ['Prueba con el PSR-E383 de lo agregado después del 29 de octubre', 'Qué funcionó y qué no: herramientas, MP3 a piano, Componer, uso sin internet, cascada, lección automática y video a partitura.', 'Fotos de la prueba.'],
        ['Medición de la detección y la latencia', 'Cómo se midió y los valores, comparados con las metas de 2 s y 50 ms.', 'Tabla con las mediciones.'],
        ['Prueba con el acompañamiento encendido', 'Por qué canales llegan el bajo y los acordes.', 'Captura de la pestaña Canales.'],
        ['Pruebas con 3 a 5 principiantes', 'Quiénes participaron, tiempo para terminar la Unidad 1, precisión en la Unidad 2 y dónde se atoraron.', 'Guía de observación llena y fotos con permiso.'],
        ['Revisión del maestro de música', 'Qué unidades revisó, qué corrigió y en cuántos intentos coincidió con la calificación de la aplicación.', 'Notas del maestro.'],
        ['Búsqueda en el IMPI y en Google Patents', 'Qué se buscó en cada portal y qué se encontró.', 'Capturas de las búsquedas.'],
        ['Preparación de la fase local', 'Ensayos de la demostración e impresión del informe, del cartel y de los manuales.', 'Fotos del ensayo.'],
        ['Fase local del concurso', 'Fecha, cómo salió la exposición y las observaciones del jurado.', 'Foto del stand.'],
    ], [2900, 3900, 2548]),
]

# ================================================================ anexos generados de los registros del proyecto
import io, re, json, glob, os, subprocess
ROOT = sys.argv[4]


def limpio(t):
    t = t.replace('`', '').replace('**', '')
    t = re.sub(r'(?<![\w*])\*(?!\s)([^*]+?)\*(?![\w*])', r'\1', t)
    t = re.sub(r'<(https?://[^>]+)>', r'\1', t)
    return t.strip()


def leer(rel):
    return io.open(os.path.join(ROOT, rel), encoding='utf-8').read().split('\n')


MESES = ['', 'ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']


def fecha(iso):
    y, m, d = iso.split('-')
    return '%d %s' % (int(d), MESES[int(m)])


# --- lecciones, partituras y capsulas
B.append(('h1', '19. Todo el contenido: las 45 lecciones'))
B.append(('p', 'Cada lección tiene pasos de varios tipos: explicación de Bit, «Pruébalo» en el teclado, preguntas, lectura, ritmo, oído, ejercicios con partitura, la canción de la unidad y la cápsula de cultura.'))
unidades = json.load(io.open(os.path.join(ROOT, 'public/contenido/unidades.json'), encoding='utf-8'))
unidades = unidades if isinstance(unidades, list) else unidades['unidades']
NOMBRE_TIPO = {'explicacion': 'explicación', 'pruebalo': 'pruébalo', 'quiz': 'pregunta', 'lectura': 'lectura', 'ritmo': 'ritmo', 'oido': 'oído',
               'ejercicio': 'ejercicio', 'cancion': 'canción', 'capsula': 'cápsula'}
total_pasos = 0
for n, u in enumerate(unidades, 1):
    nombre = 'Unidad extra' if u.get('extra') else 'Unidad %d' % n
    B.append(('h2', '%s · %s' % (nombre, u['titulo'])))
    filas = []
    for lid in u['lecciones']:
        lid = lid if isinstance(lid, str) else lid['id']
        d = json.load(io.open(os.path.join(ROOT, 'public/contenido/lecciones', lid + '.json'), encoding='utf-8'))
        tipos = {}
        for p in d['pasos']:
            tipos[p['tipo']] = tipos.get(p['tipo'], 0) + 1
        total_pasos += len(d['pasos'])
        num = ('A.%d' % int(lid[-2:])) if u.get('extra') else '%d.%d' % (n, int(lid[-2:]))
        filas.append([num, d['titulo'], str(len(d['pasos'])), ', '.join('%d de %s' % (c, NOMBRE_TIPO.get(t, t)) for t, c in tipos.items())])
    B.append(('table', ['Lección', 'Título', 'Pasos', 'Tipos de paso'], filas, [1100, 2900, 900, 4448]))

B.append(('h1', '20. Todo el contenido: las 72 partituras y las 11 cápsulas'))
indice = json.load(io.open(os.path.join(ROOT, 'public/contenido/partituras/indice.json'), encoding='utf-8'))
NOMBRE_PART = {'ejercicio': 'Ejercicio', 'ritmo': 'Ritmo', 'cancion': 'Canción'}
filas = []
for e in indice:
    autor = 'Original del proyecto' if e['compositor'] == 'Data' else e['compositor']
    filas.append(['Extra' if e['unidad'] == 11 else str(e['unidad']), e['titulo'], NOMBRE_PART.get(e['tipo'], e['tipo']), autor, str(e['tempo'])])
B.append(('table', ['Unidad', 'Partitura', 'Tipo', 'Autor', 'Tempo'], filas, [1000, 3500, 1300, 2548, 1000]))
B.append(('h2', 'Cápsulas de cultura'))
for f in sorted(glob.glob(os.path.join(ROOT, 'public/contenido/capsulas/*.md'))):
    B.append(('step', '•\t' + limpio(io.open(f, encoding='utf-8').readline().lstrip('# '))))

# --- commits
B.append(('h1', '21. Los %d cambios registrados en Git' % N_CAMBIOS))
B.append(('p', 'Cada renglón es un cambio guardado en el historial, con su fecha, su hora y su tamaño. Sirve para comprobar las fechas de las entradas.'))
log = subprocess.run(['git', '-C', ROOT, 'log', '--reverse', '--date=format:%Y-%m-%d %H:%M', '--format=@@%ad|%s', '--shortstat'],
                     capture_output=True, text=True, encoding='utf-8').stdout
filas = []
for bloque in log.split('@@')[1:]:
    lineas = [l for l in bloque.split('\n') if l.strip()]
    cuando, que = lineas[0].split('|', 1)
    stat = lineas[1] if len(lineas) > 1 else ''
    arch = re.search(r'(\d+) files? changed', stat)
    mas = re.search(r'(\d+) insertions?', stat)
    menos = re.search(r'(\d+) deletions?', stat)
    filas.append(['%s, %s' % (fecha(cuando[:10]), cuando[11:]), que[0].upper() + que[1:], arch.group(1) if arch else '', '+%s / −%s' % (mas.group(1) if mas else '0', menos.group(1) if menos else '0')])
B.append(('table', ['Fecha y hora', 'Cambio', 'Archivos', 'Líneas'], filas, [1700, 5000, 1000, 1648]))

# --- tareas por semana
B.append(('h1', '22. Tareas terminadas, por semana del plan'))
B.append(('p', 'Tomadas de la lista de tareas del proyecto. Cada una dice qué se hizo, cuándo y qué falta probar.'))
bl = leer('docs/18-backlog.md')
en = False
for l in bl:
    if l.startswith('## Semana'):
        en = True
        B.append(('h2', l[3:]))
    elif l.startswith('## ') or l.startswith('# '):
        en = False if not l.startswith('## Semana') else en
    elif en and l.startswith('- [x] '):
        B.append(('step', '•\t' + limpio(l[6:])))

# --- decisiones
B.append(('h1', '23. Registro completo de decisiones'))
B.append(('p', 'Todas las decisiones del proyecto con su fecha y su motivo, como constan en el registro de decisiones. Los nombres en inglés son archivos o piezas del programa.'))
por_fecha = {}
for l in leer('docs/14-decisiones.md'):
    m = re.match(r'\| (\d{4}-\d{2}-\d{2}) \| (.*) \| (.*) \|\s*$', l)
    if m:
        por_fecha.setdefault(m.group(1), []).append([limpio(m.group(2)), limpio(m.group(3))])
total_dec = 0
for f in sorted(por_fecha):
    total_dec += len(por_fecha[f])
    B.append(('h2', '%s de 2026 (%d decisiones)' % (fecha(f), len(por_fecha[f]))))
    B.append(('table', ['Decisión', 'Motivo'], por_fecha[f], [5000, 4348]))

# --- pruebas
B.append(('h1', '24. Qué revisa cada grupo de pruebas'))
pr = leer('docs/10-pruebas.md')
unit, e2e = [], []
for l in pr:
    m = re.match(r'\| `([^`]+)` \| (.*) \|\s*$', l)
    if m:
        (e2e if m.group(1).startswith('e2e/') else unit).append([m.group(1), limpio(m.group(2))])
B.append(('h2', 'Pruebas de interfaz, con un teclado simulado (%d grupos)' % len(e2e)))
B.append(('table', ['Archivo', 'Qué prueba'], e2e, [2600, 6748]))
B.append(('h2', 'Pruebas unitarias y del servidor (%d archivos)' % len(unit)))
B.append(('table', ['Archivo', 'Qué prueba'], unit, [3200, 6148]))

# --- pendientes
B.append(('h1', '25. Pendientes del proyecto'))
B.append(('p', 'Lo que la lista de tareas tiene sin terminar al 21 de noviembre de 2026. Cada uno se anota en la bitácora el día en que se haga.'))
for l in bl:
    if l.startswith('- [ ] '):
        B.append(('step', '•\t' + limpio(l[6:])))

print('lecciones: pasos', total_pasos, '| decisiones', total_dec, '| commits', len(filas), '| unit', len(unit), 'e2e', len(e2e))
build(base, out, 'DATA · Guion para la bitácora', B, '.')
print('ok', len(B))
