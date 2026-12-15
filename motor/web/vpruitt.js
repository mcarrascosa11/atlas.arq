// 030 · Pruitt-Igoe (San Luis, EE. UU.; Minoru Yamasaki, 1954; voladura del primer bloque el 16/3/1972, derribado del todo en 1976).
// Datos en motor/web/v030.json (motor/scripts/v030_build.py): los 33 bloques calcados de la foto aérea del USGS de 1968, calles de OpenStreetMap
// y la planta de las Torres Gemelas (estanques del 9/11 Memorial en OSM, a 63,4 m de lado). Bloques de 11 plantas: 2,8 m por planta + peto.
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
const FL = 2.8, NF = 11, HB = NF * FL + 1.2;                                   // altura de un bloque
function dashSeg(L, a, b, d, g) { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dx, dy, dz); let s = 0;
  while (s < len) { const e = Math.min(len, s + d); L.push(a[0] + dx * s / len, a[1] + dy * s / len, a[2] + dz * s / len, a[0] + dx * e / len, a[1] + dy * e / len, a[2] + dz * e / len); s = e + g; } }
export async function init() {
  await Promise.all([document.fonts.load("24px SM"), document.fonts.load("700 44px SG")]);
  const D = await (await fetch('v030.json')).json();
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.setClearColor(PAPER); $('stage').appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 8000);
  const M = (c, o = {}) => fillMat(c, { hatch: 0, side: o.side ?? 0.93, shade: o.shade ?? 0.82, windows: 0 });
  const G = {}; const grp = (n, parent = scene) => { const g = new THREE.Group(); parent.add(g); G[n] = g; return g; };
  const addL = (g, pos, mat, ro = 3) => { if (!pos.length) return null; const l = segs(pos, mat, ro); l.frustumCulled = false; g.add(l); return l; };
  const Z = (p) => [p[0], -p[1]];                                              // mapa (x este, y norte) -> escena (x, z sur)
  // ---- calles de OSM
  { const Lm = [], Ls = []; for (const r of D.R) { const L = r.k ? Lm : Ls; for (let i = 0; i < r.p.length - 1; i++) L.push(r.p[i][0], 0.08, -r.p[i][1], r.p[i + 1][0], 0.08, -r.p[i + 1][1]); }
    grp('calles'); addL(G.calles, Lm, lineMat('#8E897E', 2.0), 2); addL(G.calles, Ls, lineMat('#B9B3A7', 1.2), 2); }
  // ---- los 33 bloques: cada uno, un objeto (para levantarlo, envejecerlo y volarlo) con su base en el suelo
  const blkM = M('#F4F2EC'), blkR = M('#F2B7A3'), lowM = M('#E2DED4');
  grp('pi'); const BL = [];
  D.B.forEach((b, i) => { const r = b.r.map(Z), cx = r.reduce((s, p) => s + p[0], 0) / 4, cz = r.reduce((s, p) => s + p[1], 0) / 4;
    const A = mk(); prism(r.map(p => [p[0] - cx, p[1] - cz]), 0, HB, 0, A.P, A.B, A.T, [], {}); const m = mesh(A, blkM); m.position.set(cx, 0, cz); G.pi.add(m);
    const L = Math.hypot(r[1][0] - r[2][0], r[1][1] - r[2][1]); BL.push({ m, i, c: new THREE.Vector3(cx, HB / 2, cz), r, L }); });
  { const A = mk(); for (const b of D.LOW) prism(b.r.map(Z), 0, 7, 0, A.P, A.B, A.T, [], {}); G.pi.add(mesh(A, lowM)); }
  // huellas discontinuas (lo que queda tras el derribo)
  { const L = []; for (const b of BL) for (let k = 0; k < 4; k++) dashSeg(L, [b.r[k][0], 0.3, b.r[k][1]], [b.r[(k + 1) % 4][0], 0.3, b.r[(k + 1) % 4][1]], 4, 3); grp('huellas'); addL(G.huellas, L, lineMat(RED, 2.2), 4); }
  // ejes de un bloque: u a lo largo (eje del calco), n hacia el sur
  const EJE = new THREE.Vector3(D.eje[0], 0, -D.eje[1]).normalize(), NS = new THREE.Vector3(-EJE.z, 0, EJE.x); if (NS.z < 0) NS.negate();
  // ---- el bloque del ascensor (02): plantas y galerías en las plantas 1, 4, 7 y 10 de la fachada sur
  const HERO = BL[25], CEN = new THREE.Vector3(D.centro[0], 0, -D.centro[1]);
  const FR = [...BL].sort((a, b) => (Math.sin(33 * D2R) * (b.c.x - CEN.x) + Math.cos(33 * D2R) * (b.c.z - CEN.z)) - (Math.sin(33 * D2R) * (a.c.x - CEN.x) + Math.cos(33 * D2R) * (a.c.z - CEN.z)))[0];   // el más cercano a la cámara del gancho
  const heroOff = (u, y, n) => HERO.c.clone().setY(y).addScaledVector(EJE, u).addScaledVector(NS, n);
  const halfL = HERO.L / 2, halfN = (() => { let m = 0; for (const p of HERO.r) m = Math.max(m, Math.abs((p[0] - HERO.c.x) * NS.x + (p[1] - HERO.c.z) * NS.z)); return m; })();
  grp('pisos'); { const L = []; for (let f = 1; f < NF; f++) { const y = f * FL; const a = heroOff(-halfL, y, halfN + 0.05), b = heroOff(halfL, y, halfN + 0.05); L.push(a.x, a.y, a.z, b.x, b.y, b.z); }
    addL(G.pisos, L, lineMat('#9A958A', 1.2), 4);
    const GA = []; for (const f of [1, 4, 7, 10]) { const y0 = (f - 1) * FL + 0.35, y1 = f * FL - 0.25;
      for (const y of [y0, y1]) { const a = heroOff(-halfL + 2, y, halfN + 0.1), b = heroOff(halfL - 2, y, halfN + 0.1); GA.push(a.x, a.y, a.z, b.x, b.y, b.z); } }
    addL(G.pisos, GA, lineMat(RED, 2.6), 5); }
  // ---- Nueva York: las Torres Gemelas y un bloque de Pruitt-Igoe a la misma escala, lejos de San Luis
  const NY = new THREE.Vector3(6000, 0, 0); grp('ny');
  const torM = M('#F4F2EC', { side: 0.9, shade: 0.78 });
  for (const t of D.TOR) { const A = mk(); prism(t.r.map(p => [p[0] + NY.x, -p[1] + NY.z]), 0, t.h, 0, A.P, A.B, A.T, [], {}); G.ny.add(mesh(A, torM)); }
  const T0 = D.TOR.length ? new THREE.Vector3(D.TOR[0].c[0] + NY.x, 0, -D.TOR[0].c[1]) : NY.clone(), T1 = D.TOR.length > 1 ? new THREE.Vector3(D.TOR[1].c[0] + NY.x, 0, -D.TOR[1].c[1]) : NY.clone();
  const NYC = T0.clone().add(T1).multiplyScalar(0.5);
  const escala = NYC.clone().add(new THREE.Vector3(-100, 0, -150));               // el bloque a escala, delante de las torres
  { const A = mk(); const r = HERO.r.map(p => [-(p[1] - HERO.c.z) + escala.x, (p[0] - HERO.c.x) + escala.z]); prism(r, 0, HB, 0, A.P, A.B, A.T, [], {}); G.ny.add(mesh(A, blkR)); }   // girado 90° para verlo de largo
  const ink = makeInkPass(renderer, W, H);
  const proj = (p) => { const v = (p.isVector3 ? p.clone() : new THREE.Vector3(...p)).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
  function cam(tg, az, el, z, dy = 0) {
    camera.left = -z * W / H; camera.right = z * W / H; camera.top = z; camera.bottom = -z; const d = 3000; az *= D2R; el *= D2R;
    camera.position.set(tg.x + Math.sin(az) * Math.cos(el) * d, tg.y + Math.sin(el) * d, tg.z + Math.cos(az) * Math.cos(el) * d);
    camera.up.set(0, 1, 0); camera.lookAt(tg.x, tg.y, tg.z); camera.updateMatrixWorld();
    camera.position.addScaledVector(new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1), dy * 2 * z / H);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(); viewToWorld.value.setFromMatrix4(camera.matrixWorld);
  }
  const svg = $('ov'); let SV = '';
  const text = (x, y, s, cls = 'lab', anchor = 'middle', op = 1) => { if (op > 0.01) SV += `<text class="${cls}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" opacity="${op.toFixed(2)}">${s}</text>`; };
  const grande = (x, y, s, op = 1, size = 150, col = RED) => { if (op > 0.01) SV += `<text class="dim" style="font-size:${size}px;stroke-width:14px;fill:${col}" x="${x}" y="${y}" text-anchor="middle" opacity="${op.toFixed(2)}">${s}</text>`; };
  const dot = (p, r, col, op = 1, fill = true) => { if (op > 0.01) SV += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r.toFixed(1)}" fill="${fill ? col : '#F2F1EC'}" stroke="${fill ? '#F2F1EC' : col}" stroke-width="${fill ? 2.5 : 2.2}" opacity="${op.toFixed(2)}"/>`; };
  const line2 = (a, b, col, w, op = 1, dsh = '') => { if (op > 0.01) SV += `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${col}" stroke-width="${w}" ${dsh ? `stroke-dasharray="${dsh}"` : ''} opacity="${op.toFixed(2)}"/>`; };
  const nube = (c, u, R, n, op) => { if (op < 0.01) return; for (let k = 0; k < n; k++) { const a = k * 2.399, rr = R * Math.sqrt((k + 0.5) / n) * (0.5 + 0.5 * u), p = proj(c.clone().add(new THREE.Vector3(Math.cos(a) * rr, 2 + 10 * u * ((k * 7) % 5) / 5, Math.sin(a) * rr)));
      SV += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${(8 + 16 * u * ((k * 3) % 4) / 3).toFixed(1)}" fill="#ADA798" opacity="${(op * 0.6).toFixed(2)}"/>`; } };
  const show = (...n) => { for (const k of Object.keys(G)) G[k].visible = n.includes(k); };
  const reset = () => { for (const b of BL) { b.m.visible = true; b.m.scale.set(1, 1, 1); b.m.material = blkM; } blkM.uniforms.uColor.value.set('#F4F2EC'); };
  // derribo de un bloque: se hunde (escala vertical) con nube de polvo; a = 0..1
  const vuela = (b, a) => { b.m.scale.y = Math.max(0.001, 1 - ss(a / 0.8)); b.m.visible = a < 0.995; if (a > 0 && a < 1) nube(b.c.clone().setY(0), a, b.L * 0.7, 40, 1 - ss((a - 0.55) / 0.45));
    if (a > 0 && a < 0.3) { const q = ss(a / 0.12) * (1 - ss((a - 0.18) / 0.12)), c = proj(b.c.clone().setY(3)), R0 = 18, R1 = 18 + 60 * ss(a / 0.2);           // la dinamita: destellos en la base
      for (let k = 0; k < 12; k++) { const t = k / 12 * 2 * Math.PI + 0.3; line2([c[0] + Math.cos(t) * R0, c[1] + Math.sin(t) * R0 * 0.5], [c[0] + Math.cos(t) * R1, c[1] + Math.sin(t) * R1 * 0.5], RED, 3, q); } } };
  const ORD = [FR, ...BL.filter(b => b !== FR).sort((a, b) => (a.c.x - b.c.x) || (a.c.z - b.c.z))];   // orden de derribo (esquema): el del gancho y luego de oeste a este
  const SC = [
    // 0 · gancho: el conjunto entero desde el primer fotograma; vuela un bloque del primer plano
    [0, 4.5, (u) => { show('calles', 'pi'); const k = ss(u); cam(FR.c.clone().lerp(CEN, 0.25).setY(12), 34 + 8 * k, lerp(15, 17, k), lerp(135, 125, k), 140);
      const a = clamp((u - 0.28) / 0.55); vuela(FR, a); FR.m.material = blkR;
      text(540, 1480, TX('16 DE MARZO DE 1972', 'MARCH 16, 1972'), 'labr', 'middle', ss((u - 0.35) / 0.12)); }],
    // 1 · el proyecto: se levantan los 33 bloques (volúmenes cerrados que crecen)
    [4.5, 8.5, (u) => { show('calles', 'pi'); const k = ss(u); cam(CEN.clone().setY(8), lerp(205, 222, k), lerp(32, 27, k), lerp(290, 265, k), -60);
      BL.forEach((b, i) => { const a = ss((u - 0.05 - i / 33 * 0.55) / 0.2); b.m.scale.y = Math.max(0.001, a); b.m.visible = a > 0.001; });
      text(540, 1420, 'MINORU YAMASAKI · 1954', 'labr', 'middle', ss((u - 0.1) / 0.15)); text(540, 1465, TX('33 BLOQUES · 11 PLANTAS · 2.870 VIVIENDAS', '33 BLOCKS · 11 STORIES · 2,870 APARTMENTS'), 'lab', 'middle', ss((u - 0.3) / 0.15));
      text(540, 1505, TX('PLANTA CALCADA DE LA FOTO AÉREA DE 1968 (USGS)', 'PLAN TRACED FROM THE 1968 USGS AERIAL PHOTO'), 'labs', 'middle', ss((u - 0.45) / 0.15)); }],
    // 2 · el ascensor: alzado sur de un bloque; para en las plantas 1, 4, 7 y 10 (galerías en rojo); al resto, por la escalera
    [8.5, 12.5, (u) => { show('calles', 'pi', 'pisos'); const k = ss(u); HERO.m.material = blkM;
      cam(HERO.c.clone().setY(HB / 2), lerp(22, 10, k), lerp(8, 5, k), lerp(64, 58, k), 40);
      const o = ss((u - 0.2) / 0.15), sx = halfL + 4;
      const base = heroOff(sx, 0, halfN), top = heroOff(sx, NF * FL, halfN); line2(proj(base), proj(top), RED, 2.5, o);
      for (let f = 1; f <= NF; f++) { const p = proj(heroOff(sx, (f - 0.5) * FL, halfN)), on = [1, 4, 7, 10].includes(f), of = ss((u - 0.25 - f * 0.025) / 0.08) * o;
        dot(p, on ? 9 : 6, on ? RED : '#9A958A', of, on); text(p[0] + 18, p[1] + 8, String(f), on ? 'labr' : 'labs', 'start', of); }
      text(540, 1440, TX('EL ASCENSOR PARA EN LA 1, 4, 7 Y 10', 'THE ELEVATOR STOPS AT 1, 4, 7 AND 10'), 'labr', 'middle', ss((u - 0.45) / 0.12));
      text(540, 1485, TX('EN ROJO, LAS GALERÍAS COMUNES', 'IN RED, THE SHARED GALLERIES'), 'labs', 'middle', ss((u - 0.55) / 0.12)); }],
    // 3 · el declive: pasan los años y los bloques se vacían (se apagan)
    [12.5, 16.5, (u) => { show('calles', 'pi'); const k = ss(u); cam(CEN.clone().setY(8), lerp(222, 236, k), lerp(27, 31, k), lerp(265, 255, k), -130);
      const v = ss((u - 0.1) / 0.7); blkM.uniforms.uColor.value.set('#F4F2EC').lerp(new THREE.Color('#BDB6A8'), v);
      const [yr, pc] = u < 0.38 ? [1957, 9] : u < 0.62 ? [1960, 16] : [1970, 65]; grande(540, 1330, String(yr), 1, 100, INK);   // solo los datos de la fuente (ArchDaily): sin interpolar
      text(540, 1395, TX('PISOS VACÍOS', 'EMPTY APARTMENTS'), 'lab', 'middle', ss((u - 0.05) / 0.15)); grande(540, 1545, `${pc} %`, ss((u - 0.05) / 0.15), 140); }],
    // 4 · 1972: vuela el primero y luego todos, hasta 1976; quedan las huellas
    [16.5, 20.5, (u) => { show('calles', 'pi', 'huellas'); const k = ss(u); cam(CEN.clone().setY(6), lerp(236, 246, k), lerp(31, 35, k), lerp(255, 250, k), -110);
      blkM.uniforms.uColor.value.set('#BDB6A8');
      ORD.forEach((b, i) => vuela(b, clamp((u - (i === 0 ? 0.05 : 0.3 + i / 33 * 0.5)) / (i === 0 ? 0.25 : 0.12))));
      const yr = u < 0.3 ? 1972 : Math.round(lerp(1972, 1976, ss((u - 0.3) / 0.55)));
      grande(540, 1440, String(yr), 1, 110, INK); text(540, 1500, u < 0.3 ? TX('16 DE MARZO: EL PRIMER BLOQUE', 'MARCH 16: THE FIRST BLOCK') : TX('NO QUEDA NINGUNO', 'NONE LEFT'), 'labr', 'middle', u < 0.3 ? ss((u - 0.05) / 0.1) : ss((u - 0.75) / 0.1)); }],
    // 5 · el mito: el solar vacío y la frase de Jencks
    [20.5, 24.5, (u) => { show('calles', 'huellas'); const k = ss(u); cam(CEN.clone(), lerp(246, 262, k), lerp(35, 58, k), lerp(270, 330, k), -200);
      const o = ss((u - 0.08) / 0.15);
      text(540, 1340, TX('«LA ARQUITECTURA MODERNA MURIÓ', '“MODERN ARCHITECTURE DIED'), 'labr', 'middle', o);
      text(540, 1380, TX('EN SAN LUIS, MISURI, EL 15 DE JULIO', 'IN ST LOUIS, MISSOURI, ON JULY 15,'), 'labr', 'middle', o);
      text(540, 1420, TX('DE 1972 A LAS 15:32»', '1972 AT 3.32 PM”'), 'labr', 'middle', o);
      text(540, 1470, TX('CHARLES JENCKS, 1977', 'CHARLES JENCKS, 1977'), 'lab', 'middle', ss((u - 0.25) / 0.15)); }],
    // 6 · el remate: Nueva York, las Torres Gemelas (417 y 415 m) y un bloque de Pruitt-Igoe a la misma escala. Se mueve la primera mitad y se queda quieta
    [24.5, 29, (u) => { show('ny'); const k = ss(u / 0.55);
      cam(NYC.clone().setY(200), lerp(250, 258, k), lerp(9, 7, k), lerp(490, 470, k), 20);
      const top = proj(T0.clone().setY(D.TOR.length ? D.TOR[0].h : 417)), o = ss((u - 0.15) / 0.12);
      text(540, 1420, TX('NUEVA YORK · 4 DE ABRIL DE 1973', 'NEW YORK · APRIL 4, 1973'), 'labr', 'middle', ss((u - 0.05) / 0.12));
      text(540, 1465, TX('TORRES GEMELAS · 417 Y 415 M', 'TWIN TOWERS · 417 AND 415 M'), 'lab', 'middle', o);
      const e = proj(escala.clone().setY(HB + 2)), oe = ss((u - 0.3) / 0.12), lx = Math.max(60, e[0] - 60); line2(e, [lx + 20, e[1] - 120], RED, 2.2, oe);
      text(lx, e[1] - 160, TX('UN BLOQUE DE PRUITT-IGOE', 'ONE PRUITT-IGOE BLOCK'), 'labr', 'start', oe); text(lx, e[1] - 130, TX('A LA MISMA ESCALA', 'AT THE SAME SCALE'), 'labs', 'start', oe); }],
  ];
  const END = SC[SC.length - 1][1];
  window.renderAt = (t) => { t = clamp(t, 0, END - 1e-4); SV = ''; reset(); for (const [a, b, fn] of SC) if (t >= a && t < b) { fn((t - a) / (b - a), t); break; } svg.innerHTML = SV; ink.render(scene, camera); };
  window.READY = true;
}
