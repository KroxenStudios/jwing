import * as THREE from "three";
import { moebliere } from "./moebel.js";
import { istGeraeumig, schaebig, LIFT_AB } from "./tasche.js";

const REIN = 15, RAUS = 24, RIEGEL = 20;
const PRIVAT = new Set(["wohnung", "buero"]);
const KITTEL = ["#c0453d", "#2f6fa8", "#3c8a52", "#7a559c"];

export function erzeugeInnen({ gruppe, world, RAPIER, haeuser, wuerfel, boden, figur, ausblick }) {
  const stoff = new THREE.MeshStandardMaterial({ roughness: 0.85, emissive: "#ffcf8a", emissiveIntensity: 0 });
  const gold = new THREE.MeshStandardMaterial({ color: "#f2d230", metalness: 0.7, roughness: 0.3, emissive: "#6b5500" });
  const taler = new THREE.CylinderGeometry(0.14, 0.14, 0.04, 16);
  const korken = new THREE.MeshStandardMaterial({ color: "#d2603a", metalness: 0.5, roughness: 0.45, emissive: "#4a1a08" });
  const zacken = new THREE.CylinderGeometry(0.11, 0.13, 0.06, 9);
  const schwarz = new THREE.MeshBasicMaterial({ color: "#07090c" });
  const lage = new THREE.Matrix4(), ort = new THREE.Vector3(), mass = new THREE.Vector3(), gerade = new THREE.Quaternion(), ton = new THREE.Color();

  const vorhang = new THREE.InstancedMesh(wuerfel, schwarz, haeuser.length);
  const blatt = new THREE.InstancedMesh(wuerfel, new THREE.MeshStandardMaterial({ roughness: 0.7 }), haeuser.length);
  const klinke = new THREE.InstancedMesh(wuerfel, gold, haeuser.length);
  const geknackt = new Set(), riegel = new Map();
  const abgeschlossen = nr => PRIVAT.has(haeuser[nr].art) && !geknackt.has(nr);
  const geraeumig = nr => PRIVAT.has(haeuser[nr].art) && istGeraeumig(haeuser[nr]);
  const verbaut = nr => abgeschlossen(nr) || geraeumig(nr);
  const schwelle = h => h.z + h.vorne * (h.t / 2 - 0.1);
  const treppe = h => ({ x: h.x - (h.b / 2 - 0.72), z: h.z + h.vorne * (h.t / 2 - 0.85) });
  const hatTreppe = nr => haeuser[nr].etagen > 1 && !geraeumig(nr);

  function leg(netz, nr, an, x, y, z, b, h, t) {
    netz.setMatrixAt(nr, lage.compose(ort.set(x, y, z), gerade, an ? mass.set(b, h, t) : mass.setScalar(0)));
    netz.instanceMatrix.needsUpdate = true;
  }
  const bewohnt = new Map();
  const matte = s => ({ x: s.x + 0.15, y: 0.135, z: s.z, b: 1.05, h: 0.03, t: 1.05, farbe: "#ffcc33" });
  function treppenlauf(h, s) {
    const lauf = [matte(s)];
    for (let n = 0; n < 8; n++) lauf.push({ x: s.x - 0.12, y: 0.12 + (n + 1) * 0.1, z: s.z + h.vorne * (0.52 - n * 0.15), b: 0.8, h: (n + 1) * 0.2, t: 0.15, farbe: n % 2 ? "#e8b45c" : "#c98f3e" });
    for (const d of [0.62, -0.62]) lauf.push({ x: s.x + 0.32, y: 1, z: s.z + d, b: 0.07, h: 1.8, t: 0.07, farbe: "#ffcc33" });
    return lauf;
  }
  function liftTuer(h, s) {
    const wand = h.x - h.b / 2 + 0.26;
    return [
      matte(s),
      { x: wand, y: 0.99, z: s.z, b: 0.1, h: 1.75, t: 1.15, farbe: "#3b424b" },
      ...[-0.25, 0.25].map(d => ({ x: wand + 0.07, y: 0.93, z: s.z + d, b: 0.05, h: 1.58, t: 0.47, farbe: "#cfd8e2" })),
      { x: wand + 0.08, y: 1.9, z: s.z, b: 0.05, h: 0.14, t: 0.46, farbe: "#ff8a1f" }
    ];
  }
  function haengen(nr) {
    const h = haeuser[nr], zu = abgeschlossen(nr);
    leg(blatt, nr, zu, h.x, h.tuer.h / 2, schwelle(h), h.tuer.b, h.tuer.h, 0.09);
    leg(klinke, nr, zu, h.x + h.tuer.b * 0.32, 0.72, schwelle(h) + h.vorne * 0.07, 0.09, 0.09, 0.06);
    leg(vorhang, nr, !zu && (geraeumig(nr) || !bewohnt.has(nr)), h.x, h.tuer.h / 2, schwelle(h), h.tuer.b, h.tuer.h, 0.04);
  }
  haeuser.forEach((h, nr) => {
    blatt.setColorAt(nr, ton.set(["#7a4f30", "#5d3b28", "#34556b", "#7c3a34", "#3f5f45"][h.saat % 5]));
    haengen(nr);
  });
  for (const n of [vorhang, blatt, klinke]) {
    n.frustumCulled = false;
    gruppe.add(n);
  }

  function guckloecher(h) {
    const rahmen = [], waende = [];
    const seiten = [{ x: -1, z: 0, lang: h.t }, { x: 1, z: 0, lang: h.t }, { x: 0, z: -h.vorne, lang: h.b }, { x: 0, z: h.vorne, lang: h.b }];
    for (const s of seiten) {
      const strasse = s.z === h.vorne;
      const halb = (s.x ? h.b : h.t) / 2;
      const neben = (h.b - h.tuer.b) / 2;
      const breit = strasse ? Math.min(2.2, neben - 0.55) : Math.min(2.4, s.lang * 0.42);
      if (breit < 0.7) continue;
      const lagen = strasse ? [-1, 1].map(k => k * (h.tuer.b + neben) / 2) : [0];
      const scheiben = lagen.map(u => ({
        x: s.x ? h.x + s.x * (halb - 0.215) : h.x + u, y: 1.12,
        z: s.x ? h.z + u : h.z + s.z * (halb - 0.215), b: breit, h: 0.82
      }));
      for (const g of scheiben) {
        const holz = (y, hoch, lang, u = 0) => rahmen.push({ x: g.x + (s.x ? 0 : u), y, z: g.z + (s.x ? u : 0), b: s.x ? 0.05 : lang, h: hoch, t: s.x ? lang : 0.05, farbe: "#e6dfce" });
        for (const k of [-1, 1]) {
          holz(g.y + k * 0.44, 0.07, breit + 0.14);
          holz(g.y, 0.88, 0.07, k * (breit / 2 + 0.035));
        }
        holz(g.y, 0.82, 0.04);
      }
      waende.push({ scheiben, aussen: s, anker: { x: scheiben[0].x, y: boden + 1.12, z: scheiben[0].z } });
    }
    return { rahmen, waende };
  }

  function einziehen(nr) {
    const h = haeuser[nr];
    const { teile: roh, theke, muenze } = moebliere(h);
    const stufen = hatTreppe(nr) ? treppe(h) : null;
    const teile = stufen ? roh.filter(q => Math.abs(q.x - stufen.x) > 0.55 + q.b / 2 || Math.abs(q.z - stufen.z) > 0.6 + q.t / 2) : roh;
    if (stufen) teile.push(...(h.etagen >= LIFT_AB ? liftTuer(h, stufen) : treppenlauf(h, stufen)));
    const { rahmen, waende } = guckloecher(h);
    teile.push(...rahmen);
    if (h.zone === "arm") for (const q of teile) q.farbe = schaebig(q.farbe);
    const netz = new THREE.InstancedMesh(wuerfel, stoff, teile.length);
    const klumpen = [];
    teile.forEach((k, i) => {
      netz.setMatrixAt(i, lage.compose(ort.set(k.x, k.y, k.z), gerade, mass.set(k.b, k.h, k.t)));
      netz.setColorAt(i, ton.set(k.farbe));
      if (k.fest) klumpen.push(world.createCollider(RAPIER.ColliderDesc.cuboid(k.b / 2, k.h / 2, k.t / 2).setTranslation(k.x, k.y + boden, k.z)));
    });
    netz.castShadow = netz.receiveShadow = true;
    netz.computeBoundingSphere();
    gruppe.add(netz);

    let wirt = null, stueck = null;
    if (theke && figur) {
      wirt = figur(KITTEL[h.saat % KITTEL.length]);
      wirt.scale.setScalar(0.62);
      wirt.position.set(theke.verkaeufer.x, 0.12, theke.verkaeufer.z);
      wirt.rotation.y = theke.blick;
      gruppe.add(wirt);
    }
    if (muenze) {
      stueck = h.zone === "mitte" ? new THREE.Mesh(taler, gold) : new THREE.Mesh(zacken, korken);
      stueck.position.set(muenze.x, 0.42, muenze.z);
      stueck.rotation.x = Math.PI / 2;
      gruppe.add(stueck);
    }
    const scheiben = waende.flatMap(w => w.scheiben.map(g => ({ ...g, quer: !!w.aussen.x })));
    const fenster = scheiben.length ? [ausblick.raum({
      eltern: gruppe, scheiben, haus: nr, ohne: [netz, wirt, stueck, vorhang, blatt, klinke],
      halb: { x: h.b / 2, z: h.t / 2 }, mitte: { x: h.x, y: boden + 1.2, z: h.z },
      weit: Math.hypot(h.b, h.t) / 2 + 22, schaerfe: 384
    })] : [];
    bewohnt.set(nr, { netz, klumpen, wirt, stueck, theke, fenster });
    haengen(nr);
  }

  function ausziehen(nr) {
    const { netz, klumpen, wirt, stueck, fenster } = bewohnt.get(nr);
    fenster.forEach(weg => weg());
    gruppe.remove(netz);
    netz.dispose();
    if (wirt) {
      gruppe.remove(wirt);
      wirt.traverse(o => o.isMesh && o.geometry.dispose());
      for (const m of wirt.userData.eigeneStoffe || []) m.dispose();
    }
    if (stueck) gruppe.remove(stueck);
    for (const c of klumpen) world.removeCollider(c, false);
    bewohnt.delete(nr);
    haengen(nr);
  }

  function verriegle(nr) {
    const h = haeuser[nr];
    riegel.set(nr, world.createCollider(RAPIER.ColliderDesc.cuboid(h.tuer.b / 2, h.tuer.h / 2, 0.08).setTranslation(h.x, boden + h.tuer.h / 2, schwelle(h))));
  }
  function entriegle(nr) {
    world.removeCollider(riegel.get(nr), false);
    riegel.delete(nr);
  }

  const abstand = (h, p) => Math.hypot(Math.max(0, Math.abs(p.x - h.x) - h.b / 2), Math.max(0, Math.abs(p.z - h.z) - h.t / 2), Math.max(0, p.y - 5));

  return {
    bewohnt,
    takt(blick, tag, zeit) {
      stoff.emissiveIntensity = (1 - tag) * 0.2;
      for (const nr of bewohnt.keys()) if (abstand(haeuser[nr], blick) > RAUS) ausziehen(nr);
      let naechster = -1, nah = REIN;
      for (let nr = 0; nr < haeuser.length; nr++) {
        const d = abstand(haeuser[nr], blick);
        if (d < RIEGEL && verbaut(nr) && !riegel.has(nr)) verriegle(nr);
        if (d < nah && !bewohnt.has(nr) && !verbaut(nr)) { nah = d; naechster = nr; }
      }
      for (const nr of riegel.keys()) if (!verbaut(nr) || abstand(haeuser[nr], blick) > RIEGEL + 8) entriegle(nr);
      if (naechster >= 0) einziehen(naechster);
      for (const b of bewohnt.values()) if (b.stueck) b.stueck.rotation.z = zeit * 2.4;
    },
    tuerBei(p) {
      if (p.y > 1.6) return null;
      const nr = haeuser.findIndex((h, i) => Math.abs(p.x - h.x) < h.tuer.b / 2 + 0.35 && Math.abs(p.z - (h.z + h.vorne * (h.t / 2 + 0.4))) < 0.65 && verbaut(i));
      return nr < 0 ? null : { nr, haus: haeuser[nr], zu: abgeschlossen(nr) };
    },
    treppeBei(p) {
      if (p.y > 1.6) return null;
      for (const nr of bewohnt.keys()) {
        if (!hatTreppe(nr)) continue;
        const s = treppe(haeuser[nr]);
        if (Math.hypot(p.x - s.x, p.z - s.z) < 0.9) return { nr, haus: haeuser[nr] };
      }
      return null;
    },
    vorTreppe(nr) {
      const h = haeuser[nr], s = treppe(h);
      return { x: s.x + 0.9, z: s.z };
    },
    geraeumig,
    aufschliessen(nr) {
      geknackt.add(nr);
      if (!verbaut(nr) && riegel.has(nr)) entriegle(nr);
      haengen(nr);
    },
    thekeBei(p) {
      for (const [nr, b] of bewohnt) {
        if (b.theke && p.y < 1.5 && Math.hypot(p.x - b.theke.kunde.x, p.z - b.theke.kunde.z) < 1.1) return { nr, art: haeuser[nr].art };
      }
      return null;
    },
    greifMuenze(p, schon) {
      for (const [nr, b] of bewohnt) {
        if (!b.stueck) continue;
        if (schon(nr)) { gruppe.remove(b.stueck); b.stueck = null; continue; }
        if (p.y > 1.5 || Math.hypot(p.x - b.stueck.position.x, p.z - b.stueck.position.z) > 0.5) continue;
        gruppe.remove(b.stueck);
        b.stueck = null;
        return nr;
      }
      return -1;
    }
  };
}
