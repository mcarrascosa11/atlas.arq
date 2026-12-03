# 027 · Seseña (El Quiñón) · prepara motor/web/v027.json desde OpenStreetMap (datos/sesena/osm.json).
# Coordenadas locales en metros: x este, z sur, origen en El Quiñón (40.1284, -3.6695). Sin dependencias externas.
import json, math, sys
ROOT = sys.argv[1] if len(sys.argv) > 1 else '.'
E = json.load(open(f'{ROOT}/datos/sesena/osm.json'))['elements']
LAT0, LON0 = 40.1284, -3.6695; K = math.cos(math.radians(LAT0))
loc = lambda p: [round((p['lon'] - LON0) * 111320 * K, 1), round(-(p['lat'] - LAT0) * 110574, 1)]
def ring(g):
    r = [loc(p) for p in g]
    if len(r) > 1 and r[0] == r[-1]: r = r[:-1]
    return r
def area(r): return abs(sum(r[i][0] * r[i - 1][1] - r[i - 1][0] * r[i][1] for i in range(len(r)))) / 2
cen = lambda r: (sum(p[0] for p in r) / len(r), sum(p[1] for p in r) / len(r))
def dentro(p, rr):
    c = False
    for i in range(len(rr)):
        a, b = rr[i], rr[i - 1]
        if (a[1] > p[1]) != (b[1] > p[1]) and p[0] < a[0] + (p[1] - a[1]) * (b[0] - a[0]) / (b[1] - a[1]): c = not c
    return c
X0, X1, Z0, Z1 = -1500, 1700, -1500, 1600
caja = lambda p: X0 < p[0] < X1 and Z0 < p[1] < Z1
ways = [e for e in E if e['type'] == 'way' and e.get('geometry')]
# límite del residencial: el polígono residential más grande que contiene el origen
lim = None
for e in ways:
    if e.get('tags', {}).get('landuse') == 'residential':
        r = ring(e['geometry'])
        if len(r) > 3 and dentro((0, 0), r) and (lim is None or area(r) > area(lim)): lim = r
out = {'lim': lim, 'B': [], 'R': [], 'M': [], 'P': [], 'V': None, 'C': [], 'O': [], 'vacias': []}
for e in ways:
    t = e.get('tags', {}); r = ring(e['geometry'])
    if len(r) < 2 or not any(caja(p) for p in r): continue
    if 'building' in t and len(r) > 2:
        c = cen(r); dentro_res = lim and dentro(c, lim)
        try: lv = float(t.get('building:levels'))
        except Exception: lv = None
        a = area(r)
        if t.get('building') == 'roof' or a < 150: continue
        if dentro_res and (t.get('building') in ('residential', 'apartments') or (t.get('building') == 'yes' and a > 3000)): h, k = (lv * 3.0 + 1.5 if lv else 30.0), 'res'
        elif dentro_res: h, k = 10.0, 'eq'            # polideportivo, colegio...
        else: h, k = (lv * 3.5 if lv else 10.0), 'ind'
        out['B'].append({'r': r, 'h': h, 'k': k})
    elif t.get('highway') in ('motorway', 'trunk'):
        out['M'].append({'p': r, 'ref': t.get('ref', '')})
    elif t.get('highway') in ('track', 'path'):
        out['R'].append({'p': r, 'w': -1, 'n': ''})
    elif t.get('highway') in ('primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street', 'service', 'motorway_link', 'trunk_link'):
        if t.get('junction') == 'roundabout' and len(r) > 4:
            c = cen(r); rad = sum(math.hypot(p[0] - c[0], p[1] - c[1]) for p in r) / len(r)
            if lim and dentro(c, lim) or math.hypot(*c) < 1200: out['O'].append([round(c[0], 1), round(c[1], 1), round(rad, 1)])
            continue
        w = 2 if t['highway'] in ('primary', 'secondary', 'tertiary') else (1 if t['highway'] in ('residential', 'unclassified', 'living_street') else 0)
        out['R'].append({'p': r, 'w': w, 'n': t.get('name', '')})
    elif (t.get('leisure') in ('park', 'garden') or t.get('landuse') == 'grass') and len(r) > 2:
        out['P'].append(r)
    elif t.get('landuse') == 'landfill' and len(r) > 2:
        out['V'] = r
    elif t.get('landuse') == 'construction' and len(r) > 2:
        out['C'].append(r)
# calles trazadas sin casas: tramos de calle dentro del residencial a más de 45 m de cualquier vivienda o equipamiento (y fuera de los parques)
res_r = [b['r'] for b in out['B'] if b['k'] in ('res', 'eq')]
def dseg(p, a, b):
    vx, vz = b[0] - a[0], b[1] - a[1]; L = vx * vx + vz * vz or 1e-9
    u = max(0, min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vz) / L)); return math.hypot(p[0] - a[0] - u * vx, p[1] - a[1] - u * vz)
def dpoly(p, r): return 0 if dentro(p, r) else min(dseg(p, r[i - 1], r[i]) for i in range(len(r)))
def lejos(p, d=45): return all(dpoly(p, r) > d for r in res_r)
for rd in out['R']:
    if rd['w'] < 1: continue
    p = rd['p']
    for a, b in zip(p, p[1:]):
        m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        if lim and dentro(m, lim) and lejos(m) and not any(dentro(m, q) for q in out['P']): out['vacias'].append([a, b])
# nombres de calle (pintores): un punto por tramo con nombre, para rotular
out['N'] = []
for rd in out['R']:
    if rd['n'].startswith('Calle'):
        p = rd['p']; i = len(p) // 2; a, b = p[max(0, i - 1)], p[min(len(p) - 1, i)]
        out['N'].append({'n': rd['n'].replace('Calle de ', '').replace('Calle del ', '').replace('Calle ', '').upper(), 'x': round((a[0] + b[0]) / 2, 1), 'z': round((a[1] + b[1]) / 2, 1)})
print('edificios', len(out['B']), 'viviendas (bloques)', sum(1 for b in out['B'] if b['k'] == 'res'), 'calles', len(out['R']), 'autovías', len(out['M']), 'parques', len(out['P']),
      'obras', len(out['C']), 'rotondas', len(out['O']), 'tramos vacíos', len(out['vacias']), 'nombres', len(out['N']), 'vertedero', out['V'] is not None)
json.dump(out, open(f'{ROOT}/motor/web/v027.json', 'w'), separators=(',', ':'))
