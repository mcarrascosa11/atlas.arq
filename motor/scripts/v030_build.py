# 030 · Pruitt-Igoe (San Luis, EE. UU.) · planta de los 33 bloques y entorno -> motor/web/v030.json
# Planta: calcada a mano de la foto aérea vertical del USGS del 3 de marzo de 1968 (Wikimedia Commons, «Pruitt-Igoe_1968March03.jpg», dominio público).
#   La foto no tiene el norte arriba: el oeste (N. Jefferson Avenue) queda arriba y el norte (Cass Avenue) a la derecha. Para calcar, se volteó en
#   horizontal y se giró 14,3° para poner los bloques en vertical; en ese marco se midió cada bloque: eje (x), principio y final (y), en «unidades»
#   = píxeles de la foto reducida a 1.400 px. Cuenta: 33 bloques de 11 plantas (cada tramo de cubierta continuo es un bloque; cada quiebro, otro).
# Georreferencia: foto sin voltear ajustada a OpenStreetMap con el cruce Cass/Jefferson, la curva de N. 20th Street y la iglesia de San Estanislao
#   (Wikipedia: 38,64228 N, 90,20575 O, en el borde del antiguo conjunto): escala 0,90 m/px y giro de -96°.
# Torres Gemelas: posición y giro de los estanques del 9/11 Memorial en OpenStreetMap (están dentro de la huella de cada torre), con 63,4 m de lado;
#   alturas 417 y 415 m (skyscraper.org, 9/11 Memorial).
import json, math, os, sys
ROOT = sys.argv[1] if len(sys.argv) > 1 else '.'
DD = os.path.join(ROOT, 'datos', 'pruitt')
def carga(pref):
    for k in range(3):
        try:
            d = json.load(open(os.path.join(DD, f'{pref}_{k}.json')))
            if d.get('elements'): return d
        except Exception: pass
    return None
LAT0, LON0 = 38.6430, -90.2095
KX = 111320 * math.cos(math.radians(LAT0)); KZ = 110574
P = lambda p: ((p['lon'] - LON0) * KX, (p['lat'] - LAT0) * KZ)          # x este, y norte (m)
# --- foto: unidades giradas -> foto volteada (1.400 px) -> metros
ANG, C2 = math.radians(-14.3), 1400
def girada_a_foto(ur, vr):
    dx, dy = 2 * ur - C2, 2 * vr - C2
    return ((C2 + math.cos(ANG) * dx - math.sin(ANG) * dy) / 2, (C2 + math.sin(ANG) * dx + math.cos(ANG) * dy) / 2)
U0, V0, X0, Y0, S, TH = 1225, 232, -292.1, 230.2, 0.90, math.radians(-96.0)
def foto_a_m(u, v):                 # u, v: foto original (sin voltear) a 1.400 px
    rx, ry = (u - U0) * S, -(v - V0) * S
    return (X0 + math.cos(TH) * rx + math.sin(TH) * ry, Y0 - math.sin(TH) * rx + math.cos(TH) * ry)
def M(ur, vr):
    uf, vf = girada_a_foto(ur, vr)  # foto volteada
    return foto_a_m(1400 - uf, vf)
# --- los 33 bloques: (eje x, y inicial, y final) en unidades giradas; los bloques van de oeste a este; fila 1, la más al oeste (Jefferson)
BLOQ = [
    # fila 1
    (398.5, 164, 219), (389.5, 219, 278),
    (480, 181, 298),
    (579, 205, 260), (572.5, 261, 372),
    (646, 216, 328), (667, 326, 381),
    (727, 233, 351),
    (804, 243.5, 298), (818.5, 298, 351), (811.5, 352, 406),
    # fila 2
    (410, 313, 428),
    (492.5, 368, 428), (485, 428, 536), (504, 536, 592),
    (392, 443, 497), (410, 497, 551), (400, 551, 605),
    (582, 407, 520), (600, 520, 575.5),
    (656, 409, 464.5), (673, 464.5, 580),
    (737, 405, 515.5), (756.5, 515.5, 570),
    (831, 455, 511), (822.5, 511, 567.5),
    # fila 3
    (430, 621, 731),
    (496, 620, 672.6), (513, 672.6, 727),
    (594, 613, 665.5), (611, 665.5, 720),
    (667, 616, 670), (685, 670, 722.5),
]
assert len(BLOQ) == 33, len(BLOQ)
FONDO = 14.6           # unidades (~12 m de crujía)
BAJOS = [(481.3, 527.4, 319.6, 348.5), (828, 888, 243.5, 318.5), (721, 791.5, 601, 700), (595, 652, 757, 794), (603, 643, 732, 757)]  # edificios bajos (x0, x1, y0, y1)
def rect(x0, x1, y0, y1): return [M(x0, y0), M(x1, y0), M(x1, y1), M(x0, y1)]
B = []
for i, (cx, a, b) in enumerate(BLOQ):
    r = rect(cx - FONDO / 2, cx + FONDO / 2, a, b)
    B.append({'r': [[round(x, 2), round(y, 2)] for x, y in r], 'fila': 1 if i < 11 else (2 if i < 26 else 3)})
LOW = [{'r': [[round(x, 2), round(y, 2)] for x, y in rect(*q)]} for q in BAJOS]
# eje de los bloques (dirección de la «y» girada) en metros
e0, e1 = M(500, 300), M(500, 400); L = math.hypot(e1[0] - e0[0], e1[1] - e0[1]); EJE = [(e1[0] - e0[0]) / L, (e1[1] - e0[1]) / L]
ESC = L / 100                      # metros por unidad
# --- calles de OSM
D = carga('osm')
R = []
for e in D['elements']:
    t = e.get('tags', {})
    if e['type'] != 'way' or 'highway' not in t: continue
    k = t['highway']
    if k in ('footway', 'path', 'steps', 'cycleway', 'service', 'proposed', 'construction', 'track', 'corridor', 'pedestrian'): continue
    g = [P(p) for p in e['geometry']]
    if min(math.hypot(x, y) for x, y in g) > 1100: continue
    R.append({'k': 1 if k in ('primary', 'secondary', 'trunk', 'tertiary', 'motorway', 'primary_link', 'secondary_link') else 0,
              'n': t.get('name', ''), 'p': [[round(x, 1), round(y, 1)] for x, y in g]})
# --- Torres Gemelas: estanques del memorial
W = carga('wtc'); TOR = []
if W:
    la0 = lo0 = None
    pools = []
    for e in W['elements']:
        t = e.get('tags', {})
        if e['type'] == 'way' and (t.get('natural') == 'water' or 'water' in t) and len(e.get('geometry', [])) >= 4:
            g = e['geometry']; pools.append(g)
    if pools:
        la0 = sum(p['lat'] for g in pools for p in g) / sum(len(g) for g in pools); lo0 = sum(p['lon'] for g in pools for p in g) / sum(len(g) for g in pools)
        kx = 111320 * math.cos(math.radians(la0))
        for g in pools:
            xy = [((p['lon'] - lo0) * kx, (p['lat'] - la0) * KZ) for p in g]
            A = abs(0.5 * sum(xy[i][0] * xy[i - 1][1] - xy[i - 1][0] * xy[i][1] for i in range(len(xy))))
            if 2500 < A < 6000:            # el estanque queda dentro de la huella: se escala a 63,4 m de lado (208 pies, «casi un acre»)
                if xy[0] == xy[-1]: xy = xy[:-1]
                cx0, cy0 = sum(x for x, _ in xy) / len(xy), sum(y for _, y in xy) / len(xy); f = 63.4 / math.sqrt(A)
                xy = [(cx0 + (x - cx0) * f, cy0 + (y - cy0) * f) for x, y in xy]
                TOR.append({'r': [[round(x, 2), round(y, 2)] for x, y in xy], 'A': round(A), 'c': [round(cx0, 1), round(cy0, 1)]})
    TOR.sort(key=lambda t: -t['c'][1])           # primero la torre norte (417 m), luego la sur (415 m)
    for t, h in zip(TOR, (417, 415)): t['h'] = h
cx = sum(p[0] for b in B for p in b['r']) / (4 * len(B)); cy = sum(p[1] for b in B for p in b['r']) / (4 * len(B))
out = {'B': B, 'LOW': LOW, 'R': R, 'TOR': TOR, 'eje': EJE, 'esc': ESC, 'centro': [round(cx, 1), round(cy, 1)]}
json.dump(out, open(os.path.join(ROOT, 'motor', 'web', 'v030.json'), 'w'), separators=(',', ':'))
lon = [round(math.hypot(b['r'][1][0] - b['r'][2][0], b['r'][1][1] - b['r'][2][1])) for b in B]
print('v030.json:', len(B), 'bloques (largos', sorted(lon), 'm),', len(LOW), 'bajos,', len(R), 'calles,', len(TOR), 'torres', [t.get('A') for t in TOR], 'escala', round(ESC, 3), 'm/u')
