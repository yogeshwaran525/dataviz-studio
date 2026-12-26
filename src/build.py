"""Joins the source files and fonts into one page: ../index.html"""
import base64, pathlib
d = pathlib.Path(__file__).resolve().parent
FONTS = {'overpass': 'Overpass', 'poppins': 'Poppins', 'nunito': 'Nunito', 'source-serif-4': 'Source Serif 4', 'roboto-slab': 'Roboto Slab', 'ibm-plex-mono': 'IBM Plex Mono'}
def face(f, w):
    b = base64.b64encode((d / 'fonts' / f'{f}-latin-{w}-normal.woff2').read_bytes()).decode()
    return "@font-face{font-family:'%s';font-weight:%d;src:url(data:font/woff2;base64,%s) format('woff2')}" % (FONTS[f], w, b)
t = (d / 'template.html').read_text()
t = t.replace('/*FONTS*/', '\n'.join(f'<style id="font-{f}">{face(f, 400)}{face(f, 700)}</style>' for f in FONTS))
t = t.replace('/*APP*/', '\n'.join((d / f).read_text() for f in ['lib.js', 'charts.js', 'themes.js', 'xlsx.js', 'app.js']))
(d.parent / 'index.html').write_text(t)
