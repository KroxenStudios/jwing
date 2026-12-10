import * as THREE from "three";
import { STADT, STRASSE, SCHRITT_X, SCHRITT_Z } from "./stadtplan.js";

const WAGEN = 340, SICHT = 190, WACH = 270, KOERPER = 12, SPUR = 1.65, ABBIEGEN = 4.4;
const LACK = ["#d6463c", "#2f7fc1", "#e8e4dc", "#2b3038", "#e8b93a", "#3f9b5b", "#8f99a3", "#7a3f8f", "#e0752e"];
const BAUARTEN = [
  { lang: 2.2, kabine: [0.98, 0.36, 1.05, 0.18], tempo: 6.5 },
  { lang: 2.35, kabine: [1.02, 0.55, 1.55, 0.22], tempo: 5.4 },
  { lang: 2.4, kabine: [0.98, 0.4, 0.75, -0.35], tempo: 5.8 },
  { lang: 1.75, kabine: [0.92, 0.4, 0.95, 0.1], tempo: 7.2 }
];

const knoten = (i, k) => ({ x: STADT.x0 + STRASSE / 2 + i * SCHRITT_X, z: STADT.z0 + STRASSE / 2 + k * SCHRITT_Z });

export function erzeugeVerkehr({ gruppe, world, RAPIER, boden }) {
  const eins = l => l[Math.floor(Math.random() * l.length)];

  function weiter(von, nach) {
    const [i, k] = nach;
    const wege = [[i + 1, k], [i - 1, k], [i, k + 1], [i, k - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a <= STADT.spalten && b <= STADT.reihen && !(a === von[0] && b === von[1]));
    const gerade = wege.find(([a, b]) => a - i === i - von[0] && b - k === k - von[1]);
    return gerade && Math.random() < 0.6 ? gerade : eins(wege);
  }

  function spurPunkt(von, nach, vonEnde) {
    const a = knoten(...von), b = knoten(...nach);
    const lang = Math.hypot(b.x - a.x, b.z - a.z), dx = (b.x - a.x) / lang, dz = (b.z - a.z) / lang;
    const ab = vonEnde ? lang - ABBIEGEN : ABBIEGEN;
    return { x: a.x + dx * ab - dz * SPUR, z: a.z + dz * ab + dx * SPUR, dx, dz };
  }

  function gerade(w) {
    const p = spurPunkt(w.von, w.nach, false), q = spurPunkt(w.von, w.nach, true);
    w.bahn = { a: p, b: q, ecke: null, lang: Math.hypot(q.x - p.x, q.z - p.z) };
  }
  function kurve(w) {
    const danach = weiter(w.von, w.nach);
    const p = spurPunkt(w.von, w.nach, true), q = spurPunkt(w.nach, danach, false);
    const quer = Math.abs(p.dx * q.dx + p.dz * q.dz) < 0.5;
    const ecke = quer ? (Math.abs(p.dx) > 0.5 ? { x: q.x, z: p.z } : { x: p.x, z: q.z }) : { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2 };
    w.bahn = { a: p, b: q, ecke, lang: Math.hypot(ecke.x - p.x, ecke.z - p.z) + Math.hypot(q.x - ecke.x, q.z - ecke.z), danach };
  }

  const wagen = Array.from({ length: WAGEN }, (_, n) => {
    const i = Math.floor(Math.random() * STADT.spalten), k = Math.floor(Math.random() * (STADT.reihen + 1));
    const richtung = n % 2 ? [[i, k], [i + 1, k]] : [[i + 1, k], [i, k]];
    const w = { von: richtung[0], nach: richtung[1], s: 0, v: 0, art: n % BAUARTEN.length, farbe: eins(LACK), x: 0, z: 0, dreh: 0, geduld: 0, benommen: 0 };
    if (n % 3 === 0) {
      const spalte = Math.floor(Math.random() * (STADT.spalten + 1)), zeile = Math.floor(Math.random() * STADT.reihen);
      [w.von, w.nach] = n % 2 ? [[spalte, zeile], [spalte, zeile + 1]] : [[spalte, zeile + 1], [spalte, zeile]];
    }
    gerade(w);
    w.s = Math.random() * w.bahn.lang;
    setze(w);
    return w;
  });

  function setze(w) {
    const { a, b, ecke, lang } = w.bahn, t = Math.min(1, w.s / lang);
    let x, z, dx, dz;
    if (ecke) {
      const u = 1 - t;
      x = u * u * a.x + 2 * u * t * ecke.x + t * t * b.x;
      z = u * u * a.z + 2 * u * t * ecke.z + t * t * b.z;
      dx = u * (ecke.x - a.x) + t * (b.x - ecke.x);
      dz = u * (ecke.z - a.z) + t * (b.z - ecke.z);
    } else {
      x = a.x + (b.x - a.x) * t;
      z = a.z + (b.z - a.z) * t;
      dx = b.x - a.x;
      dz = b.z - a.z;
    }
    w.x = x;
    w.z = z;
    if (dx || dz) w.dreh = Math.atan2(dx, dz);
  }

  const wuerfel = new THREE.BoxGeometry(1, 1, 1);
  const rad = new THREE.CylinderGeometry(0.5, 0.5, 1, 12).rotateZ(Math.PI / 2);
  const netz = (form, stoff, wie) => {
    const m = new THREE.InstancedMesh(form, stoff, WAGEN * wie);
    m.frustumCulled = false;
    m.castShadow = true;
    gruppe.add(m);
    return m;
  };
  const blech = netz(wuerfel, new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.25 }), 4);
  const glas = netz(wuerfel, new THREE.MeshStandardMaterial({ color: "#1d2a38", roughness: 0.1, metalness: 0.6 }), 1);
  const raeder = netz(rad, new THREE.MeshStandardMaterial({ color: "#16181c", roughness: 0.8 }), 4);
  const vorn = netz(wuerfel, new THREE.MeshStandardMaterial({ color: "#fff6d0", emissive: "#fff0b0", emissiveIntensity: 0.2 }), 2);
  const hinten = netz(wuerfel, new THREE.MeshStandardMaterial({ color: "#c8242c", emissive: "#ff2a30", emissiveIntensity: 0.3 }), 2);
  const ton = new THREE.Color();
  wagen.forEach((w, n) => [w.farbe, w.farbe, w.farbe, "#30343b"].forEach((f, j) => blech.setColorAt(n * 4 + j, ton.set(f))));

  const basis = new THREE.Matrix4(), stueck = new THREE.Matrix4(), q = new THREE.Quaternion(), hoch = new THREE.Vector3(0, 1, 0);
  const ort = new THREE.Vector3(), mass = new THREE.Vector3(), eins1 = new THREE.Vector3(1, 1, 1), still = new THREE.Quaternion(), nix = new THREE.Matrix4().makeScale(0, 0, 0);

  function male(w, n) {
    const art = BAUARTEN[w.art], l = art.lang;
    basis.compose(ort.set(w.x, 0, w.z), q.setFromAxisAngle(hoch, w.dreh), eins1);
    const leg = (m, i, x, y, z, b, h, t) => m.setMatrixAt(i, stueck.compose(ort.set(x, y, z), still, mass.set(b, h, t)).premultiply(basis));
    const [kb, kh, kl, kz] = art.kabine;
    leg(blech, n * 4, 0, 0.42, 0, 1.12, 0.34, l);
    leg(blech, n * 4 + 1, 0, 0.62 + kh, -kz, kb, 0.07, kl * 0.86);
    leg(blech, n * 4 + 2, 0, 0.62, l * 0.36, 1.04, 0.08, l * 0.24);
    leg(blech, n * 4 + 3, 0, 0.27, 0, 1.18, 0.12, l + 0.08);
    leg(glas, n, 0, 0.59 + kh / 2, -kz, kb - 0.05, kh, kl);
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz], j) => leg(raeder, n * 4 + j, sx * 0.55, 0.22, sz * (l / 2 - 0.38), 0.18, 0.44, 0.44));
    [-1, 1].forEach((sx, j) => {
      leg(vorn, n * 2 + j, sx * 0.37, 0.45, l / 2 + 0.02, 0.2, 0.11, 0.04);
      leg(hinten, n * 2 + j, sx * 0.4, 0.45, -l / 2 - 0.02, 0.18, 0.1, 0.04);
    });
  }
  const verstecke = n => {
    for (const [m, wie] of [[blech, 4], [glas, 1], [raeder, 4], [vorn, 2], [hinten, 2]]) for (let j = 0; j < wie; j++) m.setMatrixAt(n * wie + j, nix);
  };

  const huellen = Array.from({ length: KOERPER }, () => {
    const rb = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -500, 0));
    world.createCollider(RAPIER.ColliderDesc.cuboid(0.58, 0.38, 1.1).setTranslation(0, 0.5, 0), rb);
    return { rb, wagen: null };
  });

  function koerper(blick) {
    const nah = wagen.map(w => [Math.hypot(w.x - blick.x, w.z - blick.z), w]).filter(e => e[0] < 35).sort((a, b) => a[0] - b[0]).slice(0, KOERPER).map(e => e[1]);
    for (const h of huellen) if (h.wagen && !nah.includes(h.wagen)) h.wagen = null;
    for (const w of nah) {
      if (huellen.some(h => h.wagen === w)) continue;
      const frei = huellen.find(h => !h.wagen);
      if (!frei) break;
      frei.wagen = w;
      frei.rb.setTranslation({ x: w.x, y: boden, z: w.z }, false);
    }
    for (const h of huellen) {
      const w = h.wagen;
      h.rb.setNextKinematicTranslation(w ? { x: w.x, y: boden, z: w.z } : { x: 0, y: -500, z: 0 });
      if (w) h.rb.setNextKinematicRotation({ x: 0, y: Math.sin(w.dreh / 2), z: 0, w: Math.cos(w.dreh / 2) });
    }
  }

  function imWeg(w, x, z, weit) {
    const dx = x - w.x, dz = z - w.z, fx = Math.sin(w.dreh), fz = Math.cos(w.dreh);
    const vor = dx * fx + dz * fz;
    return vor > 0.2 && vor < weit && Math.abs(dx * fz - dz * fx) < 1.25;
  }

  return {
    wagen,
    takt(dt, blick, stoesser = []) {
      if (!(dt > 0)) return;
      const schritt = Math.min(dt, 0.1);
      const wach = wagen.filter(w => Math.abs(w.x - blick.x) < WACH && Math.abs(w.z - blick.z) < WACH);
      wagen.forEach((w, n) => {
        if (!wach.includes(w)) return verstecke(n);
        const art = BAUARTEN[w.art];
        const blockiert = stoesser.some(s => s.y < 2.5 && imWeg(w, s.x, s.z, 3.8));
        const vordermann = w.geduld < 5 && wach.some(o => o !== w && imWeg(w, o.x, o.z, 3.6));
        if (stoesser.some(s => Math.hypot(s.vx || 0, s.vz || 0) > 3 && s.y < 2.5 && Math.hypot(s.x - w.x, s.z - w.z) < 1.7)) w.benommen = 3;
        w.benommen = Math.max(0, w.benommen - schritt);
        const wunsch = blockiert || vordermann || w.benommen ? 0 : w.bahn.ecke ? art.tempo * 0.6 : art.tempo;
        w.geduld = vordermann ? w.geduld + schritt : w.geduld > 5 && w.geduld < 7.5 ? w.geduld + schritt : 0;
        w.v += Math.max(-18 * schritt, Math.min(4 * schritt, wunsch - w.v));
        w.s += w.v * schritt;
        if (w.s >= w.bahn.lang) {
          w.s -= w.bahn.lang;
          if (w.bahn.ecke) {
            [w.von, w.nach] = [w.nach, w.bahn.danach];
            gerade(w);
          } else kurve(w);
        }
        setze(w);
        if (Math.hypot(w.x - blick.x, w.z - blick.z) < SICHT) male(w, n);
        else verstecke(n);
      });
      for (const m of [blech, glas, raeder, vorn, hinten]) m.instanceMatrix.needsUpdate = true;
      koerper(blick);
    }
  };
}
