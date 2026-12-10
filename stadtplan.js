const SPALTEN = 14, REIHEN = 14;
export const BLOCK_B = 30, BLOCK_T = 26, STRASSE = 8;
export const SCHRITT_X = BLOCK_B + STRASSE, SCHRITT_Z = BLOCK_T + STRASSE;
const GEHWEG = 1.8, JE_KACHEL = 2;
export const ERDGESCHOSS = 1.9;
const STOCK = 1.55;

const breite = SPALTEN * SCHRITT_X + STRASSE, tiefe = REIHEN * SCHRITT_Z + STRASSE;
export const STADT = { x0: 950, z0: -662, breite, tiefe, y: 18, spalten: SPALTEN, reihen: REIHEN, zufahrtZ: -662 + 7 * SCHRITT_Z + STRASSE / 2 };

const PUTZ = ["#d9c7a7", "#c4786a", "#8fa8b8", "#b7b2a8", "#e0d3b8", "#8e9f86", "#a58a74", "#d2ab62", "#a79bb3", "#e8e2d6", "#7d93a8", "#cf9a7e"];
const MARKISEN = ["#d6463c", "#2f7fc1", "#3f9b5b", "#e0952e", "#8d5bb5"];
const ZIEGEL = ["#9c4a3a", "#6e4038", "#4d5563", "#7a5a3c"];
const DACH = "#4a4d55", HOLZ = "#8a6440", BETON = "#a9aaa6", GEHSTEIG = "#bcb9b0", RAHMEN = "#ece8dd";
const GEWERBE = { laden: 4, cafe: 3, baecker: 3, werkstatt: 2, kiosk: 3 };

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
        b: JE_KACHEL * SCHRITT_X, t: JE_KACHEL * SCHRITT_Z, kisten: [], glas: [], kronen: []
      });
    }
  }

  let kachel = kacheln[0];
  const kiste = (x, y, z, b, h, t, farbe, extra) => {
    const k = { x, y, z, b, h, t, farbe, ...extra };
    kachel.kisten.push(k);
    return k;
  };
  const fest = { fest: true };
  const scheibe = (x, y, z, b, h, t, haus) => kachel.glas.push({ x, y, z, b, h, t, an: zufall() < 0.5, haus });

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
    kiste(px, y, pz, quer ? breit + 0.14 : 0.23, hoch + 0.14, quer ? 0.23 : breit + 0.14, RAHMEN);
    scheibe(px, y, pz, quer ? breit : 0.27, hoch, quer ? 0.27 : breit);
  }

  function satteldach(h, ab, nr) {
    const farbe = zieh(ZIEGEL), halb = h.t / 2 + 0.25, steig = 0.62;
    const lang = halb / Math.cos(steig), kamm = halb * Math.tan(steig);
    for (const s of [-1, 1]) kiste(h.x, ab + kamm / 2, h.z + s * halb / 2, h.b + 0.35, 0.16, lang + 0.1, farbe, { kipp: s * steig, haus: nr });
    kiste(h.x, ab, h.z, h.b - 0.04, kamm - 0.06, halb * 2 - 0.12, h.farbe, { haus: nr, giebel: true });
    if (zufall() < 0.6) kiste(h.x + h.b * 0.28, ab + kamm * 0.85, h.z - h.t * 0.14, 0.45, 0.9, 0.45, "#7c453b", { haus: nr });
  }

  function haus(x, z, b, t, vorne, aussen, stadtNah) {
    const nr = haeuser.length;
    const art = zufall() < 0.2 ? zieh(gewerbeTopf) : zufall() < 0.12 ? "buero" : "wohnung";
    const laden = art in GEWERBE;
    const stockwerke = Math.floor(zufall() * zufall() * (1.5 + stadtNah * stadtNah * 8)) + (stadtNah > 0.4 ? 1 : 0);
    const tuer = art === "werkstatt" ? { b: 3.4, h: 1.7 } : laden ? { b: 1.7, h: 1.6 } : { b: 1.05, h: 1.55 };
    const h = { x, z, b, t, vorne, art, tuer, hoch: ERDGESCHOSS, farbe: zieh(PUTZ), kachel: kacheln.indexOf(kachel), saat: 1 + Math.floor(zufall() * 2e9) };
    haeuser.push(h);

    wand(h, "z", vorne, tuer);
    wand(h, "z", -vorne);
    wand(h, "x", -1);
    wand(h, "x", 1);
    kiste(x, 0.1, z, b - 0.3, 0.04, t - 0.3, laden ? "#d3bd98" : zieh(["#b98d62", "#c9b291", "#9d8f80"]));
    kiste(x, 0.06, z + vorne * (t / 2 + 0.22), tuer.b + 0.35, 0.09, 0.45, BETON);

    const rest = (b - tuer.b) / 2;
    if (rest > 1) for (const k of [-1, 1]) ladenfenster(h, "z", vorne, k * (tuer.b + rest) / 2, laden ? 0.92 : 1.05, rest - 0.55, laden ? 1.05 : 0.75);
    for (const s of aussen) ladenfenster(h, "x", s, 0, 1.05, Math.min(2.4, t * 0.34), 0.75);
    ladenfenster(h, "z", -vorne, b * 0.2, 1.1, 1.1, 0.7);

    const oben = ERDGESCHOSS + stockwerke * STOCK;
    const spitz = stockwerke < 3 && !laden && zufall() < 0.65 - stadtNah * 0.4;
    if (stockwerke) kiste(x, (oben + ERDGESCHOSS) / 2, z, b, oben - ERDGESCHOSS, t, h.farbe, { fest: true, haus: nr });
    for (let s = 0; s < stockwerke; s++) {
      const y = ERDGESCHOSS + s * STOCK + 0.8;
      const spalten = Math.max(2, Math.floor((b - 0.6) / 1.55));
      for (let i = 0; i < spalten; i++) {
        const u = (i - (spalten - 1) / 2) * (b / spalten);
        scheibe(x + u, y, z + vorne * (t / 2 + 0.012), 0.72, 0.8, 0.03, nr);
        if ((i + s) % 2 === 0) scheibe(x + u, y, z - vorne * (t / 2 + 0.012), 0.72, 0.8, 0.03, nr);
      }
      for (const seite of aussen) for (const u of [-t * 0.24, t * 0.24]) scheibe(x + seite * (b / 2 + 0.012), y, z + u, 0.03, 0.8, 0.72, nr);
      if (!laden && zufall() < 0.18) {
        kiste(x, y - 0.5, z + vorne * (t / 2 + 0.28), b * 0.55, 0.1, 0.56, BETON, { haus: nr });
        kiste(x, y - 0.22, z + vorne * (t / 2 + 0.53), b * 0.55, 0.46, 0.05, "#3d434c", { haus: nr });
      }
    }
    if (spitz) satteldach(h, oben, nr);
    else {
      kiste(x, oben + 0.08, z, b + 0.2, 0.16, t + 0.2, DACH, { fest: true, haus: nr });
      if (zufall() < 0.45) kiste(x + (zufall() - 0.5) * b * 0.5, oben + 0.45, z + (zufall() - 0.5) * t * 0.5, 1 + zufall(), 0.6, 0.9, BETON, { haus: nr });
    }

    if (laden) {
      const markise = zieh(MARKISEN), breit = Math.min(b - 0.4, tuer.b + 2.2), streifen = Math.round(breit / 0.45);
      for (let i = 0; i < streifen; i++) kiste(x + (i - (streifen - 1) / 2) * (breit / streifen), 1.72, z + vorne * (t / 2 + 0.34), breit / streifen, 0.08, 0.72, i % 2 ? markise : RAHMEN);
      schilder.push({ x, y: 2.25, z: z + vorne * (t / 2 + 0.3), art, kachel: h.kachel });
    } else {
      if (zufall() < 0.5) kiste(x + (tuer.b / 2 + 0.2), 1.35, z + vorne * (t / 2 + 0.06), 0.12, 0.2, 0.12, "#ffe29a");
      if (zufall() < 0.35) {
        const px = x - tuer.b / 2 - 0.45, pz = z + vorne * (t / 2 + 0.3);
        kiste(px, 0.2, pz, 0.7, 0.26, 0.32, HOLZ);
        kiste(px, 0.42, pz, 0.6, 0.2, 0.26, zieh(["#4fa352", "#d95b7b", "#e8c13d"]));
      }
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

  const halbB = (SPALTEN - 1) / 2, halbT = (REIHEN - 1) / 2;
  for (let i = 0; i < SPALTEN; i++) {
    for (let k = 0; k < REIHEN; k++) {
      kachel = kacheln[Math.floor(i / JE_KACHEL) * proZeile + Math.floor(k / JE_KACHEL)];
      const m = blockMitte(i, k);
      bloecke.push({ x: m.x, z: m.z, b: BLOCK_B - 1.3, t: BLOCK_T - 1.3 });
      kiste(m.x, 0.055, m.z, BLOCK_B, 0.07, BLOCK_T, GEHSTEIG);
      for (const [dx, dz] of [[-1, -1], [1, 1]]) laterne(m.x + dx * (BLOCK_B / 2 - 0.5), m.z + dz * (BLOCK_T / 2 - 0.5));

      const nah = Math.max(0, 1 - Math.hypot((i - halbB) / halbB, (k - halbT) / halbT));
      if ((i * 5 + k * 3) % 17 === 4) { park(m); continue; }
      if (i === 6 && k === 6 || i === 3 && k === 10) { markt(m); continue; }

      const innenB = BLOCK_B - GEHWEG * 2, innenT = BLOCK_T - GEHWEG * 2;
      const anzahl = zufall() < 0.3 ? 4 : 3, losB = innenB / anzahl;
      for (let s = 0; s < anzahl; s++) {
        for (const vorne of [-1, 1]) {
          const b = losB - 0.5 - zufall() * 1.1, t = innenT / 2 - 1 - zufall() * 2.4;
          const x = m.x - innenB / 2 + losB * (s + 0.5);
          const z = m.z + vorne * (innenT / 2 - t / 2);
          const aussen = s === 0 ? [-1] : s === anzahl - 1 ? [1] : [];
          haus(x, z, b, t, vorne, aussen, nah);
        }
      }
      if (zufall() < 0.5) baum(m.x + (zufall() - 0.5) * innenB * 0.8, m.z + (zufall() - 0.5) * 0.6, 1.1 + zufall() * 0.5);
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
