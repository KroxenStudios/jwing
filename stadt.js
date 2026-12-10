import * as THREE from "three";
import { planeStadt, STADT } from "./stadtplan.js";
import { erzeugePassanten } from "./passanten.js";

const NAMEN = { laden: ["Laden", "Shop"], cafe: ["Café", "Café"], baecker: ["Bäckerei", "Bakery"], werkstatt: ["Werkstatt", "Garage"], parken: ["Parkhaus", "Parking"] };
const L = (de, en) => (window.WG ? WG.L(de, en) : de);

export function baueStadt({ gruppe, world, RAPIER, schild }) {
  const plan = planeStadt();
  const wurzel = new THREE.Group();
  gruppe.add(wurzel);

  const wuerfel = new THREE.BoxGeometry(1, 1, 1);
  const lage = new THREE.Matrix4(), dreh = new THREE.Quaternion(), kippAchse = new THREE.Vector3(1, 0, 0);
  const ort = new THREE.Vector3(), mass = new THREE.Vector3(), ton = new THREE.Color();

  function schar(liste, stoff, faerbe, schatten = true) {
    const m = new THREE.InstancedMesh(wuerfel, stoff, liste.length);
    liste.forEach((k, i) => {
      dreh.setFromAxisAngle(kippAchse, k.kipp || 0);
      m.setMatrixAt(i, lage.compose(ort.set(k.x, k.y, k.z), dreh, mass.set(k.b, k.h, k.t)));
      if (faerbe) m.setColorAt(i, ton.set(faerbe(k)));
    });
    m.castShadow = schatten;
    m.receiveShadow = true;
    m.computeBoundingSphere();
    wurzel.add(m);
    return m;
  }

  const mauer = new THREE.MeshStandardMaterial({ roughness: 0.88 });
  schar(plan.kisten, mauer, k => k.farbe);
  const dunkel = new THREE.MeshStandardMaterial({ color: "#2d3d4e", roughness: 0.25, metalness: 0.4 });
  const hell = new THREE.MeshStandardMaterial({ color: "#3a4756", roughness: 0.3, emissive: "#ffd27a", emissiveIntensity: 0 });
  schar(plan.fenster.filter(f => !f.an), dunkel, null, false);
  schar(plan.fenster.filter(f => f.an), hell, null, false);

  const kugel = new THREE.IcosahedronGeometry(1, 1);
  const laub = new THREE.InstancedMesh(kugel, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), plan.runden.length);
  plan.runden.forEach((k, i) => {
    laub.setMatrixAt(i, lage.compose(ort.set(k.x, k.y, k.z), dreh.identity(), mass.setScalar(k.r)));
    laub.setColorAt(i, ton.set(k.farbe));
  });
  laub.castShadow = true;
  wurzel.add(laub);

  const deckel = plan.daecher.map(d => {
    const teile = d.teile.map(k => {
      const m = new THREE.Mesh(wuerfel, new THREE.MeshStandardMaterial({ color: k.farbe, roughness: 0.9 }));
      m.position.set(k.x, k.y, k.z);
      m.scale.set(k.b, k.h, k.t);
      m.castShadow = m.receiveShadow = true;
      wurzel.add(m);
      return m;
    });
    return { ...d, netze: teile };
  });

  for (const k of [...plan.kisten, ...plan.daecher.flatMap(d => d.teile)]) {
    if (!k.fest) continue;
    const form = RAPIER.ColliderDesc.cuboid(k.b / 2, k.h / 2, k.t / 2).setTranslation(k.x, k.y, k.z).setFriction(0.9);
    if (k.kipp) form.setRotation(dreh.setFromAxisAngle(kippAchse, k.kipp));
    world.createCollider(form);
  }

  for (const s of plan.schilder) {
    const tafel = schild(L(...NAMEN[s.art]), { skala: 2.6, bg: "rgba(24,28,36,0.9)" });
    tafel.position.set(s.x, s.y, s.z);
    wurzel.add(tafel);
  }

  const mitte = { x: STADT.x0 + STADT.breite / 2, z: STADT.z0 + STADT.tiefe / 2 };
  const ortsschild = schild(L("Stadt", "Downtown"), { skala: 9, bg: "rgba(20,60,160,0.92)" });
  ortsschild.position.set(STADT.x0 + STADT.breite + 4, 9, mitte.z);
  wurzel.add(ortsschild);

  const leuteHalter = new THREE.Group();
  wurzel.add(leuteHalter);
  const passanten = erzeugePassanten({ gruppe: leuteHalter, bloecke: plan.bloecke });

  return {
    karte: [
      [mitte.x, mitte.z, STADT.breite, STADT.tiefe, "#4b4f55"],
      ...plan.bloecke.map(b => [b.x, b.z, b.b, b.t, "#c3b29a"])
    ],
    takt(dt, { blick, tag, stoesser, beimTreffer }) {
      hell.emissiveIntensity = (1 - tag) * 1.4;
      for (const d of deckel) {
        const drin = blick.y < 7 && Math.abs(blick.x - d.x) < d.b / 2 && Math.abs(blick.z - d.z) < d.t / 2;
        for (const n of d.netze) n.visible = !drin;
      }
      leuteHalter.visible = Math.hypot(blick.x - mitte.x, blick.z - mitte.z) < 420;
      if (leuteHalter.visible) passanten.takt(dt, stoesser(), beimTreffer);
    }
  };
}
