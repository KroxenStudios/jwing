import * as THREE from "three";
import { radMass } from "./bau.js";
import { FELGE_STANDARD, FELGEN_ANTEIL, reifenVon, gueteVon } from "./reifen.js";

const STIRN = 0.098;
const TIEFE = 0.085;
const TAU = Math.PI * 2;
const formen = new Map();
const stoffe = new Map();

function einmal(topf, schluessel, bauen) {
  let x = topf.get(schluessel);
  if (!x) topf.set(schluessel, (x = bauen()));
  return x;
}

const stoff = (color, roughness, metalness) =>
  einmal(stoffe, `${color}|${roughness}|${metalness}`, () => new THREE.MeshStandardMaterial({ color, roughness, metalness, side: THREE.DoubleSide }));

const profil = (t, woelbung) => STIRN + woelbung * TIEFE * (1 - t * t) - Math.max(0, -woelbung) * 0.012;

function speichen(aussen, anzahl, breite, drall, nabe, woelbung) {
  const orte = [];
  const dick = anzahl > 12 ? 0.014 : 0.022;
  const teilung = (TAU * aussen * 0.5) / anzahl;
  const quer = Math.min(teilung * 1.5, 0.05 * breite * (aussen / 0.22));
  const rohling = new THREE.BoxGeometry(1, 1, 1, 7, 1, 1).toNonIndexed();
  const ecken = rohling.attributes.position;
  for (let s = 0; s < anzahl; s++) {
    const start = (s / anzahl) * TAU;
    for (let i = 0; i < ecken.count; i++) {
      const t = ecken.getX(i) + 0.5;
      const weit = aussen * (nabe * 0.8 + (0.98 - nabe * 0.8) * t);
      const winkel = start + drall * t + (ecken.getZ(i) * quer * (1.15 - 0.4 * t)) / Math.max(weit, 0.03);
      orte.push(Math.cos(winkel) * weit, profil(t, woelbung) + ecken.getY(i) * dick, Math.sin(winkel) * weit);
    }
  }
  rohling.dispose();
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(orte, 3));
  g.computeVertexNormals();
  return g;
}

function schale(aussen, nabe, woelbung) {
  const kontur = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    kontur.push(new THREE.Vector2(Math.max(0.002, aussen * t), profil(Math.max(0, (t - nabe) / (1 - nabe)), woelbung) + (t < nabe ? 0.01 : 0)));
  }
  return new THREE.LatheGeometry(kontur, 30);
}

function ring(innen, aussen, halb, rund) {
  const k = [[innen, -halb], [aussen - rund, -halb], [aussen, -halb + rund], [aussen, halb - rund], [aussen - rund, halb], [innen, halb], [innen, -halb]];
  return new THREE.LatheGeometry(k.map(([x, y]) => new THREE.Vector2(x, y)), 30);
}

const rostig = farbe => "#" + new THREE.Color(farbe).lerp(new THREE.Color("#6d3b1c"), 0.55).getHexString();

export function radBild(p) {
  const k = { ...FELGE_STANDARD, ...p.k };
  const reifen = reifenVon(p), guete = gueteVon(p);
  const voll = radMass(p);
  const felge = voll * FELGEN_ANTEIL;
  const gruppe = new THREE.Group();
  const lege = (form, material, y = 0) => {
    const m = new THREE.Mesh(form, material);
    m.position.y = y;
    gruppe.add(m);
    return m;
  };

  const grund = k.ffarbe || p.c;
  const lack = guete === "alt" ? stoff(rostig(grund), 0.95, 0.15) : guete === "racing" ? stoff(grund, 0.28, 0.65) : stoff(grund, 0.6, 0.2);

  if (reifen !== "keine") {
    const gummi = reifen === "alt" ? stoff("#3b3833", 1, 0) : stoff("#1b1d21", reifen === "racing" ? 0.75 : 0.95, 0);
    lege(einmal(formen, `r${voll}`, () => ring(voll * FELGEN_ANTEIL, voll, 0.1, 0.035)), gummi);
    if (reifen === "racing") lege(einmal(formen, `s${voll}`, () => new THREE.RingGeometry(voll * 0.8, voll * 0.86, 36).rotateX(-Math.PI / 2)), stoff("#ffd21f", 0.5, 0), 0.1015);
    if (reifen === "alt") lege(einmal(formen, `f${voll}`, () => new THREE.RingGeometry(voll * 0.78, voll * 0.9, 7, 1, 0.4, 1.1).rotateX(-Math.PI / 2)), stoff("#6b6459", 1, 0), 0.1015);
  }

  lege(einmal(formen, `h${felge}`, () => new THREE.CylinderGeometry(felge * 0.96, felge * 0.96, 0.16, 26, 1, true)), stoff("#34373d", 0.7, 0.4), -0.01);
  lege(einmal(formen, `b${felge}`, () => new THREE.CircleGeometry(felge * 0.97, 26).rotateX(-Math.PI / 2)), stoff("#15161a", 0.9, 0.1), -0.045);
  lege(einmal(formen, `l${felge}`, () => ring(felge * 0.88, felge * 1.02, 0.012, 0.005)), lack, 0.095);

  const woelb = k.fwoelbung / 100, nabe = k.fnabe / 100, n = Math.round(k.fspeichen);
  if (n <= 1) {
    lege(einmal(formen, `d${felge}|${woelb}|${nabe}`, () => schale(felge * 0.9, nabe, woelb)), lack);
  } else {
    lege(einmal(formen, `p${felge}|${n}|${k.fbreite}|${k.fdrall}|${nabe}|${woelb}`, () => speichen(felge * 0.92, n, k.fbreite / 100, (k.fdrall * Math.PI) / 180, nabe, woelb)), lack);
  }
  const mitte = profil(0, woelb);
  lege(einmal(formen, `n${felge}|${nabe}`, () => new THREE.CylinderGeometry(felge * nabe * 0.7, felge * nabe * 0.85, 0.035, 20)), lack, mitte);
  lege(einmal(formen, `c${felge}`, () => new THREE.CylinderGeometry(felge * 0.07, felge * 0.09, 0.02, 6)), stoff("#c9ced6", 0.3, 0.7), mitte + 0.024);
  return gruppe;
}
