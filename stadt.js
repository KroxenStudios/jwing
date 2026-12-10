import * as THREE from "three";
import { planeStadt, STADT } from "./stadtplan.js";
import { zufahrt, VORPLATZ } from "./stadtboden.js";
import { erzeugePassanten } from "./passanten.js";
import { erzeugeVerkehr } from "./verkehr.js";
import { erzeugeInnen } from "./innen.js";
import { erzeugeTaschen } from "./tasche.js";
import { spiegelBild } from "./spiegel.js";

const NAMEN = { laden: ["Laden", "Shop"], kiosk: ["Kiosk", "Kiosk"], cafe: ["Café", "Café"], baecker: ["Bäckerei", "Bakery"], werkstatt: ["Werkstatt", "Garage"] };
const L = (de, en) => (window.WG ? WG.L(de, en) : de);
const FEST_AB = 55, FEST_WEG = 85, FEIN = 230;

export function baueStadt({ gruppe, world, RAPIER, schild, figur, gelaende }) {
  const plan = planeStadt();
  const boden = gelaende ? STADT.y : 0;
  const wurzel = new THREE.Group();
  wurzel.position.y = boden;
  gruppe.add(wurzel);

  const wuerfel = new THREE.BoxGeometry(1, 1, 1);
  const kugel = new THREE.IcosahedronGeometry(1, 1);
  const dreieck = new THREE.Shape([new THREE.Vector2(-0.5, 0), new THREE.Vector2(0.5, 0), new THREE.Vector2(0, 1)]);
  const prisma = new THREE.ExtrudeGeometry(dreieck, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5).rotateY(Math.PI / 2);
  const lage = new THREE.Matrix4(), dreh = new THREE.Quaternion(), quer = new THREE.Vector3(1, 0, 0);
  const ort = new THREE.Vector3(), mass = new THREE.Vector3(), ton = new THREE.Color();
  const nix = new THREE.Matrix4().makeScale(0, 0, 0);

  const mauer = new THREE.MeshStandardMaterial({ roughness: 0.88 });
  const laubStoff = new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true });
  const dunkel = new THREE.MeshStandardMaterial({ color: "#9fb4c8", roughness: 0.06, metalness: 1, envMap: spiegelBild() });
  const hell = dunkel.clone();
  hell.emissive.set("#ffd27a");
  hell.emissiveIntensity = 0;

  const huete = new Map();
  function schar(wohin, liste, stoff, form = wuerfel, schatten = true) {
    if (!liste.length) return null;
    const m = new THREE.InstancedMesh(form, stoff, liste.length);
    liste.forEach((k, i) => {
      dreh.setFromAxisAngle(quer, k.kipp || 0);
      lage.compose(ort.set(k.x, k.y, k.z), dreh, k.r ? mass.setScalar(k.r) : mass.set(k.b, k.h, k.t));
      m.setMatrixAt(i, lage);
      if (k.farbe) m.setColorAt(i, ton.set(k.farbe));
      if (k.haus !== undefined) {
        if (!huete.has(k.haus)) huete.set(k.haus, []);
        huete.get(k.haus).push({ netz: m, i, echt: lage.clone() });
      }
    });
    m.castShadow = schatten;
    m.receiveShadow = true;
    m.computeBoundingSphere();
    wohin.add(m);
    return m;
  }

  const muster = Object.fromEntries(Object.entries(NAMEN).map(([art, n]) => [art, schild(L(...n), { skala: 1.35, bg: "rgba(24,28,36,0.9)" })]));
  for (const m of Object.values(muster)) m.material.depthTest = true;

  const kacheln = plan.kacheln.map((k, nr) => {
    const g = new THREE.Group(), fein = new THREE.Group(), tafeln = new THREE.Group();
    wurzel.add(g);
    g.add(fein, tafeln);
    schar(g, k.kisten.filter(q => !q.giebel), mauer);
    schar(g, k.kisten.filter(q => q.giebel), mauer, prisma);
    schar(g, k.kronen, laubStoff, kugel);
    schar(fein, k.glas.filter(f => !f.an), dunkel, wuerfel, false);
    schar(fein, k.glas.filter(f => f.an), hell, wuerfel, false);
    for (const s of plan.schilder) {
      if (s.kachel !== nr) continue;
      const t = muster[s.art].clone();
      t.position.set(s.x, s.y, s.z);
      tafeln.add(t);
    }
    return { ...k, fein, tafeln, klumpen: null };
  });

  function verfestige(k) {
    k.klumpen = [];
    for (const q of k.kisten) {
      if (!q.fest) continue;
      const form = RAPIER.ColliderDesc.cuboid(q.b / 2, q.h / 2, q.t / 2).setTranslation(q.x, q.y + boden, q.z).setFriction(0.9);
      k.klumpen.push(world.createCollider(form));
    }
  }
  function loese(k) {
    for (const c of k.klumpen) world.removeCollider(c, false);
    k.klumpen = null;
  }

  const mitte = { x: STADT.x0 + STADT.breite / 2, z: STADT.z0 + STADT.tiefe / 2 };
  const platte = { x: mitte.x, y: -0.36, z: mitte.z, b: STADT.breite + VORPLATZ * 2, h: 0.8, t: STADT.tiefe + VORPLATZ * 2, farbe: "#55595f" };
  schar(wurzel, [platte], mauer, wuerfel, false);
  world.createCollider(RAPIER.ColliderDesc.cuboid(platte.b / 2, platte.h / 2, platte.t / 2).setTranslation(platte.x, platte.y + boden, platte.z).setFriction(1));

  const weg = gelaende ? zufahrt(gelaende) : null;
  if (weg) {
    const lang = weg.bis - weg.ab, steig = Math.atan2(weg.nach - weg.von, lang);
    for (const [breit, y, farbe] of [[8, 0, "#55595f"], [0.18, 0.03, "#e8e4d4"]]) {
      const band = new THREE.Mesh(wuerfel, new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.9 }));
      band.scale.set(Math.hypot(lang, weg.nach - weg.von), 0.1, breit);
      band.position.set((weg.ab + weg.bis) / 2, (weg.von + weg.nach) / 2 + y, weg.z);
      band.rotation.z = steig;
      band.receiveShadow = true;
      gruppe.add(band);
    }
  }
  const tor = schild(L("Stadt", "Downtown"), { skala: 7, bg: "rgba(20,60,160,0.92)" });
  tor.position.set(STADT.x0 - 6, 6, STADT.zufahrtZ);
  tor.material.depthTest = true;
  wurzel.add(tor);

  const leben = new THREE.Group();
  wurzel.add(leben);
  const innen = erzeugeInnen({ gruppe: wurzel, world, RAPIER, haeuser: plan.haeuser, wuerfel, boden, figur });
  const taschen = erzeugeTaschen({ gruppe: wurzel, world, RAPIER, wuerfel, boden });
  const passanten = erzeugePassanten({ gruppe: leben, bloecke: plan.bloecke });
  const verkehr = erzeugeVerkehr({ gruppe: leben, world, RAPIER, boden });

  const hier = new THREE.Vector3();
  const lokal = p => ({ x: p.x, y: p.y - boden, z: p.z });
  let drinnen = -1, zeit = 0, schwenk = 0;
  const wunschOrt = new THREE.Vector3(), ziel = new THREE.Vector3(), alteSicht = new THREE.Quaternion(), neueSicht = new THREE.Quaternion();

  function lupfe(nr) {
    if (nr === drinnen) return;
    for (const [wer, an] of [[drinnen, true], [nr, false]]) {
      for (const { netz, i, echt } of huete.get(wer) || []) {
        netz.setMatrixAt(i, an ? echt : nix);
        netz.instanceMatrix.needsUpdate = true;
      }
    }
    drinnen = nr;
  }

  return {
    boden,
    start: new THREE.Vector3(STADT.x0 - 18, boden, STADT.zufahrtZ + 1.7),
    karte: [
      [mitte.x, mitte.z, STADT.breite, STADT.tiefe, "#4b4f55"],
      ...(weg ? [[(weg.ab + weg.bis) / 2, weg.z, weg.bis - weg.ab, 8, "#4b4f55"]] : []),
      ...plan.bloecke.map(b => [b.x, b.z, b.b, b.t, "#c3b29a"])
    ],
    thekeBei: p => innen.thekeBei(lokal(p)),
    greifMuenze(p, schon) {
      const hierDrin = taschen.greifMuenze(lokal(p));
      return hierDrin >= 0 ? hierDrin : innen.greifMuenze(lokal(p), schon);
    },
    aktionBei(p) {
      const l = lokal(p);
      if (taschen.aktiv()) {
        if (!taschen.amAusgang(l)) return null;
        return {
          text: L("Haus verlassen (E)", "Leave house (E)"),
          tu({ versetze }) {
            const h = taschen.haus();
            versetze({ x: h.x, y: boden + 0.5, z: h.z + h.vorne * (h.t / 2 + 0.7) }, h.vorne > 0 ? Math.PI : 0);
            taschen.schliesse();
          }
        };
      }
      const tuer = innen.tuerBei(l);
      if (!tuer) return null;
      if (tuer.zu) return { text: L("Tür aufbrechen (E)", "Break door open (E)"), tu: ({ knacke }) => knacke(`stadt${tuer.nr}`, () => innen.aufschliessen(tuer.nr)) };
      return {
        text: L("Eintreten (E)", "Go inside (E)"),
        tu({ versetze, melde, schon }) {
          const ziel = taschen.oeffne(tuer.haus, tuer.nr, schon);
          versetze({ x: ziel.x, y: boden + ziel.y + 0.5, z: ziel.z }, 0);
          if (ziel.zimmer >= 12) melde(L("Moment … das war von aussen doch viel kleiner", "Wait … this looked much smaller from outside"), 4500);
        }
      };
    },
    istDrin: p => p.x > STADT.x0 && p.x < STADT.x0 + STADT.breite && p.z > STADT.z0 && p.z < STADT.z0 + STADT.tiefe,
    rahme(kamera, wer, dt) {
      schwenk += ((wer && (drinnen >= 0 || taschen.aktiv()) ? 1 : 0) - schwenk) * Math.min(1, dt * 5);
      if (!wer || schwenk < 0.01) return;
      const dx = kamera.position.x - wer.x, dz = kamera.position.z - wer.z;
      const naeher = Math.min(1, 2 / (Math.hypot(dx, dz) || 1));
      wunschOrt.set(wer.x + dx * naeher, wer.y + 4.3, wer.z + dz * naeher);
      alteSicht.copy(kamera.quaternion);
      kamera.position.lerp(wunschOrt, schwenk);
      kamera.lookAt(ziel.set(wer.x, wer.y, wer.z));
      neueSicht.copy(kamera.quaternion);
      kamera.quaternion.slerpQuaternions(alteSicht, neueSicht, schwenk);
    },
    takt(dt, { blick, tag, stoesser, beimTreffer, ego, wer }) {
      zeit += dt;
      hier.copy(blick);
      hier.y -= boden;
      hell.emissiveIntensity = (1 - tag) * 0.8;
      hell.envMapIntensity = dunkel.envMapIntensity = 0.12 + tag * 0.88;

      let gebaut = false;
      for (const k of kacheln) {
        const d = Math.hypot(Math.max(0, Math.abs(hier.x - k.x) - k.b / 2), Math.max(0, Math.abs(hier.z - k.z) - k.t / 2));
        k.fein.visible = d < FEIN;
        k.tafeln.visible = d < 45;
        if (k.klumpen && d > FEST_WEG) loese(k);
        else if (!k.klumpen && d < FEST_AB && (!gebaut || d < 8)) { verfestige(k); gebaut = true; }
      }

      const nah = Math.hypot(Math.max(0, Math.abs(hier.x - mitte.x) - STADT.breite / 2), Math.max(0, Math.abs(hier.z - mitte.z) - STADT.tiefe / 2));
      innen.takt(hier, tag, zeit);
      if (taschen.aktiv()) taschen.takt(wer ? lokal(wer) : { x: 0, y: -999, z: 0 }, ego, zeit);
      lupfe(!ego && hier.y < 4 ? plan.haeuser.findIndex(h => Math.abs(hier.x - h.x) < h.b / 2 && Math.abs(hier.z - h.z) < h.t / 2) : -1);
      leben.visible = nah < 140;
      if (!leben.visible) return;
      const rempler = stoesser().map(s => ({ ...s, y: s.y - boden }));
      passanten.takt(dt, hier, rempler, beimTreffer);
      verkehr.takt(dt, hier, rempler);
    }
  };
}
