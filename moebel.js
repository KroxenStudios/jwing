const HOLZ = "#8a6440", HELLHOLZ = "#c49a6c", METALL = "#7d858e", SCHWARZ = "#22252a", WEISS = "#ece9e2";
const BUNT = ["#d6463c", "#2f7fc1", "#3f9b5b", "#e0952e", "#8d5bb5", "#e8d34a"];
const STOFF = ["#4f6d8f", "#a8524a", "#5f7d58", "#6d6478", "#c08a3e"];
const GEBAECK = ["#d9a25a", "#b87732", "#e8c27e", "#8c4a2a"];
const FUNDQUOTE = { arm: 0.1, vorstadt: 0.3, mitte: 0.75 };

export function moebliere(haus) {
  let s = haus.saat % 2147483646 || 7;
  const zufall = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const eins = l => l[Math.floor(zufall() * l.length)];
  const teile = [];
  const weit = haus.b - 0.4, tief = haus.t - 0.4;
  const rand = weit / 2, hinten = tief - 0.3;
  const welt = (u, d) => ({ x: haus.x + u, z: haus.z + haus.vorne * (tief / 2 - d) });
  let theke = null;

  const klotz = (u, y, d, b, h, t, farbe, fest = false) => teile.push({ ...welt(u, d), y: y + 0.12, b, h, t, farbe, fest });
  const steht = (u, d, b, h, t, farbe, fest = true) => klotz(u, h / 2, d, b, h, t, farbe, fest);

  function tisch(u, d, b = 0.8, t = 0.55, farbe = HELLHOLZ) {
    klotz(u, 0.42, d, b, 0.05, t, farbe);
    steht(u, d, 0.1, 0.4, 0.1, METALL);
  }
  function stuhl(u, d, lehne, farbe) {
    steht(u, d, 0.27, 0.26, 0.27, farbe, false);
    klotz(u, 0.44, d + lehne * 0.12, 0.27, 0.36, 0.05, farbe);
  }
  function pflanze(u, d) {
    steht(u, d, 0.28, 0.26, 0.28, "#a4533d");
    klotz(u, 0.46, d, 0.4, 0.4, 0.4, "#3f8f47");
    klotz(u, 0.74, d, 0.24, 0.22, 0.24, "#4fa352");
  }
  function regal(u, d, lang, ware) {
    const zur = u > 0 ? -0.16 : 0.16;
    steht(u, d, 0.28, 1.15, lang, HOLZ);
    for (const y of [0.3, 0.65, 1]) {
      for (let w = -lang / 2 + 0.16; w < lang / 2 - 0.1; w += 0.22 + zufall() * 0.18) klotz(u + zur, y, d + w, 0.09, 0.11 + zufall() * 0.12, 0.15, eins(ware));
    }
  }
  function tresen(farbe, auslage) {
    const d = hinten - 0.95, lang = Math.min(2.8, weit - 2);
    steht(0, d, lang, 0.55, 0.42, farbe);
    klotz(0, 0.575, d, lang + 0.1, 0.05, 0.5, WEISS);
    klotz(-lang / 2 + 0.3, 0.7, d, 0.32, 0.2, 0.24, SCHWARZ);
    for (let x = -lang / 2 + 0.75; auslage && x < lang / 2 - 0.15; x += 0.27) klotz(x, 0.67, d, 0.17, 0.1 + zufall() * 0.1, 0.17, eins(auslage));
    theke = { kunde: welt(0, d - 0.65), verkaeufer: welt(0.15, d + 0.55), blick: haus.vorne > 0 ? Math.PI : 0 };
  }

  const art = {
    laden() {
      for (const k of [-1, 1]) regal(k * (rand - 0.16), tief * 0.45, tief * 0.55, BUNT);
      if (weit > 5) {
        steht(1.55, tief * 0.38, 0.45, 0.6, 1.4, METALL);
        for (let i = 0; i < 4; i++) klotz(1.55, 0.72, tief * 0.38 - 0.5 + i * 0.33, 0.22, 0.2, 0.22, eins(BUNT));
      }
      tresen(HOLZ, BUNT);
      regal(rand - 0.16, hinten - 0.5, 0.8, BUNT);
    },
    kiosk() {
      tresen("#35618f", BUNT);
      for (let i = 0; i < 9; i++) klotz(-1.3 + i * 0.32, 0.9 + (i % 3) * 0.24, hinten + 0.1, 0.2, 0.16, 0.12, eins(BUNT));
      for (let i = 0; i < 3; i++) steht(rand - 0.35, 0.9 + i * 0.5, 0.42, 0.34 + i * 0.1, 0.42, eins(BUNT));
      steht(-rand + 0.3, tief * 0.4, 0.45, 1.25, 0.8, "#cfe6f2");
    },
    cafe() {
      for (const k of [-1, 1]) {
        for (let d = 0.9; d < hinten - 2; d += 1.5) {
          const u = k * (rand - 0.85), sitz = eins(STOFF);
          tisch(u, d, 0.55, 0.55, WEISS);
          klotz(u + 0.1, 0.5, d, 0.08, 0.1, 0.08, eins(BUNT));
          stuhl(u, d - 0.48, -1, sitz);
          stuhl(u, d + 0.48, 1, sitz);
        }
      }
      tresen("#6b4a2d", [WEISS, WEISS, "#d9a25a"]);
      klotz(0, 1.3, hinten + 0.18, 2, 0.5, 0.06, "#2e3a34");
      pflanze(rand - 0.28, hinten);
    },
    baecker() {
      for (const k of [-1, 1]) {
        steht(k * (rand - 0.2), tief * 0.42, 0.36, 0.95, 2.2, HOLZ);
        for (const y of [0.42, 0.75, 1.06]) for (let i = 0; i < 5; i++) klotz(k * (rand - 0.36), y, tief * 0.42 - 0.85 + i * 0.42, 0.18, 0.12, 0.28, eins(GEBAECK));
      }
      tresen(WEISS, GEBAECK);
      steht(-rand + 0.7, hinten, 1.2, 1.25, 0.5, METALL);
      klotz(-rand + 0.7, 0.6, hinten - 0.27, 0.7, 0.38, 0.03, "#ff8a2a");
      for (let i = 0; i < 3; i++) steht(rand - 0.3 - i * 0.42, hinten, 0.36, 0.28 + zufall() * 0.25, 0.36, "#e6dcc4");
    },
    werkstatt() {
      steht(-rand + 0.28, tief * 0.45, 0.5, 0.52, 2.4, METALL);
      for (let i = 0; i < 7; i++) klotz(-rand + 0.05, 0.9 + (i % 3) * 0.2, tief * 0.3 + i * 0.3, 0.05, 0.07 + zufall() * 0.18, 0.16, eins([SCHWARZ, "#d6463c", "#c9ccd1"]));
      for (const [d, hoch] of [[0.8, 4], [1.45, 3], [2.1, 2]]) {
        for (let i = 0; i < hoch; i++) klotz(rand - 0.4, 0.09 + i * 0.18, d, 0.52, 0.15, 0.52, SCHWARZ, i === 0);
      }
      tresen("#d6463c");
      for (let i = 0; i < 3; i++) steht(rand - 0.3 - i * 0.45, hinten, 0.36, 0.52, 0.36, eins(["#2f7fc1", "#3f9b5b", "#e8d34a"]));
      for (let i = 0; i < 7; i++) klotz((zufall() - 0.5) * weit * 0.6, 0.03, 0.8 + zufall() * 2.4, 0.07 + zufall() * 0.18, 0.04, 0.06, eins([METALL, SCHWARZ]));
    },
    wohnung() {
      const sofa = eins(STOFF), l = zufall() < 0.5 ? -1 : 1;
      const wo = Math.min(1.7, tief * 0.28);
      steht(l * (rand - 0.34), wo, 0.55, 0.28, 1.5, sofa);
      klotz(l * (rand - 0.12), 0.48, wo, 0.15, 0.42, 1.5, sofa);
      klotz(l * (rand - 1.25), 0.015, wo, 1.4, 0.025, 1.8, eins(STOFF));
      tisch(l * (rand - 1.15), wo, 0.45, 0.8, HOLZ);
      if (weit > 5.2) {
        steht(l * (rand - 2.3), wo, 0.22, 0.28, 1.1, SCHWARZ);
        klotz(l * (rand - 2.3), 0.58, wo, 0.05, 0.5, 0.95, "#11151b");
      }
      const bett = -l * (rand - 0.7);
      steht(bett, hinten - 0.5, 1.15, 0.26, 1.1, HOLZ);
      klotz(bett, 0.34, hinten - 0.55, 1.05, 0.1, 0.92, WEISS);
      klotz(bett, 0.42, hinten - 0.18, 0.55, 0.09, 0.25, eins(BUNT));
      steht(l * (rand - 1), hinten + 0.02, 1.7, 0.5, 0.36, WEISS);
      klotz(l * (rand - 1.4), 0.53, hinten + 0.02, 0.35, 0.03, 0.25, SCHWARZ);
      klotz(l * (rand - 1), 1.15, hinten + 0.1, 1.7, 0.38, 0.2, HELLHOLZ);
      regal(-l * (rand - 0.16), tief * 0.32, 1, STOFF);
      if (tief > 6) {
        const essen = -l * 0.9, d = tief * 0.52;
        tisch(essen, d, 0.9, 0.6);
        for (const k of [-1, 1]) stuhl(essen, d + k * 0.52, k, HOLZ);
      }
      if (zufall() < 0.7) pflanze(l * (rand - 0.3), 0.45);
      klotz(-l * 0.9, 1.15, hinten + 0.2, 0.7, 0.46, 0.04, eins(BUNT));
    },
    buero() {
      for (const k of [-1, 1]) {
        for (let d = 1.2; d < hinten - 1.2; d += 1.7) {
          const u = k * (rand - 0.75);
          tisch(u, d, 1.05, 0.55, WEISS);
          klotz(u, 0.62, d + 0.14, 0.42, 0.27, 0.04, SCHWARZ);
          klotz(u, 0.46, d - 0.08, 0.32, 0.02, 0.12, METALL);
          if (zufall() < 0.7) klotz(u + 0.36, 0.5, d, 0.08, 0.11, 0.08, eins(BUNT));
          stuhl(u, d - 0.5, -1, SCHWARZ);
        }
      }
      for (let i = 0; i < 4; i++) steht(-0.9 + i * 0.52, hinten + 0.05, 0.46, 0.75 + (i % 2) * 0.28, 0.34, METALL);
      pflanze(-rand + 0.3, hinten);
    }
  };
  art[haus.art]();
  for (const k of [-1, 1]) klotz(k * (rand - 0.07), 1.55, tief * 0.55, 0.1, 0.14, 0.5, "#fff2c4");
  const muenze = !theke && zufall() < (FUNDQUOTE[haus.zone] ?? 0.3) ? welt((zufall() - 0.5) * 1.2, tief * (0.3 + zufall() * 0.4)) : null;
  return { teile, theke, muenze };
}
