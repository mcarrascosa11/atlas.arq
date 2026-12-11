# 029 · Torre Cápsula Nakagin (Ginza 8-chome, Tokio) · entorno de OpenStreetMap -> motor/web/v029.json
# Coordenadas locales en metros: x hacia el este, z hacia el sur, origen en el punto de Nominatim de la torre (ya derribada; en OSM queda solo un punto).
# Edificios del entorno con su altura de OSM (height o building:levels × 3,5 m); sin dato, altura de relleno de 15 a 33 m solo para dar masa al fondo.
# La torre no está en OSM: se modela en la escena (vnakagin.js) con volumetría aproximada; aquí solo se calcula su orientación (paralela a 木挽町通り).
import json, math, os, sys
ROOT = sys.argv[1] if len(sys.argv) > 1 else '.'
DD = os.path.join(ROOT, 'datos', 'nakagin')
def carga():
    for k in range(3):
        p = os.path.join(DD, f'osm_{k}.json')
        try:
            d = json.load(open(p))
            if len(d.get('elements', [])) > 100: return d
        except Exception: pass
    raise SystemExit('sin datos de OSM en ' + DD)
D = carga()
nom = json.load(open(os.path.join(DD, 'nominatim.json')))[0]
LAT0, LON0 = float(nom['lat']), float(nom['lon'])
KX = 111320 * math.cos(math.radians(LAT0)); KZ = 110574
P = lambda p: [round((p['lon'] - LON0) * KX, 2), round(-(p['lat'] - LAT0) * KZ, 2)]
R = 420
def area(r): return 0.5 * sum(r[i][0] * r[i - 1][1] - r[i - 1][0] * r[i][1] for i in range(len(r)))
# orientación: el tramo de 木挽町通り más cercano al origen
best = None
for e in D['elements']:
    t = e.get('tags', {})
    if e['type'] == 'way' and t.get('name') == '木挽町通り':
        g = [P(p) for p in e['geometry']]
        for a, b in zip(g, g[1:]):
            dx, dz = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dz)
            if L < 1: continue
            u = max(0, min(1, (-a[0] * dx - a[1] * dz) / L / L)); cx, cz = a[0] + u * dx, a[1] + u * dz; d = math.hypot(cx, cz)
            if best is None or d < best[0]: best = (d, dx / L, dz / L, cx, cz)
d0, sx, sz, cx, cz = best
nx, nz = cx / d0, cz / d0                    # normal hacia la calle (la fachada de 3 columnas mira a la calle)
print('calle a', round(d0, 1), 'm; normal', round(nx, 3), round(nz, 3))
# la torre: centro a 10 m de la calle (sobre el punto de Nominatim), ejes locales u (a lo largo de la calle) y n (hacia la calle)
TW = {'o': [round(cx - nx * 10.0, 2), round(cz - nz * 10.0, 2)], 'n': [round(nx, 4), round(nz, 4)]}
# huella aproximada de la torre (para quitar edificios de OSM que la pisen): 28 × 16 m
ux, uz = -nz, nx
foot = [[TW['o'][0] + ux * a + nx * b, TW['o'][1] + uz * a + nz * b] for a, b in ((-14.5, -8), (14.5, -8), (14.5, 8), (-14.5, 8))]
def inside(p, r):
    c = False
    for i in range(len(r)):
        a, b = r[i], r[i - 1]
        if (a[1] > p[1]) != (b[1] > p[1]) and p[0] < a[0] + (p[1] - a[1]) * (b[0] - a[0]) / (b[1] - a[1]): c = not c
    return c
B, Rd, RW, N = [], [], [], []
for e in D['elements']:
    t = e.get('tags', {})
    if e['type'] == 'node' and t.get('name'):
        N.append({'n': t.get('name:en') or t['name'], 'p': P(e)}); continue
    if e['type'] != 'way': continue
    g = [P(p) for p in e['geometry']]
    if min(math.hypot(*q) for q in g) > R: continue
    if 'building' in t:
        if g[0] == g[-1]: g = g[:-1]
        if len(g) < 3 or abs(area(g)) < 12: continue
        if any(inside(q, foot) for q in g) or any(inside(q, g) for q in foot): continue
        h = None
        try: h = float(str(t.get('height', '')).replace('m', '').strip())
        except ValueError: pass
        if h is None:
            try: h = float(t.get('building:levels')) * 3.5
            except (TypeError, ValueError): h = None
        dato = h is not None
        if h is None: h = 15 + (e['id'] % 7) * 3
        B.append({'r': g, 'h': round(max(4.0, h), 1), 'd': 1 if dato else 0, 'n': t.get('name:en') or t.get('name') or ''})
    elif 'highway' in t:
        if t.get('tunnel') == 'yes' or t.get('layer', '0').startswith('-'): continue
        k = t['highway']
        if k in ('footway', 'steps', 'path', 'corridor', 'elevator', 'platform', 'construction', 'proposed'): continue
        Rd.append({'k': k, 'p': g, 'b': 1 if t.get('bridge') == 'yes' else 0})
    elif 'railway' in t:
        if t.get('tunnel') == 'yes' or t.get('layer', '0').startswith('-') or t['railway'] not in ('rail', 'light_rail', 'monorail'): continue
        RW.append({'p': g, 'b': 1 if t.get('bridge') == 'yes' or t.get('layer', '0') not in ('0',) else 0})
out = {'tower': TW, 'B': B, 'R': Rd, 'RW': RW, 'N': N, 'origen': [LAT0, LON0]}
json.dump(out, open(os.path.join(ROOT, 'motor', 'web', 'v029.json'), 'w'), separators=(',', ':'))
print('v029.json', len(B), 'edificios', sum(b['d'] for b in B), 'con altura de OSM;', len(Rd), 'calles;', len(RW), 'vías;', len(N), 'nombres')
