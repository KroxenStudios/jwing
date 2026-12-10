const L = (de, en) => (window.WG ? WG.L(de, en) : de);

const STUFEN = {
  leicht: { breite: [0.82, 0.66], tempo: [1.8, 2.3], fehler: 4, klemmt: 10000, name: ["Klappriges Schloss", "Rickety lock"] },
  normal: { breite: [0.66, 0.5, 0.38], tempo: [2.1, 2.8, 3.5], fehler: 3, klemmt: 20000, name: ["Schloss knacken", "Pick the lock"] },
  hart: { breite: [0.55, 0.46, 0.38, 0.32, 0.27], tempo: [2.7, 3.2, 3.7, 4.2, 4.7], fehler: 2, klemmt: 60000, name: ["Sicherheitsschloss", "Security lock"] }
};
const SPIELRAUM = 0.07;
const GROESSE = 300;

const css = `
#aufbruch { position: fixed; inset: 0; z-index: 70; display: grid; place-items: center; background: rgba(6,8,12,0.78); touch-action: none; user-select: none; -webkit-user-select: none; font: 15px system-ui, sans-serif; color: #fff; }
#aufbruch .kasten { display: grid; gap: 10px; justify-items: center; padding: 16px 18px 18px; border-radius: 16px; background: rgba(24,28,36,0.96); border: 1px solid rgba(255,255,255,0.16); max-width: min(92vw, 360px); }
#aufbruch h2 { margin: 0; font-size: 17px; }
#aufbruch canvas { width: min(70vw, 300px); height: min(70vw, 300px); touch-action: none; cursor: pointer; }
#aufbruch .zeile { display: flex; gap: 8px; align-items: center; justify-content: center; flex-wrap: wrap; }
#aufbruch button { font: inherit; color: #fff; background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.22); border-radius: 10px; padding: 10px 16px; cursor: pointer; min-height: 44px; }
#aufbruch button.gross { background: #1f9d55; border-color: #4ad08a; min-width: 170px; font-weight: 600; }
#aufbruch .info { opacity: 0.75; font-size: 13px; text-align: center; min-height: 1.3em; }
#aufbruch .info.rot { color: #ff9a9a; opacity: 1; }
`;

const ganzKreis = Math.PI * 2;
const wickle = w => ((w % ganzKreis) + ganzKreis) % ganzKreis;
const abweichung = (a, b) => {
  const d = wickle(a - b);
  return d > Math.PI ? d - ganzKreis : d;
};

export function erzeugeAufbrechen({ klang = () => {}, beiStart = () => {}, beiEnde = () => {} } = {}) {
  let stil = null, wurzel = null, leinwand = null, malstift = null, info = null, knopfGross = null;
  let offen = false, lauf = null, nachricht = null, rahmen = 0, letzt = 0;
  const klemmt = new Map();

  function schreibe(text, rot = false) {
    if (!info) return;
    info.textContent = text;
    info.className = "info" + (rot ? " rot" : "");
  }

  function neuesZiel() {
    const abstand = 1.3 + Math.random() * 2.2;
    lauf.mitte = wickle(lauf.nadel + abstand * (Math.random() < 0.5 ? 1 : -1));
    lauf.richtung *= -1;
    lauf.breite = lauf.art.breite[lauf.stift];
    lauf.tempo = lauf.art.tempo[lauf.stift];
  }

  function zeichne() {
    const g = malstift, m = GROESSE / 2, r = GROESSE * 0.38;
    g.clearRect(0, 0, GROESSE, GROESSE);
    g.fillStyle = "#12151b";
    g.beginPath();
    g.arc(m, m, GROESSE * 0.47, 0, ganzKreis);
    g.fill();
    g.lineWidth = 26;
    g.strokeStyle = "#2a303a";
    g.beginPath();
    g.arc(m, m, r, 0, ganzKreis);
    g.stroke();
    g.lineCap = "round";
    g.lineWidth = 26;
    g.strokeStyle = lauf.blitz > 0 ? "#ff6a6a" : "#3fd47c";
    g.beginPath();
    g.arc(m, m, r, lauf.mitte - lauf.breite / 2 - Math.PI / 2, lauf.mitte + lauf.breite / 2 - Math.PI / 2);
    g.stroke();
    g.lineCap = "butt";
    const wo = lauf.nadel - Math.PI / 2;
    g.strokeStyle = "#ffffff";
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(m + Math.cos(wo) * (r - 22), m + Math.sin(wo) * (r - 22));
    g.lineTo(m + Math.cos(wo) * (r + 22), m + Math.sin(wo) * (r + 22));
    g.stroke();
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.arc(m, m, 7, 0, ganzKreis);
    g.fill();
    const stifte = lauf.art.breite.length;
    for (let i = 0; i < stifte; i++) {
      g.fillStyle = i < lauf.stift ? "#3fd47c" : "#444b57";
      g.beginPath();
      g.arc(m + (i - (stifte - 1) / 2) * 26, m, 8, 0, ganzKreis);
      g.fill();
    }
    for (let i = 0; i < lauf.art.fehler; i++) {
      g.strokeStyle = i < lauf.fehler ? "#ff6a6a" : "#444b57";
      g.lineWidth = 3;
      const x = m + (i - (lauf.art.fehler - 1) / 2) * 26, y = m + 30;
      g.beginPath();
      g.moveTo(x - 6, y - 6); g.lineTo(x + 6, y + 6);
      g.moveTo(x + 6, y - 6); g.lineTo(x - 6, y + 6);
      g.stroke();
    }
  }

  function schritt(jetzt) {
    rahmen = requestAnimationFrame(schritt);
    const dt = Math.min(0.05, (jetzt - letzt) / 1000);
    letzt = jetzt;
    if (!lauf || lauf.ende) return;
    lauf.nadel = wickle(lauf.nadel + lauf.richtung * lauf.tempo * dt);
    lauf.blitz = Math.max(0, lauf.blitz - dt);
    zeichne();
  }

  function schliesse(ok) {
    if (!offen) return;
    offen = false;
    cancelAnimationFrame(rahmen);
    removeEventListener("keydown", taste, true);
    removeEventListener("keyup", taste, true);
    wurzel.remove();
    const rueck = nachricht;
    nachricht = null;
    lauf = null;
    beiEnde(ok);
    rueck?.(ok);
  }

  function tippen() {
    if (!lauf || lauf.ende) return;
    const treffer = Math.abs(abweichung(lauf.nadel, lauf.mitte)) <= lauf.breite / 2 + SPIELRAUM;
    if (treffer) {
      lauf.stift++;
      klang("setzen");
      if (lauf.stift >= lauf.art.breite.length) {
        lauf.ende = true;
        zeichne();
        schreibe(L("Schloss geknackt", "Lock picked"));
        klang("tuer");
        setTimeout(() => schliesse(true), 450);
        return;
      }
      neuesZiel();
      schreibe(L(`Stift ${lauf.stift} sitzt`, `Pin ${lauf.stift} set`));
    } else {
      lauf.fehler++;
      lauf.blitz = 0.25;
      klang("gesperrt");
      if (lauf.fehler >= lauf.art.fehler) {
        lauf.ende = true;
        zeichne();
        klemmt.set(lauf.id, Date.now() + lauf.art.klemmt);
        schreibe(lauf.art === STUFEN.hart ? L("Alarm! Das Schloss sperrt eine Minute", "Alarm! Locked for a minute") : L("Das Schloss klemmt", "The lock jams"), true);
        setTimeout(() => schliesse(false), 900);
        return;
      }
      schreibe(L("Daneben", "Missed"), true);
    }
  }

  function taste(ev) {
    if (!offen) return;
    ev.stopImmediatePropagation();
    if (ev.type !== "keydown" || ev.repeat) return;
    const k = ev.key.toLowerCase();
    if (k === "escape") { ev.preventDefault(); schliesse(false); return; }
    if (k === " " || k === "e" || k === "enter") { ev.preventDefault(); tippen(); }
  }

  function baue(art) {
    if (!stil) {
      stil = document.createElement("style");
      stil.textContent = css;
      document.head.append(stil);
    }
    wurzel = document.createElement("div");
    wurzel.id = "aufbruch";
    const kasten = document.createElement("div");
    kasten.className = "kasten";
    const titel = document.createElement("h2");
    titel.textContent = L(...art.name);
    leinwand = document.createElement("canvas");
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    leinwand.width = leinwand.height = Math.round(GROESSE * dpr);
    malstift = leinwand.getContext("2d");
    malstift.scale(dpr, dpr);
    info = document.createElement("div");
    info.className = "info";
    knopfGross = document.createElement("button");
    knopfGross.type = "button";
    knopfGross.className = "gross";
    knopfGross.textContent = L("Knacken (Leertaste)", "Pick (Space)");
    const abbruch = document.createElement("button");
    abbruch.type = "button";
    abbruch.textContent = L("Abbrechen", "Cancel");
    const zeile = document.createElement("div");
    zeile.className = "zeile";
    zeile.append(knopfGross, abbruch);
    kasten.append(titel, leinwand, info, zeile);
    wurzel.append(kasten);
    const nimm = ev => { ev.preventDefault(); ev.stopPropagation(); };
    for (const art of ["pointerdown", "pointerup", "touchstart", "touchend", "click"]) wurzel.addEventListener(art, nimm);
    leinwand.addEventListener("pointerdown", () => tippen());
    knopfGross.addEventListener("pointerdown", () => tippen());
    abbruch.addEventListener("pointerdown", () => schliesse(false));
    document.body.append(wurzel);
  }

  return {
    aktiv: () => offen,
    rest: id => Math.max(0, Math.ceil(((klemmt.get(id) || 0) - Date.now()) / 1000)),
    start(id, danach, stufe = "normal") {
      if (offen) return false;
      if (this.rest(id) > 0) return false;
      offen = true;
      nachricht = danach;
      beiStart();
      const art = STUFEN[stufe] || STUFEN.normal;
      baue(art);
      lauf = { id, art, stift: 0, fehler: 0, nadel: Math.random() * ganzKreis, richtung: 1, mitte: 0, breite: art.breite[0], tempo: art.tempo[0], blitz: 0, ende: false };
      neuesZiel();
      lauf.richtung = Math.random() < 0.5 ? 1 : -1;
      schreibe(L("Wenn die Nadel im grünen Bereich ist: knacken.", "When the needle is in the green: pick."));
      addEventListener("keydown", taste, true);
      addEventListener("keyup", taste, true);
      letzt = performance.now();
      rahmen = requestAnimationFrame(schritt);
      zeichne();
      return true;
    }
  };
}
