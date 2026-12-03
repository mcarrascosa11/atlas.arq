// 027 · Seseña, Residencial Francisco Hernando (El Quiñón). Volumetría ESQUEMÁTICA: 280 bloques de 10 plantas en una cuadrícula sobre un secarral junto a la A-4.
// No es el trazado real: es el esquema de la cifra (13.508 viviendas en 280 bloques de 10 plantas). Sin caras coincidentes: bloques desde 0,05 m, suelo en 0.
import { THREE, W, H, PAPER, viewToWorld, fillMat, lineMat, segs, geomFrom, prism } from './lib.js';
import { makeInkPass } from './ink2.js';
const $ = (id) => document.getElementById(id);
const INK = '#1A1B20', RED = '#E2401C', PINK = '#F0B8A4', D2R = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, lerp = (a, b, u) => a + (b - a) * u;
const mk = () => ({ P: [], B: [], T: [] });
const mesh = (A, M) => { const m = new THREE.Mesh(geomFrom(A.P, A.B, A.T), M); m.frustumCulled = false; return m; };
const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
function flat(A, r, y) { const f = THREE.ShapeUtils.triangulateShape(r.map(p => new THREE.Vector2(p[0], p[1])), []); for (const q of f) { const p = q.map(i => [r[i][0], y, r[i][1]]); const ny = (p[1][2] - p[0][2]) * (p[2][0] - p[0][0]) - (p[1][0] - p[0][0]) * (p[2][2] - p[0][2]); const o = ny >= 0 ? [0, 1, 2] : [0, 2, 1]; for (const k of o) { A.P.push(...p[k]); A.B.push(0); A.T.push(y); } } }
export async function init() {
  await Promise.all([document.fonts.load("24px SM"), document.fonts.load("700 44px SG")]);
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.setClearColor(PAPER); $('stage').appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 60000);
  const M = (c, roof) => fillMat(c, { hatch: 0, side: 0.94, shade: 0.84, roof: roof ?? c, windows: 0 });
  const whiteM = M('#F6F5F1', '#EFE9E0'), pinkM = M(PINK, '#EBA58E'), redM = M(RED, '#D23A18'), soilM = fillMat('#EADFCB', { hatch: 0, side: 1, shade: 1, roof: '#EADFCB', windows: 0 });
  const G = {}; const grp = (n) => { const g = new THREE.Group(); scene.add(g); G[n] = g; return g; };
  const addL = (g, pos, mat, ro = 3) => { const l = segs(pos, mat, ro); l.frustumCulled = false; g.add(l); return l; };
  // secarral y autovía (esquema)
  { const A = mk(); flat(A, rect(-1400, -1400, 1400, 1400), 0); const m = mesh(A, soilM); m.userData.noInk = true; grp('suelo').add(m);
    addL(G.suelo, [-1400, 0.3, 700, 1400, 0.3, 560, -1400, 0.3, 716, 1400, 0.3, 576], lineMat(INK, 4), 2); }
  // 280 bloques (20 x 14) de 18 x 40 m y 10 plantas (30 m)
  const NX = 20, NZ = 14, PX = 42, PZ = 62, BW = 18, BD = 40, HB = 30, X0 = -(NX - 1) * PX / 2, Z0 = -(NZ - 1) * PZ / 2;
  const BL = []; for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) BL.push([X0 + i * PX, Z0 + j * PZ, i, j]);
  const hecho = ([x, z, i, j]) => i + j * 0.6 < 15;                      // la parte levantada antes del parón (esquema)
  const banco = ([x, z, i, j]) => hecho([x, z, i, j]) && (i * 7 + j * 3) % 7 === 0;   // ~2.030 pisos de la banca (esquema, en rosa)
  const bloques = (filtro, h) => { const A = mk(), E = []; for (const b of BL.filter(filtro)) prism(rect(b[0] - BW / 2, b[1] - BD / 2, b[0] + BW / 2, b[1] + BD / 2), 0.05, h, 2.2, A.P, A.B, A.T, E, {}); return A; };
  grp('todos').add(mesh(bloques(() => true, HB), whiteM));
  grp('hechos').add(mesh(bloques(b => hecho(b) && !banco(b), HB), whiteM)); G.hechos.add(mesh(bloques(banco, HB), whiteM));
  grp('banco').add(mesh(bloques(banco, HB), pinkM));
  { const L = []; for (const b of BL.filter(b => !hecho(b))) { const [x, z] = b, r = rect(x - BW / 2, z - BD / 2, x + BW / 2, z + BD / 2); for (let k = 0; k < 4; k++) { const p = r[k], q = r[(k + 1) % 4]; L.push(p[0], 0.4, p[1], q[0], 0.4, q[1]); } } addL(grp('vacios'), L, lineMat(RED, 2.5), 3); }
  // el vertedero de neumáticos (esquema), al otro lado
  { const A = mk(); flat(A, rect(-760, -720, -560, -540), 0.2); const m = mesh(A, redM); m.userData.noInk = true; grp('vertedero').add(m); }
  // la rotonda con su nombre
  { const A = mk(), E = []; const n = 40, ring = Array.from({ length: n }, (_, k) => [520 + Math.cos(k / n * 2 * Math.PI) * 40, 640 + Math.sin(k / n * 2 * Math.PI) * 40]); prism(ring, 0.05, 1.2, 2.2, A.P, A.B, A.T, E, {}); grp('rotonda').add(mesh(A, whiteM)); }
  const ink = makeInkPass(renderer, W, H);
  const proj = (p) => { const v = new THREE.Vector3(p[0], p[1], p[2]).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
  function cam(tg, az, el, z, dy = 160) {
    camera.left = -z * W / H; camera.right = z * W / H; camera.top = z; camera.bottom = -z; const d = 30000; az *= D2R; el *= D2R;
    camera.position.set(tg[0] + Math.sin(az) * Math.cos(el) * d, tg[1] + Math.sin(el) * d, tg[2] + Math.cos(az) * Math.cos(el) * d);
    camera.up.set(0, 1, 0); if (el > 89) camera.up.set(-Math.sin(az), 0, -Math.cos(az)); camera.lookAt(tg[0], tg[1], tg[2]); camera.updateMatrixWorld();
    camera.position.addScaledVector(new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1), dy * 2 * z / H);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(); viewToWorld.value.setFromMatrix4(camera.matrixWorld);
  }
  const svg = $('ov'); let SV = '';
  const text = (x, y, s, cls = 'lab', anchor = 'middle', op = 1) => { if (op > 0.01) SV += `<text class="${cls}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" opacity="${op.toFixed(2)}">${s}</text>`; };
  const grande = (x, y, s, op = 1, size = 150) => { if (op > 0.01) SV += `<text class="dim" style="font-size:${size}px;stroke-width:14px" x="${x}" y="${y}" text-anchor="middle" opacity="${op.toFixed(2)}">${s}</text>`; };
  const dot = (p, r, col, op = 1) => { if (op > 0.01) SV += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r}" fill="${col}" opacity="${op.toFixed(2)}"/>`; };
  const show = (...n) => { for (const k of Object.keys(G)) G[k].visible = n.includes(k); };
  const C = [0, 0, 0];
  const SC = [
    [0, 4.5, (u) => { show('suelo', 'todos'); G.todos.scale.y = 0.02 + 0.98 * ss((u - 0.05) / 0.55); const k = ss(u); cam(C, lerp(30, 40, k), lerp(26, 30, k), lerp(560, 500, k), 60); }],
    [4.5, 9, (u) => { show('suelo', 'todos', 'rotonda'); const k = ss(u); cam([0, 0, 200], lerp(40, 20, k), lerp(30, 40, k), lerp(500, 1100, k), 140); text(540, 1580, 'FRANCISCO HERNANDO · JUNTO A LA A-4', 'labr', 'middle', ss((u - 0.3) / 0.2)); text(540, 1620, 'VOLUMETRÍA ESQUEMÁTICA', 'labs', 'middle', ss((u - 0.3) / 0.2)); }],
    [9, 13.5, (u) => { show('suelo', 'todos'); cam(C, 0, 89.9, lerp(520, 480, ss(u)), 140); grande(540, 1560, '13.508', ss((u - 0.1) / 0.2), 150); text(540, 1620, 'VIVIENDAS · 280 BLOQUES · 10 PLANTAS', 'labr', 'middle', ss((u - 0.3) / 0.2)); }],
    [13.5, 18, (u) => { show('suelo', 'todos'); const k = ss(u); cam([200, 15, 150], lerp(200, 225, k), lerp(8, 12, k), lerp(150, 130, k), 100); text(540, 1580, 'EL AGUA, SIN GARANTIZAR (2006)', 'labr', 'middle', ss((u - 0.2) / 0.2)); }],
    [18, 22.5, (u) => { show('suelo', 'hechos', 'vacios'); const k = ss(u); cam(C, lerp(40, 60, k), lerp(34, 40, k), lerp(520, 560, k), 120); text(540, 1580, 'LA CRISIS LA DEJA A MEDIAS · ESQUEMA', 'labr', 'middle', ss((u - 0.2) / 0.2)); }],
    [22.5, 27, (u) => { show('suelo', 'hechos', 'banco', 'vacios'); cam(C, 0, 89.9, 500, 140); grande(540, 1560, '2.030', ss((u - 0.1) / 0.2), 150); text(540, 1620, 'PISOS DE LA BANCA A LA VENTA · 2011', 'labr', 'middle', ss((u - 0.3) / 0.2)); }],
    [27, 31.5, (u) => { show('suelo', 'hechos', 'vacios', 'vertedero'); const k = ss(u); cam([-330, 0, -320], lerp(200, 215, k), lerp(30, 34, k), lerp(560, 600, k), -40); for (let i = 0; i < 12; i++) { const t = (u * 1.6 + i / 12) % 1, p = proj([-660 + Math.sin(i * 2.1) * 70 + t * 160, t * 300, -630 + Math.cos(i * 1.7) * 60 + t * 160]); dot(p, 18 + 40 * t, RED, (1 - t) * 0.55 * ss(u / 0.15)); } text(540, 1580, 'MAYO DE 2016 · 9.000 VECINOS DESALOJADOS', 'labr', 'middle', ss((u - 0.2) / 0.2)); }],
    [31.5, 36, (u) => { show('suelo', 'hechos', 'banco'); const k = ss(u); cam(C, lerp(80, 110, k), lerp(26, 30, k), lerp(520, 480, k), 120); grande(540, 1560, Math.round(lerp(22000, 30907, ss((u - 0.05) / 0.6))).toLocaleString('es-ES'), 1, 130); text(540, 1620, 'VECINOS EN SESEÑA · INE 2025 · +40 % EN 10 AÑOS', 'labr', 'middle', ss((u - 0.3) / 0.2)); }],
    [36, 42.5, (u) => { show('suelo', 'hechos', 'vacios', 'rotonda'); const k = ss(u / 0.5), h = ss((u - 0.5) / 0.5); cam([lerp(200, 330, k), 0, lerp(250, 420, k)], lerp(60, 40, k) - 4 * h, lerp(26, 30, k), lerp(520, 420, k) - 8 * h, lerp(120, 260, k)); const c = proj([520, 2, 640]); text(c[0], c[1] - 70, 'FRANCISCO HERNANDO', 'labr', 'middle', ss((u - 0.35) / 0.15)); text(540, 1720, 'GUINEA ECUATORIAL · 88.000 VIVIENDAS', 'labr', 'middle', ss((u - 0.55) / 0.15)); }],
  ];
  const END = SC[SC.length - 1][1];
  window.renderAt = (t) => { t = clamp(t, 0, END - 1e-4); SV = ''; G.todos.scale.y = 1; for (const [a, b, fn] of SC) if (t >= a && t < b) { fn((t - a) / (b - a), t); break; } svg.innerHTML = SV; ink.render(scene, camera); };
  window.READY = true;
}
