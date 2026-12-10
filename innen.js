import * as THREE from "three";
import { moebliere } from "./moebel.js";

const REIN = 26, RAUS = 38;

export function erzeugeInnen({ gruppe, world, RAPIER, raeume, wuerfel }) {
  const stoff = new THREE.MeshStandardMaterial({ roughness: 0.85, emissive: "#ffcf8a", emissiveIntensity: 0 });
  const schwarz = new THREE.MeshBasicMaterial({ color: "#07090c" });
  const lage = new THREE.Matrix4(), ort = new THREE.Vector3(), mass = new THREE.Vector3(), gerade = new THREE.Quaternion(), ton = new THREE.Color();

  const tueren = raeume.flatMap((r, nr) => r.tueren.map(t => ({ ...t, x: r.x, nr })));
  const vorhang = new THREE.InstancedMesh(wuerfel, schwarz, tueren.length);
  function haengen(i, zu) {
    const t = tueren[i];
    vorhang.setMatrixAt(i, lage.compose(ort.set(t.x, t.h / 2, t.z), gerade, zu ? mass.set(t.b, t.h, 0.08) : mass.setScalar(0)));
    vorhang.instanceMatrix.needsUpdate = true;
  }
  tueren.forEach((_, i) => haengen(i, true));
  vorhang.computeBoundingSphere();
  gruppe.add(vorhang);

  const bewohnt = new Map();

  function einziehen(nr) {
    const teile = moebliere(raeume[nr]);
    const netz = new THREE.InstancedMesh(wuerfel, stoff, teile.length);
    const klumpen = [];
    teile.forEach((k, i) => {
      netz.setMatrixAt(i, lage.compose(ort.set(k.x, k.y, k.z), gerade, mass.set(k.b, k.h, k.t)));
      netz.setColorAt(i, ton.set(k.farbe));
      if (k.fest) klumpen.push(world.createCollider(RAPIER.ColliderDesc.cuboid(k.b / 2, k.h / 2, k.t / 2).setTranslation(k.x, k.y, k.z)));
    });
    netz.castShadow = netz.receiveShadow = true;
    netz.computeBoundingSphere();
    gruppe.add(netz);
    bewohnt.set(nr, { netz, klumpen });
    tueren.forEach((t, i) => t.nr === nr && haengen(i, false));
  }

  function ausziehen(nr) {
    const { netz, klumpen } = bewohnt.get(nr);
    gruppe.remove(netz);
    netz.dispose();
    for (const c of klumpen) world.removeCollider(c, false);
    bewohnt.delete(nr);
    tueren.forEach((t, i) => t.nr === nr && haengen(i, true));
  }

  const abstand = (r, p) => Math.hypot(Math.max(0, Math.abs(p.x - r.x) - r.b / 2), Math.max(0, Math.abs(p.z - r.z) - r.t / 2), Math.max(0, p.y - 6));

  return {
    bewohnt,
    takt(blick, tag) {
      stoff.emissiveIntensity = (1 - tag) * 0.22;
      for (const nr of bewohnt.keys()) if (abstand(raeume[nr], blick) > RAUS) ausziehen(nr);
      let naechster = -1, nah = REIN;
      raeume.forEach((r, nr) => {
        if (bewohnt.has(nr)) return;
        const d = abstand(r, blick);
        if (d < nah) { nah = d; naechster = nr; }
      });
      if (naechster >= 0) einziehen(naechster);
    }
  };
}
