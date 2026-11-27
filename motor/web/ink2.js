// Pase de líneas con supermuestreo y aristas suaves (copia mejorada del de lib.js, para no tocar las escenas antiguas).
import { THREE, INK, PAPER } from './lib.js';
export function makeInkPass(renderer, w0, h0) {
  // supermuestreo: si la página se captura con más densidad de píxeles, se dibuja todo a esa resolución y luego se reduce
  const pr = Math.max(1, window.devicePixelRatio || 1); renderer.setPixelRatio(pr); renderer.setSize(w0, h0);
  const w = Math.round(w0 * pr), h = Math.round(h0 * pr);
  const rtColor = new THREE.WebGLRenderTarget(w, h, { samples: 4 });
  const rtND = new THREE.WebGLRenderTarget(w, h); rtND.depthTexture = new THREE.DepthTexture(w, h); rtND.depthTexture.type = THREE.UnsignedIntType;
  const normalMat = new THREE.MeshNormalMaterial({ flatShading: true, side: THREE.DoubleSide });
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mat = new THREE.ShaderMaterial({
    uniforms: { tColor: { value: rtColor.texture }, tNormal: { value: rtND.texture }, tDepth: { value: rtND.depthTexture }, uPx: { value: new THREE.Vector2(pr / w, pr / h) }, uDepthScale: { value: 1000 }, uInk: { value: INK }, uOn: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D tColor; uniform sampler2D tNormal; uniform sampler2D tDepth; uniform vec2 uPx; uniform float uDepthScale; uniform vec3 uInk; uniform float uOn; varying vec2 vUv;
      vec3 N(vec2 o){ return texture2D(tNormal, vUv + o * uPx).xyz * 2.0 - 1.0; }
      float D(vec2 o){ return texture2D(tDepth, vUv + o * uPx).r; }
      void main(){
        vec4 c = texture2D(tColor, vUv);
        if (uOn < 0.5) { gl_FragColor = c; return; }
        float d0 = D(vec2(0.0)); vec3 n0 = N(vec2(0.0));
        float e = 0.0;
        // creases: normal changes of more than ~35 degrees
        for (int k = 0; k < 4; k++) { vec2 o = k == 0 ? vec2(1.0, 0.0) : k == 1 ? vec2(-1.0, 0.0) : k == 2 ? vec2(0.0, 1.0) : vec2(0.0, -1.0);
          float dk = D(o); if (dk < 1.0 && d0 < 1.0) e = max(e, smoothstep(0.86, 0.78, dot(n0, N(o)))); }   // aristas con transición suave, no todo o nada
        // depth steps (second difference, robust on sloped planes), in metres
        float lx = abs(D(vec2(1.0, 0.0)) + D(vec2(-1.0, 0.0)) - 2.0 * d0) * uDepthScale;
        float ly = abs(D(vec2(0.0, 1.0)) + D(vec2(0.0, -1.0)) - 2.0 * d0) * uDepthScale;
        if (d0 < 1.0) e = max(e, smoothstep(0.35, 0.9, max(lx, ly)));
        gl_FragColor = vec4(mix(c.rgb, uInk, e * 0.82), 1.0);
      }` });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false; const qs = new THREE.Scene(); qs.add(quad);
  return {
    normalMat, uniforms: mat.uniforms,
    render(scene, camera) {
      renderer.setRenderTarget(rtColor); renderer.clear(); renderer.render(scene, camera);
      const hidden = []; scene.traverse(o => { if ((o.isLineSegments2 || o.userData.noInk) && o.visible) { o.visible = false; hidden.push(o); } });
      const bg = scene.background; scene.overrideMaterial = normalMat; renderer.setRenderTarget(rtND); renderer.setClearColor(0x8080ff, 1); renderer.clear(); renderer.render(scene, camera); scene.overrideMaterial = null;
      renderer.setClearColor(PAPER, 1); for (const o of hidden) o.visible = true;
      mat.uniforms.uDepthScale.value = camera.far - camera.near;
      renderer.setRenderTarget(null); renderer.render(qs, quadCam);
    } };
}
