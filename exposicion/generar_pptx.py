# Genera la exposición en PowerPoint (16:9) a partir de las vistas PNG de exposicion.html.
# Cada diapositiva es la imagen de la diapositiva del HTML, y sus notas del orador son el guion de esa diapositiva.
# Uso:
#   node exposicion/generar.mjs exposicion/.vistas        (deja una PNG por diapositiva)
#   python -X utf8 exposicion/generar_pptx.py exposicion/.vistas
#   → exposicion/Exposicion_Data_Piano.pptx
import html
import re
import sys
from pathlib import Path

from pptx import Presentation
from pptx.util import Emu

here = Path(__file__).parent
vistas = Path(sys.argv[1]) if len(sys.argv) > 1 else here / '.vistas'
source = (here / 'exposicion.html').read_text(encoding='utf-8')
slides = re.findall(r'<section class="slide.*?</section>', source, re.S)
images = sorted(vistas.glob('*.png'))
if len(images) != len(slides):
    sys.exit(f'Hay {len(slides)} diapositivas en el HTML y {len(images)} imágenes en {vistas}: vuelve a correr generar.mjs.')


def text(fragment: str) -> str:
    fragment = re.sub(r'<li[^>]*>', '\n• ', fragment)
    fragment = re.sub(r'<div class="say"[^>]*>', '\nDecir: ', fragment)
    fragment = re.sub(r'<br\s*/?>|</p>|</div>', '\n', fragment)
    fragment = html.unescape(re.sub(r'<[^>]+>', '', fragment))
    return '\n'.join(line.strip() for line in fragment.splitlines() if line.strip())


# Guion: cada «Diap. N · Título» (o «N–M») con lo que sigue hasta el siguiente encabezado
notes: dict[int, list[str]] = {}
speaker = re.compile(r'<h3>Diap\. (\d+)(?:[–-](\d+))? · (.*?)</h3>(.*?)(?=<h3>Diap\.|<div class="speaker">|</div>\s*</div>\s*<div class="foot">)', re.S)
for section in slides:
    who = re.search(r'class="who">.*?</span>([^<]+)', section)
    for first, last, title, body in speaker.findall(section):
        line = f'{html.unescape(title)} ({who.group(1).strip() if who else ""})\n{text(body)}'
        for number in range(int(first), int(last or first) + 1):
            notes.setdefault(number, []).append(line)

deck = Presentation()
deck.slide_width, deck.slide_height = Emu(12192000), Emu(6858000)  # 16:9
blank = deck.slide_layouts[6]
for number, image in enumerate(images, start=1):
    slide = deck.slides.add_slide(blank)
    slide.shapes.add_picture(str(image), 0, 0, deck.slide_width, deck.slide_height)
    if number in notes:
        slide.notes_slide.notes_text_frame.text = '\n\n'.join(notes[number])

out = here / 'Exposicion_Data_Piano.pptx'
deck.save(out)
print(f'Listo: {out.relative_to(here.parent)} ({len(images)} diapositivas, {len(notes)} con guion en las notas)')
