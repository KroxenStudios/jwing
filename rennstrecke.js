import * as THREE from "three";
import { STADT } from "./stadtplan.js";
import { VORPLATZ } from "./stadtboden.js";

const MEILE = 1609.34;
const BAHN = { x0: 830, z: -800, breit: 20, vor: 45, nach: 420 };
const ZUWEG = { x: 1010, breit: 10 };
const LINIE = BAHN.x0 + BAHN.vor;
const SAUM = 55;
const AUSWAHL = [
  { id: "achtel", m: MEILE / 8, name: ["1/8 Meile", "1/8 mile"] },
  { id: "viertel", m: MEILE / 4, name: ["1/4 Meile", "1/4 mile"] },
  { id: "halb", m: MEILE / 2, name: ["1/2 Meile", "1/2 mile"] },
  { id: "meile", m: MEILE, name: ["1 Meile", "1 mile"] }
];
const L = (de, en) => (window.WG ? WG.L(de, en) : de);
const sanft = t => t * t * (3 - 2 * t);
const ende = () => LINIE + MEILE + BAHN.nach;

export function ebneRennstrecke(d) {
  if (!d?.h || !d.n) return;
  const felder = [
    { ax: BAHN.x0 - 6, bx: ende() + 6, az: BAHN.z - BAHN.breit / 2 - 6, bz: BAHN.z + BAHN.breit / 2 + 6 },
    { ax: ZUWEG.x - 9, bx: ZUWEG.x + 9, az: BAHN.z, bz: STADT.z0 - VORPLATZ + 4 }
  ];
  const weit = (x, z) => Math.min(...felder.map(f => Math.hypot(Math.max(f.ax - x, 0, x - f.bx), Math.max(f.az - z, 0, z - f.bz))));
  for (let ix = 0; ix < d.n; ix++) {
    const x = d.x0 + ix * d.schritt;
    if (x < BAHN.x0 - SAUM - 20 || x > ende() + SAUM + 20) continue;
    for (let iz = 0; iz < d.n; iz++) {
      const z = d.z0 + iz * d.schritt, ab = weit(x, z);
      if (ab >= SAUM || z > STADT.z0 - VORPLATZ - 2 && x > STADT.x0 - VORPLATZ) continue;
      const k = ix * d.n + iz;
      d.h[k] += (STADT.y - 0.35 - d.h[k]) * (1 - sanft(ab / SAUM));
    }
  }
  for (const feld of ["baeume", "felsen"]) {
    const alt = d[feld] || [], neu = [], arten = [];
    for (let i = 0; i + 2 < alt.length; i += 3) {
      if (weit(alt[i], alt[i + 1]) < 12) continue;
      neu.push(alt[i], alt[i + 1], alt[i + 2]);
      if (feld === "baeume" && d.baumArten) arten.push(d.baumArten[i / 3]);
    }
    d[feld] = neu;
    if (feld === "baeume" && d.baumArten) d.baumArten = arten;
  }
}

const lies = () => {
  try { return JSON.parse(localStorage.getItem("junkwing-bestzeiten")) || {}; } catch { return {}; }
};

export function baueRennstrecke({ gruppe, world, RAPIER, schild, gelaende }) {
  const y = gelaende ? STADT.y : 0;
  const wurzel = new THREE.Group();
  gruppe.add(wurzel);
  const wuerfel = new THREE.BoxGeometry(1, 1, 1);
  const stoffe = new Map();
  const stoff = farbe => stoffe.get(farbe) || stoffe.set(farbe, new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.9 })).get(farbe);

  function klotz(x, oben, z, b, h, t, farbe, { fest = false, wohin = wurzel } = {}) {
    const m = new THREE.Mesh(wuerfel, stoff(farbe));
    m.scale.set(b, h, t);
    m.position.set(x, y + oben - h / 2, z);
    m.receiveShadow = true;
    wohin.add(m);
    if (fest) world.createCollider(RAPIER.ColliderDesc.cuboid(b / 2, h / 2, t / 2).setTranslation(x, m.position.y, z).setFriction(1));
    return m;
  }

  const lang = ende() - BAHN.x0, mitte = BAHN.x0 + lang / 2;
  klotz(mitte, 0.04, BAHN.z, lang, 0.8, BAHN.breit, "#34373c", { fest: true });
  const stadtRand = STADT.z0 - VORPLATZ;
  const zuLang = stadtRand - (BAHN.z + BAHN.breit / 2);
  klotz(ZUWEG.x, 0.035, stadtRand - zuLang / 2, ZUWEG.breit, 0.8, zuLang + 0.4, "#55595f", { fest: true });
  for (const k of [-1, 1]) {
    klotz(mitte, 0.052, BAHN.z + k * (BAHN.breit / 2 - 0.6), lang, 0.01, 0.22, "#e8e4d4");
    const rand = BAHN.z + k * (BAHN.breit / 2 + 0.35);
    if (k < 0) klotz(mitte, 0.75, rand, lang, 0.75, 0.5, "#b9b4a8", { fest: true });
    else {
      const bruch = ZUWEG.x - ZUWEG.breit / 2 - 2, weiter = ZUWEG.x + ZUWEG.breit / 2 + 2;
      klotz((BAHN.x0 + bruch) / 2, 0.75, rand, bruch - BAHN.x0, 0.75, 0.5, "#b9b4a8", { fest: true });
      klotz((weiter + ende()) / 2, 0.75, rand, ende() - weiter, 0.75, 0.5, "#b9b4a8", { fest: true });
    }
  }
  klotz(ende() + 0.4, 1.2, BAHN.z, 0.8, 1.2, BAHN.breit + 1.2, "#e5484d", { fest: true });
  for (let x = BAHN.x0 + 8; x < ende() - 4; x += 12) klotz(x, 0.052, BAHN.z, 5, 0.01, 0.16, "#8f949b");
  klotz(LINIE, 0.056, BAHN.z, 0.6, 0.01, BAHN.breit - 1.4, "#ffffff");

  function tor(x, farbe, text, wohin) {
    for (const k of [-1, 1]) klotz(x, 5.4, BAHN.z + k * (BAHN.breit / 2 + 1.1), 0.5, 5.4, 0.5, "#2a2e35", { wohin });
    klotz(x, 5.9, BAHN.z, 0.6, 0.9, BAHN.breit + 2.7, farbe, { wohin });
    const s = schild(text, { skala: 4, bg: "rgba(16,20,28,0.92)" });
    s.material.depthTest = true;
    s.position.set(x, y + 7.2, BAHN.z);
    wohin.add(s);
  }
  tor(LINIE, "#2f9ee0", L("Start", "Start"), wurzel);
  tor(ZUWEG.x + 40, "#f5a524", L("Teststrecke", "Test track"), wurzel);

  const lampen = [0, 1, 2, 3].map(i => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), new THREE.MeshBasicMaterial({ color: "#20242a" }));
    m.position.set(LINIE + 3, y + 4.2 - i * 0.7, BAHN.z - BAHN.breit / 2 - 0.2);
    wurzel.add(m);
    return m;
  });
  klotz(LINIE + 3, 4.6, BAHN.z - BAHN.breit / 2 - 0.6, 0.8, 3, 0.4, "#15181d");

  let ziel = null, wahl = AUSWAHL[1];
  function erzeugeZiel() {
    if (ziel) wurzel.remove(ziel);
    ziel = new THREE.Group();
    wurzel.add(ziel);
    const x = LINIE + wahl.m;
    for (let i = 0; i < 18; i++) {
      for (const k of [0, 1]) klotz(x + k * 0.8, 0.058, BAHN.z - BAHN.breit / 2 + 1 + i, 0.8, 0.01, 1, (i + k) % 2 ? "#15181d" : "#ffffff", { wohin: ziel });
    }
    tor(x, "#e5484d", `${L("Ziel", "Finish")} · ${L(...wahl.name)}`, ziel);
    for (let m = MEILE / 8; m < wahl.m - 1; m += MEILE / 8) klotz(LINIE + m, 1.1, BAHN.z - BAHN.breit / 2 + 0.1, 0.3, 1.1, 0.3, "#ffd43b", { wohin: ziel });
  }
  erzeugeZiel();

  const tafel = document.createElement("div");
  tafel.id = "rennTafel";
  tafel.hidden = true;
  const kopf = document.createElement("div");
  const anzeige = document.createElement("strong");
  const neben = document.createElement("small");
  for (const a of AUSWAHL) {
    const b = Object.assign(document.createElement("button"), { type: "button", textContent: L(...a.name) });
    b.onclick = () => {
      wahl = a;
      erzeugeZiel();
      lauf = null;
      b.blur();
      male();
    };
    kopf.append(b);
  }
  tafel.append(kopf, anzeige, neben);
  document.body.append(tafel);

  let lauf = null, letzter = "";
  const bestText = () => {
    const b = lies()[wahl.id];
    return b ? L(`Bestzeit ${b.s.toFixed(2)} s bei ${b.kmh} km/h`, `Best ${b.s.toFixed(2)} s at ${b.kmh} km/h`) : L("Noch keine Bestzeit", "No best time yet");
  };
  function male() {
    [...kopf.children].forEach((b, i) => b.classList.toggle("an", AUSWAHL[i] === wahl));
    let gross = L("An die Startlinie rollen und anhalten", "Roll up to the start line and stop"), klein = bestText();
    if (lauf?.phase === "ampel") gross = String(Math.max(1, Math.ceil(3 - lauf.t)));
    if (lauf?.phase === "fahrt") {
      gross = `${lauf.t.toFixed(2)} s`;
      klein = [lauf.hundert ? `0–100: ${lauf.hundert.toFixed(2)} s` : "", `${Math.round(lauf.kmh)} km/h`].filter(Boolean).join(" · ");
    }
    if (lauf?.phase === "fertig") {
      gross = `${lauf.t.toFixed(2)} s · ${Math.round(lauf.endTempo)} km/h`;
      klein = [lauf.rekord ? L("Neue Bestzeit", "New best") : bestText(), lauf.hundert ? `0–100: ${lauf.hundert.toFixed(2)} s` : "", `max ${Math.round(lauf.spitze)} km/h`].filter(Boolean).join(" · ");
    }
    if (lauf?.phase === "fehl") gross = L("Fehlstart. Zurück hinter die Linie", "False start. Back behind the line");
    const neu = gross + klein + wahl.id;
    if (neu === letzter) return;
    letzter = neu;
    anzeige.textContent = gross;
    neben.textContent = klein;
  }
  const leuchte = (an, farbe) => lampen.forEach((l, i) => l.material.color.set(an(i) ? farbe : "#20242a"));

  return {
    start: new THREE.Vector3(LINIE - 6, y, BAHN.z + 3.5),
    karte: [[mitte, BAHN.z, lang, BAHN.breit, "#34373c"], [ZUWEG.x, stadtRand - zuLang / 2, ZUWEG.breit, zuLang, "#55595f"]],
    takt(sim, wagen) {
      const p = wagen?.ort;
      const drauf = !!p && p.x > BAHN.x0 - 5 && p.x < ende() && Math.abs(p.z - BAHN.z) < BAHN.breit / 2 && Math.abs(p.y - y) < 12;
      tafel.hidden = !drauf;
      if (!drauf) { lauf = null; return; }
      const vorn = p.x + wagen.nase;
      const kmh = wagen.tempo * 3.6;
      const bereit = vorn < LINIE + 0.4 && vorn > LINIE - 12 && kmh < 2;
      if (bereit && (!lauf || lauf.phase === "fehl" || lauf.phase === "fertig")) lauf = { phase: "ampel", t: 0 };
      if (lauf?.phase === "ampel") {
        lauf.t += sim;
        if (vorn > LINIE + 0.7) lauf = { phase: "fehl", t: 0 };
        else if (lauf.t >= 3) lauf = { phase: "fahrt", t: 0, hundert: 0, spitze: 0, kmh: 0 };
      } else if (lauf?.phase === "fahrt") {
        lauf.t += sim;
        lauf.kmh = kmh;
        lauf.spitze = Math.max(lauf.spitze, kmh);
        if (!lauf.hundert && kmh >= 100) lauf.hundert = lauf.t;
        if (vorn >= LINIE + wahl.m) {
          const alle = lies();
          lauf.rekord = !alle[wahl.id] || lauf.t < alle[wahl.id].s;
          if (lauf.rekord) {
            alle[wahl.id] = { s: lauf.t, kmh: Math.round(kmh) };
            try { localStorage.setItem("junkwing-bestzeiten", JSON.stringify(alle)); } catch {}
          }
          lauf.phase = "fertig";
          lauf.endTempo = kmh;
        } else if (p.x < LINIE - 20) lauf = null;
      }
      if (lauf?.phase === "ampel") leuchte(i => i < Math.ceil(lauf.t), "#ffb02e");
      else if (lauf?.phase === "fahrt" && lauf.t < 2) leuchte(i => i === 3, "#35e060");
      else if (lauf?.phase === "fehl") leuchte(() => true, "#ff3b30");
      else leuchte(() => false);
      male();
    }
  };
}
