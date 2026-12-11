import * as THREE from "three";

const AUFLOESUNG = 0.55;
const GLEICHZEITIG = 2;

const GLAS_V = `
void main() {
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const GLAS_F = `
uniform sampler2D tDraussen;
uniform vec2 uFlaeche;
void main() {
  vec2 uv = gl_FragCoord.xy / uFlaeche;
  vec3 draussen = texture2D(tDraussen, uv).rgb;
  gl_FragColor = vec4(draussen * vec3(0.93, 0.97, 1.0) + vec3(0.012, 0.016, 0.022), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function schraegSchnitt(kamera, ebene) {
  const e = ebene.clone().applyMatrix4(kamera.matrixWorldInverse);
  const c = new THREE.Vector4(e.normal.x, e.normal.y, e.normal.z, e.constant);
  const m = kamera.projectionMatrix.elements;
  const ecke = new THREE.Vector4((Math.sign(c.x) + m[8]) / m[0], (Math.sign(c.y) + m[9]) / m[5], -1, (1 + m[10]) / m[14]);
  c.multiplyScalar(2 / c.dot(ecke));
  m[2] = c.x;
  m[6] = c.y;
  m[10] = c.z + 1;
  m[14] = c.w;
}

export function erzeugeAusblick() {
  const flaeche = new THREE.Vector2();
  const gucker = new THREE.PerspectiveCamera();
  const sicht = new THREE.Frustum();
  const m4 = new THREE.Matrix4();
  const hin = new THREE.Vector3(), punkt = new THREE.Vector3();
  const leinwaende = [];
  const gruppen = new Set();

  function leinwand(i) {
    if (!leinwaende[i]) {
      const ziel = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
      leinwaende[i] = ziel;
    }
    return leinwaende[i];
  }

  function wandAuf({ eltern, scheiben, aussen, versatz, anker, schnitt = 0 }) {
    const stoff = new THREE.ShaderMaterial({
      vertexShader: GLAS_V, fragmentShader: GLAS_F,
      uniforms: { tDraussen: { value: null }, uFlaeche: { value: flaeche } }
    });
    const meshes = scheiben.map(s => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(s.b, s.h), stoff);
      m.position.set(s.x, s.y, s.z);
      m.lookAt(s.x - aussen.x, s.y, s.z - aussen.z);
      m.visible = false;
      eltern.add(m);
      return m;
    });
    const wand = { stoff, meshes, schnitt, aussen: new THREE.Vector3(aussen.x, 0, aussen.z), versatz: new THREE.Vector3(versatz.x, versatz.y, versatz.z), anker: new THREE.Vector3(anker.x, anker.y, anker.z) };
    gruppen.add(wand);
    return () => {
      gruppen.delete(wand);
      for (const m of meshes) {
        eltern.remove(m);
        m.geometry.dispose();
      }
      stoff.dispose();
    };
  }

  function male(renderer, szene, kamera) {
    if (!gruppen.size) return;
    kamera.updateMatrixWorld();
    sicht.setFromProjectionMatrix(m4.multiplyMatrices(kamera.projectionMatrix, kamera.matrixWorldInverse));
    const dran = [];
    for (const w of gruppen) {
      const davor = hin.copy(w.anker).sub(kamera.position).dot(w.aussen);
      let gesehen = false;
      for (const m of w.meshes) {
        m.visible = false;
        m.updateWorldMatrix(true, false);
        if (davor > 0.12 && sicht.intersectsObject(m)) gesehen = true;
      }
      if (gesehen) dran.push({ w, weit: Math.min(...w.meshes.map(m => punkt.setFromMatrixPosition(m.matrixWorld).distanceTo(kamera.position))) });
    }
    if (!dran.length) return;
    dran.sort((a, b) => a.weit - b.weit);
    renderer.getDrawingBufferSize(flaeche);
    const b = Math.max(64, Math.round(flaeche.x * AUFLOESUNG)), h = Math.max(64, Math.round(flaeche.y * AUFLOESUNG));
    const vorher = renderer.getRenderTarget(), schatten = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    dran.slice(0, GLEICHZEITIG).forEach(({ w }, i) => {
      const ziel = leinwand(i);
      if (ziel.width !== b || ziel.height !== h) ziel.setSize(b, h);
      gucker.copy(kamera);
      gucker.position.add(w.versatz);
      gucker.updateMatrixWorld(true);
      gucker.far = Math.max(kamera.far, 1500);
      gucker.updateProjectionMatrix();
      punkt.copy(w.anker).add(w.versatz).addScaledVector(w.aussen, w.schnitt);
      schraegSchnitt(gucker, new THREE.Plane().setFromNormalAndCoplanarPoint(w.aussen, punkt));
      renderer.setRenderTarget(ziel);
      renderer.clear();
      renderer.render(szene, gucker);
      w.stoff.uniforms.tDraussen.value = ziel.texture;
    });
    renderer.setRenderTarget(vorher);
    renderer.shadowMap.autoUpdate = schatten;
    for (const { w } of dran.slice(0, GLEICHZEITIG)) for (const m of w.meshes) m.visible = true;
  }

  return { wandAuf, male };
}
