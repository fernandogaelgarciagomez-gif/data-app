# -*- coding: utf-8 -*-
"""Genera un manual .docx a partir de una lista de bloques, usando el informe como base de estilos."""
import zipfile, os, re
from xml.sax.saxutils import escape

W_NS = ('xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" '
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '
        'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" '
        'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" '
        'xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"')
IMG_REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image'


def rpr(bold=False, italic=False, size=None):
    s = ''
    if bold:
        s += '<w:b/><w:bCs/>'
    if italic:
        s += '<w:i/><w:iCs/>'
    if size:
        s += '<w:sz w:val="%d"/><w:szCs w:val="%d"/>' % (size * 2, size * 2)
    return '<w:rPr>%s</w:rPr>' % s if s else ''


def runs(text, bold=False, italic=False, size=None):
    """**negritas** dentro del texto."""
    out = ''
    for i, part in enumerate(re.split(r'\*\*(.+?)\*\*', text)):
        if part:
            out += '<w:r>%s<w:t xml:space="preserve">%s</w:t></w:r>' % (rpr(bold or i % 2 == 1, italic, size), escape(part))
    return out


def para(text, ppr='', **kw):
    return '<w:p>%s%s</w:p>' % ('<w:pPr>%s</w:pPr>' % ppr if ppr else '', runs(text, **kw))


def cell(text, width, bold=False):
    return ('<w:tc><w:tcPr><w:tcW w:w="%d" w:type="dxa"/><w:tcMar><w:top w:w="50" w:type="dxa"/><w:left w:w="90" w:type="dxa"/>'
            '<w:bottom w:w="50" w:type="dxa"/><w:right w:w="90" w:type="dxa"/></w:tcMar></w:tcPr>%s</w:tc>'
            % (width, para(text, '<w:spacing w:after="0" w:line="240" w:lineRule="auto"/><w:jc w:val="left"/>', bold=bold)))


def table(header, rows, widths):
    b = ''.join('<w:%s w:val="single" w:sz="4" w:space="0" w:color="auto"/>' % s for s in ('top', 'left', 'bottom', 'right', 'insideH', 'insideV'))
    x = '<w:tbl><w:tblPr><w:tblW w:w="%d" w:type="dxa"/><w:tblBorders>%s</w:tblBorders></w:tblPr>' % (sum(widths), b)
    x += '<w:tr><w:trPr><w:cantSplit/><w:tblHeader/></w:trPr>%s</w:tr>' % ''.join(cell(h, w, True) for h, w in zip(header, widths))
    for row in rows:
        x += '<w:tr><w:trPr><w:cantSplit/></w:trPr>%s</w:tr>' % ''.join(cell(c, w) for c, w in zip(row, widths))
    return x + '</w:tbl>' + para('', '<w:spacing w:after="0" w:line="240" w:lineRule="auto"/>')


def image(rid, n, cx, cy):
    return ('<w:p><w:pPr><w:keepNext/><w:spacing w:after="60" w:line="240" w:lineRule="auto"/><w:jc w:val="center"/></w:pPr><w:r><w:drawing>'
            '<wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="%d" cy="%d"/><wp:docPr id="%d" name="Captura %d"/>'
            '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic>'
            '<pic:nvPicPr><pic:cNvPr id="%d" name="Captura %d"/><pic:cNvPicPr/></pic:nvPicPr>'
            '<pic:blipFill><a:blip r:embed="%s"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>'
            '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="%d" cy="%d"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>'
            '</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>') % (cx, cy, 100 + n, n, 100 + n, n, rid, cx, cy)


def build(base, dst, header_text, blocks, img_dir):
    z = zipfile.ZipFile(base)
    body, rels, media, fig = '', '', [], 0
    center = '<w:jc w:val="center"/>'
    for b in blocks:
        kind = b[0]
        if kind == 'cover':
            body += para('', '<w:spacing w:before="1800"/>')
            body += para(b[1], center, bold=True, size=30)
            body += para(b[2], center, bold=True, size=16)
            body += para('', '<w:spacing w:before="900"/>')
            for line in b[3]:
                body += para(line, '<w:spacing w:after="60"/>' + center, size=12)
        elif kind == 'toc':
            body += para('Índice', '<w:pageBreakBefore/>', bold=True, size=14)
            body += ('<w:p><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> TOC \\o "1-2" \\h \\z \\u </w:instrText></w:r>'
                     '<w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>Actualice este índice en Word.</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p>')
        elif kind == 'h1':
            body += para(b[1], '<w:pStyle w:val="Ttulo1"/><w:pageBreakBefore/>', size=14)
        elif kind == 'h2':
            body += para(b[1], '<w:pStyle w:val="Ttulo2"/>', size=12)
        elif kind == 'p':
            body += para(b[1])
        elif kind == 'step':
            body += para(b[1], '<w:spacing w:after="80"/><w:ind w:left="425" w:hanging="425"/><w:jc w:val="left"/>')
        elif kind == 'code':
            body += ('<w:p><w:pPr><w:spacing w:after="80" w:line="240" w:lineRule="auto"/><w:ind w:left="425"/><w:jc w:val="left"/></w:pPr>'
                     '<w:r><w:rPr><w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:cs="Consolas"/><w:sz w:val="20"/></w:rPr>'
                     '<w:t xml:space="preserve">%s</w:t></w:r></w:p>') % escape(b[1])
        elif kind == 'note':
            body += para(b[1], '<w:pBdr><w:left w:val="single" w:sz="18" w:space="8" w:color="7F7F7F"/></w:pBdr><w:ind w:left="284"/>', italic=False)
        elif kind == 'table':
            body += table(b[1], b[2], b[3])
        elif kind == 'img':
            fig += 1
            rid = 'rIdM%d' % fig
            name = 'manual%d.png' % fig
            media.append((name, os.path.join(img_dir, b[1])))
            rels += '<Relationship Id="%s" Type="%s" Target="media/%s"/>' % (rid, IMG_REL, name)
            cx = 5486400
            body += image(rid, fig, cx, int(cx / b[3]) if len(b) > 3 else int(cx * 768 / 1366))
            body += para('Figura %d. %s' % (fig, b[2]), '<w:spacing w:after="200"/>' + center, italic=True, size=10)
        else:
            raise ValueError(kind)
    src = z.read('word/document.xml').decode('utf-8')
    sect = re.findall(r'<w:sectPr[^>]*>(?:(?!<w:sectPr).)*?</w:sectPr>', src, flags=re.S)[-1]
    doc = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document %s><w:body>%s%s</w:body></w:document>' % (W_NS, body, sect)
    hdr = z.read('word/header1.xml').decode('utf-8')
    hdr = re.sub(r'(<w:t[^>]*>)[^<]*(</w:t>)', lambda m: m.group(1) + escape(header_text) + m.group(2), hdr, count=1)
    old_rels = z.read('word/_rels/document.xml.rels').decode('utf-8')
    old_rels = re.sub(r'<Relationship [^>]*Type="%s"[^>]*/>' % re.escape(IMG_REL), '', old_rels)
    new_rels = old_rels.replace('</Relationships>', rels + '</Relationships>')
    out = zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED)
    for it in z.infolist():
        if it.filename.startswith('word/media/'):
            continue
        data = {'word/document.xml': doc.encode('utf-8'), 'word/header1.xml': hdr.encode('utf-8'),
                'word/_rels/document.xml.rels': new_rels.encode('utf-8')}.get(it.filename)
        out.writestr(it, data if data is not None else z.read(it.filename))
    for name, path in media:
        out.write(path, 'word/media/' + name)
    out.close()
    return fig
