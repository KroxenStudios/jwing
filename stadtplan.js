const SPALTEN = 5, REIHEN = 6;
const BLOCK_B = 36, BLOCK_T = 32, STRASSE = 11, GEHWEG = 3;
const SCHRITT_X = BLOCK_B + STRASSE, SCHRITT_Z = BLOCK_T + STRASSE;

export const STADT = { x0: -372, z0: -362, breite: SPALTEN * SCHRITT_X + STRASSE, tiefe: REIHEN * SCHRITT_Z + STRASSE };

const FASSADEN = ["#d9c7a7", "#c4786a", "#8fa8b8", "#b7b2a8", "#e0d3b8", "#7f8f78", "#a58a74", "#c9a45c", "#9a8fa6"];
const MARKISEN = ["#d6463c", "#2f7fc1", "#3f9b5b", "#e0952e"];
const SOCKEL = "#5d6066", DACH = "#4a4d55", HOLZ = "#8a6440", BETON = "#a9aaa6";

function wuerfler(saat) {
  let s = saat;
  return () => ((s = (s * 48271) % 2147483647) / 2147483647);
}

export function planeStadt(saat = 7341) {
  const zufall = wuerfler(saat);
  const aus = { kisten: [], fenster: [], daecher: [], runden: [], schilder: [] };
  const zieh = liste => liste[Math.floor(zufall() * liste.length)];
  const kiste = (x, y, z, b, h, t, farbe, fest = true, ziel = aus.kisten) => ziel.push({ x, y, z, b, h, t, farbe, fest });
  const deko = (x, y, z, b, h, t, farbe) => kiste(x, y, z, b, h, t, farbe, false);

  function fensterReihen(x, z, b, t, ab, hoch) {
    for (let y = ab; y < hoch - 1; y += 3) {
      for (const seite of [-1, 1]) {
        for (let u = -b / 2 + 1.6; u <= b / 2 - 1.4; u += 2.6) aus.fenster.push({ x: x + u, y, z: z + seite * (t / 2 + 0.03), b: 1.3, h: 1.5, t: 0.06, an: zufall() < 0.45 });
        for (let u = -t / 2 + 1.6; u <= t / 2 - 1.4; u += 2.6) aus.fenster.push({ x: x + seite * (b / 2 + 0.03), y, z: z + u, b: 0.06, h: 1.5, t: 1.3, an: zufall() < 0.45 });
      }
    }
  }

  function turm(x, z, b, t, vorne) {
    const etagen = 2 + Math.floor(zufall() * zufall() * 7);
    const hoch = etagen * 3 + 0.6, farbe = zieh(FASSADEN);
    kiste(x, hoch / 2, z, b, hoch, t, farbe);
    deko(x, 0.45, z, b + 0.12, 0.9, t + 0.12, SOCKEL);
    deko(x, hoch + 0.2, z, b + 0.5, 0.4, t + 0.5, DACH);
    if (zufall() < 0.6) deko(x + (zufall() - 0.5) * b * 0.4, hoch + 1.1, z, 2.4, 1.4, 2, BETON);
    deko(x, 1.2, z + vorne * (t / 2 + 0.06), 1.6, 2.4, 0.1, "#3d3029");
    fensterReihen(x, z, b, t, 4.2, hoch);
  }

  function huelle(x, z, b, t, hoch, farbe, loecher) {
    const dick = 0.4;
    for (const [achse, seite] of [["z", -1], ["z", 1], ["x", -1], ["x", 1]]) {
      const lang = achse === "z" ? b : t - dick * 2;
      const loch = loecher.find(l => l.achse === achse && l.seite === seite);
      const stueck = (u, breit, y, h) => achse === "z"
        ? kiste(x + u, y, z + seite * (t - dick) / 2, breit, h, dick, farbe)
        : kiste(x + seite * (b - dick) / 2, y, z + u, dick, h, breit, farbe);
      if (!loch) { stueck(0, lang, hoch / 2, hoch); continue; }
      const rest = (lang - loch.breit) / 2;
      for (const k of [-1, 1]) stueck(k * (loch.breit + rest) / 2, rest, hoch / 2, hoch);
      stueck(0, loch.breit, (hoch + loch.hoch) / 2, hoch - loch.hoch);
    }
  }

  function laden(x, z, b, t, vorne) {
    const farbe = zieh(FASSADEN), markise = zieh(MARKISEN), hoch = 4.6;
    huelle(x, z, b, t, hoch, farbe, [{ achse: "z", seite: vorne, breit: 4.4, hoch: 3.3 }]);
    deko(x, 0.05, z, b - 0.5, 0.06, t - 0.5, "#c9b291");
    deko(x, 3.55, z + vorne * (t / 2 + 0.55), 6.4, 0.16, 1.3, markise);
    kiste(x - b * 0.22, 0.55, z - vorne * (t / 2 - 2.4), 4, 1.1, 0.8, HOLZ);
    for (const k of [-1, 1]) kiste(x + k * (b / 2 - 0.9), 1.1, z - vorne * 1.2, 0.7, 2.2, t * 0.45, HOLZ);
    for (let i = 0; i < 5; i++) deko(x + (i % 2 ? 1 : -1) * (b / 2 - 0.9), 2.35, z - vorne * 1.2 + (i - 2) * 0.9, 0.5, 0.3, 0.5, zieh(MARKISEN));
    const dach = { x, z, b, t, teile: [] };
    kiste(x, hoch + 0.15, z, b + 0.3, 0.3, t + 0.3, DACH, true, dach.teile);
    aus.daecher.push(dach);
    aus.schilder.push({ x, y: hoch + 1.1, z: z + vorne * (t / 2), art: zieh(["laden", "cafe", "baecker", "werkstatt"]) });
  }

  function halle(x, z, b, t) {
    const hoch = 6;
    huelle(x, z, b, t, hoch, "#8d959c", [-1, 1].map(seite => ({ achse: "z", seite, breit: 8, hoch: 4.8 })));
    for (const [kx, kz, g] of [[-1, -1, 1.4], [-1, 0.3, 1], [1, 0.8, 1.6]]) kiste(x + kx * (b / 2 - 1.4), g / 2, z + kz * (t / 2 - 2), g, g, g, HOLZ);
    const dach = { x, z, b, t, teile: [] };
    kiste(x, hoch + 0.15, z, b + 0.3, 0.3, t + 0.3, "#6c737a", true, dach.teile);
    aus.daecher.push(dach);
  }

  function parkhaus(mx, mz) {
    const b = BLOCK_B - GEHWEG * 2, t = BLOCK_T - GEHWEG * 2, deck = 4.2;
    const rampenB = 6, lauf = t - 3;
    const flaeche = b - rampenB;
    kiste(mx - rampenB / 2, deck - 0.2, mz, flaeche, 0.4, t, BETON);
    for (const px of [-1, 0, 1]) for (const pz of [-1, 1]) kiste(mx - rampenB / 2 + px * (flaeche / 2 - 0.5), (deck - 0.4) / 2, mz + pz * (t / 2 - 0.5), 0.7, deck - 0.4, 0.7, SOCKEL);
    const winkel = Math.atan2(deck, lauf), lang = Math.hypot(deck, lauf);
    aus.kisten.push({ x: mx + b / 2 - rampenB / 2, y: deck / 2 - 0.19, z: mz + 1.5, b: rampenB, h: 0.4, t: lang, farbe: "#8f9094", fest: true, kipp: winkel });
    kiste(mx + b / 2 - rampenB / 2, deck - 0.2, mz - t / 2 + 1.5, rampenB, 0.4, 3, BETON);
    kiste(mx - b / 2 + 0.2, deck + 0.35, mz, 0.4, 0.7, t, "#d6a52c");
    kiste(mx - rampenB / 2, deck + 0.35, mz + t / 2 - 0.2, flaeche, 0.7, 0.4, "#d6a52c");
    aus.schilder.push({ x: mx - b / 4, y: deck + 2.2, z: mz + t / 2, art: "parken" });
  }

  function park(mx, mz) {
    deko(mx, 0.06, mz, BLOCK_B - GEHWEG * 2, 0.06, BLOCK_T - GEHWEG * 2, "#5a9c4d");
    for (let i = 0; i < 14; i++) {
      const x = mx + (zufall() - 0.5) * (BLOCK_B - 10), z = mz + (zufall() - 0.5) * (BLOCK_T - 10);
      if (Math.hypot(x - mx, z - mz) < 4) continue;
      const g = 0.8 + zufall() * 0.7;
      kiste(x, g * 1.1, z, 0.35, g * 2.2, 0.35, "#6b4a2d");
      aus.runden.push({ x, y: g * 3, z, r: g * 1.4, farbe: zieh(["#3f8f47", "#4fa352", "#347a40"]) });
    }
    kiste(mx, 0.35, mz, 5, 0.7, 5, BETON);
    deko(mx, 0.75, mz, 4.2, 0.12, 4.2, "#4aa8d8");
  }

  const { x0, z0 } = STADT;
  const bloecke = [];
  for (let i = 0; i < SPALTEN; i++) {
    for (let k = 0; k < REIHEN; k++) {
      const mx = x0 + STRASSE + BLOCK_B / 2 + i * SCHRITT_X;
      const mz = z0 + STRASSE + BLOCK_T / 2 + k * SCHRITT_Z;
      bloecke.push({ x: mx, z: mz, b: BLOCK_B - GEHWEG, t: BLOCK_T - GEHWEG });
      deko(mx, 0.025, mz, BLOCK_B, 0.05, BLOCK_T, "#b9b6ae");
      if (i === 2 && k === 3) { park(mx, mz); continue; }
      if (i === 4 && k === 4) { parkhaus(mx, mz); continue; }
      const lotB = (BLOCK_B - GEHWEG * 2) / 2, lotT = (BLOCK_T - GEHWEG * 2) / 2;
      const hallenReihe = i === 0 && k % 2 === 0;
      if (hallenReihe) {
        halle(mx - lotB / 2, mz, lotB - 1.2, lotT * 2 - 1);
        for (const vorne of [-1, 1]) turm(mx + lotB / 2, mz + vorne * lotT / 2, lotB - 1.6, lotT - 1.4, vorne);
        continue;
      }
      const offen = Math.floor(zufall() * 4);
      let nr = 0;
      for (const sx of [-1, 1]) {
        for (const vorne of [-1, 1]) {
          const bauen = nr === offen || zufall() < 0.14 ? laden : turm;
          bauen(mx + sx * lotB / 2, mz + vorne * lotT / 2, lotB - 1.4, lotT - 1.6, vorne);
          nr++;
        }
      }
    }
  }

  const strich = (x, z, b, t) => deko(x, 0.02, z, b, 0.02, t, "#e8e4d4");
  for (let i = 0; i <= SPALTEN; i++) {
    const x = x0 + STRASSE / 2 + i * SCHRITT_X;
    for (let k = 0; k < REIHEN; k++) {
      const oben = z0 + STRASSE + k * SCHRITT_Z;
      for (let z = oben + 3.5; z < oben + BLOCK_T - 2; z += 5) strich(x, z, 0.25, 2.4);
      for (let u = -3.6; u <= 3.7; u += 1.2) strich(x + u, oben + 0.9, 0.6, 1.6);
    }
  }
  for (let k = 0; k <= REIHEN; k++) {
    const z = z0 + STRASSE / 2 + k * SCHRITT_Z;
    for (let i = 0; i < SPALTEN; i++) {
      const links = x0 + STRASSE + i * SCHRITT_X;
      for (let x = links + 3.5; x < links + BLOCK_B - 2; x += 5) strich(x, z, 2.4, 0.25);
    }
  }
  aus.bloecke = bloecke;
  return aus;
}
