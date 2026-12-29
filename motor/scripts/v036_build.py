# 036 · Parc de la Villette: del plano de OpenStreetMap (datos/villette/osm.json) a motor/web/v036.json. uso: v036_build.py RAIZ
# Ejes: los de la trama de Tschumi, ajustada por mínimos cuadrados a las 26 folies que OSM trae con su código (columnas J L N P R, filas 1 a 9). Sale un paso de 119,8 m (120 en el proyecto).
#   x = hacia la columna R, z = hacia la fila 9; origen en la intersección J0. Metros.
import json, math, re, sys, heapq
import numpy as np
from shapely.geometry import Polygon, LineString, Point, box
from shapely.ops import unary_union, polygonize
R = sys.argv[1]; E = json.load(open(f'{R}/datos/villette/osm.json'))['elements']
LA0, LO0 = 48.8937, 2.3895; KX = 111320 * math.cos(math.radians(LA0)); KY = 111182
xy = lambda p: ((p['lon'] - LO0) * KX, (p['lat'] - LA0) * KY)
F = {}
for e in E:
    n = e.get('tags', {}).get('name', ''); m = re.search(r'\b([JLNPR]\d)$', n) if 'olie' in n else None; k = 'R7' if n == 'Trabendo' else m and m.group(1)
    if k: F[k] = np.array([xy(p) for p in (e.get('geometry') or [p for q in e['members'] if q['role'] in ('outer', '') for p in q.get('geometry', [])])])
A, b = [], []
for k, P in F.items():
    c = (P.min(0) + P.max(0)) / 2; i, j = 'JLNPR'.index(k[0]), int(k[1]); A += [[1, 0, i, j], [0, 1, -j, i]]; b += [c[0], c[1]]
A, b, w = np.array(A, float), np.array(b), np.ones(len(A))
for _ in range(25):
    s = np.linalg.lstsq(A * w[:, None], b * w, rcond=None)[0]; r = A @ s - b; w = np.repeat(1 / np.maximum(np.hypot(r[::2], r[1::2]), 2), 2)
paso = float(np.hypot(*s[2:])); o, u = s[:2], s[2:] / paso; v = np.array([u[1], -u[0]]); print('folies', len(F), 'paso', round(paso, 2))
def G(g): P = np.array([xy(p) for p in g if p]) - o; return np.c_[P @ u, P @ v]
def polys(e):
    if e['type'] == 'way': g = G(e['geometry']); return Polygon(g).buffer(0) if len(g) > 3 else Polygon()
    q = [unary_union(list(polygonize(unary_union([LineString(G(m['geometry'])) for m in e['members'] if m['role'] in ro and m.get('geometry') and len(m['geometry']) > 1])))) for ro in (('outer', ''), ('inner',))]
    return q[0].difference(q[1])
cerr = lambda e: e['type'] == 'relation' or (e['type'] == 'way' and e['geometry'][0] == e['geometry'][-1] and len(e['geometry']) > 3)
VENT = box(-420, -330, 980, 1420); lista = lambda g: [q for q in getattr(g, 'geoms', [g]) if q.geom_type == 'Polygon' and q.area > 6]
rd = lambda c: [[round(float(x), 2), round(float(y), 2)] for x, y in list(c)[:-1]]
def saca(g, tol=0.25, extra=()): return [[rd(q.exterior.coords), [rd(h.coords) for h in q.interiors if Polygon(h).area > 6], *extra] for q in lista(g.simplify(tol).buffer(0))]
T = lambda e: e.get('tags', {})
parque = polys(next(e for e in E if e['type'] == 'relation' and e['id'] == 7574623))
agua = unary_union([polys(e) for e in E if cerr(e) and (T(e).get('natural') == 'water' or 'water' in T(e))]).intersection(VENT)
nom = lambda s: unary_union([polys(e) for e in E if cerr(e) and T(e).get('name') == s])
circ, tri = nom('Prairie du Cercle'), nom('Prairie du Triangle')
marco = parque.buffer(4)
cesped = unary_union([polys(e) for e in E if cerr(e) and T(e).get('landuse') == 'grass']).intersection(marco).difference(unary_union([circ, tri]).buffer(0.5))
jard = unary_union([polys(e) for e in E if cerr(e) and T(e).get('leisure') in ('garden', 'playground', 'fitness_station')]).intersection(marco).difference(unary_union([circ, tri, cesped, agua]).buffer(0.3))
fol = unary_union([Polygon(np.c_[(P - o) @ u, (P - o) @ v]).buffer(1) for P in F.values()])
HUECO = unary_union([box(c[0] - 7.5, c[1] - 7.5, c[0] + 7.5, c[1] + 7.5) for c in ((lambda Q: (Q.min(0) + Q.max(0)) / 2)(np.c_[(P - o) @ u, (P - o) @ v]) for P in F.values())])
ALT = {'Grande Halle de la Villette': 19, 'Le Zénith': 20, "Cité des Sciences et de l'Industrie": 34, 'Philharmonie de Paris': 37, 'Cité de la Musique - Philharmonie de Paris': 20}
edif, cont = [], []
for e in E:
    t = T(e)
    if 'building' not in t or not cerr(e) or t.get('name') == 'La Géode' or t['building'] in ('roof', 'bridge', 'hut', 'shed') or t.get('building:part'): continue
    g = polys(e).intersection(VENT)
    if g.is_empty or g.area < 30 or g.intersection(fol).area > 0.35 * g.area: continue
    def nu(x):
        try: return float(str(x).split()[0].replace(',', '.'))
        except Exception: return None
    g = g.difference(HUECO)                                          # sitio para las folies que tocan otros edificios
    h = ALT.get(t.get('name')) or nu(t.get('height')) or (nu(t.get('building:levels')) or 4) * 3.1 + 1.5; dentro = t.get('name') in ALT or parque.buffer(8).contains(g.representative_point())
    (edif if dentro else cont).extend(saca(g, 0.4, (round(h, 1),)))
geode = polys(next(e for e in E if T(e).get('name') == 'La Géode')); gc = geode.centroid
W = {e['id']: G(e['geometry']) for e in E if e['type'] == 'way' and 'highway' in T(e) and len(e['geometry']) > 1}
# paseo de los jardines: camino más corto por los senderos reales entre puntos de paso (trazado aproximado de la «promenade cinématique»)
adj = {}
for e in E:
    if e['type'] != 'way' or T(e).get('highway') not in ('footway', 'path', 'pedestrian', 'steps', 'cycleway'): continue
    g = G(e['geometry'])
    for a, c in zip(g[:-1], g[1:]):
        i, j = (round(a[0], 1), round(a[1], 1)), (round(c[0], 1), round(c[1], 1)); l = float(np.hypot(*(c - a))); adj.setdefault(i, []).append((j, l)); adj.setdefault(j, []).append((i, l))
K = np.array(list(adj)); near = lambda p: tuple(K[np.argmin(np.hypot(*(K - np.array(p)).T))])
def ruta(a, c):
    D, pr, h = {a: 0}, {}, [(0, a)]
    while h:
        d, x = heapq.heappop(h)
        if x == c: break
        if d > D[x]: continue
        for y, l in adj[x]:
            if d + l < D.get(y, 1e18): D[y] = d + l; pr[y] = x; heapq.heappush(h, (d + l, y))
    r = [c]
    while r[-1] != a: r.append(pr[r[-1]])
    return r[::-1]
PASO = [(68, 740), (75, 722), (45, 685), (42, 655), (60, 628), (95, 650), (128, 662), (150, 670), (184, 677), (178, 630), (222, 652), (250, 662), (293, 647), (342, 680), (331, 694), (311, 745), (340, 775), (393, 776), (405, 800), (412, 840), (440, 846), (478, 838), (502, 818), (478, 797), (495, 762), (430, 748), (452, 690), (470, 672), (455, 650), (475, 632), (479, 606), (475, 570), (480, 522), (443, 513), (400, 480), (384, 488), (392, 508), (357, 508), (330, 497), (310, 490), (281, 499), (213, 534)]
pase = []
for a, c in zip(PASO[:-1], PASO[1:]): q = ruta(near(a), near(c)); pase += q[1:] if pase else q
def suave(P, n=2):
    P = [np.array(p) for p in P]
    for _ in range(n): P = [P[0]] + [q for a, c in zip(P[:-1], P[1:]) for q in (a * .75 + c * .25, a * .25 + c * .75)] + [P[-1]]
    return [[round(float(p[0]), 2), round(float(p[1]), 2)] for p in P]
def limpia(P):                                                      # quita idas y vueltas sobre el mismo tramo
    q = []
    for p in P:
        if len(q) > 1 and q[-2] == p: q.pop()
        elif not q or q[-1] != p: q.append(p)
    return q
pase = suave(limpia(pase)); L_ = LineString(pase).length; print('paseo', round(L_), 'm')
ln = lambda *ids: [[round(float(x), 2), round(float(y), 2)] for i in ids for x, y in W[i]]
galN = [[144.6, 100], [143.6, 137], [136, 364], [132.5, 540], [131.4, 602], [126, 751], [121, 882], [117.4, 1046], [116.5, 1068]]; galE = [[-8, 598], [25, 588.5], [134, 589.5], [620, 593.5]]
alle = {'circ': [ln(22690171), ln(22690170), ln(22690172)], 'diag': [ln(i) for i in W if False]}
for e in E:                                                          # las dos alamedas rectas que hacen los lados del triángulo
    if e['type'] == 'way' and T(e).get('highway') in ('footway', 'path', 'pedestrian'):
        g = W[e['id']]; l = LineString(g)
        if l.length > 170 and np.hypot(*(g[-1] - g[0])) / l.length > 0.995 and parque.buffer(5).contains(l.centroid) and abs(g[-1][0] - g[0][0]) > 60 and abs(g[-1][1] - g[0][1]) > 60: alle['diag'].append([[round(float(x), 2), round(float(y), 2)] for x, y in g]); print('alameda', e['id'], T(e).get('name'), np.round(g[0]), np.round(g[-1]), round(l.length))
arb = []
for e in E:
    if T(e).get('natural') == 'tree_row' and e['type'] == 'way':
        l = LineString(G(e['geometry']))
        if parque.buffer(5).intersects(l): arb += [[round(q.x, 1), round(q.y, 1)] for q in (l.interpolate(d) for d in np.arange(2, l.length, 8.5))]
# recorte cuadrado de 560 m para el arranque (las tres láminas separadas)
C = box(0, 420, 560, 980); rec = lambda g, tol=0.25: saca(g.intersection(C), tol)
def corta(P): q = LineString(P).intersection(C); return [[[round(x, 2), round(y, 2)] for x, y in l.coords] for l in getattr(q, 'geoms', [q]) if l.length > 5]
out = {'paso': round(paso, 2), 'folies': sorted([k, round(float(c[0]), 1), round(float(c[1]), 1)] for k, c in ((k, (lambda Q: (Q.min(0) + Q.max(0)) / 2)(np.c_[(P - o) @ u, (P - o) @ v])) for k, P in F.items())),
       'parque': saca(parque, 0.5), 'agua': saca(agua, 0.4), 'circulo': saca(circ), 'triangulo': saca(tri), 'cesped': saca(cesped, 0.4), 'jardin': saca(jard, 0.4), 'edif': edif, 'cont': cont, 'geode': [round(gc.x, 1), round(gc.y, 1)],
       'lam': {'agua': rec(agua, 0.4), 'circulo': rec(circ), 'triangulo': rec(tri), 'cesped': rec(cesped, 0.4), 'jardin': rec(jard, 0.4), 'gal': corta(galN) + corta(galE), 'circ': [q for l in alle['circ'] for q in corta(l)], 'diag': [q for l in alle['diag'] for q in corta(l)], 'paseo': corta(pase), 'arb': [q for q in arb if C.contains(Point(q))]},
       'galN': galN, 'galE': galE, 'circ': alle['circ'], 'diag': alle['diag'], 'paseo': pase, 'arb': arb}
json.dump(out, open(f'{R}/motor/web/v036.json', 'w'), separators=(',', ':')); print({k: len(q) for k, q in out.items() if isinstance(q, list)})
