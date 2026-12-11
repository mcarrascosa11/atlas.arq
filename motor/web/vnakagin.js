// 029 · Torre Cápsula Nakagin (Kisho Kurokawa, 1972; derribada en 2022). Entorno de OpenStreetMap en motor/web/v029.json (motor/scripts/v029_build.py).
// La torre no está en OSM: VOLUMETRÍA APROXIMADA y hecha aquí. Dos núcleos de hormigón (11 y 13 plantas) y 140 cápsulas de 2,5 × 2,5 × 4 m con ventana redonda de 1,3 m,
// voladas desde los núcleos en columnas (3 en la fachada a la calle, 2 detrás y 2 en el lado exterior), alternando medio nivel. 7 × 11 + 7 × 9 = 140.
// ?lang=en: rótulos en inglés (reel de prueba de Instagram).
import { THREE, W, H, PAPER, viewToWorld, fillMat, lineMat, segs, geomFrom, prism } from './lib.js';
import { makeInkPass } from './ink2.js';
const $ = (id) => document.getElementById(id);
const EN = new URLSearchParams(location.search).get('lang') === 'en';
const TX = (es, en) => EN ? en : es;
const INK = '#1A1B20', RED = '#E2401C', D2R = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, lerp = (a, b, u) => a + (b - a) * u;
const mk = () => ({ P: [], B: [], T: [] });
const mesh = (A, M) => { const m = new THREE.Mesh(geomFrom(A.P, A.B, A.T), M); m.frustumCulled = false; return m; };
const box = (x0, x1, z0, z1, y0, y1, M) => { const A = mk(); prism([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, y1, 0, A.P, A.B, A.T, [], {}); return mesh(A, M); };
function dashSeg(L, a, b, d, g) { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dx, dy, dz); let s = 0;
  while (s < len) { const e = Math.min(len, s + d); L.push(a[0] + dx * s / len, a[1] + dy * s / len, a[2] + dz * s / len, a[0] + dx * e / len, a[1] + dy * e / len, a[2] + dz * e / len); s = e + g; } }
// las 12 aristas de una caja (en coordenadas de cápsula: x ±1.25, y 0–2.5, z 0–4)
const CW = 2.5, CH = 2.5, CL = 4.0;
const BOXE = (() => { const v = []; for (const x of [-CW / 2, CW / 2]) for (const y of [0, CH]) for (const z of [0, CL]) v.push([x, y, z]); const e = [];
  for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) { let k = 0; for (let c = 0; c < 3; c++) if (v[i][c] !== v[j][c]) k++; if (k === 1) e.push([v[i], v[j]]); } return e; })();
export async function init() {
  await Promise.all([document.fonts.load("24px SM"), document.fonts.load("700 44px SG")]);
  const D = await (await fetch('v029.json')).json();
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.setClearColor(PAPER); $('stage').appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 4000);   // cámara a 1.500 m: con planos cercanos se evitan rayas por falta de precisión en los primeros planos
  const M = (c, o = {}) => fillMat(c, { hatch: 0, side: o.side ?? 0.93, shade: o.shade ?? 0.82, windows: 0 });
  const G = {}; const grp = (n, parent = scene) => { const g = new THREE.Group(); parent.add(g); G[n] = g; return g; };
  const addL = (g, pos, mat, ro = 3) => { if (!pos.length) return null; const l = segs(pos, mat, ro); l.frustumCulled = false; g.add(l); return l; };
  // ---- entorno: edificios de OSM (pálidos), calles y vías
  // cada edificio es un objeto: los que quedan entre la cámara y la torre se ocultan en cada fotograma (con cámara ortogonal taparían aunque estén lejos)
  const cityM = M('#F1EFE9', { side: 0.95, shade: 0.88 }), BLD = []; grp('ciudad');
  for (const b of D.B) { const A = mk(); prism(b.r, 0, b.h, 0, A.P, A.B, A.T, [], {}); const m = mesh(A, cityM); G.ciudad.add(m);
    const xs = b.r.map(p => p[0]), zs = b.r.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    BLD.push({ m, c: new THREE.Vector3((x0 + x1) / 2, b.h / 2, (z0 + z1) / 2), k: [x0, x1].flatMap(x => [z0, z1].flatMap(z => [0, b.h].map(y => new THREE.Vector3(x, y, z)))) }); }
  {
    const Lm = [], Ls = [], Lr = [];
    for (const r of D.R) { const y = r.b ? 6 : 0.08, L = ['primary', 'secondary', 'tertiary', 'trunk', 'motorway', 'primary_link', 'secondary_link'].includes(r.k) ? Lm : Ls;
      for (let i = 0; i < r.p.length - 1; i++) L.push(r.p[i][0], y, r.p[i][1], r.p[i + 1][0], y, r.p[i + 1][1]); }
    for (const r of D.RW) for (let i = 0; i < r.p.length - 1; i++) Lr.push(r.p[i][0], r.b ? 8 : 0.1, r.p[i][1], r.p[i + 1][0], r.b ? 8 : 0.1, r.p[i + 1][1]);
    grp('calles'); addL(G.calles, Lm, lineMat('#8E897E', 1.8), 2); addL(G.calles, Ls, lineMat('#B9B3A7', 1.1), 2); addL(G.calles, Lr, lineMat('#8E897E', 1.4), 2); }
  // ---- la torre, en sus ejes: x a lo largo de la calle, z hacia la calle
  const torre = grp('torre'); const TW = D.tower; torre.position.set(TW.o[0], 0, TW.o[1]); torre.rotation.y = Math.atan2(TW.n[0], TW.n[1]); torre.updateMatrixWorld();
  const W2 = (p) => new THREE.Vector3(p[0], p[1], p[2]).applyMatrix4(torre.matrixWorld);
  const coreM = M('#D8D4CA'), baseM = M('#CCC8BD'), capM = M('#F5F4EF', { side: 0.92, shade: 0.8 }), capR = M('#F2B7A3', { side: 0.92, shade: 0.8 });
  const CORE = { A: { c: [-5.1, -0.6], n: 11, top: 39.6, sign: -1 }, B: { c: [5.1, 0.6], n: 9, top: 34.2, sign: 1 } };
  const CX = 4.1, CZ = 2.8, Y0 = 6.3, PH = 2.7, GAP = 0.06;
  const nucleos = grp('nucleos', torre);
  for (const k of ['A', 'B']) { const { c, top } = CORE[k]; nucleos.add(box(c[0] - CX, c[0] + CX, c[1] - CZ, c[1] + CZ, 0, top, coreM)); nucleos.add(box(c[0] - 2.2, c[0] + 2.2, c[1] - 1.8, c[1] + 1.8, top, top + 2.6, coreM)); }
  nucleos.add(box(-1.0, 1.0, -1.6, 1.6, 0, 34.2, coreM));                                   // paso entre núcleos
  nucleos.add(box(-9.6, 9.6, -3.4, 3.4, 0, 5.6, baseM));                                    // planta baja y primera
  // cápsulas: una geometría compartida; cada una es un grupo (caja + ojo de buey + su contorno) colocado en su sitio
  const capG = (() => { const A = mk(); prism([[-CW / 2, 0], [CW / 2, 0], [CW / 2, CL], [-CW / 2, CL]], 0, CH, 0, A.P, A.B, A.T, [], {}); return geomFrom(A.P, A.B, A.T); })();
  const RW = 0.65, NS = 36;
  const discG = (() => { const p = []; for (let i = 0; i < NS; i++) { const a = i / NS * 2 * Math.PI, b = (i + 1) / NS * 2 * Math.PI; p.push(0, CH / 2, CL + 0.015, Math.cos(b) * RW, CH / 2 + Math.sin(b) * RW, CL + 0.015, Math.cos(a) * RW, CH / 2 + Math.sin(a) * RW, CL + 0.015); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g; })();
  const ring = (r, z) => { const L = []; for (let i = 0; i < NS; i++) { const a = i / NS * 2 * Math.PI, b = (i + 1) / NS * 2 * Math.PI; L.push(Math.cos(a) * r, CH / 2 + Math.sin(a) * r, z, Math.cos(b) * r, CH / 2 + Math.sin(b) * r, z); } return L; };
  const glassM = new THREE.MeshBasicMaterial({ color: '#C9D1D2', side: THREE.DoubleSide }), ringM = lineMat(INK, 1.6), dashM = lineMat(RED, 2.2), ghostM = lineMat('#A9A397', 1.2);
  const RINGP = ring(RW, CL + 0.03);
  const CAPS = []; const caps = grp('caps', torre);
  for (const k of ['A', 'B']) { const { c, n, sign } = CORE[k];
    const cols = [];
    [-2.75, 0, 2.75].forEach((o, i) => cols.push({ p: [c[0] + o, c[1] + CZ + GAP], r: 0, st: i % 2 }));                 // fachada a la calle
    [-1.4, 1.4].forEach((o, i) => cols.push({ p: [c[0] + o, c[1] - CZ - GAP], r: Math.PI, st: (i + 1) % 2 }));          // detrás
    [-1.4, 1.4].forEach((o, i) => cols.push({ p: [c[0] + sign * (CX + GAP), c[1] + o], r: sign * Math.PI / 2, st: i % 2 }));   // lado exterior
    cols.forEach((col, ci) => { for (let l = 0; l < n; l++) {
      const g = new THREE.Group(), m = new THREE.Mesh(capG, capM), d = new THREE.Mesh(discG, glassM); m.frustumCulled = d.frustumCulled = false; d.userData.noInk = true; g.add(m, d); addL(g, RINGP, ringM, 4);
      const y = Y0 + l * PH + col.st * PH / 2; g.position.set(col.p[0], y, col.p[1]); g.rotation.y = col.r; caps.add(g);
      CAPS.push({ g, m, k, ci, l, y, home: g.position.clone(), rot: col.r, dir: new THREE.Vector3(Math.sin(col.r), 0, Math.cos(col.r)) }); } }); }
  CAPS.forEach((c, i) => c.i = i);
  const rank = [...CAPS].sort((a, b) => a.y - b.y || a.k.localeCompare(b.k) || a.ci - b.ci); rank.forEach((c, i) => c.up = i);   // orden de montaje (de abajo arriba)
  const HERO = CAPS.find(c => c.k === 'A' && c.ci === 1 && c.l === 5);                         // la cápsula que se saca para enseñarla
  const SWAP = CAPS.filter(c => (c.i * 37) % 140 < 13 && c !== HERO);                          // las que se cambiarían (esquema)
  // contornos rojos discontinuos de las cápsulas nuevas (una caja por cápsula a cambiar)
  const BOXD = []; for (const [a, b] of BOXE) dashSeg(BOXD, a, b, 0.45, 0.3);
  for (const c of SWAP) { const g = new THREE.Group(); addL(g, BOXD, dashM, 5); g.position.copy(c.home); g.rotation.y = c.rot; caps.add(g); c.nueva = g; }
  // ---- el remate: las 140 en una retícula (esquema), 23 salvadas
  const GRID = []; { const nc = 14, nr = 10, sx = 2.9, sz = 4.4; for (let r = 0; r < nr; r++) for (let q = 0; q < nc; q++) GRID.push([(q - (nc - 1) / 2) * sx, 0, (r - (nr - 1) / 2) * sz - CL / 2]); }
  const SAVED = new Set([3, 9, 16, 22, 30, 37, 41, 48, 55, 59, 66, 72, 77, 84, 90, 97, 101, 108, 115, 121, 126, 133, 138]);   // 23, repartidas (esquema, no son posiciones reales)
  const KURO = 59;
  { const L = []; GRID.forEach((p, i) => { if (SAVED.has(i)) return; const R = [[-CW / 2, 0], [CW / 2, 0], [CW / 2, CL], [-CW / 2, CL]];
      for (let j = 0; j < 4; j++) dashSeg(L, [p[0] + R[j][0], 0.05, p[2] + R[j][1]], [p[0] + R[(j + 1) % 4][0], 0.05, p[2] + R[(j + 1) % 4][1]], 0.55, 0.35); });
    grp('perdidas', torre); addL(G.perdidas, L, ghostM, 3); }
  const footL = []; { const R = [[-13.4, -7.6], [13.4, -7.6], [13.4, 7.6], [-13.4, 7.6]]; for (let i = 0; i < 4; i++) dashSeg(footL, [R[i][0], 0.3, R[i][1]], [R[(i + 1) % 4][0], 0.3, R[(i + 1) % 4][1]], 1.4, 0.9); grp('solar', torre); addL(G.solar, footL, lineMat(RED, 2.6), 4); }
  const ink = makeInkPass(renderer, W, H);
  const proj = (p) => { const v = p.clone ? p.clone().project(camera) : new THREE.Vector3(...p).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
  const projT = (p) => proj(W2(p));
  function cam(tg, az, el, z, dy = 0) {
    camera.left = -z * W / H; camera.right = z * W / H; camera.top = z; camera.bottom = -z; const d = 1500; az *= D2R; el *= D2R;
    camera.position.set(tg.x + Math.sin(az) * Math.cos(el) * d, tg.y + Math.sin(el) * d, tg.z + Math.cos(az) * Math.cos(el) * d);
    camera.up.set(0, 1, 0); camera.lookAt(tg.x, tg.y, tg.z); camera.updateMatrixWorld();
    camera.position.addScaledVector(new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1), dy * 2 * z / H);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(); viewToWorld.value.setFromMatrix4(camera.matrixWorld);
  }
  const AZ0 = Math.atan2(TW.n[0], TW.n[1]) / D2R;                                            // de frente a la fachada de la calle
  // ocultar los edificios que tapan la torre: delante de ella (hacia la cámara) y solapados en pantalla con su caja (ampliada)
  const TBOX = [-13.6, 13.6].flatMap(x => [-7.8, 7.8].flatMap(z => [0, 44].map(y => W2([x, y, z]))));
  function despeja(extra = 40, hmax = 44) {
    const dir = new THREE.Vector3(); camera.getWorldDirection(dir); const T = W2([0, 20, 0]);
    let a = [1e9, 1e9, -1e9, -1e9]; for (const p of TBOX) { const q = proj(new THREE.Vector3(p.x, Math.min(p.y, hmax), p.z)); a = [Math.min(a[0], q[0]), Math.min(a[1], q[1]), Math.max(a[2], q[0]), Math.max(a[3], q[1])]; }
    a = [a[0] - extra, a[1] - extra, a[2] + extra, a[3] + extra];
    for (const b of BLD) { const front = b.c.clone().sub(T).dot(dir) < 0; if (!front) { b.m.visible = true; continue; }
      let r = [1e9, 1e9, -1e9, -1e9]; for (const p of b.k) { const q = proj(p); r = [Math.min(r[0], q[0]), Math.min(r[1], q[1]), Math.max(r[2], q[0]), Math.max(r[3], q[1])]; }
      b.m.visible = !(r[0] < a[2] && r[2] > a[0] && r[1] < a[3] && r[3] > a[1]); } }
  const svg = $('ov'); let SV = '';
  const text = (x, y, s, cls = 'lab', anchor = 'middle', op = 1) => { if (op > 0.01) SV += `<text class="${cls}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" opacity="${op.toFixed(2)}">${s}</text>`; };
  const grande = (x, y, s, op = 1, size = 150, col = RED) => { if (op > 0.01) SV += `<text class="dim" style="font-size:${size}px;stroke-width:14px;fill:${col}" x="${x}" y="${y}" text-anchor="middle" opacity="${op.toFixed(2)}">${s}</text>`; };
  const dot = (p, r, col, op = 1) => { if (op > 0.01) SV += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r.toFixed(1)}" fill="${col}" stroke="#F2F1EC" stroke-width="2.5" opacity="${op.toFixed(2)}"/>`; };
  const line2 = (a, b, col, w, op = 1, dsh = '') => { if (op > 0.01) SV += `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${col}" stroke-width="${w}" ${dsh ? `stroke-dasharray="${dsh}"` : ''} opacity="${op.toFixed(2)}"/>`; };
  const cota = (a, b, s, off, op) => { if (op < 0.01) return; const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L * off, ny = dx / L * off; const A = [a[0] + nx, a[1] + ny], B = [b[0] + nx, b[1] + ny];
    line2(a, A, RED, 1.5, op * 0.7); line2(b, B, RED, 1.5, op * 0.7); line2(A, B, RED, 2.5, op); for (const P of [A, B]) line2([P[0] - 7, P[1] + 7], [P[0] + 7, P[1] - 7], RED, 2.5, op);
    text((A[0] + B[0]) / 2 + nx * 0.9, (A[1] + B[1]) / 2 + ny * 0.9 + 9, s, 'labr', 'middle', op); };
  const show = (...n) => { for (const k of Object.keys(G)) G[k].visible = n.includes(k); G.torre.visible = true; };
  const reset = () => { for (const c of CAPS) { c.g.visible = true; c.g.position.copy(c.home); c.g.rotation.y = c.rot; c.g.scale.setScalar(1); c.m.material = capM; if (c.nueva) c.nueva.visible = false; }
    G.nucleos.visible = true; G.nucleos.scale.y = 1; capM.uniforms.uColor.value.set('#F5F4EF'); };
  const C0 = W2([0, 21, 0]);
  const SC = [
    // 0 · gancho: la torre entera con sus 140 cápsulas desde el primer fotograma
    [0, 4, (u) => { show('ciudad', 'calles', 'nucleos', 'caps'); const k = ss(u); cam(C0, AZ0 - 28 + 22 * k, lerp(12, 15, k), lerp(47, 45, k), 60); despeja(); }],
    // 1 · la idea: suben los núcleos y se enchufan las cápsulas, de abajo arriba
    [4, 8, (u) => { show('ciudad', 'calles', 'nucleos', 'caps'); const k = ss(u); cam(W2([0, 18, 0]), AZ0 + 35 - 15 * k, lerp(24, 20, k), lerp(60, 52, k), -40); despeja();
      G.nucleos.scale.y = Math.max(0.001, ss(u / 0.3));
      for (const c of CAPS) { const a = clamp((u - 0.28 - c.up / 140 * 0.6) / 0.08); c.g.visible = a > 0; c.g.position.copy(c.home).addScaledVector(c.dir, 7 * (1 - ss(a))); }
      text(540, 1420, 'KISHO KUROKAWA · 1972', 'labr', 'middle', ss((u - 0.1) / 0.15)); text(540, 1465, TX('2 NÚCLEOS DE HORMIGÓN · 140 CÁPSULAS', '2 CONCRETE CORES · 140 CAPSULES'), 'lab', 'middle', ss((u - 0.3) / 0.15));
      text(540, 1505, TX('VOLUMETRÍA APROXIMADA', 'APPROXIMATE MASSING'), 'labs', 'middle', ss((u - 0.4) / 0.15)); }],
    // 2 · la cápsula: se saca una y se ven sus medidas, la ventana y los 4 pernos
    [8, 12, (u) => { show('ciudad', 'calles', 'nucleos', 'caps'); const k = ss(u), o = ss((u - 0.06) / 0.3); const pos = HERO.home.clone().addScaledVector(HERO.dir, 2.4 * o); HERO.g.position.copy(pos); HERO.m.material = capR;
      const at = (p0) => (x, y, z) => [p0.x + Math.cos(HERO.rot) * x + Math.sin(HERO.rot) * z, p0.y + y, p0.z - Math.sin(HERO.rot) * x + Math.cos(HERO.rot) * z], loc = at(pos), base = at(HERO.home);
      cam(W2(loc(0, 1.25, 1.6)), AZ0 + lerp(50, 36, k), lerp(17, 22, k), lerp(9.8, 9.0, k), 20); despeja(400);
      const f = ss((u - 0.38) / 0.12), g = ss((u - 0.5) / 0.12), h = ss((u - 0.62) / 0.12);
      cota(projT(loc(-1.25, 0, 4)), projT(loc(1.25, 0, 4)), '2,5 M', 34, f); cota(projT(loc(1.25, 0, 4)), projT(loc(1.25, 0, 0)), '4 M', 34, f);
      const wc = projT(loc(0, 1.25 + 0.65, 4)); line2(wc, [wc[0] - 30, wc[1] - 110], RED, 2, g); text(wc[0] - 34, wc[1] - 120, TX('VENTANA Ø 1,3 M', 'WINDOW Ø 1.3 M'), 'labr', 'end', g);
      const BO = [[-1.0, 0.25], [1.0, 0.25], [-1.0, 2.25], [1.0, 2.25]].map(([x, y]) => projT(loc(x, y, 0)));
      const BQ = [[-1.0, 0.25], [1.0, 0.25], [-1.0, 2.25], [1.0, 2.25]].map(([x, y]) => projT(base(x, y, -GAP)));
      BO.forEach((b, i) => { line2(BQ[i], b, RED, 1.8, h * 0.7, '6 5'); dot(BQ[i], 9, RED, h); });
      text(540, 1470, TX('4 PERNOS', '4 BOLTS'), 'dim', 'middle', h); }],
    // 3 · el plan: cada 25 años, fuera las viejas y dentro las nuevas
    [12, 16, (u) => { show('ciudad', 'calles', 'nucleos', 'caps'); const k = ss(u); cam(C0, AZ0 + lerp(18, 6, k), lerp(14, 17, k), lerp(52, 54, k), -80); despeja();
      SWAP.forEach((c, j) => { const a = ss((u - 0.06 - j * 0.012) / 0.25), b = ss((u - 0.42 - j * 0.012) / 0.25);
        c.g.position.copy(c.home).addScaledVector(c.dir, 9 * a); c.g.visible = a < 0.98; c.nueva.visible = b > 0; c.nueva.position.copy(c.home).addScaledVector(c.dir, 9 * (1 - b)); });
      grande(540, 1440, TX('CADA 25 AÑOS', 'EVERY 25 YEARS'), ss((u - 0.1) / 0.15), 110); text(540, 1500, TX('EN ROJO, LAS NUEVAS · ESQUEMA', 'IN RED, THE NEW ONES · DIAGRAM'), 'labs', 'middle', ss((u - 0.5) / 0.15)); }],
    // 4 · lo que pasó: pasan los años, las cápsulas envejecen y no se cambia ninguna
    [16, 20, (u) => { show('ciudad', 'calles', 'nucleos', 'caps'); const k = ss(u); cam(C0, AZ0 - lerp(12, 4, k), lerp(9, 12, k), lerp(52, 50, k), -80); despeja();
      capM.uniforms.uColor.value.set('#F5F4EF').lerp(new THREE.Color('#D5CCBB'), ss((u - 0.1) / 0.75));
      const yr = Math.round(lerp(1972, 2022, ss((u - 0.05) / 0.75))); grande(540, 1330, String(yr), 1, 100, INK);
      text(540, 1395, TX('CÁPSULAS CAMBIADAS', 'CAPSULES REPLACED'), 'lab', 'middle', ss((u - 0.1) / 0.15)); grande(540, 1545, '0', ss((u - 0.3) / 0.15), 150); }],
    // 5 · 2022: la demolición; se van las cápsulas de arriba abajo y caen los núcleos
    [20, 24, (u) => { show('ciudad', 'calles', 'nucleos', 'caps', 'solar'); const k = ss(u); cam(W2([0, 18, 0]), AZ0 + lerp(-20, 10, k), lerp(16, 22, k), lerp(50, 54, k), -60); despeja(40, 70);
      capM.uniforms.uColor.value.set('#D5CCBB');
      for (const c of CAPS) { const a = ss((u - 0.06 - (139 - c.up) / 140 * 0.55) / 0.08); c.g.position.copy(c.home); c.g.position.y += 26 * a; c.g.visible = a < 0.97; }
      G.nucleos.scale.y = Math.max(0.001, 1 - ss((u - 0.62) / 0.22)); G.solar.visible = u > 0.8;
      text(540, 1420, TX('ABRIL DE 2022', 'APRIL 2022'), 'labr', 'middle', ss((u - 0.05) / 0.15)); text(540, 1465, TX('EMPIEZA LA DEMOLICIÓN', 'DEMOLITION BEGINS'), 'lab', 'middle', ss((u - 0.15) / 0.15)); }],
    // 6 · el remate: de las 140, 23 salvadas (en blanco); la de Kurokawa, en el SFMOMA. Se mueve la primera mitad y se queda casi quieta
    [24, 29, (u) => { show('caps', 'perdidas'); G.nucleos.visible = false; const k = ss(u / 0.5), h = ss((u - 0.5) / 0.5);
      CAPS.forEach((c, i) => { c.g.visible = SAVED.has(i); c.g.position.set(...GRID[i]); c.g.rotation.y = 0; c.m.material = i === KURO ? capR : capM; });
      capM.uniforms.uColor.value.set('#F5F4EF');
      cam(W2([0, 0, -2]), AZ0 + lerp(-10, -2, k) + 1.0 * h, lerp(42, 50, k), lerp(47, 44, k) - 0.5 * h, -50);
      const q = projT([GRID[KURO][0], 2.5, GRID[KURO][2] + 2]); const o = ss((u - 0.3) / 0.12); line2(q, [q[0] + 60, q[1] - 110], RED, 2.5, o); text(q[0] + 66, q[1] - 118, 'KUROKAWA · SFMOMA', 'labr', 'start', o);
      grande(540, 1430, TX('23 DE 140', '23 OF 140'), ss((u - 0.06) / 0.12), 120); text(540, 1490, TX('LAS SALVADAS, EN BLANCO · ESQUEMA', 'SAVED ONES IN WHITE · DIAGRAM'), 'labs', 'middle', ss((u - 0.18) / 0.12)); }],
  ];
  const END = SC[SC.length - 1][1];
  window.renderAt = (t) => { t = clamp(t, 0, END - 1e-4); SV = ''; reset(); for (const [a, b, fn] of SC) if (t >= a && t < b) { fn((t - a) / (b - a), t); break; } svg.innerHTML = SV; ink.render(scene, camera); };
  window.READY = true;
}
