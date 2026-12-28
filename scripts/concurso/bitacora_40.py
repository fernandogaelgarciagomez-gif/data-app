# -*- coding: utf-8 -*-
"""Guion de la bitácora de unas 40 hojas a mano (unas 4,200 palabras): casi todo el guion largo sin repeticiones,
con los anexos que sirven como evidencia para pegar.
Uso: python -X utf8 scripts/concurso/bitacora_40.py scripts/concurso Proyecto_final_Data.docx bitacora/Guion_bitacora_40hojas_Data.docx bitacora/graficas
"""
import sys
sys.path.insert(0, sys.argv[1])
from manual_gen import build

base, out, img_dir = sys.argv[2], sys.argv[3], sys.argv[4]
B = []
PALABRAS = 0


def dia(titulo):
    B.append(('h1', titulo))


def sesion(titulo, hora, texto, pega=None):
    """Una sesión: el texto se copia a mano; lo de «Pega» se imprime."""
    global PALABRAS
    PALABRAS += len(texto.split())
    B.append(('p', '**%s (%s).** %s' % (titulo, hora, texto)))
    if pega:
        B.append(('step', '\t**Pega:** ' + pega))


import io, json, glob, os, struct, re


def proporcion(nombre):
    with open(os.path.join(img_dir, nombre), 'rb') as f:
        w, h = struct.unpack('>II', f.read(24)[16:24])
    return w / h


def figura(nombre, pie):
    B.append(('img', nombre, pie, proporcion(nombre)))


def asesor():
    B.append(('note', '**Observaciones del asesor.** Dejar de 4 a 6 renglones en blanco para su comentario y firma.'))


B += [
    ('cover', 'GUION PARA LA BITÁCORA', 'Data Piano: aplicación web para aprender piano desde cero con un teclado MIDI', [
        'Versión de unas 40 hojas a mano · Día por día, con anexos para pegar',
        'Este documento NO es la bitácora: es lo que se pasa a mano al libro de actas.',
        '',
        'Autor: Fernando Gael García Gómez',
        'Asesor: Mtro. Gustavo Arturo Martínez Ríos',
        'Elaborado el 3 de diciembre de 2026 · actualizado el 12 de diciembre',
    ]),

    ('h1', 'Cómo usar este guion'),
    ('p', 'Es la historia del proyecto contada como diario, igual que el guion largo, pero sin repeticiones ni detalles técnicos menores. Se copia a mano el texto de cada sesión; lo que dice «Pega» se imprime en pequeño y se pega en el libro.'),
    ('step', '1.\tCompro un libro de actas y numero todas las hojas arriba a la derecha, de preferencia en rojo.'),
    ('step', '2.\tHago la portada con el nombre del proyecto, el autor y el asesor, con la firma de vinculación y el sello del plantel.'),
    ('step', '3.\tEscribo cada día con su fecha y cada sesión con su hora. Puedo cambiar palabras: es mi diario.'),
    ('step', '4.\tPego la evidencia que se sugiere: capturas, gráficas, tablas o fotos.'),
    ('step', '5.\tAl final de cada día dejo el espacio del asesor, y le pido que comente y firme todas las hojas.'),
    ('step', '6.\tDe aquí en adelante escribo el mismo día en que trabajo.'),
    ('note', '**Sobre las fechas y las horas.** Cada sesión lleva la hora en que quedó guardado el cambio en Git, o la hora en que empecé si no dejó cambio. Las entradas anteriores al 15 de noviembre se pasan al libro a partir de esos registros, y así se le dice al asesor. Sus firmas llevan la fecha en que de verdad las escribe.'),
    ('p', 'La guía resta hasta 3 puntos por la bitácora: si no se ve la retroalimentación continua del asesor, si no es congruente con el proyecto o si no tiene formato de libro de actas foliado. Además vale 5 puntos de la rúbrica.'),
]
figura('ciclo_de_trabajo.png', 'Lo que hago en cada sesión de trabajo.')
B += [
    ('h2', 'Primera hoja del libro (datos generales)'),
    ('table', ['Dato', 'Información'], [
        ['Proyecto', 'Data Piano: aplicación web para aprender piano desde cero con un teclado MIDI.'],
        ['Concurso', 'XXIX CNPyPE 2027, DGETI. Prototipo didáctico, categoría alumno.'],
        ['Autor', 'Fernando Gael García Gómez.'],
        ['Asesor', 'Mtro. Gustavo Arturo Martínez Ríos.'],
        ['Plantel', 'CBTis No. 82, Taxco de Alarcón, Guerrero.'],
        ['Número de registro', '27-AD1596'],
        ['Equipo', 'Laptop HP 15 (AMD Ryzen, 8 GB, Windows 11) y teclado Yamaha PSR-E383 de 61 teclas con cable USB A-B.'],
        ['App publicada', 'https://data-app-mocha.vercel.app'],
    ], [2600, 6748]),
]
figura('linea_de_tiempo.png', 'Los días más importantes del proyecto. Se puede pegar en las primeras hojas del libro.')

# ---------------------------------------------------------------- 28 oct
dia('Miércoles 28 de octubre de 2026 · Donde empezó todo')
sesion('Cambié de idea', '16:00',
    'Hoy tomé la decisión que cambió el proyecto. Tenía pensada una app de mecánica de motos, pero lo que yo quería era aprender piano, y no encontré nada en español que me enseñara desde cero con mi propio teclado. Si no existe, la hago yo. La app sería para cualquier principiante, sin importar la edad. La llamé Data y le inventé un guía, Bit, un oso androide. Me puse la meta de trabajar en ella 4 horas cada día. '
    'La hice como página web porque Chrome ya sabe hablar con teclados musicales (Web MIDI). Las lecciones las escribo con mis palabras; tres libros (Aaron, Cordantonopulos y Beyer) solo me dicen en qué orden enseñar, y las canciones son de dominio público o mías, para no tener problemas de derechos de autor. Todas las partituras se guardan en un mismo formato, MusicXML, para que la app funcione igual sin importar de dónde vengan. Me prometí no programar nada hasta tenerlo documentado. También decidí otras cosas: la guitarra queda para después porque no manda señales MIDI; las notas se llaman Do, Re, Mi (con opción a A, B, C); el teclado es de 61 teclas, y quien no tenga teclado puede tocar con el ratón o la computadora. Para motivar puse estrellas, rachas, logros y un Bit que va cambiando, sin exagerar, con un estilo oscuro de ciencia ficción. Elegí React y TypeScript para programar, Vercel para publicar y un repositorio privado. Como mi laptop solo tiene 8 GB, el trabajo pesado iría en un servidor aparte, con respaldo en Docker.',
    'la lista de decisiones del día y un boceto de Bit.')
sesion('Escribí todo antes de programar', '17:30',
    'Pasé la tarde escribiendo la documentación completa: objetivos, alcance, arquitectura, contenidos, derechos de autor, pantallas, plan de trabajo, riesgos, pruebas, un glosario y una guía de diseño. También escribí una guía para redactar lecciones (una idea por pantalla, frases cortas, máximo 60 palabras) y con ella el borrador de las Unidades 1 y 2. Decidí que la canción y la cápsula de cultura irían al final de cada unidad, y dejé fuera «Los pollitos dicen» hasta estar seguro de su melodía. Fue mucho trabajo, pero me dio mucha claridad.',
    'el índice de la documentación.')
sesion('La prueba que más me preocupaba', '19:30',
    'Si mi teclado no se comunicaba con el navegador, nada de lo planeado servía. Conecté el Yamaha PSR-E383 por USB y abrí una página de prueba en Chrome. Windows lo reconoció solo, sin instalar nada. Cada tecla llegaba por el canal 1 con su fuerza, las notas simultáneas llegaban todas y el Do central apareció como la nota 60. Fue un alivio enorme. '
    'La sorpresa fue que el acompañamiento automático también se manda por el cable, por los canales 9 y 10. Si no lo hubiera visto, la app contaría esos sonidos como errores del alumno, así que decidí calificar solo el canal 1. Y como Windows dice que el teclado es de «Microsoft Corporation» y no de Yamaha, la app lo reconoce por el nombre del puerto. También funcionó en Brave.',
    'foto del teclado conectado y la Tabla 7 del informe.')
asesor()

# ---------------------------------------------------------------- 29 oct
dia('Jueves 29 de octubre de 2026 · El día que nació la app')
sesion('Los cimientos', '7:50',
    'Fue el día más largo del proyecto. Creé el proyecto con React y TypeScript y lo primero fue el teclado: la app reconoce el PSR-E383, detecta si lo conecto o desconecto e ignora el acompañamiento. Hice un teclado en pantalla que se ilumina con cada nota y que también se toca con el ratón o la computadora, y la pantalla Mi teclado. Ahí se ve si está conectado, la última nota, la fuerza y los canales. Python y pnpm no se instalaron a la primera y los tuve que instalar a mano. Decidí instalar las letras como paquetes y no desde internet, para que la app funcione sin conexión, y pedir el permiso del teclado en Mi teclado, explicando antes para qué sirve. Terminé esa sesión con 27 pruebas automáticas.',
    'captura de Mi teclado.')
sesion('No me gustó cómo se veía', '8:00',
    'La primera versión era cian y se veía sin vida. La rehice en morado y magenta, con un fondo animado de nebulosas y haces de luz que salen de las teclas. Para quien se maree, respeta la opción de reducir movimiento.',
    'captura de Inicio.')
sesion('Ver lo que toco en un pentagrama', '8:22',
    'Hice Tocar libre, donde todo lo que toco aparece en un pentagrama, y un visor de partituras con un cursor que marca la tecla que sigue. Le puse sonido de piano y la opción de que suene por las bocinas del teclado. Separé las pantallas pesadas y el archivo principal bajó de 2.6 a 0.5 MB. Pasé los ajustes a su propia pantalla y organicé todo en pestañas. Ya iba en 41 pruebas. Lo que toco en el teclado no se repite en sus bocinas, porque se escucharía doble.',
    'captura de Tocar libre.')
sesion('La app aprende a calificar', '8:35',
    'Esta parte convierte la app en un maestro. Cada partitura se vuelve una lista de notas esperadas, con su tiempo, su duración, su mano y su dedo, y el motor de calificación revisa si cada nota llegó a tiempo, tarde, si fue equivocada, omitida o de más, y da un porcentaje y estrellas. También hice el modo espera: el cursor no avanza hasta que tocas la nota correcta. Para principiantes, a tiempo es menos de 100 milisegundos. Si te equivocas, la tecla parpadea en rojo y te da una pista. Una estrella es con 60 %, dos con 80 % y tres con 95 %. Ya eran 67 pruebas.',
    'captura de una partitura en modo espera.')
sesion('Unidades 3, 4 y 5', '9:03',
    'Escribí la clave de Fa y la mano izquierda, el legato y las manos juntas, y los sostenidos y bemoles. En la 4 va Martinillo y en la 5 el inicio de Para Elisa y «Tres teclas negras». Cada unidad tiene su cápsula de cultura, como la de Juventino Rosas y el vals. La canción de la Unidad 3, El vals de Bit, la compuse yo porque la de Brahms no cabía en esa posición. Mejoré el generador de partituras (clave de Fa, silencios, ligaduras, dedos) y salieron 24 partituras. Cuidé que cada canción solo use lo ya enseñado. Por ejemplo, Martinillo va en negras porque la corchea llega hasta la Unidad 7. También hice una lista de dudas puntuales para el maestro de música. Al terminar actualicé la documentación: ya eran 102 pruebas.',
    'una partitura de la Unidad 3.')
sesion('De regreso en la tarde', '16:25',
    'Volví a trabajar en la tarde y lo primero que noté al probar fue algo que me molestaba: tenía que bajar la página para ver el teclado. Lo arreglé para que la partitura ocupe justo el alto de la ventana y se mueva sola siguiendo al cursor.')
sesion('Metrónomo y modo tiempo', '16:39',
    'Hice el metrónomo, con tempo, compás y clic, y con él el modo tiempo, donde hay que tocar al ritmo. Tiene cuenta previa, repetir un tramo, bajar la velocidad y una sola mano. Al final aparece un mapa de compases. Decidí que el mejor intento solo cuenta con la pieza completa, a dos manos y a velocidad normal. También hice que el clic suene por las bocinas del teclado. Lo programé con la hora exacta de Web MIDI, para que suene a tiempo aunque la computadora esté ocupada. Pensé mucho en los detalles: el cursor llega a cada nota un poquito antes, para alcanzar a verla, y la velocidad que sube sola nunca pasa del tempo original. Me aseguré de que el metrónomo, la práctica y la calibración usen el mismo reloj.',
    'captura del resultado del modo tiempo.')
sesion('Medir el retraso', '16:42',
    'Cada computadora tiene un retraso entre que tocas y que suena. Hice la calibración: suenan 12 clics, escuchas 4 y tocas 8, y la app toma el valor del medio para que un toque distraído no eche a perder el resultado. Ese mismo rato escribí la Unidad 6, de Sol mayor. Ahí está el primer ejercicio que se toca con el pulso, la escala de Sol mayor, y el Minueto en Sol quedó solo para la mano derecha y sin corcheas, para no adelantar temas.',
    'captura de la calibración.')
sesion('Lecciones con Bit', '17:37',
    'Hice el motor de lecciones, la ruta con candados y estrellas, y el progreso: racha, minutos y logros se guardan en el navegador, para que funcione sin internet. Bit narra con voz y evoluciona, y hay perfiles. Decidí que las estrellas de una lección sean las del paso que peor salió. Después escribí las Unidades 7 y 8, y cambié La cucaracha y Can-can por piezas mías hasta verificar sus melodías. La Unidad 7 trata de corcheas y puntillos, y la 8 de intervalos, con pasos para entrenar el oído.',
    'captura de la ruta de lecciones y de Progreso.')
sesion('Traer tus propias partituras', '18:45',
    'Hice que se puedan importar partituras en MusicXML y MIDI, con explicación automática y un editor para corregir. El editor corrige notas por compás y por mano, y también puede transponer. También un servidor con Audiveris que lee partituras en PDF; borra los archivos una hora después y atiende una partitura a la vez y la opción solo aparece si el servidor está listo. Prefiero no ofrecer algo que va a fallar. El detector de acordes lo hice yo, porque solo necesito los básicos.',
    'captura de Tus partituras.')
sesion('Las Unidades 9 y 10', '18:55',
    'Cerré el contenido con la Unidad 9, de acordes y acompañamiento, y la 10, de expresión. Para eso el generador y la calificación aprendieron matices, staccato y repeticiones.')
sesion('Cómo terminó el día', '19:05',
    'Antes de cerrar probé todo con el ratón y la computadora: la Oda a la alegría en modo espera, la lección 1.1 completa y la calibración con un retraso simulado de 60 ms (midió 52). Al final las 10 unidades tenían borrador. Estaba cansado pero muy contento. Faltaba probarlo con el teclado real y que lo revisara un maestro.',
    'el diagrama de arquitectura (graficas/arquitectura.png).')
figura('arquitectura.png', 'Cómo se conectan las partes de Data Piano. Evidencia del 29 de octubre.')
asesor()

# ---------------------------------------------------------------- 31 oct
dia('Sábado 31 de octubre de 2026 · Con el teclado de verdad')
sesion('La prueba con mi teclado', '7:30',
    'Antes de agregar más, conecté el PSR-E383 y probé todo lo del jueves: conexión, sonido, metrónomo, modo espera, modo tiempo, calibración y lecciones. Todo funcionó. Me faltó medir con cronómetro la detección y probar con el acompañamiento encendido.',
    'foto de la prueba con el teclado.')
sesion('Poner los papeles al día', '7:57',
    'Anoté la prueba en la documentación, corregí algunas cosas que no cuadraban y actualicé el informe con el avance, los resultados y las conclusiones. También revisé que cada unidad tuviera al menos un repaso, y agregué los que faltaban.')
sesion('Herramientas y MP3 a piano', '8:30',
    'Hice un diccionario de acordes, entrenamiento de oído y un juego de lectura. Lo que más me emocionó fue MP3 a piano: le das una canción y la app saca el tempo, la tonalidad, la melodía y los acordes y arma un arreglo en tres niveles, todo en tu computadora. También escribí una unidad extra de acordes. Al nivel más bajo lo llamé «Básico» y no «Fácil», porque a nadie le gusta sentir que algo «fácil» le cuesta trabajo.',
    'captura de Herramientas.')
sesion('El metrónomo se merecía su lugar', '8:59',
    'El metrónomo es lo que más uso, así que le di su propia pestaña, con 8 sonidos, acentos, más compases, subida automática de velocidad, un temporizador y Tu pulso, que dice si cada nota va a tiempo, adelantada o atrasada. Corregí que a veces seguía sonando después de detenerlo.',
    'captura del Metrónomo.')
sesion('Componer mis propias piezas', '9:37',
    'Hice Componer: tocas con el metrónomo y la app escribe la partitura, que se guarda en MusicXML, MIDI o PDF. La librería que escribía los MIDI ponía mal la armadura, así que esa parte la escribí yo.',
    'captura de Componer.')
sesion('Que funcione sin internet', '10:01',
    'Hice que la app funcione sin internet y se pueda instalar como programa, con un respaldo en Docker. Le hice íconos nuevos para que se vea bien instalada. Guarda las lecciones, las partituras y todo lo necesario, unos 5.9 MB. Cuando hay versión nueva, pregunta antes de actualizarse para no cortar una lección.',
    'captura de Ajustes → Sin internet.')
sesion('Bit cobra vida', '15:39',
    'Armé a Bit en 3D con sus 10 mejoras, una por unidad. En la tarde me dediqué solo a él. Explica con su voz, celebra cuando te va bien y te anima cuando no. Hasta baila en Tocar libre. Mientras tocas se hace pequeño en una orilla, para que no te distraiga de la partitura.',
    'captura de Bit en una lección.')
sesion('Lo que quedó probado y lo que no', '16:00',
    'Al final hice una demostración completa: toqué y califiqué una canción entera con mi teclado y todo funcionó. MP3 a piano acertó el tempo, la tonalidad y los acordes con un audio de prueba; falta probarlo con canciones reales. Las herramientas nuevas, Componer y Bit en 3D quedaron sin probar con el teclado.')
asesor()

# ---------------------------------------------------------------- 1 nov
dia('Domingo 1 de noviembre de 2026 · Detalles que se notan')
sesion('Pulir', '11:05',
    'No agregué nada grande: me dediqué a que todo se viera mejor. Agregué opciones para agrandar el texto, ver la partitura como en papel y calmar las animaciones, que también ayuda en computadoras lentas, y sonidos en los botones. Dibujé las 69 imágenes de las lecciones y escribí el guion de la demostración. Ya iba en 277 pruebas. También hice el primer borrador del cartel.',
    'dos imágenes de las lecciones.')
asesor()

# ---------------------------------------------------------------- 2 nov
dia('Lunes 2 de noviembre de 2026 · La app sale al mundo')
sesion('Imágenes y letra más grande', '10:32',
    'Puse las 69 imágenes en las lecciones. Hice una galería para revisarlas todas juntas. Revisando me di cuenta de que no cumplía lo que yo mismo escribí: letra de al menos 14 píxeles y buen contraste. Lo corregí en toda la app.')
sesion('¡Publicada!', '11:12',
    'Subí el proyecto a GitHub y publiqué la app en Vercel. Desde hoy cualquiera puede abrirla en internet. Fue muy emocionante.',
    'captura de la app publicada.')
sesion('Leer un PDF de verdad', '12:13',
    'Le di al servidor 4 partituras en PDF con 169 notas. Tardó de 15 a 18 segundos por página, acertó todas las alturas y el 92.9 % de las figuras, porque Audiveris confunde el dedo 3 con un tresillo. La prueba me ayudó a encontrar un error que no dejaba leer ningún PDF. Docker Desktop también me dio lata: se cerraba solo al abrir, y tuve que buscar cómo arreglarlo.',
    'tabla con los resultados del PDF.')
sesion('Que la computadora pruebe sola', '13:01',
    'Hice pruebas automáticas de la interfaz con Playwright y un teclado simulado: la computadora abre la app y «toca» como si fuera una persona. Corren sobre la versión que se publica, para probar exactamente lo que ve la gente.',
    'captura de las pruebas corriendo.')
sesion('Pruebas del modo tiempo', '13:35',
    'Agregué pruebas automáticas para el modo tiempo. Entre todas encontraron 6 errores, y tres de ellos ya existían desde antes sin que me diera cuenta. Los corregí todos.')
sesion('Dos ideas', '13:50',
    'Antes de cerrar anoté dos ideas que me daban vueltas en la cabeza: que las notas de cualquier partitura cayeran sobre el teclado, y que cualquier canción se pudiera convertir en una lección por partes.')
asesor()

# ---------------------------------------------------------------- 3-4 nov
dia('Martes 3 y miércoles 4 de noviembre de 2026 · Notas que caen')
sesion('Las notas caen sobre el teclado', '13:48',
    'Hice realidad la primera idea: las notas caen y cada una aterriza en la tecla que hay que tocar. Es la forma más visual de aprender una canción. Para comprobarlo, la computadora tocó las 72 partituras completas siguiendo solo las notas que caen, sin equivocarse. Encontré que el modo espera pedía tocar dos veces una nota ligada, cuando la lección enseña a tocarla una vez, y lo corregí. También arreglé que a veces importar fallaba si la app no terminaba de cargar, y actualicé por tercera vez el informe.',
    'captura de las notas que caen.')
asesor()

# ---------------------------------------------------------------- 5 nov
dia('Jueves 5 de noviembre de 2026 · Una lección para cualquier canción')
sesion('La lección automática', '17:45',
    'Hice realidad la segunda idea: cualquier canción se vuelve una lección guiada, como si un maestro te la fuera enseñando por partes. Se divide en tramos de 2 a 4 compases; primero aprendes las notas sin prisa, luego cada mano mientras la app toca la otra, después juntas y al final toda la pieza, lento y luego a tiempo. Agregué el paso de aprender nota por nota porque me di cuenta de que primero hay que conocer las notas y después preocuparse por el ritmo. Corregí un error con repeticiones y otro que aprobaba la mano izquierda sin tocar nada. También cambié la Introducción del informe para contar por qué hago el proyecto.',
    'captura de la lección automática.')
asesor()

# ---------------------------------------------------------------- 7-8 nov
dia('Sábado 7 y domingo 8 de noviembre de 2026 · De un video a una partitura')
sesion('La app aprende a leer videos', '14:44',
    'Hay muchísimos videos de piano con notas que caen y me pregunté si la app podría sacar la partitura de uno. Me tomó todo el día: la app encuentra el teclado por los grupos de teclas negras, sigue cada bloque y calcula qué nota es y cuánto dura. Con un video real de TikTok sacó 290 notas a 132 BPM. Me costó porque los logos se contaban como notas y algunos videos se congelan. Hasta separa las manos por el color, y todo se lee en la computadora del alumno, sin subir el video a ningún lado.',
    'captura de Video a partitura.')
sesion('¿Qué tan bien lee?', '10:00',
    'No me quise quedar con un «se ve bien». Hice videos de canciones que ya conocía nota por nota, en 9 estilos, y comparé sin ajustar el programa al ver los resultados. Con bloques de color acertó 99.8 %; con todos los estilos, 94.4 %. En la primera medición, con bloques de color, había sacado 98.1 %. Donde más batalló fue con bloques blancos o grises. Medir así me mostró fallas que nunca habría visto a simple vista. Ya iba en 448 pruebas.',
    'la Tabla 10 del informe o graficas/video_acierto.png.')
sesion('Cómo fue mejorando', '12:30',
    'Fue un fin de semana de prueba y error. El sábado, un destello blanco sobre las teclas hacía que salieran notas de más, así que cambié dónde lee los bloques, y le enseñé a la app a no perder notas cuando el video se congela. El domingo arreglé que una nota muy larga desapareciera, mejoré cómo calcula el tempo, con botones por si sale al doble o a la mitad, y logré que los bloques blancos y grises se leyeran bien: en esos estilos pasó de entre 44 y 79 % a casi el 100 %.')
figura('flujo_cancion.png', 'De dónde puede salir una canción y cómo se practica. Todo pasa por MusicXML.')
figura('video_acierto.png', 'Acierto del lector de video en las dos mediciones del 8 de noviembre.')
asesor()

# ---------------------------------------------------------------- 10 nov
dia('Martes 10 de noviembre de 2026 · Lo que me dijo el asesor')
sesion('Los 21 comentarios', '16:00',
    'El asesor revisó el informe y me dejó 21 comentarios. Algunos me dolieron, pero todos tenían razón. Me pidió, entre otras cosas, la pregunta de investigación, el cronograma, ampliar el marco teórico, decir cuál es la propuesta de valor y por qué el usuario se alegraría, poner los costos, cambiar «sin fines de lucro» por «costo bajo o mínimo», explicar cómo se protege el método y quitar los anexos. También me preguntó «¿De qué teclado hablas?», me pidió un salto de página por título y que el texto se viera uniforme, sin palabras en negritas al inicio de los párrafos.',
    'una hoja del informe con los comentarios.')
B.append(('note', '**Para imprimir y pegar (no se copia a mano): los 21 comentarios del asesor.** «Va en bibliografía». «Falta la pregunta inicial». «Quitar las palabras, se tienen que ver como un texto uniforme». «Va al principio del texto». «Quitar palabra y dejar como párrafos continuos». «Colocar un salto de página por título». «Ampliar la información, debido a que es escasa la explicación». «Ampliar la información para alcanzar las 3 hojas». «Falta el cronograma de actividades». «Ajustar a 4 hojas». «¿Cuál es la propuesta de valor?». «No me dices por qué el usuario se alegraría con este software». «Explica la tabla según los beneficios hacia el usuario». «Explica de otra forma». «¿De qué teclado hablas?». «Colocar los costos». «Corrige el texto, quita sin fines de lucro». «Corrige el párrafo completo». «Costo bajo o mínimo». «¿Cómo se protege la metodología de enseñanza del sistema? ¿Cuál es el método?». «Quitar anexos».'))
sesion('Cómo los atendí', '17:00',
    'Los corregí uno por uno. Pasé las fuentes a las referencias, empecé el planteamiento con la pregunta de investigación, quité las palabras en negritas al inicio de los párrafos y puse un salto de página por título. Amplié el marco teórico a 3 hojas y el desarrollo a 4, hice el cronograma con lo que ya hice y lo que falta hasta el 23 de diciembre, reescribí la propuesta de valor pensando en lo que gana el usuario, aclaré que hablo del PSR-E383, puse los costos ($20,000) y expliqué que el método se protege por cómo está escrito, con registro en INDAUTOR y una marca. Lo que más me hizo pensar fue por qué el usuario se alegraría con la app: por fin sabe si tocó bien, sin un maestro al lado, y aprovecha el teclado que ya tiene.')
sesion('Además', '19:00',
    'Ese mismo día hice que la app avise si el teclado se desconecta a media práctica. Lo probé con el teclado simulado y me falta con el real. También mejoré algunas pruebas para que no fallaran cuando la computadora está ocupada.')
asesor()

# ---------------------------------------------------------------- 11 nov
dia('Miércoles 11 de noviembre de 2026 · Videos de verdad')
sesion('El lector de video sale a la calle', '8:28',
    'Hasta ahora el lector solo había visto videos «bonitos». Hoy lo enfrenté a videos reales, con intros sin teclado, teclados en 3D y marcas de agua. Fue humilde: con un estilo nuevo solo entendió el 36 % de los bloques. Por eso decidí presentarlo como experimental, siendo honesto. Hice un comando que mide el lector antes y después de cada cambio, y uso videos de Wikimedia e Internet Archive, que se pueden descargar legalmente. También terminé el aviso de desconexión: «Se desconectó tu teclado. Revisa el cable USB y que esté encendido.»',
    'captura de la medición.')
sesion('Los números del día', '10:00',
    'Probé 13 videos nuevos. El tempo salió bien en 78 de 86 videos (antes eran 73) y la lectura de respaldo ya no inventa notas: acierta entre 71.6 y 91 %.')
asesor()

# ---------------------------------------------------------------- 13-14 nov
dia('Viernes 13 y sábado 14 de noviembre de 2026 · Preparar el concurso')
sesion('Que nada falle en silencio', '7:44',
    'Lo empecé el viernes y lo terminé el sábado muy temprano. Quería estar seguro de que el código estuviera en orden, así que hice que un solo comando revise todo el código y que GitHub lo repita en cada cambio. Encontré trece lugares con errores en inglés; ahora el alumno ve un aviso claro en español con un botón para intentar otra vez. También un editor que se quedaba en «Guardando…» para siempre. Llegué a 480 pruebas.')
sesion('Escalas, ritmo y escucharme', '8:33',
    'Agregué escalas y arpegios con el dedo de cada nota (una prueba revisa que el pulgar nunca caiga en tecla negra) y práctica de ritmo. Son 12 escalas mayores, 7 menores y 9 arpegios. En ritmo se califica cuándo tocas y no qué nota. Además, 18 lecciones empiezan con un calentamiento de repaso. Lo que más me gustó: ahora al terminar puedes escuchar cómo tocaste y compararlo con cómo debería sonar.',
    'captura del resultado con «Mi pasada».')
sesion('La Práctica de hoy', '9:10',
    'Al abrir la app ahora aparece la Práctica de hoy con hasta tres repasos según cómo vas. Me di cuenta de que repasar dependía de que el alumno se acordara, y así ya no. También agregué escalas menores armónicas y un atajo para quienes usan solo el teclado de la computadora. Llegué a 528 pruebas.',
    'captura de la Práctica de hoy.')
sesion('Rumbo al concurso', '14:14',
    'Leí la convocatoria y anoté las fechas: registro del 9 al 20 de noviembre y fase local del 30 de noviembre al 18 de diciembre. Adapté el informe al formato que piden, sin portada ni índice y con encabezado, agregué los instrumentos de evaluación e hice los manuales de usuario y de instalación. Con el asesor acordamos participar como prototipo didáctico y el nombre Data Piano para poder protegerlo. Cerré el día haciendo el cartel de 120 × 90 cm.',
    'la primera hoja del informe, el cartel reducido y la portada de los manuales.')
asesor()

# ---------------------------------------------------------------- 15 nov
dia('Domingo 15 de noviembre de 2026 · Empiezo la bitácora')
sesion('Juntar la historia', '8:00',
    'Hoy reuní todo lo que había pasado en el proyecto para escribirlo en el libro de actas. Me prometí que de aquí en adelante escribiría la bitácora el mismo día en que trabaje.',
    'graficas/linea_de_tiempo.png.')
sesion('Una regla para no desordenarme', '8:32',
    'Revisé qué documentos se habían quedado atrás con el cambio de nombre y los corregí. Anoté las 13 decisiones que me faltaban y guardé en el proyecto los programas que generan los manuales y este guion. Me puse una regla: cada vez que trabaje, actualizo en la misma sesión la documentación, la bitácora, los manuales y el informe.')
asesor()

# ---------------------------------------------------------------- 16 nov
dia('Lunes 16 de noviembre de 2026 · Mis canciones')
sesion('Usar la app como alumno', '17:00',
    'Usé la app como un alumno más y encontré tres cosas que estorbaban: no había lugar para mis canciones, las notas que caen eran muy pequeñas y había que bajar con el ratón. Hice Mis canciones, un panel lateral y notas más grandes. Lo documenté todo. Lo malo: no lo subí a GitHub, y días después la laptop se descompuso y perdí ese trabajo. Fue una lección dura.',
    'la captura que guardé antes de que fallara la laptop.')
asesor()

# ---------------------------------------------------------------- 21 nov
dia('Sábado 21 de noviembre de 2026 · Volver a empezar')
sesion('Laptop nueva', '10:30',
    'Gracias a GitHub todo lo demás estaba a salvo. En la laptop nueva bajé el proyecto, comprobé que estaba igual que el 15 de noviembre e instalé todo lo necesario. Decidí rehacer lo perdido con lo que recordaba y con mis capturas. Regla nueva: subir los cambios en cuanto cada parte funcione. Perder el trabajo me dolió, pero aprendí. No me vuelve a pasar.',
    'captura del historial de GitHub.')
sesion('Menos pestañas, más claridad', '12:31',
    'Nueve pestañas eran demasiadas para un principiante. Quedaron seis: Inicio, Lecciones, Canciones, Ejercicios, Metrónomo y Progreso. Rehíce Mis canciones con tarjetas que muestran el origen, el tempo y el mejor resultado, con botones para tocarla, aprenderla, corregirla o borrarla. Lo que se practica quedó en Ejercicios y lo que crea una canción (grabar, MP3 o video) en Canciones; los ajustes se fueron a un engrane y Mi teclado al indicador de conexión.',
    'graficas/pestanas.png.')
sesion('Notas que se pueden leer', '13:00',
    'Pasé los controles a un panel lateral y las notas que caen crecieron de 200 a 480 píxeles; cada una muestra su nombre. Un principiante se guía por el nombre, y además se puede agrandar con un botón. Quiero que todo se entienda sin que nadie lo explique. Les puse nombres claros a los modos: A mi ritmo, Con el pulso y Solo ver.',
    'captura de una canción con el panel lateral.')
sesion('Adiós al scroll', '13:42',
    'Hice que cada pantalla quepa completa en la ventana y revisé las 45 lecciones a 1366 × 768. Si algo no cabe, primero se achica un poco, nunca menos del 85 %, para que la letra se siga leyendo. Actualicé los manuales con 14 capturas y llegué a 539 pruebas unitarias y 83 de interfaz.',
    'capturas de Inicio, Lecciones y Metrónomo, cada una completa en una pantalla.')
sesion('Que todo diga lo mismo', '14:30',
    'Revisé que el informe, los manuales, el cartel y este guion usaran los nombres nuevos, porque el jurado los va a comparar con la demostración. Corregí nombres viejos, una fecha del glosario y una coma repetida en el informe.')
figura('pestanas.png', 'Cómo cambió la barra de pestañas el 21 de noviembre.')
asesor()

# ---------------------------------------------------------------- 25 nov
dia('Miércoles 25 de noviembre de 2026 · Una bitácora con mi voz')
sesion('Reescribí el guion', '18:57',
    'El guion me parecía una lista fría de cambios técnicos. Lo reescribí como diario, con mis palabras, una hora fija por sesión y gráficas que se generan solas con la información del proyecto. Agregué la línea de tiempo, la arquitectura, el cambio de pestañas y el crecimiento de las pruebas. Quería que se notara lo que de verdad viví: qué hice, por qué y qué salió mal.',
    'una o dos gráficas impresas.')
asesor()

# ---------------------------------------------------------------- 28 nov
dia('Sábado 28 de noviembre de 2026 · Referencias recientes')
sesion('Fuentes de los últimos tres años', '16:58',
    'El asesor me pidió referencias de 2023 en adelante. Siete eran más viejas: Bardin, Osterwalder, dos patentes, la guía de Scrum, MusicXML 4.0 y dos artículos de 2022. Busqué fuentes nuevas y comprobé cada una en su página o en Crossref: dos patentes de 2023 y 2024 (una de la empresa de Simply Piano), revisiones de 2024 sobre transcripción y sobre Scrum, y estudios de 2025. Los libros de piano no cambiaron porque solo ordenan los temas. Para el análisis de contenido usé Hernández-Sampieri (2023), que ya estaba en la lista.',
    'la lista nueva de referencias.')
asesor()

# ---------------------------------------------------------------- 3 dic
dia('Jueves 3 de diciembre de 2026 · Preparar la exposición')
sesion('La exposición para el salón', '15:12',
    'En la materia me tocaba exponer mi proyecto con mi equipo, así que hice la presentación: por qué hice la app, cómo funciona, las lecciones, las canciones, el metrónomo y una demostración en vivo. Repartí los temas entre los cinco integrantes y le escribí a cada uno su guion, para que todos supieran qué decir. Yo me quedé con la demostración, porque soy el que conoce la app con el teclado.',
    'la portada de la exposición.')
sesion('Una bitácora que sí se pueda escribir', '16:10',
    'El guion largo de la bitácora tenía 95 páginas y pasarlo a mano no era realista. Hice esta versión de unas 40 hojas: un día por página, sin repeticiones, y con los anexos aparte para imprimir y pegar. Así puedo escribirla con calma y que se vea ordenada.')
asesor()

# ---------------------------------------------------------------- 5 dic
dia('Sábado 5 de diciembre de 2026 · Ya estoy registrado')
sesion('Registro en el SIGPE', '7:10',
    'Ya tengo el número de registro del concurso en el SIGPE: 27-AD1596. Lo puse en el encabezado del informe y en la primera hoja de esta bitácora. Aproveché para revisar que en todos lados dijera lo mismo: el nombre es Data Piano y no Data, y la app tiene un costo bajo o mínimo, no «gratis», como me pidió el asesor. Lo cambié en la app, el informe, los manuales, el cartel y la exposición. En el informe dejé solo mi nombre como autor, puse al día el cronograma y las cifras de pruebas y corregí el formato APA de las referencias. Lo más difícil fue que todo cupiera en las 27 páginas, que es el máximo.',
    'copia del FOREG con el registro 27-AD1596.')
asesor()

# ---------------------------------------------------------------- 6 dic
dia('Domingo 6 de diciembre de 2026 · Evidencias y ensayo de la demo')
sesion('Las evidencias para pegar', '9:54',
    'Para que la bitácora tuviera pruebas de cada día, saqué capturas de la app tal como era en cada fecha. Con Git puedo regresar el código a cualquier día, así que abrí cada versión y le tomé foto. Por eso las primeras capturas todavía dicen «Data». Las acomodé en hojas para recortar y pegar, del tamaño del libro.')
sesion('Preparar la demostración', '10:45',
    'No quería que la demostración dependiera del internet de la escuela. Preparé un comando que sirve la app desde mi laptop y una canción sacada de un video de notas que caen, que importé antes porque leerla tarda unos diez minutos. Ensayé los cuatro pasos: conectar el teclado, enseñar Video a partitura, tocarla a mi ritmo y luego con el pulso. Mi plan B, si fallaba el cable, era tocar con el teclado de la laptop. También pasé la exposición a PowerPoint, para poder abrirla en la computadora del salón.',
    'la lista de los cuatro pasos de la demo.')
asesor()

# ---------------------------------------------------------------- 7 dic
dia('Lunes 7 de diciembre de 2026 · Otra vez con el teclado de verdad')
sesion('Probar lo nuevo con el PSR-E383', 'hora: ____',
    'Desde el 31 de octubre no había probado con mi teclado lo que agregué después. Hoy conecté el PSR-E383 y lo probé: las herramientas, Componer, Bit en 3D, las notas que caen, la lección automática, Mis canciones, las pestañas nuevas y el aviso cuando se desconecta el teclado. [Escribe aquí qué funcionó y qué falló.] Era importante hacerlo antes de exponer, porque en el salón iba a usar el teclado real. Todavía me falta cronometrar la detección y medir la latencia.',
    'una foto de la prueba con el teclado.')
asesor()

# ---------------------------------------------------------------- 8 dic
dia('Martes 8 de diciembre de 2026 · La primera exposición en mi salón')
sesion('Presentar el prototipo', 'hora de la clase',
    'Hoy presenté Data Piano en mi salón, el 5D, para la materia. Expuse junto a mi equipo de la materia, mis compañeros Uriel, Yuksel, Iker y Julio, y en una hora y media explicamos todo: por qué hice la app, cómo funciona con el teclado, las lecciones, las canciones y el metrónomo. Todo el salón mostró interés y el profesor también. Lo único que falló fueron algunos detalles del internet del salón, pero no detuvieron la demostración. Me sirvió para ver que la app se entiende cuando se la explico a otros.',
    'una foto de la exposición.')
sesion('Cinco compañeros la usaron', 'hora de la clase',
    'Lo que más me importaba era ver a otras personas usarla. Cinco compañeros la probaron con diferentes lecciones de la Unidad 1 y las cinco las aprobaron. Fue la primera vez que alguien que no soy yo usa la app de principio a fin, y funcionó. Todavía me falta medir con calma cuánto tardan, su precisión y dónde se atoran, como lo pide el plan de pruebas.',
    'la lista de quién probó qué lección y una foto de un compañero tocando.')
asesor()

# ---------------------------------------------------------------- 12 dic
dia('Sábado 12 de diciembre de 2026 · Preparar el puesto')
sesion('Que Bit no se quede callado', '7:59',
    'El lunes es la fase local y en la exposición del salón noté que la voz de Bit no se oía sin internet. Encontré que la app tomaba cualquier voz en español, aunque viviera en internet, y que no esperaba a que el navegador terminara de cargarlas. Ahora usa primero las voces instaladas en la laptop, prueba otra si una falla y avisa si ninguna habla. También puse un botón en Ajustes para probar la voz.',
    'captura de Ajustes con la voz probada.')
sesion('Modo exposición', '8:05',
    'Voy a estar en la entrada con alumnos de todos los semestres y las lecciones no están pensadas para alguien que se queda un minuto. Hice un modo exposición con tres niveles (Principiante, Intermedio y Difícil) y tres actividades en cada uno. Vuelve solo al inicio si nadie toca, no cambia mi progreso y cuenta cuántas personas tocaron, sin nombres. Ese conteo no demuestra que alguien aprendió; solo dice cuánta gente lo usó.',
    'captura del menú con los tres niveles.')
sesion('Sin soltar el piano', '8:19',
    'Practicando me di cuenta de que tenía que quitar las manos del teclado en cada paso para presionar Siguiente. Ahora la lección avanza sola cuando Bit termina de hablar o cuando supero el paso. La tecla más aguda avanza, la más grave repite y las preguntas se contestan tocando la tecla de cada opción.',
    None)
sesion('Subir de velocidad poco a poco', '8:25',
    'Al practicar una canción sentí muy brusco pasar de una mano a las dos con metrónomo. En Aprender paso a paso las dos manos ahora se juntan primero nota por nota y luego suben una escalera hasta la velocidad de la canción: si va a 60, son 40, 50 y 60. Si lo logro sube sola y si fallo dos veces baja una.',
    'captura de la escalera de velocidades.')
sesion('Aprender y tocar algo conocido', '9:29',
    'Mi proyecto es un prototipo didáctico, así que el modo exposición también tenía que enseñar. Pedí agregar tres minilecciones de un minuto: encontrar el Do, leer las primeras notas y tocar un acorde. También hay cinco piezas conocidas, como la Quinta Sinfonía y Jingle Bells: la persona toca solo la melodía y Bit agrega los acordes. Quería poner canciones de hoy, pero tienen derechos de autor; por eso solo salen si yo las tengo en Mis canciones, en mi laptop. Al probarla, la lección no avanzó cuando toqué un Do; se corrigió para que siempre siga sola. También vi que en la escalera de velocidades el metrónomo no iniciaba; ahora el conteo empieza solo. Después encontré la causa de fondo: el navegador no deja sonar nada antes del primer clic, y la app se quedaba esperando. Las pruebas unitarias llegaron a 594 y las de interfaz a 100. Me falta oír los arreglos y ensayarlo todo con mi teclado y sin internet antes del lunes.',
    'captura de las piezas conocidas.')
asesor()

# ---------------------------------------------------------------- 13 dic
dia('Domingo 13 de diciembre de 2026 · Aprender de memoria')
sesion('Una canción larga, por niveles', '7:57',
    'Aprendiendo una canción de unos 55 compases me pasó algo: con la app la tocaba, pero sin verla me quedaba en blanco del compás 5 al 6. Además, ver todos los pasos en una fila me agobiaba. Ahora Aprender paso a paso tiene un mapa con niveles y partes, cada parte termina tocándola de memoria y se conecta con la anterior, y los cambios de posición de la mano se ensayan con pausas. En Con el pulso ya puedo elegir los BPM. De 105 pruebas de interfaz fallaron 3, por cómo estaban escritas y no por la app; se corrigieron.',
    'captura del mapa de niveles.')
sesion('Un reto de memoria para el puesto', '8:31',
    'Llevé esa misma idea al modo exposición con una cuarta minilección: cuatro notas de Martinillo que primero se ven y luego se esconden. No quise meter más cosas un día antes. Pasaron las 106 pruebas de interfaz.',
    'captura de las cuatro minilecciones.')
sesion('Dejar lista la laptop', '19:38',
    'Decidí usar la app en Brave, con la página publicada, porque el servidor en mi laptop se puede caer. Se comprobó que abre y que la voz de Bit habla con la red cortada. En esa prueba salió un error: al terminar una minilección, Bit no decía el «¡Bien hecho!». Se corrigió en el código.',
    None)
asesor()

# ---------------------------------------------------------------- 14 dic
dia('Lunes 14 de diciembre de 2026 · El día del concurso')
sesion('Fase local', 'hora: ____',
    'Hoy fue la fase local del concurso y todo salió bien. Le expuse Data Piano a unas 80 personas y se me hizo fácil explicarlo, porque conozco cada parte del proyecto. [Escribe aquí qué te preguntó el jurado, qué fue lo que más le gustó a la gente y si algo falló.] El número es un cálculo mío, no un conteo. Haber expuesto antes en mi salón y preparar el modo exposición me ayudó a llegar con todo listo.',
    'una foto del stand y, cuando la den, la hoja con el resultado.')
sesion('La siguiente mejora', 'hora: ____',
    'Ya pasado el concurso, volví a pensar en cómo estudio. Cuando empiezo compases nuevos, la mano no sabe de dónde viene. Mi idea es que cada parte nueva empiece tocando el último compás que ya me sé, para que la mano se acostumbre al cambio y no me pierda entre compases.')
asesor()

# ---------------------------------------------------------------- 23 dic
dia('Miércoles 23 de diciembre de 2026 · Que no se trabe')
sesion('En celular iba fatal', 'hora: ____',
    'Mis amigos abrieron Data Piano en su celular, con Chrome y Brave, y me dijeron que iba muy mal. A mí también se me traba la laptop desconectada con menos de 20 % de pila. Al medir en un celular simulado, Canciones iba a 20 cuadros por segundo, porque el borde de las 72 tarjetas giraba todo el tiempo. Ahora solo gira al pasar el ratón y la lista va a 60. También puse Efectos en Ajustes, que en Automático quita los adornos si el equipo va lento, y en celular las secciones van abajo y las teclas se ven más anchas.',
    'captura de la app en un celular y la opción Efectos.')
sesion('Abrir más rápido', 'hora: ____',
    'Seguí con lo que tarda en abrir. En el celular simulado, una lección congelaba la pantalla casi un segundo por preparar a Bit y la partitura antes de necesitarlos; ahora se cargan mientras leo los primeros pasos y quedó en 0.27 segundos. MP3 a piano se guarda hasta que se usa, y la primera visita baja de 6.7 a 4.8 MB. Al tocar, solo se redibuja la tecla que cambia y el fondo se queda quieto. Todavía falta que las partituras abran más rápido y, sobre todo, probarlo en celulares de verdad: hasta hoy solo lo medí en uno simulado.',
    'tabla con lo medido antes y después.')
sesion('Un respaldo que sí respalda', 'hora: ____',
    'Al revisar qué faltaba salió un error en el respaldo: al restaurarlo, mis canciones recibían un número nuevo y sus resultados se quedaban con el viejo, así que se perdían o podían salir en otra canción. Ya se corrigió, y ahora el archivo también lleva el avance de Aprender paso a paso. Quedaron tres pruebas automáticas nuevas para que no vuelva a pasar. También se corrigieron los documentos que se habían quedado atrás.',
    None)
sesion('Seguir donde me quedé', 'hora: ____',
    'Si dejaba una lección a la mitad, al volver empezaba desde el paso uno. Ahora se abre en el paso que falta, y Inicio me dice en cuál voy. En Canciones ya se puede buscar, marcar favoritas y ver las últimas que abrí. También hay pantalla completa, y el celular no se apaga mientras practico; esto último falta probarlo en un celular de verdad.',
    'captura de Inicio con «Vas en el paso…» y de la Biblioteca con una favorita.')
sesion('Mejorar las lecciones', 'hora: ____',
    'Hay piezas de las lecciones que se me complican. Aprender paso a paso lo hice después de escribir las unidades, así que las lecciones no lo usan. Al revisarlas vi que las 10 canciones pasan de tocarse sin tempo a tocarse completas con el pulso, y que 6 son a dos manos sin practicar antes cada una. Mi idea fue ofrecer ahí Aprender paso a paso, y ya se puede: se abre desde la lección y al salir regresa al mismo paso. Si fallo dos veces, la app me ofrece ir más despacio o repetir solo los compases donde fallé. Nada de eso aprueba el paso: para seguir hay que tocar la pieza completa.',
    'captura de la ayuda después de dos intentos.')
sesion('Las canciones, de menos a más', 'hora: ____',
    'Cambié las 10 lecciones que terminan con una canción. En las 6 a dos manos primero se practica cada mano sola y luego las dos juntas. Antes de tocarla a su velocidad hay una pasada más despacio con el pulso; Martinillo, por ejemplo, va a 60 y luego a 80. Esos pasos se pueden saltar y no bajan las estrellas, para no alargarle la lección a quien ya le sale. Falta que el maestro de música revise el orden y las velocidades.',
    'tabla con los pasos de Martinillo.')
sesion('La primera nota que se perdía', 'hora: ____',
    'Una prueba del modo exposición fallaba a veces y no sabía por qué. La repetí 16 veces y falló 6. Mi primera idea estaba mal. Con mensajes de registro vi que, si la partitura terminaba de dibujarse en el momento justo, la práctica avanzaba sola una nota. Era un error de la app y podía pasarle a un alumno en cualquier pieza en A mi ritmo. Lo corregí, pero la prueba seguía fallando: también tocaba antes de que la partitura terminara de cargar. Corregí las dos cosas y pasó 40 de 40.',
    'pantalla con la pieza en la segunda nota y cero correctas.')
asesor()

dia('Jueves 24 de diciembre de 2026 · Practicar solo lo que cuesta')
sesion('Mis compases difíciles', 'hora: ____',
    'Cuando una canción se me complica, casi siempre me trabo en el mismo compás y acabo repitiendo todo. Ahora la app recuerda en qué compases fallo y pone un botón en la canción. Al presionarlo arma una práctica corta con los tres más difíciles; cada uno se toca con el compás anterior y el siguiente, primero a mi ritmo, luego despacio con el pulso y al final a su velocidad. Un compás sale de la lista cuando me sale bien dos veces seguidas. Al principio salía con una sola vez y despacio, y eso no quería decir que ya lo supiera. Falta probarlo con mi teclado.',
    'captura de la lista de compases difíciles.')
sesion('Ayer me salía', 'hora: ____',
    'Muchas veces una parte me sale de memoria y al otro día ya no me acuerdo. Hice el Repaso del día: la app anota qué partes ya toqué de memoria y me las vuelve a pedir al día siguiente, luego a los 3 días y después cada semana. Si una no me sale, me la pide otra vez mañana. Aparece en la canción y en Inicio, y son cinco partes como máximo para que no se haga largo. Para probarlo sin esperar, una prueba automática le hace creer a la app que ya es mañana. Falta usarlo varios días de verdad para saber si esos plazos son buenos.',
    'captura del Repaso del día.')
asesor()

dia('Domingo 27 de diciembre de 2026 · Memoria con niebla y corregir jugando')
sesion('Tocar de memoria sin números', 'hora: ____',
    'Al tocar de memoria la app tapaba todo y solo decía en qué compás iba. No me servía, porque yo no me acuerdo de una canción por números. Lo cambié: primero se ve la parte completa y un letrero dice dónde empiezo. Al tocar la primera nota se nubla lo que sigue, y se va despejando lo que ya toqué. Al principio solo lo hice borroso, pero los números de los dedos todavía se alcanzaban a leer, así que ahora las notas se quitan y en su lugar queda una mancha que dice cuándo tocar, pero no qué. Falta probarlo con mi teclado.',
    'captura de la partitura nublada a la mitad.')
sesion('Corregir donde caen las notas', 'hora: ____',
    'Las canciones que saco de un video a veces traen notas mal, y corregirlas en la partitura cuesta trabajo si apenas la estás aprendiendo a leer. Ahora se corrigen en las notas que caen: arrastras la nota a su tecla, la estiras o tocas un hueco para agregar otra. Si ese pasaje se repite, la app ofrece arreglarlo en todos, y marca las notas que le parecen raras con una propuesta. Nunca cambia nada sola, porque también se puede equivocar. De paso salió un error viejo: alargar una nota recorría una mano y la otra no, y quedaban desfasadas. Falta medir cuántos errores encuentra en videos de verdad.',
    'captura del editor con una nota dudosa.')
asesor()

B += [
    ('h1', 'Lo que falta (escríbelo el día que pase)'),
    ('table', ['Actividad', 'Qué anotar', 'Pega'], [
        ['Medir la latencia y la detección', 'Cómo lo medí y los valores contra las metas de 50 ms y 2 s.', 'Tabla con las mediciones.'],
        ['Pruebas con 3 a 5 principiantes (la primera fue el 8 de diciembre con 5 compañeros)', 'Cuánto tardaron en la Unidad 1, su precisión en la Unidad 2 y dónde se atoraron.', 'Guía de observación y fotos con permiso.'],
        ['Prueba en celulares reales y en la laptop con poca pila', 'Qué celular y navegador, y qué se trabó o se vio cortado.', 'Capturas que me manden mis amigos.'],
        ['Revisión del maestro de música', 'Qué corrigió y en cuántos intentos coincidió con la app.', 'Notas del maestro.'],
        ['Búsqueda en el IMPI y Google Patents', 'Qué busqué y qué encontré.', 'Capturas.'],
        ['Resultado de la fase local (fue el 14 de diciembre)', 'Puntaje, qué dijo el jurado y si paso a la fase estatal.', 'Hoja de resultados y foto del stand.'],
    ], [2900, 3900, 2548]),
]

# ================================================================ anexos para imprimir y pegar (no se copian a mano)
PRUEBAS = [
    ['29 de octubre, 7:50', '27', '—', '—'], ['29 de octubre, 9:06', '102', '—', '—'], ['1 de noviembre, 11:05', '277', '—', '—'],
    ['4 de noviembre, 13:48', '304', '7', '60'], ['8 de noviembre, 10:00', '448', '15', '71'], ['14 de noviembre, 7:44', '480', '15', '75'],
    ['14 de noviembre, 9:10', '528', '15', '79'], ['21 de noviembre, 13:42', '539', '15', '83'],
    ['12 de diciembre', '594', '15', '100'],
    ['13 de diciembre', '607', '15', '106'],
    ['23 de diciembre', '663', '15', '140'],
    ['24 de diciembre', '693', '15', '152'],
    ['27 de diciembre', '710', '15', '162'],
]
B += [
    ('h1', 'Anexo 1 · El proyecto en números'),
    ('p', 'Los anexos no se copian a mano: se imprimen en pequeño y se pegan al final del libro como evidencia.'),
]
figura('cambios_por_dia.png', 'Cuántos cambios guardé en Git cada día que trabajé.')
figura('pruebas.png', 'Cómo crecieron las pruebas automáticas.')
B += [
    ('table', ['Fecha y hora', 'Unitarias', 'Del servidor', 'De interfaz'], PRUEBAS, [3300, 2000, 2000, 2048]),
    ('h2', 'Contenido'),
    ('table', ['Indicador', 'Cantidad'], [
        ['Lecciones en borrador', '45 (40 de las 10 unidades y 5 de la unidad extra)'],
        ['Partituras', '72, con digitación'],
        ['Cápsulas de cultura', '11'],
        ['Imágenes de las lecciones', '69'],
        ['Términos del glosario', '59'],
    ], [4200, 5148]),
    ('h2', 'Errores que encontraron las pruebas'),
    ('step', '•\tEl modo espera pedía volver a tocar una nota ligada.'),
    ('step', '•\tLos pasos de mano izquierda de cinco lecciones se aprobaban sin tocar nada.'),
    ('step', '•\tUn error impedía leer cualquier PDF.'),
    ('step', '•\tUn tramo con repeticiones tomaba compases de más.'),
    ('step', '•\tImportar fallaba si llegaba antes que la base de datos.'),
    ('step', '•\tEl reloj del metrónomo podía quedarse sonando después de detenerlo.'),
]
figura('tipos_de_paso.png', 'De qué tipos de paso están hechas las 45 lecciones.')

B.append(('h1', 'Anexo 2 · Las 45 lecciones'))
unidades = json.load(io.open('public/contenido/unidades.json', encoding='utf-8'))
unidades = unidades if isinstance(unidades, list) else unidades['unidades']
NOMBRE_TIPO = {'explicacion': 'explicación', 'pruebalo': 'pruébalo', 'quiz': 'pregunta', 'lectura': 'lectura', 'ritmo': 'ritmo', 'oido': 'oído',
               'ejercicio': 'ejercicio', 'cancion': 'canción', 'capsula': 'cápsula'}
for n, u in enumerate(unidades, 1):
    nombre = 'Unidad extra' if u.get('extra') else 'Unidad %d' % n
    filas = []
    for lid in u['lecciones']:
        lid = lid if isinstance(lid, str) else lid['id']
        d = json.load(io.open(os.path.join('public/contenido/lecciones', lid + '.json'), encoding='utf-8'))
        tipos = {}
        for paso in d['pasos']:
            tipos[paso['tipo']] = tipos.get(paso['tipo'], 0) + 1
        num = ('A.%d' % int(lid[-2:])) if u.get('extra') else '%d.%d' % (n, int(lid[-2:]))
        filas.append([num, d['titulo'], str(len(d['pasos'])), ', '.join('%d de %s' % (c, NOMBRE_TIPO.get(t, t)) for t, c in tipos.items())])
    B.append(('h2', '%s · %s' % (nombre, u['titulo'])))
    B.append(('table', ['Lección', 'Título', 'Pasos', 'Tipos de paso'], filas, [1100, 2900, 900, 4448]))

B.append(('h1', 'Anexo 3 · Las 72 partituras y las 11 cápsulas'))
indice = json.load(io.open('public/contenido/partituras/indice.json', encoding='utf-8'))
NOMBRE_PART = {'ejercicio': 'Ejercicio', 'ritmo': 'Ritmo', 'cancion': 'Canción'}
filas = [['Extra' if e['unidad'] == 11 else str(e['unidad']), e['titulo'], NOMBRE_PART.get(e['tipo'], e['tipo']),
          'Original del proyecto' if e['compositor'] == 'Data' else e['compositor'], str(e['tempo'])] for e in indice]
B.append(('table', ['Unidad', 'Partitura', 'Tipo', 'Autor', 'Tempo'], filas, [1000, 3500, 1300, 2548, 1000]))
B.append(('h2', 'Cápsulas de cultura'))
for f in sorted(glob.glob('public/contenido/capsulas/*.md')):
    B.append(('step', '•\t' + io.open(f, encoding='utf-8').readline().lstrip('# ').replace('*', '').strip()))
B.append(('h1', 'Anexo 4 · Qué revisa cada grupo de pruebas'))
unit, e2e = [], []
for l in io.open('docs/10-pruebas.md', encoding='utf-8').read().splitlines():
    m = re.match(r'\| `([^`]+)` \| (.*) \|\s*$', l)
    if m:
        (e2e if m.group(1).startswith('e2e/') else unit).append([m.group(1), m.group(2).replace('`', '').replace('**', '')])
B.append(('h2', 'Pruebas de interfaz, con un teclado simulado'))
B.append(('table', ['Archivo', 'Qué prueba'], e2e, [2600, 6748]))
B.append(('h2', 'Pruebas unitarias y del servidor'))
B.append(('table', ['Archivo', 'Qué prueba'], unit, [3200, 6148]))

build(base, out, 'DATA PIANO · Guion para la bitácora', B, img_dir)
print('Listo:', out, '| palabras para escribir a mano:', PALABRAS)
