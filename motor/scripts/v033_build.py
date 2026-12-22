# 033 · Sun Rock (MVRDV para Taipower, Changhua, Taiwán) -> motor/web/v033.json
# No hay planos ni alturas publicados en abierto y el edificio aún no está en OpenStreetMap: el volumen es ESQUEMÁTICO, sacado de las
# proporciones de las fotografías publicadas (rampa al sur, cúpula al norte, unas 14 filas de placas) y de lo que sí se sabe: 8 plantas,
# 12.900 m² construidos y 2.270 placas. Por eso en el vídeo no se acota ninguna medida del edificio.
# El número de placas dibujadas sí es exacto: 2.270, repartidas por filas en parejas al tresbolillo.
# Costa, espigones, calles y aerogeneradores: OpenStreetMap (datos/sunrock/ctx_0.json y ref_0.json). uso: v033_build.py RAIZ
import json, math, sys, os
import numpy as np
from shapely.geometry import Polygon, box, LineString, Point
from shapely.geometry.polygon import orient
R = sys.argv[1]; NPL = 2270
# ---- volumen (x este, y norte, metros; centro del edificio en 0,0)
L, HW, HT, N = 35.5, 21.0, 33.0, 14                      # semilargo, semiancho, altura y filas
FIL = HT / N
norte = Point(0, L - 24).buffer(24, 64).intersection(box(-HW - 1, -L, HW + 1, L))
planta = box(-HW, -L, HW, L - 22).buffer(-9).buffer(9, 24).union(box(-HW, -L + 12, HW, L - 22)).union(norte).buffer(-6).buffer(6, 24).buffer(6, 24).buffer(-6, 24)
def d(y):                                                 # cuánto se mete la fachada respecto a la planta más ancha
    if y < 9: return 1.7 * ((9 - y) / 9) ** 2
    if y < 15: return 0
    return 11.5 * ((y - 15) / (HT - 15)) ** 2.3
RY0, RY1, RU = 14.0, 20.5, -1.0                           # rampa: de 14 m en el extremo sur a 20,5 m donde arranca la cúpula
def sur(y):                                               # por encima de la rampa, la cúpula retrocede hacia el norte
    return RU + 11.0 * ((max(0, y - RY1)) / (HT - RY1)) ** 1.25
def hr(yn): return RY0 + (RY1 - RY0) * (yn + L) / (RU + L)
def corte(y):                                             # (contorno, borde sur que está sobre la rampa)
    p = planta.buffer(-d(y), 24)
    if y <= RY0: return p, None
    s = -L + (y - RY0) / (RY1 - RY0) * (RU + L) if y < RY1 else sur(y)
    q = p.intersection(box(-60, s, 60, 60)); r = min(17, 3 + (y - RY0) * 1.6)
    b = q.bounds; r = min(r, 0.46 * min(b[2] - b[0], b[3] - b[1])); q = q.buffer(-r, 24).buffer(r, 24)
    return q, (s if y < RY1 else None)
_y = np.linspace(0, HT, 3301); _s = np.concatenate([[0], np.cumsum(np.hypot(np.diff(_y), np.diff([1.25 * d(v) for v in _y])))])
N = round(_s[-1] / FIL); YB = np.interp(np.linspace(0, _s[-1], N + 1), _s, _y); YM = np.interp((np.arange(N) + 0.5) * _s[-1] / N, _s, _y); print('filas', N)
def anillo(p, n=96):
    if p.geom_type != 'Polygon': p = max(p.geoms, key=lambda g: g.area)
    r = LineString(orient(p).exterior.coords); return [r.interpolate(i / n, normalized=True).coords[0] for i in range(n)]
# ---- cuerpo: un anillo por fila (lo que hay detrás de las placas)
CUERPO = []
for k in range(N):
    p, _ = corte(YM[k]); p = p.buffer(-0.9)
    if RY0 < YB[k + 1] < RY1 + 1: p = p.intersection(box(-60, -L + (min(YB[k + 1], RY1) - RY0) / (RY1 - RY0) * (RU + L), 60, 60))   # que el escalón no asome por encima de la rampa
    m = p.intersection(box(-60, -60, 0, 60))
    CUERPO.append({'y0': round(YB[k], 2), 'y1': round(YB[k + 1], 2), 'r': [[round(a, 2), round(b, 2)] for a, b in anillo(p)], 'm': [[round(a, 2), round(b, 2)] for a, b in anillo(m)]})   # m: solo la mitad oeste, para la sección
# ---- placas
def placas(paso):
    out = []
    for k in range(N):
        y = float(YM[k]); p, s = corte(y); g = orient(p).exterior; T = g.length; m = max(6, round(T / paso)); st = T / m
        pend = math.atan2(max(0, d(min(HT, y + 0.8)) - d(max(0, y - 0.8))), 1.6)
        for i in range(m):
            for lado in (-0.54, 0.54):                    # cada escama son dos módulos juntos
                a = (i + (0.5 if k % 2 else 0)) * st + lado; q = g.interpolate(a % T); q0 = g.interpolate((a - 0.4) % T); q1 = g.interpolate((a + 0.4) % T)
                tx, ty = q1.x - q0.x, q1.y - q0.y; l = math.hypot(tx, ty) or 1; tx, ty = tx / l, ty / l; nx, ny = ty, -tx
                if s is not None and ny < -0.6 and q.y < s + 2.2: continue                                   # ese borde es la rampa
                if k < 1 and q.x > 0 and (abs(q.y + 16) < 3.2 or abs(q.y - 14) < 3.2): continue               # entradas (fachada este)
                el = max(0.18, pend + 0.2) if y > 9 else 0.18
                if y > RY1 and ny < -0.3: el = max(el, 0.75 * min(1, (-ny)))                                   # la cúpula se tumba hacia el sur
                out.append([q.x, y, q.y, nx, ny, el, k])
    ang = math.atan2(RY1 - RY0, RU + L); lar = math.hypot(RY1 - RY0, RU + L); nr = int(lar / 2.25)
    for j in range(nr):                                   # rampa: filas de este a oeste, mirando al sur
        yn = -L + 1.3 + (j + 0.5) / nr * (RU + L - 1.6); y = hr(yn) + 0.5; pp, _ = corte(min(RY0, 13.9)); w = pp.buffer(-0.8).intersection(LineString([(-60, yn), (60, yn)])); x0, _, x1, _ = w.bounds
        m = max(4, round((x1 - x0) / paso)); st = (x1 - x0) / m
        for i in range(m):
            for lado in (-0.54, 0.54): out.append([x0 + (i + 0.5) * st + lado, y, yn, 0, -1, math.pi / 2 - ang - 0.10, 100 + j])
    tp, _ = corte(HT - 0.3); tp = tp.buffer(-0.9)            # tapa de la cúpula, casi plana
    xs0, ys0, xs1, ys1 = tp.bounds; ny = int((ys1 - ys0) / 2.25)
    for j in range(ny):
        yn = ys0 + (j + 0.5) * (ys1 - ys0) / ny; w = tp.intersection(LineString([(-60, yn), (60, yn)]))
        if w.is_empty or w.length < 2.5: continue
        x0, _, x1, _ = w.bounds; m = max(1, round((x1 - x0) / paso)); st = (x1 - x0) / m
        for i in range(m):
            for lado in (-0.54, 0.54): out.append([x0 + (i + 0.5) * st + lado, HT + 0.35, yn, 0, -1, math.pi / 2 - 0.12, 200 + j])
    return out
best = None
for p in np.arange(2.0, 3.2, 0.02):                         # la separación entre escamas que da justo 2.270 (o un poco más)
    n = len(placas(p))
    if n >= NPL and (best is None or n <= best[1]): best = (p, n)
paso, n = best; PL = placas(paso)
rng = np.random.default_rng(33); base = [i for i, q in enumerate(PL) if q[6] == 0 and abs(q[2]) > 18]; quita = set(rng.choice(base, n - NPL, replace=False).tolist()) if n > NPL else set()
PL = [q for i, q in enumerate(PL) if i not in quita]; assert len(PL) == NPL
print('paso', round(paso, 3), 'placas', n, '->', len(PL), '· rampa', sum(100 <= q[6] < 200 for q in PL), '· tapa', sum(q[6] >= 200 for q in PL))
sup = sum(Polygon(CUERPO[int(np.searchsorted(YB, (h + 0.5) / 8 * HT)) - 1]['r']).area for h in range(8)); print('superficie de 8 plantas del volumen dibujado', round(sup), 'm² (publicado: 12.900)')
# ---- sección norte-sur (x = 0): perfil por alturas
SEC = []
for y in np.linspace(0, HT, 34):
    y = float(y); p, s = corte(min(y, HT - 0.01)); w = p.buffer(-0.9).intersection(LineString([(0, -60), (0, 60)])); SEC.append([round(y, 2), round(w.bounds[1], 2), round(w.bounds[3], 2)])
PERF = Polygon([(b, y) for y, a, b in SEC] + [(a, y) for y, a, b in reversed(SEC)]).buffer(0); DEN = PERF.buffer(-0.7)
def local(u0, u1, y0, y1): g = DEN.intersection(box(u0, y0, u1, y1)); g = max(g.geoms, key=lambda q: q.area) if g.geom_type != 'Polygon' else g; return [[round(a, 2), round(b, 2)] for a, b in g.simplify(0.05).exterior.coords[:-1]]
e = 0.25; F = HT / 8                                     # ocho plantas; reparto interior esquemático: almacén y taller ocupan casi todo
LOC = [{'t': 'taller', 'r': local(-3 + e, 60, 0.6, 3 * F - e)}]
LOC += [{'t': 'almacen', 'r': local(-60, -3 - e, i * F + (e if i else 0.6), (i + 1) * F - e)} for i in range(3)]
LOC += [{'t': 'almacen', 'r': local(-60, 11 - e, 3 * F + e, 4 * F - e)}, {'t': 'almacen', 'r': local(17 + e, 60, 3 * F + e, 4 * F - e)}]
LOC += [{'t': 'atrio', 'r': local(11 + e, 17 - e, 3 * F + e, 8 * F)}]
for i in range(4, 8): LOC += [{'t': 'almacen' if i == 4 else 'oficina', 'r': local(-60, 11 - e, i * F + e, (i + 1) * F - e)}, {'t': 'almacen' if i == 4 else 'oficina', 'r': local(17 + e, 60, i * F + e, (i + 1) * F - e)}]
# ---- entorno: OpenStreetMap, con el edificio situado frente a la dársena del extremo oeste
LAT, LON = 24.0810 + 120 / 110574, 120.3820 - 60 / (111320 * math.cos(math.radians(24.081)))
fx = 111320 * math.cos(math.radians(LAT)); XY = lambda p: ((p['lon'] - LON) * fx, (p['lat'] - LAT) * 110574)
C = json.load(open(f'{R}/datos/sunrock/ctx_0.json'))['elements']; Q = json.load(open(f'{R}/datos/sunrock/ref_0.json'))['elements']
marco = box(-1500, -900, 900, 1100); CALLE, COSTA, ESP, AERO, NAVES = [], [], [], [], []
def linea(e, dest):
    if len(e.get('geometry') or []) < 2: return
    g = LineString([XY(p) for p in e['geometry']]).intersection(marco)
    for q in getattr(g, 'geoms', [g]):
        if q.length > 1: dest.append([[round(a, 1), round(b, 1)] for a, b in q.simplify(0.5).coords])
for e in C:
    t = e.get('tags', {})
    if 'highway' in t and e['type'] == 'way' and t['highway'] not in ('footway', 'cycleway', 'path', 'steps', 'track'): linea(e, CALLE)
    elif t.get('power') == 'generator' and e['type'] == 'node':
        x, y = XY(e)
        if marco.contains(Point(x, y)): AERO.append([round(x, 1), round(y, 1)])
    elif 'building' in t and e['type'] == 'way':
        g = Polygon([XY(p) for p in e['geometry']])
        if g.is_valid and marco.contains(g.centroid) and g.area > 60: NAVES.append({'r': [[round(a, 1), round(b, 1)] for a, b in g.simplify(0.4).exterior.coords[:-1]], 'h': 9 if g.area > 400 else 5})
for e in Q:
    t = e.get('tags', {})
    if t.get('natural') == 'coastline': linea(e, COSTA)
    elif t.get('man_made') in ('breakwater', 'pier'): linea(e, ESP)
print('calles', len(CALLE), 'costa', len(COSTA), 'espigones', len(ESP), 'aerogeneradores', len(AERO), 'naves', len(NAVES))
json.dump({'H': HT, 'FIL': FIL, 'L': L, 'HW': HW, 'RAMPA': [RY0, RY1, RU], 'CUERPO': CUERPO, 'PL': [[round(v, 3) for v in q] for q in PL], 'SEC': SEC, 'LOC': LOC, 'PERF': [[round(a, 2), round(b, 2)] for a, b in PERF.exterior.coords[:-1]], 'CALLE': CALLE, 'COSTA': COSTA, 'ESP': ESP, 'AERO': AERO, 'NAVES': NAVES},
          open(f'{R}/motor/web/v033.json', 'w'), separators=(',', ':')); print('v033.json', os.path.getsize(f'{R}/motor/web/v033.json'))
