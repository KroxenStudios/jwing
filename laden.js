import { Behaelter, GEGENSTAENDE } from "./inventar.js";

const SORTIMENT = {
  laden: { titel: ["Laden", "Shop"], ware: [["apfel", 2], ["limo", 6], ["notiz", 1], ["werkzeug", 24], ["kanister", 14]] },
  kiosk: { titel: ["Kiosk", "Kiosk"], ware: [["limo", 5], ["apfel", 2], ["kaffee", 5], ["notiz", 1]] },
  cafe: { titel: ["Café", "Café"], ware: [["kaffee", 4], ["kuchen", 6], ["limo", 6]] },
  baecker: { titel: ["Bäckerei", "Bakery"], ware: [["brot", 3], ["kuchen", 5], ["kaffee", 5]] },
  werkstatt: { titel: ["Werkstatt", "Garage"], ware: [["kanister", 10], ["reparaturset", 16], ["werkzeug", 20]] }
};
const WIRKUNG = {
  apfel: { sprung: 1.25, s: 40, text: ["Du springst höher", "You jump higher"] },
  brot: { sprung: 1.35, s: 75, text: ["Gestärkt: du springst höher", "Fed: you jump higher"] },
  kuchen: { sprung: 1.5, s: 60, text: ["Zuckerschub: hohe Sprünge", "Sugar rush: big jumps"] },
  kaffee: { tempo: 1.55, s: 45, text: ["Wach! Du läufst schneller", "Awake! You run faster"] },
  limo: { tempo: 1.3, sprung: 1.15, s: 60, text: ["Erfrischt: schneller und höher", "Refreshed: faster and higher"] }
};
const TASCHENGELD = 30;

const merk = {
  lies(k, sonst) { try { return JSON.parse(localStorage.getItem(k)) ?? sonst; } catch { return sonst; } },
  setz(k, w) { try { localStorage.setItem(k, JSON.stringify(w)); } catch {} }
};

export function erzeugeLaeden({ inv, L, meldung, ton, tanken, reparieren }) {
  const kaufbar = new Map();
  for (const { ware } of Object.values(SORTIMENT)) for (const [id, preis] of ware) kaufbar.set(id, Math.min(preis, kaufbar.get(id) ?? preis));
  const laufend = [];
  let offen = null;

  const fenster = document.createElement("div");
  fenster.id = "ladenFenster";
  fenster.hidden = true;
  document.body.append(fenster);

  const name = id => (window.WG?.lang === "en" ? GEGENSTAENDE[id].en() : GEGENSTAENDE[id].de());
  const knopf = (text, beiKlick, aus) => Object.assign(document.createElement("button"), { type: "button", textContent: text, onclick: beiKlick, disabled: !!aus });
  const block = (klasse, ...kinder) => {
    const e = document.createElement("div");
    e.className = klasse;
    e.append(...kinder);
    return e;
  };

  function umsatz(aendern) {
    const probe = Behaelter.aus(inv.liste());
    if (!aendern(probe)) return false;
    inv.slots = probe.slots;
    inv.beiAenderung?.();
    return true;
  }
  function bezahle(b, wieviel) {
    for (let i = 0; i < b.slots.length && wieviel > 0; i++) {
      if (b.slots[i]?.id === "muenze") wieviel -= b.nimm(i, wieviel).n;
    }
    return wieviel <= 0;
  }

  function kaufe(id, preis) {
    if (inv.anzahl("muenze") < preis) return meldung(L("Nicht genug Münzen", "Not enough coins"));
    const geklappt = umsatz(b => bezahle(b, preis) && !b.gib({ id, n: 1 }));
    if (!geklappt) return meldung(L("Inventar voll", "Inventory full"));
    ton("truhe");
    zeichne();
  }
  function verkaufe(i, erloes) {
    const geklappt = umsatz(b => b.nimm(i, 1) && !b.gib({ id: "muenze", n: erloes }));
    if (!geklappt) return meldung(L("Inventar voll", "Inventory full"));
    ton("setzen");
    zeichne();
  }

  function zeile(id, ...rechts) {
    const punkt = document.createElement("i");
    punkt.style.background = GEGENSTAENDE[id].farbe;
    const wort = document.createElement("span");
    wort.textContent = name(id);
    return block("ladenZeile", punkt, wort, ...rechts);
  }

  function zeichne() {
    if (!offen) return;
    const { titel, ware } = SORTIMENT[offen];
    const geld = inv.anzahl("muenze");
    const kopf = document.createElement("h3");
    kopf.textContent = L(...titel);
    const stand = block("ladenGeld");
    stand.textContent = `${geld} ${L("Münzen", "coins")}`;
    const regal = ware.map(([id, preis]) => zeile(id, knopf(`${preis} ●`, () => kaufe(id, preis), geld < preis)));
    const meins = inv.slots.flatMap((g, i) => {
      if (!g || !kaufbar.has(g.id)) return [];
      const erloes = Math.max(1, Math.floor(kaufbar.get(g.id) / 2));
      return [zeile(g.id, Object.assign(document.createElement("small"), { textContent: `×${g.n}` }), knopf(`+${erloes} ●`, () => verkaufe(i, erloes)))];
    });
    const unter = document.createElement("h4");
    unter.textContent = L("Verkaufen", "Sell");
    fenster.replaceChildren(block("ladenKarte", block("ladenKopf", kopf, stand, knopf("×", zu)), ...regal, ...(meins.length ? [unter, ...meins] : [])));
  }

  function zu() {
    offen = null;
    fenster.hidden = true;
  }
  addEventListener("keydown", e => {
    if (offen && e.key === "Escape") {
      e.stopImmediatePropagation();
      zu();
    }
  }, true);

  const heute = () => new Date().toISOString().slice(0, 10);
  const funde = () => {
    const f = merk.lies("junkwing-fund", null);
    return f?.tag === heute() ? f : { tag: heute(), haeuser: [] };
  };
  let geholt = new Set(funde().haeuser);

  return {
    zu,
    offen: () => !!offen,
    oeffne(art) {
      if (!SORTIMENT[art]) return;
      offen = art;
      fenster.hidden = false;
      zeichne();
    },
    begruessung() {
      if (merk.lies("junkwing-taschengeld", false)) return;
      if (inv.gib({ id: "muenze", n: TASCHENGELD })) return;
      merk.setz("junkwing-taschengeld", true);
      meldung(L(`Willkommen in der Stadt! ${TASCHENGELD} Münzen liegen im Inventar. In manchen Häusern findest du mehr.`, `Welcome downtown! ${TASCHENGELD} coins are in your inventory. Some houses hide more.`), 7000);
    },
    schonGeholt: nr => geholt.has(nr),
    fund(nr) {
      const wieviel = 1 + (nr * 7) % 4;
      if (inv.gib({ id: "muenze", n: wieviel })) return meldung(L("Inventar voll", "Inventory full"));
      const f = funde();
      f.haeuser.push(nr);
      geholt = new Set(f.haeuser);
      merk.setz("junkwing-fund", f);
      ton("konfetti");
      meldung(L(`+${wieviel} Münzen gefunden`, `Found ${wieviel} coins`));
    },
    benutze(i) {
      const g = inv.slots[i];
      if (!g) return false;
      const w = WIRKUNG[g.id];
      if (g.id === "kanister" && !tanken()) return false;
      if (g.id === "reparaturset" && !reparieren()) return false;
      if (!w && g.id !== "kanister" && g.id !== "reparaturset") return false;
      inv.nimm(i, 1);
      if (w) {
        laufend.push({ ...w, bis: performance.now() + w.s * 1000 });
        meldung(L(...w.text));
        ton("sprung");
      }
      return true;
    },
    kraft() {
      const jetzt = performance.now();
      while (laufend.length && laufend[0].bis < jetzt) laufend.shift();
      return laufend.reduce((k, w) => (w.bis < jetzt ? k : { tempo: Math.max(k.tempo, w.tempo || 1), sprung: Math.max(k.sprung, w.sprung || 1) }), { tempo: 1, sprung: 1 });
    }
  };
}
