import * as THREE from "three";
import { WOHNUNGEN } from "./wohnungen.js";
import { STADT } from "./stadtplan.js";
import { Konto } from "./accounts.js";
import { fahrzeugGrafik } from "./teile3d.js";
import { bereinige } from "./bau.js";

const L = (de, en) => (window.WG ? WG.L(de, en) : de);
const LAGER = "junkwing-garage";
const WAND = 2.3;
const WEISS = "#ece9e2", DUNKEL = "#23272e", HOLZ = "#7b5636";

const lager = () => {
  try { return JSON.parse(localStorage.getItem(LAGER)) || {}; } catch { return {}; }
};
function raeumeEin(id, platz, fahrzeug) {
  const alles = lager();
  (alles[id] ||= [])[platz] = fahrzeug;
  try { localStorage.setItem(LAGER, JSON.stringify(alles)); return true; } catch { return false; }
}

const gehoert = w => Konto.angemeldet() && (Konto.istAdmin() || Konto.hatPaket(w.id));

function suche(haeuser) {
  const alle = haeuser.map((h, nr) => ({ h, nr }));
  const zuerst = (passt, rang) => alle.filter(passt).sort((a, b) => rang(a.h) - rang(b.h))[0];
  const spitze = zuerst(() => true, h => -h.etagen);
  const orte = {
    wohnung_penthouse: spitze,
    wohnung_loft: zuerst(e => e.nr !== spitze.nr && e.h.zone === "mitte" && e.h.etagen > 44 && e.h.etagen < 80, h => Math.hypot(h.x - spitze.h.x, h.z - spitze.h.z)),
    wohnung_vorstadt: zuerst(e => e.h.zone === "vorstadt" && e.h.art === "wohnung" && e.h.etagen > 2, h => Math.hypot(h.x - STADT.x0, h.z - STADT.zufahrtZ))
  };
  return WOHNUNGEN.filter(w => orte[w.id]).map(w => ({ w, ...orte[w.id] }));
}

function bauer() {
  const teile = [];
  const kiste = (x, y, z, b, h, t, farbe, fest = true) => teile.push({ x, y, z, b, h, t, farbe, fest });
  return { teile, kiste };
}

function wohnPlan(w, haus) {
  const [breit, tief] = w.raum;
  const { teile, kiste } = bauer();
  const glas = { vorn: [], hinten: [], west: [], ost: [] };
  const cx = haus.x, cz = haus.z;
  kiste(cx, -0.2, cz, breit + 0.4, 0.4, tief + 0.4, w.boden);

  for (const [id, quer, rand, lang] of [["vorn", true, tief / 2, breit], ["hinten", true, -tief / 2, breit], ["west", false, -breit / 2, tief], ["ost", false, breit / 2, tief]]) {
    const felder = Math.max(1, Math.round(lang / 4.8)), feld = lang / felder;
    for (let n = 0; n < felder; n++) {
      const u = -lang / 2 + feld * (n + 0.5);
      const stueck = (versatz, wie, unten, oben, farbe = w.wand, dick = 0.22, fest = true) => kiste(
        quer ? cx + u + versatz : cx + rand, (unten + oben) / 2, quer ? cz + rand : cz + u + versatz,
        quer ? wie : dick, oben - unten, quer ? dick : wie, farbe, fest);
      if (id === "vorn" && n === Math.floor(felder / 2)) {
        stueck(0, feld, 0, WAND);
        continue;
      }
      const licht = feld - 0.5;
      for (const k of [-1, 1]) stueck(k * (feld + licht) / 4, (feld - licht) / 2, 0, WAND);
      stueck(0, licht, 0, 0.12);
      stueck(0, licht, 2.14, WAND);
      stueck(0, 0.05, 0.12, 2.14, DUNKEL, 0.26, false);
      glas[id].push({ x: quer ? cx + u : cx + rand, y: 1.13, z: quer ? cz + rand : cz + u, b: licht, h: 2.02 });
    }
  }

  const stell = (dx, y, dz, b, h, t, farbe, fest = true) => kiste(cx + dx, y, cz + dz, b, h, t, farbe, fest);
  const bx = -breit / 2 + 2.3, bz = -tief / 2 + 2;
  stell(bx, 0.22, bz, 2.1, 0.3, 2.4, HOLZ);
  stell(bx, 0.44, bz + 0.1, 1.95, 0.16, 2.2, WEISS, false);
  stell(bx, 0.56, bz - 0.75, 1.4, 0.14, 0.45, "#b9c6d6", false);
  const sx = breit / 2 - 3.2;
  stell(sx, 0.01, 0.4, 4.2, 0.02, 3.4, w.id === "wohnung_penthouse" ? "#2b3a55" : "#8c3d36", false);
  stell(sx, 0.26, 1.7, 2.8, 0.4, 0.9, "#3f4d63");
  stell(sx, 0.68, 2.08, 2.8, 0.5, 0.22, "#3f4d63", false);
  stell(sx, 0.28, 0.3, 1.2, 0.08, 0.7, HOLZ, false);
  stell(sx, 0.3, -1.4, 2.2, 0.55, 0.35, DUNKEL);
  stell(sx, 1.05, -1.45, 1.9, 0.95, 0.07, "#0c1016", false);
  stell(sx, 1.05, -1.41, 1.75, 0.82, 0.01, "#2f6fa8", false);
  stell(-breit / 2 + 0.75, 0.45, 1.5, 0.75, 0.9, 3.6, WEISS);
  stell(-breit / 2 + 0.75, 0.93, 1.5, 0.82, 0.07, 3.7, DUNKEL, false);
  for (let i = 0; i < 3; i++) stell(-breit / 2 + 1.55, 0.33, 0.45 + i, 0.4, 0.66, 0.4, "#c98f3e", false);
  for (const [dx, dz] of [[-1, 1], [1, 1], [1, -1]]) {
    const px = dx * (breit / 2 - 0.65), pz = dz * (tief / 2 - 0.65);
    stell(px, 0.25, pz, 0.5, 0.5, 0.5, "#a4533d");
    stell(px, 0.85, pz, 0.75, 0.7, 0.75, "#3f8f47", false);
  }
  if (w.id === "wohnung_loft") {
    stell(1, 0.42, -tief / 2 + 3, 2.6, 0.12, 1.5, "#1f7a4d");
    stell(1, 0.18, -tief / 2 + 3, 2.3, 0.36, 1.2, HOLZ);
    for (const [i, f] of ["#e5484d", "#ffd43b", "#f2f2f2", "#2f9ee0"].entries()) stell(0.3 + i * 0.4, 0.54, -tief / 2 + 2.8 + (i % 2) * 0.4, 0.11, 0.11, 0.11, f, false);
  }
  if (w.id === "wohnung_penthouse") {
    stell(1.5, 0.14, -tief / 2 + 4.2, 7.4, 0.26, 4.4, WEISS);
    stell(1.5, 0.28, -tief / 2 + 4.2, 6.8, 0.02, 3.8, "#37b6e0", false);
    stell(-5, 0.55, 5.4, 1.9, 0.3, 1.4, "#101216");
    stell(-5, 0.75, 4.75, 1.7, 0.06, 0.28, WEISS, false);
    stell(6.5, 0.52, 6.4, 3.4, 1.04, 0.6, "#101216");
    stell(6.5, 1.08, 6.4, 3.6, 0.06, 0.75, "#d9b64a", false);
    for (let i = 0; i < 5; i++) stell(5.3 + i * 0.6, 1.28, 6.4, 0.12, 0.34, 0.12, ["#3f9b5b", "#e0952e", "#8d5bb5"][i % 3], false);
  }

  return { teile, glas, muenzen: [], breit, tief, zimmer: 1, extra: [], stellen: [
    { art: "tuer", x: cx - 0.8, z: cz + tief / 2 - 0.9 },
    { art: "garage", x: cx + 1.8, z: cz + tief / 2 - 0.9, r: 1 }
  ], bild: [
    { x: cx - 0.8, z: cz + tief / 2 - 0.14, farbe: HOLZ },
    { x: cx + 1.8, z: cz + tief / 2 - 0.14, farbe: "#ffb02e" }
  ] };
}

function schaustueck(roh, x, z) {
  const plan = bereinige(typeof roh === "string" ? JSON.parse(roh) : roh);
  if (!plan.parts.length) return null;
  const g = fahrzeugGrafik(plan);
  const wagen = new THREE.Group();
  g.groups.forEach((teil, bi) => {
    teil.position.set(...g.ana.bodies[bi].ursprung);
    wagen.add(teil);
  });
  const kasten = new THREE.Box3().setFromObject(wagen);
  const mass = kasten.getSize(new THREE.Vector3()), mitte = kasten.getCenter(new THREE.Vector3());
  const klein = Math.min(1, 3.8 / mass.x, 5.6 / mass.z, 1.9 / mass.y);
  const halter = new THREE.Group();
  wagen.position.set(-mitte.x, -kasten.min.y, -mitte.z);
  halter.add(wagen);
  halter.scale.setScalar(klein);
  halter.position.set(x, 0.03, z);
  return halter;
}

function garagenPlan(w, haus) {
  const breit = Math.max(10, w.stellplaetze * 4.6 + 1.4), tief = 12;
  const { teile, kiste } = bauer();
  const cx = haus.x, cz = haus.z;
  const stellen = [{ art: "tuer", x: cx, z: cz + tief / 2 - 0.9 }];
  const extra = [];
  kiste(cx, -0.2, cz, breit + 0.4, 0.4, tief + 0.4, "#6b6e72");
  for (const k of [-1, 1]) {
    kiste(cx, WAND / 2, cz + k * tief / 2, breit, WAND, 0.24, "#8f9296");
    kiste(cx + k * breit / 2, WAND / 2, cz, 0.24, WAND, tief, "#8f9296");
  }
  const belegt = lager()[w.id] || [];
  for (let i = 0; i < w.stellplaetze; i++) {
    const x = cx + (i - (w.stellplaetze - 1) / 2) * 4.6;
    for (const k of [-1, 1]) kiste(x + k * 2.15, 0.012, cz - 1.8, 0.12, 0.02, 6.6, "#f2c62c", false);
    kiste(x, 0.012, cz - 5.1, 4.4, 0.02, 0.12, "#f2c62c", false);
    kiste(x, 0.015, cz + 2.4, 1.1, 0.02, 0.7, belegt[i] ? "#46b96b" : "#3d434c", false);
    stellen.push({ art: `platz${i}`, x, z: cz + 2.4, r: 1.4 });
    if (!belegt[i]) continue;
    try {
      const s = schaustueck(belegt[i], x, cz - 1.8);
      if (s) extra.push(s);
    } catch {}
  }
  return { teile, glas: { vorn: [], hinten: [], west: [], ost: [] }, muenzen: [], breit, tief, zimmer: 1, extra, stellen, bild: [{ x: cx, z: cz + tief / 2 - 0.15, farbe: HOLZ }] };
}

export function erzeugeImmobilien({ haeuser, gruppe, schild, boden, taschen }) {
  const orte = suche(haeuser);
  const tafeln = new Map();

  function beschrifte() {
    for (const { w, h } of orte) {
      const meins = gehoert(w);
      const text = `${L(...w.name)} · ${meins ? L("gehört dir", "yours") : `${w.preis} Coins`}`;
      const alt = tafeln.get(w.id);
      if (alt?.text === text) continue;
      if (alt) gruppe.remove(alt.netz);
      const netz = schild(text, { skala: 1.5, bg: meins ? "rgba(24,110,60,0.94)" : "rgba(150,105,10,0.94)" });
      netz.material.depthTest = true;
      netz.position.set(h.x, 2.85, h.z + h.vorne * (h.t / 2 + 1));
      gruppe.add(netz);
      tafeln.set(w.id, { netz, text });
    }
  }
  beschrifte();
  addEventListener("krox-stand", beschrifte);

  const vorTuer = (h, weit = 0.7) => ({ x: h.x, y: boden + 0.6, z: h.z + h.vorne * (h.t / 2 + weit) });

  function betrete(ort, plan, etage, bei, hilfe) {
    for (const t of plan.bild) plan.teile.push({ x: t.x, y: 0.8, z: t.z, b: 1.15, h: 1.6, t: 0.07, farbe: t.farbe, fest: false });
    const ziel = taschen.oeffne(ort.h, ort.nr, etage, bei, hilfe.schon, plan);
    hilfe.versetze({ x: ziel.x, y: boden + ziel.y + 0.5, z: ziel.z }, ziel.blickt);
  }

  function nachHause(ort, hilfe) {
    const plan = wohnPlan(ort.w, ort.h);
    plan.aktion = art => {
      if (art === "tuer") return { text: L("Raus auf die Strasse (E)", "Out to the street (E)"), tu: h => hinaus(ort, h) };
      if (art === "garage") return { text: L("In die Garage (E)", "To the garage (E)"), tu: h => inGarage(ort, h) };
      return null;
    };
    betrete(ort, plan, ort.h.etagen - 1, "tuer", hilfe);
  }

  function hinaus(ort, hilfe) {
    hilfe.versetze(vorTuer(ort.h), ort.h.vorne > 0 ? Math.PI : 0);
    taschen.schliesse();
  }

  function inGarage(ort, hilfe, bei = "tuer") {
    const { w, h } = ort;
    const plan = garagenPlan(w, h);
    plan.aktion = art => {
      if (art === "tuer") return { text: L("Raus auf die Strasse (E)", "Out to the street (E)"), tu: x => hinaus(ort, x) };
      const i = Number(art.slice(5));
      const da = lager()[w.id]?.[i];
      if (!da) return {
        text: L("Mein Fahrzeug hier parken (E)", "Park my vehicle here (E)"),
        tu: x => {
          if (!raeumeEin(w.id, i, x.meinPlan())) return x.melde(L("Speicher voll, nicht geparkt", "Storage full, not parked"));
          x.melde(L("Geparkt", "Parked"));
          inGarage(ort, x, art);
        }
      };
      return {
        text: L("Rausfahren (deins kommt auf den Platz) (E)", "Drive it out (yours takes the spot) (E)"),
        tu: x => {
          if (!raeumeEin(w.id, i, x.meinPlan())) return x.melde(L("Speicher voll", "Storage full"));
          taschen.schliesse();
          x.hole(da, vorTuer(h, 3.6));
        }
      };
    };
    betrete(ort, plan, 0, bei, hilfe);
  }

  function kaufe(w, melde) {
    if (!Konto.angemeldet()) {
      melde(L("Zum Kaufen brauchst du ein Konto", "You need an account to buy"));
      return Konto.oeffneKonto();
    }
    if (!confirm(L(`${w.name[0]} für ${w.preis} Coins kaufen?\n\n${w.text[0]}`, `Buy the ${w.name[1]} for ${w.preis} coins?\n\n${w.text[1]}`))) return;
    Konto.anfrage("POST", "/shop/buy", { pack: w.id })
      .then(r => {
        Konto.standSetzen({ coins: r.coins, owned: [...Konto.stand.owned, w.id] });
        melde(L("Gehört dir. Tür: nach Hause, rechts daneben: Garage.", "It is yours. Door: home, to the right: garage."), 6000);
      })
      .catch(e => melde(e.message === "nicht_gefunden" ? L("Wohnungen sind auf dem Server noch nicht freigeschaltet", "Homes are not enabled on the server yet") : Konto.fehlerText(e.message), 5000));
  }

  return {
    orte,
    meins: gehoert,
    vorDerTuer(id) {
      const ort = orte.find(o => o.w.id === id);
      return ort && { ...vorTuer(ort.h, 4.5), gier: ort.h.vorne > 0 ? 0 : Math.PI };
    },
    aktionBei(p) {
      if (p.y > 1.6) return null;
      for (const ort of orte) {
        const { w, h } = ort;
        if (Math.abs(p.z - (h.z + h.vorne * (h.t / 2 + 0.4))) > 0.75) continue;
        const seit = p.x - h.x;
        if (Math.abs(seit) < h.tuer.b / 2 + 0.35) {
          return gehoert(w)
            ? { text: L("Nach Hause (E)", "Go home (E)"), tu: x => nachHause(ort, x) }
            : { text: L(`Kaufen: ${w.preis} Coins (E)`, `Buy: ${w.preis} coins (E)`), tu: x => kaufe(w, x.melde) };
        }
        if (gehoert(w) && seit > 0 && seit < h.tuer.b / 2 + 2.2) return { text: L("Garage (E)", "Garage (E)"), tu: x => inGarage(ort, x) };
      }
      return null;
    }
  };
}
