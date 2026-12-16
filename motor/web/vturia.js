// 031 · Jardín del Turia (Valencia). Riada del 14/10/1957, Plan Sur (cauce nuevo de unos 12 km por el sur, para 5.000 m³/s),
// plan de una autopista por el cauce viejo, lema vecinal «El llit del Túria és nostre i el volem verd», jardín inaugurado en 1986.
// Datos en motor/web/v031.json (motor/scripts/v031_build.py, todo de OpenStreetMap): cauce viejo = unión de los tramos del jardín;
// edificios con su número de plantas; puentes; calles; cauce nuevo y costa. El cauce se dibuja hundido 6 m (esquema, sin rótulo de cota).
import { THREE, W, H, PAPER, viewToWorld, fillMat, lineMat, segs, geomFrom, prism, slab } from './lib.js';
import { makeInkPass } from './ink2.js';
const $ = (id) => document.getElementById(id);
const EN = new URLSearchParams(location.search).get('lang') === 'en';
const TX = (es, en) => EN ? en : es;
const INK = '#1A1B20', RED = '#E2401C', D2R = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, lerp = (a, b, u) => a + (b - a) * u;
const lerpLog = (a, b, u) => Math.exp(lerp(Math.log(a), Math.log(b), u));
const mk = () => ({ P: [], B: [], T: [], E: [] });
const mesh = (A, M) => { const m = new THREE.Mesh(geomFrom(A.P, A.B, A.T), M); m.frustumCulled = false; return m; };
const FONDO = -6;                                                              // suelo del cauce (esquema)
const Z = (p) => [p[0], -p[1]];                                                // mapa (x este, y norte) -> escena (x, z sur)
const area = (r) => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
export async function init() {
  await Promise.all([document.fonts.load("24px SM"), document.fonts.load("700 44px SG")]);
  const D = await (await fetch('v031.json')).json();
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.setClearColor(PAPER); $('stage').appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 8000);
  const M = (c, o = {}) => fillMat(c, { hatch: 0, side: o.side ?? 0.93, shade: o.shade ?? 0.82, windows: 0, top: o.top ?? 1 });
  const G = {}; const grp = (n, parent = scene) => { const g = new THREE.Group(); parent.add(g); G[n] = g; return g; };
  const addL = (g, pos, mat, ro = 3) => { if (!pos.length) return null; const l = segs(pos, mat, ro); l.frustumCulled = false; g.add(l); return l; };
  // ---- suelo de la ciudad (con el hueco del cauce), paredes y fondo del cauce
  let BED = D.BED.map(Z); if (area(BED) < 0) BED = BED.slice().reverse();
  grp('suelo');
  { const A = mk(), R = 30000; slab([[-R, -R], [R, -R], [R, R], [-R, R]], [BED], 0, null, A.P, A.B, A.T, A.E, false); G.suelo.add(mesh(A, M('#F2F1EC', { top: 1 }))); }
  { const A = mk(); const n = BED.length;                                          // paredes mirando hacia dentro del cauce
    for (let i = 0; i < n; i++) { const a = BED[i], b = BED[(i + 1) % n]; const A0 = [a[0], FONDO, a[1]], B0 = [b[0], FONDO, b[1]], A1 = [a[0], 0, a[1]], B1 = [b[0], 0, b[1]];
      A.P.push(...A0, ...B1, ...A1, ...A0, ...B0, ...B1); for (let k = 0; k < 6; k++) { A.B.push(FONDO); A.T.push(0); } }
    G.suelo.add(mesh(A, M('#E9E5DB', { side: 0.95, shade: 0.86 }))); }
  { const A = mk(); slab(BED, [], FONDO, null, A.P, A.B, A.T, A.E, false); G.suelo.add(mesh(A, M('#EEEBE3'))); }
  // ---- puentes: tablero de 1,4 m enrasado con la calle
  grp('puentes'); { const A = mk(); for (const r of D.BR) prism(r.map(Z), -1.4, 0, 0, A.P, A.B, A.T, A.E, {}); G.puentes.add(mesh(A, M('#F0EEE7', { side: 0.9, shade: 0.8 }))); }
  // ---- edificios: los de la ciudad y los que hoy están dentro del cauce (Ciutat de les Arts, Palau de la Música…), aparte
  const bM = M('#F4F2EC');
  grp('ciudad'); grp('encauce');
  { const A = mk(), C = mk(); for (const b of D.B) { const X = b.c ? C : A; prism(b.r.map(Z), b.c ? FONDO + b.b : b.b, b.c ? FONDO + b.h : b.h, 0, X.P, X.B, X.T, X.E, {}); }
    G.ciudad.add(mesh(A, bM)); G.encauce.add(mesh(C, bM)); }
  // ---- calles principales (planta)
  grp('calles'); { const L2 = [], L1 = []; for (const r of D.R) { const L = r.k ? L2 : L1; for (let i = 0; i < r.p.length - 1; i++) L.push(r.p[i][0], 0.1, -r.p[i][1], r.p[i + 1][0], 0.1, -r.p[i + 1][1]); }
    addL(G.calles, L2, lineMat('#A9A397', 1.3), 2); addL(G.calles, L1, lineMat('#C9C3B7', 0.9), 2); }
  // ---- costa y puerto (planta)
  grp('costa'); { const L = []; for (const c of D.COAST) for (let i = 0; i < c.length - 1; i++) L.push(c[i][0], 0.1, -c[i][1], c[i + 1][0], 0.1, -c[i + 1][1]);
    for (const p of D.PORT) for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; L.push(a[0], 0.1, -a[1], b[0], 0.1, -b[1]); }
    addL(G.costa, L, lineMat('#6F6A60', 1.6), 2); }
  // ---- agua en el cauce viejo (lámina que sube y baja) y la riada (manchas cada 40 m alrededor del cauce)
  const aguaM = M('#F3BFAD', { top: 1 });
  grp('agua'); { const A = mk(); slab(BED, [], 0, null, A.P, A.B, A.T, A.E, false); const m = mesh(A, aguaM); G.agua.add(m); G.agua.userData.m = m; }
  grp('riada'); const RIADA = D.FLOOD.map(lv => { const A = mk(); for (const [o, hs] of lv) { let r = o.map(Z); slab(r, hs.map(h => h.map(Z)), 0, null, A.P, A.B, A.T, A.E, false); }
    const m = mesh(A, aguaM); m.visible = false; G.riada.add(m); return m; });
  // ---- eje del cauce (escena) y longitudes
  const CL = D.CL.map(Z), SL = [0]; for (let i = 1; i < CL.length; i++) SL.push(SL[i - 1] + Math.hypot(CL[i][0] - CL[i - 1][0], CL[i][1] - CL[i - 1][1]));
  const LEN = SL[SL.length - 1];
  const enEje = (s) => { s = clamp(s, 0, 1) * LEN; let i = 1; while (i < SL.length - 1 && SL[i] < s) i++; const u = (s - SL[i - 1]) / (SL[i] - SL[i - 1] || 1);
    return new THREE.Vector3(lerp(CL[i - 1][0], CL[i][0], u), 0, lerp(CL[i - 1][1], CL[i][1], u)); };
  const rumbo = (s) => { const a = enEje(s - 0.01), b = enEje(s + 0.01); return Math.atan2(b.x - a.x, b.z - a.z) / D2R; };   // dirección del cauce (az de la cámara que mira a lo largo)
  // ---- la autopista del plan: cinta de 32 m por el fondo del cauce, en trozos de 100 m que aparecen de oeste a este
  grp('auto'); const AUTO = [];
  { const autoM = M('#F2B7A3', { top: 1, side: 0.9, shade: 0.8 }), rayaM = lineMat('#F2F1EC', 2.2), bordeM = lineMat(RED, 2.6);
    const off = (i, d) => { const a = CL[Math.max(0, i - 1)], b = CL[Math.min(CL.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [CL[i][0] - dz / l * d, CL[i][1] + dx / l * d]; };
    for (let i0 = 2; i0 < CL.length - 3; i0 += 5) { const i1 = Math.min(CL.length - 3, i0 + 5); const A = mk(); const ring = [];
      for (let i = i0; i <= i1; i++) ring.push(off(i, -16)); for (let i = i1; i >= i0; i--) ring.push(off(i, 16));
      prism(ring, FONDO, FONDO + 0.6, 0, A.P, A.B, A.T, A.E, {}); const g = new THREE.Group(); g.add(mesh(A, autoM));
      const Lr = [], Lb = [];
      for (let i = i0; i < i1; i++) for (const d of [-8, 8]) { const a = off(i, d), b = off(i + 1, d); Lr.push(a[0], FONDO + 0.65, a[1], lerp(a[0], b[0], 0.5), FONDO + 0.65, lerp(a[1], b[1], 0.5)); }
      for (let i = i0; i < i1; i++) for (const d of [-0.8, 0.8]) { const a = off(i, d), b = off(i + 1, d); Lb.push(a[0], FONDO + 0.65, a[1], b[0], FONDO + 0.65, b[1]); }
      addL(g, Lr, rayaM, 4); addL(g, Lb, bordeM, 4); G.auto.add(g); AUTO.push({ g, s: SL[i0] / LEN, s1: SL[i1] / LEN }); } }
  // ---- árboles del jardín: copa (esfera achatada) y tronco; crecen desde el suelo del cauce (posiciones recalculadas en cada fotograma)
  grp('arboles'); const TRE = D.TR;
  const sph = new THREE.SphereGeometry(1, 12, 6).toNonIndexed().attributes.position.array, box = new THREE.BoxGeometry(1, 1, 1).toNonIndexed().attributes.position.array;
  const nv = (sph.length + box.length) / 3, TP = new Float32Array(TRE.length * nv * 3), TB = new Float32Array(TRE.length * nv * 3);
  TRE.forEach((t, k) => { const [x, y, r, h] = t, z = -y, cy = FONDO + h - r * 0.85; let o = k * nv * 3;
    for (let i = 0; i < sph.length; i += 3) { TP[o] = x + sph[i] * r; TP[o + 1] = cy + sph[i + 1] * r * 0.85; TP[o + 2] = z + sph[i + 2] * r; TB[o] = x; TB[o + 1] = FONDO; TB[o + 2] = z; o += 3; }
    for (let i = 0; i < box.length; i += 3) { TP[o] = x + box[i] * 0.45; TP[o + 1] = FONDO + (box[i + 1] + 0.5) * (cy - FONDO); TP[o + 2] = z + box[i + 2] * 0.45; TB[o] = x; TB[o + 1] = FONDO; TB[o + 2] = z; o += 3; } });
  const tg = new THREE.BufferGeometry(); const TPOS = new Float32Array(TP); tg.setAttribute('position', new THREE.BufferAttribute(TPOS, 3));
  tg.setAttribute('aBase', new THREE.BufferAttribute(new Float32Array(TRE.length * nv).fill(FONDO), 1)); tg.setAttribute('aTop', new THREE.BufferAttribute(new Float32Array(TRE.length * nv).fill(10), 1));
  const treeMesh = new THREE.Mesh(tg, M('#E2DED2', { side: 0.94, shade: 0.84 })); treeMesh.frustumCulled = false; G.arboles.add(treeMesh);
  let lastGrow = null;
  const crece = (fn) => { const key = fn.key; if (key !== undefined && key === lastGrow) return; lastGrow = key;
    for (let k = 0; k < TRE.length; k++) { const g = clamp(fn(TRE[k][4], k)); const o0 = k * nv * 3, o1 = o0 + nv * 3;
      if (g >= 0.999) TPOS.set(TP.subarray(o0, o1), o0); else for (let o = o0; o < o1; o++) TPOS[o] = TB[o] + (TP[o] - TB[o]) * g; }
    tg.attributes.position.needsUpdate = true; };
  const todos = Object.assign(() => 1, { key: 'todos' });
  // ---- cámara (ortográfica) y capa de rótulos
  const ink = makeInkPass(renderer, W, H);
  const proj = (p) => { const v = (p.isVector3 ? p.clone() : new THREE.Vector3(...p)).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
  function cam(tg, az, el, z, dy = 0) {
    camera.left = -z * W / H; camera.right = z * W / H; camera.top = z; camera.bottom = -z; const d = z > 900 ? 3000 + z * 1.3 : 3000; camera.far = 2 * d + 4000; az *= D2R; el *= D2R;
    camera.position.set(tg.x + Math.sin(az) * Math.cos(el) * d, tg.y + Math.sin(el) * d, tg.z + Math.cos(az) * Math.cos(el) * d);
    camera.up.set(0, 1, 0); camera.lookAt(tg.x, tg.y, tg.z); camera.updateMatrixWorld();
    camera.position.addScaledVector(new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1), dy * 2 * z / H);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(); viewToWorld.value.setFromMatrix4(camera.matrixWorld);
  }
  const svg = $('ov'); let SV = '';
  const text = (x, y, s, cls = 'lab', anchor = 'middle', op = 1) => { if (op > 0.01) SV += `<text class="${cls}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" opacity="${op.toFixed(2)}">${s}</text>`; };
  const grande = (x, y, s, op = 1, size = 150, col = RED) => { if (op > 0.01) SV += `<text class="dim" style="font-size:${size}px;stroke-width:14px;fill:${col}" x="${x}" y="${y}" text-anchor="middle" opacity="${op.toFixed(2)}">${s}</text>`; };
  const line2 = (a, b, col, w, op = 1, dsh = '') => { if (op > 0.01) SV += `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${col}" stroke-width="${w}" ${dsh ? `stroke-dasharray="${dsh}"` : ''} opacity="${op.toFixed(2)}"/>`; };
  const dot = (p, r, col, op = 1) => { if (op > 0.01) SV += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r}" fill="${col}" stroke="#F2F1EC" stroke-width="2.5" opacity="${op.toFixed(2)}"/>`; };
  // polilínea del mapa (x, y norte) dibujada hasta la fracción u de su longitud en pantalla
  const traza = (pts, u, col, w, op = 1, y = 0.2, cap = 'round') => { if (op < 0.01 || u <= 0) return; const P2 = pts.map(p => proj([p[0], y, -p[1]])); let tot = 0; const Ls = [0];
    for (let i = 1; i < P2.length; i++) { tot += Math.hypot(P2[i][0] - P2[i - 1][0], P2[i][1] - P2[i - 1][1]); Ls.push(tot); }
    const lim = tot * clamp(u); let s = `M${P2[0][0].toFixed(1)} ${P2[0][1].toFixed(1)}`;
    for (let i = 1; i < P2.length; i++) { if (Ls[i] <= lim) s += `L${P2[i][0].toFixed(1)} ${P2[i][1].toFixed(1)}`; else { const f = (lim - Ls[i - 1]) / (Ls[i] - Ls[i - 1]); s += `L${lerp(P2[i - 1][0], P2[i][0], f).toFixed(1)} ${lerp(P2[i - 1][1], P2[i][1], f).toFixed(1)}`; break; } }
    SV += `<path d="${s}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="${cap}" stroke-linejoin="round" opacity="${op.toFixed(2)}"/>`;
    const k = Ls.findIndex(v => v >= lim); return k > 0 ? (() => { const f = (lim - Ls[k - 1]) / (Ls[k] - Ls[k - 1] || 1); return [lerp(P2[k - 1][0], P2[k][0], f), lerp(P2[k - 1][1], P2[k][1], f)]; })() : P2[P2.length - 1]; };
  const show = (...n) => { for (const k of Object.keys(G)) G[k].visible = n.includes(k); };
  const nivel = (y, op = 1) => { const m = G.agua.userData.m; m.position.y = y; G.agua.visible = y > FONDO + 0.05 && op > 0.01; };
  const riada = (k) => { RIADA.forEach((m, i) => m.visible = i === k); G.riada.position.y = 1.2; };
  const autoHasta = (s0, s1 = 1) => { for (const a of AUTO) a.g.visible = a.s >= s0 - 1e-6 && a.s1 <= s1 + 1e-6; };
  // puntos de referencia: centro de la planta (entre el cauce viejo y el nuevo) y del plano final
  const CEN = new THREE.Vector3(-500, 0, 1900), FIN = new THREE.Vector3(-450, 0, 175);
  const NRI = Math.min(RIADA.length - 1, 10);                                   // la riada llega hasta 400 m del cauce
  // plano a lo largo del cauce: la cámara mira aguas abajo desde un poco detrás y a un lado
  const largo = (s, lado, el, z, dy = 90, y = -3) => { const t = enEje(s); cam(t.setY(y), rumbo(s) + 180 + lado, el, z, dy); };
  const AZ1 = rumbo(0.385) + 180 + 18;                                           // última dirección del plano 1 (para girar desde ahí a la planta)
  const SC = [
    // 0 · gancho: el cauce de hoy, con su jardín y los puentes por encima; desde el primer fotograma
    [0, 4.5, (u) => { show('suelo', 'puentes', 'ciudad', 'encauce', 'arboles'); crece(todos); const k = ss(u);
      largo(lerp(0.355, 0.37, k), lerp(14, 16, k), lerp(23, 22, k), lerp(320, 260, k));
      text(540, 1450, TX('EL ANTIGUO CAUCE DEL TURIA', 'THE OLD BED OF THE TURIA'), 'labr', 'middle', ss((u - 0.25) / 0.15));
      text(540, 1495, TX('PUENTES SOBRE UN RÍO SIN AGUA', 'BRIDGES OVER A RIVER WITH NO WATER'), 'labs', 'middle', ss((u - 0.45) / 0.15)); }],
    // 1 · 1957: atrás en el tiempo (se va el jardín), vuelve el río, crece, se sale del cauce y anega las calles
    [4.5, 9.5, (u) => { show('suelo', 'puentes', 'ciudad', 'agua', 'riada', 'arboles'); const k = ss(u);
      crece(Object.assign(() => 1 - ss(u / 0.1), { key: 'r' + Math.min(u, 0.11).toFixed(3) })); G.arboles.visible = u < 0.1;
      largo(lerp(0.37, 0.385, k), lerp(16, 18, k), lerp(22, 30, k), lerp(260, 400, k));
      nivel(lerp(FONDO + 0.8, 0, ss((u - 0.08) / 0.35)), u > 0.08 ? 1 : 0); const f = ss((u - 0.42) / 0.45); riada(f > 0.001 ? Math.round(f * NRI) : -1);
      grande(540, 1450, '14·10·1957', ss(u / 0.12), 120);
      text(540, 1510, TX('EL TURIA SE DESBORDA', 'THE TURIA OVERFLOWS'), 'labr', 'middle', ss((u - 0.4) / 0.12)); }],
    // 2 · el Plan Sur: subimos a la planta (norte arriba); se dibuja el cauce nuevo por el sur hasta el mar y el viejo se queda sin agua
    [9.5, 14.5, (u) => { show('suelo', 'puentes', 'ciudad', 'agua', 'calles', 'costa'); const k = ss(u / 0.35), t0 = enEje(0.385).setY(-3);
      cam(t0.lerp(CEN, k), lerp(AZ1, 360, k), lerp(30, 89.5, k), lerpLog(400, 9500, k), lerp(90, 70, k));
      const v = ss((u - 0.3) / 0.45); nivel(0); aguaM.uniforms.uColor.value.set('#F3BFAD').lerp(new THREE.Color('#EEEBE3'), ss((u - 0.55) / 0.3)); if (u > 0.86) G.agua.visible = false;
      const ow = ss((u - 0.3) / 0.08);
      const fin = traza(D.NEWL, v, '#F3BFAD', 14, ow, 0.3, 'butt'); traza(D.NEWL, v, RED, 4, ow, 0.4);
      if (fin && v > 0.02 && v < 0.98) dot(fin, 9, RED, ow);
      const a = proj(new THREE.Vector3(-900, 0, 3650)), b = proj(new THREE.Vector3(-1000, 0, -1450)), m = proj(new THREE.Vector3(4300, 0, 2600));
      text(a[0], a[1] + 70, TX('CAUCE NUEVO · PLAN SUR', 'NEW CHANNEL · PLAN SUR'), 'labr', 'middle', ss((u - 0.5) / 0.1));
      text(a[0], a[1] + 108, TX('12 KM · 5.000 M³/S', '12 KM · 5,000 M³/S'), 'labr', 'middle', ss((u - 0.62) / 0.1));
      text(b[0], b[1] - 40, TX('CAUCE VIEJO', 'OLD RIVERBED'), 'lab', 'middle', ss((u - 0.32) / 0.1));
      text(m[0], m[1], TX('MAR', 'SEA'), 'labs', 'middle', ss((u - 0.32) / 0.1)); }],
    // 3 · la autopista: el cauce vacío y, por el fondo, la cinta de la autopista del plan, de punta a punta
    [14.5, 20, (u) => { show('suelo', 'puentes', 'ciudad', 'auto'); const k = ss(u);
      largo(lerp(0.17, 0.25, k), lerp(26, 20, k), lerp(26, 30, k), lerp(330, 300, k), 70);
      autoHasta(0, ss(u / 0.7));
      text(540, 1450, TX('EL PLAN: UNA AUTOPISTA', 'THE PLAN: A MOTORWAY'), 'labr', 'middle', ss((u - 0.1) / 0.12));
      text(540, 1495, TX('POR EL CAUCE VACÍO', 'ALONG THE EMPTY RIVERBED'), 'labs', 'middle', ss((u - 0.22) / 0.12)); }],
    // 4 · los vecinos: el lema; la autopista se borra y crecen los árboles
    [20, 25.5, (u) => { show('suelo', 'puentes', 'ciudad', 'auto', 'arboles'); const k = ss(u);
      largo(lerp(0.25, 0.31, k), lerp(20, 14, k), lerp(30, 34, k), lerp(300, 340, k), 70);
      const q = ss((u - 0.3) / 0.45); autoHasta(q, 1); crece(Object.assign((d) => ss((q * 1.15 - d) / 0.12), { key: 'v' + q.toFixed(4) }));
      const o = ss((u - 0.05) / 0.12);
      text(540, 1450, TX('«EL CAUCE DEL TURIA ES NUESTRO', '“THE TURIA RIVERBED IS OURS'), 'labr', 'middle', o);
      text(540, 1490, TX('Y LO QUEREMOS VERDE»', 'AND WE WANT IT GREEN”'), 'labr', 'middle', o); }],
    // 5 · el jardín entero, de la cabecera a la Ciutat de les Arts, visto desde el oeste; se mueve la primera mitad y se queda quieto
    [25.5, 32, (u) => { show('suelo', 'puentes', 'ciudad', 'encauce', 'arboles'); crece(todos); const k = ss(u / 0.6), t0 = enEje(0.31).setY(-3);
      cam(t0.lerp(FIN, k), lerp(rumbo(0.31) + 194, 270, k), lerp(34, 32, k), lerpLog(340, 3600, k), lerp(70, 40, k));
      const o = ss((u - 0.4) / 0.1);
      traza(D.BED.concat([D.BED[0]]), o > 0 ? 1 : 0, RED, 3, o, 0.3);
      text(540, 1520, TX('JARDÍN DEL TURIA · 1986', 'TURIA GARDEN · 1986'), 'labr', 'middle', ss((u - 0.45) / 0.1));
      text(540, 1560, TX('MÁS DE 8 KM DE PARQUE', 'OVER 8 KM OF PARKLAND'), 'labs', 'middle', ss((u - 0.55) / 0.1)); }],
  ];
  const END = SC[SC.length - 1][1];
  window.renderAt = (t) => { t = clamp(t, 0, END - 1e-4); SV = ''; riada(-1); aguaM.uniforms.uColor.value.set('#F3BFAD'); for (const [a, b, fn] of SC) if (t >= a && t < b) { fn((t - a) / (b - a), t); break; } svg.innerHTML = SV; ink.render(scene, camera); };
  window.READY = true;
}
