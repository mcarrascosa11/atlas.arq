// 027 · Seseña, Residencial Francisco Hernando (El Quiñón). Trazado REAL según OpenStreetMap (motor/web/v027.json, de motor/scripts/v027_build.py):
// bloques en U de 10 plantas, el bulevar de la calle de Francisco de Goya con sus rotondas, el parque, las calles trazadas sin edificios, las obras nuevas,
// el vertedero de neumáticos al otro lado de la R-4 y la A-4 al este. Sin caras coincidentes: suelo en 0, cada lámina a su altura, bloques desde 0,05 m.
import { THREE, W, H, PAPER, viewToWorld, fillMat, lineMat, segs, geomFrom, prism } from './lib.js';
import { makeInkPass } from './ink2.js';
const $ = (id) => document.getElementById(id);
const INK = '#1A1B20', RED = '#E2401C', PINK = '#F0B8A4', D2R = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, lerp = (a, b, u) => a + (b - a) * u;
const mk = () => ({ P: [], B: [], T: [] });
const mesh = (A, M) => { const m = new THREE.Mesh(geomFrom(A.P, A.B, A.T), M); m.frustumCulled = false; return m; };
const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const circ = (x, z, r, n = 40) => Array.from({ length: n }, (_, k) => [x + Math.cos(k / n * 2 * Math.PI) * r, z + Math.sin(k / n * 2 * Math.PI) * r]);
const cen = (r) => [r.reduce((s, p) => s + p[0], 0) / r.length, r.reduce((s, p) => s + p[1], 0) / r.length];
const area = (r) => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
function inside(p, r) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < a[0] + (p[1] - a[1]) * (b[0] - a[0]) / (b[1] - a[1])) c = !c; } return c; }
function flat(A, r, y) { const f = THREE.ShapeUtils.triangulateShape(r.map(p => new THREE.Vector2(p[0], p[1])), []); for (const q of f) { const p = q.map(i => [r[i][0], y, r[i][1]]); const ny = (p[1][2] - p[0][2]) * (p[2][0] - p[0][0]) - (p[1][0] - p[0][0]) * (p[2][2] - p[0][2]); const o = ny >= 0 ? [0, 1, 2] : [0, 2, 1]; for (const k of o) { A.P.push(...p[k]); A.B.push(0); A.T.push(y); } } }
const poly = (L, p, y, closed = false) => { const n = p.length; for (let i = 0; i < n - (closed ? 0 : 1); i++) { const a = p[i], b = p[(i + 1) % n]; L.push(a[0], y, a[1], b[0], y, b[1]); } };
function dash(L, p, y, d, g, closed = false) {   // trazo discontinuo a mano (d m de trazo, g m de hueco)
  const pts = closed ? [...p, p[0]] : p; let on = true, left = d;
  for (let i = 0; i < pts.length - 1; i++) { let [ax, az] = pts[i]; const [bx, bz] = pts[i + 1]; let seg = Math.hypot(bx - ax, bz - az); const ux = (bx - ax) / (seg || 1), uz = (bz - az) / (seg || 1);
    while (seg > 1e-6) { const s = Math.min(seg, left); if (on) L.push(ax, y, az, ax + ux * s, y, az + uz * s); ax += ux * s; az += uz * s; seg -= s; left -= s; if (left <= 1e-6) { on = !on; left = on ? d : g; } } }
}
export async function init() {
  await Promise.all([document.fonts.load("24px SM"), document.fonts.load("700 44px SG")]);
  const D = await (await fetch('v027.json')).json();
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.setClearColor(PAPER); $('stage').appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 60000);
  const M = (c, roof) => fillMat(c, { hatch: 0, side: 0.94, shade: 0.84, roof: roof ?? c, windows: 0 });
  const F = (c) => fillMat(c, { hatch: 0, side: 1, shade: 1, roof: c, windows: 0 });
  const whiteM = M('#F6F5F1', '#EFE9E0'), pinkM = M(PINK, '#EBA58E'), indM = M('#E9E3D5', '#E1D9C8'), treeM = M('#C7D6B6', '#BACBA6'), islaM = M('#D6E1C9', '#CFDBC1');
  const G = {}; const grp = (n) => { const g = new THREE.Group(); scene.add(g); G[n] = g; return g; };
  const addL = (g, pos, mat, ro = 3) => { if (!pos.length) return null; const l = segs(pos, mat, ro); l.frustumCulled = false; g.add(l); return l; };
  const flatMesh = (g, rings, y, col, dy = 0) => { rings.forEach((r, i) => { const A = mk(); flat(A, r, y + i * dy); const m = mesh(A, F(col)); m.userData.noInk = true; g.add(m); }); };
  // secarral, y el suelo del residencial un poco más claro
  flatMesh(grp('suelo'), [rect(-4000, -4000, 4000, 4000)], 0, '#EADFCB'); flatMesh(G.suelo, [D.lim], 0.04, '#EFEBE1');
  // parques y zonas verdes (cada lámina a su altura) + árboles
  flatMesh(grp('verde'), D.P, 0.1, '#DCE5D0', 0.04);
  { const A = mk(), E = [], parks = D.P.filter(r => area(r) > 900); let k = 0;
    for (const r of parks) { const xs = r.map(p => p[0]), zs = r.map(p => p[1]), sp = area(r) > 40000 ? 30 : 20;
      for (let x = Math.min(...xs); x < Math.max(...xs); x += sp) for (let z = Math.min(...zs); z < Math.max(...zs); z += sp) { k++; const jx = x + Math.sin(k * 12.9898) * sp * 0.3, jz = z + Math.cos(k * 78.233) * sp * 0.3;
        if (inside([jx, jz], r)) prism(circ(jx, jz, 3.6 + (k % 3) * 0.6, 7), 0.6, 7 + (k % 4), 0, A.P, A.B, A.T, E, {}); } }
    G.verde.add(mesh(A, treeM)); }
  // rotondas: isla verde y anillo
  { const A = mk(), E = [], L = []; for (const [x, z, r] of D.O) { prism(circ(x, z, Math.max(4, r - 8), 36), 0.05, 0.9, 0, A.P, A.B, A.T, E, {}); poly(L, circ(x, z, r, 48), 0.45, true); }
    grp('rot').add(mesh(A, islaM)); addL(G.rot, L, lineMat(INK, 1.6), 3);
    const Lr = []; for (const [x, z, r] of D.O) poly(Lr, circ(x, z, Math.max(4, r - 8), 48), 1.0, true); addL(grp('rotR'), Lr, lineMat(RED, 4), 4); }
  // calles, caminos y autovías
  { const L = { '-1': [], 0: [], 1: [], 2: [] }; for (const r of D.R) poly(L[r.w], r.p, 0.4); const Lm = []; for (const m of D.M) poly(Lm, m.p, 0.5);
    grp('calles'); addL(G.calles, L['-1'], lineMat('#B9B09C', 1.0)); addL(G.calles, L[0], lineMat('#77736A', 1.1)); addL(G.calles, L[1], lineMat(INK, 1.6)); addL(G.calles, L[2], lineMat(INK, 2.3)); addL(G.calles, Lm, lineMat(INK, 4.2)); }
  // calles trazadas sin edificios (rojo) y límite del residencial (rojo discontinuo)
  { const L = []; for (const [a, b] of D.vacias) L.push(a[0], 0.6, a[1], b[0], 0.6, b[1]); addL(grp('vacias'), L, lineMat(RED, 3.4), 4); }
  { const L = []; dash(L, D.lim, 0.7, 26, 16, true); addL(grp('lim'), L, lineMat(RED, 2.6), 4); }
  // edificios: viviendas (bloques en U, barras y torres de 10 plantas), equipamientos y naves
  const res = D.B.filter(b => b.k === 'res'), banca = (i) => i % 4 === 1;   // la banca: ESQUEMA (no sabemos qué bloques eran)
  const bloques = (list, M_) => { const A = mk(), E = []; for (const b of list) prism(b.r, 0.05, b.h, 0, A.P, A.B, A.T, E, {}); return mesh(A, M_); };
  grp('res').add(bloques(res.filter((b, i) => !banca(i)), whiteM)); grp('resB').add(bloques(res.filter((b, i) => banca(i)), whiteM)); grp('resP').add(bloques(res.filter((b, i) => banca(i)), pinkM));
  grp('ind').add(bloques(D.B.filter(b => b.k !== 'res'), indM));
  // el vertedero de neumáticos (polígono real de OSM), al otro lado de la R-4
  flatMesh(grp('vert'), [D.V], 0.3, RED); { const L = []; poly(L, D.V, 0.8, true); addL(G.vert, L, lineMat(RED, 2.6), 4); }
  // obras nuevas: solar en rojo y grúas
  const OB = D.C.map(r => ({ r, c: cen(r), a: area(r) }));
  { const L = []; for (const o of OB) dash(L, o.r, 0.7, 10, 7, true); addL(grp('obras'), L, lineMat(RED, 2.6), 4); }
  const gruas = OB.map((o, i) => { const g = new THREE.Group(), L = [], h = 46, j = 44, b = 13, x = 0, z = 0; L.push(x - 1.5, 0, z, x - 1.5, h + 8, z, x + 1.5, 0, z, x + 1.5, h + 8, z);
    for (let y = 0; y < h; y += 4) L.push(x - 1.5, y, z, x + 1.5, y + 4, z); L.push(x - b, h, z, x + j, h, z, x - b, h + 2, z, x + j, h + 2, z, x, h + 8, z, x + j * 0.75, h + 2, z, x, h + 8, z, x - b, h + 2, z, x + j * 0.6, h, z, x + j * 0.6, h - 18, z);
    addL(g, L, lineMat(INK, 2.4), 4); g.position.set(o.c[0] + (i % 2 ? 18 : -14), 0, o.c[1]); g.rotation.y = 0.6 + i * 1.3; grp('grua' + i).add(g); return g; });
  const ink = makeInkPass(renderer, W, H);
  const proj = (p) => { const v = new THREE.Vector3(p[0], p[1], p[2]).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
  function cam(tg, az, el, z, dy = 160) {
    camera.left = -z * W / H; camera.right = z * W / H; camera.top = z; camera.bottom = -z; const d = 30000; az *= D2R; el *= D2R;
    camera.position.set(tg[0] + Math.sin(az) * Math.cos(el) * d, tg[1] + Math.sin(el) * d, tg[2] + Math.cos(az) * Math.cos(el) * d);
    camera.up.set(0, 1, 0); if (el > 89 * D2R) camera.up.set(-Math.sin(az), 0, -Math.cos(az)); camera.lookAt(tg[0], tg[1], tg[2]); camera.updateMatrixWorld();
    camera.position.addScaledVector(new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1), dy * 2 * z / H);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(); viewToWorld.value.setFromMatrix4(camera.matrixWorld);
  }
  const svg = $('ov'); let SV = '';
  const text = (x, y, s, cls = 'lab', anchor = 'middle', op = 1) => { if (op > 0.01) SV += `<text class="${cls}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" opacity="${op.toFixed(2)}">${s}</text>`; };
  const grande = (x, y, s, op = 1, size = 150) => { if (op > 0.01) SV += `<text class="dim" style="font-size:${size}px;stroke-width:14px" x="${x}" y="${y}" text-anchor="middle" opacity="${op.toFixed(2)}">${s}</text>`; };
  const dot = (p, r, col, op = 1) => { if (op > 0.01) SV += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r.toFixed(1)}" fill="${col}" opacity="${op.toFixed(2)}"/>`; };
  const inFrame = (q, m = 90) => q[0] > m && q[0] < W - m && q[1] > 470 && q[1] < 1480;
  const lab3 = (p, s, cls, op, dy = 0) => { const q = proj(p); if (inFrame(q, 40)) text(q[0], q[1] + dy, s, cls, 'middle', op); };
  // rótulos de calles con nombre de pintor visibles en pantalla, sin pisarse
  const PINT = ['FRANCISCO DE GOYA', 'VELÁZQUEZ', 'RUBENS', 'SOROLLA', 'MIGUEL ÁNGEL', 'TIZIANO', 'REMBRANDT', 'ZURBARÁN', 'GRECO', 'LEONARDO DA VINCI', 'SALVADOR DALÍ', 'RAFAEL', 'VAN GOGH', 'BOTTICELLI', 'VERONÉS'];
  const NOM = (n) => n.replace('Calle de ', '').replace('Calle del ', '').replace('Calle ', '').toUpperCase();
  const calles = (op, max = 5) => { const best = {}; for (const r of D.R) { if (!r.n) continue; const n = NOM(r.n); if (!PINT.includes(n)) continue;
      for (let i = 0; i < r.p.length - 1; i++) { const a = r.p[i], b = r.p[i + 1], q = proj([(a[0] + b[0]) / 2, 1, (a[1] + b[1]) / 2]); if (!inFrame(q, 160)) continue; const d = Math.hypot(q[0] - 540, q[1] - 1000); if (!best[n] || d < best[n].d) best[n] = { q, d }; } }
    const used = []; for (const [n, o] of Object.entries(best).sort((a, b) => a[1].d - b[1].d)) { const q = o.q; if (used.some(u => Math.abs(u[0] - q[0]) < 300 && Math.abs(u[1] - q[1]) < 70)) continue; used.push(q); text(q[0], q[1] + 8, 'C/ ' + n, 'lab', 'middle', op); if (used.length >= max) break; } };
  // rótulo de autovía: el punto de esa vía que cae en pantalla más cerca de la altura pedida
  const labM = (ref, yT, s, cls, op, dx = 0) => { let best = null; for (const m of D.M) if (m.ref === ref) for (let i = 0; i < m.p.length - 1; i++) for (let f = 0; f < 1; f += 0.04) { const a = m.p[i], b = m.p[i + 1], q = proj([lerp(a[0], b[0], f), 0, lerp(a[1], b[1], f)]); if (q[0] > 70 && q[0] < W - 70 && q[1] > 470 && q[1] < 1480 && (!best || Math.abs(q[1] - yT) < Math.abs(best[1] - yT))) best = q; }
    if (best) text(clamp(best[0] + dx, 70, W - 70), best[1], s, cls, 'middle', op); };
  const show = (...n) => { for (const k of Object.keys(G)) G[k].visible = n.includes(k); };
  const BASE = ['suelo', 'verde', 'rot', 'calles', 'ind'];
  const VC = cen(D.V);
  const SC = [
    // 0 · gancho: los bloques salen del secarral
    [0, 4.5, (u) => { show(...BASE, 'res', 'resB'); G.res.scale.y = G.resB.scale.y = 0.02 + 0.98 * ss((u - 0.05) / 0.6); const k = ss(u); cam([20, 0, -690], lerp(22, 34, k), lerp(27, 33, k), lerp(290, 520, k), 150); }],
    // 1 · el Pocero: un secarral entre la A-4 y la R-4
    [4.5, 9, (u) => { show(...BASE, 'res', 'resB'); const k = ss(u); cam([lerp(20, 235, k), 0, lerp(-690, -330, k)], lerp(34, 0, k), lerp(33, 58, k), lerp(520, 1880, k), 140);
      const o = ss((u - 0.35) / 0.2); labM('R-4', 880, 'R-4', 'labr', o, 50); labM('A-4', 760, 'A-4 ↑ MADRID', 'labr', o, -110); lab3([-60, 30, -300], 'RESIDENCIAL FRANCISCO HERNANDO', 'lab', o, -40); }],
    // 2 · la ciudad: planta con el límite del plan
    [9, 13.5, (u) => { show(...BASE, 'res', 'resB', 'lim'); cam([-70, 0, -230], 0, 89.9, lerp(1240, 1170, ss(u)), 70); grande(540, 1600, '13.508', ss((u - 0.1) / 0.2), 150); text(540, 1665, 'VIVIENDAS · 280 BLOQUES · 10 PLANTAS', 'labr', 'middle', ss((u - 0.3) / 0.2)); text(540, 1705, 'TRAZADO: OPENSTREETMAP', 'labs', 'middle', ss((u - 0.3) / 0.2)); }],
    // 3 · sin agua: a pie de calle entre los bloques del oeste (calles con nombre de pintor)
    [13.5, 18, (u) => { show(...BASE, 'res', 'resB'); const k = ss(u), t = [lerp(-190, -300, k), 0, lerp(-30, 110, k)]; cam(t, lerp(18, 34, k), lerp(19, 23, k), lerp(250, 225, k), 60); calles(ss((u - 0.15) / 0.2), 4); text(540, 1600, 'EL AGUA, SIN GARANTIZAR (2006)', 'labr', 'middle', ss((u - 0.2) / 0.2)); }],
    // 4 · la crisis: calles trazadas que se quedan sin edificios
    [18, 22.5, (u) => { show(...BASE, 'res', 'resB', 'vacias'); const k = ss(u); cam([-40, 0, lerp(80, 0, k)], lerp(-18, 8, k), lerp(34, 40, k), lerp(820, 900, k), 90); text(540, 1600, 'LA CRISIS LA DEJA A MEDIAS', 'labr', 'middle', ss((u - 0.2) / 0.2)); text(540, 1640, 'EN ROJO, CALLES TRAZADAS SIN EDIFICIOS', 'labs', 'middle', ss((u - 0.3) / 0.2)); }],
    // 5 · la banca: planta, en rosa (esquema)
    [22.5, 27, (u) => { show(...BASE, 'res', 'resP', 'vacias'); cam([20, 0, -770], 0, 89.9, lerp(660, 620, ss(u)), 120); grande(540, 1600, '2.030', ss((u - 0.1) / 0.2), 150); text(540, 1665, 'PISOS DE LA BANCA A LA VENTA · 2011', 'labr', 'middle', ss((u - 0.3) / 0.2)); text(540, 1705, 'EN ROSA: ESQUEMA', 'labs', 'middle', ss((u - 0.3) / 0.2)); }],
    // 6 · el fuego: el vertedero de neumáticos, al otro lado de la R-4
    [27, 31.5, (u) => { show(...BASE, 'res', 'resB', 'vert'); const k = ss(u); cam([-700, 0, -700], lerp(36, 48, k), lerp(28, 32, k), lerp(700, 740, k), 260);
      for (let i = 0; i < 18; i++) { const t = (u * 1.4 + i / 18) % 1, p = proj([VC[0] + Math.sin(i * 2.1) * 150 + t * 60, 20 + t * 520, VC[1] + Math.cos(i * 1.7) * 70 + t * 40]); dot(p, 16 + 46 * t, RED, (1 - t) * 0.5 * ss(u / 0.12)); }
      const o = ss((u - 0.15) / 0.2); lab3([VC[0], 0, VC[1] + 150], 'VERTEDERO DE NEUMÁTICOS', 'labr', o); labM('R-4', 1300, 'R-4', 'lab', o, 50); text(540, 1600, 'MAYO DE 2016 · 9.000 VECINOS DESALOJADOS', 'labr', 'middle', ss((u - 0.2) / 0.2)); }],
    // 7 · la vuelta: grúas en las calles vacías y el contador
    [31.5, 36, (u) => { show(...BASE, 'res', 'resB', 'obras', ...gruas.map((g, i) => 'grua' + i)); const k = ss(u); gruas.forEach((g, i) => { g.scale.y = 0.02 + 0.98 * ss((u - 0.05 - i * 0.06) / 0.35); });
      cam([-250, 0, lerp(420, 360, k)], lerp(28, 12, k), lerp(26, 31, k), lerp(430, 520, k), 60); lab3([-280, 0, 700], 'OBRAS NUEVAS', 'labr', ss((u - 0.3) / 0.2));
      grande(540, 1600, Math.round(lerp(22000, 30907, ss((u - 0.05) / 0.6))).toLocaleString('es-ES'), 1, 130); text(540, 1665, 'VECINOS EN SESEÑA · INE 2025 · +40 % EN 10 AÑOS', 'labr', 'middle', ss((u - 0.3) / 0.2)); }],
    // 8 · el remate: su nombre en una rotonda, y a Guinea Ecuatorial. Se mueve la primera mitad y se queda casi quieta
    [36, 42.5, (u) => { show(...BASE, 'res', 'resB', 'rotR'); const k = ss(u / 0.5), h = ss((u - 0.5) / 0.5); G.rotR.visible = u > 0.12;
      cam([lerp(40, -90, k), 0, lerp(-380, -40, k)], lerp(24, -4, k) - 3 * h, lerp(24, 30, k), lerp(380, 540, k) + 10 * h, 90);
      grande(540, 1585, 'FRANCISCO HERNANDO', ss((u - 0.3) / 0.15), 84); text(540, 1700, 'GUINEA ECUATORIAL · 88.000 VIVIENDAS', 'labr', 'middle', ss((u - 0.55) / 0.15)); }],
  ];
  const END = SC[SC.length - 1][1];
  window.renderAt = (t) => { t = clamp(t, 0, END - 1e-4); SV = ''; G.res.scale.y = G.resB.scale.y = 1; for (const [a, b, fn] of SC) if (t >= a && t < b) { fn((t - a) / (b - a), t); break; } svg.innerHTML = SV; ink.render(scene, camera); };
  window.READY = true;
}
