import * as THREE from "three";
import { moebliere } from "./moebel.js";
import { ERDGESCHOSS, STOCK } from "./stadtplan.js";

export const LIFT_AB = 5;
const HOCH = 900, ZELLE_B = 7.4, ZELLE_T = 8.2, WAND = 2.3, LUECKE = 1.7;
const ZUSCHNITT = [[2, 2], [2, 3], [3, 2], [3, 3], [2, 4], [3, 4], [4, 4], [5, 6]];
const TAPETE = { vorstadt: ["#c9bda6", "#a9b9b0", "#c4a39a", "#a8aec2", "#d3c9a0"], arm: ["#8a7d68", "#76766a", "#85706a"], mitte: ["#dad6ce", "#2f3a4a", "#4a3b3b", "#c9ced6"] };
const ENG = { arm: [[1, 1], [2, 1], [1, 2]], vorstadt: [[2, 1], [2, 2], [1, 2]], mitte: [[2, 2], [3, 2], [2, 3], [3, 3]] };
const BEUTE = { arm: 0.14, vorstadt: 0.33, mitte: 0.6 };
const GLAS_B = 3.4, BRUESTUNG = 0.55, STURZ = 1.9;
const SEITEN = [{ id: "vorn", x: 0, z: 1 }, { id: "hinten", x: 0, z: -1 }, { id: "west", x: -1, z: 0 }, { id: "ost", x: 1, z: 0 }];

export const istGeraeumig = haus => haus.saat % 100 < (haus.zone === "arm" ? 8 : 22);
export const schaebig = farbe => "#" + new THREE.Color(farbe).lerp(new THREE.Color("#5b4d3a"), 0.45).getHexString();

export function erzeugeTaschen({ gruppe, world, RAPIER, wuerfel, boden, ausblick }) {
  const stoff = new THREE.MeshStandardMaterial({ roughness: 0.85, emissive: "#ffcf8a", emissiveIntensity: 0.07 });
  const nacht = new THREE.MeshBasicMaterial({ color: "#05060a", side: THREE.BackSide, fog: false });
  const gold = new THREE.MeshStandardMaterial({ color: "#f2d230", metalness: 0.7, roughness: 0.3, emissive: "#6b5500" });
  const taler = new THREE.CylinderGeometry(0.14, 0.14, 0.04, 16);
  const korken = new THREE.MeshStandardMaterial({ color: "#d2603a", metalness: 0.5, roughness: 0.45, emissive: "#4a1a08" });
  const zacken = new THREE.CylinderGeometry(0.11, 0.13, 0.06, 9);
  const lage = new THREE.Matrix4(), ort = new THREE.Vector3(), mass = new THREE.Vector3(), gerade = new THREE.Quaternion(), ton = new THREE.Color();
  let offen = null;

  function entwirf(haus, nr, etage) {
    let s = ((haus.saat + etage * 104729) % 2147483000) + 11;
    const zufall = () => ((s = (s * 48271) % 2147483647) / 2147483647);
    zufall();
    zufall();
    const wurf = zufall(), arm = haus.zone === "arm", spitze = etage > 0 && etage === haus.etagen - 1;
    const gross = haus.zone === "mitte" || haus.etagen >= LIFT_AB;
    const eng = ENG[haus.zone];
    const [spalten, reihen] = istGeraeumig(haus) ? ZUSCHNITT[wurf > 0.9 ? 7 : Math.floor((wurf / 0.9) * 7)] : eng[Math.floor(wurf * eng.length)];
    const breit = spalten * ZELLE_B, tief = reihen * ZELLE_T;
    const links = haus.x - breit / 2, vorn = haus.z + tief / 2;
    const tapeten = TAPETE[haus.zone];
    const teile = [], muenzen = [], farbe = tapeten[(haus.saat + (haus.zone === "mitte" ? etage : 0)) % tapeten.length];
    const kiste = (x, y, z, b, h, t, f, fest = true) => teile.push({ x, y, z, b, h, t, farbe: f, fest });
    const taler = (i, k, n, x, z) => muenzen.push({ id: 100000 + nr * 100000 + etage * 200 + (i * 10 + k) * 3 + n, x, z });

    kiste(haus.x, -0.2, haus.z, breit + 0.4, 0.4, tief + 0.4, arm ? "#6e5d47" : haus.zone === "mitte" ? "#5a5e66" : "#9d8566");
    const glas = { vorn: [], hinten: [], west: [], ost: [] };
    function wandzug(vonX, vonZ, laengs, lang, luecke, fensterIn = null) {
      const stueck = (ab, wie, unten = 0, bis = WAND, dick = 0.22, f = farbe, fest = true) => laengs === "x"
        ? kiste(vonX + ab + wie / 2, (unten + bis) / 2, vonZ, wie, bis - unten, dick, f, fest)
        : kiste(vonX, (unten + bis) / 2, vonZ - ab - wie / 2, dick, bis - unten, wie, f, fest);
      if (fensterIn) {
        const gb = gross ? lang - 0.9 : GLAS_B, unten = gross ? 0.16 : BRUESTUNG, oben = gross ? 2.14 : STURZ;
        const ab = (lang - gb) / 2, sprossen = Math.max(2, Math.round(gb / 1.7));
        stueck(0, ab);
        stueck(ab + gb, ab);
        stueck(ab, gb, 0, unten);
        stueck(ab, gb, oben, WAND);
        for (const y of [unten, oben]) stueck(ab - 0.06, gb + 0.12, y - 0.04, y + 0.04, 0.34, gross ? "#2a3038" : "#ece8dd", false);
        for (let n = 0; n <= sprossen; n++) stueck(ab + gb * n / sprossen - 0.03, 0.06, unten, oben, 0.28, gross ? "#2a3038" : "#ece8dd", false);
        glas[fensterIn].push({
          x: laengs === "x" ? vonX + lang / 2 : vonX, y: (unten + oben) / 2,
          z: laengs === "x" ? vonZ : vonZ - lang / 2, b: gb, h: oben - unten, quer: laengs === "z"
        });
        return;
      }
      if (luecke === null) return stueck(0, lang);
      stueck(0, luecke - LUECKE / 2);
      stueck(luecke + LUECKE / 2, lang - luecke - LUECKE / 2);
    }
    const tuerSpalte = Math.floor(spalten / 2);
    const luke = (art, n) => (arm && (haus.saat + n * 7 + etage) % 3 === 0 ? null : art);
    for (let k = 0; k <= reihen; k++) {
      for (let i = 0; i < spalten; i++) {
        if (gross && k > 0 && k < reihen) continue;
        const aussen = k === 0 ? (i === tuerSpalte ? null : luke("vorn", i)) : k === reihen ? luke("hinten", i + 3) : null;
        wandzug(links + i * ZELLE_B, vorn - k * ZELLE_T, "x", ZELLE_B, k === 0 || k === reihen ? null : ZELLE_B / 2, aussen);
      }
    }
    for (let i = 0; i <= spalten; i++) {
      for (let k = 0; k < reihen; k++) {
        if (gross && i > 0 && i < spalten) continue;
        const aussen = i === 0 ? luke("west", k + 5) : i === spalten ? luke("ost", k + 9) : null;
        wandzug(links + i * ZELLE_B, vorn - k * ZELLE_T, "z", ZELLE_T, i === 0 || i === spalten ? null : ZELLE_T * 0.6, aussen);
      }
    }

    if (gross) for (let i = 1; i < spalten; i++) for (let k = 1; k < reihen; k++) kiste(links + i * ZELLE_B, WAND / 2, vorn - k * ZELLE_T, 0.46, WAND, 0.46, "#c9ccd1");
    const tuer = { x: links + (tuerSpalte + 0.5) * ZELLE_B, z: vorn };
    const stellen = [];
    const hinten = vorn - tief;
    if (etage === 0) {
      stellen.push({ art: "tuer", x: tuer.x, z: vorn - 0.6 });
    } else {
      stellen.push({ art: "runter", x: tuer.x - 0.5, z: vorn - 0.9 });
    }
    if (haus.etagen >= LIFT_AB) stellen.push({ art: "lift", x: tuer.x + 2.4, z: vorn - 0.8 });
    if (etage < haus.etagen - 1) stellen.push({ art: "hoch", x: links + breit - 1.15, z: hinten + 1.15 });

    for (let i = 0; i < spalten; i++) {
      for (let k = 0; k < reihen; k++) {
        const x = links + (i + 0.5) * ZELLE_B, z = vorn - (k + 0.5) * ZELLE_T;
        const eingang = i === tuerSpalte && k === 0, w = arm ? 1 : zufall();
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
        if (spitze) for (let n = 0; n < 2; n++) taler(i, k, n, x - 0.6 + n * 1.2, z + (zufall() - 0.5) * 1.4);
        else if (!eingang && zufall() < BEUTE[haus.zone]) taler(i, k, 0, x + (zufall() - 0.5) * 1.4, z + (zufall() - 0.5) * 1.4);
      }
    }
    const moebel = teile.filter(q => q.y < 0 || q.h >= WAND || !stellen.some(p => Math.abs(q.x - p.x) < 0.9 + q.b / 2 && Math.abs(q.z - p.z) < 0.9 + q.t / 2));
    if (arm) for (const q of moebel) q.farbe = schaebig(q.farbe);
    teile.length = 0;
    teile.push(...moebel);

    for (const p of stellen) {
      if (p.art === "tuer") {
        kiste(p.x, 0.78, vorn - 0.14, 1.1, 1.56, 0.08, "#6b4a2d", false);
        kiste(p.x + 0.35, 0.75, vorn - 0.2, 0.1, 0.1, 0.06, "#e8c13d", false);
      } else if (p.art === "lift") {
        kiste(p.x, 0.03, p.z, 1.2, 0.04, 1.1, "#ffcc33", false);
        kiste(p.x, 0.9, vorn - 0.14, 1.2, 1.8, 0.08, "#b9c2cc", false);
        kiste(p.x, 0.9, vorn - 0.19, 0.04, 1.7, 0.03, "#2a3038", false);
        kiste(p.x, 1.98, vorn - 0.2, 0.5, 0.14, 0.04, "#ffb02e", false);
      } else if (p.art === "hoch") {
        for (let n = 0; n < 8; n++) kiste(p.x, (n + 1) * 0.11, p.z + 0.65 - n * 0.2, 1.2, (n + 1) * 0.22, 0.2, n % 2 ? "#e8b45c" : "#c98f3e", false);
        for (const k of [-1, 1]) kiste(p.x + k * 0.66, 0.95, p.z, 0.08, 1.9, 0.08, "#ffcc33", false);
      } else {
        kiste(p.x, 0.025, p.z, 1.25, 0.04, 1.25, "#121418", false);
        for (let n = 0; n < 4; n++) kiste(p.x, 0.06, p.z - 0.45 + n * 0.3, 1.05 - n * 0.16, 0.03, 0.16, "#8a6f4c", false);
        for (const k of [-1, 1]) kiste(p.x + k * 0.68, 0.35, p.z, 0.07, 0.7, 1.3, "#3d434c", false);
      }
    }
    return { teile, muenzen, stellen, glas, breit, tief, zimmer: spalten * reihen };
  }

  function fensterFront(halter, haus, nr, etage, plan) {
    const scheiben = SEITEN.flatMap(s => plan.glas[s.id].map(g => ({ ...g, quer: !!s.x })));
    if (!scheiben.length) return [];
    const echt = etage ? ERDGESCHOSS + (etage - 1) * STOCK : 0.12;
    const halb = { x: plan.breit / 2, z: plan.tief / 2 };
    return [ausblick.raum({
      eltern: halter, scheiben, haus: nr, ohne: [halter], halb,
      mitte: { x: haus.x, y: boden + HOCH + 1.2, z: haus.z },
      versatz: { x: 0, y: echt - HOCH, z: 0 },
      weit: Math.hypot(halb.x, halb.z) + (echt > 30 ? 140 : 24),
      schaerfe: plan.breit > 20 ? 512 : 384
    })];
  }

  function schliesse() {
    if (!offen) return;
    offen.fenster.forEach(weg => weg());
    gruppe.remove(offen.halter);
    offen.netz.dispose();
    offen.huelle.geometry.dispose();
    for (const c of offen.klumpen) world.removeCollider(c, false);
    offen = null;
  }

  return {
    schliesse,
    aktiv: () => !!offen,
    plan: () => offen?.plan,
    oeffne(haus, nr, etage, bei, schon, fertig) {
      schliesse();
      const plan = fertig || entwirf(haus, nr, etage);
      const halter = new THREE.Group();
      halter.position.y = HOCH;
      const netz = new THREE.InstancedMesh(wuerfel, stoff, plan.teile.length);
      const klumpen = [];
      plan.teile.forEach((k, i) => {
        netz.setMatrixAt(i, lage.compose(ort.set(k.x, k.y, k.z), gerade, mass.set(k.b, k.h, k.t)));
        netz.setColorAt(i, ton.set(k.farbe));
        if (k.fest) klumpen.push(world.createCollider(RAPIER.ColliderDesc.cuboid(k.b / 2, k.h / 2, k.t / 2).setTranslation(k.x, k.y + boden + HOCH, k.z)));
      });
      for (const s of SEITEN) {
        const quer = !!s.x;
        for (const g of plan.glas[s.id]) {
          klumpen.push(world.createCollider(RAPIER.ColliderDesc.cuboid(quer ? 0.08 : g.b / 2, g.h / 2, quer ? g.b / 2 : 0.08).setTranslation(g.x, g.y + boden + HOCH, g.z)));
        }
      }
      netz.receiveShadow = true;
      netz.frustumCulled = false;
      const huelle = new THREE.Mesh(new THREE.BoxGeometry(plan.breit + 50, 40, plan.tief + 50), nacht);
      huelle.position.set(haus.x, 8, haus.z);
      const decke = new THREE.Mesh(wuerfel, new THREE.MeshStandardMaterial({ color: "#d8d2c4", emissive: "#4a443a" }));
      decke.position.set(haus.x, WAND + 0.06, haus.z);
      decke.scale.set(plan.breit, 0.1, plan.tief);
      const stuecke = plan.muenzen.filter(m => !schon(m.id)).map(m => {
        const muenze = haus.zone === "mitte" ? new THREE.Mesh(taler, gold) : new THREE.Mesh(zacken, korken);
        muenze.position.set(m.x, 0.42, m.z);
        muenze.rotation.x = Math.PI / 2;
        halter.add(muenze);
        return { id: m.id, netz: muenze };
      });
      halter.add(netz, huelle, decke, ...(plan.extra || []));
      gruppe.add(halter);
      offen = { halter, netz, huelle, decke, klumpen, stuecke, plan, haus, nr, etage, fenster: fensterFront(halter, haus, nr, etage, plan) };
      const ziel = plan.stellen.find(p => p.art === bei) || plan.stellen[0];
      const richtung = ziel.z > haus.z ? -1 : 1;
      return { x: ziel.x, y: HOCH, z: ziel.z + richtung * (ziel.art === "hoch" ? 1.15 : 0.6), blickt: richtung < 0 ? 0 : Math.PI, zimmer: plan.zimmer };
    },
    stelle(p) {
      if (!offen || Math.abs(p.y - HOCH) > 2) return null;
      return offen.plan.stellen.find(s => Math.hypot(p.x - s.x, p.z - s.z) < (s.r || 1.25))?.art ?? null;
    },
    wo: () => offen && { haus: offen.haus, nr: offen.nr, etage: offen.etage },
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
