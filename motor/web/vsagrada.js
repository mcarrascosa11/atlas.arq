// 032 · ¿Cuánto de la Sagrada Família llegó a ver Gaudí?
// Gaudí murió en 1926 con una sola torre acabada (Bernabé) y el resto de la fachada del Nacimiento casi terminada; en 1936 se quemaron
// planos y fotografías y se rompieron las maquetas de yeso; en 1965 una carta en La Vanguardia (Le Corbusier, Miró, Tàpies…) pidió parar;
// las obras siguieron y en 2026 la torre de Jesús llegó a 172,5 m (iglesia más alta del mundo).
// Datos: motor/web/v032.json (motor/scripts/v032_build.py, OpenStreetMap + alturas oficiales del templo). Cuerpo del templo esquemático.
// Pautas nuevas: la pregunta entera en el fotograma 0, un solo protagonista, bermellón visible, un cambio cada 2–4 s, rótulos de ≤3 palabras.
import { THREE, W, H, PAPER, viewToWorld, fillMat, lineMat, setLineOpacity, segs, geomFrom, prism } from './lib.js';
import { makeInkPass } from './ink2.js';
const $ = (id) => document.getElementById(id);
const EN = new URLSearchParams(location.search).get('lang') === 'en';
const TX = (es, en) => EN ? en : es;
const RED = '#E2401C', D2R = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, lerp = (a, b, u) => a + (b - a) * u;
const mk = () => ({ P: [], B: [], T: [], E: [] });
const Z = (p) => [p[0], -p[1]];                                                // mapa (x este, y norte) -> escena (x, z sur)
const rnd = (k) => { const s = Math.sin(k * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export async function init() {
  await Promise.all([document.fonts.load("24px SM"), document.fonts.load("700 44px SG")]);
  const D = await (await fetch('v032.json')).json();
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.setClearColor(PAPER); $('stage').appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 8000);
  const M = (c, o = {}) => fillMat(c, { hatch: 0, side: o.side ?? 0.93, shade: o.shade ?? 0.82, windows: 0, top: o.top ?? 1 });
  const mPapel = M('#F4F2EC'), mCtx = M('#F2F1EC', { side: 0.97, shade: 0.93 }), mRojo = M(RED, { side: 0.9, shade: 0.78 }), mPost = M('#EE9478', { side: 0.92, shade: 0.8 });
  const [CX, CY] = D.C, C = new THREE.Vector3(CX, 0, -CY);
  // ---- piezas: cada una es una malla con la base en y=0 local (crece o se hunde con scale.y) y su contorno «fantasma» (maqueta)
  const PZ = [];                                                                  // {m, g (fantasma), y0, tipo: 'gaudi'|'post', orden, nombre}
  const fantM = lineMat(RED, 1.6); fantM.dashed = true; fantM.dashSize = 2.2; fantM.gapSize = 1.6;
  function pieza(A, Lpos, y0, tipo, orden, nombre = '') {
    const m = new THREE.Mesh(geomFrom(A.P, A.B, A.T), mPapel); m.frustumCulled = false; m.position.y = y0; scene.add(m);
    let g = null; if (Lpos && Lpos.length) { g = segs(Lpos, fantM, 4); g.frustumCulled = false; g.position.y = y0; g.visible = false; scene.add(g); }
    const p = { m, g, y0, tipo, orden, nombre }; PZ.push(p); return p;
  }
  // prisma desde y=0 local hasta h, con su fantasma (contorno de arriba y aristas verticales cada pocos vértices)
  function caja(ring, h, y0, tipo, orden, nombre) {
    const A = mk(); prism(ring, 0, h, 0, A.P, A.B, A.T, A.E, {}); const L = [], n = ring.length, paso = Math.max(1, Math.round(n / 10));
    for (let i = 0; i < n; i++) { const a = ring[i], b = ring[(i + 1) % n]; L.push(a[0], h, a[1], b[0], h, b[1]); if (i % paso === 0) L.push(a[0], 0, a[1], a[0], h, a[1]); }
    return pieza(A, L, y0, tipo, orden, nombre);
  }
  // torre de perfil parabólico: recta hasta yt y luego r = r0·√((h−y)/(h−yt)); se puede recortar entre ya y yb (alturas locales)
  function torre(x, z, r0, h, yt, lados, y0, tipo, orden, nombre, ya = 0, yb = null, perfil = null) {
    yb = yb ?? h; const N = 26, rad = perfil || ((y) => y <= yt ? r0 : r0 * Math.sqrt(Math.max(0, (h - y) / (h - yt))));
    const ys = []; for (let i = 0; i <= N; i++) { const y = ya + (yb - ya) * i / N; ys.push(y); }
    const A = mk(), L = [], ang = (k) => (k / lados) * Math.PI * 2 + Math.PI / lados;
    const pt = (y, k) => { const r = Math.max(0.02, rad(y)); return [x + Math.cos(ang(k)) * r, y - ya, z + Math.sin(ang(k)) * r]; };
    for (let i = 0; i < N; i++) for (let k = 0; k < lados; k++) {
      const a = pt(ys[i], k), b = pt(ys[i], k + 1), c = pt(ys[i + 1], k + 1), d = pt(ys[i + 1], k);
      A.P.push(...a, ...c, ...b, ...a, ...d, ...c); for (let q = 0; q < 6; q++) { A.B.push(0); A.T.push(yb - ya); }
    }
    if (rad(yb) > 0.05) { const cTop = [x, yb - ya, z]; for (let k = 0; k < lados; k++) { const b = pt(yb, k), c = pt(yb, k + 1); A.P.push(...cTop, ...c, ...b); for (let q = 0; q < 3; q++) { A.B.push(0); A.T.push(yb - ya); } } }
    for (let i = 0; i <= N; i += 4) for (let k = 0; k < 12; k++) { const a = pt(ys[i], k * lados / 12), b = pt(ys[i], (k + 1) * lados / 12); L.push(...a, ...b); }
    for (let k = 0; k < 6; k++) for (let i = 0; i < N; i++) { const a = pt(ys[i], k * lados / 6), b = pt(ys[i + 1], k * lados / 6); L.push(...a, ...b); }
    return pieza(A, L, y0 + ya, tipo, orden, nombre);
  }
  // ---- Eixample (contexto, no cambia)
  { const A = mk(); for (const b of D.CTX) prism(b.r.map(Z), 0, b.h, 0, A.P, A.B, A.T, A.E, {}); const m = new THREE.Mesh(geomFrom(A.P, A.B, A.T), mCtx); m.frustumCulled = false; scene.add(m); }
  // ---- cuerpo del templo: brazo del Nacimiento y ábside (Gaudí), el resto después
  for (const r of D.ZNAC) caja(r.map(Z), 45, 0, 'gaudi', 0, 'nacimiento');
  for (const r of D.ZABS) caja(r.map(Z), 30, 0, 'gaudi', 0, 'absis');
  for (const r of D.ZRES) caja(r.map(Z), 45, 0, 'post', 3, 'cuerpo');
  for (const s of D.SAC) { const ring = s.r.map(Z); const p = caja(ring, s.h - s.rh, 0, 'post', 4, 'sacristia');
    let cx = 0, cz = 0; for (const q of ring) { cx += q[0] / ring.length; cz += q[1] / ring.length; } const A = mk(), hb = s.h - s.rh;
    for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; A.P.push(a[0], hb, a[1], cx, s.h, cz, b[0], hb, b[1]); for (let q = 0; q < 3; q++) { A.B.push(0); A.T.push(s.h); } }
    pieza(A, [], 0, 'post', 4, 'sacristia-tejado'); }
  const bases = D.BASE.slice().sort((a, b) => a.h - b.h); let yb = 45;
  for (const b of bases) { caja(b.r.map(Z), b.h - yb, yb, 'post', 5, 'crucero'); yb = b.h; }
  // ---- torres
  const TT = Object.fromEntries(D.T.map(t => [t.n, t]));
  let BERN = null; const NACT = [];
  for (const t of D.T) {
    const [x, z] = Z([t.x, t.y]), yt = t.h - t.rh, lados = Math.max(8, Math.min(14, t.lados || 10));
    if (t.n === 'Torre de Jesús') continue;
    if (D.NAC.includes(t.n)) {
      if (t.n === 'Torre de Bernabeu') { BERN = torre(x, z, t.r, t.h, yt, lados, 0, 'gaudi', 0, t.n); BERN.m.material = mRojo; BERN.top = new THREE.Vector3(x, t.h, z); }
      else { const corte = t.h * 0.86; NACT.push(torre(x, z, t.r, t.h, yt, lados, 0, 'gaudi', 0, t.n, 0, corte)); torre(x, z, t.r, t.h, yt, lados, 0, 'post', 1, t.n + ' (remate)', corte, t.h); }
    } else if (D.PAS.includes(t.n)) torre(x, z, t.r, t.h, yt, lados, 0, 'post', 2, t.n);
    else if (t.n === 'Torre de la Mare de Déu') torre(x, z, t.r, t.h - 30, t.h - 30 - t.rh, 14, 30, 'post', 6, t.n);
    else torre(x, z, t.r * 1.15, t.h - 80, t.h - 80 - 50, 8, 80, 'post', 7, t.n);                       // evangelistas: sobre el crucero
  }
  // torre de Jesús: escalonado de OSM (radio por altura) hasta 155,5 m y la cruz de 17 m (13,5 m de ancho) hasta 172,5 m
  const JT = [[80, 11.0], ...D.TIER.filter(q => q[0] >= 110), [155.5, 3.0]];
  const radJ = (y) => { y += 80; for (let i = 1; i < JT.length; i++) if (y <= JT[i][0]) { const u = (y - JT[i - 1][0]) / (JT[i][0] - JT[i - 1][0]); return lerp(JT[i - 1][1], JT[i][1], u); } return 3.0; };
  const JES = torre(C.x, C.z, 11, 75.5, 75.5, 12, 80, 'post', 8, 'Torre de Jesús', 0, 75.5, radJ);
  { const A = mk(), L = [], bx = (x0, x1, y0, y1, z0, z1) => prism([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, y1, 0, A.P, A.B, A.T, A.E, {});
    const a = 1.5, cy = 11.5; bx(C.x - a, C.x + a, 0, 17, C.z - a, C.z + a); bx(C.x - 6.75, C.x + 6.75, cy - a, cy + a, C.z - a, C.z + a); bx(C.x - a, C.x + a, cy - a, cy + a, C.z - 6.75, C.z + 6.75);
    L.push(C.x, 0, C.z, C.x, 17, C.z, C.x - 6.75, cy, C.z, C.x + 6.75, cy, C.z, C.x, cy, C.z - 6.75, C.x, cy, C.z + 6.75);
    var CRUZ = pieza(A, L, 155.5, 'post', 9, 'cruz'); }
  const POST = PZ.filter(p => p.tipo === 'post'), ORD = [...new Set(POST.map(p => p.orden))].sort((a, b) => a - b);
  // ---- estado de cada pieza: f = 0 (no está) … 1 (entera); color 'blanco' | 'rojo'
  const estado = (fn) => { for (const p of PZ) { const f = clamp(fn(p)); p.m.scale.y = Math.max(1e-4, f); p.m.visible = f > 0.002; }
    if (JES.m.scale.y < 0.999) CRUZ.m.visible = false; };                         // la cruz solo sobre la torre de Jesús acabada
  const colores = (post) => { for (const p of PZ) p.m.material = p === BERN && !post ? mRojo : (post && p.tipo === 'post' ? mPost : mPapel); };
  const fantasmas = (fn) => { for (const p of PZ) if (p.g) { const v = fn(p); p.g.visible = v > 0.01; p.g.scale.y = Math.max(1e-4, typeof v === 'number' ? Math.min(v, 1.6) : 1); } };
  const sinFantasmas = () => { for (const p of PZ) if (p.g) p.g.visible = false; };
  // crecer por orden: el orden k ocupa el tramo [k/n, (k+1)/n] de la fracción u
  const porOrden = (u, p, solape = 0.6) => { if (p.tipo === 'gaudi') return 1; const k = ORD.indexOf(p.orden), n = ORD.length; return ss((u * (n + solape) - k) / (1 + solape)); };
  // ---- cámara y rótulos
  const ink = makeInkPass(renderer, W, H);
  const proj = (p) => { const v = (p.isVector3 ? p.clone() : new THREE.Vector3(...p)).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
  function cam(tg, az, el, z, dy = 0) {
    camera.left = -z * W / H; camera.right = z * W / H; camera.top = z; camera.bottom = -z; const d = 3000; camera.far = 2 * d + 4000; az *= D2R; el *= D2R;
    camera.position.set(tg.x + Math.sin(az) * Math.cos(el) * d, tg.y + Math.sin(el) * d, tg.z + Math.cos(az) * Math.cos(el) * d);
    camera.up.set(0, 1, 0); camera.lookAt(tg.x, tg.y, tg.z); camera.updateMatrixWorld();
    camera.position.addScaledVector(new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1), dy * 2 * z / H);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(); viewToWorld.value.setFromMatrix4(camera.matrixWorld);
  }
  const svg = $('ov'); let SV = '';
  const text = (x, y, s, cls = 'lab', anchor = 'middle', op = 1) => { if (op > 0.01) SV += `<text class="${cls}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" opacity="${op.toFixed(2)}">${s}</text>`; };
  const grande = (x, y, s, op = 1, size = 150, col = RED) => { if (op > 0.01) SV += `<text class="dim" style="font-size:${size}px;stroke-width:14px;fill:${col}" x="${x}" y="${y}" text-anchor="middle" opacity="${op.toFixed(2)}">${s}</text>`; };
  const guia = (a, b, op = 1, col = RED) => { if (op > 0.01) SV += `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${col}" stroke-width="2.5" opacity="${op.toFixed(2)}"/><circle cx="${a[0].toFixed(1)}" cy="${a[1].toFixed(1)}" r="6" fill="${col}" stroke="#F2F1EC" stroke-width="2.5" opacity="${op.toFixed(2)}"/>`; };
  // encuadres: vista desde el noreste (fachada del Nacimiento de frente, Bernabé a la izquierda)
  const TG = (y) => new THREE.Vector3(CX + 4, y, -CY - 2);
  const NAC = new THREE.Vector3(...[TT['Torre de Simó'].x * 0.5 + TT['Torre de Judes Tadeu'].x * 0.5, 0, -(TT['Torre de Simó'].y * 0.5 + TT['Torre de Judes Tadeu'].y * 0.5)]);
  const etiqueta = (p3, txt, op, dx = 150, dyy = -60, cls = 'labr', col = RED) => { const a = proj(p3), b = [a[0] + dx, a[1] + dyy]; guia(a, b, op, col); text(b[0] + (dx > 0 ? 8 : -8), b[1] + 9, txt, cls, dx > 0 ? 'start' : 'end', op); };
  const SC = [
    // 0 · la pregunta, con el templo entero de hoy y la torre de Bernabé en rojo; desde el fotograma 0, la cámara gira despacio
    [0, 4.5, (u) => { estado(() => 1); colores(false); sinFantasmas(); const k = ss(u);
      cam(TG(86), lerp(126, 136, u), lerp(12, 14, k), 170, 84); }],
    // 1 · 1926: se va todo lo que se hizo después; queda la fachada del Nacimiento con Bernabé acabada y el ábside
    [4.5, 9.5, (u) => { colores(false); sinFantasmas(); const q = ss((u - 0.04) / 0.5); estado((p) => p.tipo === 'gaudi' ? 1 : 1 - ss((q * (ORD.length + 0.6) - (ORD.length - 1 - ORD.indexOf(p.orden))) / 1.6));   // se hunde de lo último a lo primero
      const k = ss(u); cam(TG(86).lerp(NAC.clone().setY(58), ss((u - 0.3) / 0.7)), lerp(136, 142, u), lerp(14, 12, k), lerp(170, 128, ss((u - 0.3) / 0.7)), lerp(84, 70, ss((u - 0.3) / 0.7)));
      etiqueta(BERN.top.clone().setY(80), TX('SANT BERNABÉ · 1925', 'ST BARNABAS · 1925'), ss((u - 0.55) / 0.1), -170, -30); }],
    // 2 · maquetas y planos: el resto del templo aparece como maqueta en línea discontinua
    [9.5, 14.5, (u) => { colores(false); estado((p) => p.tipo === 'gaudi' ? 1 : 0); const q = ss((u - 0.05) / 0.55);
      fantasmas((p) => p.tipo === 'post' ? (q > (ORD.indexOf(p.orden) / ORD.length) * 0.8 ? 1 : 0) : 0);
      const k = ss(u / 0.6); cam(NAC.clone().setY(58).lerp(TG(86), k), lerp(142, 132, u), lerp(12, 14, k), lerp(128, 170, k), lerp(70, 84, k));
      text(850, 820, TX('MAQUETAS', 'MODELS'), 'labr', 'middle', ss((u - 0.45) / 0.12)); text(850, 855, TX('Y PLANOS', 'AND DRAWINGS'), 'labr', 'middle', ss((u - 0.45) / 0.12)); }],
    // 3 · 1936: el taller arde; la maqueta parpadea y desaparece de abajo arriba
    [14.5, 19.5, (u) => { colores(false); estado((p) => p.tipo === 'gaudi' ? 1 : 0); const q = ss((u - 0.18) / 0.55);
      fantasmas((p) => { if (p.tipo !== 'post') return 0; const hz = ORD.indexOf(p.orden) / ORD.length; if (q > hz + 0.12) return 0; if (q > hz) return rnd(p.orden * 31 + Math.floor(u * 40)) > 0.45 ? 1 : 0; return 1; });
      setLineOpacity(fantM, 1); cam(TG(86), lerp(132, 128, u), 14, 170, 84);
      grande(850, 800, '1936', ss(u / 0.12), 120); }],
    // 4 · 1965: la fachada del Nacimiento ya rematada (1930) y la de la Pasión en obras; la carta pide parar
    [19.5, 25, (u) => { colores(false); sinFantasmas(); const a = ss(u / 0.3), b = ss((u - 0.25) / 0.4);
      estado((p) => p.tipo === 'gaudi' ? 1 : p.orden === 1 ? a : p.orden === 2 ? 0.42 * b : 0);
      cam(TG(86), lerp(128, 118, u), lerp(14, 16, u), 170, 84);
      grande(850, 800, '1965', ss((u - 0.05) / 0.12), 120);
      text(850, 850, TX('CARTA EN', 'LETTER IN'), 'labr', 'middle', ss((u - 0.25) / 0.12)); text(850, 885, 'LA VANGUARDIA', 'labr', 'middle', ss((u - 0.25) / 0.12)); }],
    // 5 · «sin planos, todo sería improvisar»: la maqueta cambia de altura a saltos, como si nadie supiera cómo seguir
    [25, 30, (u) => { colores(false); estado((p) => p.tipo === 'gaudi' ? 1 : p.orden === 1 ? 1 : p.orden === 2 ? 0.42 : 0);
      const salto = Math.floor(u * 12); fantasmas((p) => p.tipo === 'post' && p.orden > 1 ? (p.orden === 2 ? 0 : 0.55 + 0.8 * rnd(p.orden * 7 + salto * 13 + p.m.id)) : 0);
      cam(TG(86), lerp(118, 112, u), 16, 176, 84);
      text(850, 820, TX('¿CÓMO SEGUIR?', 'HOW TO GO ON?'), 'labr', 'middle', ss((u - 0.3) / 0.12)); }],
    // 6 · no se paró: crece todo hasta la cruz de la torre de Jesús (172,5 m)
    [30, 37, (u) => { colores(false); sinFantasmas(); const q = ss((u - 0.02) / 0.78);
      estado((p) => p.tipo === 'gaudi' || p.orden === 1 ? 1 : p.orden === 2 ? Math.max(0.42, porOrden(q, p)) : porOrden(q, p));
      cam(TG(86), lerp(112, 124, u), lerp(16, 12, u), lerp(176, 172, u), 84);
      const o = ss((u - 0.82) / 0.08); etiqueta(new THREE.Vector3(C.x, 172.5, C.z), TX('172,5 M · 2026', '172.5 M · 2026'), o, 150, 95); }],
    // 7 · en rojo lo que se hizo después de Gaudí; en blanco, lo que vio
    [37, 43, (u) => { estado(() => 1); sinFantasmas(); colores(u > 0.1); const k = ss(u / 0.75); cam(TG(lerp(86, 70, k)), lerp(124, 62, k), lerp(12, 30, k), lerp(172, 182, k), lerp(84, 70, k));
      etiqueta(NAC.clone().setY(46), TX('LO QUE VIO GAUDÍ', 'WHAT GAUDÍ SAW'), ss((u - 0.75) / 0.1), -150, 120, 'lab', '#1A1B20'); }],
    // 8 · la pregunta abierta: quieto, con el templo en rojo y blanco
    [43, 50, (u) => { estado(() => 1); sinFantasmas(); colores(true); cam(TG(70), lerp(62, 56, ss(u / 0.7)), 30, 182, 70);
      etiqueta(NAC.clone().setY(46), TX('LO QUE VIO GAUDÍ', 'WHAT GAUDÍ SAW'), 1, -150, 120, 'lab', '#1A1B20'); }],
  ];
  const END = SC[SC.length - 1][1];
  window.renderAt = (t) => { t = clamp(t, 0, END - 1e-4); SV = ''; for (const [a, b, fn] of SC) if (t >= a && t < b) { fn((t - a) / (b - a), t); break; } svg.innerHTML = SV; ink.render(scene, camera); };
  window.READY = true;
}
