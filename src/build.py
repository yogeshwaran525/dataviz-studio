"""Joins the source files and fonts into one page: ../index.html"""
import base64, pathlib
d = pathlib.Path(__file__).resolve().parent
FONTS = {'archivo': 'Archivo', 'dm-sans': 'DM Sans', 'overpass': 'Overpass', 'poppins': 'Poppins', 'nunito': 'Nunito', 'source-serif-4': 'Source Serif 4', 'roboto-slab': 'Roboto Slab', 'ibm-plex-mono': 'IBM Plex Mono'}
def face(f, w):
    b = base64.b64encode((d / 'fonts' / f'{f}-latin-{w}-normal.woff2').read_bytes()).decode()
    return "@font-face{font-family:'%s';font-weight:%d;src:url(data:font/woff2;base64,%s) format('woff2')}" % (FONTS[f], w, b)
def faces(f):  # Archivo is one file that covers every weight and width
    if f != 'archivo': return face(f, 400) + face(f, 700)
    b = base64.b64encode((d / 'fonts' / 'archivo-latin-wdth-normal.woff2').read_bytes()).decode()
    return "@font-face{font-family:'Archivo';font-weight:100 900;font-stretch:62% 125%%;src:url(data:font/woff2;base64,%s) format('woff2')}".replace('62%', '62%%') % b
t = (d / 'template.html').read_text()
t = t.replace('/*FONTS*/', '\n'.join(f'<style id="font-{f}">{faces(f)}</style>' for f in FONTS))
t = t.replace('/*APP*/', '\n'.join((d / f).read_text() for f in ['lib.js', 'charts.js', 'themes.js', 'xlsx.js', 'match.js', 'office.js', 'app.js']))
t = t.replace('/*SCENE*/', (d / 'scene.js').read_text().replace('</script', '<\\/script'))
(d.parent / 'index.html').write_text(t)
