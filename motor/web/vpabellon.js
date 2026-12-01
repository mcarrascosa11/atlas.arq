// 026 · Pabellón de España, Expo Zaragoza 2008 (Patxi Mangado con CENER). Volumetría ESQUEMÁTICA: lámina de agua, bosque de pilares cerámicos,
// dos cajas de vidrio dentro y la cubierta encima. Remate: el pabellón de Corrales y Molezún en Bruselas 1958 (paraguas hexagonales).
// Sin caras coincidentes: agua a 0,2 m, cajas desde 0,6 m, cubierta separada de los pilares.
import { THREE, W, H, PAPER, viewToWorld, fillMat, lineMat, segs, geomFrom, prism } from './lib.js';
import { makeInkPass } from './ink2.js';
const $ = (id) => document.getElementById(id);
const INK = '#1A1B20', RED = '#E2401C', D2R = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, lerp = (a, b, u) => a + (b - a) * u;
const mk = () => ({ P: [], B: [], T: [] });
const mesh = (A, M) => { const m = new THREE.Mesh(geomFrom(A.P, A.B, A.T), M); m.frustumCulled = false; return m; };
const circ = (cx, cz, r, n = 8) => Array.from({ length: n }, (_, i) => [cx + Math.cos(i / n * 2 * Math.PI) * r, cz + Math.sin(i / n * 2 * Math.PI) * r]);
const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
function flat(A, r, y) { const f = THREE.ShapeUtils.triangulateShape(r.map(p => new THREE.Vector2(p[0], p[1])), []); for (const q of f) { const p = q.map(i => [r[i][0], y, r[i][1]]); const ny = (p[1][2] - p[0][2]) * (p[2][0] - p[0][0]) - (p[1][0] - p[0][0]) * (p[2][2] - p[0][2]); const o = ny >= 0 ? [0, 1, 2] : [0, 2, 1]; for (const k of o) { A.P.push(...p[k]); A.B.push(0); A.T.push(y); } } }
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export async function init() {
  await Promise.all([document.fonts.load("24px SM"), document.fonts.load("700 44px SG")]);
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.setClearColor(PAPER); $('stage').appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 60000);
  const M = (c, roof) => fillMat(c, { hatch: 0, side: 0.94, shade: 0.84, roof: roof ?? c, windows: 0 });
  const whiteM = M('#F6F5F1', '#EFE9E0'), redM = M(RED, '#D23A18'), clayM = M('#E6CDB8', '#DDBFA6'), waterM = fillMat('#DCE6EA', { hatch: 0, side: 1, shade: 1, roof: '#DCE6EA', windows: 0 });
  const G = {}; const grp = (n) => { const g = new THREE.Group(); scene.add(g); G[n] = g; return g; };
  // lámina de agua, cajas de vidrio (en rojo: el edificio cerrado), bosque de pilares y cubierta
  const BX = 62, BZ = 38, CAJAS = [[-40, -14, -6, 12], [6, -10, 34, 16]], HR = 16;
  { const A = mk(); flat(A, rect(-BX, -BZ, BX, BZ), 0.2); const m = mesh(A, waterM); m.userData.noInk = true; grp('agua').add(m); }
  { const A = mk(), E = []; for (const [x0, z0, x1, z1] of CAJAS) prism(rect(x0, z0, x1, z1), 0.6, 11, 2.2, A.P, A.B, A.T, E, {}); grp('cajas').add(mesh(A, redM)); grp('cajasW').add(mesh(A, whiteM)); }
  const COLS = []; for (let t = 0; t < 30000 && COLS.length < 560; t++) { const x = (rnd() * 2 - 1) * (BX - 2), z = (rnd() * 2 - 1) * (BZ - 2);
    if (CAJAS.some(([x0, z0, x1, z1]) => x > x0 - 1.5 && x < x1 + 1.5 && z > z0 - 1.5 && z < z1 + 1.5)) continue; if (COLS.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < 2.9 ** 2)) continue; COLS.push([x, z]); }
  { const A = mk(), E = []; for (const [x, z] of COLS) prism(circ(x, z, 0.38, 6), 0, HR - 0.3, 2.2, A.P, A.B, A.T, E, {}); grp('pilares').add(mesh(A, clayM)); }
  { const A = mk(), E = []; prism(rect(-BX - 2, -BZ - 2, BX + 2, BZ + 2), HR, HR + 1.4, 2.2, A.P, A.B, A.T, E, {}); grp('cubierta').add(mesh(A, whiteM)); }
  // remate: Bruselas 1958, paraguas hexagonales sobre fustes a distintas alturas (esquema), a un lado
  const BRX = 190; { const A = mk(), E = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const x = BRX + i * 9 + (j % 2) * 4.5, z = -14 + j * 7.8, h = 7 + ((i + j) % 3) * 1.2; prism(circ(x, z, 0.35), 0, h - 0.4, 2.2, A.P, A.B, A.T, E, {}); prism(circ(x, z, 4.6, 6).map(([a, b]) => [a, b]), h, h + 0.4, 2.2, A.P, A.B, A.T, E, {}); } grp('bruselas').add(mesh(A, whiteM)); }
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
  const poly = (pts, col, w, dash, op) => { if (op > 0.01) SV += `<polyline points="${pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}" fill="none" stroke="${col}" stroke-width="${w}" ${dash ? `stroke-dasharray="${dash}"` : ''} stroke-linecap="round" stroke-linejoin="round" opacity="${op.toFixed(2)}"/>`; };
  const flecha = (a, b, op) => { if (op <= 0.01) return; poly([a, b], RED, 5, '14 10', op); const g = Math.atan2(b[1] - a[1], b[0] - a[0]), L = 22; poly([[b[0] - L * Math.cos(g - 0.45), b[1] - L * Math.sin(g - 0.45)], b, [b[0] - L * Math.cos(g + 0.45), b[1] - L * Math.sin(g + 0.45)]], RED, 5, '', op); };
  const show = (...n) => { for (const k of Object.keys(G)) G[k].visible = n.includes(k); };
  const TODO = ['agua', 'cajas', 'pilares', 'cubierta'], C = [0, 6, 0];
  const SC = [
    [0, 4.5, (u) => { show(...TODO); const k = ss(u); cam([lerp(-26, -18, k), 7.5, 30], lerp(168, 178, k), lerp(4, 6, k), lerp(29, 26, k), 60); }],
    [4.5, 9, (u) => { show('agua', 'cajas', 'pilares'); const k = ss(u); cam(C, lerp(20, 0, k), lerp(30, 89.9, k), lerp(52, 72, k), 140); text(540, 1580, 'PATXI MANGADO · CENER · 8.000 m²', 'labr', 'middle', ss((u - 0.3) / 0.2)); text(540, 1620, 'VOLUMETRÍA ESQUEMÁTICA', 'labs', 'middle', ss((u - 0.3) / 0.2)); }],
    [9, 13.5, (u) => { show(...TODO); const k = ss(u); cam([lerp(36, 26, k), 7, -26], lerp(200, 214, k), 3, 22, 80); text(540, 1580, 'CIENTOS DE PILARES CERÁMICOS', 'labr', 'middle', ss((u - 0.2) / 0.2)); }],
    [13.5, 18, (u) => { show(...TODO); cam([-8, 8, 0], 0, 3, lerp(36, 33, ss(u)), 60); for (let i = 0; i < 4; i++) { const y = 2.5 + i * 2.2, a = proj([-30, y, 30]), b = proj([4, y, 30]); flecha(a, b, ss((u - 0.1 - 0.08 * i) / 0.25)); } text(540, 1580, 'AGUA + SOMBRA: UN MICROCLIMA MÁS FRESCO', 'labr', 'middle', ss((u - 0.35) / 0.2)); }],
    [18, 22.5, (u) => { show(...TODO); const k = ss(u); cam(C, lerp(-30, -14, k), lerp(20, 24, k), lerp(56, 50, k), 120); grande(540, 1560, '2009', ss((u - 0.1) / 0.2), 130); text(540, 1620, 'PREMIO DE ARQUITECTURA ESPAÑOLA · CONSTRUMAT', 'labr', 'middle', ss((u - 0.3) / 0.2)); }],
    [22.5, 27, (u) => { show('agua', 'cajas', 'pilares'); cam(C, 0, 89.9, lerp(70, 66, ss(u)), 140); grande(540, 1570, '14·09·2008', ss((u - 0.1) / 0.2), 110); text(540, 1630, 'CIERRA LA EXPO · CIERRA EL PABELLÓN', 'labr', 'middle', ss((u - 0.3) / 0.2)); }],
    [27, 31.5, (u) => { show(...TODO); const k = ss(u); cam([20, 8, 10], lerp(100, 130, k), lerp(7, 10, k), 40, 100); grande(540, 1570, String(Math.round(lerp(2008, 2026, ss((u - 0.05) / 0.7)))), 1, 150); text(540, 1630, 'UNIVERSIDAD · INVESTIGACIÓN · FORMACIÓN: NINGUNA', 'labr', 'middle', ss((u - 0.4) / 0.2)); }],
    [31.5, 36, (u) => { show(...TODO); const k = ss(u); cam([-22, 7, 0], lerp(250, 270, k), lerp(6, 9, k), lerp(34, 30, k), 90); text(540, 1580, 'CONSERVATORIO DE MÚSICA · PETICIÓN DE ARAGÓN, 2026', 'labr', 'middle', ss((u - 0.2) / 0.2)); }],
    [36, 42.5, (u) => { show(...TODO, 'bruselas'); const k = ss(u / 0.5), h = ss((u - 0.5) / 0.5); cam([lerp(40, 212, k), 6, 0], lerp(170, 200, k) + 6 * h, lerp(14, 18, k), lerp(44, 34, k) - 2 * h, 120); text(540, 1580, 'BRUSELAS 1958 · CORRALES Y MOLEZÚN', 'labr', 'middle', ss((u - 0.35) / 0.15)); }],   // el paso a Bruselas termina a mitad y la imagen se queda casi quieta hasta el final
  ];
  const END = SC[SC.length - 1][1];
  window.renderAt = (t) => { t = clamp(t, 0, END - 1e-4); SV = ''; for (const [a, b, fn] of SC) if (t >= a && t < b) { fn((t - a) / (b - a), t); break; } svg.innerHTML = SV; ink.render(scene, camera); };
  window.READY = true;
}
