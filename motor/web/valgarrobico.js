// 028 · El Algarrobico (Carboneras, Almería). Datos en motor/web/v028.json (motor/scripts/v028_build.py):
// terreno MDT de 5 m del IGN con curvas de nivel, costa/playa/calles de OpenStreetMap, límite del Parque Natural Cabo de Gata-Níjar (OSM),
// franja de 100 m de la Ley de Costas (aproximada) y el hotel: planta calcada de la ortofoto PNOA con volumetría APROXIMADA, por forjados.
// Sin caras coincidentes: terreno y mar como láminas sin tinta a distinta cota; el hotel por forjados apilados (cada uno a su altura).
import { THREE, W, H, PAPER, viewToWorld, fillMat, lineMat, segs, geomFrom, prism } from './lib.js';
import { makeInkPass } from './ink2.js';
const $ = (id) => document.getElementById(id);
const INK = '#1A1B20', RED = '#E2401C', PINK = '#F0B8A4', D2R = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, lerp = (a, b, u) => a + (b - a) * u;
const mk = () => ({ P: [], B: [], T: [] });
const mesh = (A, M) => { const m = new THREE.Mesh(geomFrom(A.P, A.B, A.T), M); m.frustumCulled = false; return m; };
const hex = (c) => new THREE.Color(c);
function inside(p, r) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < a[0] + (p[1] - a[1]) * (b[0] - a[0]) / (b[1] - a[1])) c = !c; } return c; }
function flat(A, r, y) { const f = THREE.ShapeUtils.triangulateShape(r.map(p => new THREE.Vector2(p[0], p[1])), []); for (const q of f) { const p = q.map(i => [r[i][0], y, r[i][1]]); const ny = (p[1][2] - p[0][2]) * (p[2][0] - p[0][0]) - (p[1][0] - p[0][0]) * (p[2][2] - p[0][2]); const o = ny >= 0 ? [0, 1, 2] : [0, 2, 1]; for (const k of o) { A.P.push(...p[k]); A.B.push(0); A.T.push(y); } } }
function dash(L, p, y, d, g, closed = false, hf = null) {
  const pts = closed ? [...p, p[0]] : p; let on = true, left = d; const Y = (x, z) => hf ? hf(x, z) : y;
  for (let i = 0; i < pts.length - 1; i++) { let [ax, az] = pts[i]; const [bx, bz] = pts[i + 1]; let seg = Math.hypot(bx - ax, bz - az); const ux = (bx - ax) / (seg || 1), uz = (bz - az) / (seg || 1);
    while (seg > 1e-6) { const s = Math.min(seg, left); if (on) L.push(ax, Y(ax, az), az, ax + ux * s, Y(ax + ux * s, az + uz * s), az + uz * s); ax += ux * s; az += uz * s; seg -= s; left -= s; if (left <= 1e-6) { on = !on; left = on ? d : g; } } }
}
export async function init() {
  await Promise.all([document.fonts.load("24px SM"), document.fonts.load("700 44px SG")]);
  const D = await (await fetch('v028.json')).json();
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.setClearColor(PAPER); $('stage').appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 120000);
  const M = (c, roof) => fillMat(c, { hatch: 0, side: 0.94, shade: 0.84, roof: roof ?? c, windows: 0 });
  const F = (c) => fillMat(c, { hatch: 0, side: 1, shade: 1, roof: c, windows: 0, double: true });
  const whiteM = M('#F6F5F1', '#EFE9E0'), pinkM = M(PINK, '#EBA58E');
  const G = {}; const grp = (n) => { const g = new THREE.Group(); scene.add(g); G[n] = g; return g; };
  const addL = (g, pos, mat, ro = 3) => { if (!pos.length) return null; const l = segs(pos, mat, ro); l.frustumCulled = false; g.add(l); return l; };
  // ---- terreno: malla con color por vértice (papel, arena en la playa, rojo claro en la franja), sombreado suave; sin tinta
  const T = D.H, hh = T.h; const hAt = (x, z) => { const fx = clamp((x - T.x0) / T.s, 0, T.nx - 1.001), fz = clamp((z - T.z0) / T.s, 0, T.nz - 1.001), i = Math.floor(fx), k = Math.floor(fz), u = fx - i, v = fz - k;
    const a = hh[k * T.nx + i] * (1 - u) + hh[k * T.nx + i + 1] * u, b = hh[(k + 1) * T.nx + i] * (1 - u) + hh[(k + 1) * T.nx + i + 1] * u; return a * (1 - v) + b * v; };
  const terrain = (tint) => { const pos = [], col = [], idx = [], c0 = hex('#ECE6D8'), sand = hex('#EFE2C6'), bandC = hex('#F4CDBE');
    for (let k = 0; k < T.nz; k++) for (let i = 0; i < T.nx; i++) { const x = T.x0 + i * T.s, z = T.z0 + k * T.s, y = hh[k * T.nx + i]; pos.push(x, y, z);
      const dx = (hh[k * T.nx + Math.min(i + 1, T.nx - 1)] - hh[k * T.nx + Math.max(i - 1, 0)]) / (2 * T.s), dz = (hh[Math.min(k + 1, T.nz - 1) * T.nx + i] - hh[Math.max(k - 1, 0) * T.nx + i]) / (2 * T.s);
      const sh = clamp(1.0 - 0.22 * (dx * 0.6 + dz * 0.5), 0.8, 1.04); let c = c0.clone();
      if (D.beach.some(r => inside([x, z], r))) c = sand.clone(); else if (tint && D.band.some(r => inside([x, z], r))) c = bandC.clone();
      c.multiplyScalar(sh); col.push(c.r, c.g, c.b); }
    for (let k = 0; k < T.nz - 1; k++) for (let i = 0; i < T.nx - 1; i++) { const a = k * T.nx + i, b = a + 1, c = a + T.nx, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true })); m.userData.noInk = true; m.frustumCulled = false; return m; };
  grp('tierra').add(terrain(false)); grp('tierraF').add(terrain(true));
  // curvas de nivel cada 10 m (maestras cada 50 m), por cuadrados de marcha
  { const L10 = [], L50 = [];
    for (let lev = 10; lev < 460; lev += 10) { const L = lev % 50 ? L10 : L50;
      for (let k = 0; k < T.nz - 1; k++) for (let i = 0; i < T.nx - 1; i++) { const v = [hh[k * T.nx + i], hh[k * T.nx + i + 1], hh[(k + 1) * T.nx + i + 1], hh[(k + 1) * T.nx + i]];
        const P = [[i, k], [i + 1, k], [i + 1, k + 1], [i, k + 1]], cut = [];
        for (let e = 0; e < 4; e++) { const a = v[e], b = v[(e + 1) % 4]; if ((a < lev) !== (b < lev)) { const t = (lev - a) / (b - a), p = P[e], q = P[(e + 1) % 4]; cut.push([T.x0 + (p[0] + (q[0] - p[0]) * t) * T.s, T.z0 + (p[1] + (q[1] - p[1]) * t) * T.s]); } }
        if (cut.length >= 2) L.push(cut[0][0], lev + 0.35, cut[0][1], cut[1][0], lev + 0.35, cut[1][1]); if (cut.length === 4) L.push(cut[2][0], lev + 0.35, cut[2][1], cut[3][0], lev + 0.35, cut[3][1]); } }
    grp('curvas'); addL(G.curvas, L10, lineMat('#C4BAA7', 1.0), 2); addL(G.curvas, L50, lineMat('#A79C87', 1.5), 2); }
  // mar: lámina a cota 0 (el terreno de mar está a -4), costa y líneas de agua
  { const A = mk(); for (const r of D.sea) flat(A, r, 0); const m = mesh(A, F('#DFE5E3')); m.userData.noInk = true; grp('mar').add(m);
    const L = [], Lw = []; for (const c of D.coast) for (let i = 0; i < c.length - 1; i++) L.push(c[i][0], 0.4, c[i][1], c[i + 1][0], 0.4, c[i + 1][1]);
    for (const c of D.waves) for (let i = 0; i < c.length - 1; i++) Lw.push(c[i][0], 0.3, c[i][1], c[i + 1][0], 0.3, c[i + 1][1]);
    addL(G.mar, L, lineMat(INK, 2.2), 3); addL(G.mar, Lw, lineMat('#AEBDBD', 1.1), 2); }
  // calles y ramblas, sobre el terreno
  { const Lm = [], Ls = [], Lw = []; const drape = (L, p, dy = 0.7) => { for (let i = 0; i < p.length - 1; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 6));
      for (let j = 0; j < n; j++) { const x0 = lerp(ax, bx, j / n), z0 = lerp(az, bz, j / n), x1 = lerp(ax, bx, (j + 1) / n), z1 = lerp(az, bz, (j + 1) / n); L.push(x0, Math.max(0.5, hAt(x0, z0)) + dy, z0, x1, Math.max(0.5, hAt(x1, z1)) + dy, z1); } } };
    for (const r of D.R) drape(['primary', 'secondary', 'tertiary', 'unclassified', 'residential'].includes(r.k) ? Lm : Ls, r.p); for (const w of D.W) drape(Lw, w.p, 0.5);
    grp('calles'); addL(G.calles, Lm, lineMat(INK, 2.0)); addL(G.calles, Ls, lineMat('#8E897E', 1.1)); addL(G.calles, Lw, lineMat('#9FB0B1', 1.2));
    window._drape = drape; }
  // franja de 100 m (aproximada): borde interior en rojo discontinuo y rayado sobre la franja
  { const L = []; for (const e of D.bandEdge) dash(L, e, 0, 9, 6, false, (x, z) => Math.max(0.5, hAt(x, z)) + 1.2); addL(grp('franja'), L, lineMat(RED, 3.2), 4); }
  // solar del hotel (OSM) y la parte del solar dentro de la franja
  { const L = []; dash(L, D.solar, 0, 7, 5, true, (x, z) => Math.max(0.5, hAt(x, z)) + 1.0); addL(grp('solar'), L, lineMat(RED, 2.8), 4);
    const Lb = []; for (const r of D.solarBand) { const xs = r.map(p => p[0]), zs = r.map(p => p[1]); for (let c = Math.min(...xs) + Math.min(...zs) - 300; c < Math.max(...xs) + Math.max(...zs) + 300; c += 7) {
      // rayado a 45° recortado al polígono (por muestreo)
      let prev = null; for (let t = -300; t <= 300; t += 2) { const x = (c + t) / 2, z = (c - t) / 2, inn = inside([x, z], r); if (inn && !prev) prev = [x, z]; if ((!inn || t >= 300) && prev) { Lb.push(prev[0], Math.max(0.5, hAt(...prev)) + 1.4, prev[1], x, Math.max(0.5, hAt(x, z)) + 1.4, z); prev = null; } } } }
    addL(grp('solarFranja'), Lb, lineMat(RED, 1.6), 4); }
  // hotel: forjados apilados; los de la franja pueden ir en rosa. Cada forjado es un objeto para hacerlo crecer planta a planta
  const SL = D.slabs.map(s => { const A = mk(), E = []; prism(s.r, s.y0, s.y1, 0, A.P, A.B, A.T, E, {}); const w = mesh(A, whiteM), p = mesh(A, pinkM); return { s, w, p }; });
  grp('hotel'); grp('hotelP'); for (const o of SL) { G.hotel.add(o.w); G.hotelP.add(o.inn = (o.s.in ? o.p : o.w.clone())); }
  { const L = []; for (const r of D.footBase) for (let i = 0; i < r.length - 1; i++) L.push(...r[i], ...r[i + 1]); addL(grp('pie'), L, lineMat(INK, 1.6), 3); }
  // fantasma: contornos rojos discontinuos de cada forjado (lo que habría que derribar)
  { const L = []; for (const { s } of SL) { dash(L, s.r, s.y1, 4, 3, true); } addL(grp('fantasma'), L, lineMat(RED, 1.6), 4); }
  // vista general (km → m): parque, costa y pueblos
  const RG = D.region, km = (p) => [p[0] * 1000, p[1] * 1000];
  { const A = mk(); for (const r of RG.park) flat(A, r.map(km), 0.6); const m = mesh(A, F('#F6D9CD')); m.userData.noInk = true; grp('parque').add(m);
    const L = []; for (const r of RG.park) dash(L, r.map(km), 1.0, 260, 160, true); addL(G.parque, L, lineMat(RED, 2.6), 4);
    const Lc = []; for (const c of RG.coast) for (let i = 0; i < c.length - 1; i++) { const a = km(c[i]), b = km(c[i + 1]); Lc.push(a[0], 1.2, a[1], b[0], 1.2, b[1]); } addL(grp('costaR'), Lc, lineMat(INK, 1.8), 3); }
  const ink = makeInkPass(renderer, W, H);
  const proj = (p) => { const v = new THREE.Vector3(p[0], p[1], p[2]).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
  function cam(tg, az, el, z, dy = 160) {
    camera.left = -z * W / H; camera.right = z * W / H; camera.top = z; camera.bottom = -z; const d = 50000; az *= D2R; el *= D2R;
    camera.position.set(tg[0] + Math.sin(az) * Math.cos(el) * d, tg[1] + Math.sin(el) * d, tg[2] + Math.cos(az) * Math.cos(el) * d);
    camera.up.set(0, 1, 0); if (el > 89 * D2R) camera.up.set(-Math.sin(az), 0, -Math.cos(az)); camera.lookAt(tg[0], tg[1], tg[2]); camera.updateMatrixWorld();
    camera.position.addScaledVector(new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1), dy * 2 * z / H);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(); viewToWorld.value.setFromMatrix4(camera.matrixWorld);
  }
  const svg = $('ov'); let SV = '';
  const text = (x, y, s, cls = 'lab', anchor = 'middle', op = 1) => { if (op > 0.01) SV += `<text class="${cls}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" opacity="${op.toFixed(2)}">${s}</text>`; };
  const grande = (x, y, s, op = 1, size = 150) => { if (op > 0.01) SV += `<text class="dim" style="font-size:${size}px;stroke-width:14px" x="${x}" y="${y}" text-anchor="middle" opacity="${op.toFixed(2)}">${s}</text>`; };
  const dot = (p, r, col, op = 1) => { if (op > 0.01) SV += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r.toFixed(1)}" fill="${col}" opacity="${op.toFixed(2)}"/>`; };
  const line2 = (a, b, col, w, op = 1) => { if (op > 0.01) SV += `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${col}" stroke-width="${w}" opacity="${op.toFixed(2)}"/>`; };
  const lab3 = (p, s, cls, op, dx = 0, dy = 0) => { const q = proj(p); if (q[0] > 40 && q[0] < W - 40 && q[1] > 470 && q[1] < 1500) text(q[0] + dx, q[1] + dy, s, cls, 'middle', op); return q; };
  const show = (...n) => { for (const k of Object.keys(G)) G[k].visible = n.includes(k); };
  const grow = (hcur) => { for (const o of SL) { const v = o.s.y1 <= hcur; o.w.visible = v; } };
  const LOC = ['tierra', 'curvas', 'mar', 'calles', 'pie'];
  const HC = [10, 45, -10];   // centro del hotel (x, y, z)
  const TOP = D.top;
  const SC = [
    // 0 · gancho: el hotel desde el mar, en la playa
    [0, 4.5, (u) => { show(...LOC, 'hotel'); grow(1e9); const k = ss(u); cam(HC, lerp(70, 92, k), lerp(14, 19, k), lerp(205, 250, k), 120); }],
    // 1 · la licencia (2003): el solar en rojo y el hotel creciendo planta a planta
    [4.5, 9, (u) => { show(...LOC, 'hotel', 'solar'); const k = ss(u); grow(lerp(-5, TOP + 1, ss((u - 0.12) / 0.7)));
      cam([0, 30, 0], lerp(120, 138, k), lerp(32, 36, k), lerp(330, 300, k), 110);
      lab3([-80, 90, 120], 'SOLAR DEL HOTEL', 'labr', ss((u - 0.1) / 0.15)); text(540, 1600, 'LICENCIA MUNICIPAL · 2003', 'labr', 'middle', ss((u - 0.15) / 0.2)); text(540, 1645, '411 HABITACIONES', 'lab', 'middle', ss((u - 0.35) / 0.2)); }],
    // 2 · el parque: de la playa a toda la provincia en planta; el solar, dentro del Parque Natural
    [9, 13.5, (u) => { show('parque', 'costaR'); const k = ss(u), z = lerp(7000, 15000, k), ppm = 960 / z; cam([-170 / ppm, 0, 330 / ppm], 0, 89.9, z, 0);   // el hotel queda fijo en pantalla (710, 630)
      const h = proj([0, 0, 0]); const o = ss((u - 0.3) / 0.15); dot(h, 10, RED, 1); line2(h, [h[0] + 70, h[1] - 60], RED, 2.5, o); text(h[0] + 76, h[1] - 66, 'EL ALGARROBICO', 'labr', 'start', o);
      for (const p of RG.places) { const q = proj([p.p[0] * 1000, 0, p.p[1] * 1000]); if (q[0] > 60 && q[0] < W - 60 && q[1] > 480 && q[1] < 1500) { dot(q, 5, INK, o); text(q[0] - 12, q[1] + 7, p.n.toUpperCase(), 'labs', 'end', o); } }
      const c = proj([-6200, 0, 700]); text(c[0], c[1], 'PARQUE NATURAL', 'labr', 'middle', ss((u - 0.5) / 0.2)); text(c[0], c[1] + 34, 'CABO DE GATA-NÍJAR', 'labr', 'middle', ss((u - 0.5) / 0.2)); }],
    // 3 · la costa: franja de 100 m (aprox.) y la parte del hotel que la ocupa, en rosa
    [13.5, 18, (u) => { show('tierraF', 'curvas', 'mar', 'calles', 'pie', 'hotelP', 'franja'); for (const o of SL) o.inn.visible = true; const k = ss(u); cam([40, 20, 0], lerp(150, 132, k), lerp(38, 44, k), lerp(380, 340, k), 120);
      const o = ss((u - 0.2) / 0.2); text(540, 1600, 'SERVIDUMBRE DE PROTECCIÓN · 100 M', 'labr', 'middle', o); text(540, 1640, 'FRANJA APROXIMADA · EN ROSA, LO QUE QUEDA DENTRO', 'labs', 'middle', ss((u - 0.35) / 0.2)); }],
    // 4 · 2006: la obra parada al 94 %, desde la carretera
    [18, 22.5, (u) => { show(...LOC, 'hotel'); grow(1e9); const k = ss(u); cam([20, 40, 10], lerp(48, 62, k), lerp(9, 12, k), lerp(150, 170, k), 30);
      grande(540, 1610, '94 %', ss((u - 0.1) / 0.2), 170); text(540, 1680, 'FEBRERO DE 2006 · UN JUZGADO PARA LA OBRA', 'labr', 'middle', ss((u - 0.3) / 0.2)); }],
    // 5 · los juicios: planta y las fechas que se acumulan; 2016, el Supremo
    [22.5, 27, (u) => { show(...LOC, 'hotel', 'solar', 'franja'); grow(1e9); cam([20, 0, 30], 0, 89.9, lerp(420, 380, ss(u)), 20);
      const Y = [['2006', 'UN JUZGADO PARA LA OBRA'], ['2012', 'SUPREMO: LOS 100 M DE COSTAS'], ['2014', 'TSJA: SUELO URBANIZABLE'], ['2016', 'SUPREMO: NO URBANIZABLE']];
      Y.forEach(([y, s], i) => { const o = ss((u - 0.08 - i * 0.15) / 0.1), last = i === Y.length - 1; text(80, 1330 + i * 54, y, last ? 'labr' : 'lab', 'start', o); text(180, 1330 + i * 54, s, last ? 'labr' : 'lab', 'start', o); }); }],
    // 6 · 2026: licencia anulada y procedimiento de derribo (a costa de la promotora): el hotel en fantasma rojo
    [27, 31.5, (u) => { show(...LOC, 'hotel', 'fantasma'); const k = ss(u); const g = ss((u - 0.25) / 0.3); for (const o of SL) o.w.visible = g < 0.5; G.fantasma.visible = g >= 0.5 || u > 0.2;
      cam(HC, lerp(110, 96, k), lerp(22, 26, k), lerp(240, 260, k), 110); text(540, 1600, 'JULIO DE 2026 · LICENCIA ANULADA', 'labr', 'middle', ss((u - 0.1) / 0.2)); text(540, 1645, 'SEPTIEMBRE · LA JUNTA ABRE EL DERRIBO', 'lab', 'middle', ss((u - 0.4) / 0.2)); text(540, 1685, 'A COSTA DE LA PROMOTORA', 'labs', 'middle', ss((u - 0.5) / 0.2)); }],
    // 7 · sin fecha: el hotel sigue en pie
    [31.5, 36, (u) => { show(...LOC, 'hotel'); grow(1e9); const k = ss(u); cam(HC, lerp(80, 66, k), lerp(16, 20, k), lerp(270, 235, k), 120);
      grande(540, 1610, 'SIN FECHA', ss((u - 0.25) / 0.2), 130); text(540, 1680, 'TSJA · 27 NOV. 2026: SIN INDEMNIZACIÓN', 'labr', 'middle', ss((u - 0.1) / 0.2)); }],
    // 8 · el remate: la parte del solar en la franja de costas, a un euro el metro. Se mueve la primera mitad y se queda casi quieta
    [36, 42.5, (u) => { show('tierraF', 'curvas', 'mar', 'calles', 'pie', 'hotelP', 'franja', 'solar', 'solarFranja'); for (const o of SL) o.inn.visible = true; const k = ss(u / 0.5), h = ss((u - 0.5) / 0.5);
      cam([30, 0, lerp(0, 10, k)], 0, lerp(70, 89.9, k), lerp(330, 270, k) + 6 * h, 40);
      text(540, 1500, '16.432 M² DEL SOLAR EN LA FRANJA', 'labr', 'middle', ss((u - 0.08) / 0.12)); grande(540, 1615, '16.497 €', ss((u - 0.16) / 0.12), 120); text(540, 1665, 'LO QUE OFRECIÓ EL ESTADO: 1 € EL M²', 'lab', 'middle', ss((u - 0.25) / 0.12));
      text(540, 1720, 'LA PROMOTORA PEDÍA 44,5 MILLONES', 'labr', 'middle', ss((u - 0.45) / 0.12)); }],
  ];
  // ---- versión corta (?v=corto, 27 s): el dato más fuerte en el gancho, trámites al mínimo, rótulos por encima de los 350 px de abajo
  const SCC = [
    // 0 · gancho: el hotel desde el mar, con la franja de costas y su parte en rosa; las dos cifras desde el primer fotograma
    [0, 4, (u) => { show('tierraF', 'curvas', 'mar', 'calles', 'pie', 'hotelP', 'franja'); for (const o of SL) o.inn.visible = true; const k = ss(u); cam(HC, lerp(74, 90, k), lerp(16, 20, k), lerp(235, 265, k), 30);
      grande(540, 1330, '16.497 €', 1, 130); text(540, 1385, 'LO QUE OFRECIÓ EL ESTADO', 'lab', 'middle', 1); grande(540, 1495, '44,5 MILLONES', ss((u - 0.3) / 0.1), 96); text(540, 1545, 'LO QUE PEDÍA LA PROMOTORA', 'labr', 'middle', ss((u - 0.35) / 0.1)); }],
    // 1 · la licencia (2003): el solar y el hotel creciendo planta a planta
    [4, 8, (u) => { show(...LOC, 'hotel', 'solar'); const k = ss(u); grow(lerp(-5, TOP + 1, ss((u - 0.04) / 0.6))); cam([0, 30, 0], lerp(120, 136, k), lerp(32, 36, k), lerp(330, 305, k), 110);
      text(540, 1420, 'LICENCIA MUNICIPAL · 2003', 'labr', 'middle', ss((u - 0.1) / 0.15)); text(540, 1465, '411 HABITACIONES', 'lab', 'middle', ss((u - 0.25) / 0.15)); }],
    // 2 · el parque: plano general, el hotel dentro del Parque Natural
    [8, 11, (u) => { show('parque', 'costaR'); const k = ss(u), z = lerp(8000, 14000, k), ppm = 960 / z; cam([-170 / ppm, 0, 330 / ppm], 0, 89.9, z, 0);
      const h = proj([0, 0, 0]); const o = ss((u - 0.15) / 0.15); dot(h, 10, RED, 1); line2(h, [h[0] + 70, h[1] - 60], RED, 2.5, o); text(h[0] + 76, h[1] - 66, 'EL ALGARROBICO', 'labr', 'start', o);
      for (const p of RG.places) { const q = proj([p.p[0] * 1000, 0, p.p[1] * 1000]); if (q[0] > 60 && q[0] < W - 60 && q[1] > 480 && q[1] < 1500) { dot(q, 5, INK, o); text(q[0] - 12, q[1] + 7, p.n.toUpperCase(), 'labs', 'end', o); } }
      const c = proj([-6200, 0, 700]); text(c[0], c[1], 'PARQUE NATURAL', 'labr', 'middle', ss((u - 0.3) / 0.2)); text(c[0], c[1] + 34, 'CABO DE GATA-NÍJAR', 'labr', 'middle', ss((u - 0.3) / 0.2)); }],
    // 3 · la costa: la mitad del solar en la franja de 100 m
    [11, 14.5, (u) => { show('tierraF', 'curvas', 'mar', 'calles', 'pie', 'hotelP', 'franja', 'solar', 'solarFranja'); for (const o of SL) o.inn.visible = true; const k = ss(u); cam([40, 20, 0], lerp(150, 134, k), lerp(40, 46, k), lerp(370, 335, k), 120);
      text(540, 1420, 'SERVIDUMBRE DE PROTECCIÓN · 100 M', 'labr', 'middle', ss((u - 0.1) / 0.15)); text(540, 1460, '16.432 DE SUS 32.654 M² · FRANJA APROXIMADA', 'labs', 'middle', ss((u - 0.25) / 0.15)); }],
    // 4 · 2006: obra parada al 94 %
    [14.5, 18, (u) => { show(...LOC, 'hotel'); grow(1e9); const k = ss(u); cam([20, 40, 10], lerp(50, 62, k), lerp(9, 12, k), lerp(150, 168, k), 60);
      grande(540, 1400, '94 %', ss((u - 0.05) / 0.15), 170); text(540, 1465, 'FEBRERO DE 2006 · UN JUZGADO PARA LA OBRA', 'labr', 'middle', ss((u - 0.2) / 0.15)); }],
    // 5 · 2026: licencia anulada y derribo abierto, a costa de la promotora: el hotel en fantasma rojo
    [18, 21.5, (u) => { show(...LOC, 'hotel', 'fantasma'); const k = ss(u); const g = ss((u - 0.15) / 0.3); for (const o of SL) o.w.visible = g < 0.5; G.fantasma.visible = u > 0.1;
      cam(HC, lerp(110, 98, k), lerp(22, 26, k), lerp(240, 258, k), 110); text(540, 1420, 'JULIO DE 2026 · LICENCIA ANULADA', 'labr', 'middle', ss((u - 0.08) / 0.15)); text(540, 1465, 'SEPTIEMBRE · LA JUNTA ABRE EL DERRIBO', 'lab', 'middle', ss((u - 0.3) / 0.15)); }],
    // 6 · sin fecha: el hotel sigue en pie. Se mueve la primera mitad y se queda casi quieto
    [21.5, 27, (u) => { show(...LOC, 'hotel'); grow(1e9); const k = ss(u / 0.5), h = ss((u - 0.5) / 0.5); cam(HC, lerp(80, 68, k) - 2 * h, lerp(16, 19, k), lerp(270, 240, k) + 4 * h, 120);
      grande(540, 1420, 'SIN FECHA', ss((u - 0.12) / 0.15), 130); text(540, 1480, 'VEINTE AÑOS DESPUÉS, SIGUE EN PIE', 'labr', 'middle', ss((u - 0.3) / 0.15)); }],
  ];
  if (new URLSearchParams(location.search).get('v') === 'corto') SC.splice(0, SC.length, ...SCC);
  const END = SC[SC.length - 1][1];
  window.renderAt = (t) => { t = clamp(t, 0, END - 1e-4); SV = ''; for (const o of SL) { o.w.visible = true; } for (const [a, b, fn] of SC) if (t >= a && t < b) { fn((t - a) / (b - a), t); break; } svg.innerHTML = SV; ink.render(scene, camera); };
  window.READY = true;
}
