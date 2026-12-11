import { TEILE } from "./bau.js";
import { REIFEN, FELGEN_GUETE, FELGE_REGLER, FELGE_STANDARD, FELGEN_VORLAGEN, RAD_SCHLUESSEL } from "./reifen.js";

const L = (de, en) => (window.WG ? WG.L(de, en) : de);
const LAGER = "junkwing-felgen";
const FELGE_FELDER = RAD_SCHLUESSEL.filter(k => k !== "reifen");

const eigene = () => {
  try { return JSON.parse(localStorage.getItem(LAGER)) || []; } catch { return []; }
};
const sichere = liste => { try { localStorage.setItem(LAGER, JSON.stringify(liste.slice(0, 12))); } catch {} };

const neu = (tag, props = {}) => Object.assign(document.createElement(tag), props);
const reihe = (...kinder) => {
  const d = neu("div", { className: "zeile radReihe" });
  d.append(...kinder);
  return d;
};

export function zeigeRadwahl({ box, feld, p, ziele, plan, aendern, frei, zumShop }) {
  const setze = werte => aendern(() => {
    for (const q of ziele) {
      for (const [k, v] of Object.entries(werte)) {
        if (v === undefined) delete q.k[k];
        else q.k[k] = v;
      }
    }
  });

  const schieber = (titel, wert, min, max, step, einheit, fertig) => {
    const r = neu("input", { type: "range", min, max, step });
    r.value = wert;
    const d = feld(titel, r, `${wert}${einheit}`);
    r.oninput = () => { d.querySelector(".wert").textContent = `${r.value}${einheit}`; };
    r.onchange = () => fertig(Number(r.value));
  };

  const liste = (titel, werte, jetzt, fertig) => {
    const s = neu("select");
    for (const [id, w] of Object.entries(werte)) s.append(neu("option", { value: id, textContent: L(...w.name), selected: id === jetzt }));
    s.onchange = () => fertig(s.value);
    feld(titel, s);
  };

  schieber(L("Fahrwerkshöhe (alle Räder)", "Ride height (all wheels)"), p.k.hoehe ?? 0, -8, 25, 1, " cm", v => aendern(() => {
    for (const q of plan.parts) if (TEILE[q.t].rad) q.k.hoehe = v;
  }));

  if (p.t === "rad_bock") return;

  box.append(neu("h4", { className: "radKopf", textContent: L("Reifen und Felgen", "Tyres and rims") }));
  if (!frei) {
    box.append(
      neu("p", { className: "muted", textContent: L("Racing-Reifen, alte Reifen, nackte Felgen und der Felgen-Designer kommen mit dem Radsatz-Paket (100 Coins, in manchen Werkstätten der Stadt billiger).", "Racing tyres, old tyres, bare rims and the rim designer come with the wheel set pack (100 coins, cheaper in some garages downtown).") }),
      neu("button", { type: "button", textContent: L("Zum Shop", "Open shop"), onclick: zumShop }));
    return;
  }

  liste(L("Reifen", "Tyres"), REIFEN, p.k.reifen || "normal", v => setze({ reifen: v }));
  liste(L("Felgen-Qualität", "Rim quality"), FELGEN_GUETE, p.k.fguete || "normal", v => setze({ fguete: v }));

  const lack = neu("input", { type: "color", value: p.k.ffarbe || p.c });
  lack.onchange = () => setze({ ffarbe: lack.value });
  feld(L("Felgenfarbe", "Rim colour"), lack);

  const vorlage = (titel, werte, beimWeg) => {
    const b = neu("button", { type: "button", textContent: titel, onclick: () => setze(werte) });
    if (beimWeg) {
      b.title = L("Rechtsklick löscht", "Right click deletes");
      b.oncontextmenu = e => { e.preventDefault(); beimWeg(); };
    }
    return b;
  };
  const gemerkt = eigene();
  box.append(reihe(
    ...FELGEN_VORLAGEN.map(v => vorlage(L(...v.name), v.k)),
    ...gemerkt.map((v, i) => vorlage(v.name, v.k, () => aendern(() => sichere(gemerkt.filter((_, j) => j !== i)))))
  ));

  for (const [key, titel, min, max, step, einheit] of FELGE_REGLER) {
    schieber(L(...titel), p.k[key] ?? FELGE_STANDARD[key], min, max, step, einheit, v => setze({ [key]: v }));
  }

  box.append(reihe(
    neu("button", {
      type: "button", textContent: L("Design merken", "Save design"), onclick: () => aendern(() => {
        const k = Object.fromEntries(FELGE_FELDER.filter(f => p.k[f] !== undefined).map(f => [f, p.k[f]]));
        const stand = eigene();
        sichere([...stand, { name: L(`Meine ${stand.length + 1}`, `Mine ${stand.length + 1}`), k: { ...FELGE_STANDARD, ...k } }]);
      })
    }),
    neu("button", {
      type: "button", textContent: L("Auf alle Räder", "Apply to all wheels"), onclick: () => aendern(() => {
        for (const q of plan.parts) {
          if (!TEILE[q.t].rad || q.t === "rad_bock") continue;
          for (const key of RAD_SCHLUESSEL) {
            if (p.k[key] === undefined) delete q.k[key];
            else q.k[key] = p.k[key];
          }
        }
      })
    })
  ));
}
