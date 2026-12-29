// 036 · Parc de la Villette (Bernard Tschumi, París): tres planos independientes —puntos, líneas y superficies— puestos uno encima de otro.
// Planta: OpenStreetMap (motor/web/v036.json, hecho por motor/scripts/v036_build.py) en los ejes de la trama. Las 26 folies están en su sitio y a su tamaño (cubo de 10,80 m);
// la forma de cada una es esquemática (el mismo cubo de 3 x 3 x 3 módulos de 3,60 m, vaciado de maneras distintas). El bermellón es SIEMPRE una folie.
// El paseo de los jardines es un trazado aproximado sobre los senderos actuales. x: columnas J L N P R; z: filas 1 a 9.
import { THREE, W, H, PAPER, LIGHT, viewToWorld, fillMat, lineMat, segs, geomFrom, prism } from './lib.js';
import { makeInkPass } from './ink2.js';
const $ = (id) => document.getElementById(id);
const RED = '#E2401C', INKC = '#1A1B20', D2R = Math.PI / 180, S = 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, lerp = (a, b, u) => a + (b - a) * u;
const rnd = (k) => { const s = Math.sin(k * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const EN = new URLSearchParams(location.search).get('lang') === 'en', TX = (es, en) => EN ? en : es;
export async function init() {
  await Promise.all([document.fonts.load("24px SM"), document.fonts.load("700 44px SG")]);
  const [B, D] = await Promise.all([fetch('v036t.json').then(r => r.json()).then(q => q.t), fetch('v036.json').then(r => r.json())]);
  LIGHT.set(0.35, 1.0, 0.75).normalize();
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.setClearColor(PAPER); $('stage').appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 8000), root = new THREE.Group(); root.scale.setScalar(S); scene.add(root);
  const M = (c, o = {}) => fillMat(c, { hatch: 0, side: o.side ?? 0.93, shade: o.shade ?? 0.84, top: o.top ?? 1 });
  const mP = M('#F6F4EE'), mSuelo = M('#F0EEE7'), mEdif = M('#F1EFE9', { side: 0.965, shade: 0.92 }), mHueco = M('#8E8D8A', { side: 1, shade: 0.9 }), mSombra = M('#DCD9CF'), mR = M(RED, { side: 0.92, shade: 0.82 }), mG = M('#C9C6BC'), mN = M('#34353C', { side: 1.12, shade: 0.9 }), mGris = M('#9B9A97'), mHoja = M('#E4E2D9', { side: 0.96, shade: 0.88 });
  const ROPA = ['#F8F6F1', '#DAD7CD', '#A8A69F', '#6F6E6C'].map(c => M(c)), mPelo = M('#3B3C42', { side: 1.1 }), mPiel = M('#F8F6F1', { shade: 0.9 });
  const mk = () => ({ P: [], B: [], T: [], E: [] });
  const caja = (A, x0, x1, y0, y1, z0, z1) => prism([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, y1, 0, A.P, A.B, A.T, A.E, {});
  const geo = (A) => geomFrom(A.P, A.B, A.T);
  const deBG = (g) => { const n = g.index ? g.toNonIndexed() : g, p = Array.from(n.attributes.position.array); return { P: p, B: new Array(p.length / 3).fill(0), T: new Array(p.length / 3).fill(0), E: [] }; };
  const une = (...L) => { const A = mk(); for (const q of L) for (const k of ['P', 'B', 'T']) for (const v of q[k]) A[k].push(v); return A; };
  const palo = (a, b, r0, r1, n = 14) => { const d = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), g = new THREE.CylinderGeometry(r1, r0, l, n); g.translate(0, l / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate(...a); return deBG(g); };
  const bola = (x, y, z, r, sx = 1, sy = 1, sz = 1) => { const g = new THREE.SphereGeometry(r, 18, 12); g.scale(sx, sy, sz); g.translate(x, y, z); return deBG(g); };
  const malla = (g, mat, padre) => { const m = new THREE.Mesh(g, mat); m.frustumCulled = false; padre.add(m); return m; };
  const grupo = (padre = root) => { const g = new THREE.Group(); padre.add(g); return g; };
  const disco = (R) => { const g = new THREE.CircleGeometry(R, 40); g.rotateX(-Math.PI / 2); return geomFrom(...Object.values(deBG(g)).slice(0, 3)); };
  // ---- personas: cuerpo, piernas, cabeza y pelo; sentadas, de pie, andando o tumbadas
  const cab = (y, z) => geo(bola(0, y, z, 0.12, 0.92, 1.12, 1)), pel = (y, z) => geo(bola(0, y + 0.035, z - 0.022, 0.128, 0.95, 1.02, 1));
  const PO = {}; { const br = (s, y, z, y2, z2, y3, z3) => une(palo([s * 0.20, y, z], [s * 0.25, y2, z2], 0.055, 0.045), palo([s * 0.25, y2, z2], [s * 0.13, y3, z3], 0.045, 0.036));
    const tor = (y0, y1, z0, z1) => { const g = new THREE.CylinderGeometry(0.205, 0.165, y1 - y0, 18); g.scale(1, 1, 0.62); g.translate(0, (y0 + y1) / 2, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + lerp(z0, z1, (p.getY(i) - y0) / (y1 - y0)));
      return une(deBG(g), bola(0, y1, z1, 0.205, 1, 0.42, 0.62), palo([0, y1 + 0.04, z1], [0, y1 + 0.15, z1 + 0.01], 0.055, 0.05)); };   // hombros redondeados y cuello
    PO.sen = { cuerpo: geo(une(tor(0.47, 1.06, -0.06, -0.09), br(1, 1.0, -0.09, 0.74, 0.0, 0.62, 0.26), br(-1, 1.0, -0.09, 0.74, 0.0, 0.62, 0.26))), pier: geo(une(...[-0.1, 0.1].flatMap(x => [palo([x, 0.52, -0.04], [x, 0.52, 0.40], 0.08, 0.07), palo([x, 0.52, 0.40], [x, 0.06, 0.42], 0.065, 0.05), palo([x, 0.05, 0.38], [x, 0.05, 0.56], 0.05, 0.045)]))), cab: cab(1.27, -0.08), pel: pel(1.27, -0.08) };
    PO.mov = { cuerpo: geo(une(tor(0.47, 1.05, -0.02, 0.03), br(1, 1.0, 0.03, 0.76, 0.16, 0.92, 0.32), br(-1, 1.0, 0.03, 0.76, 0.16, 0.90, 0.32), (() => { const A = mk(); caja(A, -0.04, 0.04, 0.88, 1.04, 0.32, 0.34); return A; })())), pier: PO.sen.pier, cab: cab(1.24, 0.07), pel: pel(1.24, 0.07) };
    PO.pie = { cuerpo: geo(une(tor(0.86, 1.45, 0, 0), br(1, 1.38, 0, 1.12, 0.01, 0.88, 0.05), br(-1, 1.38, 0, 1.12, 0.01, 0.88, 0.05))), pier: geo(une(...[-0.09, 0.09].flatMap(x => [palo([x, 0.05, 0], [x, 0.90, 0], 0.06, 0.09), palo([x, 0.05, -0.04], [x, 0.05, 0.15], 0.05, 0.045)]))), cab: cab(1.63, 0.01), pel: pel(1.63, 0.01) };
    PO.and = { cuerpo: geo(tor(0.86, 1.45, 0, 0.02)), cab: cab(1.63, 0.03), pel: pel(1.63, 0.03), p1: geo(une(palo([0, -0.83, 0], [0, 0.03, 0], 0.055, 0.09), palo([0, -0.83, -0.04], [0, -0.83, 0.15], 0.05, 0.045))), b1: geo(palo([0, -0.52, 0.03], [0, 0, 0], 0.038, 0.055)) };
    PO.baston = geo(une(palo([0.24, 0, 0.24], [0.15, 0.88, 0.09], 0.015, 0.015, 8), palo([0.15, 0.89, 0.03], [0.15, 0.89, 0.15], 0.02, 0.02, 8))); }
  const gP = grupo();
  const tono = (k) => [ROPA[Math.floor(rnd(k * 3 + 1) * 4)], ROPA[(Math.floor(rnd(k * 3 + 1) * 4) + 1 + Math.floor(rnd(k * 5 + 2) * 3)) % 4]];
  function persona(k, pose, esc = 1, padre = gP) { const g = grupo(padre); g.scale.setScalar(esc); const [a, b] = tono(k), q = PO[pose]; malla(q.cuerpo, a, g); malla(q.pier, b, g); malla(q.cab, mPiel, g); malla(q.pel, rnd(k * 7) < 0.25 ? mGris : mPelo, g); return g; }
  function andante(k, esc = 1) { const g = grupo(gP); g.scale.setScalar(esc); const [a, b] = tono(k), q = PO.and; malla(q.cuerpo, a, g); malla(q.cab, mPiel, g); malla(q.pel, rnd(k * 7) < 0.25 ? mGris : mPelo, g);
    const pi = [-0.09, 0.09].map(x => { const m = malla(q.p1, b, g); m.position.set(x, 0.88, 0); return m; }), br = [-0.235, 0.235].map(x => { const m = malla(q.b1, a, g); m.position.set(x, 1.38, 0.01); return m; });
    return { g, paso: (f) => { const s = Math.sin(f) * 0.5; pi[0].rotation.x = s; pi[1].rotation.x = -s; br[0].rotation.x = -s * 0.8; br[1].rotation.x = s * 0.8; g.position.y = 0.03 * Math.abs(Math.cos(f)); } }; }
  // ruta: puntos [x, z]; devuelve posición y rumbo a la distancia d
  const ruta = (R, d) => { for (let i = 0; i < R.length - 1; i++) { const l = Math.hypot(R[i + 1][0] - R[i][0], R[i + 1][1] - R[i][1]); if (d <= l || i === R.length - 2) { const u = Math.min(1, d / l); return { x: lerp(R[i][0], R[i + 1][0], u), z: lerp(R[i][1], R[i + 1][1], u), r: Math.atan2(R[i + 1][0] - R[i][0], R[i + 1][1] - R[i][1]), fin: d > l }; } d -= l; } };
  const mCiudad = M('#ECEAE2', { side: 0.95 }), mParque = M('#F3F1EA', { side: 0.95 }), mPrad = M('#D2CFC3', { side: 0.93, shade: 0.9 }), mCesp = M('#E3E0D5', { side: 0.95, shade: 0.92 }), mJar = M('#EAE7DD', { side: 0.96 }), mAgua = M('#BFBEB8', { side: 0.9 }), mCam = M('#FBFAF5', { side: 0.9, shade: 0.85 }), mGal = M('#A8A69F', { side: 0.95, shade: 0.88 }), mCont = M('#DFDCD2', { side: 0.96, shade: 0.9 }), mPas = M('#6F6E6C');
  // ---- piezas: polígono extruido (sin juntas), cinta que sigue un camino y cubo de 3 x 3 x 3 módulos
  const poli = (r, h, y0 = 0) => { const [ext, ag] = r, sh = new THREE.Shape(ext.map(([x, z]) => new THREE.Vector2(x, -z))); for (const q of ag) sh.holes.push(new THREE.Path(q.map(([x, z]) => new THREE.Vector2(x, -z)))); const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, y0, 0); return deBG(g); };
  const conj = (L, h, y0 = 0) => geo(une(...L.map(r => poli(r, typeof h === 'function' ? h(r) : h, y0))));
  const cinta = (P, w, y0, y1, onda = null) => { const A = mk(), n = P.length, N = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l * w / 2, (b[0] - a[0]) / l * w / 2]; });
    const q = (a, b, c, d) => { for (const p of [a, b, c, a, c, d]) { A.P.push(...p); A.B.push(0); A.T.push(0); } }; let s = 0;
    for (let i = 0; i < n - 1; i++) { const a = P[i], b = P[i + 1], na = N[i], nb = N[i + 1], s1 = s + Math.hypot(b[0] - a[0], b[1] - a[1]), o0 = onda ? onda(s) : 0, o1 = onda ? onda(s1) : 0; s = s1;
      const l0 = [a[0] - na[0], y1 + o0, a[1] - na[1]], r0 = [a[0] + na[0], y1 + o0, a[1] + na[1]], l1 = [b[0] - nb[0], y1 + o1, b[1] - nb[1]], r1 = [b[0] + nb[0], y1 + o1, b[1] + nb[1]], B_ = (p, o) => [p[0], y0 + (onda ? o : 0), p[2]];
      q(l0, r0, r1, l1); q(r0, B_(r0, o0), B_(r1, o1), r1); q(B_(l0, o0), l0, l1, B_(l1, o1)); if (onda) q(B_(r0, o0), B_(l0, o0), B_(l1, o1), B_(r1, o1)); } return geo(A); };
  const densa = (P, d) => { const o = []; for (let i = 0; i < P.length - 1; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]), n = Math.max(1, Math.round(l / d)); for (let k = 0; k < n; k++) o.push([lerp(P[i][0], P[i + 1][0], k / n), lerp(P[i][1], P[i + 1][1], k / n)]); } o.push(P[P.length - 1]); return o; };
  const traza = (m, u) => { const g = m.geometry, n = g.attributes.position.count; g.setDrawRange(0, Math.max(0, Math.floor(clamp(u) * n / 3 / 2) * 6)); m.visible = u > 0.002; };
  const MO = 3.6, cel = (A, i, j, k, e = -0.012) => caja(A, (i - 1.5) * MO + e, (i - 0.5) * MO - e, j * MO + e, (j + 1) * MO - e, (k - 1.5) * MO + e, (k - 0.5) * MO - e);
  const jaula = (A, r = 0.24, fino = false) => { const b = 1.5 * MO, h = 3 * MO, v = [-b, b], t = fino ? [-b, -MO / 2, MO / 2, b] : v; for (const x of t) for (const z of t) if (Math.abs(x) === b || Math.abs(z) === b) caja(A, x - r, x + r, 0, h, z - r, z + r); for (const y of fino ? [MO, 2 * MO, h] : [h]) for (const s of v) { caja(A, -b, b, y - r, y + r, s - r, s + r); caja(A, s - r, s + r, y - r, y + r, -b, b); } };
  const cil = (x, z, r, y0, y1) => palo([x, y0, z], [x, y1, z], r, r, 32), rampa = (z0, z1, x0, x1, y0, y1) => { const A = mk(), t = 0.5, q = (a, b, c, d) => { for (const p of [a, b, c, a, c, d]) { A.P.push(...p); A.B.push(0); A.T.push(0); } }; const a = [x0, y0, z0], b = [x1, y0, z0], c = [x1, y1, z1], d = [x0, y1, z1], dn = (p) => [p[0], p[1] - t, p[2]]; q(a, d, c, b); q(b, c, dn(c), dn(b)); q(a, dn(a), dn(d), d); q(dn(a), dn(b), dn(c), dn(d)); q(d, dn(d), dn(c), c); q(a, b, dn(b), dn(a)); return A; };
  // variaciones: celdas macizas (i, j, k = columna, planta, fondo) y piezas añadidas; la jaula del cubo completo queda siempre
  const TODO = []; for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) for (let i = 0; i < 3; i++) TODO.push([i, j, k]);
  const VAR = [
    { c: ([i, j, k]) => !(i === 2 && k === 2 && j > 0) && !(j === 0 && i === 1) },
    { c: ([i, j, k]) => i === 0 || (j === 2 && k < 2), x: () => rampa(5.4, -5.4, 1.8, 5.4, 0.5, 3.8) },
    { c: ([i, j, k]) => j === 0 ? k === 0 : j === 1 ? k < 2 : true },
    { c: ([i, j, k]) => (i === 1 && k === 1) || (j === 1 && k === 1), x: () => cil(5.4, 5.4, 3.2, 0, 7.2) },
    { c: ([i, j, k]) => i + k < 3 - j },
    { c: ([i, j, k]) => k === 0 || (j === 2 && i !== 1), x: () => cil(-3.6, 3.6, 1.6, 0, 12.6) },
    { c: ([i, j, k]) => (i !== 1 && k !== 1) || j === 2 },
    { c: ([i, j, k]) => i === 0 && k < 2 || i === 2 && k > 0, x: () => rampa(-5.4, 5.4, -1.8, 1.8, 3.9, 7.4) },
    { c: ([i, j, k]) => j < 1 || (i === 0 && k === 0), x: () => cil(3.6, 0, 2.9, 3.6, 10.8) } ];
  const PASA = { c: ([i, j, k]) => i !== 1 || j === 2 };                                      // R4 y R5: la pasarela las cruza por el centro, a la altura de la primera planta
  const folieG = (v, fino) => { const A = mk(); jaula(A, 0.24, fino); for (const q of TODO) if (v.c(q)) cel(A, ...q); return geo(v.x ? une(A, v.x()) : A); };
  const VG = VAR.map(v => folieG(v)), PG = folieG(PASA);
  // ---- PUNTOS
  const gPun = grupo(), HERO = 'P6', FO = D.folies.map(([k, x, z], i) => { const g = grupo(gPun); g.position.set(x, 0, z); const p = k === 'R4' || k === 'R5'; g.rotation.y = p ? 0 : [0, 1, 2, 3][(i * 7) % 4] * Math.PI / 2; malla(p ? PG : VG[(i * 5 + 2) % 9], mR, g); return { k, g, x, z, lam: x > 0 && x < 560 && z > 420 && z < 980 }; });
  const PF = Object.fromEntries(FO.map(f => [f.k, f])), H0 = PF[HERO];
  const lin = (l, c, w, padre) => { const a = segs(l, lineMat(c, w), 2); a.frustumCulled = false; padre.add(a); return a; };
  const gTr = grupo(gPun); { const l = []; const dis = (x0, z0, x1, z1) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 12); for (let i = 0; i < n; i++) { const a = i / n, b = (i + 0.55) / n; l.push(lerp(x0, x1, a), 0.2, lerp(z0, z1, a), lerp(x0, x1, b), 0.2, lerp(z0, z1, b)); } }; const P = D.paso; for (let i = 0; i < 5; i++) dis(i * P, 0.5 * P, i * P, 9.5 * P); for (let j = 1; j < 10; j++) dis(-0.5 * P, j * P, 4.5 * P, j * P); lin(l, '#8C897F', 2, gTr); }
  // el cubo que se vacía (en el sitio de la folie P6)
  const gH = grupo(gPun); gH.position.set(H0.x, 0, H0.z); { const A = mk(); jaula(A, 0.16, true); malla(geo(A), mR, gH); } const CE = TODO.map(q => { const g = grupo(gH); g.position.set((q[0] - 1) * MO, (q[1] + 0.5) * MO, (q[2] - 1) * MO); const A = mk(); const h = MO / 2 + 0.012; caja(A, -h, h, -h, h, -h, h); malla(geo(A), mR, g); return { q, g }; });
  const EX = VAR.map(v => v.x ? malla(geo(v.x()), mR, gH) : null), SEC = [null, 0, 3, 1, 7];                     // null = cubo entero
  const GE = Array.from({ length: 9 }, (_, i) => { const a = andante(700 + i); return { a, r: 9.5 + 5 * rnd(i + 3), w: (i % 2 ? 1 : -1) * (0.10 + 0.05 * rnd(i + 9)), f: i * 0.7 }; });
  // ---- LÍNEAS
  const onda = (s) => 0.55 * Math.sin(s * 2 * Math.PI / 21), aGeo = (() => { const g = new THREE.IcosahedronGeometry(3.1, 2); g.scale(1, 1.05, 1); g.translate(0, 6.4, 0); return une(deBG(g), palo([0, 0, 0], [0, 4, 0], 0.35, 0.3, 6)); })();
  const arboles = (L, padre) => { const A = mk(); for (const [x, z] of L) { for (let i = 0; i < aGeo.P.length; i += 3) A.P.push(aGeo.P[i] + x, aGeo.P[i + 1], aGeo.P[i + 2] + z); for (const v of aGeo.B) { A.B.push(0); A.T.push(0); } } return malla(geo(A), mHoja, padre); };
  const lineas = (padre, q, conArb = true) => { const R = {}; R.gal = q.gal.map(P => malla(cinta(densa(P, 2.6), 6, 4.4, 5.2, onda), mGal, padre)); R.circ = q.circ.map(P => malla(cinta(densa(P, 6), 7, 0, 0.9), mCam, padre)); R.diag = q.diag.map(P => malla(cinta(densa(P, 6), 7, 0, 0.9), mCam, padre)); R.paseo = q.paseo.map(P => malla(cinta(P, 5, 0, 1.2), mCam, padre)); if (conArb) R.arb = arboles(q.arb, padre); return R; };
  const gLin = grupo(), LI = lineas(gLin, { gal: [D.galE, D.galN], circ: D.circ, diag: D.diag, paseo: [D.paseo], arb: D.arb });
  // ---- SUPERFICIES
  const gSup = grupo(), SU = { circ: malla(conj(D.circulo, 0.8), mPrad, gSup), tri: malla(conj(D.triangulo, 0.8), mPrad, gSup), ces: malla(conj(D.cesped, 0.5), mCesp, gSup), jar: malla(conj(D.jardin, 0.4), mJar, gSup) };
  const gCo = grupo(); { const l = []; for (const [ext] of D.parque) for (let i = 0; i < ext.length; i++) { const a = ext[i], b = ext[(i + 1) % ext.length]; l.push(a[0], 0.1, a[1], b[0], 0.1, b[1]); } lin(l, '#B9B6AC', 2, gCo); }
  // ---- lo que ya había: ciudad, canales y edificios grandes
  const gBa = grupo(); { const A = mk(); caja(A, -2500, 3000, -4, -0.6, -2500, 3500); malla(geo(A), mCiudad, gBa); malla(conj(D.parque, 0.4, -0.6), mParque, gBa); } const AG = malla(conj(D.agua, 0.4, -0.35), mAgua, gBa); AG.position.y = 0;
  const ED = malla(conj(D.edif, r => r[2]), mEdif, gBa), CO = malla(conj(D.cont, r => r[2]), mCont, gBa), GEO = malla(geo(bola(D.geode[0], 18, D.geode[1], 18)), mGal, gBa);
  CO.userData.noInk = true;
  // la pasarela que cruza el canal por dentro de R4 y R5
  const PAS = [[479.5, 470], [479.5, 484], [477, 510], [475, 545], [475, 575], [477.5, 592], [479.5, 604], [479.5, 622]], gPa = grupo(), PM = malla(cinta(densa(PAS, 3), 3.4, 3.1, 3.7), mCam, gPa); { const A = []; for (const e of [-1, 1]) A.push(cinta(densa(PAS, 3).map(([x, z]) => [x + e * 1.7, z]), 0.16, 4.5, 4.65)); A.forEach(g => malla(g, mPas, gPa)); const C = mk(); for (const z of [520, 548, 588, 620]) { const x = ruta(PAS, z - 470).x; caja(C, x - 0.35, x + 0.35, -0.5, 3.2, z - 0.35, z + 0.35); } malla(geo(C), mPas, gPa); }
  const PE = Array.from({ length: 12 }, (_, i) => ({ a: andante(800 + i), d: i * 11.7, v: (i % 3 ? 1 : -1) * (1.2 + 0.4 * rnd(i)), e: 1.1 * (rnd(i + 5) - 0.5) }));
  // ---- las tres láminas del arranque: un cuadrado de 560 m recortado en el centro del parque
  const gA = grupo(), aS = grupo(gA), aL = grupo(gA), aP = grupo(gA); { const q = D.lam; malla(conj(q.agua, 0.3), mAgua, aS); malla(conj(q.circulo, 0.9), mPrad, aS); malla(conj(q.triangulo, 0.9), mPrad, aS); malla(conj(q.cesped, 0.5), mCesp, aS); malla(conj(q.jardin, 0.4), mJar, aS); lineas(aL, q, false);
    for (const [g, y] of [[aS, 0], [aL, 0], [aP, 0]]) lin([0, y, 420, 560, y, 420, 560, y, 420, 560, y, 980, 560, y, 980, 0, y, 980, 0, y, 980, 0, y, 420], '#6F6E6C', 2.2, g); { const A = mk(); caja(A, 0, 560, -3, -0.2, 420, 980); malla(geo(A), mParque, aS); }
    const P = D.paso, l = []; for (let i = 0; i < 5; i++) for (let z = 420; z < 980; z += 14) if (i) l.push(i * P, 0, z, i * P, 0, z + 7); for (let j = 4; j < 9; j++) for (let x = 0; x < 560; x += 14) l.push(x, 0, j * P, x + 7, 0, j * P); lin(l, '#B0ADA3', 1.6, aP); }
  const gGu = grupo(), GUIA = [[0, 420], [560, 420], [560, 980], [0, 980]].map(([x, z]) => { const l = []; for (let y = 0; y < 400; y += 16) l.push(x, y, z, x, y + 8, z); return lin(l, '#B0ADA3', 1.6, gGu); });
  const ink = makeInkPass(renderer, W, H);
  function cam(x, y, z, az, el, a, dy = 0) {                                       // a: ancho del encuadre en metros
    const zz = a / 2 * H / W * S; camera.left = -zz * W / H; camera.right = zz * W / H; camera.top = zz; camera.bottom = -zz; const d = 3000; camera.far = 2 * d; az *= D2R; el *= D2R;
    camera.position.set(x * S + Math.sin(az) * Math.cos(el) * d, y * S + Math.sin(el) * d, z * S + Math.cos(az) * Math.cos(el) * d); camera.up.set(0, 1, 0); if (el > 1.5) camera.up.set(-Math.sin(az), 0, -Math.cos(az)); camera.lookAt(x * S, y * S, z * S); camera.updateMatrixWorld();
    camera.position.addScaledVector(new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1), dy * 2 * zz / H); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); viewToWorld.value.setFromMatrix4(camera.matrixWorld); }
  const proj = (x, y, z) => { const v = V(x * S, y * S, z * S).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
  const svg = $('ov'); let SV = '';
  const text = (x, y, s, cls = 'lab', anchor = 'middle', op = 1) => { if (op > 0.01) SV += `<text class="${cls}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" opacity="${op.toFixed(2)}">${s}</text>`; };
  const grande = (x, y, s, op = 1, size = 150, col = RED) => { if (op > 0.01) SV += `<text class="dim" style="font-size:${size}px;stroke-width:16px;fill:${col}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" opacity="${op.toFixed(2)}">${s}</text>`; };
  // estado de la escena en el momento t
  const X0 = 225;                                                                                                     // separación entre láminas
  function estado(t) {
    const u1 = ss((t - B[1] + 0.35) / 0.9), sep = lerp(70, X0, 1 - Math.pow(1 - clamp(t / 1.7), 3)), lam = u1 < 0.999;       // arranque: las láminas ya vienen separándose
    gA.visible = lam; aS.position.y = -900 * u1; aL.position.y = sep - 1100 * u1; aP.position.y = 2 * sep * (1 - u1); gGu.visible = u1 < 0.02; gGu.scale.y = 2 * sep / 400;
    gCo.visible = t > B[1] + 0.3 && t < B[6] + 1.6 && !(t > B[2] && t < B[3] + 0.3);
    // puntos
    const vueP = ss((t - B[4] + 0.4) / 0.8), baja = (t0, h) => { const w = clamp((t - t0) / 1.1); return w <= 0 ? h : h * Math.pow(1 - w, 3); };
    gPun.visible = t < B[4] + 0.4 || t >= B[6] - 1e-6; gPun.position.y = t < B[4] + 0.4 ? 2 * sep * (1 - u1) + 1000 * vueP : baja(B[6] + 0.9, 520);
    FO.forEach((f, i) => { const s = f.lam || t > B[4] ? 1 : ss((t - B[1] - 0.1 - 0.02 * i) / 0.4); f.g.visible = s > 0.01; f.g.scale.setScalar(Math.max(0.01, s)); });
    gTr.visible = t > B[1] - 0.1 && t < B[4] + 0.4;
    { const on = t > B[2] - 0.2 && t < B[3] + 0.35; gH.visible = on; if (on) H0.g.visible = false; const x = (t - B[2] - 0.9) / 0.62, n = clamp(Math.floor(x), 0, 4), f = ss((x - n) / 0.55), a = SEC[Math.min(n, 4)], b = SEC[Math.min(n + 1, 4)], en = (v, q) => v === null ? 1 : VAR[v].c(q) ? 1 : 0;
      const w = x < 0 ? 0 : f; for (const c of CE) { const s = lerp(en(a, c.q), en(b, c.q), w); c.g.visible = s > 0.02; c.g.scale.setScalar(Math.max(0.02, s)); } EX.forEach((m, i) => { if (!m) return; const s = lerp(a === i ? 1 : 0, b === i ? 1 : 0, w); m.visible = s > 0.02; m.scale.set(1, Math.max(0.02, s), 1); });
      GE.forEach(p => { p.a.g.visible = on; const q = p.f + t * p.w * 9.5 / p.r; p.a.g.position.x = H0.x + Math.cos(q) * p.r; p.a.g.position.z = H0.z + Math.sin(q) * p.r; p.a.g.rotation.y = Math.atan2(-Math.sin(q) * Math.sign(p.w), Math.cos(q) * Math.sign(p.w)); p.a.paso(t * 6.5 + p.f); }); }
    // líneas
    const vueL = ss((t - B[5] + 0.4) / 0.8), dib = t < B[6]; gLin.visible = (t > B[4] - 0.05 && t < B[5] + 0.4) || t >= B[6] - 1e-6; gLin.position.y = dib ? 1000 * vueL : baja(B[6] + 0.2, 300);
    LI.gal.forEach((m, i) => traza(m, dib ? ss((t - B[4] - 0.2 - 0.25 * i) / 0.8) : 1)); traza(LI.paseo[0], dib ? clamp((t - B[4] - 1.0) / 1.5) : 1); LI.circ.forEach(m => traza(m, dib ? ss((t - B[4] - 1.9) / 0.5) : 1)); LI.diag.forEach(m => traza(m, dib ? ss((t - B[4] - 1.7) / 0.5) : 1)); { const q = LI.arb.geometry, n = aGeo.B.length; q.setDrawRange(0, n * Math.floor((dib ? clamp((t - B[4] - 1.9) / 0.7) : 1) * D.arb.length)); }
    // superficies
    gSup.visible = t > B[5] - 0.05; const cr = (m, t0) => { const s = ss((t - t0) / 0.5); m.visible = s > 0.01; m.position.y = -0.95 * (1 - s); };
    cr(SU.circ, B[5] + 0.3); cr(SU.tri, B[5] + 0.9); cr(SU.ces, B[5] + 1.6); cr(SU.jar, B[5] + 1.6);
    // lo que ya había
    const z = ss((t - B[6] - 1.5) / 0.9); gBa.visible = t > B[6] + 1.5; ED.scale.y = CO.scale.y = GEO.scale.y = Math.max(0.004, z); ED.visible = CO.visible = GEO.visible = t > B[6] + 1.5;
    gPa.visible = t > B[6] + 1.5; for (const p of PE) { let d = (p.d + t * p.v) % 152; if (d < 0) d += 152; const r = ruta(PAS, d); p.a.g.visible = t > B[7] && t < B[9] + 0.6; p.a.paso(d * 4.2); p.a.g.position.set(r.x + p.e, 3.7, r.z); p.a.g.rotation.y = p.v > 0 ? r.r : r.r + Math.PI; } }
  const CLA = [[0, 280, 150, 700, 36, 25, 800, 70], [0.9, 280, X0 * 0.93, 700, 34, 24, 800, 70], [B[1] - 0.35, 280, X0, 700, 30, 24, 790, 70], [B[1] + 0.75, 300, 0, 660, 22, 46, 400, 20], [B[2] - 0.1, 310, 0, 670, 26, 44, 385, 20], [B[2] + 0.75, H0.x, 4.6, H0.z, 32, 26, 27, 30], [B[3] - 0.1, H0.x, 4.6, H0.z, 52, 27, 28, 30], [B[3] + 1.2, 240, 0, 600, 24, 58, 860, 40], [B[4] - 0.3, 240, 0, 600, 20, 58, 850, 40],
    [B[4] + 0.7, 262, 0, 640, 18, 56, 660, 30], [B[5] - 0.2, 268, 0, 650, 12, 58, 640, 30], [B[5] + 0.6, 300, 0, 690, 12, 58, 560, 30], [B[6] - 0.1, 300, 0, 700, 18, 56, 570, 30], [B[6] + 1.6, 290, 0, 660, 26, 44, 600, 30], [B[7] - 0.2, 296, 0, 645, 28, 43, 560, 30], [B[7] + 0.7, 331, 0, 578, 16, 47, 300, 30], [B[8] - 0.15, 334, 0, 578, 22, 45, 290, 30],
    [B[8] + 0.8, 477, 2, 543, 34, 27, 116, 210], [B[9] - 0.15, 478, 2, 549, 23, 24, 100, 210], [B[9] + 1.9, 240, 0, 602, 0, 90, 900, 70], [B[10], 240, 0, 602, 0, 90, 880, 70]];
  const entre = (K, t) => { let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++; const a = K[i], b = K[i + 1], u = ss((t - a[0]) / (b[0] - a[0])); return a.slice(1).map((v, k) => k === 5 ? Math.exp(lerp(Math.log(a[6]), Math.log(b[6]), u)) : lerp(a[k + 1], b[k + 1], u)); };
  const PIE = '<defs><linearGradient id="pie" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2F1EC" stop-opacity="0"/><stop offset="0.22" stop-color="#F2F1EC" stop-opacity="0.93"/><stop offset="1" stop-color="#F2F1EC" stop-opacity="0.97"/></linearGradient></defs>';
  const NOM = [TX('PUNTOS', 'POINTS'), TX('LÍNEAS', 'LINES'), TX('SUPERFICIES', 'SURFACES')], cota = (a, b, s, op) => { if (op < 0.01) return; const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d), n = [-d[1] / l * 13, d[0] / l * 13]; SV += `<g stroke="${INKC}" stroke-width="3" opacity="${op.toFixed(2)}"><line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/><line x1="${a[0] - n[0]}" y1="${a[1] - n[1]}" x2="${a[0] + n[0]}" y2="${a[1] + n[1]}"/><line x1="${b[0] - n[0]}" y1="${b[1] - n[1]}" x2="${b[0] + n[0]}" y2="${b[1] + n[1]}"/></g>`; const an = Math.atan2(d[1], d[0]) / D2R; SV += `<g transform="translate(${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2}) rotate(${Math.abs(an) > 90 ? an + 180 : an})" opacity="${op.toFixed(2)}"><text class="lab" style="font-size:34px" text-anchor="middle" x="0" y="${s[1]}">${s[0]}</text></g>`; };
  const fun = document.createElement('canvas'); fun.style.cssText = 'position:absolute;left:0;top:0;width:1080px;height:1920px;opacity:0'; svg.before(fun);
  const FUN = [[B[6] - 0.001, 0.45, [gLin, gPun], false], [B[6] + 1.5, 0.6, [gBa, gPa], true]];
  window.renderAt = (t) => { t = clamp(t, 0, B[10] - 1e-4); SV = ''; estado(t); cam(...entre(CLA, t));
    // lo que aparece entero de una vez (láminas que caen, ciudad) entra fundido: se dibuja antes sin ello y esa imagen se va aclarando encima
    const F = FUN.find(f => t > f[0] && t < f[0] + f[1]); fun.style.opacity = 0;
    if (F) { const v = F[2].map(g => g.visible); F[2].forEach(g => { g.visible = false; }); if (F[3]) gCo.visible = true; ink.render(scene, camera); const c = renderer.domElement; fun.width = c.width; fun.height = c.height; fun.getContext('2d').drawImage(c, 0, 0); fun.style.opacity = 1 - ss((t - F[0]) / F[1]); F[2].forEach((g, i) => { g.visible = v[i]; }); estado(t); }
    ink.render(scene, camera);
    const V1 = (a, b, d = 0.3) => ss((t - a) / d) * (1 - ss((t - b + d) / d));
    { const o = 1 - ss((t - B[1] + 0.6) / 0.3), sep = lerp(70, X0, 1 - Math.pow(1 - clamp(t / 1.7), 3)), q = ss((t - 0.5) / 0.5) * o; [2, 1, 0].forEach((k, i) => { const p = proj(0, k * sep, 980); text(clamp(p[0], 60, 400), p[1] + 62, NOM[i], i ? 'lab' : 'labr', 'start', q); }); }
    { const o = V1(B[1] + 0.9, B[2] - 0.05), a = proj(PF.N6.x, 0, PF.N6.z + 14), b = proj(PF.N6.x + D.paso, 0, PF.N6.z + 14); cota(a, b, ['120 M', 44], o); }
    { const o = V1(B[2] + 0.8, B[3] - 0.05), h = 5.4, a = proj(H0.x - h, 0, H0.z + h + 3.6), b = proj(H0.x + h, 0, H0.z + h + 3.6); cota(a, b, [TX('10,80 M', '10.80 M'), 46], o); }
    svg.innerHTML = SV; };
  window.READY = true;
}
