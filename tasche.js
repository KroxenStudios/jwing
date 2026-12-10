import * as THREE from "three";
import { moebliere } from "./moebel.js";

const HOCH = 140, ZELLE_B = 7.4, ZELLE_T = 8.2, WAND = 2.3, LUECKE = 1.7;
const ZUSCHNITT = [[2, 2], [2, 3], [3, 2], [3, 3], [2, 4], [3, 4], [4, 4], [5, 6]];
const TAPETE = ["#c9bda6", "#a9b9b0", "#c4a39a", "#a8aec2", "#d3c9a0"];

export const istGeraeumig = haus => haus.saat % 100 < 22;

export function erzeugeTaschen({ gruppe, world, RAPIER, wuerfel, boden }) {
  const stoff = new THREE.MeshStandardMaterial({ roughness: 0.85, emissive: "#ffcf8a", emissiveIntensity: 0.07 });
  const nacht = new THREE.MeshBasicMaterial({ color: "#05060a", side: THREE.BackSide, fog: false });
  const gold = new THREE.MeshStandardMaterial({ color: "#f2d230", metalness: 0.7, roughness: 0.3, emissive: "#6b5500" });
  const taler = new THREE.CylinderGeometry(0.14, 0.14, 0.04, 16);
  const lage = new THREE.Matrix4(), ort = new THREE.Vector3(), mass = new THREE.Vector3(), gerade = new THREE.Quaternion(), ton = new THREE.Color();
  let offen = null;

  function entwirf(haus, nr) {
    let s = (haus.saat % 2147483000) + 11;
    const zufall = () => ((s = (s * 48271) % 2147483647) / 2147483647);
    zufall();
    const wurf = zufall();
    const [spalten, reihen] = ZUSCHNITT[wurf > 0.9 ? 7 : Math.floor((wurf / 0.9) * 7)];
    const breit = spalten * ZELLE_B, tief = reihen * ZELLE_T;
    const links = haus.x - breit / 2, vorn = haus.z + tief / 2;
    const teile = [], muenzen = [], farbe = TAPETE[haus.saat % TAPETE.length];
    const kiste = (x, y, z, b, h, t, f, fest = true) => teile.push({ x, y, z, b, h, t, farbe: f, fest });

    kiste(haus.x, -0.2, haus.z, breit + 0.4, 0.4, tief + 0.4, "#9d8566");
    function wandzug(vonX, vonZ, laengs, lang, luecke) {
      const stueck = (ab, wie) => laengs === "x"
        ? kiste(vonX + ab + wie / 2, WAND / 2, vonZ, wie, WAND, 0.22, farbe)
        : kiste(vonX, WAND / 2, vonZ - ab - wie / 2, 0.22, WAND, wie, farbe);
      if (luecke === null) return stueck(0, lang);
      stueck(0, luecke - LUECKE / 2);
      stueck(luecke + LUECKE / 2, lang - luecke - LUECKE / 2);
    }
    for (let k = 0; k <= reihen; k++) {
      for (let i = 0; i < spalten; i++) wandzug(links + i * ZELLE_B, vorn - k * ZELLE_T, "x", ZELLE_B, k === 0 || k === reihen ? null : ZELLE_B / 2);
    }
    for (let i = 0; i <= spalten; i++) {
      for (let k = 0; k < reihen; k++) wandzug(links + i * ZELLE_B, vorn - k * ZELLE_T, "z", ZELLE_T, i === 0 || i === spalten ? null : ZELLE_T * 0.6);
    }

    const tuerSpalte = Math.floor(spalten / 2);
    const tuer = { x: links + (tuerSpalte + 0.5) * ZELLE_B, z: vorn };
    kiste(tuer.x, 0.78, vorn - 0.14, 1.1, 1.56, 0.08, "#6b4a2d", false);
    kiste(tuer.x + 0.35, 0.75, vorn - 0.2, 0.1, 0.1, 0.06, "#e8c13d", false);

    for (let i = 0; i < spalten; i++) {
      for (let k = 0; k < reihen; k++) {
        const x = links + (i + 0.5) * ZELLE_B, z = vorn - (k + 0.5) * ZELLE_T;
        const eingang = i === tuerSpalte && k === 0, w = zufall();
        if (!eingang && w < 0.14) {
          kiste(x, 0.02, z, ZELLE_B - 0.6, 0.03, ZELLE_T - 0.6, "#4f9446", false);
          for (const [dx, dz] of [[-2.3, -2.5], [2.4, -2.2], [-2.1, 2.4], [2.2, 2.6]]) {
            kiste(x + dx, 0.55, z + dz, 0.2, 1.1, 0.2, "#6b4a2d");
            kiste(x + dx, 1.45, z + dz, 1.1, 0.9, 1.1, "#3f8f47", false);
          }
          kiste(x, 0.18, z, 1.8, 0.34, 1.8, "#a9aaa6");
          kiste(x, 0.37, z, 1.5, 0.05, 1.5, "#4aa8d8", false);
        } else if (!eingang && w < 0.28) {
          for (const dx of [-2.2, 2.2]) for (const dz of [-2.5, 2.5]) kiste(x + dx, WAND / 2, z + dz, 0.45, WAND, 0.45, "#e4ded0");
          kiste(x, 0.02, z, 3, 0.03, 5.5, "#8c2f36", false);
          kiste(x - 2.9, 0.35, z, 0.7, 0.62, 1.6, "#6b4a2d");
          kiste(x - 2.9, 0.75, z, 0.55, 0.2, 1.3, "#e8c13d", false);
        } else {
          const zimmer = moebliere({ x, z, b: ZELLE_B, t: ZELLE_T, vorne: 1, art: "wohnung", saat: 1 + Math.floor(zufall() * 2e9) });
          for (const t of zimmer.teile) if (Math.abs(t.x - x) < ZELLE_B / 2 - 0.15) teile.push(t);
        }
        if (!eingang && zufall() < 0.35) muenzen.push({ id: 100000 + nr * 100 + i * 10 + k, x: x + (zufall() - 0.5) * 1.4, z: z + (zufall() - 0.5) * 1.4 });
      }
    }
    return { teile, muenzen, tuer, breit, tief, spawn: { x: tuer.x, z: vorn - 1.3 }, zimmer: spalten * reihen };
  }

  function schliesse() {
    if (!offen) return;
    gruppe.remove(offen.halter);
    offen.netz.dispose();
    offen.huelle.geometry.dispose();
    for (const c of offen.klumpen) world.removeCollider(c, false);
    offen = null;
  }

  return {
    schliesse,
    aktiv: () => !!offen,
    oeffne(haus, nr, schon) {
      schliesse();
      const plan = entwirf(haus, nr);
      const halter = new THREE.Group();
      halter.position.y = HOCH;
      const netz = new THREE.InstancedMesh(wuerfel, stoff, plan.teile.length);
      const klumpen = [];
      plan.teile.forEach((k, i) => {
        netz.setMatrixAt(i, lage.compose(ort.set(k.x, k.y, k.z), gerade, mass.set(k.b, k.h, k.t)));
        netz.setColorAt(i, ton.set(k.farbe));
        if (k.fest) klumpen.push(world.createCollider(RAPIER.ColliderDesc.cuboid(k.b / 2, k.h / 2, k.t / 2).setTranslation(k.x, k.y + boden + HOCH, k.z)));
      });
      netz.receiveShadow = true;
      netz.frustumCulled = false;
      const huelle = new THREE.Mesh(new THREE.BoxGeometry(plan.breit + 50, 40, plan.tief + 50), nacht);
      huelle.position.set(haus.x, 8, haus.z);
      const decke = new THREE.Mesh(wuerfel, new THREE.MeshStandardMaterial({ color: "#d8d2c4", emissive: "#4a443a" }));
      decke.position.set(haus.x, WAND + 0.06, haus.z);
      decke.scale.set(plan.breit, 0.1, plan.tief);
      const stuecke = plan.muenzen.filter(m => !schon(m.id)).map(m => {
        const muenze = new THREE.Mesh(taler, gold);
        muenze.position.set(m.x, 0.42, m.z);
        muenze.rotation.x = Math.PI / 2;
        halter.add(muenze);
        return { id: m.id, netz: muenze };
      });
      halter.add(netz, huelle, decke);
      gruppe.add(halter);
      offen = { halter, netz, huelle, decke, klumpen, stuecke, plan, haus, nr };
      return { x: plan.spawn.x, y: HOCH, z: plan.spawn.z, zimmer: plan.zimmer };
    },
    amAusgang: p => !!offen && Math.hypot(p.x - offen.plan.tuer.x, p.z - offen.plan.tuer.z) < 1.5 && Math.abs(p.y - HOCH) < 2,
    haus: () => offen?.haus,
    takt(wer, ego, zeit) {
      if (!offen) return;
      offen.decke.visible = ego;
      for (const s of offen.stuecke) s.netz.rotation.z = zeit * 2.4;
      const { haus, plan } = offen;
      if (wer && (Math.abs(wer.y - HOCH) > 25 || Math.abs(wer.x - haus.x) > plan.breit / 2 + 8 || Math.abs(wer.z - haus.z) > plan.tief / 2 + 8)) schliesse();
    },
    greifMuenze(p) {
      if (!offen) return -1;
      const i = offen.stuecke.findIndex(s => Math.abs(p.y - HOCH) < 1.5 && Math.hypot(p.x - s.netz.position.x, p.z - s.netz.position.z) < 0.5);
      if (i < 0) return -1;
      const [weg] = offen.stuecke.splice(i, 1);
      offen.halter.remove(weg.netz);
      return weg.id;
    }
  };
}
