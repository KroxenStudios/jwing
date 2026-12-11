import * as THREE from "three";

const ALTERN = 8;

const GLAS_V = `
varying vec3 vWelt;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWelt = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const GLAS_F = `
uniform samplerCube tRund;
uniform vec3 uMitte;
uniform float uWeit;
uniform float uDa;
varying vec3 vWelt;
void main() {
  vec3 o = cameraPosition - uMitte;
  vec3 d = normalize(vWelt - cameraPosition);
  float b = dot(o, d);
  float t = -b + sqrt(max(b * b - dot(o, o) + uWeit * uWeit, 0.0));
  vec3 draussen = textureCube(tRund, o + d * t).rgb;
  vec3 leer = mix(vec3(0.2, 0.25, 0.31), vec3(0.42, 0.55, 0.7), clamp(d.y * 2.0 + 0.6, 0.0, 1.0));
  gl_FragColor = vec4(mix(leer, draussen * vec3(0.94, 0.97, 1.0), uDa) + vec3(0.012, 0.016, 0.022), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function erzeugeAusblick({ verhuelle = () => {} } = {}) {
  const raeume = new Set();
  const hier = new THREE.Vector3();

  function raum({ eltern, scheiben, mitte, versatz = { x: 0, y: 0, z: 0 }, haus = -1, ohne = [], halb, weit, schaerfe = 384 }) {
    const ziel = new THREE.WebGLCubeRenderTarget(schaerfe, { type: THREE.HalfFloatType, generateMipmaps: false });
    const auge = new THREE.CubeCamera(0.25, 4000, ziel);
    const stoff = new THREE.ShaderMaterial({
      vertexShader: GLAS_V, fragmentShader: GLAS_F, side: THREE.DoubleSide,
      uniforms: { tRund: { value: ziel.texture }, uMitte: { value: new THREE.Vector3(mitte.x, mitte.y, mitte.z) }, uWeit: { value: weit }, uDa: { value: 0 } }
    });
    const flaechen = scheiben.map(s => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(s.b, s.h), stoff);
      m.position.set(s.x, s.y, s.z);
      if (s.quer) m.rotation.y = Math.PI / 2;
      eltern.add(m);
      return m;
    });
    const r = {
      ziel, auge, stoff, flaechen, haus, ohne, halb,
      mitte: new THREE.Vector3(mitte.x, mitte.y, mitte.z),
      echt: new THREE.Vector3(mitte.x + versatz.x, mitte.y + versatz.y, mitte.z + versatz.z),
      zuletzt: -1e9
    };
    raeume.add(r);
    return () => {
      raeume.delete(r);
      for (const m of flaechen) {
        eltern.remove(m);
        m.geometry.dispose();
      }
      stoff.dispose();
      ziel.dispose();
    };
  }

  const drin = (r, p) => Math.abs(p.x - r.mitte.x) < r.halb.x + 2 && Math.abs(p.z - r.mitte.z) < r.halb.z + 2 && Math.abs(p.y - r.mitte.y) < 6;

  function knipse(renderer, szene, r) {
    const weg = [];
    for (const a of raeume) for (const m of a.flaechen) if (m.visible) { m.visible = false; weg.push(m); }
    for (const o of r.ohne) if (o?.visible) { o.visible = false; weg.push(o); }
    if (r.haus >= 0) verhuelle(r.haus, true);
    const schatten = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    r.auge.position.copy(r.echt);
    r.auge.updateMatrixWorld(true);
    r.auge.update(renderer, szene);
    renderer.shadowMap.autoUpdate = schatten;
    if (r.haus >= 0) verhuelle(r.haus, false);
    for (const o of weg) o.visible = true;
    r.stoff.uniforms.uDa.value = 1;
  }

  function male(renderer, szene, kamera) {
    const uhr = performance.now() / 1000;
    if (!raeume.size) return;
    hier.setFromMatrixPosition(kamera.matrixWorld);
    let dran = null;
    for (const r of raeume) {
      if (!drin(r, hier)) continue;
      if (r.stoff.uniforms.uDa.value && uhr - r.zuletzt < ALTERN) continue;
      if (!dran || r.zuletzt < dran.zuletzt) dran = r;
    }
    if (!dran) return;
    dran.zuletzt = uhr;
    const vorher = renderer.getRenderTarget();
    knipse(renderer, szene, dran);
    renderer.setRenderTarget(vorher);
  }

  return { raum, male };
}
