// 025 · Buzludzha (Gueorgui Stoilov, 1974–1981), Bulgaria. Volumetría ESQUEMÁTICA: platillo de unos 60 m, torre de 70 m con dos estrellas de ~12 m,
// cima rebajada 9 m (de 1.441 a 1.432 m). Montaña en esquema. Sin caras coincidentes ni volúmenes que se pisen (evita el parpadeo).
import { THREE, W, H, PAPER, viewToWorld, fillMat, lineMat, segs, geomFrom, prism } from './lib.js';
import { makeInkPass } from './ink2.js';
const $ = (id) => document.getElementById(id);
const INK = '#1A1B20', RED = '#E2401C', PINK = '#F0B8A4', D2R = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, lerp = (a, b, u) => a + (b - a) * u;
const mk = () => ({ P: [], B: [], T: [] });
const mesh = (A, M) => { const m = new THREE.Mesh(geomFrom(A.P, A.B, A.T), M); m.frustumCulled = false; return m; };
// triángulo orientado: su normal mira hacia «ref»
function tri(A, a, b, c, ref) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const ok = n[0] * ref[0] + n[1] * ref[1] + n[2] * ref[2] >= 0; const q = ok ? [a, b, c] : [a, c, b]; for (const p of q) { A.P.push(...p); A.B.push(0); A.T.push(p[1]); } }
// sólido de revolución a partir de un perfil [[r, y], ...]; las caras miran hacia fuera y hacia arriba
function torno(A, prof, n = 72, c = [0, 0, 0], arriba = 0.6) { for (let k = 0; k + 1 < prof.length; k++) { const [r0, y0] = prof[k], [r1, y1] = prof[k + 1];
  for (let i = 0; i < n; i++) { const a0 = i / n * 2 * Math.PI, a1 = (i + 1) / n * 2 * Math.PI, P = (r, y, a) => [c[0] + Math.cos(a) * r, c[1] + y, c[2] + Math.sin(a) * r];
    const am = (a0 + a1) / 2, ref = [Math.cos(am), arriba, Math.sin(am)]; const p00 = P(r0, y0, a0), p01 = P(r0, y0, a1), p10 = P(r1, y1, a0), p11 = P(r1, y1, a1); tri(A, p00, p10, p11, ref); tri(A, p00, p11, p01, ref); } } }
export async function init() {
  await Promise.all([document.fonts.load("24px SM"), document.fonts.load("700 44px SG")]);
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.setClearColor(PAPER); $('stage').appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 60000);
  const M = (c, roof) => fillMat(c, { hatch: 0, side: 0.94, shade: 0.84, roof: roof ?? c, windows: 0 });
  const whiteM = M('#F6F5F1', '#EFE9E0'), copperM = M('#E9B9A0', '#E2A78C'), groundM = M('#ECE6DA', '#E8E2D3'), pinkFlat = fillMat(PINK, { hatch: 0, side: 1, shade: 1, roof: PINK, windows: 0, double: true });
  const G = {}; const grp = (n) => { const g = new THREE.Group(); scene.add(g); G[n] = g; return g; };
  const addL = (g, pos, mat, ro = 3) => { const l = segs(pos, mat, ro); l.frustumCulled = false; g.add(l); return l; };
  // montaña: meseta en la cima (y = 0) y laderas hacia abajo
  { const A = mk(); torno(A, [[520, -190], [380, -140], [240, -80], [120, -26], [70, -6], [52, 0], [0, 0]], 96, [0, 0, 0], 3); grp('monte').add(mesh(A, groundM));
    const L = []; for (const [r, y] of [[120, -26], [240, -80], [380, -140]]) for (let i = 0; i < 96; i++) { const a0 = i / 96 * 2 * Math.PI, a1 = (i + 1) / 96 * 2 * Math.PI; L.push(Math.cos(a0) * r, y + 0.3, Math.sin(a0) * r, Math.cos(a1) * r, y + 0.3, Math.sin(a1) * r); } addL(G.monte, L, lineMat('#C9C1B0', 1.4), 1); }
  // platillo: tambor, vuelo inferior, borde y cúpula
  const base = [[0, 0], [18, 0], [18, 6], [30, 12], [30, 15]];
  { const A = mk(); torno(A, [...base, [24, 19], [16, 22], [8, 23.5], [0, 24]]); grp('platillo').add(mesh(A, whiteM)); }
  { const A = mk(); torno(A, base); grp('platilloBase').add(mesh(A, whiteM)); const B = mk(); torno(B, [[30, 15], [24, 19], [16, 22], [8, 23.5], [0, 24]]); grp('cobre').add(mesh(B, copperM)); }
  { const A = mk(); torno(A, [...base, [24, 19], [16, 22], [11, 23]]); grp('ruina').add(mesh(A, whiteM)); }
  { const A = mk(); torno(A, [[27, 14.4], [20, 14.4]], 72, [0, 0, 0], 1); grp('mosaico').add(mesh(A, pinkFlat)); const L = []; for (const r of [20, 27]) for (let i = 0; i < 72; i++) { const a0 = i / 72 * 2 * Math.PI, a1 = (i + 1) / 72 * 2 * Math.PI; L.push(Math.cos(a0) * r, 14.6, Math.sin(a0) * r, Math.cos(a1) * r, 14.6, Math.sin(a1) * r); } addL(G.mosaico, L, lineMat(RED, 3), 4); }
  // torre de 70 m con dos estrellas de ~12 m y pasarela al platillo (la pasarela entra en la torre: sin caras coincidentes)
  const TX = 52, TZ = 0;
  { const A = mk(), E = []; prism([[TX - 2.5, TZ - 5], [TX + 2.5, TZ - 5], [TX + 2.5, TZ + 5], [TX - 2.5, TZ + 5]], 0, 70, 2.2, A.P, A.B, A.T, E, {}); prism([[30, -2], [TX - 1.5, -2], [TX - 1.5, 2], [30, 2]], 0, 4, 2.2, A.P, A.B, A.T, E, {}); grp('torre').add(mesh(A, whiteM)); }
  { const A = mk(); for (const sx of [-1, 1]) { const x = TX + sx * 3.1, cy = 60, R = 6, r = 2.4, pts = []; for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; pts.push([x, cy + Math.sin(a) * rr, TZ + Math.cos(a) * rr]); }
      for (let i = 0; i < 10; i++) tri(A, [x, cy, TZ], pts[i], pts[(i + 1) % 10], [sx, 0, 0]); } grp('estrellas').add(mesh(A, fillMat(RED, { hatch: 0, side: 1, shade: 1, roof: RED, windows: 0, double: true }))); }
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
  const poly = (pts, col, w, dash, op) => { if (op > 0.01) SV += `<polyline points="${pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}" fill="none" stroke="${col}" stroke-width="${w}" ${dash ? `stroke-dasharray="${dash}"` : ''} stroke-linecap="round" opacity="${op.toFixed(2)}"/>`; };
  const anillo = (r, y, col, w, dash, op, e = 1) => { const P = []; for (let i = 0; i <= Math.round(80 * e); i++) { const a = i / 80 * 2 * Math.PI; P.push(proj([Math.cos(a) * r, y, Math.sin(a) * r])); } if (P.length > 1) poly(P, col, w, dash, op); };
  const show = (...n) => { for (const k of Object.keys(G)) G[k].visible = n.includes(k); };
  const C = [20, 20, 0], TODO = ['monte', 'platillo', 'torre', 'estrellas'];
  const SC = [
    [0, 4.5, (u) => { show(...TODO); const k = ss(u); cam([26, 30, 0], lerp(-112, -96, k), lerp(10, 14, k), lerp(78, 70, k), 40); }],
    [4.5, 9, (u) => { show(...TODO); const k = ss(u); cam([26, 28, 0], lerp(-96, -40, k), lerp(14, 26, k), lerp(70, 82, k), 170); text(540, 1580, 'GUEORGUI STOILOV · 1974 – 1981', 'labr', 'middle', ss((u - 0.2) / 0.2)); text(540, 1620, 'VOLUMETRÍA ESQUEMÁTICA', 'labs', 'middle', ss((u - 0.2) / 0.2)); }],
    [9, 13.5, (u) => { show(...TODO); const k = ss(u); cam([0, -40, 0], lerp(30, 60, k), lerp(14, 18, k), lerp(240, 300, k), 140); text(540, 1580, 'CIMA DE BUZLUDZHA · BALCANES CENTRALES', 'labr', 'middle', ss((u - 0.2) / 0.2)); }],
    [13.5, 18, (u) => { show(...TODO); const k = ss(u); cam([TX, 45, 0], lerp(70, 95, k), lerp(6, 10, k), lerp(46, 40, k), 120); text(540, 1580, '70 m · ESTRELLAS DE UNOS 12 m', 'labr', 'middle', ss((u - 0.2) / 0.2)); }],
    [18, 22.5, (u) => { show('monte', 'platilloBase', 'torre', 'estrellas', 'mosaico'); cam([0, 14, 0], lerp(60, 90, ss(u)), 89.9, lerp(46, 40, ss(u)), 140); text(540, 1580, '937 m² DE MOSAICOS · MÁS DE 60 ARTISTAS', 'labr', 'middle', ss((u - 0.2) / 0.2)); }],
    [22.5, 27, (u) => { const k = ss(u); show('monte', 'platilloBase', 'torre', 'estrellas', ...(u < 0.5 ? ['cobre'] : ['ruina'])); cam(C, lerp(100, 130, k), lerp(26, 30, k), 64, 140); text(540, 1580, 'COBRE · MÁRMOL · METAL', 'labr', 'middle', ss((u - 0.3) / 0.2)); }],
    [27, 31.5, (u) => { show('monte', 'ruina', 'torre', 'estrellas', 'mosaico'); const k = ss(u); cam([0, 18, 0], lerp(130, 150, k), lerp(52, 60, k), lerp(50, 42, k), 140); anillo(11, 23, RED, 5, '', ss((u - 0.1) / 0.2)); text(540, 1580, 'SE PIERDE UNA QUINTA PARTE DE LOS MOSAICOS', 'labr', 'middle', ss((u - 0.3) / 0.2)); }],
    [31.5, 36, (u) => { show('monte', 'ruina', 'torre', 'estrellas'); const k = ss(u); cam(C, lerp(150, 175, k), lerp(24, 20, k), lerp(70, 64, k), 140); anillo(36, 1, RED, 4, '16 12', ss((u - 0.1) / 0.3), ss((u - 0.1) / 0.5)); text(540, 1580, 'BUZLUDZHA PROJECT FOUNDATION · 2015', 'labr', 'middle', ss((u - 0.2) / 0.2)); }],
    [36, 40.5, (u) => { show('monte', 'ruina', 'torre', 'estrellas'); const k = ss(u); cam([0, 0, 0], 90, lerp(3, 10, k), lerp(70, 140, k), 100); { const P = []; for (let i = -40; i <= 40; i++) { const r = i * 1.3, y = Math.abs(r) < 52 ? 9 * (1 - (r / 52) ** 2) : 0; P.push(proj([0, y + 0.3, r])); } poly(P, RED, 5, '14 10', ss((u - 0.05) / 0.2)); } const a = proj([0, 9, 0]), b = proj([0, 0, 0]); poly([[a[0] + 180, a[1]], [b[0] + 180, b[1]]], RED, 4, '', ss((u - 0.1) / 0.2)); text(b[0] + 200, (a[1] + b[1]) / 2 + 10, '−9 m', 'dim', 'start', ss((u - 0.15) / 0.2)); text(540, 1580, '1.441 m ANTES DE LA OBRA · 1.432 m DESPUÉS', 'labr', 'middle', ss((u - 0.3) / 0.2)); }],
  ];
  const END = SC[SC.length - 1][1];
  window.renderAt = (t) => { t = clamp(t, 0, END - 1e-4); SV = ''; for (const [a, b, fn] of SC) if (t >= a && t < b) { fn((t - a) / (b - a), t); break; } svg.innerHTML = SV; ink.render(scene, camera); };
  window.READY = true;
}
