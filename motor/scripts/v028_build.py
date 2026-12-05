# 028 · El Algarrobico (Carboneras) · prepara motor/web/v028.json.
#   · terreno: MDT de 5 m del IGN (datos/algarrobico/mdt05.tif, EPSG:25830)
#   · costa, playa, calles, ramblas y solar del hotel: OpenStreetMap (datos/algarrobico/osm_*.json)
#   · hotel: no está ni en OSM ni en el Catastro (nunca se terminó). Planta calcada a mano de la ortofoto PNOA (datos/algarrobico/orto_hotel.jpg)
#     y volumetría APROXIMADA: cubiertas hacia la cota 75-80, escalonadas hacia el mar. Se rotula como aproximada.
#   · franja de 100 m de la Ley de Costas: aproximada, 100 m tierra adentro desde el borde interior de la playa de OSM.
#   · parque natural y costa de la provincia: OpenStreetMap (datos/algarrobico/region_*.json y parque_*.json), para la vista general.
# Coordenadas locales en metros: x este, z sur, y altura; origen en el solar del hotel (Nominatim: 37.0275312, -1.8801753).
import json, math, sys, glob, os
import numpy as np
from PIL import Image
from pyproj import Transformer
from shapely.geometry import LineString, Polygon, Point, box
from shapely.ops import unary_union, linemerge
ROOT = sys.argv[1] if len(sys.argv) > 1 else '.'
D = f'{ROOT}/datos/algarrobico'
LAT0, LON0 = 37.0275312, -1.8801753; K = math.cos(math.radians(LAT0))
loc = lambda lat, lon: ((lon - LON0) * 111320 * K, -(lat - LAT0) * 110574)
TOU = Transformer.from_crs('EPSG:4326', 'EPSG:25830', always_xy=True); FROMU = Transformer.from_crs('EPSG:25830', 'EPSG:4326', always_xy=True)
def first_json(pat):
    for f in sorted(glob.glob(pat)):
        try:
            E = json.load(open(f))['elements']
            if E: print('osm', f, len(E)); return E
        except Exception: pass
    return []
E = first_json(f'{D}/osm_*.json')
geom = lambda g: [loc(p['lat'], p['lon']) for p in g if p]
out = {'R': [], 'W': [], 'beach': [], 'coast': [], 'solar': None}
coast = []
for e in E:
    if e['type'] != 'way' or not e.get('geometry'): continue
    t = e.get('tags', {}); r = geom(e['geometry'])
    if len(r) < 2: continue
    closed = len(r) > 3 and r[0] == r[-1]
    if t.get('natural') == 'coastline': coast.append(r)
    elif t.get('natural') == 'beach' and closed: out['beach'].append(r[:-1])
    elif t.get('landuse') == 'construction' and 'Azata' in t.get('name', ''): out['solar'] = r[:-1]
    elif 'highway' in t: out['R'].append({'p': r, 'k': t['highway']})
    elif 'waterway' in t: out['W'].append({'p': r})
cl = linemerge([LineString(c) for c in coast]); out['coast'] = [list(g.coords) for g in getattr(cl, 'geoms', [cl])]
# ---- terreno (MDT05)
M5 = np.asarray(Image.open(f'{D}/mdt05.tif')).astype(float)
def h_at(x, z):
    E_, N_ = TOU.transform(x / (111320 * K) + LON0, -z / 110574 + LAT0)
    X = (E_ - 598100) / 5 - 0.5; Y = (4099800 - N_) / 5 - 0.5; x0, y0 = int(math.floor(X)), int(math.floor(Y)); fx, fy = X - x0, Y - y0
    x0 = min(max(x0, 0), M5.shape[1] - 2); y0 = min(max(y0, 0), M5.shape[0] - 2)
    a = M5[y0, x0] * (1 - fx) + M5[y0, x0 + 1] * fx; b = M5[y0 + 1, x0] * (1 - fx) + M5[y0 + 1, x0 + 1] * fx; return a * (1 - fy) + b * fy
X0, X1, Z0, Z1, S = -1100, 700, -1200, 1200, 10
nx, nz = int((X1 - X0) / S) + 1, int((Z1 - Z0) / S) + 1
bx = box(X0 - 50, Z0 - 50, X1 + 50, Z1 + 50); parts = bx.difference(cl.buffer(0.5)); land = max(getattr(parts, 'geoms', [parts]), key=lambda g: g.intersection(box(X0 - 50, Z0, X0 + 200, Z1)).area)
H = np.zeros((nz, nx))
for k in range(nz):
    for i in range(nx):
        x, z = X0 + i * S, Z0 + k * S
        H[k, i] = max(h_at(x, z), 0.8) if land.contains(Point(x, z)) else -4.0
out['H'] = {'x0': X0, 'z0': Z0, 's': S, 'nx': nx, 'nz': nz, 'h': [round(float(v), 1) for v in H.flatten()]}
# ---- franja de 100 m (aproximada) desde el borde interior de la playa
playa = unary_union([Polygon(b) for b in out['beach']])
band = playa.buffer(100).intersection(land).difference(playa).intersection(box(-900, -1100, 600, 1100))
def rings(g, amin=20):
    return [list(p.exterior.coords)[:-1] for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and p.area > amin]
out['band'] = rings(band)
inner = (band.boundary.difference(playa.buffer(2))).difference(land.boundary.buffer(2))
out['bandEdge'] = [list(g.coords) for g in getattr(inner, 'geoms', [inner]) if g.geom_type == 'LineString' and g.length > 20]
# ---- mar (lámina en la zona local) y líneas de agua paralelas a la costa; parte del solar dentro de la franja
sea = bx.difference(land)
out['sea'] = rings(sea, 1000)
out['waves'] = []
for d in (18, 45, 90, 160, 260):
    try:
        g = cl.offset_curve(d)            # el mar queda al este: se prueba un lado y se queda el que cae en el mar
        if g.is_empty or land.contains(g.interpolate(0.5, normalized=True)): g = cl.offset_curve(-d)
        g = g.intersection(sea.buffer(-2))
        out['waves'] += [list(q.coords) for q in getattr(g, 'geoms', [g]) if q.geom_type == 'LineString' and q.length > 80]
    except Exception as ex: print('olas', d, ex)
solarband = Polygon(out['solar']).intersection(band) if out['solar'] else None
out['solarBand'] = rings(solarband) if solarband is not None else []
print('mar', len(out['sea']), '· líneas de agua', len(out['waves']), '· solar en la franja (aprox.)', round(solarband.area) if solarband is not None else None, 'm2')
# ---- hotel: calco de la ortofoto (u, v en la imagen de 1000 px = 400 m; E = 599403 + u/2.5, N = 4098713 - v/2.5) y cota de cubierta aproximada
def uv(u, v):
    lo, la = FROMU.transform(599403 + u / 2.5, 4098713 - v / 2.5); return loc(la, lo)
CALCO = {  # parte: (contorno, cota de cubierta aproximada)
    'oeste': ([(300, 458), (418, 458), (418, 588), (300, 588)], 82),
    'centro': ([(418, 470), (465, 335), (530, 342), (556, 362), (548, 540), (530, 545), (512, 600), (418, 600)], 80),
    'mar': ([(558, 362), (632, 372), (640, 470), (618, 540), (572, 545), (550, 500)], 76),
    'este': ([(632, 372), (678, 380), (672, 522), (642, 522)], 54),
    'sur': ([(530, 545), (612, 540), (616, 648), (560, 662), (522, 605)], 62),
    'norte': ([(320, 308), (446, 332), (441, 366), (318, 362)], 82),
    'rampa': ([(515, 775), (565, 665), (590, 672), (545, 785)], 32)}
PLANTA = 3.1
slabs = []; foot = []
for name, (pts, roof) in CALCO.items():
    P = Polygon([uv(u, v) for u, v in pts]); foot.append(P)
    xs = np.linspace(P.bounds[0], P.bounds[2], 14); zs = np.linspace(P.bounds[1], P.bounds[3], 14)
    hs = [h_at(x, z) for x in xs for z in zs if P.contains(Point(x, z))] or [h_at(*P.centroid.coords[0])]
    g0 = min(hs) - 2.0; n = max(1, round((roof - min(hs)) / PLANTA)); ys = [g0] + [min(hs) + PLANTA * (k + 1) for k in range(n)]
    xe, xw = P.bounds[2], P.bounds[0]; wid = xe - xw; yS = min(hs) + 0.45 * (ys[-1] - min(hs))
    for k in range(n):
        y0, y1 = ys[k], ys[k + 1]
        back = 0.0 if y1 <= yS or name in ('oeste', 'norte', 'rampa') else 0.42 * wid * (y1 - yS) / (ys[-1] - yS)   # terrazas hacia el mar
        piece = P.intersection(box(xw - 5, -5000, xe - back, 5000))
        if piece.is_empty or piece.area < 30: continue
        for q in rings(piece, 30):
            Q = Polygon(q); a, b = Q.intersection(band), Q.difference(band)
            for r in rings(a, 8): slabs.append({'r': r, 'y0': round(y0, 2), 'y1': round(y1, 2), 'in': 1})
            for r in rings(b, 8): slabs.append({'r': r, 'y0': round(y0, 2), 'y1': round(y1, 2), 'in': 0})
out['slabs'] = slabs
F = unary_union(foot); out['foot'] = rings(F)
out['footBase'] = [[[round(x, 1), round(h_at(x, z) + 0.4, 1), round(z, 1)] for x, z in LineString(r + [r[0]]).segmentize(3).coords] for r in out['foot']]
out['hotelArea'] = round(F.area); out['hotelInBand'] = round(F.intersection(band).area)
out['top'] = max(s['y1'] for s in slabs); out['solarArea'] = round(Polygon(out['solar']).area) if out['solar'] else None
print('hotel (calco)', out['hotelArea'], 'm2 en planta ·', round(F.intersection(band).area), 'm2 dentro de la franja · cubierta', out['top'], 'm · forjados', len(slabs), '· solar', out['solarArea'], 'm2')
print('franja', round(band.area), 'm2 · playa', len(out['beach']), '· costa', len(out['coast']), '· calles', len(out['R']))
# ---- vista general: parque natural, costa y pueblos (km)
R = first_json(f'{D}/region_*.json'); reg = {'park': [], 'coast': [], 'places': []}
kmf = lambda p: (round(p[0] / 1000, 3), round(p[1] / 1000, 3))
if R:
    pk = []
    for e in R:
        t = e.get('tags', {})
        if e['type'] == 'relation':
            ways = [LineString(geom(m['geometry'])) for m in e.get('members', []) if m.get('geometry') and m.get('role') in ('outer', '')]
            merged = linemerge(ways); polys = [Polygon(g.coords) for g in getattr(merged, 'geoms', [merged]) if g.is_ring]
            if polys: pk.append(unary_union(polys)); print('parque', t.get('name'), round(unary_union(polys).area / 1e6, 1), 'km2')
        elif e['type'] == 'way' and t.get('natural') == 'coastline':
            reg['coast'].append(LineString(geom(e['geometry'])))
        elif e['type'] == 'node' and t.get('place') in ('city', 'town', 'village') and t.get('name'):
            reg['places'].append({'n': t['name'], 'k': t['place'], 'p': kmf(loc(e['lat'], e['lon']))})
    for e in first_json(f'{D}/parque_*.json'):            # el parque es una vía cerrada (no relación) en OSM
        if e['type'] == 'way' and e.get('geometry') and 'Cabo de Gata' in e.get('tags', {}).get('name', ''):
            g = Polygon(geom(e['geometry'])); pk.append(g); print('parque', e['tags']['name'], round(g.area / 1e6, 1), 'km2'); break
    if pk:
        park = unary_union(pk).simplify(40); out['inPark'] = bool(park.contains(F.centroid))
        reg['park'] = [[kmf(p) for p in r] for r in rings(park, 1e5)]
    c2 = linemerge(reg['coast']).simplify(40) if reg['coast'] else None
    reg['coast'] = [[kmf(p) for p in g.coords] for g in getattr(c2, 'geoms', [c2])] if c2 is not None else []
    print('vista general: parque', len(reg['park']), 'anillos · costa', len(reg['coast']), '· pueblos', len(reg['places']), '· hotel dentro del parque (OSM):', out.get('inPark'))
out['region'] = reg
r1 = lambda v: [[round(a, 1), round(b, 1)] for a, b in v]
for k in ('beach', 'coast', 'band', 'bandEdge', 'foot', 'sea', 'waves', 'solarBand'): out[k] = [r1(v) for v in out[k]]
for k in ('R', 'W'):
    for it in out[k]: it['p'] = r1(LineString(it['p']).simplify(1.5).coords)
for s in out['slabs']: s['r'] = r1(s['r'])
out['solar'] = r1(out['solar']) if out['solar'] else None
json.dump(out, open(f'{ROOT}/motor/web/v028.json', 'w'), separators=(',', ':'), ensure_ascii=False)
