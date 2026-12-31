import { el } from "./profil.js";

const L = (de, en) => (window.WG ? WG.L(de, en) : de);

const GROESSE = 600, DOPPELKLICK = 350;
const ruhig = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const fehlerTexte = {
  heute_schon: ["Heute hast du schon gedreht.", "You already spun today."],
  nicht_angemeldet: ["Zum Drehen musst du angemeldet sein.", "Sign in to spin."]
};

const TOENE = ["#2f4660", "#38607a", "#2f7a6e", "#6a5aa8", "#b04a78"];
function feldFarbe(f, leiter) {
  if (f.art === "paket") return "#e0b030";
  return TOENE[Math.max(0, leiter.indexOf(f.wert))] ?? TOENE[TOENE.length - 1];
}

function zeichneRad(canvas, felder) {
  const c = canvas.getContext("2d");
  const m = GROESSE / 2, r = m - 10, w = (Math.PI * 2) / felder.length;
  const leiter = [...new Set(felder.filter(f => f.art === "coins").map(f => f.wert))].sort((a, b) => a - b);
  c.clearRect(0, 0, GROESSE, GROESSE);
  felder.forEach((f, i) => {
    const a0 = -Math.PI / 2 + i * w;
    c.beginPath();
    c.moveTo(m, m);
    c.arc(m, m, r, a0, a0 + w);
    c.closePath();
    c.fillStyle = feldFarbe(f, leiter);
    c.fill();
    c.strokeStyle = "#0b1018";
    c.lineWidth = 3;
    c.stroke();
    c.save();
    c.translate(m, m);
    c.rotate(a0 + w / 2);
    c.textAlign = "right";
    c.textBaseline = "middle";
    c.fillStyle = f.art === "paket" ? "#2a1700" : "#f4f7fb";
    c.font = f.art === "paket" ? "bold 34px sans-serif" : "bold 44px sans-serif";
    c.fillText(f.art === "paket" ? L("PAKET", "PACK") : String(f.wert), r - 22, 0);
    c.restore();
  });
  c.beginPath();
  c.arc(m, m, 46, 0, Math.PI * 2);
  c.fillStyle = "#0b1018";
  c.fill();
  c.lineWidth = 6;
  c.strokeStyle = "#f0c64a";
  c.stroke();
  c.beginPath();
  c.arc(m, m, r + 4, 0, Math.PI * 2);
  c.lineWidth = 8;
  c.strokeStyle = "#f0c64a";
  c.stroke();
}

const leicht = t => 1 - Math.pow(1 - t, 4);

const rest = ms => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const z = n => String(n).padStart(2, "0");
  return `${z(Math.floor(s / 3600))}:${z(Math.floor((s % 3600) / 60))}:${z(s % 60)}`;
};

export function startRad({ konto }) {
  const hud = document.getElementById("hud");
  if (!hud) return;

  let stand = null, dreht = false, uhr = null, prueft = false;
  let felder = [], gemalt = "";
  let winkel = 0, startOffen = true, abkuerzen = null;

  const knopf = el("button", { type: "button", id: "radBtn", title: L("Tägliches Glücksrad", "Daily wheel of fortune"), onclick: () => oeffnen() });
  hud.insertBefore(knopf, document.getElementById("chatBtn") || document.getElementById("raumBtn") || document.getElementById("kontoBtn") || null);
  knopf.hidden = true;

  const canvas = el("canvas", { width: GROESSE, height: GROESSE, class: "radLeinwand" });
  const scheibe = el("div", { class: "radScheibe" }, canvas);
  const zeiger = el("div", { class: "radZeiger", ariaHidden: "true" });
  const ergebnis = el("p", { class: "radErgebnis", ariaLive: "polite" });
  const drehKnopf = el("button", { type: "button", class: "primaer", onclick: () => dreht ? abkuerzen?.() : drehen() });
  const zu = el("button", { type: "button", class: "kontoZu", textContent: "✕", ariaLabel: L("Schließen", "Close"), onclick: () => { if (!dreht) dialog.close(); } });
  const serieText = el("p", { class: "radSerie" });
  const treppe = el("ol", { class: "radTreppe" });
  const serie = el("div", { class: "radSerieBox", hidden: true }, serieText, treppe);
  const dialog = el("dialog", { id: "radDialog" }, el("div", { class: "kontoInhalt" },
    zu,
    el("h2", { textContent: L("Glücksrad", "Wheel of fortune") }),
    el("p", { class: "kontoInfo", textContent: L("Einmal pro Tag drehen: Coins gewinnen, mit etwas Glück ein ganzes Paket.", "Spin once a day: win coins, or with some luck a whole pack.") }),
    serie,
    el("div", { class: "radBuehne" }, scheibe, zeiger),
    ergebnis,
    drehKnopf));
  dialog.addEventListener("cancel", e => { if (dreht) e.preventDefault(); });
  dialog.addEventListener("close", () => { clearInterval(uhr); uhr = null; });
  dialog.addEventListener("click", e => { if (e.target === dialog && !dreht) dialog.close(); });
  document.body.append(dialog);

  const winkelSetzen = w => { winkel = w; scheibe.style.transform = `rotate(${w}deg)`; };

  function maleSerie(tage, stufen) {
    serie.hidden = !stufen?.length;
    if (serie.hidden) return;
    const jetzt = stufen.reduce((n, s, i) => tage >= s.ab ? i : n, 0);
    const naechste = stufen[jetzt + 1];
    const fehlt = naechste ? naechste.ab - tage : 0;
    serieText.textContent = L(`Streak: ${tage} ${tage === 1 ? "Tag" : "Tage"}. `, `Streak: ${tage} ${tage === 1 ? "day" : "days"}. `) + (naechste
      ? L(`Noch ${fehlt} ${fehlt === 1 ? "Tag" : "Tage"}, dann gibt es bis zu ${naechste.bis} Coins.`, `${fehlt} more ${fehlt === 1 ? "day" : "days"} and you can win up to ${naechste.bis} coins.`)
      : L("Höchste Stufe, mehr geht nicht.", "Top tier reached."));
    treppe.replaceChildren(...stufen.map((s, i) => el("li", { class: i === jetzt ? "hier" : i < jetzt ? "durch" : "" },
      el("small", { textContent: L(`ab Tag ${s.ab}`, `day ${s.ab}+`) }),
      el("b", { textContent: String(s.bis) }))));
    treppe.title = L("Höchster Coin-Gewinn je Stufe. Ein verpasster Tag setzt die Streak zurück.", "Top coin prize per tier. Missing a day resets your streak.");
  }

  function anzeigen() {
    knopf.hidden = !konto.angemeldet();
    if (knopf.hidden) stand = null;
    const frei = !!stand?.available;
    knopf.textContent = L("Glücksrad", "Wheel") + (frei ? " !" : "");
    knopf.classList.toggle("neu", frei);
    if (!dialog.open || dreht) return;
    drehKnopf.disabled = !frei;
    if (frei) {
      drehKnopf.textContent = L("Drehen", "Spin");
      if (!ergebnis.dataset.gewonnen) ergebnis.textContent = "";
    } else {
      drehKnopf.textContent = L("Morgen wieder", "Come back tomorrow");
      const noch = stand ? stand.bis - Date.now() : 0;
      if (!ergebnis.dataset.gewonnen) ergebnis.textContent = L(`Nächster Dreh in ${rest(noch)}`, `Next spin in ${rest(noch)}`);
    }
  }

  async function laden() {
    if (prueft || !konto.angemeldet()) { anzeigen(); return; }
    prueft = true;
    try {
      const d = await konto.anfrage("GET", "/rad");
      stand = { available: d.available, bis: Date.now() + d.nextIn, last: d.last };
      const abdruck = JSON.stringify(d.fields);
      if (abdruck !== gemalt && !dreht) {
        gemalt = abdruck;
        felder = d.fields;
        zeichneRad(canvas, felder);
      }
      maleSerie(d.streak, d.stufen);
    } catch {}
    prueft = false;
    anzeigen();
  }

  const imWeg = () => document.getElementById("splash") || document.getElementById("anmeldeFrage") || document.querySelector("dialog[open]:not(#chatDialog), #hilfeSeite:not([hidden])");

  async function beimStart() {
    if (!startOffen || !konto.angemeldet()) return;
    await laden();
    if (!stand) return;
    if (!stand.available) { startOffen = false; return; }
    const warte = setInterval(() => {
      if (!startOffen || !stand?.available) return clearInterval(warte);
      if (imWeg()) return;
      clearInterval(warte);
      oeffnen();
    }, 700);
  }

  async function oeffnen() {
    if (!konto.angemeldet()) { konto.oeffneKonto(); return; }
    startOffen = false;
    if (dialog.open) return;
    ergebnis.textContent = "";
    delete ergebnis.dataset.gewonnen;
    dialog.showModal();
    uhr = setInterval(() => { if (stand && !stand.available && Date.now() >= stand.bis) laden(); else anzeigen(); }, 1000);
    await laden();
  }

  async function paketName(id) {
    try {
      const s = await konto.anfrage("GET", "/shop");
      const p = s.packs.find(x => x.id === id);
      return p ? L(p.name[0], p.name[1]) : id;
    } catch { return id; }
  }

  async function drehen() {
    if (dreht || !stand?.available) return;
    dreht = true;
    drehKnopf.disabled = true;
    ergebnis.textContent = "";
    delete ergebnis.dataset.gewonnen;
    let r;
    try {
      r = await konto.anfrage("POST", "/rad");
    } catch (e) {
      dreht = false;
      const t = fehlerTexte[e.message];
      ergebnis.textContent = t ? L(t[0], t[1]) : konto.fehlerText(e.message);
      if (e.message === "heute_schon") stand.available = false;
      anzeigen();
      return;
    }
    const breite = 360 / felder.length;
    const ziel = (360 - (r.field + 0.5) * breite) + (Math.random() - 0.5) * breite * 0.7;
    const dauer = ruhig() ? 1200 : 10500 + Math.random() * 4000;
    const runden = ruhig() ? 1 : 6 + Math.floor(Math.random() * 3);
    const von = winkel % 360;
    const bis = von + runden * 360 + ((ziel - von) % 360 + 360) % 360;
    const t0 = performance.now();
    let eilig = false;
    await new Promise(fertig => {
      const schritt = jetzt => {
        const t = eilig ? 1 : Math.min(1, (jetzt - t0) / dauer);
        winkelSetzen(von + (bis - von) * leicht(t));
        if (!abkuerzen && jetzt - t0 > DOPPELKLICK) {
          abkuerzen = () => { eilig = true; };
          drehKnopf.textContent = L("Überspringen", "Skip");
          drehKnopf.disabled = false;
        }
        if (t < 1) requestAnimationFrame(schritt);
        else fertig();
      };
      requestAnimationFrame(schritt);
    });
    abkuerzen = null;
    drehKnopf.disabled = true;
    let text;
    if (r.art === "coins") {
      text = L(`${r.wert} Coins gewonnen`, `Won ${r.wert} coins`);
      konto.standSetzen({ coins: r.coins });
    } else {
      const name = await paketName(r.wert);
      text = L(`Paket gewonnen: ${name}`, `Pack won: ${name}`);
      konto.standSetzen({ coins: r.coins, owned: [...konto.stand.owned, r.wert] });
    }
    ergebnis.dataset.gewonnen = "1";
    ergebnis.textContent = text;
    stand = { available: false, bis: Date.now() + r.nextIn, last: { field: r.field, art: r.art, wert: r.wert } };
    dreht = false;
    anzeigen();
  }

  window.addEventListener("krox-stand", () => { if (!stand && konto.angemeldet()) laden(); else anzeigen(); });
  // öffnet das rad von selbst nach dem laden, vorerst aus
  // setTimeout(beimStart, 2500);
  setTimeout(laden, 2500);
  setInterval(() => { if (!dreht && konto.angemeldet() && (!stand || (!stand.available && Date.now() >= stand.bis))) laden(); }, 60000);
}
