const SPALTEN = 30, REIHEN = 24;
export const BLOCK_B = 30, BLOCK_T = 26, STRASSE = 8;
export const SCHRITT_X = BLOCK_B + STRASSE, SCHRITT_Z = BLOCK_T + STRASSE;
const GEHWEG = 1.8, JE_KACHEL = 3;
export const ERDGESCHOSS = 1.9;
export const STOCK = 1.55;

const breite = SPALTEN * SCHRITT_X + STRASSE, tiefe = REIHEN * SCHRITT_Z + STRASSE;
export const STADT = { x0: 950, z0: -560, breite, tiefe, y: 18, spalten: SPALTEN, reihen: REIHEN, zufahrtZ: -560 + 4 * SCHRITT_Z + STRASSE / 2 };

const KERN = { i: 14, k: 11.5 };
const WAHRZEICHEN = { "14,11": 290, "10,9": 215, "18,14": 245, "12,15": 200, "17,8": 225 };
const kernWeit = (i, k) => Math.hypot((i - KERN.i) / 8.2, (k - KERN.k) / 7.2);
function zoneVon(i, k) {
  if (kernWeit(i, k) < 1) return "mitte";
  return i >= 25 - ((k * 5) % 7 < 2 ? 1 : 0) ? "arm" : "vorstadt";
}
export function zoneBei(x, z) {
  const i = Math.floor((x - STADT.x0 - STRASSE / 2) / SCHRITT_X), k = Math.floor((z - STADT.z0 - STRASSE / 2) / SCHRITT_Z);
  return i < 0 || k < 0 || i >= SPALTEN || k >= REIHEN ? null : zoneVon(i, k);
}

const PUTZ = ["#d9c7a7", "#c4786a", "#8fa8b8", "#b7b2a8", "#e0d3b8", "#8e9f86", "#a58a74", "#d2ab62", "#a79bb3", "#e8e2d6", "#7d93a8", "#cf9a7e"];
const MARKISEN = ["#d6463c", "#2f7fc1", "#3f9b5b", "#e0952e", "#8d5bb5"];
const ZIEGEL = ["#9c4a3a", "#6e4038", "#4d5563", "#7a5a3c"];
const DACH = "#4a4d55", HOLZ = "#8a6440", BETON = "#a9aaa6", GEHSTEIG = "#bcb9b0", RAHMEN = "#ece8dd";
const GEWERBE = { laden: 4, cafe: 3, baecker: 3, werkstatt: 2, kiosk: 3 };
const SCHMUTZ = ["#8d7f6a", "#7a6a5e", "#6f7368", "#94826b", "#6a625c", "#857667", "#736b55"];
const ROST = ["#6b4030", "#574a42", "#7a5636"];
const GLASFRONT = ["#5c6b7d", "#c3c9d1", "#38424f", "#b5a489", "#7f8e9f", "#2c3a4c", "#d8d4ca"];
const BRETT = "#6e5238";
const WOHNTURM = ["#d9c7a7", "#b9776a", "#9fb0bd", "#c9c4b8", "#8e9f86", "#e0d9c8"];
const REKLAME = ["#ff2f7a", "#22e0ff", "#ffd21f", "#7dff5a", "#b36bff", "#ff6a1f"];

function wuerfler(saat) {
  let s = saat;
  return () => ((s = (s * 48271) % 2147483647) / 2147483647);
}

export function blockMitte(i, k) {
  return { x: STADT.x0 + STRASSE + BLOCK_B / 2 + i * SCHRITT_X, z: STADT.z0 + STRASSE + BLOCK_T / 2 + k * SCHRITT_Z };
}

export function planeStadt(saat = 20261210) {
  const zufall = wuerfler(saat);
  const zieh = liste => liste[Math.floor(zufall() * liste.length)];
  const gewerbeTopf = Object.entries(GEWERBE).flatMap(([art, wie]) => Array(wie).fill(art));
  const kacheln = [], haeuser = [], bloecke = [], schilder = [];
  const proZeile = Math.ceil(REIHEN / JE_KACHEL);

  for (let i = 0; i < Math.ceil(SPALTEN / JE_KACHEL); i++) {
    for (let k = 0; k < proZeile; k++) {
      kacheln.push({
        x: STADT.x0 + STRASSE / 2 + (i + 0.5) * JE_KACHEL * SCHRITT_X, z: STADT.z0 + STRASSE / 2 + (k + 0.5) * JE_KACHEL * SCHRITT_Z,
        b: JE_KACHEL * SCHRITT_X, t: JE_KACHEL * SCHRITT_Z, kisten: [], glas: [], kronen: [], neon: [], sockel: [], sockelglas: []
      });
    }
  }

  let kachel = kacheln[0];
  const kiste = (x, y, z, b, h, t, farbe, extra) => {
    const k = { x, y, z, b, h, t, farbe, ...extra };
    if (mantel >= 0) k.mantel = mantel;
    kachel.kisten.push(k);
    return k;
  };
  const fest = { fest: true };
  let mantel = -1;
  let lichter = 0.5;
  const scheibe = (x, y, z, b, h, t, haus) => kachel.glas.push({ x, y, z, b, h, t, an: zufall() < lichter, haus, ...(mantel >= 0 ? { mantel } : {}) });

  function wand(h, achse, seite, loch) {
    const dick = 0.2;
    const lang = achse === "z" ? h.b : h.t - dick * 2;
    const stueck = (u, breit, y, hoch) => achse === "z"
      ? kiste(h.x + u, y, h.z + seite * (h.t - dick) / 2, breit, hoch, dick, h.farbe, fest)
      : kiste(h.x + seite * (h.b - dick) / 2, y, h.z + u, dick, hoch, breit, h.farbe, fest);
    if (!loch) return stueck(0, lang, h.hoch / 2, h.hoch);
    const rest = (lang - loch.b) / 2;
    for (const k of [-1, 1]) stueck(k * (loch.b + rest) / 2, rest, h.hoch / 2, h.hoch);
    stueck(0, loch.b, (h.hoch + loch.h) / 2, h.hoch - loch.h);
  }

  function ladenfenster(h, achse, seite, u, y, breit, hoch) {
    const quer = achse === "z";
    const px = quer ? h.x + u : h.x + seite * (h.b / 2 - 0.1), pz = quer ? h.z + seite * (h.t / 2 - 0.1) : h.z + u;
    const schaebig = h.zone === "arm";
    kiste(px, y, pz, quer ? breit + 0.14 : 0.23, hoch + 0.14, quer ? 0.23 : breit + 0.14, schaebig ? "#5d5348" : RAHMEN);
    scheibe(px, y, pz, quer ? breit : 0.27, hoch, quer ? 0.27 : breit);
    if (!schaebig || zufall() > 0.45) return;
    for (const [dy, kurz] of [[-0.19, 1], [0.04, 0.82], [0.24, 0.93]]) {
      kiste(px, y + dy * hoch / 0.75, pz, quer ? breit * kurz + 0.18 : 0.31, 0.13, quer ? 0.31 : breit * kurz + 0.18, BRETT);
    }
  }

  function reihe(h, achse, seite, ab, bis) {
    const wie = Math.max(1, Math.round((bis - ab) / 2.4)), breit = (bis - ab) / wie;
    const quer = achse === "z";
    for (let n = 0; n < wie; n++) {
      const u = ab + breit * (n + 0.5), licht = breit - 0.34;
      const px = quer ? h.x + u : h.x + seite * (h.b / 2 - 0.1), pz = quer ? h.z + seite * (h.t / 2 - 0.1) : h.z + u;
      kachel.sockel.push({ x: px, y: 0.94, z: pz, b: quer ? licht + 0.14 : 0.23, h: 1.52, t: quer ? 0.23 : licht + 0.14, farbe: RAHMEN, mantel });
      kachel.sockelglas.push({ x: px, y: 0.94, z: pz, b: quer ? licht : 0.27, h: 1.38, t: quer ? 0.27 : licht, an: zufall() < lichter, mantel });
    }
  }
  function glasfront(h, rest) {
    if (rest > 1) for (const k of [-1, 1]) reihe(h, "z", h.vorne, ...[k * (h.tuer.b / 2 + 0.2), k * (h.b / 2 - 0.35)].sort((a, c) => a - c));
    reihe(h, "z", -h.vorne, -h.b / 2 + 0.35, h.b / 2 - 0.35);
    for (const s of [-1, 1]) reihe(h, "x", s, -h.t / 2 + 0.35, h.t / 2 - 0.35);
  }

  function satteldach(h, ab, nr) {
    const farbe = zieh(h.zone === "arm" ? ROST : ZIEGEL), halb = h.t / 2 + 0.25, steig = 0.62;
    const lang = halb / Math.cos(steig), kamm = halb * Math.tan(steig);
    for (const s of [-1, 1]) kiste(h.x, ab + kamm / 2, h.z + s * halb / 2, h.b + 0.35, 0.16, lang + 0.1, farbe, { kipp: s * steig, haus: nr });
    kiste(h.x, ab, h.z, h.b - 0.04, kamm - 0.06, halb * 2 - 0.12, h.farbe, { haus: nr, giebel: true });
    if (zufall() < 0.6) kiste(h.x + h.b * 0.28, ab + kamm * 0.85, h.z - h.t * 0.14, 0.45, 0.9, 0.45, "#7c453b", { haus: nr });
  }

  const ARTEN = {
    vorstadt: () => (zufall() < 0.2 ? zieh(gewerbeTopf) : zufall() < 0.12 ? "buero" : "wohnung"),
    arm: () => (zufall() < 0.07 ? "kiosk" : "wohnung"),
    mitte: () => (zufall() < 0.24 ? zieh(["laden", "cafe", "baecker", "kiosk", "laden"]) : zufall() < 0.65 ? "buero" : "wohnung")
  };
  const PUTZTOPF = { vorstadt: PUTZ, arm: SCHMUTZ, mitte: GLASFRONT };

  function hoehe(zone, weit, stadtNah) {
    if (zone === "arm") return zufall() < 0.3 ? 1 : 0;
    if (zone === "mitte") return Math.round(38 + Math.max(0, 1 - weit) * 62 + zufall() * zufall() * 60);
    if (weit < 1.4) return 6 + Math.floor(zufall() * zufall() * 22);
    return Math.floor(zufall() * zufall() * (1.5 + stadtNah * stadtNah * 6));
  }

  function haus(x, z, b, t, vorne, aussen, stadtNah, zone, weit, riese = 0) {
    const nr = haeuser.length;
    const art = riese ? "buero" : ARTEN[zone]();
    const laden = art in GEWERBE;
    const stockwerke = riese || hoehe(zone, weit, stadtNah);
    const hochbau = zone === "mitte" || stockwerke >= 4;
    const tuer = art === "werkstatt" ? { b: 3.4, h: 1.7 } : laden ? { b: 1.7, h: 1.6 } : { b: 1.05, h: 1.55 };
    const h = { x, z, b, t, vorne, art, tuer, zone, etagen: stockwerke + 1, hoch: ERDGESCHOSS, farbe: zieh(hochbau && zone !== "mitte" ? WOHNTURM : PUTZTOPF[zone]), kachel: kacheln.indexOf(kachel), saat: 1 + Math.floor(zufall() * 2e9) };
    haeuser.push(h);
    lichter = zone === "arm" ? 0.14 : zone === "mitte" ? 0.62 : 0.5;

    mantel = nr;
    wand(h, "z", vorne, tuer);
    wand(h, "z", -vorne);
    wand(h, "x", -1);
    wand(h, "x", 1);
    kiste(x, 0.1, z, b - 0.3, 0.04, t - 0.3, zone === "arm" ? "#7d6c57" : laden ? "#d3bd98" : zieh(["#b98d62", "#c9b291", "#9d8f80"]));
    kiste(x, 0.06, z + vorne * (t / 2 + 0.22), tuer.b + 0.35, 0.09, 0.45, BETON);

    const rest = (b - tuer.b) / 2;
    if (hochbau) glasfront(h, rest);
    else {
      if (rest > 1) for (const k of [-1, 1]) ladenfenster(h, "z", vorne, k * (tuer.b + rest) / 2, laden ? 0.92 : 1.05, rest - 0.55, laden ? 1.05 : 0.75);
      for (const s of aussen) ladenfenster(h, "x", s, 0, 1.05, Math.min(2.4, t * 0.34), 0.75);
      ladenfenster(h, "z", -vorne, b * 0.2, 1.1, 1.1, 0.7);
    }
    mantel = -1;

    if (hochbau) turm(h, nr, stockwerke, riese);
    else aufbau(h, nr, stockwerke, aussen, stadtNah);

    if (laden) {
      const markise = zieh(MARKISEN), breit = Math.min(b - 0.4, tuer.b + 2.2), streifen = Math.round(breit / 0.45);
      for (let i = 0; i < streifen; i++) kiste(x + (i - (streifen - 1) / 2) * (breit / streifen), 1.72, z + vorne * (t / 2 + 0.34), breit / streifen, 0.08, 0.72, i % 2 ? markise : RAHMEN);
      schilder.push({ x, y: 2.25, z: z + vorne * (t / 2 + 0.3), art, kachel: h.kachel });
    } else if (zone === "arm") {
      geruempel(h);
    } else if (zone === "mitte") {
      kiste(x, 1.78, z + vorne * (t / 2 + 0.45), tuer.b + 1.6, 0.12, 0.9, "#23282f");
      for (const s of [-1, 1]) kiste(x + s * (tuer.b / 2 + 0.55), 0.89, z + vorne * (t / 2 + 0.82), 0.09, 1.78, 0.09, "#d9b64a");
    } else {
      if (zufall() < 0.5) kiste(x + (tuer.b / 2 + 0.2), 1.35, z + vorne * (t / 2 + 0.06), 0.12, 0.2, 0.12, "#ffe29a");
      if (zufall() < 0.35) {
        const px = x - tuer.b / 2 - 0.45, pz = z + vorne * (t / 2 + 0.3);
        kiste(px, 0.2, pz, 0.7, 0.26, 0.32, HOLZ);
        kiste(px, 0.42, pz, 0.6, 0.2, 0.26, zieh(["#4fa352", "#d95b7b", "#e8c13d"]));
      }
    }
  }

  function geruempel({ x, z, b, t, vorne, tuer }) {
    const kante = z + vorne * (t / 2 + 0.32);
    if (zufall() < 0.55) {
      const px = x + (zufall() < 0.5 ? -1 : 1) * (tuer.b / 2 + 0.55);
      for (let i = 0, wie = 1 + Math.floor(zufall() * 3); i < wie; i++) kiste(px + i * 0.24 - 0.2, 0.2 + (i % 2) * 0.05, kante + (zufall() - 0.5) * 0.2, 0.3, 0.28 + zufall() * 0.12, 0.3, zieh(["#23262a", "#31363a", "#3b4a3c"]));
    }
    if (zufall() < 0.3) kiste(x - b * 0.38, 0.38, kante, 0.38, 0.6, 0.38, "#8a4a2c", fest);
    if (zufall() < 0.7) kiste(x + (zufall() - 0.5) * b * 0.6, 0.45 + zufall() * 1.2, z + vorne * (t / 2 + 0.006), 0.5 + zufall() * 1.1, 0.25 + zufall() * 0.5, 0.012, zieh(["#4f463c", "#57604a", "#3f3a36"]));
  }

  function aufbau(h, nr, stockwerke, aussen, stadtNah) {
    const { x, z, b, t, vorne, art, farbe, zone } = h;
    const laden = art in GEWERBE;
    const oben = ERDGESCHOSS + stockwerke * STOCK;
    const spitz = stockwerke < 3 && !laden && zufall() < 0.65 - stadtNah * 0.4;
    if (stockwerke) kiste(x, (oben + ERDGESCHOSS) / 2, z, b, oben - ERDGESCHOSS, t, farbe, { fest: true, haus: nr });
    for (let s = 0; s < stockwerke; s++) {
      const y = ERDGESCHOSS + s * STOCK + 0.8;
      const spalten = Math.max(2, Math.floor((b - 0.6) / 1.55));
      for (let i = 0; i < spalten; i++) {
        const u = (i - (spalten - 1) / 2) * (b / spalten);
        scheibe(x + u, y, z + vorne * (t / 2 + 0.012), 0.72, 0.8, 0.03, nr);
        if ((i + s) % 2 === 0) scheibe(x + u, y, z - vorne * (t / 2 + 0.012), 0.72, 0.8, 0.03, nr);
      }
      for (const seite of aussen) for (const u of [-t * 0.24, t * 0.24]) scheibe(x + seite * (b / 2 + 0.012), y, z + u, 0.03, 0.8, 0.72, nr);
      if (!laden && zone !== "arm" && zufall() < 0.18) {
        kiste(x, y - 0.5, z + vorne * (t / 2 + 0.28), b * 0.55, 0.1, 0.56, BETON, { haus: nr });
        kiste(x, y - 0.22, z + vorne * (t / 2 + 0.53), b * 0.55, 0.46, 0.05, "#3d434c", { haus: nr });
      }
    }
    if (spitz) satteldach(h, oben, nr);
    else {
      kiste(x, oben + 0.08, z, b + 0.2, 0.16, t + 0.2, zone === "arm" ? "#59534b" : DACH, { fest: true, haus: nr });
      if (zufall() < 0.45) kiste(x + (zufall() - 0.5) * b * 0.5, oben + 0.45, z + (zufall() - 0.5) * t * 0.5, 1 + zufall(), 0.6, 0.9, zone === "arm" ? "#7b5a41" : BETON, { haus: nr });
    }
  }

  function turm({ x, z, b, t, farbe, vorne, zone }, nr, stockwerke, riese) {
    const oben = ERDGESCHOSS + stockwerke * STOCK;
    const sims = zieh(["#e7e3d8", "#2a3038", "#d9b64a", "#9fb0c0"]);
    const stufen = riese ? [[0.4, 1], [0.65, 0.82], [0.84, 0.64], [1, 0.46]]
      : stockwerke > 70 ? [[0.55 + zufall() * 0.15, 1], [0.84, 0.82], [1, 0.62]]
      : stockwerke > 30 ? [[0.7, 1], [1, 0.76]] : [[1, 1]];
    let ab = 0, letzte = 1;
    for (const [anteil, f] of stufen) {
      const bis = Math.round(stockwerke * anteil);
      const unten = ERDGESCHOSS + ab * STOCK, hoch = (bis - ab) * STOCK;
      kiste(x, unten + hoch / 2, z, b * f, hoch, t * f, farbe, { fest: true, haus: nr, fassade: true });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) kiste(x + sx * b * f / 2, unten + hoch / 2, z + sz * t * f / 2, 0.3, hoch, 0.3, sims, { haus: nr });
      kiste(x, unten + hoch + 0.14, z, b * f + 0.4, 0.28, t * f + 0.4, sims, { haus: nr });
      ab = bis;
      letzte = f;
    }

    const leuchte = (px, py, pz, bb, hh, tt, f) => kachel.neon.push({ x: px, y: py, z: pz, b: bb, h: hh, t: tt, farbe: f, haus: nr });
    if (zone === "mitte" && !riese && zufall() < 0.3) {
      const lang = 3 + zufall() * 6, seite = zufall() < 0.5 ? -1 : 1;
      leuchte(x + seite * (b / 2 - 0.5), 4 + zufall() * 8 + lang / 2, z + vorne * (t / 2 + 0.22), 0.8, lang, 0.14, zieh(REKLAME));
    }
    if (zone === "mitte" && zufall() < 0.18) {
      const f = zieh(REKLAME);
      for (const s of [-1, 1]) {
        leuchte(x, oben - 0.5, z + s * (t * letzte / 2 + 0.06), b * letzte, 0.3, 0.08, f);
        leuchte(x + s * (b * letzte / 2 + 0.06), oben - 0.5, z, 0.08, 0.3, t * letzte, f);
      }
    }

    const w = riese ? 0 : zufall();
    if (w < 0.4) {
      const mast = riese ? 55 : 4 + zufall() * 18;
      if (riese) for (const [f, y] of [[0.3, 4], [0.18, 12], [0.09, 21]]) kiste(x, oben + y, z, b * f, 9, t * f, sims, { haus: nr });
      kiste(x, oben + mast / 2, z, riese ? 0.45 : 0.16, mast, riese ? 0.45 : 0.16, "#b9c0c8", { haus: nr });
      leuchte(x, oben + mast + 0.2, z, 0.5, 0.45, 0.5, "#ff4038");
    } else if (w < 0.65) {
      for (const [f, y] of [[0.5, 0.9], [0.34, 2.3], [0.18, 3.7]]) kiste(x, oben + y, z, b * f * letzte, 1.4, t * f * letzte, sims, { haus: nr });
    } else {
      kiste(x, oben + 0.35, z, b * 0.4, 0.14, t * 0.4, "#34393f", { haus: nr });
      for (const [dx, bb, tt] of [[-0.6, 0.22, 1.5], [0.6, 0.22, 1.5], [0, 1, 0.22]]) kiste(x + dx, oben + 0.44, z, bb, 0.04, tt, "#f2e9c8", { haus: nr });
    }
  }

  function baum(x, z, g) {
    kiste(x, g * 0.55, z, 0.18, g * 1.1, 0.18, "#6b4a2d", fest);
    kachel.kronen.push({ x, y: g * 1.55, z, r: g * 0.7, farbe: zieh(["#3f8f47", "#4fa352", "#347a40", "#69a843"]) });
  }
  function bank(x, z) {
    kiste(x, 0.3, z, 1.3, 0.1, 0.42, HOLZ, fest);
    kiste(x, 0.55, z - 0.18, 1.3, 0.34, 0.07, HOLZ);
  }
  function laterne(x, z) {
    kiste(x, 1.15, z, 0.09, 2.3, 0.09, "#33383f", fest);
    kiste(x, 2.36, z, 0.3, 0.16, 0.3, "#ffe9ac");
  }

  function park(m) {
    kiste(m.x, 0.1, m.z, BLOCK_B - GEHWEG * 2, 0.04, BLOCK_T - GEHWEG * 2, "#5a9c4d");
    kiste(m.x, 0.125, m.z, BLOCK_B - GEHWEG * 2, 0.02, 1.8, "#cdbb94");
    kiste(m.x, 0.125, m.z, 1.8, 0.02, BLOCK_T - GEHWEG * 2, "#cdbb94");
    for (let i = 0; i < 26; i++) {
      const x = m.x + (zufall() - 0.5) * (BLOCK_B - 6), z = m.z + (zufall() - 0.5) * (BLOCK_T - 6);
      if (Math.abs(x - m.x) < 2 || Math.abs(z - m.z) < 2) continue;
      baum(x, z, 1.3 + zufall() * 1.1);
    }
    kiste(m.x, 0.3, m.z, 3.2, 0.4, 3.2, BETON, fest);
    kiste(m.x, 0.52, m.z, 2.7, 0.06, 2.7, "#4aa8d8");
    kiste(m.x, 0.85, m.z, 0.35, 0.7, 0.35, BETON);
    for (const s of [-1, 1]) bank(m.x + s * 4.5, m.z - 1.6);
  }

  function markt(m) {
    kiste(m.x, 0.1, m.z, BLOCK_B - GEHWEG * 2, 0.04, BLOCK_T - GEHWEG * 2, "#c8b79b");
    for (let i = -2; i <= 2; i++) {
      for (const k of [-1, 1]) {
        const x = m.x + i * 4.8, z = m.z + k * 4.5, tuch = zieh(MARKISEN);
        kiste(x, 0.42, z, 2.2, 0.62, 1.1, HOLZ, fest);
        for (const s of [-1, 1]) kiste(x + s, 1, z - k * 0.45, 0.1, 1.9, 0.1, HOLZ);
        kiste(x, 1.98, z, 2.5, 0.1, 1.6, tuch);
        for (let n = 0; n < 5; n++) kiste(x - 0.8 + n * 0.4, 0.84, z, 0.28, 0.2 + zufall() * 0.15, 0.3, zieh(["#e5484d", "#f2b134", "#69a843", "#d9a25a"]));
      }
    }
    bank(m.x, m.z);
  }

  for (let i = 0; i < SPALTEN; i++) {
    for (let k = 0; k < REIHEN; k++) {
      kachel = kacheln[Math.floor(i / JE_KACHEL) * proZeile + Math.floor(k / JE_KACHEL)];
      const m = blockMitte(i, k), zone = zoneVon(i, k);
      bloecke.push({ x: m.x, z: m.z, b: BLOCK_B - 1.3, t: BLOCK_T - 1.3, zone });
      kiste(m.x, 0.055, m.z, BLOCK_B, 0.07, BLOCK_T, zone === "arm" ? "#8f8878" : zone === "mitte" ? "#d2d0cb" : GEHSTEIG);
      for (const [dx, dz] of [[-1, -1], [1, 1]]) {
        const px = m.x + dx * (BLOCK_B / 2 - 0.5), pz = m.z + dz * (BLOCK_T / 2 - 0.5);
        if (zone === "arm" && zufall() < 0.4) kiste(px, 0.7, pz, 0.09, 1.4, 0.09, "#4a3f37", fest);
        else laterne(px, pz);
      }

      const nah = Math.max(0, 1 - Math.hypot((i - KERN.i) / 14, (k - KERN.k) / 14)), weit = kernWeit(i, k);
      const riese = WAHRZEICHEN[`${i},${k}`];
      if (riese) {
        kiste(m.x, 0.1, m.z, BLOCK_B - 2, 0.04, BLOCK_T - 2, "#8d8f96");
        haus(m.x, m.z, BLOCK_B - 13, BLOCK_T - 11, 1, [], nah, zone, weit, riese);
        for (const s of [-1, 1]) for (const u of [-6, 0, 6]) baum(m.x + s * 11.5, m.z + u, 1.5);
        continue;
      }
      if ((i * 5 + k * 3) % 17 === 4 && zone !== "arm") { park(m); continue; }
      if (i === 5 && k === 6 || i === 3 && k === 14 || i === 11 && k === 10) { markt(m); continue; }

      const innenB = BLOCK_B - GEHWEG * 2, innenT = BLOCK_T - GEHWEG * 2;
      if (zone === "mitte" && (i * 7 + k * 11) % 9 < (weit < 0.6 ? 6 : 3)) {
        const b = innenB - 3 - zufall() * 5, t = innenT - 2 - zufall() * 3, vorne = zufall() < 0.5 ? -1 : 1;
        haus(m.x, m.z + vorne * (innenT - t) / 2, b, t, vorne, [-1, 1], nah, zone, weit);
        continue;
      }
      const anzahl = zone === "mitte" ? 2 : zone === "arm" ? 4 : zufall() < 0.3 ? 4 : 3, losB = innenB / anzahl;
      for (let s = 0; s < anzahl; s++) {
        for (const vorne of [-1, 1]) {
          const b = zone === "mitte" ? losB - 1.1 - zufall() * 1.4 : zone === "arm" ? losB - 1.2 - zufall() : losB - 0.5 - zufall() * 1.1;
          const t = zone === "mitte" ? innenT / 2 - 0.7 - zufall() : zone === "arm" ? innenT / 2 - 3.4 - zufall() * 1.6 : innenT / 2 - 1 - zufall() * 2.4;
          const x = m.x - innenB / 2 + losB * (s + 0.5);
          const z = m.z + vorne * (innenT / 2 - t / 2 - (zone === "arm" ? zufall() * 0.9 : 0));
          const aussen = s === 0 ? [-1] : s === anzahl - 1 ? [1] : [];
          haus(x, z, b, t, vorne, aussen, nah, zone, weit);
        }
      }
      if (zufall() < (zone === "vorstadt" ? 0.5 : 0.15)) baum(m.x + (zufall() - 0.5) * innenB * 0.8, m.z + (zufall() - 0.5) * 0.6, 1.1 + zufall() * 0.5);
    }
  }

  const strich = (x, z, b, t) => kiste(x, 0.052, z, b, 0.01, t, "#e8e4d4");
  for (let i = 0; i < SPALTEN; i++) {
    for (let k = 0; k < REIHEN; k++) {
      kachel = kacheln[Math.floor(i / JE_KACHEL) * proZeile + Math.floor(k / JE_KACHEL)];
      const m = blockMitte(i, k);
      const links = m.x - BLOCK_B / 2 - STRASSE / 2, oben = m.z - BLOCK_T / 2 - STRASSE / 2;
      for (let z = m.z - BLOCK_T / 2 + 3; z < m.z + BLOCK_T / 2 - 2; z += 3.6) strich(links, z, 0.16, 1.5);
      for (let x = m.x - BLOCK_B / 2 + 3; x < m.x + BLOCK_B / 2 - 2; x += 3.6) strich(x, oben, 1.5, 0.16);
      for (let u = -2.8; u <= 2.9; u += 0.8) strich(links + u, m.z - BLOCK_T / 2 + 0.9, 0.4, 1.2);
    }
  }

  return { kacheln, haeuser, bloecke, schilder };
}
