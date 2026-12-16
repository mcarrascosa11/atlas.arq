# 031 · Jardín del Turia (Valencia) · cauce viejo, cauce nuevo y edificios de alrededor -> motor/web/v031.json
# Todo sale de OpenStreetMap (datos/turia/*.json, descargados por motor/ci/job.json):
#   - el jardín: los 16 tramos «Jardí del Túria - Tram I…XVI» y, si está, el Parc de Capçalera; su unión cerrada (las juntas bajo los puentes) es el cauce viejo
#   - el cauce nuevo (Plan Sur): las láminas de agua del «Nuevo Cauce del Turia» y la línea del «Riu Túria» hasta el mar
#   - puentes: las vías marcadas como puente que cruzan el cauce viejo; calles principales; edificios y partes con su número de plantas (3,1 m por planta)
#   - costa y puerto, si se descargaron
# El eje del cauce viejo se saca del esqueleto (Voronoi) del polígono; sirve para la cámara, la autopista del plan y el orden en que crecen los árboles.
import json, math, os, sys, random
from shapely.geometry import Polygon, MultiPolygon, LineString, Point, MultiPoint
from shapely.ops import unary_union, voronoi_diagram, linemerge
from shapely.strtree import STRtree
ROOT = sys.argv[1] if len(sys.argv) > 1 else '.'
DD = os.path.join(ROOT, 'datos', 'turia')
def carga(pref, n=4):
    for k in range(n):
        try:
            d = json.load(open(os.path.join(DD, f'{pref}_{k}.json')))
            if d.get('elements'): return d
        except Exception: pass
    return {'elements': []}
LAT0, LON0 = 39.4700, -0.3700
KX = 111320 * math.cos(math.radians(LAT0)); KZ = 110574
P = lambda p: ((p['lon'] - LON0) * KX, (p['lat'] - LAT0) * KZ)          # x este, y norte (m)
R1 = lambda xy: [[round(x, 1), round(y, 1)] for x, y in xy]
BASE, EDIF, COSTA = carga('base'), carga('edif'), carga('costa', 3)
def rings_of(e):
    if e['type'] == 'way' and len(e.get('geometry', [])) >= 4: return [[P(p) for p in e['geometry']]]
    if e['type'] == 'relation':                                  # anillos exteriores, uniendo los tramos sueltos
        from shapely.ops import polygonize
        ls = [LineString([P(p) for p in m['geometry']]) for m in e.get('members', []) if m.get('role') == 'outer' and len(m.get('geometry', [])) >= 2]
        return [list(g.exterior.coords) for g in polygonize(linemerge(ls))] if ls else []
    return []
def poly(r):
    g = Polygon(r).buffer(0)
    return g if not g.is_empty else None
# ---- jardín y cauce viejo
TRAMS = []
for e in BASE['elements']:
    t = e.get('tags', {})
    if t.get('leisure') == 'park' and 'Túria' in t.get('name', '') and 'Tram' in t.get('name', ''):
        for r in rings_of(e):
            g = poly(r)
            if g: TRAMS.append(g)
CAP = []
for e in COSTA['elements']:
    t = e.get('tags', {})
    if t.get('leisure') == 'park' and ('Cap' in t.get('name', '') and 'alera' in t.get('name', '')):
        for r in rings_of(e):
            g = poly(r)
            if g and g.area > 5e4: CAP.append(g)
JARDIN = unary_union(TRAMS + CAP)
BED = JARDIN.buffer(45, join_style=2).buffer(-45, join_style=2)
if BED.geom_type != 'Polygon': BED = max(BED.geoms, key=lambda g: g.area)
BED = Polygon(BED.exterior).simplify(1.5)
# ---- eje del cauce: esqueleto de Voronoi dentro del cauce, camino más largo
bd = BED.exterior; pts = MultiPoint([bd.interpolate(d).coords[0] for d in [i * 8.0 for i in range(int(bd.length / 8))]])
V = voronoi_diagram(pts, edges=True); IN = BED.buffer(-12)
E = [l for g in getattr(V, 'geoms', [V]) for l in getattr(g, 'geoms', [g]) if IN.contains(l)]
nodes, adj = {}, {}
key = lambda c: (round(c[0], 2), round(c[1], 2))
for l in E:
    a, b = key(l.coords[0]), key(l.coords[-1]); w = l.length
    adj.setdefault(a, []).append((b, w)); adj.setdefault(b, []).append((a, w))
def far(src):
    import heapq
    D = {src: 0}; prev = {src: None}; h = [(0, src)]
    while h:
        d, u = heapq.heappop(h)
        if d > D[u]: continue
        for v, w in adj[u]:
            if d + w < D.get(v, 1e18): D[v] = d + w; prev[v] = u; heapq.heappush(h, (d + w, v))
    t = max(D, key=D.get); return t, D, prev
s0 = next(iter(adj)); a, _, _ = far(s0); b, D, prev = far(a)
path = []; u = b
while u is not None: path.append(u); u = prev[u]
CLs = LineString(path).simplify(6)
# suavizado (Chaikin) y remuestreo cada 20 m; el eje va de oeste (cabecera) a este (mar)
c = list(CLs.coords)
for _ in range(3):
    n = [c[0]]
    for p, q in zip(c, c[1:]): n += [(0.75 * p[0] + 0.25 * q[0], 0.75 * p[1] + 0.25 * q[1]), (0.25 * p[0] + 0.75 * q[0], 0.25 * p[1] + 0.75 * q[1])]
    c = n + [c[-1]]
L = LineString(c)
if L.coords[0][0] > L.coords[-1][0]: L = LineString(list(L.coords)[::-1])
CL = [L.interpolate(d).coords[0] for d in [i * 20.0 for i in range(int(L.length / 20) + 1)]]
# ---- puentes que cruzan el cauce
ANCHO = {'motorway': 11, 'trunk': 10, 'primary': 9, 'secondary': 8, 'tertiary': 7, 'residential': 6, 'unclassified': 6, 'service': 4, 'living_street': 5,
         'footway': 3, 'cycleway': 2.5, 'path': 2.5, 'pedestrian': 6, 'steps': 3}
BR = []
for e in BASE['elements']:
    t = e.get('tags', {})
    if e['type'] != 'way' or 'bridge' not in t or 'highway' not in t or t['bridge'] == 'no': continue
    g = LineString([P(p) for p in e['geometry']])
    if not g.intersects(BED): continue
    w = ANCHO.get(t['highway'], 4)
    try: w = max(w, float(t.get('width', '0').replace(',', '.')))
    except Exception: pass
    BR.append(g.buffer(w / 2, cap_style=2, join_style=2))
BRU = unary_union(BR).intersection(BED)                         # el tablero acaba en el borde del cauce: arriba enrasa con la calle
BRI = [p for p in getattr(BRU, 'geoms', [BRU]) if p.geom_type == 'Polygon' and p.area > 60]
PUENTES = [R1(list(p.simplify(0.8).exterior.coords)[:-1]) for p in BRI]
# ---- edificios: partes con plantas; contornos sin partes; altura = height o plantas × 3,1 m
def num(s):
    try: return float(str(s).replace(',', '.').split(';')[0].split()[0])
    except Exception: return None
parts, outl = [], []
for e in EDIF['elements']:
    if e['type'] != 'way' or len(e.get('geometry', [])) < 4: continue
    t = e.get('tags', {}); g = poly([P(p) for p in e['geometry']])
    if not g or g.area < 6: continue
    if g.geom_type != 'Polygon': g = max(g.geoms, key=lambda q: q.area)
    h = num(t.get('height')); lv = num(t.get('building:levels')); mh = num(t.get('min_height')); ml = num(t.get('building:min_level'))
    H = h if h else (lv * 3.1 + 0.6 if lv is not None else None); B0 = mh if mh else (ml * 3.1 if ml else 0)
    it = {'g': g, 'h': H, 'b': B0, 'n': t.get('name', '')}
    (parts if 'building:part' in t else outl).append(it)
tree = STRtree([p['g'].representative_point() for p in parts]) if parts else None
BLD = []
for o in outl:
    con = tree.query(o['g'], predicate='contains') if tree is not None else []
    if len(con) and o['h'] is None: continue                   # el contorno se dibuja con sus partes
    if len(con) and o['h'] is not None:                        # contorno con altura y partes: valen las partes
        continue
    BLD.append(o)
BLD += [p for p in parts if p['h'] is not None and p['h'] > 0.5]
out_b = []
for b in BLD:
    h = b['h'] if b['h'] is not None else 13.0
    h = min(h, 160)
    if h - b['b'] < 0.5: continue
    r = list(b['g'].simplify(0.4).exterior.coords)[:-1]
    if len(r) < 3: continue
    inb = 1 if BED.buffer(-3).contains(b['g'].representative_point()) else 0
    out_b.append({'r': R1(r), 'h': round(h, 1), 'b': round(b['b'], 1), 'c': inb, **({'n': b['n']} if b['n'] else {})})
# ---- calles principales (para la planta de la ciudad)
CL_H = {'motorway': 2, 'trunk': 2, 'primary': 1, 'secondary': 1, 'tertiary': 0, 'motorway_link': 0, 'trunk_link': 0}
ROADS = []
for e in BASE['elements']:
    t = e.get('tags', {})
    if e['type'] != 'way' or t.get('highway') not in CL_H or 'bridge' in t and t['bridge'] != 'no' and LineString([P(p) for p in e['geometry']]).intersects(BED): continue
    g = LineString([P(p) for p in e['geometry']]).simplify(3)
    x0, y0, x1, y1 = g.bounds
    if x1 < -8000 or x0 > 6000 or y1 < -7000 or y0 > 4000: continue
    ROADS.append({'k': CL_H[t['highway']], 'p': R1(g.coords)})
# ---- cauce nuevo (Plan Sur)
NEWW = []
for e in BASE['elements']:
    t = e.get('tags', {})
    if t.get('natural') == 'water' and t.get('water') == 'river':
        for r in rings_of(e):
            g = poly(r)
            if g and g.area > 2e5: NEWW.append(g)
NEWU = unary_union(NEWW) if NEWW else None
NEWP = [R1(list(p.simplify(4).exterior.coords)[:-1]) for p in (getattr(NEWU, 'geoms', [NEWU]) if NEWU else [])]
NEWL = []
for e in BASE['elements']:
    t = e.get('tags', {})
    if t.get('waterway') == 'river' and t.get('name') in ('Riu Túria', 'Río Turia', 'Túria', 'Turia'):
        NEWL.append(LineString([P(p) for p in e['geometry']]))
NL = linemerge(NEWL) if NEWL else None
if NL is not None and NL.geom_type != 'LineString': NL = max(NL.geoms, key=lambda g: g.length)
if NL is not None and NL.coords[0][0] > NL.coords[-1][0]: NL = LineString(list(NL.coords)[::-1])
NEWLINE = R1(NL.simplify(4).coords) if NL is not None else []
# ---- costa y puerto
COAST, PORT = [], []
for e in COSTA['elements']:
    t = e.get('tags', {})
    if t.get('natural') == 'coastline': COAST.append(R1(LineString([P(p) for p in e['geometry']]).simplify(4).coords))
    if t.get('landuse') == 'harbour':
        for r in rings_of(e):
            g = poly(r)
            if g and g.area > 1e5: PORT.append(R1(list(g.simplify(5).exterior.coords)[:-1]))
# ---- la riada: manchas de agua que salen del cauce (anillos cada 40 m hasta 1,2 km)
FLOOD = []
for rr in range(0, 1201, 40):
    g = BED.buffer(rr, join_style=1, resolution=6).simplify(5 + rr / 100)
    FLOOD.append([[R1(list(p.exterior.coords)[:-1]), [R1(list(h.coords)[:-1]) for h in p.interiors]] for p in getattr(g, 'geoms', [g])])
# ---- árboles del jardín: rejilla con jitter dentro de los tramos, lejos de edificios, láminas de agua y puentes
random.seed(31)
OBST = [Polygon(b['r']).buffer(7) for b in out_b if b['c']]
for e in BASE['elements']:
    t = e.get('tags', {})
    if t.get('natural') == 'water' and t.get('water') != 'river':
        for r in rings_of(e):
            g = poly(r)
            if g and BED.intersects(g): OBST.append(g.buffer(5))
OBST += [p.buffer(6) for p in BRI]
OB = unary_union(OBST) if OBST else Polygon()
J = JARDIN.buffer(-6)
TR = []
x0, y0, x1, y1 = J.bounds; S = 21.0
y = y0
while y < y1:
    x = x0 + (random.random() * S)
    while x < x1:
        px, py = x + (random.random() - 0.5) * S * 0.7, y + (random.random() - 0.5) * S * 0.7
        q = Point(px, py)
        if J.contains(q) and not OB.contains(q) and random.random() < 0.82:
            d = L.project(q) / L.length
            TR.append([round(px, 1), round(py, 1), round(3.2 + random.random() * 2.6, 1), round(6 + random.random() * 5, 1), round(d, 4)])
        x += S
    y += S
out = {'BED': R1(list(BED.exterior.coords)[:-1]), 'JARDIN': [R1(list(p.exterior.coords)[:-1]) for p in getattr(JARDIN, 'geoms', [JARDIN])],
       'CL': R1(CL), 'LEN': round(L.length), 'BR': PUENTES, 'B': out_b, 'R': ROADS, 'NEWP': NEWP, 'NEWL': NEWLINE, 'COAST': COAST, 'PORT': PORT,
       'FLOOD': FLOOD, 'TR': TR}
json.dump(out, open(os.path.join(ROOT, 'motor', 'web', 'v031.json'), 'w'), separators=(',', ':'))
print('v031.json:', len(TRAMS), 'tramos', len(CAP), 'cabecera ·', 'jardín', round(JARDIN.area / 1e4, 1), 'ha · cauce', round(BED.area / 1e4, 1), 'ha · eje', round(L.length), 'm ·',
      len(PUENTES), 'puentes ·', len(out_b), 'edificios (', sum(b['c'] for b in out_b), 'en el cauce) ·', len(ROADS), 'calles ·', len(NEWP), 'láminas del cauce nuevo · línea',
      round(NL.length) if NL is not None else 0, 'm ·', len(COAST), 'costa ·', len(PORT), 'puerto ·', len(TR), 'árboles')
