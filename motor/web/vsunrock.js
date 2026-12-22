// 033 · ¿Puede un edificio producir el doble de la energía que gasta? Sun Rock, de MVRDV para Taipower (Changhua, Taiwán, 2026)
// Hechos: 2.270 placas; rampa al sur y cúpula al norte; dentro, sobre todo almacén y taller; MVRDV: produce casi 1.000.000 kWh/año y le sobran
// casi 500.000; Taipower en 2023: consumo previsto de 720.000 kWh/año y excedente de unos 250.000 (un 35 % más de lo que gasta).
// Datos: motor/web/v033.json (motor/scripts/v033_build.py). Volumen ESQUEMÁTICO (no hay planos ni altura publicados): por eso no se acota.
// Pautas: la pregunta entera en el fotograma 0 y algo que ya se mueve, el conflicto antes del segundo 10, rótulos de ≤3 palabras, un cambio cada 2–4 s.
import { THREE, W, H, PAPER, LIGHT, viewToWorld, fillMat, lineMat, setLineOpacity, segs, geomFrom, prism, pointInRing } from './lib.js';
import { makeInkPass } from './ink2.js';
const $ = (id) => document.getElementById(id);
const EN = new URLSearchParams(location.search).get('lang') === 'en', TX = (es, en) => EN ? en : es;   // ?lang=en: rótulos en inglés
const RED = '#E2401C', INKC = '#1A1B20', D2R = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, lerp = (a, b, u) => a + (b - a) * u;
const mk = () => ({ P: [], B: [], T: [], E: [] });
const Z = (p) => [p[0], -p[1]];                                                // mapa (x este, y norte) -> escena (x, z sur)
const rnd = (k) => { const s = Math.sin(k * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export async function init() {
  await Promise.all([document.fonts.load("24px SM"), document.fonts.load("700 44px SG")]);
  const D = await (await fetch('v033.json')).json();
  LIGHT.set(0.62, 0.9, 0.55).normalize();                                      // luz desde el sureste, para que la fachada que se ve no quede en sombra
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.setClearColor(PAPER); $('stage').appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 8000);
  const M = (c, o = {}) => fillMat(c, { hatch: 0, side: o.side ?? 0.94, shade: o.shade ?? 0.84, windows: o.windows ?? 0, top: o.top ?? 1 });
  const mPapel = M('#F4F2EC'), mCtx = M('#F2F1EC', { side: 0.975, shade: 0.94 }), mRojo = M(RED, { side: 0.92, shade: 0.8 }), mPost = M('#EE9478', { side: 0.93, shade: 0.82 }), mVent = M('#F4F2EC', { windows: 0.8 });
  const malla = (A, mat, padre) => { const m = new THREE.Mesh(geomFrom(A.P, A.B, A.T), mat); m.frustumCulled = false; padre.add(m); return m; };
  const caja = (A, x0, x1, y0, y1, z0, z1) => prism([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, y1, 0, A.P, A.B, A.T, A.E, {});
  const grupo = () => { const g = new THREE.Group(); scene.add(g); return g; };
  const gEd = grupo(), gCl = grupo(), gEnt = grupo(), gCol = grupo(), gCas = grupo(), gBlq = grupo(), gNav = grupo();
  // ---- escamas: cada placa es una caja fina con su matriz y su color; se mueven y se encienden una a una
  const cOsc = new THREE.Color('#25262D'), cOsc2 = new THREE.Color('#50525C'), cR1 = new THREE.Color('#C93312'), cR2 = new THREE.Color('#F0502A'), cc = new THREE.Color(), cd = new THREE.Color();
  function escamas(PL, padre, ancho = 1.02, alto = 1.95) {
    const g = new THREE.BoxGeometry(ancho, alto, 0.12); g.translate(0, 0, 0.12);
    const im = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff }), PL.length); im.frustumCulled = false; padre.add(im);
    im.setColorAt(0, cOsc); const E = PL.map((q, i) => { const [x, y, yn, nx, ny, el, k] = q, ce = Math.cos(el), se = Math.sin(el);
      const N = V(nx * ce, se, -ny * ce), T = V(-ny, 0, -nx), U = N.clone().cross(T); return { c: V(x, y, -yn), N, T, U, k, i, u: yn, y, r: rnd(i), luz: clamp(N.dot(LIGHT)) }; });
    const mt = new THREE.Matrix4(), N2 = V(0, 0, 0), U2 = V(0, 0, 0), c2 = V(0, 0, 0);
    // fn(e) -> {s: tamaño 0..1, sube: metros hacia fuera, abre: giro como una escama (rad), rojo: 0..1}
    const pon = (fn) => { for (const e of E) { const o = fn(e), s = Math.max(1e-3, o.s ?? 1), a = o.abre ?? 0, ca = Math.cos(a), sa = Math.sin(a);
        N2.copy(e.N).multiplyScalar(ca).addScaledVector(e.U, sa); U2.copy(e.U).multiplyScalar(ca).addScaledVector(e.N, -sa);        // bisagra en el borde de arriba: el de abajo se separa
        c2.copy(e.c).addScaledVector(e.N, (o.sube ?? 0)); if (a) c2.addScaledVector(e.U, alto / 2).addScaledVector(U2, -alto / 2);
        mt.set(e.T.x * s, U2.x * s, N2.x * s, c2.x, e.T.y * s, U2.y * s, N2.y * s, c2.y, e.T.z * s, U2.z * s, N2.z * s, c2.z, 0, 0, 0, 1); im.setMatrixAt(e.i, mt);
        const l = 0.15 + 0.85 * e.luz; cc.copy(cOsc).lerp(cOsc2, l); cd.copy(cR1).lerp(cR2, l); cc.lerp(cd, clamp(o.rojo ?? 0)); im.setColorAt(e.i, cc); }
      im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; };
    return { im, E, pon };
  }
  // ---- el edificio (y su copia, para dibujar «el doble»)
  const cuerpo = (clave, mat, padre) => { const A = mk(); for (const f of D.CUERPO) prism(f[clave].map(Z), f.y0, f.y1, 0, A.P, A.B, A.T, A.E, {}); return malla(A, mat, padre); };
  const CU = cuerpo('r', mPapel, gEd), CM = cuerpo('m', mPapel, gEd), PL = escamas(D.PL, gEd);
  const CC = cuerpo('r', mPapel, gCl), PC = escamas(D.PL, gCl);
  // ---- entorno: calles, costa, espigones y aerogeneradores de OpenStreetMap; dársena y naves vecinas, esquemáticas
  const lCalle = lineMat('#C9C6BC', 1.6), lCosta = lineMat('#6E6C66', 2.2), lAgua = lineMat('#B9B6AC', 1.6), lInk = lineMat(INKC, 2), lSol = lineMat(RED, 3);
  { const poli = (L, off, dest) => { for (const g of L) for (let i = 0; i < g.length - 1; i++) { const [ax, ay] = g[i], [bx, by] = g[i + 1], l = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / l * off, ny = (bx - ax) / l * off;
      dest.push(ax + nx, 0, -(ay + ny), bx + nx, 0, -(by + ny)); if (off) dest.push(ax - nx, 0, -(ay - ny), bx - nx, 0, -(by - ny)); } };
    const a = []; poli(D.CALLE, 5, a); const s1 = segs(a, lCalle, 2); s1.frustumCulled = false; gEnt.add(s1);
    const b = []; poli(D.COSTA, 0, b); poli(D.ESP, 5, b);
    const muelle = [[-60, -330], [-60, 45], [-120, 95], [-330, 95], [-420, 40]]; poli([muelle], 0, b); poli([[[-60, 8], [-150, 8]], [[-60, 36], [-130, 36]]], 2, b);
    const s2 = segs(b, lCosta, 2); s2.frustumCulled = false; gEnt.add(s2);
    const w = []; for (let i = 0; i < 2600; i++) { const y = -900 + 1900 * rnd(i * 3 + 1), x = -1500 + 1430 * rnd(i * 3 + 2), l = 6 + 16 * rnd(i * 3);
      const tierra = (x > -640 && x < -430 && y < 130) || (x > -760 && x < -640 && y < -100) || y > 95 && x > -540 && y < 380 || (x > -430 && y < -320); if (!tierra) w.push(x, 0, -y, x, 0, -(y + l)); }
    const s3 = segs(w, lAgua, 2); s3.frustumCulled = false; gEnt.add(s3);
    const A = mk(), TEJ = [], nave = (x0, x1, y0, y1, h) => { caja(A, x0, x1, 0, h, -y1, -y0); TEJ.push([x0, x1, y0, y1, h]); };
    nave(-46, -14, -112, -50, 17); nave(-6, 24, -104, -46, 9); nave(-2, 30, -160, -118, 8); nave(44, 92, -122, -62, 8); nave(34, 92, 78, 128, 11); nave(-20, 22, 84, 132, 9); nave(104, 150, 74, 128, 10); nave(110, 170, -20, 34, 9);
    for (const n of D.NAVES) prism(n.r.map(Z), 0, n.h, 0, A.P, A.B, A.T, A.E, {}); malla(A, mCtx, gNav); const c = []; for (const [x0, x1, y0, y1, h] of TEJ) for (let q = 1; q < 8; q++) { const y = lerp(y0, y1, q / 8); c.push(x0 + 3, h + 0.05, -y, x1 - 3, h + 0.05, -y); } const s4 = segs(c, lCalle, 3); s4.frustumCulled = false; gNav.add(s4); }
  const ROT = [];
  for (const [x, y] of D.AERO) { const A = mk(), t = []; for (let i = 0; i < 8; i++) t.push([x + Math.cos(i * Math.PI / 4) * 1.8, -y + Math.sin(i * Math.PI / 4) * 1.8]); prism(t, 0, 67, 0, A.P, A.B, A.T, A.E, {}); malla(A, mCtx, gEnt);
    const R = new THREE.Group(); R.position.set(x + 4, 67, -y); const Bl = mk(); for (let k = 0; k < 3; k++) { const a = k * 2 * Math.PI / 3, c = Math.cos(a), s = Math.sin(a), p = (r, w) => [r * s + w * c, r * c - w * s]; const q = [p(1, -1.4), p(1, 1.4), p(35, 0.3), p(35, -0.3)];
      for (const [i, j, k2] of [[0, 1, 2], [0, 2, 3], [0, 2, 1], [0, 3, 2]]) { Bl.P.push(0, q[i][1], q[i][0], 0, q[j][1], q[j][0], 0, q[k2][1], q[k2][0]); for (let z = 0; z < 3; z++) { Bl.B.push(0); Bl.T.push(0); } } }
    malla(Bl, mCtx, R); gEnt.add(R); ROT.push([R, rnd(x)]); }
  // ---- columnas de energía por metro cuadrado (bloques de 50 kWh)
  const BLQ = []; { const s = 4.2, gap = 0.35; const col = (x, n, mat) => { for (let i = 0; i < Math.ceil(n); i++) { const h = Math.min(1, n - i) * s, A = mk(); caja(A, x - s / 2, x + s / 2, 0, h - (h === s ? gap : 0), -s / 2, s / 2); const m = malla(A, mat, gCol); BLQ.push({ m, y: 0.5 + i * s, col: x < 0 ? 0 : 1, i }); } };
    col(-4.6, 4, mPapel); col(4.6, 55 / 50, mRojo); const A = mk(); caja(A, -7.4, -1.8, 0, 0.4, -2.8, 2.8); caja(A, 1.8, 7.4, 0, 0.4, -2.8, 2.8); malla(A, mCtx, gCol); }
  // ---- hogares: 150 casas iguales; se encienden las 75 primeras y luego hasta 150
  const CASAS = []; { const g = (() => { const A = mk(); prism([[-3.6, -3.5], [3.6, -3.5], [3.6, 3.5], [-3.6, 3.5]], 0, 5.5, 0, A.P, A.B, A.T, A.E, {}); const t = (a, b, c) => { A.P.push(...a, ...b, ...c); for (let q = 0; q < 3; q++) { A.B.push(0); A.T.push(5.5); } };
      const y = 5.5, h = 8.6, e = 3.8, f = 3.9; t([-e, y, f], [e, y, f], [e, h, 0]); t([-e, y, f], [e, h, 0], [-e, h, 0]); t([e, y, -f], [-e, y, -f], [-e, h, 0]); t([e, y, -f], [-e, h, 0], [e, h, 0]); t([e, y, f], [e, y, -f], [e, h, 0]); t([-e, y, -f], [-e, y, f], [-e, h, 0]); return geomFrom(A.P, A.B, A.T); })();
    for (let j = 0; j < 10; j++) for (let i = 0; i < 15; i++) { const m = new THREE.Mesh(g, mPapel); m.position.set(46 + j * 13, 0, (7 - i) * 9.4); m.frustumCulled = false; gCas.add(m); CASAS.push({ m, n: j * 15 + i }); } }
  // ---- el bloque de pisos corriente del final, con sus huecos, y las escamas que lo van cubriendo
  let BE; { const A = mk(), n = 6, hp = 3.0, x0 = -7, x1 = 7, z0 = -13, z1 = 13, HB = n * hp + 1; caja(A, x0, x1, 0, HB, z0, z1); caja(A, -2, 2, HB, HB + 2.6, -3, 3); malla(A, mPapel, gBlq);
    const V1 = mk(), P = []; const hu = (cara, c, y) => (cara === 'e' ? caja(V1, x1 - 0.1, x1 + 0.07, y + 0.9, y + 2.3, c - 0.75, c + 0.75) : caja(V1, c - 0.75, c + 0.75, y + 0.9, y + 2.3, z1 - 0.1, z1 + 0.07));
    const ve = [-10.4, -6.2, -2.0, 2.2, 6.4, 10.6], vs = [-3.6, 0.2, 4.0]; for (let k = 0; k < n; k++) { for (const c of ve) if (k || Math.abs(c + 2) > 1) hu('e', c, k * hp + 0.6); for (const c of vs) hu('s', c, k * hp + 0.6); }
    malla(V1, M('#6B6D75', { side: 1, shade: 0.95 }), gBlq);
    const B2 = mk(); for (let k = 1; k < n; k++) for (const c of [-6.2, 6.4]) caja(B2, x1, x1 + 1.1, k * hp + 0.35, k * hp + 0.6, c - 1.7, c + 1.7), caja(B2, x1 + 1.0, x1 + 1.1, k * hp + 0.6, k * hp + 1.5, c - 1.7, c + 1.7); malla(B2, mPapel, gBlq);
    for (let r = 0; r < 18; r++) { const y = 0.75 + r * 1.06, k = Math.floor((y - 0.6) / hp), f = (y - 0.6) - k * hp, enV = f > 0.35 && f < 2.6;
      for (let c = -12.6; c <= 12.65; c += 0.84) { if (enV && ve.some(q => Math.abs(q - c) < 1.12)) continue; if (enV && [-6.2, 6.4].some(q => Math.abs(q - c) < 2.0) && k > 0) continue; P.push([x1 + 0.12, y, -c, 1, 0, 0.16, r]); }
      for (let c = -6.6; c <= 6.65; c += 0.84) { if (enV && vs.some(q => Math.abs(q - c) < 1.12)) continue; P.push([c, y, -z1 - 0.12, 0, -1, 0.16, r]); } }
    for (let j = 0; j < 23; j++) for (let c = -6.4; c <= 6.5; c += 0.86) { const z = -12.3 + j * 1.12; if (Math.abs(z) < 4 && Math.abs(c) < 2.7) continue; P.push([c, HB + 0.4, -z, 0, -1, 1.2, 18 + j * 0.2]); }
    BE = escamas(P, gBlq, 0.7, 0.9);
    const A3 = mk(); caja(A3, -7, 6.4, 0, 16, -36, -14.6); malla(A3, mCtx, gBlq); }
  // ---- recorrido del sol en el equinoccio (24,1° N) y energía que recibe cada placa
  const LAT = 24.1 * D2R, dirSol = (h) => { const a = h * D2R; return V(-Math.sin(a), Math.cos(LAT) * Math.cos(a), Math.sin(LAT) * Math.cos(a)); };   // h: ángulo horario; este +x, sur +z
  const RS = 66; { const a = []; for (let h = -84; h < 84; h += 3) { const p = dirSol(h).multiplyScalar(RS), q = dirSol(h + 1.8).multiplyScalar(RS); a.push(p.x, p.y, p.z, q.x, q.y, q.z); } var ARCO = segs(a, lSol, 4); ARCO.frustumCulled = false; scene.add(ARCO); }
  const SOL = new THREE.Mesh(new THREE.SphereGeometry(4.2, 32, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(RED) })); SOL.userData.noInk = true; scene.add(SOL);
  // ---- cámara y rótulos
  const ink = makeInkPass(renderer, W, H);
  const proj = (p) => { const v = p.clone().project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
  function cam(tg, az, el, z, dy = 0) {
    camera.left = -z * W / H; camera.right = z * W / H; camera.top = z; camera.bottom = -z; const d = 3000; camera.far = 2 * d + 4000; az *= D2R; el *= D2R;
    camera.position.set(tg.x + Math.sin(az) * Math.cos(el) * d, tg.y + Math.sin(el) * d, tg.z + Math.cos(az) * Math.cos(el) * d);
    camera.up.set(0, 1, 0); camera.lookAt(tg.x, tg.y, tg.z); camera.updateMatrixWorld();
    camera.position.addScaledVector(new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1), dy * 2 * z / H);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(); viewToWorld.value.setFromMatrix4(camera.matrixWorld);
  }
  const svg = $('ov'); let SV = '';
  const text = (x, y, s, cls = 'lab', anchor = 'middle', op = 1) => { if (op > 0.01) SV += `<text class="${cls}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" opacity="${op.toFixed(2)}">${s}</text>`; };
  const grande = (x, y, s, op = 1, size = 150, col = RED) => { if (op > 0.01) SV += `<text class="dim" style="font-size:${size}px;stroke-width:14px;fill:${col}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" opacity="${op.toFixed(2)}">${s}</text>`; };
  const guia = (a, b, op = 1, col = RED) => { if (op > 0.01) SV += `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${col}" stroke-width="2.5" opacity="${op.toFixed(2)}"/><circle cx="${a[0].toFixed(1)}" cy="${a[1].toFixed(1)}" r="6" fill="${col}" stroke="#F2F1EC" stroke-width="2.5" opacity="${op.toFixed(2)}"/>`; };
  const etiqueta = (p3, txt, op, dx = 0, dyy = -90, cls = 'labr', col = RED) => { const a = proj(p3), b = [a[0] + dx, a[1] + dyy]; guia(a, b, op, col); text(b[0], b[1] + (dyy < 0 ? -14 : 32), txt, cls, 'middle', op); };
  const poly = (r, x, fill, op = 1, extra = '') => { SV += `<polygon points="${r.map(([u, y]) => proj(V(x, y, -u)).map(q => q.toFixed(1)).join(',')).join(' ')}" fill="${fill}" opacity="${op.toFixed(2)}" ${extra}/>`; };
  const lin = (a, b, x, col = INKC, w = 2, op = 1) => { const p = proj(V(x, a[1], -a[0])), q = proj(V(x, b[1], -b[0])); SV += `<line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}" stroke="${col}" stroke-width="${w}" opacity="${op.toFixed(2)}"/>`; };
  const ver = (...g) => { for (const q of [gEd, gCl, gEnt, gCol, gCas, gBlq, gNav]) q.visible = g.includes(q); ARCO.visible = SOL.visible = false; CU.visible = true; CM.visible = false; gCl.scale.set(1, 1, 1); };
  const TG = V(0, 14, 0), entorno = (t, op = 1) => { for (const [l, b] of [[lCalle, 1], [lCosta, 1], [lAgua, 1]]) setLineOpacity(l, op * b); for (const [R, f] of ROT) R.rotation.x = f * 6 + t * 1.4; };
  // ola que recorre las escamas de sur a norte: se levantan y se quedan encendidas
  const ola = (e, f, enc = 1) => { const p = (e.u + 36) / 72 + 0.18 * (e.y / 33) + 0.05 * (e.r - 0.5), x = f - p, w = Math.exp(-Math.pow((x - 0.05) / 0.07, 2)); return { sube: 0.9 * w, abre: 0.75 * w, rojo: enc * ss(x / 0.08) }; };
  const fijo = (rojo) => () => ({ rojo });
  { const o = PC.E.slice().sort((a, b) => (a.u + a.r * 5) - (b.u + b.r * 5)); o.forEach((e, i) => { e.rk = (i + 0.5) / o.length; }); }
  const nivel = (n) => (e) => { const x = (n - e.rk) / 0.02, w = n > 0.01 && n < 0.99 ? Math.exp(-Math.pow((n - e.rk) / 0.03, 2)) : 0; return { rojo: ss(x + 0.5), abre: 0.4 * w }; };
  const lado = V(58, 0, 62);                                                      // dónde se pone la copia: delante y a la izquierda
  const par = (u0, az0, az1, u) => cam(V(24, 10, 26), lerp(az0, az1, u), lerp(20, 27, u0), lerp(88, 122, u0), lerp(120, 60, u0));   // encuadre de los dos edificios
  const pie = (y, a, b, op, col = RED) => { grande(540, y, a, op, 120, col); text(540, y + 54, b, col === RED ? 'labr' : 'lab', 'middle', op); };
  const centro = (r, x) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [u, y] of r) { a = Math.min(a, u); b = Math.max(b, u); c = Math.min(c, y); d = Math.max(d, y); } return V(x, (c + d) / 2, -(a + b) / 2); };
  const SC = [
    // 0 · la pregunta; en el fotograma 0 la ola roja ya va por la mitad de las escamas
    [0, 3.8, (u, t) => { ver(gEd, gEnt, gNav); entorno(t); PL.pon(e => ola(e, 0.42 + 1.05 * ss(u / 0.62)));
      cam(TG, lerp(70, 60, u), lerp(17, 20, u), lerp(80, 88, ss(u)), 120); }],
    // 1 · el conflicto: según los arquitectos da para otro edificio igual; según la dueña, no tanto
    [3.8, 9.2, (u, t) => { const a = ss((u - 0.04) / 0.2); ver(gEd, gCl, gEnt); entorno(t, 0.6); PL.pon(fijo(1)); gCl.position.copy(lado); gCl.scale.y = Math.max(0.002, a); gCl.visible = a > 0.01;
      PC.pon(nivel(u < 0.56 ? ss((u - 0.14) / 0.24) : lerp(0.35, 0.98, 0.5 + 0.5 * Math.cos((u - 0.56) * 24) * (1 - 0.25 * (u - 0.56) / 0.44)))); par(ss(u / 0.26), 60, 56, u);
      if (u < 0.55) pie(1490, '×2', TX('SEGÚN SUS ARQUITECTOS', 'SAY ITS ARCHITECTS'), ss((u - 0.3) / 0.06)); else pie(1490, TX('¿×2?', '×2?'), TX('SEGÚN SU DUEÑA', 'SAYS ITS OWNER'), ss((u - 0.57) / 0.05), INKC); }],
    // 2 · primer truco: las 2.270 placas, puestas una a una
    [9.2, 14.2, (u, t) => { ver(gEd, gEnt, gNav); entorno(t); const q = ss(u / 0.18), r = clamp((u - 0.2) / 0.6); let n = 0;
      PL.pon(e => { const o = e.y / 33 * 0.75 + e.r * 0.25, f = clamp((r * 1.12 - o) / 0.12), s = u < 0.19 ? 1 - q : ss(f); if (u >= 0.19 && f > 0.5) n++; return { s, sube: (1 - s) * 16, rojo: u < 0.19 ? 1 : 1 - ss((r * 1.12 - o) / 0.3) }; });
      cam(TG, lerp(56, 74, ss(u)), 20, 84, 120); const N = u < 0.19 ? 0 : r >= 0.999 ? 2270 : n; pie(1490, String(N).replace(/\B(?=(\d{3})+$)/g, N > 999 ? TX('.', ',') : ''), TX('PLACAS SOLARES', 'SOLAR PANELS'), ss((u - 0.18) / 0.06)); }],
    // 3 · segundo truco: la forma. El rojo de cada placa es lo que recibe de verdad según el ángulo con el sol (equinoccio, 24° N)
    [14.2, 20, (u, t) => { ver(gEd, gEnt); entorno(t, 0.6); const h = lerp(-68, 60, clamp((u - 0.02) / 0.95)), S = dirSol(h); PL.pon(e => ({ rojo: Math.pow(Math.max(0, e.N.dot(S)), 1.6) * 1.05 }));
      ARCO.visible = true; SOL.position.copy(S).multiplyScalar(RS); cam(V(0, 20, 0), lerp(42, 20, ss(u)), lerp(19, 23, u), 116, 60);
      const p = proj(SOL.position), n = h < -30 ? 0 : h < 30 ? 1 : 2; SV += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="36" fill="${RED}" stroke="#F2F1EC" stroke-width="8"/>`; text(clamp(p[0], 110, 970), p[1] - 58, TX(['MAÑANA', 'MEDIODÍA', 'TARDE'], ['MORNING', 'MIDDAY', 'AFTERNOON'])[n], 'labr', 'middle', 1); }],
    // 4 · tercer truco: lo que hay dentro (sección esquemática)
    [20, 25.4, (u, t) => { ver(gEd); const a = ss(u / 0.14); CU.visible = a < 0.5; CM.visible = !CU.visible;
      PL.pon(e => e.c.x > 0.3 || (e.k >= 100 && e.c.x > -0.6) ? { s: 1 - a, sube: a * 14, rojo: 0 } : { rojo: 0 }); cam(V(0, 15, 0), lerp(50, 82, ss(u / 0.42)), lerp(24, 7, ss(u / 0.42)), lerp(92, 70, ss(u / 0.5)), lerp(60, 40, ss(u / 0.42)));
      if (a >= 0.5) { const o = ss((a - 0.5) / 0.5); lin([-60, 0], [60, 0], 0, INKC, 3, o); poly(D.PERF, 0, INKC, o); const ta = ss((u - 0.46) / 0.1), al = ss((u - 0.34) / 0.1), of = ss((u - 0.62) / 0.1);
        for (const l of D.LOC) { poly(l.r, 0, '#F2F1EC', o); const k = l.t === 'taller' ? ta : l.t === 'almacen' ? al : 0; if (k > 0) poly(l.r, 0, RED, k * (l.t === 'taller' ? 1 : 0.62)); }
        // cajas en el almacén y puente grúa en el taller
        for (const l of D.LOC) if (l.t === 'almacen') { const us = l.r.map(q => q[0]), ys = l.r.map(q => q[1]), y0 = Math.min(...ys), u0 = Math.min(...us) + 2.4, u1 = Math.max(...us) - 1.2; for (let q = u0, i = 0; q < u1 - 1.6; q += 2.5, i++) { const h = 0.9 + 1.1 * rnd(i * 7 + y0); if (![[q, y0 + h + 0.4], [q + 1.7, y0 + h + 0.4], [q, y0 + 0.2], [q + 1.7, y0 + 0.2]].every(c => pointInRing(c, l.r))) continue; poly([[q, y0], [q + 1.7, y0], [q + 1.7, y0 + h], [q, y0 + h]], 0, '#F2F1EC', o * 0.95, `stroke="${INKC}" stroke-width="2"`); } }
        const g = -1 + 17 * (0.5 - 0.5 * Math.cos(t * 1.1)); lin([-2.4, 10.3], [22.5, 10.3], 0, '#F2F1EC', 7, o); lin([g + 2, 10.3], [g + 2, 6.2], 0, '#F2F1EC', 3, o); poly([[g, 3.4], [g + 4, 3.4], [g + 4, 6.2], [g, 6.2]], 0, '#F2F1EC', o, `stroke="${INKC}" stroke-width="2"`);
        const eti = (p, s, op, dx, dy, cls, col) => etiqueta(p, s, op, dx, dy, cls, col); eti(V(0, 4, 26), TX('ALMACÉN', 'STORAGE'), al, -10, 190); eti(V(0, 2, -14), TX('TALLER', 'WORKSHOP'), ta, 10, 190); eti(V(0, 27, -20), TX('OFICINAS', 'OFFICES'), of, 60, -150, 'lab', INKC); } }],
    // 5 · lo que gasta cada metro cuadrado al año: bloques de 50 kWh (oficina tipo en Taiwán, 200; Sun Rock, 55 previstos)
    [25.4, 30.6, (u, t) => { ver(gCol); for (const b of BLQ) { const f = ss((u + 0.03 - (b.col ? 0.03 : 0.07 * b.i)) / 0.1); b.m.visible = f > 0.01; b.m.position.y = b.y + (1 - f) * 5; } cam(V(0, 8.2, 0), lerp(24, 34, u), 18, 22.5, 40);
      const a = proj(V(-4.6, 0, 0)), b = proj(V(4.6, 0, 0)), o1 = ss((u - 0.3) / 0.08), o2 = ss((u - 0.42) / 0.08); grande(a[0], 1510, '200', o1, 100, INKC); text(a[0], 1560, TX('OFICINA', 'OFFICE'), 'lab', 'middle', o1); grande(b[0], 1510, '55', o2, 100); text(b[0], 1560, 'SUN ROCK', 'labr', 'middle', o2);
      text(540, 1608, TX('kWh POR m² AL AÑO', 'kWh PER m² PER YEAR'), 'labs', 'middle', o2); }],
    // 6 · la respuesta: +100 % según MVRDV; +35 % según la previsión de Taipower de 2023
    [30.6, 37, (u, t) => { ver(gEd, gCl, gEnt); entorno(t, 0.6); PL.pon(fijo(1)); const b = ss((u - 0.36) / 0.22), n = lerp(1, 0.35, b); PC.pon(nivel(n >= 0.999 ? 1.1 : n)); gCl.position.copy(lado); par(1, 52, 58, u);
      pie(1490, '+' + Math.round(n * 100) + TX(' %', '%'), u < 0.36 ? 'MVRDV · 2026' : b < 0.97 ? '' : 'TAIPOWER · 2023', u < 0.36 ? ss(u / 0.06) : 1, RED); }],
    // 7 · lo que sobra: de 250.000 a 500.000 kWh al año, entre 75 y 150 hogares españoles
    [37, 41.5, (u, t) => { ver(gEd, gCas); PL.pon(e => ola(e, 0.1 + 1.6 * clamp(u / 0.4))); const n1 = 75 * clamp((u - 0.1) / 0.26), n2 = 75 * clamp((u - 0.5) / 0.26);
      for (const c of CASAS) c.m.material = c.n < n1 ? mRojo : c.n >= 75 && c.n - 75 < n2 ? mPost : mPapel; cam(V(74, 0, 0), lerp(86, 81, u), 36, 170, 100);
      pie(1515, u < 0.5 ? '75' : '75–150', TX('HOGARES ESPAÑOLES', 'SPANISH HOMES'), ss((u - 0.22) / 0.08)); }],
    // 8 · la pregunta final, con un bloque de pisos corriente
    [41.5, 47, (u, t) => { ver(gBlq); const f = clamp((u - 0.03) / 0.46), g = clamp((u - 0.48) / 0.3); BE.pon(e => { const o = e.k / 23, s = ss((f * 1.15 - (o * 0.85 + e.r * 0.15)) / 0.1), x = g * 1.2 - o * 0.8 - e.r * 0.05; return { s, sube: (1 - s) * 5, rojo: g > 0 ? ss(x / 0.12) : 0, abre: g > 0 ? 0.6 * Math.exp(-Math.pow((x - 0.05) / 0.07, 2)) : 0 }; });
      cam(V(0, 9, 0), lerp(46, 56, ss(u / 0.8)), 18, 32, 60); }],
  ];
  const END = SC[SC.length - 1][1];
  window.renderAt = (t) => { t = clamp(t, 0, END - 1e-4); SV = ''; for (const [a, b, fn] of SC) if (t >= a && t < b) { fn((t - a) / (b - a), t); break; } svg.innerHTML = SV; ink.render(scene, camera); };
  window.READY = true;
}
