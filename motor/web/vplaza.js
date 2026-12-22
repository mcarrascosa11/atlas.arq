// 034 · Así pierde una plaza todos sus sitios gratis (plaza inventada, tipo; no es ninguna real)
// Idea: una cadena de arreglos con buena intención; cada uno crea el problema siguiente. El bermellón es SIEMPRE un sitio gratis: el dibujo se va quedando sin color.
// El contador no es un dato inventado: cuenta los asientos dibujados. 10 bancos de 1,80 m (3 plazas de 60 cm) + 4 jardineras con 5 asientos = 50.
//   arreglo 1, reposabrazos en medio de cada banco: 50 -> 40 · arreglo 2, bancos por apoyos isquiáticos: 40 -> 20 · arreglo 3, fuera árboles y jardineras: 20 -> 0
//   arreglo 4, terraza: 16 mesas x 4 sillas = 64 de pago, 0 gratis.
import { THREE, W, H, PAPER, LIGHT, viewToWorld, fillMat, lineMat, segs, geomFrom, prism } from './lib.js';
import { makeInkPass } from './ink2.js';
const $ = (id) => document.getElementById(id);
const RED = '#E2401C', INKC = '#1A1B20', D2R = Math.PI / 180, S = 3;                // S: el pase de tinta está pensado para edificios; con la escena x3 dibuja también sillas y personas
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, lerp = (a, b, u) => a + (b - a) * u;
const rnd = (k) => { const s = Math.sin(k * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const EN = new URLSearchParams(location.search).get('lang') === 'en', TX = (es, en) => EN ? en : es;
export async function init() {
  await Promise.all([document.fonts.load("24px SM"), document.fonts.load("700 44px SG")]);
  const B = (await (await fetch('v034.json')).json()).t;                          // principio de cada frase (los mismos tiempos que los textos)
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
  // ---- suelo, calles y dos fachadas que cierran la plaza por el norte y el oeste
  const gCiu = grupo(); { const A = mk(); caja(A, -60, 60, -0.6, 0, -60, 60); malla(geo(A), mSuelo, gCiu);
    const l = []; for (let x = -16; x <= 16; x += 2) l.push(x, 0.01, -13, x, 0.01, 13); for (let z = -13; z <= 13; z += 2) l.push(-16, 0.01, z, 16, 0.01, z); const a = segs(l, lineMat('#D8D5CB', 1.5), 2); a.frustumCulled = false; gCiu.add(a);
    const k = [-60, 0.02, 13.6, 60, 0.02, 13.6, 16.6, 0.02, -60, 16.6, 0.02, 60, -60, 0.02, 20, 60, 0.02, 20, 23, 0.02, -60, 23, 0.02, 60]; for (let i = 0; i < 7; i++) { const x = -6 + i * 0.95; k.push(x, 0.02, 14.2, x, 0.02, 19.4); k.push(17.2, 0.02, x + 2, 22.4, 0.02, x + 2); }
    const b = segs(k, lineMat('#BDBAB0', 2), 2); b.frustumCulled = false; gCiu.add(b);
    const fach = (F, H2, L, n, ry, x, z) => { const g = grupo(gCiu), P1 = mk(), P2 = mk(), an = L / n, h0 = 3.9, h1 = 3.1; caja(P1, 0, L, 0, H2, -9, -0.35);                       // cuerpo; delante, un paño de 35 cm con los huecos remetidos
      caja(P2, 0.05, L - 0.05, 0.02, H2 - 0.6, -0.36, -0.3);
      const pano = (x0, x1, y0, y1) => caja(P1, x0, x1, y0, y1, -0.35, 0);
      for (let i = 0; i < n; i++) { const c = i * an, w = an * 0.62, m = (an - w) / 2; pano(c, c + m, 0, h0); pano(c + an - m, c + an, 0, h0); pano(c + m, c + an - m, 3.0, h0);
        const w2 = 1.15, q = an / 2; for (const k2 of [0, 1]) { const x0 = c + k2 * q, m2 = (q - w2) / 2; pano(x0, x0 + m2, h0, H2 - 0.7); pano(x0 + q - m2, x0 + q, h0, H2 - 0.7); pano(x0 + m2, x0 + q - m2, h0, h0 + 0.5); pano(x0 + m2, x0 + q - m2, h0 + 2.6, H2 - 0.7); } }
      pano(0, L, H2 - 0.7, H2); malla(geo(P1), mEdif, g); malla(geo(P2), mHueco, g); g.rotation.y = ry; g.position.set(x, 0, z); return g; };
    fach(0, 7.6, 32, 5, 0, -16, -13.6); fach(0, 7.6, 26, 4, Math.PI / 2, -16.6, 13); const C = mk(); caja(C, -26, -16.95, 0, 7.6, -23, -13.95); malla(geo(C), mEdif, gCiu); }
  // ---- bancos: 1,80 m, tres plazas; la plaza libre es siempre bermellón
  const BAN = [[7.0, 9.4, 0.55], [13.6, 4.4, -1.57], [0.2, 10.6, 3.14], [-7.0, 10.8, 3.14], [-13.4, 8.6, 1.57], [-13.4, 0.6, 1.57], [-0.2, -0.4, 0.35], [7.0, -6.6, 0], [13.6, -6.4, -1.57], [-7.0, -10.6, 0]];
  const gB = grupo(), asiento = mk(), pata = mk(); { for (const z of [-0.19, 0, 0.19]) caja(asiento, -0.285, 0.285, 0.41, 0.46, z - 0.075, z + 0.075); caja(asiento, -0.285, 0.285, 0.62, 0.74, -0.33, -0.28); caja(asiento, -0.285, 0.285, 0.79, 0.91, -0.35, -0.30);
    for (const x of [-0.72, 0.72]) { caja(pata, x - 0.04, x + 0.04, 0, 0.41, -0.28, 0.26); caja(pata, x - 0.04, x + 0.04, 0.41, 0.9, -0.40, -0.35); } }
  const gAs = geo(asiento), gPa = geo(pata), brazo = (() => { const A = mk(); caja(A, -0.045, 0.045, 0.46, 0.74, 0.20, 0.27); caja(A, -0.045, 0.045, 0.46, 0.74, -0.27, -0.20); caja(A, -0.06, 0.06, 0.70, 0.77, -0.30, 0.30); return geo(A); })();
  const barra = (() => { const A = mk(); for (const x of [-0.7, 0.7]) caja(A, x - 0.05, x + 0.05, 0, 0.78, -0.05, 0.05); caja(A, -0.95, 0.95, 0.72, 0.80, -0.16, 0.10); caja(A, -0.95, 0.95, 0.92, 0.98, -0.24, -0.16); for (const x of [-0.7, 0.7]) caja(A, x - 0.04, x + 0.04, 0.78, 0.95, -0.2, -0.1); return geo(A); })();
  const BA = BAN.map(([x, z, r], i) => { const g = grupo(gB); g.position.set(x, 0, z); g.rotation.y = r; const b = grupo(g); malla(gPa, mP, b); const pl = [-0.6, 0, 0.6].map(dx => { const m = malla(gAs, mR, b); m.position.x = dx; return m; }); const br = malla(brazo, mN, b); const ap = malla(barra, mN, g); return { g, b, pl, br, ap, i }; });
  // ---- árboles: cuatro grandes con jardinera y cinco asientos alrededor; seis pequeños en alcorque
  const copa = (r, h, sem) => { const L = [palo([0, 0, 0], [0, h, 0], 0.16 * r / 2, 0.11 * r / 2)]; for (let i = 0; i < 6; i++) { const a = i * 1.05 + sem, q = i ? 0.52 * r : 0; L.push(bola(Math.cos(a) * q, h + 0.25 * r + (i % 2 ? 0.1 : -0.12) * r + (i ? 0 : 0.35 * r), Math.sin(a) * q, r * (i ? 0.56 : 0.72))); } return geo(une(...L)); };
  const GRA = [[-9.0, -5.2], [3.2, -6.2], [-8.0, 5.6], [5.0, 2.6]], PEQ = [[-14.4, -9.5], [-14.4, 4.4], [-1.0, -11.4], [6.6, -11.4], [13.4, -11.4], [-14.4, -3.4]], gT = grupo();
  const jard = (() => { const A = mk(), r = []; for (let i = 0; i < 20; i++) r.push([Math.cos(i * Math.PI / 10) * 1.05, Math.sin(i * Math.PI / 10) * 1.05]); prism(r, 0, 0.42, 0, A.P, A.B, A.T, A.E, {}); return geo(A); })();
  const sill = (() => { const A = mk(); caja(A, -0.3, 0.3, 0.40, 0.46, -0.24, 0.24); caja(A, -0.24, -0.18, 0, 0.4, -0.18, 0.2); caja(A, 0.18, 0.24, 0, 0.4, -0.18, 0.2); return geo(A); })();
  const disco = (R) => { const g = new THREE.CircleGeometry(R, 40); g.rotateX(-Math.PI / 2); return geomFrom(...Object.values(deBG(g)).slice(0, 3)); };
  const TR = GRA.map(([x, z], i) => { const g = grupo(gT); g.position.set(x, 0, z); const j = grupo(g); malla(jard, mP, j); const c = malla(copa(2.5, 3.3, i), mHoja, g); const s = [0, 1, 2, 3, 4].map(k => { const a = k * 2 * Math.PI / 5 + 0.5 + i * 0.4, q = grupo(j); q.rotation.y = a; const m = malla(sill, mR, q); m.position.z = 1.38; return { a, m }; }); const so = malla(disco(2.7), mSombra, gT); so.position.set(x - 0.6, 0.012, z - 1.0); const pv = malla(disco(1.15), mN, gT); pv.position.set(x, 0.015, z); return { g, c, s, j, so, pv, x, z, i, r: 2.5 }; });
  const TP = PEQ.map(([x, z], i) => { const g = grupo(gT); g.position.set(x, 0, z); const c = malla(copa(1.65, 2.7, i + 3), mHoja, g); const so = malla(disco(1.8), mSombra, gT); so.position.set(x - 0.4, 0.012, z - 0.7); const pv = malla(disco(0.62), mN, gT); pv.position.set(x, 0.015, z); return { g, c, so, pv, x, z, i: i + 4 }; });
  // losas levantadas por las raíces alrededor del árbol del primer plano
  const gL = grupo(), LOS = []; { const [cx, cz] = GRA[3]; const g = (() => { const A = mk(); caja(A, -0.38, 0.38, 0, 0.07, -0.38, 0.38); return geo(A); })(); for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const x = i * 0.8, z = j * 0.8, d = Math.hypot(x, z); if (d < 1.75 || d > 3.5) continue; const m = malla(g, mP, gL); m.position.set(cx + x, 0.0, cz + z); LOS.push({ m, x, z, d, k: rnd(i * 13 + j) }); } }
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
  const SAL = [[24, 17], [-3, 24], [27, -3], [20, 23], [27, 8]];
  // gente sentada: dónde, hasta cuándo y por dónde se va (a paso ligero, como en un vídeo acelerado)
  const GE = []; const sienta = (k, x, z, r, tfin, o = {}) => { const g = persona(k, o.pose ?? (rnd(k * 11) < 0.35 ? 'mov' : 'sen'), o.esc ?? 1); g.position.set(x + Math.sin(r) * (o.dz ?? -0.02), o.y ?? 0, z + Math.cos(r) * (o.dz ?? -0.02)); g.rotation.y = r; const a = andante(k, o.esc ?? 1); const ini = [x + Math.sin(r) * 0.75, z + Math.cos(r) * 0.75]; let s = SAL[0], b = 1e9; SAL.forEach((q, i) => { const d = Math.hypot(q[0] - ini[0], q[1] - ini[1]) + 6 * rnd(k + i); if (d < b) { b = d; s = q; } }); GE.push({ g, a, tfin, R: [ini, s], k }); };
  const enBanco = (i, j) => { const [x, z, r] = BAN[i], dx = (j - 1) * 0.6; return [x + Math.cos(r) * dx, z - Math.sin(r) * dx, r]; };
  const T1 = B[2], T2 = B[5], T3 = B[8], T4 = B[11];                                  // cuándo cae cada arreglo
  const caeBr = (i) => T1 + (i === 0 ? 0.15 : 0.75 + 0.1 * i), caeBa = (i) => T2 + (i === 6 ? 0.1 : 0.55 + 0.09 * i), caeAr = (i) => T3 + 0.1 + 0.11 * i;
  // quién está en cada banco: 'x' ocupado. El 0 lo ocupa quien duerme; en el 6 están los chavales
  const OCU = ['...', 'x.x', 'xxx', '.xx', 'x.x', '.x.', '...', 'xx.', 'x.x', '.xx']; let K = 1;
  OCU.forEach((o, i) => [...o].forEach((c, j) => { if (c === 'x') { const [x, z, r] = enBanco(i, j); sienta(K, x, z, r, (j === 1 ? caeBr(i) : caeBa(i)) - 0.15); } K++; }));
  GRA.forEach(([x, z], i) => [0, 1, 2, 3, 4].forEach(k => { if (rnd(i * 9 + k * 4 + 2) < 0.68) { const a = k * 2 * Math.PI / 5 + 0.5 + i * 0.4; sienta(K + 60, x + Math.sin(a) * 1.38, z + Math.cos(a) * 1.38, a, caeAr(i) - 0.2); } K++; }));
  // los chavales: tres sentados en el respaldo con los pies en el asiento y dos de pie
  { const [x, z, r] = BAN[6]; [0, 1, 2].forEach(j => { const [px, pz] = enBanco(6, j); sienta(200 + j, px, pz, r, caeBa(6) - 0.15, { y: 0.44, dz: -0.30, esc: 0.95, pose: j === 1 ? 'mov' : 'sen' }); });
    for (const [q, dx, dz, dr] of [[210, -0.9, 1.3, 2.6], [211, 0.8, 1.5, 3.6]]) { const px = x + Math.cos(r) * dx + Math.sin(r) * dz, pz = z - Math.sin(r) * dx + Math.cos(r) * dz; sienta(q, px, pz, r + dr, caeBa(6) - 0.05, { pose: 'pie', esc: 0.96, dz: 0 }); } }
  // quien duerme en el banco 0, tapado con una manta
  const DU = grupo(); { const [x, z, r] = BAN[0]; DU.position.set(x, 0, z); DU.rotation.y = r; const L = une(bola(-0.42, 0.60, 0.0, 0.2, 1, 0.95, 1.05), palo([-0.42, 0.60, 0], [0.12, 0.60, 0.02], 0.2, 0.185, 20), bola(0.12, 0.60, 0.02, 0.2, 1.05, 0.95, 1.1), palo([0.12, 0.58, 0.04], [0.74, 0.55, -0.02], 0.17, 0.11, 20), bola(0.74, 0.55, -0.02, 0.115)); malla(geo(L), ROPA[2], DU); malla(geo(bola(-0.70, 0.60, 0, 0.12, 1.1, 0.95, 1)), mPiel, DU); malla(geo(bola(-0.735, 0.615, -0.01, 0.125, 1, 0.98, 1)), mGris, DU); const A = mk(); caja(A, -0.88, -0.56, 0.46, 0.53, -0.18, 0.18); caja(A, 0.95, 1.35, 0, 0.42, -0.28, 0.12); malla(geo(A), ROPA[1], DU); }
  const DUa = andante(77), DUr = [[BAN[0][0] + 0.5, BAN[0][1] + 0.8], [12, 9], [27, 8]]; { const A = mk(); caja(A, -0.45, -0.2, 0.55, 0.95, -0.15, 0.15); malla(geo(A), ROPA[1], DUa.g); }
  // paseantes y niños con la pelota
  const PAS = [[[-3, 24], [-1, 6], [0.4, -3], [10, -9], [27, -10]], [[27, 6], [9, 5.6], [0, 6.6], [-11, 2.4], [-11, -13]], [[20, 23], [11, 11], [10.6, 0], [1, -2.6], [-11.4, -8]], [[-12, 24], [-10.4, 9], [-3, 3], [8, -1.6], [27, -3]], [[27, 12], [12, 12.4], [-8, 12.4], [-9, 24]]].map((R, i) => ({ R, a: andante(300 + i), f: rnd(i + 40), v: 1.5 + 0.5 * rnd(i + 50), l: R.slice(1).reduce((q, p, j) => q + Math.hypot(p[0] - R[j][0], p[1] - R[j][1]), 0) }));
  const NI = [0, 1, 2].map(i => andante(400 + i, 0.68)), PEL = malla(geo(bola(0, 0, 0, 0.16)), mP, gP);
  // en julio, sin sombra: tres personas que cruzan sin parar
  const JU = [[[-3, 24], [3, 4], [27, -6]], [[27, 9], [2, 2], [-11, -13]], [[-11, 24], [-4, 0], [9, -13]]].map((R, i) => ({ R, a: andante(500 + i), d: i * 0.55 }));
  // ---- terraza: 16 mesas, 64 sillas y 16 sombrillas; la clientela
  const gM = grupo(), MES = []; { const mesa = geo(une(palo([0, 0, 0], [0, 0.72, 0], 0.03, 0.03, 10), palo([0, 0.72, 0], [0, 0.75, 0], 0.38, 0.38, 24), palo([0, 0, 0], [0, 0.03, 0], 0.22, 0.2, 20)));
    const silla = (() => { const A = mk(); caja(A, -0.22, 0.22, 0.42, 0.46, -0.22, 0.22); caja(A, -0.22, 0.22, 0.52, 0.88, -0.24, -0.20); for (const [x, z] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) caja(A, x - 0.02, x + 0.02, 0, 0.42, z - 0.02, z + 0.02); return geo(A); })();
    const toldo = (() => { const A = mk(), q = 1.55; const t = (a, b, c) => { A.P.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) { A.B.push(0); A.T.push(0); } }; const E = [[-q, 2.35, -q], [-q, 2.35, q], [q, 2.35, q], [q, 2.35, -q]], c = [0, 2.95, 0]; for (let i = 0; i < 4; i++) { const a = E[i], b = E[(i + 1) % 4], a2 = [a[0], 2.15, a[2]], b2 = [b[0], 2.15, b[2]]; t(a, b, c); t(a2, b2, b); t(a2, b, a); } return geo(une(A, palo([0, 0, 0], [0, 2.9, 0], 0.03, 0.03, 10))); })();
    let n = 0; for (const z of [-9.0, -3.6, 1.9, 7.4]) for (const x of [-10.6, -3.6, 3.4, 10.4]) { const g = grupo(gM); const dx = 0.9 * (rnd(n * 3 + 7) - 0.5), dz = 0.7 * (rnd(n * 3 + 8) - 0.5); g.position.set(x + dx, 0, z + dz); malla(mesa, mGris, g); const to = malla(toldo, mN, g); const si = [], cl = []; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.785, s = grupo(g); s.position.set(-Math.sin(a) * 0.82, 0, -Math.cos(a) * 0.82); s.rotation.y = a; malla(silla, mN, s); si.push(s); if (rnd(n * 17 + k * 5 + 3) < 0.62) { const p = persona(700 + n * 4 + k, 'sen', 1, s); cl.push(p); } } MES.push({ g, to, si, cl, n, o: (z + 9) / 16.4 * 0.55 + (x + 10.6) / 21 * 0.35 + 0.1 * rnd(n) }); n++; } }
  // quien se queda de pie al final: una persona mayor con bastón, junto a un apoyo
  const MA = grupo(gP); { const p = persona(33, 'pie', 0.95, MA); malla(PO.baston, mN, p); const [x, z, r] = BAN[0]; MA.position.set(x + Math.sin(r) * 0.55 + 0.25, 0, z + Math.cos(r) * 0.55); MA.rotation.y = 0.9; p.children[3].material = mGris; }
  // ---- cámara, contador y rótulos
  const ink = makeInkPass(renderer, W, H);
  function cam(x, y, z, az, el, a, dy = 0) {                                       // a: ancho del encuadre en metros
    const zz = a / 2 * H / W * S; camera.left = -zz * W / H; camera.right = zz * W / H; camera.top = zz; camera.bottom = -zz; const d = 3000; camera.far = 2 * d; az *= D2R; el *= D2R;
    camera.position.set(x * S + Math.sin(az) * Math.cos(el) * d, y * S + Math.sin(el) * d, z * S + Math.cos(az) * Math.cos(el) * d); camera.up.set(0, 1, 0); if (el > 1.5) camera.up.set(-Math.sin(az), 0, -Math.cos(az)); camera.lookAt(x * S, y * S, z * S); camera.updateMatrixWorld();
    camera.position.addScaledVector(new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1), dy * 2 * zz / H); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); viewToWorld.value.setFromMatrix4(camera.matrixWorld); }
  const proj = (x, y, z) => { const v = V(x * S, y * S, z * S).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
  const svg = $('ov'); let SV = '';
  const text = (x, y, s, cls = 'lab', anchor = 'middle', op = 1) => { if (op > 0.01) SV += `<text class="${cls}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" opacity="${op.toFixed(2)}">${s}</text>`; };
  const grande = (x, y, s, op = 1, size = 150, col = RED) => { if (op > 0.01) SV += `<text class="dim" style="font-size:${size}px;stroke-width:16px;fill:${col}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" opacity="${op.toFixed(2)}">${s}</text>`; };
  // planos: [frase, u0, u1] interpolados con suavidad entre encuadres clave (tiempo, x, y, z, az, el, ancho, dy)
  const [bx, bz] = BAN[0], [cx, cz] = BAN[6], [tx, tz] = GRA[3];
  const CLA = [[0, 5.4, 0.6, 5.0, 40, 30, 15.5, 60], [B[1] - 0.3, 5.0, 0.4, 4.6, 45, 31, 20, 60], [B[1] + 0.7, bx, 0.55, bz, 50, 27, 6.6, 20], [B[2] + 0.75, bx, 0.55, bz, 54, 27, 6.2, 20], [B[2] + 1.6, 1, 0, 1.2, 46, 36, 30, 40], [B[4] - 0.2, 0.8, 0, 1.0, 43, 36, 28, 40],
    [B[4] + 0.75, cx - 0.3, 0.8, cz + 0.5, 10, 24, 6.8, 40], [B[5] + 0.65, cx - 0.3, 0.7, cz + 0.5, 6, 24, 6.4, 40], [B[5] + 1.45, 0.6, 0, 1.0, 40, 36, 30, 40], [B[7] - 0.2, 1, 0, 1.0, 43, 35, 28, 40],
    [B[7] + 0.75, tx, 1.5, tz + 0.3, 40, 24, 9.0, 60], [B[8] + 0.05, tx, 1.5, tz + 0.3, 43, 25, 9.4, 60], [B[8] + 0.95, 0.5, 0, 1.0, 45, 37, 31, 40], [B[10] - 0.1, 0.5, 0, 1.0, 48, 37, 32, 40], [B[11] - 0.1, 0.5, 0, 1.0, 52, 34, 30, 40],
    [B[12] - 0.1, 0.5, 0, 1.0, 47, 38, 32, 40], [B[13] - 0.3, 4, 0.8, 3.5, 38, 25, 17, 50], [B[13] + 1.2, 0, 0, 0, 0, 90, 37, 0], [B[14] - 0.1, 0, 0, 0, 0, 90, 35, 0], [B[14] + 1.6, bx + 0.6, 0.9, bz + 0.3, 40, 21, 8.5, 20], [B[15], bx + 0.6, 0.9, bz + 0.3, 34, 21, 6.8, 20]];
  const camara = (t) => { let i = 0; while (i < CLA.length - 2 && t >= CLA[i + 1][0]) i++; const a = CLA[i], b = CLA[i + 1], u = ss((t - a[0]) / (b[0] - a[0])); const q = a.map((v, k) => k === 6 ? Math.exp(lerp(Math.log(v), Math.log(b[k]), u)) : lerp(v, b[k], u)); cam(...q.slice(1)); };
  const cae = (t, t0, h = 5, d = 0.35) => { const u = clamp((t - t0) / d); return { on: u > 0, y: h * (1 - u) * (1 - u) }; };      // cae y se posa
  window.renderAt = (t) => { t = clamp(t, 0, B[15] - 1e-4); SV = ''; let gratis = 0, pago = 0;
    // bancos
    for (const b of BA) { const c = cae(t, caeBr(b.i) - 0.3), k = cae(t, caeBa(b.i) - 0.1, 5), s = clamp((t - caeBa(b.i) + 0.45) / 0.35); b.br.visible = c.on; b.br.position.y = c.y; const con = t >= caeBr(b.i); b.pl[1].material = con ? mG : mR; b.b.visible = s < 1; b.b.position.y = 7 * s * s; b.ap.visible = k.on; b.ap.position.y = k.y; if (s < 0.5) gratis += con ? 2 : 3; }
    // árboles
    const lev = ss((t - B[7]) / 0.9), fuera = (i) => ss((t - caeAr(i)) / 0.42);
    for (const a of [...TR, ...TP]) { const f = fuera(a.i), v = Math.max(0.002, 1 - f), w = 0.012 * Math.sin(t * 1.7 + a.i); a.g.visible = f < 0.995; a.g.scale.set(v, v, v); a.c.rotation.set(w, 0, w * 0.7); a.so.visible = f < 0.6; a.so.scale.setScalar(v); a.pv.visible = f > 0.3; a.pv.scale.setScalar(ss((f - 0.3) / 0.5)); a.pv.material = t < caeAr(a.i) + 1.5 ? mN : mG; if (a.s && f < 0.5) gratis += 5; }
    const ll = lev * (1 - fuera(3)); gL.visible = ll > 0.01 && t < B[9]; for (const q of LOS) { const p = ll * (1 - (q.d - 1.7) / 1.9) * (0.5 + 0.8 * q.k); q.m.position.y = 0.26 * p - 0.03; q.m.rotation.set(-q.z / q.d * 0.34 * p, 0, q.x / q.d * 0.34 * p); }
    // gente
    const T0 = 4.6; for (const g of GE) { const v = t < g.tfin; g.g.visible = v; g.a.g.visible = false; if (!v) { const d = (t - g.tfin) * T0, r = ruta(g.R, d); if (!r.fin) { g.a.g.visible = true; g.a.paso(d * 4.2 + g.k); g.a.g.position.x = r.x; g.a.g.position.z = r.z; g.a.g.rotation.y = r.r; } } }
    DU.visible = t < caeBr(0) - 0.32; { const d = (t - caeBr(0) + 0.32) * 2.6, r = d > 0 ? ruta(DUr, d) : null; DUa.g.visible = !!r && !r.fin; if (r) { DUa.paso(d * 4.2); DUa.g.position.x = r.x; DUa.g.position.z = r.z; DUa.g.rotation.y = r.r; } }
    for (const p of PAS) { const d = (p.f * p.l + t * p.v * 1.5) % p.l, r = ruta(p.R, d), v = t < T3 + 0.8; p.a.g.visible = v; if (v) { p.a.paso(d * 4.2); p.a.g.position.x = r.x; p.a.g.position.z = r.z; p.a.g.rotation.y = r.r; } }
    { const v = t < T2 + 0.9, a0 = t * 0.9; NI.forEach((n, i) => { n.g.visible = v; const a = a0 + i * 2.1 + 0.4 * Math.sin(t * 1.3 + i), R = 1.5 + 0.3 * Math.sin(t * 2 + i * 2); n.paso(t * 11 + i); n.g.position.x = 9.6 + Math.cos(a) * R; n.g.position.z = -0.9 + Math.sin(a) * R; n.g.rotation.y = -a + (i % 2 ? 0 : 0.5); }); PEL.visible = v; PEL.position.set(9.6 + 0.8 * Math.sin(t * 2.3), 0.16 + 0.5 * Math.abs(Math.sin(t * 4)), -0.9 + 0.7 * Math.cos(t * 1.9)); }
    for (const j of JU) { const d = (t - B[10] - j.d + 0.4) * 9.5, r = d > 0 ? ruta(j.R, d) : null; j.a.g.visible = !!r && !r.fin; if (r) { j.a.paso(d * 2.6); j.a.g.position.x = r.x; j.a.g.position.z = r.z; j.a.g.rotation.y = r.r; } }
    // terraza
    for (const m of MES) { const t0 = T4 + 0.05 + 1.9 * m.o, c = cae(t, t0, 9, 0.4), q = cae(t, t0 + 0.12, 12, 0.45); m.g.visible = c.on; m.g.position.y = c.y; m.to.visible = q.on; m.to.position.y = q.y; if (c.on && c.y < 0.5) pago += 4; m.cl.forEach((p, i) => { const f = ss((t - t0 - 0.7 - 0.12 * i) / 0.25); p.visible = f > 0.01; p.scale.set(1, Math.max(0.01, f), 1); }); }
    MA.visible = t > B[12];
    camara(t);
    // luna y ruido de los chavales; sol de julio
    { const o = ss((t - B[4] - 0.55) / 0.3) * (1 - ss((t - B[5] + 0.1) / 0.25)); if (o > 0.01) { const p = proj(cx, 1.9, cz); SV += `<path d="M 842 588 a 52 52 0 1 0 50 74 a 42 42 0 1 1 -50 -74 z" fill="${INKC}" opacity="${o.toFixed(2)}"/>`; for (let i = 0; i < 3; i++) { const f = (t * 1.3 + i / 3) % 1, R = 90 + 230 * f; SV += `<path d="M ${(p[0] - R * 0.77).toFixed(1)} ${(p[1] - R * 0.64).toFixed(1)} A ${R.toFixed(1)} ${R.toFixed(1)} 0 0 1 ${(p[0] + R * 0.77).toFixed(1)} ${(p[1] - R * 0.64).toFixed(1)}" fill="none" stroke="${INKC}" stroke-width="4" opacity="${(o * (1 - f) * 0.8).toFixed(2)}"/>`; } } }
    { const o = ss((t - B[10]) / 0.35) * (1 - ss((t - B[11] - 0.2) / 0.3)); if (o > 0.01) { SV += `<g opacity="${o.toFixed(2)}" stroke="${INKC}" stroke-width="5" stroke-linecap="round"><circle cx="838" cy="600" r="56" fill="#F2F1EC"/>`; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + t * 0.5, r0 = 78, r1 = 104 + 8 * Math.sin(t * 6 + i); SV += `<line x1="${(838 + Math.cos(a) * r0).toFixed(1)}" y1="${(600 + Math.sin(a) * r0).toFixed(1)}" x2="${(838 + Math.cos(a) * r1).toFixed(1)}" y2="${(600 + Math.sin(a) * r1).toFixed(1)}"/>`; } SV += '</g>'; } }
    // contador: sitios gratis (y de pago al final), con una marca por asiento; debajo, un degradado de papel para que se lea siempre
    SV += '<defs><linearGradient id="pie" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2F1EC" stop-opacity="0"/><stop offset="0.22" stop-color="#F2F1EC" stop-opacity="0.93"/><stop offset="1" stop-color="#F2F1EC" stop-opacity="0.97"/></linearGradient></defs><rect x="0" y="1290" width="1080" height="630" fill="url(#pie)"/>';
    { const p = ss((t - T4 - 0.2) / 0.4), xg = lerp(540, 300, p); grande(xg, 1486, String(gratis), 1, 128, gratis ? RED : INKC); text(xg, 1534, TX(gratis === 1 ? 'SITIO GRATIS' : 'SITIOS GRATIS', 'FREE SEATS'), gratis ? 'labr' : 'lab'); if (p > 0.01) { grande(760, 1486, String(pago), p, 128, INKC); text(760, 1534, TX('SITIOS DE PAGO', 'PAID SEATS'), 'lab', 'middle', p); }
      const n = 50, dx = 15; for (let i = 0; i < n; i++) { const x = 540 - (n - 1) * dx / 2 + i * dx, v = i < gratis; if (p < 1) SV += `<rect x="${(x - 4.5).toFixed(1)}" y="1556" width="9" height="16" fill="${v ? RED : 'none'}" stroke="${v ? RED : '#B9B6AC'}" stroke-width="1.5" opacity="${(1 - p).toFixed(2)}"/>`; } }
    svg.innerHTML = SV; ink.render(scene, camera); };
  window.READY = true;
}
