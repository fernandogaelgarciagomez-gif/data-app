# -*- coding: utf-8 -*-
import sys, os
sys.path.insert(0, sys.argv[1])
from manual_gen import build
from graficas_bitacora import graficas

base, out = sys.argv[2], sys.argv[3]
import subprocess as _sp
N_CAMBIOS = len(_sp.run(['git', '-C', sys.argv[4], 'log', '--format=%h'], capture_output=True, text=True).stdout.split())
B = []

# Cuántas pruebas había en cada momento (fecha y hora fija del cambio en Git)
PRUEBAS = [
    ['29 de octubre, 7:50', '27', '—', '—'],
    ['29 de octubre, 8:22', '41', '—', '—'],
    ['29 de octubre, 8:35', '67', '—', '—'],
    ['29 de octubre, 9:06', '102', '—', '—'],
    ['1 de noviembre, 11:05', '277', '—', '—'],
    ['4 de noviembre, 13:48', '304', '7', '60'],
    ['7 de noviembre, 14:44', '427', '—', '—'],
    ['8 de noviembre, 10:00', '448', '15', '71'],
    ['14 de noviembre, 7:44', '480', '15', '75'],
    ['14 de noviembre, 8:33', '513', '15', '77'],
    ['14 de noviembre, 9:10', '528', '15', '79'],
    ['21 de noviembre, 13:42', '539', '15', '83'],
]
G = graficas(sys.argv[4], os.path.join(os.path.dirname(os.path.abspath(out)), 'graficas'), PRUEBAS)


def figura(nombre, pie):
    ruta, proporcion = G[nombre]
    B.append(('img', ruta, pie, proporcion))


def dia(titulo):
    B.append(('h1', titulo))


def asesor(texto=None):
    B.append(('note', '**Observaciones del asesor.** ' + (texto or 'Dejar de 4 a 6 renglones en blanco para que el asesor escriba su comentario y firme.')))


B += [
    ('cover', 'GUION PARA LA BITÁCORA', 'Data: aplicación web para aprender piano desde cero con un teclado MIDI', [
        'Versión extendida · Todo el proyecto, día por día',
        'Este documento NO es la bitácora: es la guía para escribirla a mano en el libro de actas.',
        '',
        'Autor: Fernando Gael García Gómez',
        'Asesor: Mtro. Gustavo Arturo Martínez Ríos',
        'Elaborado el 15 de noviembre de 2026 · actualizado el 25 de noviembre',
    ]),
    ('toc',),

    ('h1', '1. Cómo usar este guion'),
    ('p', 'Aquí está la historia de mi proyecto, día por día, contada como un diario: lo que hice, por qué lo decidí así, lo que salió mal y cómo lo resolví. La armé con el historial de Git (%d cambios guardados), mi registro de decisiones y la documentación, para no olvidar nada. La escribí como yo lo platicaría, para que pasarla a mano al libro de actas sea natural.' % N_CAMBIOS),
    ('p', 'La guía del concurso pide que la bitácora sea un libro de actas foliado, escrito a mano, con las actividades, evidencias pegadas y la participación continua del asesor. Estos son los pasos que sigo:'),
    ('step', '1.\tCompro un libro de actas y numero todas las hojas arriba a la derecha, a mano o con foliador, de preferencia en rojo.'),
    ('step', '2.\tHago la portada con el nombre del proyecto, el autor y los asesores. Lleva la firma del titular del departamento de vinculación y el sello del plantel.'),
    ('step', '3.\tEscribo cada sesión con mis palabras. El guion es un recordatorio, no un texto para copiar: elijo los puntos que mejor cuentan lo que pasó ese día.'),
    ('step', '4.\tPego la evidencia que se sugiere, impresa en pequeño: capturas, gráficas, tablas o fotos.'),
    ('step', '5.\tAl final de cada día dejo el espacio «Observaciones del asesor».'),
    ('step', '6.\tLe pido al asesor que escriba sus comentarios y firme todas las hojas, por ambos lados.'),
    ('step', '7.\tDe aquí en adelante escribo el mismo día en que trabajo.'),
    ('note', '**Sobre las fechas y las horas.** Cada sesión lleva una sola hora fija: la hora en que quedó guardado el cambio en Git. Cuando una sesión no dejó un cambio guardado (por ejemplo, el día de la idea o la revisión del asesor), anoto la hora en que empecé a trabajar. Las entradas anteriores al 15 de noviembre las paso al libro a partir de estos registros, y así se lo digo al asesor. Sus firmas y comentarios llevan la fecha en que de verdad los escribe.'),
    ('p', 'Las sanciones de la guía por la bitácora son de hasta 3 puntos: 1 si no se ve la retroalimentación continua del asesor, 1 si no es congruente con el desarrollo del proyecto y 1 si no tiene el formato de libro de actas foliado. Además vale 5 puntos de la rúbrica.'),
]
figura('ciclo_de_trabajo', 'Lo que hago en cada sesión de trabajo. Se puede pegar en las primeras hojas del libro.')

B += [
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
        ['Dedicación', '4 horas diarias.'],
        ['Aplicación publicada', 'https://data-app-mocha.vercel.app'],
    ], [2600, 6748]),
]
figura('linea_de_tiempo', 'Los días más importantes del proyecto, del 28 de octubre al 25 de noviembre de 2026.')
B += [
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

# ---------------------------------------------------------------- entradas en forma de relato
def relato(titulo, hora, parrafos, evidencia=None):
    """Una sesión contada como diario: párrafos corridos. Un renglón que empieza con '•' se pone como viñeta."""
    B.append(('h2', '%s (%s)' % (titulo, hora)))
    for p in parrafos:
        B.append(('step', p.replace('• ', '•\t', 1)) if p.startswith('• ') else ('p', p))
    if evidencia:
        B.append(('p', '**Qué pegar en el libro:** ' + evidencia))


# ---------------------------------------------------------------- 28 oct
dia('3. Miércoles 28 de octubre de 2026 · Donde empezó todo')
relato('3.1 Cambié de idea', '16:00', [
    'Hoy tomé una decisión que cambió todo el proyecto. Tenía pensado hacer una app de mecánica de motos, pero la verdad es que lo que yo quería era aprender a tocar el piano, y no encontraba nada en español que me enseñara desde cero usando mi propio teclado. Así que pensé: si no existe, la hago yo.',
    'Decidí que la app sería para cualquier persona que empieza, sin importar la edad, y que arrancaría desde lo más básico. La llamé Data, y le inventé un guía para que el alumno no se sienta solo: Bit, un oso androide. Me puse la meta de trabajar en ella 4 horas cada día.',
    'Después me senté a decidir lo importante. La hice como página web y no como app de celular, porque Chrome ya sabe hablar con teclados musicales (Web MIDI) y así iba a avanzar mucho más rápido. Las lecciones las escribo con mis propias palabras; uso tres libros (Michael Aaron, Vanesa Cordantonopulos y Beyer) solo para saber en qué orden enseñar los temas, y en las canciones nada más uso piezas de dominio público, tradicionales arregladas por mí o mías. No quería tener problemas de derechos de autor.',
    'También decidí que todas las partituras se guardarían por dentro en un mismo formato, MusicXML, para que la app funcione igual sin importar de dónde venga la canción. La guitarra la dejé para después porque no manda señales MIDI. Las notas se llaman Do, Re, Mi (con opción a A, B, C), el teclado es de 61 teclas (con opción a 88) y quien no tenga teclado puede tocar con el ratón o con la computadora. Para motivar puse estrellas, rachas, logros y un Bit que va cambiando, pero sin exagerar. El estilo lo imaginé oscuro, como de ciencia ficción.',
    'Por último elegí las herramientas: React y TypeScript para programar, Vercel para publicar y un repositorio privado. Como mi laptop solo tiene 8 GB de memoria, el trabajo pesado iría en un servidor aparte, con un respaldo en Docker. Y me prometí algo: no programar nada hasta tenerlo todo documentado.',
], 'La lista de decisiones del día y un dibujo o boceto de Bit.')
relato('3.2 Escribí todo antes de programar', '17:30', [
    'Cumplí lo que me prometí y pasé la tarde escribiendo. Hice la documentación completa del proyecto: qué quiero lograr, hasta dónde llega, cómo se arma por dentro, los contenidos, los derechos de autor, las pantallas, el plan de trabajo, los riesgos, las pruebas, un glosario y hasta una guía de diseño. Fue mucho, pero me dio mucha claridad.',
    'También escribí una guía para redactar las lecciones: una sola idea por pantalla y frases cortas, como si le explicara a un amigo. Con esa guía hice el borrador de las Unidades 1 y 2. Decidí que cada explicación no pasaría de 60 palabras, que la canción y la cápsula de cultura irían al final de cada unidad, y dejé fuera «Los pollitos dicen» hasta estar seguro de su melodía.',
], 'El índice de la documentación y una hoja del guion de lecciones.')
relato('3.3 La prueba que más me preocupaba', '19:30', [
    'En la noche llegó el momento de la verdad: si mi teclado no se comunicaba con el navegador, todo lo que había planeado no servía de nada. Conecté mi Yamaha PSR-E383 a la laptop con el cable USB y abrí una página de prueba en Chrome.',
    'Windows lo reconoció solito como «Digital Keyboard», sin instalar nada. Cada tecla que tocaba llegaba al navegador por el canal 1, con su fuerza (entre 30 y 124, de un máximo de 127), y aunque tocara varias notas casi al mismo tiempo, llegaban todas. El Do central apareció como la nota 60, tal como dice el estándar. También funcionó en Brave. Fue un alivio enorme.',
    'Pero también me llevé una sorpresa: el acompañamiento automático del teclado también se manda por el cable, por los canales 9 y 10. Si no me hubiera dado cuenta, la app habría contado esos sonidos como errores del alumno. Por eso decidí calificar solo el canal 1. Y como Windows dice que el teclado es de «Microsoft Corporation» y no de Yamaha, la app lo reconoce por el nombre del puerto.',
], 'Una foto del teclado conectado a la laptop y la Tabla 7 del informe (resultados de la prueba de conexión).')
asesor()

# ---------------------------------------------------------------- 29 oct
dia('4. Jueves 29 de octubre de 2026 · El día que nació la app')
B.append(('p', 'Este fue el día más largo de todo el proyecto. Empecé muy temprano, seguí en la tarde y terminé de noche. Cuando por fin cerré la laptop, ya existía la aplicación, sabía calificar lo que tocaba y tenía el borrador de las 10 unidades.'))
relato('4.1 Los cimientos', '7:50', [
    'Arranqué creando el proyecto con Vite, React, TypeScript y Tailwind. Lo primero que quise ver funcionando fue el teclado: conecté la app por Web MIDI y logré que reconociera mi PSR-E383, que se diera cuenta cuando lo conecto o lo desconecto y que ignorara el acompañamiento. Luego hice un teclado en pantalla que se ilumina con cada nota que toco, y que también se puede tocar con el ratón o con el teclado de la computadora.',
    'Hice la pantalla «Mi teclado», donde se ve si está conectado, la última nota, la fuerza y los canales. Agregué las lecciones de las Unidades 1 y 2 y escribí 27 pruebas automáticas. Decidí instalar las letras como paquetes y no desde internet, porque quiero que la app funcione sin conexión, y que el permiso del teclado se pida en «Mi teclado» para explicar primero para qué sirve.',
    'No todo salió a la primera: Python no se quiso instalar de forma automática y lo tuve que instalar a mano, y pnpm tampoco funcionó al principio en Windows, así que lo instalé de otra manera.',
], 'Una captura de la pantalla Mi teclado.')
relato('4.2 No me gustó cómo se veía', '8:00', [
    'La primera versión era color cian y, siendo honesto, se veía sin vida. Así que la rehice en morado y magenta, con un fondo animado de nebulosas, estrellas y una cuadrícula en el piso, y unos haces de luz que salen de las teclas mientras las sostengo. Para quien se maree con tanto movimiento, la app respeta la opción de «reducir movimiento» del sistema.',
], 'Una captura de la pantalla de Inicio.')
relato('4.3 Ver lo que toco en un pentagrama', '8:22', [
    'Me emocionó mucho esta parte: hice «Tocar libre», donde todo lo que toco aparece escrito en un pentagrama, con acordes y sostenidos. También hice la biblioteca de partituras con las 9 de la Unidad 2 y un visor con un cursor que va marcando en el teclado la tecla que sigue.',
    'Le puse sonido de piano a la laptop y la opción de que suene por las bocinas del teclado. Eso sí, lo que toco en el teclado no se repite en sus bocinas, porque se escucharía doble. Pasé los ajustes a su propia pantalla, organicé todo en pestañas y separé las pantallas pesadas para que la app cargue más rápido (el archivo principal bajó de 2.6 MB a 0.5 MB). Ya iba en 41 pruebas.',
], 'Una captura de Tocar libre con notas escritas.')
relato('4.4 La app aprende a calificar', '8:35', [
    'Esta es la parte que convierte la app en un maestro: saber si toqué bien o mal. Primero hice que cada partitura se convirtiera en una lista de notas esperadas, con su tiempo, su duración, su mano y su dedo. Luego hice el motor de calificación, que revisa cada nota y dice si llegó a tiempo, tarde, si fue equivocada, si me la salté o si toqué de más, y al final da un porcentaje y estrellas.',
    'También hice el modo espera, que es perfecto para empezar: el cursor no avanza hasta que tocas la nota correcta, y si te equivocas, la tecla parpadea en rojo y te da una pista. Para principiantes, una nota cuenta como a tiempo si llega en menos de 100 milisegundos. Una estrella es con 60 %, dos con 80 % y tres con 95 %. Ya eran 67 pruebas.',
], 'Una captura de una partitura en modo espera.')
relato('4.5 Más lecciones: Unidades 3, 4 y 5', '9:03', [
    'Me puse a escribir contenido. La Unidad 3 enseña la clave de Fa y la mano izquierda, y su canción es «El vals de Bit», que compuse yo porque la Canción de cuna de Brahms no cabía en la posición que se enseña ahí. La Unidad 4 trata del legato y de tocar con las dos manos, con Martinillo; la Unidad 5, de sostenidos, bemoles y la escala mayor, con el inicio de Para Elisa y «Tres teclas negras». Cada una tiene su cápsula de cultura, como la de Juventino Rosas y el vals.',
    'Para que las partituras salieran bien tuve que mejorar el programa que las genera: ahora escribe clave de Fa, dos manos, silencios, puntillos, alteraciones, ligaduras, acentos y los números de los dedos. Salieron 24 partituras nuevas. Cuidé que cada canción solo usara lo que ya se enseñó; por ejemplo, Martinillo va en negras porque la corchea llega hasta la Unidad 7.',
], 'Una partitura de la Unidad 3 impresa en pequeño.')
relato('4.6 Un respiro para documentar', '9:06', [
    'Antes de seguir, actualicé la documentación con lo que llevaba: el estado del proyecto, la tabla de avance por semana y las 102 pruebas que ya existían. También hice una lista de cosas puntuales para que las revise un maestro de música.',
])
relato('4.7 De regreso en la tarde', '16:25', [
    'Volví a trabajar en la tarde y lo primero que noté al probar fue algo que me molestaba: tenía que bajar la página para ver el teclado. Lo arreglé para que la partitura ocupe justo el alto de la ventana y se mueva sola siguiendo al cursor.',
])
relato('4.8 Un metrónomo', '16:31', [
    'Hice un metrónomo con tempo, compás y clic, y abrí la pestaña Herramientas para ponerlo ahí. Me aseguré de que el metrónomo, la práctica y la calibración usen el mismo reloj, para que todo mida el tiempo igual.',
])
relato('4.9 Tocar con el pulso', '16:39', [
    'Con el metrónomo listo pude hacer el modo tiempo, donde ya no se espera al alumno: hay que tocar al ritmo. Tiene una cuenta antes de empezar, se puede repetir un pedazo, bajar la velocidad o practicar una sola mano. Al terminar aparecen los resultados encima de la partitura, con un mapa que muestra qué compases salieron bien, para poder repetir en ese mismo momento.',
    'Pensé mucho en los detalles: el cursor llega a cada nota un poquito antes, para alcanzar a verla; la velocidad que sube sola nunca pasa del tempo original; y el mejor intento solo cuenta si tocas la pieza completa, con las dos manos y a velocidad normal.',
], 'Una captura del resultado del modo tiempo.')
relato('4.10 Medir el retraso', '16:42', [
    'Cada computadora tiene un pequeño retraso entre que tocas y que suena. Hice una calibración en Mi teclado → Latencia: suenan 12 clics, escuchas 4 y tocas 8, y la app toma el valor del medio para que un toque distraído no eche a perder el resultado.',
], 'Una captura de la calibración de latencia.')
relato('4.11 La Unidad 6', '16:48', [
    'Escribí la Unidad 6, sobre Sol mayor. Aquí está el primer ejercicio de una lección que se toca con el pulso: la escala de Sol mayor. El Minueto en Sol lo dejé solo para la mano derecha y sin corcheas, para no adelantar temas.',
])
relato('4.12 El clic sale del teclado', '16:56', [
    'Hice que el clic del metrónomo suene por las bocinas del propio teclado (o por la laptop, o por los dos). Lo programé con la hora exacta de Web MIDI, para que suene a tiempo aunque la computadora esté ocupada.',
])
relato('4.13 Lecciones de verdad, con Bit', '17:37', [
    'Esta fue una de las partes más grandes del día. Hice el motor de lecciones, la ruta con candados y estrellas, y el progreso: la racha, los minutos y los logros se guardan en el navegador. Bit evoluciona conforme avanzas, narra las lecciones con voz y hay perfiles para que varias personas usen la misma computadora.',
    'Preferí guardar todo en el navegador en lugar de hacer cuentas en línea, para que funcione desde ya y sin internet. Y decidí que las estrellas de una lección sean las del paso que peor salió: tres estrellas tienen que significar que todo salió bien.',
], 'Una captura de la ruta de lecciones y otra de Progreso.')
relato('4.14 Unidades 7 y 8', '17:46', [
    'Escribí la Unidad 7, de corcheas y puntillos, y la 8, de intervalos. Agregué pasos para entrenar el oído. Algunas canciones que tenía pensadas, como La cucaracha y Can-can, las cambié por piezas mías mientras el maestro verifica las melodías.',
])
relato('4.15 Traer tus propias partituras', '18:40', [
    'Quería que la app no se limitara a mis canciones, así que hice que se puedan importar partituras en MusicXML y MIDI. La app las explica sola y tiene un editor para corregir notas por compás y por mano. Hice mi propio detector de acordes, porque solo necesito los básicos.',
], 'Una captura de la tarjeta Tus partituras.')
relato('4.16 Leer partituras en PDF', '18:45', [
    'Hice un pequeño servidor con FastAPI y Audiveris que lee partituras en PDF. Atiende una a la vez y borra los archivos una hora después. La opción de PDF solo aparece si el servidor está listo, porque prefiero no ofrecer algo que va a fallar.',
])
relato('4.17 Las Unidades 9 y 10', '18:55', [
    'Cerré el contenido con la Unidad 9, de acordes y acompañamiento, y la 10, de expresión. Para eso el generador y la calificación aprendieron matices, staccato y repeticiones.',
], 'La Figura 1 del informe o el diagrama de arquitectura que va al final de este día.')
relato('4.18 Lo que probé y cómo terminó el día', '19:05', [
    'Antes de cerrar probé lo que hice: toqué con el ratón y con la computadora, practiqué la Oda a la alegría en modo espera, completé la lección 1.1 de principio a fin y probé la calibración con un retraso simulado de 60 ms (midió 52).',
    'Al final del día las 10 unidades ya tenían borrador. Estaba cansado pero muy contento. Me faltaba probarlo todo con el teclado real y que lo revisara un maestro de música.',
])
figura('arquitectura', 'Cómo se conectan las partes de Data Piano. Sirve como evidencia del 29 de octubre.')
asesor()

# ---------------------------------------------------------------- 31 oct
dia('5. Sábado 31 de octubre de 2026 · Con el teclado de verdad')
relato('5.1 La prueba con mi teclado', '7:30', [
    'Antes de agregar más cosas, quise saber si lo del jueves funcionaba de verdad. Conecté mi PSR-E383 y lo probé todo: la conexión, el sonido por las bocinas, el clic del metrónomo, el modo espera, el modo tiempo, la calibración y las lecciones. Todo funcionó.',
    'Lo que me faltó fue medir con cronómetro qué tan rápido detecta las notas, y probar con el acompañamiento encendido. Lo dejé anotado como pendiente.',
], 'Una foto de la prueba con el teclado.')
relato('5.2 Poner los papeles al día', '7:57', [
    'Anoté la prueba en la documentación, corregí algunas cosas que no cuadraban y actualicé el documento del proyecto con el avance, los resultados y las conclusiones. También revisé que cada unidad tuviera al menos un repaso, y agregué los que faltaban.',
])
relato('5.3 Herramientas y canciones desde un MP3', '8:30', [
    'Hice varias herramientas: un diccionario de acordes, un entrenamiento de oído y un juego de lectura contra reloj. Pero lo que más me emocionó fue «MP3 a piano»: le das una canción en audio y la app saca el tempo, la tonalidad, la melodía y los acordes, y te arma un arreglo en tres niveles. Todo pasa en tu computadora, sin subir el audio a ningún lado.',
    'También escribí una unidad extra de acordes para acompañar canciones. Al nivel más bajo lo llamé «Básico» y no «Fácil», porque a nadie le gusta sentir que algo «fácil» le cuesta trabajo.',
], 'Una captura de la pestaña Herramientas.')
relato('5.4 El metrónomo se merecía su lugar', '8:59', [
    'Me di cuenta de que el metrónomo es lo que más uso al practicar, así que le di su propia pestaña. Le puse 8 sonidos, acentos, más compases, subida automática de velocidad y un temporizador. Lo mejor es «Tu pulso»: te dice si cada nota que tocas va a tiempo, adelantada o atrasada.',
    'Encontré un error molesto: a veces el metrónomo seguía sonando después de detenerlo. Lo corregí.',
], 'Una captura de la pestaña Metrónomo.')
relato('5.5 Componer mis propias piezas', '9:37', [
    'Hice la pestaña Componer: tocas con el metrónomo y, al detenerte, la app escribe la partitura de lo que tocaste. Se puede guardar en MusicXML, MIDI o PDF. La librería que escribía los MIDI ponía mal la armadura, así que esa parte la escribí yo.',
])
relato('5.6 Que funcione sin internet', '10:01', [
    'Hice que la app funcione sin internet y se pueda instalar como un programa. Guarda las lecciones, las partituras y todo lo necesario (5.9 MB). Le hice íconos nuevos y un respaldo con Docker que levanta todo con un solo comando. Cuando hay una versión nueva, la app pregunta antes de actualizarse, para no cortar a nadie a media lección.',
], 'Una captura de Ajustes → Sin internet.')
relato('5.7 Bit cobra vida', '15:39', [
    'En la tarde me dediqué a Bit. Lo armé en 3D, con sus 10 mejoras, una por cada unidad. Ahora explica las lecciones con su voz, celebra cuando te va bien, te anima cuando no, y hasta baila en Tocar libre. Mientras tocas se hace pequeño en una orilla, para que no te distraiga de la partitura.',
], 'Una captura de Bit en una lección.')
relato('5.8 Lo que quedó probado y lo que no', '16:00', [
    'Al final hice una demostración completa: toqué y califiqué una canción entera con mi teclado y todo funcionó. Probé MP3 a piano con un audio de prueba y acertó el tempo, la tonalidad y los acordes, aunque me falta probarlo con canciones reales. Las herramientas nuevas, Componer y Bit en 3D quedaron sin probar con el teclado.',
])
asesor()

# ---------------------------------------------------------------- 1 nov
dia('6. Domingo 1 de noviembre de 2026 · Detalles que se notan')
relato('6.1 Pulir', '11:05', [
    'Hoy no agregué nada grande; me dediqué a que todo se viera y se sintiera mejor. Agregué opciones para agrandar el texto, ver la partitura como en papel o calmar las animaciones (que también ayuda en computadoras lentas). Le puse sonidos a los botones y arreglé detalles de la partitura y de las pestañas.',
    'Dibujé las 69 imágenes de las lecciones, escribí el guion de la demostración y el primer borrador del cartel. Ya iba en 277 pruebas.',
], 'Dos o tres imágenes de las lecciones y una captura de Ajustes → Pantalla.')
asesor()

# ---------------------------------------------------------------- 2 nov
dia('7. Lunes 2 de noviembre de 2026 · La app sale al mundo')
relato('7.1 Imágenes y letra más grande', '10:32', [
    'Puse las 69 imágenes en las lecciones e hice una galería para revisarlas todas juntas. Revisando el diseño me di cuenta de que no estaba cumpliendo lo que yo mismo había escrito: la letra debía medir al menos 14 píxeles y tener buen contraste. Lo corregí en toda la app.',
])
relato('7.2 ¡Publicada!', '11:12', [
    'Subí el proyecto a GitHub y publiqué la app en Vercel. Desde hoy cualquiera puede abrirla en https://data-app-mocha.vercel.app. Fue muy emocionante verla en internet.',
], 'Una captura de la app publicada.')
relato('7.3 Leer un PDF de verdad', '12:13', [
    'Armé el servidor en Docker y le di 4 partituras en PDF con 169 notas en total. Tardó entre 15 y 18 segundos por página, acertó todas las alturas de las notas y el 92.9 % de las figuras. Gracias a esta prueba encontré un error que no dejaba leer ningún PDF, y lo arreglé.',
    'Descubrí que Audiveris confunde el número de dedo 3 con un tresillo. Docker Desktop también me dio lata: se cerraba solo al abrir.',
], 'Una tabla con los resultados de la lectura de PDF.')
relato('7.4 Que la computadora pruebe sola', '13:01', [
    'Hice pruebas automáticas de la interfaz con Playwright y un teclado simulado: la computadora abre la app y «toca» como si fuera una persona. Corren sobre la versión que se publica, para probar exactamente lo que ve la gente.',
], 'Una captura de las pruebas de interfaz corriendo.')
relato('7.5 Pruebas del modo tiempo', '13:35', [
    'Agregué pruebas automáticas para el modo tiempo. Entre todas encontraron 6 errores, y tres de ellos ya existían desde antes sin que me diera cuenta. Los corregí todos.',
])
relato('7.6 Dos ideas', '13:50', [
    'Antes de cerrar anoté dos ideas que me dieron vueltas en la cabeza: que las notas de cualquier partitura cayeran sobre el teclado, y que cualquier canción se pudiera convertir en una lección por partes.',
])
asesor()

# ---------------------------------------------------------------- 3-4 nov
dia('8. Martes 3 y miércoles 4 de noviembre de 2026 · Notas que caen')
relato('8.1 Las notas caen sobre el teclado', '13:48', [
    'Durante dos días hice realidad la primera idea: ahora las notas caen sobre el teclado y cada una aterriza justo en la tecla que hay que tocar. Es la forma más visual de aprender una canción. Para estar seguro de que funcionaba, hice que la computadora tocara las 72 partituras completas siguiendo solo las notas que caen, y no se equivocó ni una vez.',
    'En el camino encontré dos errores: el modo espera pedía tocar dos veces una nota ligada (cuando la lección enseña a tocarla una sola vez) y a veces importar fallaba si la app no terminaba de cargar. Los dos quedaron corregidos. También actualicé por tercera vez el documento del proyecto.',
], 'Una captura de las notas que caen.')
asesor()

# ---------------------------------------------------------------- 5 nov
dia('9. Jueves 5 de noviembre de 2026 · Una lección para cualquier canción')
relato('9.1 La lección automática', '17:45', [
    'Hoy hice realidad la segunda idea. Ahora cualquier canción se convierte en una lección guiada, como si un maestro te la fuera enseñando por partes: primero la divide en pedacitos de 2 a 4 compases, luego te enseña las notas sin prisa, después cada mano por separado mientras la app toca la otra, luego las dos juntas, une los pedazos y al final tocas toda la pieza, primero lento y luego a velocidad normal.',
    'Agregué el paso de aprender nota por nota porque me di cuenta de que primero hay que conocer las notas y después preocuparse por el ritmo. Encontré y corregí dos errores: uno en las canciones con repeticiones y otro que dejaba pasar ejercicios de mano izquierda sin tocar nada. También actualicé el documento: ahora la Introducción empieza contando por qué hago este proyecto.',
], 'Una captura de la lección automática.')
asesor()

# ---------------------------------------------------------------- 7-8 nov
dia('10. Sábado 7 y domingo 8 de noviembre de 2026 · De un video a una partitura')
relato('10.1 La app aprende a leer videos', '14:44', [
    'En internet hay muchísimos videos de piano con notas que caen. Me pregunté si la app podría ver uno de esos videos y sacar la partitura. Me tomó todo el día, pero lo logré: la app encuentra el teclado en el video por los grupos de teclas negras, sigue cada bloque mientras cae y calcula qué nota es, cuándo empieza y cuánto dura. Hasta separa las manos por el color.',
    'Lo probé con un video real de TikTok de 1 minuto 42 segundos y salieron 290 notas, a 132 pulsos por minuto. Me costó trabajo porque algunos logos se contaban como notas y algunos videos se saltan cuadros o se congelan, pero fui resolviendo cada problema. Todo se lee en la computadora del alumno, sin subir el video a ningún lado.',
], 'Una captura de la herramienta Video a partitura.')
figura('flujo_cancion', 'De dónde puede salir una canción y cómo se practica. Todo pasa por MusicXML.')
relato('10.2 ¿Qué tan bien lee?', '10:00', [
    'El domingo no me quise quedar con un «se ve bien»: quería números. Hice videos a partir de canciones que yo ya conocía nota por nota, en 9 estilos distintos, y comparé lo que leía la app con lo correcto, sin hacer trampa ajustando el programa al ver los resultados.',
    'Con bloques de color acertó el 98.1 % en la primera medición y el 99.8 % en la segunda. Con todos los estilos, 94.4 %. Donde más batalló fue con bloques blancos o grises (72.7 %). Medir así me mostró fallas que nunca habría visto a simple vista. Ya iba en 448 pruebas.',
], 'La Tabla 10 del informe o la gráfica de abajo.')
figura('video_acierto', 'Acierto del lector de video en las dos mediciones del 8 de noviembre.')
relato('10.3 Cómo fue mejorando', '12:30', [
    'Fue un fin de semana de prueba y error. El sábado, un destello blanco sobre las teclas hacía que salieran notas de más, así que cambié dónde lee los bloques. Luego enseñé a la app a no perder notas cuando el video se congela. El domingo arreglé que una nota muy larga desapareciera, mejoré cómo calcula el tempo (con botones por si sale al doble o a la mitad) y logré que los bloques blancos y grises se leyeran bien: en esos estilos pasó de entre 44 y 79 % a casi el 100 %.',
])
asesor()

# ---------------------------------------------------------------- 10 nov
dia('11. Martes 10 de noviembre de 2026 · Lo que me dijo el asesor')
relato('11.1 Los 21 comentarios', '16:00', [
    'El asesor revisó el documento del proyecto y me dejó 21 comentarios. Algunos me dolieron un poco, pero todos tenían razón. Estos fueron, con sus palabras:',
    '• «Va en bibliografía».', '• «Falta la pregunta inicial».', '• «Quitar las palabras, se tienen que ver como un texto uniforme».',
    '• «Va al principio del texto».', '• «Quitar palabra y dejar como párrafos continuos».', '• «Colocar un salto de página por título».',
    '• «Ampliar la información, debido a que es escasa la explicación».', '• «Ampliar la información para alcanzar las 3 hojas».',
    '• «Falta el cronograma de actividades».', '• «Ajustar a 4 hojas».', '• «¿Cuál es la propuesta de valor?».',
    '• «No me dices por qué el usuario se alegraría con este software».', '• «Explica la tabla según los beneficios hacia el usuario».',
    '• «Explica de otra forma».', '• «¿De qué teclado hablas?».', '• «Colocar los costos».', '• «Corrige el texto, quita sin fines de lucro».',
    '• «Corrige el párrafo completo».', '• «Costo bajo o mínimo».',
    '• «¿Cómo se protege la metodología de enseñanza del sistema? ¿Cuál es el método?».', '• «Quitar anexos».',
], 'Una hoja de la copia del documento con los comentarios (revision/Proyecto_final_Data_revision_profesor_v1.docx).')
relato('11.2 Cómo los atendí', '17:00', [
    'Me senté a corregir uno por uno. Pasé las fuentes a las referencias, empecé el planteamiento con la pregunta de investigación, quité las palabras en negritas al inicio de los párrafos y puse un salto de página por título. Amplié el marco teórico a 3 hojas y el desarrollo a 4, e hice el cronograma con lo que ya hice y lo que falta hasta el 23 de diciembre.',
    'Lo que más me hizo pensar fue la pregunta de por qué el usuario se alegraría con la app; reescribí la propuesta de valor pensando en lo que gana quien la usa. También aclaré que hablo del Yamaha PSR-E383, puse los costos ($20,000 en total entre laptop, cable, teclado y otros gastos), cambié «gratuita» por «costo bajo o mínimo», quité los anexos y expliqué cómo se protege el método de enseñanza: por cómo está escrito y presentado, con registro en INDAUTOR y una marca, porque la ley no protege los métodos en sí.',
])
relato('11.3 Además', '19:00', [
    'Ese mismo día hice que la app avise si el teclado se desconecta a media práctica (lo probé con el teclado simulado; me falta con el real) y mejoré algunas pruebas para que no fallaran cuando la computadora está ocupada.',
])
asesor('El asesor puede anotar aquí lo que observó al revisar el documento y firmar.')

# ---------------------------------------------------------------- 11 nov
dia('12. Miércoles 11 de noviembre de 2026 · Videos de verdad')
relato('12.1 El lector de video sale a la calle', '8:28', [
    'Hasta ahora el lector solo había visto videos «bonitos». Hoy lo enfrenté a videos reales, con intros sin teclado, teclados en 3D, marcas de agua y fondos que cambian. Fue humilde: con un estilo nuevo, la primera lectura solo entendió el 36 % de los bloques. Por eso decidí presentar esta función como experimental, siendo honesto con lo que puede y no puede hacer.',
    'Hice un comando que mide el lector antes y después de cada cambio, para saber si de verdad mejora. Para probar uso videos de Wikimedia Commons e Internet Archive, que se pueden descargar legalmente. También terminé el aviso de desconexión: «Se desconectó tu teclado. Revisa el cable USB y que esté encendido.»',
], 'Una captura de la medición.')
relato('12.2 Los números del día', '10:00', [
    'Probé 13 videos nuevos. El tempo salió bien en 78 de 86 videos (antes eran 73) y la lectura de respaldo ya no inventa notas: acierta entre 71.6 y 91 %.',
])
asesor()

# ---------------------------------------------------------------- 13-14 nov
dia('13. Viernes 13 y sábado 14 de noviembre de 2026 · Ordenar la casa y preparar el concurso')
relato('13.1 Que nada falle en silencio', '7:44', [
    'Lo empecé el viernes y lo terminé el sábado muy temprano. Quería estar seguro de que el código estuviera en orden, así que hice que un solo comando revise todo, y que GitHub lo haga cada vez que subo algo. Encontré trece lugares donde la app mostraba errores en inglés y un editor que se quedaba en «Guardando…» para siempre. Ahora, si algo falla, el alumno ve un aviso claro en español con un botón para intentar otra vez. Llegué a 480 pruebas.',
])
relato('13.2 Escalas, ritmo y escucharme', '8:33', [
    'Agregué práctica de escalas (12 mayores, 7 menores y 9 arpegios, con el dedo de cada nota) y de ritmo, donde se califica cuándo tocas y no qué nota. Una prueba revisa que el pulgar nunca caiga en tecla negra. Lo que más me gustó: ahora al terminar puedes escuchar cómo tocaste y compararlo con cómo debería sonar. También 18 lecciones empiezan con un calentamiento de repaso.',
], 'Una captura del resultado con el botón «Mi pasada».')
relato('13.3 La Práctica de hoy', '9:10', [
    'Me di cuenta de que repasar dependía de que el alumno se acordara. Ahora, al abrir la app, aparece la «Práctica de hoy» con hasta tres repasos cortos según cómo vas. Agregué escalas menores armónicas y un atajo para quienes usan solo el teclado de la computadora.',
], 'Una captura de la Práctica de hoy.')
relato('13.4 Rumbo al concurso', '14:14', [
    'En la tarde leí con calma la convocatoria del concurso nacional y la guía de operación. Anoté las fechas importantes: el registro es del 9 al 20 de noviembre y la fase local del 30 de noviembre al 18 de diciembre.',
    'Adapté el informe al formato que piden (sin portada ni índice, con encabezado y títulos en Arial 11), le agregué los instrumentos de evaluación e hice los dos manuales, el de usuario y el de instalación, con capturas reales. Junto con el asesor acordamos que el proyecto participa como prototipo didáctico, sin anexos, y le cambiamos el nombre a Data Piano para poder protegerlo. Cerré el día haciendo el cartel de 120 × 90 cm.',
], 'La primera hoja del informe con el encabezado nuevo, una vista reducida del cartel y la portada de los manuales.')
asesor('El asesor puede anotar aquí las indicaciones que dio ese día: modalidad didáctica, sin anexos y el nombre Data Piano.')

dia('14. Domingo 15 de noviembre de 2026 · Empiezo la bitácora')
relato('14.1 Juntar la historia', '8:00', [
    'Hoy reuní todo lo que había pasado en el proyecto para escribirlo en el libro de actas. Me prometí que de aquí en adelante escribiría la bitácora el mismo día en que trabaje.',
])
relato('14.2 Una regla para no desordenarme', '8:32', [
    'Revisé qué documentos se habían quedado atrás con el cambio de nombre y los corregí. Anoté las 13 decisiones que me faltaban y guardé en el proyecto los programas que generan los manuales y este guion. Me puse una regla: cada vez que trabaje, actualizo en la misma sesión la documentación, la bitácora, los manuales y el informe.',
], 'La hoja con la regla de trabajo (docs/17-entorno-de-desarrollo.md).')
asesor()

dia('15. Lunes 16 de noviembre de 2026 · Mis canciones')
relato('15.1 Usar la app como alumno', '17:00', [
    'Hoy usé la app como si fuera un alumno más, y encontré tres cosas que me estorbaban: no tenía un lugar para mis canciones, las notas que caen eran muy pequeñas para leer su nombre y tenía que bajar con el ratón para ver todo. Así que hice un apartado de «Mis canciones», un panel lateral para los controles y notas más grandes, y lo documenté todo.',
    'Lo malo: no lo subí a GitHub ese día. Días después la laptop se descompuso y perdí todo ese trabajo. Fue una lección dura.',
], 'La captura de la pantalla de práctica que guardé antes de que fallara la laptop.')
asesor()

dia('16. Sábado 21 de noviembre de 2026 · Volver a empezar (un poquito)')
relato('16.1 Laptop nueva', '10:30', [
    'Perder el trabajo del lunes me dolió, pero gracias a GitHub todo lo demás estaba a salvo. En una laptop nueva bajé el proyecto, comprobé que estaba igual que la última versión del 15 de noviembre e instalé todo lo necesario. Decidí rehacer lo perdido con lo que recordaba y con mis capturas, y me puse una regla nueva: subir los cambios en cuanto cada parte funcione. No me vuelve a pasar.',
], 'Una captura del historial de GitHub con el último cambio del 15 de noviembre.')
relato('16.2 Menos pestañas, más claridad', '12:31', [
    'Nueve pestañas eran demasiadas para alguien que apenas empieza. Las reorganicé pensando en lo que hace un alumno y quedaron seis: Inicio, Lecciones, Canciones, Ejercicios, Metrónomo y Progreso. Los ajustes se fueron a un engrane y Mi teclado al indicador de conexión. Lo que se practica quedó en Ejercicios, y lo que crea una canción (grabar, MP3 o video) en Canciones.',
    'Rehíce «Mis canciones»: cada canción es una tarjeta con su origen, fecha, tempo y mejor resultado, con botones para tocarla, aprenderla paso a paso, corregirla o borrarla.',
], 'Una captura de la barra con las seis pestañas y otra de Mis canciones, o el diagrama de abajo.')
figura('pestanas', 'Cómo cambió la barra de pestañas el 21 de noviembre.')
relato('16.3 Notas que se pueden leer', '13:00', [
    'Pasé los controles de la práctica a un panel lateral que se puede esconder, y así las notas que caen ganaron muchísimo espacio: de unos 200 a 480 píxeles de alto. Cada nota mide al menos 18 píxeles para que su nombre siempre se lea, porque un principiante se guía por el nombre. Además se puede agrandar con un botón.',
    'También les puse nombres más claros a los modos: «A mi ritmo», «Con el pulso» y «Solo ver». Quiero que se entiendan sin que nadie los explique.',
], 'Una captura de una canción en Notas que caen con el panel lateral.')
relato('16.4 Adiós al scroll', '13:42', [
    'Hice que cada pantalla quepa completa en la ventana. Si algo no cabe, primero se achica un poco (nunca menos del 85 %, para que la letra se siga leyendo) y si aun así no cabe, se desplaza solo dentro de su panel. Revisé todas las pantallas y las 45 lecciones a 1366 × 768 y ninguna tiene scroll. Actualicé los manuales con 14 capturas nuevas y llegué a 539 pruebas y 83 de interfaz.',
], 'Capturas de Inicio, Lecciones y el Metrónomo, cada una completa en una sola pantalla.')
relato('16.5 Que todo diga lo mismo', '14:30', [
    'Para terminar revisé que el informe, los manuales, el cartel y este guion usaran los nombres nuevos, porque el jurado va a comparar los documentos con lo que vea en la demostración. Corregí nombres viejos, una fecha del glosario y una coma repetida en el informe.',
], 'La lista de correcciones y el resultado de pnpm docs:revisar sin problemas.')
asesor()

dia('17. Miércoles 25 de noviembre de 2026 · Una bitácora con mi voz')
relato('17.1 Reescribí este guion', '18:57', [
    'Al releer este guion me pareció frío, como una lista de cambios técnicos, y no como lo que de verdad viví. Así que lo reescribí como un diario, contando cada sesión con mis palabras: qué hice, por qué y qué salió mal. Le puse una sola hora fija a cada sesión y agregué gráficas y diagramas que se generan solos con la información del proyecto: la línea de tiempo, la arquitectura, el cambio de pestañas, el crecimiento de las pruebas y otras.',
], 'Una o dos de las gráficas nuevas, impresas en pequeño.')
asesor()

dia('18. Sábado 28 de noviembre de 2026 · Referencias recientes')
relato('18.1 Fuentes de los últimos tres años', '16:58', [
    'El asesor Gustavo me pidió que las referencias del informe fueran recientes, de 2023 en adelante. Revisé la lista y siete fuentes eran más viejas: el libro de análisis de contenido de Bardin (1991), el de propuesta de valor de Osterwalder (2014), dos patentes de 2007 y 2010, la guía de Scrum (2020), MusicXML 4.0 (2021) y los artículos de Basic Pitch y de gamificación de 2022.',
    'Busqué fuentes nuevas y comprobé cada una en su página o en Crossref antes de usarla: dos patentes de 2023 y 2024 (una de JoyTunes, la empresa de Simply Piano), una revisión de 2024 sobre transcripción automática, otra de 2024 que dice que Scrum es el método ágil más usado en equipos pequeños, un estudio de 2025 con un videojuego en clases de órgano, un artículo de 2025 que usa el lienzo de propuesta de valor para un material educativo y la página de MusicXML de 2026. Para el análisis de contenido usé Hernández-Sampieri (2023), que ya estaba en la lista.',
    'Los libros de piano (Aaron, Cordantonopulos y Beyer) no cambiaron: no están en las referencias, solo sirvieron para ordenar los temas, y las lecciones están escritas con mis palabras.',
], 'La lista nueva de referencias del informe, impresa.')
asesor()

# ---------------------------------------------------------------- resumen
B += [
    ('h1', '19. El proyecto en números (para una hoja de resumen)'),
    ('p', 'Estas gráficas sirven para una hoja de resumen al final del libro o para explicarle al jurado cómo avanzó el proyecto.'),
]
figura('cambios_por_dia', 'Cuántos cambios guardé en Git cada día que trabajé.')
figura('pruebas', 'Cómo crecieron las pruebas automáticas.')
B += [
    ('h2', 'Cómo crecieron las pruebas automáticas'),
    ('table', ['Fecha y hora', 'Unitarias', 'Del servidor', 'De interfaz'], PRUEBAS, [3300, 2000, 2000, 2048]),
    ('h2', 'Contenido'),
    ('table', ['Indicador', 'Cantidad'], [
        ['Lecciones en borrador', '45 (40 de las 10 unidades y 5 de la unidad extra)'],
        ['Partituras', '72, con digitación'],
        ['Cápsulas de cultura', '11'],
        ['Imágenes de las lecciones', '69'],
        ['Términos del glosario', '59'],
        ['Cambios registrados en Git', '%d, desde el 29 de octubre' % N_CAMBIOS],
    ], [4200, 5148]),
]
figura('tipos_de_paso', 'De qué tipos de paso están hechas las 45 lecciones.')
B += [
    ('h2', 'Errores que encontraron las pruebas'),
    ('step', '•\tEl modo espera pedía volver a tocar una nota ligada.'),
    ('step', '•\tLos pasos de mano izquierda de cinco lecciones se aprobaban sin tocar nada.'),
    ('step', '•\tUn error impedía leer cualquier PDF.'),
    ('step', '•\tUn tramo con repeticiones tomaba compases de más.'),
    ('step', '•\tImportar fallaba si llegaba antes que la base de datos.'),
    ('step', '•\tEl reloj del metrónomo podía quedarse sonando después de detenerlo.'),
    ('p', 'Para comprobar que las pruebas de verdad detectan fallas, rompí el código a propósito de 16 maneras distintas, y dos de ellas me obligaron a reforzar las pruebas.'),

    ('h1', '20. Lo que todavía falta escribir'),
    ('p', 'Estas actividades todavía no pasan. Las escribo en el libro el día en que las haga, con lo que de verdad ocurra y la hora en que empiece.'),
    ('table', ['Actividad', 'Qué anotar', 'Evidencia'], [
        ['Registro del proyecto en el SIGPE', 'Fecha y número de registro.', 'Copia del FOREG.'],
        ['Prueba con el PSR-E383 de lo agregado después del 29 de octubre', 'Qué funcionó y qué no: herramientas, MP3 a piano, Grabar, uso sin internet, notas que caen, lección automática y video a partitura.', 'Fotos de la prueba.'],
        ['Medición de la detección y la latencia', 'Cómo lo medí y los valores, comparados con las metas de 2 s y 50 ms.', 'Tabla con las mediciones.'],
        ['Prueba con el acompañamiento encendido', 'Por qué canales llegan el bajo y los acordes.', 'Captura de la pestaña Canales.'],
        ['Pruebas con 3 a 5 principiantes', 'Quiénes participaron, cuánto tardaron en terminar la Unidad 1, su precisión en la Unidad 2 y dónde se atoraron.', 'Guía de observación llena y fotos con permiso.'],
        ['Revisión del maestro de música', 'Qué unidades revisó, qué corrigió y en cuántos intentos coincidió con la calificación de la app.', 'Notas del maestro.'],
        ['Búsqueda en el IMPI y en Google Patents', 'Qué busqué en cada portal y qué encontré.', 'Capturas de las búsquedas.'],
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
B.append(('h1', '21. Todo el contenido: las 45 lecciones'))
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

B.append(('h1', '22. Todo el contenido: las 72 partituras y las 11 cápsulas'))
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
B.append(('h1', '23. Los %d cambios registrados en Git' % N_CAMBIOS))
B.append(('p', 'Cada renglón es un cambio que guardé en el historial, con su fecha, su hora exacta y su tamaño. De aquí salen las horas fijas de las entradas.'))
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
B.append(('h1', '24. Tareas terminadas, por semana del plan'))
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
B.append(('h1', '25. Registro completo de decisiones'))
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
B.append(('h1', '26. Qué revisa cada grupo de pruebas'))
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
B.append(('h1', '27. Pendientes del proyecto'))
B.append(('p', 'Lo que la lista de tareas tiene sin terminar al 25 de noviembre de 2026. Cada uno lo anoto en la bitácora el día en que lo haga.'))
for l in bl:
    if l.startswith('- [ ] '):
        B.append(('step', '•\t' + limpio(l[6:])))

print('lecciones: pasos', total_pasos, '| decisiones', total_dec, '| commits', len(filas), '| unit', len(unit), 'e2e', len(e2e))
build(base, out, 'DATA · Guion para la bitácora', B, '.')
print('ok', len(B))
