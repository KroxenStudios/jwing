const L = (de, en) => (window.WG ? WG.L(de, en) : de);

const SERIE = { bronze: [10, "Bronze", "Bronze", "#d39263"], silber: [25, "Silber", "Silver", "#cfd6e0"], gold: [50, "Gold", "Gold", "#f0c64a"], diamant: [100, "Diamant", "Diamond", "#7fe3f5"], platin: [200, "Platin", "Platinum", "#e9e4ff"] };

const SORTEN = {
  offiziell: () => ["#5aa9ff", L("Offiziell ✓", "Official ✓"), L("Von der Moderation bestätigtes Konto", "Account confirmed by moderation")],
  beliebt: () => ["#ff9a4d", L("Viel geladen", "Popular build"), L("Ein Fahrzeug wurde mehr als 15 Mal heruntergeladen", "One vehicle was downloaded more than 15 times")],
  werber: () => ["#62e6b2", L("Einlader", "Recruiter"), L("Jemand hat mit dem eigenen Code ein Konto erstellt", "Someone created an account with this player's code")],
  rai: () => ["#c58cff", "RAI", L("Im Entwicklerprogramm, hat mindestens eine Meldung geschrieben", "In the developer program, wrote at least one report")],
  serie: stufe => {
    const [tage, de, en, farbe] = SERIE[stufe] || SERIE.bronze;
    return [farbe, `${L("Serie", "Streak")} ${L(de, en)}`, L(`${tage}${stufe === "platin" ? "+" : ""} Tage in Folge angemeldet`, `Signed in ${tage}${stufe === "platin" ? "+" : ""} days in a row`)];
  }
};

const knoten = (tag, text = "", klasse = "") => Object.assign(document.createElement(tag), { textContent: text, className: klasse });
const tagText = ms => new Date(ms).toLocaleDateString(window.WG?.lang === "en" ? "en-GB" : "de-DE", { day: "numeric", month: "long", year: "numeric" });
const wann = ({ seit, genau }) => genau
  ? L(`Erreicht am ${tagText(seit)}`, `Earned on ${tagText(seit)}`)
  : L(`Mindestens seit ${tagText(seit)}`, `Since ${tagText(seit)} or earlier`);

const ZUSATZ = {
  beliebt: n => L(`Bestes Fahrzeug: ${n} Downloads`, `Best vehicle: ${n} downloads`),
  werber: n => n === 1 ? L("1 Spieler dazugeholt", "Brought in 1 player") : L(`${n} Spieler dazugeholt`, `Brought in ${n} players`),
  serie: n => L(`Längste Serie: ${n} Tage`, `Longest streak: ${n} days`)
};

function stufenListe(marke) {
  const liste = knoten("ul", "", "abzeichenStufen");
  for (const [schluessel, [tage, de, en, farbe]] of Object.entries(SERIE)) {
    const da = marke.verlauf?.find(v => v.stufe === schluessel);
    const zeile = knoten("li", "", da ? "da" : "");
    zeile.style.setProperty("--farbe", farbe);
    const rechts = da ? tagText(da.seit) : L("noch offen", "not yet");
    zeile.append(knoten("b", `${L(de, en)} · ${tage}`), knoten("span", rechts));
    liste.append(zeile);
  }
  return liste;
}

function zeigeEinzeln(marke, [farbe, text, warum]) {
  const fenster = knoten("dialog", "", "abzeichenFenster");
  fenster.style.setProperty("--farbe", farbe);
  const zu = knoten("button", "✕");
  zu.type = "button";
  zu.ariaLabel = L("Schließen", "Close");
  zu.onclick = () => fenster.close();
  fenster.append(zu, knoten("h3", text), knoten("p", warum));
  if (marke.seit) fenster.append(knoten("p", wann(marke), "abzeichenWann"));
  if (marke.wert && ZUSATZ[marke.id]) fenster.append(knoten("p", ZUSATZ[marke.id](marke.wert)));
  if (marke.verlauf) fenster.append(stufenListe(marke));
  fenster.addEventListener("click", e => { if (e.target === fenster) fenster.close(); });
  fenster.addEventListener("close", () => fenster.remove());
  document.body.append(fenster);
  fenster.showModal();
}

export function abzeichenLeiste(liste, { gross = false } = {}) {
  const reihe = document.createElement("div");
  reihe.className = "abzeichenReihe" + (gross ? " gross" : "");
  reihe.style.cssText = gross ? "" : "display:flex;flex-wrap:wrap;gap:6px;margin:8px 0";
  for (const marke of Array.isArray(liste) ? liste : []) {
    const sorte = Object.hasOwn(SORTEN, marke?.id) ? SORTEN[marke.id] : null;
    if (!sorte) continue;
    const [farbe, text, warum] = sorte(marke.stufe);
    const s = document.createElement("span");
    s.title = L("Antippen für Details", "Tap for details");
    s.tabIndex = 0;
    s.setAttribute("role", "button");
    const auf = () => zeigeEinzeln(marke, [farbe, text, warum]);
    s.onclick = auf;
    s.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); auf(); } };
    if (gross) {
      s.className = "abzeichenKachel";
      s.style.setProperty("--farbe", farbe);
      const t = document.createElement("b");
      t.textContent = text;
      const w = document.createElement("small");
      w.textContent = warum;
      s.append(t, w);
      reihe.append(s);
      continue;
    }
    s.textContent = text;
    s.style.cssText = `border:1px solid ${farbe};color:${farbe};background:rgba(12,16,24,.72);border-radius:999px;padding:3px 10px;font-size:12px;font-weight:700;letter-spacing:.02em;cursor:pointer`;
    reihe.append(s);
  }
  reihe.hidden = !reihe.childElementCount;
  return reihe;
}

const FLAMME = "M12 2c.6 3.2-1.2 4.6-2.6 6.3C8 10 7 11.6 7 14a5 5 0 0 0 10 0c0-1.6-.6-2.8-1.4-3.9-.3 1.2-.9 2-1.8 2.3.5-3.3-.3-7.4-1.8-10.4z";

export function streakKarte(tage, { klein = false } = {}) {
  if (!(tage > 0)) return null;
  const box = document.createElement("div");
  box.className = "streakKarte" + (klein ? " klein" : "");
  box.title = L("Tage in Folge angemeldet", "Days in a row signed in");
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  const pfad = document.createElementNS(ns, "path");
  pfad.setAttribute("d", FLAMME);
  svg.append(pfad);
  const zahl = document.createElement("b");
  zahl.textContent = String(tage);
  const label = document.createElement("small");
  label.textContent = tage === 1 ? L("Tag in Folge", "day in a row") : L("Tage in Folge", "days in a row");
  box.append(svg, zahl, label);
  return box;
}
