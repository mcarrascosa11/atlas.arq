# 032 · ¿Cuánto de la Sagrada Família llegó a ver Gaudí? -> motor/web/v032.json
# Datos de OpenStreetMap (datos/sagrada/*.json, descargados por motor/ci/job.json):
#   - planta del templo (relación 9194723) y posición, base y nombre de cada torre (partes de edificio «Torre de …»)
#   - escalonado de la torre de Jesús y basamento del crucero (partes sin nombre en el centro), sacristía oeste
#   - Eixample de alrededor (edificios con número de plantas, 3,1 m por planta; 18 m si no lo tiene)
# Alturas de las torres: las oficiales del templo (Cuaderno informativo 10 de sagradafamilia.org): Jesús 172,5 m, María 138 m,
# evangelistas 135 m; apóstoles con la altura de OSM (98–112 m, dentro del 98,5–120 m oficial). Cruz de Jesús: 17 m de alto y 13,5 m de ancho.
# Lo que vio Gaudí (1926): la fachada del Nacimiento con la torre de Bernabé acabada (las otras tres, casi) y el ábside.
# El cuerpo del templo se dibuja como volumen esquemático de 45 m (30 m en el ábside), sin rótulos de cota.
import json, math, os, sys
from shapely.geometry import Polygon, LineString, Point, box
from shapely.ops import linemerge, polygonize, unary_union
from shapely import affinity
ROOT = sys.argv[1] if len(sys.argv) > 1 else '.'
DD = os.path.join(ROOT, 'datos', 'sagrada')
def carga(pref):
    for k in range(4):
        try:
            d = json.load(open(os.path.join(DD, f'{pref}_{k}.json')))
            if d.get('elements'): return d
        except Exception: pass
    return {'elements': []}
SF, CTX = carga('sf'), carga('ctx')
LAT0, LON0 = 41.40363, 2.17436
KX = 111320 * math.cos(math.radians(LAT0)); KZ = 110574
P = lambda p: ((p['lon'] - LON0) * KX, (p['lat'] - LAT0) * KZ)
R1 = lambda xy: [[round(x, 2), round(y, 2)] for x, y in xy]
def polys(e):
    if e['type'] == 'way' and len(e.get('geometry', [])) >= 4: return [Polygon([P(p) for p in e['geometry']]).buffer(0)]
    if e['type'] == 'relation':
        ls = [LineString([P(p) for p in m['geometry']]) for m in e.get('members', []) if m.get('role') == 'outer' and len(m.get('geometry', [])) >= 2]
        return [g.buffer(0) for g in polygonize(linemerge(ls))] if ls else []
    return []
E = {e['id']: e for e in SF['elements']}
# ---- planta del templo
FOOT = max(polys(E[9194723]), key=lambda g: g.area).simplify(1.0)          # sin el festón fino: menos rayas verticales en los muros
# ---- torres
OFICIAL = {'Torre de Jesús': 172.5, 'Torre de la Mare de Déu': 138, 'Torre de Marc': 135, 'Torre de Mateu': 135, 'Torre de Joan': 135, 'Torre de Lluc': 135}
NAC = ['Torre de Bernabeu', 'Torre de Simó', 'Torre de Judes Tadeu', 'Torre de Maties']          # fachada del Nacimiento
PAS = ['Torre de Bartomeu', 'Torre de Tomàs', 'Torre de Felip', 'Torre de Jaume el Menor']        # fachada de la Pasión
T = {}
for e in SF['elements']:
    t = e.get('tags', {}); n = t.get('name', '')
    if n.startswith('Torre de') and ('building:part' in t):
        g = max(polys(e), key=lambda q: q.area); c = g.centroid; r = math.sqrt(g.area / math.pi)
        T[n] = {'n': n, 'x': round(c.x, 2), 'y': round(c.y, 2), 'r': round(r, 2), 'h': OFICIAL.get(n, float(t.get('height', 100))), 'rh': float(t.get('roof:height', 60)), 'lados': len(e.get('geometry', [])) - 1 if e['type'] == 'way' else 8}
JES = T['Torre de Jesús']; CX, CY = JES['x'], JES['y']
# escalonado de la torre de Jesús (partes sin nombre centradas en el crucero): (altura, radio equivalente)
TIER = []
for e in SF['elements']:
    t = e.get('tags', {})
    if 'building:part' in t and not t.get('name') and 'height' in t:
        g = max(polys(e), key=lambda q: q.area); c = g.centroid
        if math.hypot(c.x - CX, c.y - CY) < 3 and 100 <= float(t['height']) <= 150: TIER.append((float(t['height']), round(math.sqrt(g.area / math.pi), 2)))
TIER.sort()
BASE = []                                                       # basamento del crucero (60 y 80 m en OSM)
for e in SF['elements']:
    t = e.get('tags', {})
    if 'building:part' in t and not t.get('name') and t.get('height') in ('60', '80'):
        g = max(polys(e), key=lambda q: q.area); BASE.append({'r': R1(list(g.simplify(0.3).exterior.coords)[:-1]), 'h': float(t['height'])})
SAC = []
for e in SF['elements']:
    t = e.get('tags', {})
    if t.get('name') == 'Sagristia Oest':
        g = max(polys(e), key=lambda q: q.area); SAC.append({'r': R1(list(g.simplify(0.3).exterior.coords)[:-1]), 'h': float(t.get('height', 30)), 'rh': float(t.get('roof:height', 14))})
# ---- zonas del cuerpo: ejes del templo desde el crucero (u hacia el ábside, v hacia el Nacimiento)
MAR = T['Torre de la Mare de Déu']; ux, uy = MAR['x'] - CX, MAR['y'] - CY; l = math.hypot(ux, uy); ux, uy = ux / l, uy / l
nx = sum(T[k]['x'] for k in NAC) / 4 - CX; ny = sum(T[k]['y'] for k in NAC) / 4 - CY; l = math.hypot(nx, ny); vx, vy = nx / l, ny / l
def semiplano(ax, ay, d):                                       # puntos con (p - C)·(ax, ay) > d
    big = 400; px, py = CX + ax * d, CY + ay * d; tx, ty = -ay, ax
    return Polygon([(px + tx * big, py + ty * big), (px - tx * big, py - ty * big), (px - tx * big + ax * big, py - ty * big + ay * big), (px + tx * big + ax * big, py + ty * big + ay * big)])
ZNAC = FOOT.intersection(semiplano(vx, vy, 21)).intersection(semiplano(ux, uy, -24)).difference(semiplano(ux, uy, 17))   # brazo del Nacimiento
ZABS = FOOT.intersection(semiplano(ux, uy, 17)).intersection(Point(MAR['x'], MAR['y']).buffer(30)).difference(ZNAC)        # ábside (cabecera)
SACG = unary_union([Polygon(x['r']) for x in SAC]).buffer(0.5) if SAC else Polygon()
ZABS = ZABS.difference(SACG)
ZRES = FOOT.difference(ZNAC).difference(ZABS).difference(SACG)     # la sacristía oeste va aparte, con su altura
def anillos(g):
    return [R1(list(p.exterior.coords)[:-1]) for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and p.area > 4]
# ---- Eixample de alrededor (sin el templo)
CTXB = []
for e in CTX['elements']:
    t = e.get('tags', {})
    if 'building' not in t or e['type'] != 'way' or len(e.get('geometry', [])) < 4: continue
    g = Polygon([P(p) for p in e['geometry']]).buffer(0)
    if g.is_empty or g.area < 8 or g.intersects(FOOT.buffer(3)): continue
    c = g.centroid
    if math.hypot(c.x, c.y) > 200: continue
    try: lv = float(t.get('building:levels', ''))
    except Exception: lv = None
    try: h = float(str(t.get('height', '')).split()[0])
    except Exception: h = None
    H = h if h else (lv * 3.1 + 0.5 if lv else 18.0)
    if g.geom_type != 'Polygon': g = max(g.geoms, key=lambda q: q.area)
    CTXB.append({'r': R1(list(g.simplify(0.5).exterior.coords)[:-1]), 'h': round(min(H, 60), 1)})
out = {'FOOT': anillos(FOOT), 'ZNAC': anillos(ZNAC), 'ZABS': anillos(ZABS), 'ZRES': anillos(ZRES), 'T': list(T.values()), 'NAC': NAC, 'PAS': PAS,
       'C': [CX, CY], 'TIER': TIER, 'BASE': BASE, 'SAC': SAC, 'CTX': CTXB, 'U': [round(ux, 4), round(uy, 4)], 'V': [round(vx, 4), round(vy, 4)]}
json.dump(out, open(os.path.join(ROOT, 'motor', 'web', 'v032.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
print('v032.json: planta', round(FOOT.area), 'm² ·', len(T), 'torres ·', len(TIER), 'escalones de Jesús ·', len(BASE), 'basamentos ·', len(SAC), 'sacristía ·',
      'zonas', round(ZNAC.area), round(ZABS.area), round(ZRES.area), 'm² ·', len(CTXB), 'edificios del Eixample')
