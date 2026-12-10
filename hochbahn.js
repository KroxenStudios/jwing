import * as THREE from "three";
import { STADT, STRASSE, SCHRITT_X, SCHRITT_Z } from "./stadtplan.js";

const HOEHE = 9.5, ZUEGE = 5, GLIEDER = 5, LANG = 4.6, TEMPO = 17;
const RING = { links: 6, rechts: 23, oben: 5, unten: 19 };

export function erzeugeHochbahn({ gruppe, world, RAPIER, boden, wuerfel }) {
  const gx = i => STADT.x0 + STRASSE / 2 + i * SCHRITT_X, gz = k => STADT.z0 + STRASSE / 2 + k * SCHRITT_Z;
  const ecken = [[gx(RING.links), gz(RING.oben)], [gx(RING.rechts), gz(RING.oben)], [gx(RING.rechts), gz(RING.unten)], [gx(RING.links), gz(RING.unten)]];
  const seiten = ecken.map(([x, z], n) => {
    const [bx, bz] = ecken[(n + 1) % 4];
    const lang = Math.hypot(bx - x, bz - z);
    return { x, z, dx: (bx - x) / lang, dz: (bz - z) / lang, lang };
  });
  const rund = seiten.reduce((s, q) => s + q.lang, 0);

  const lage = new THREE.Matrix4(), ort = new THREE.Vector3(), mass = new THREE.Vector3(), dreh = new THREE.Quaternion(), auf = new THREE.Vector3(0, 1, 0);
  const bau = [];
  for (const s of seiten) {
    const entlang = Math.abs(s.dx) > 0.5;
    bau.push([s.x + s.dx * s.lang / 2, HOEHE, s.z + s.dz * s.lang / 2, entlang ? s.lang + 2 : 1.7, 0.45, entlang ? 1.7 : s.lang + 2]);
    for (let u = 9; u < s.lang - 4; u += 12.6) {
      const quer = u % (entlang ? SCHRITT_X : SCHRITT_Z);
      if (quer < STRASSE / 2 + 1) continue;
      const px = s.x + s.dx * u - s.dz * 3.55, pz = s.z + s.dz * u + s.dx * 3.55;
      bau.push([px, HOEHE / 2, pz, 0.45, HOEHE, 0.45]);
      bau.push([(px + s.x + s.dx * u) / 2, HOEHE - 0.4, (pz + s.z + s.dz * u) / 2, entlang ? 0.45 : 3.6, 0.35, entlang ? 3.6 : 0.45]);
      world.createCollider(RAPIER.ColliderDesc.cuboid(0.22, HOEHE / 2, 0.22).setTranslation(px, boden + HOEHE / 2, pz));
    }
  }
  const geruest = new THREE.InstancedMesh(wuerfel, new THREE.MeshStandardMaterial({ color: "#8b929b", roughness: 0.7, metalness: 0.3 }), bau.length);
  bau.forEach(([x, y, z, b, h, t], i) => geruest.setMatrixAt(i, lage.compose(ort.set(x, y, z), dreh, mass.set(b, h, t))));
  geruest.castShadow = true;
  geruest.computeBoundingSphere();

  const rumpf = new THREE.InstancedMesh(wuerfel, new THREE.MeshStandardMaterial({ color: "#e9edf2", roughness: 0.3, metalness: 0.4 }), ZUEGE * GLIEDER);
  const band = new THREE.InstancedMesh(wuerfel, new THREE.MeshBasicMaterial({ color: "#7fdcff" }), ZUEGE * GLIEDER);
  rumpf.frustumCulled = band.frustumCulled = false;
  gruppe.add(geruest, rumpf, band);

  let fahrt = 0;
  return {
    takt(dt) {
      fahrt = (fahrt + dt * TEMPO) % rund;
      for (let n = 0; n < ZUEGE * GLIEDER; n++) {
        let u = (fahrt + Math.floor(n / GLIEDER) * rund / ZUEGE - (n % GLIEDER) * LANG + rund) % rund, k = 0;
        while (u > seiten[k].lang) u -= seiten[k++].lang;
        const s = seiten[k];
        dreh.setFromAxisAngle(auf, Math.atan2(s.dx, s.dz));
        ort.set(s.x + s.dx * u, HOEHE + 0.95, s.z + s.dz * u);
        rumpf.setMatrixAt(n, lage.compose(ort, dreh, mass.set(1.5, 1.4, LANG - 0.3)));
        ort.y += 0.18;
        band.setMatrixAt(n, lage.compose(ort, dreh, mass.set(1.54, 0.42, LANG - 0.9)));
      }
      rumpf.instanceMatrix.needsUpdate = band.instanceMatrix.needsUpdate = true;
    }
  };
}
