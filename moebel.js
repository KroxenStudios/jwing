const HOLZ = "#8a6440", HELLHOLZ = "#c49a6c", METALL = "#7d858e", SCHWARZ = "#22252a", WEISS = "#ece9e2";
const BUNT = ["#d6463c", "#2f7fc1", "#3f9b5b", "#e0952e", "#8d5bb5", "#e8d34a"];
const STOFF = ["#4f6d8f", "#a8524a", "#5f7d58", "#6d6478", "#c08a3e"];

export function moebliere(raum) {
  let s = raum.saat;
  const zufall = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const eins = l => l[Math.floor(zufall() * l.length)];
  const teile = [];
  const innenB = raum.b - 0.8, innenT = raum.t - 0.8;
  const rand = innenB / 2;

  const klotz = (u, y, d, b, h, t, farbe, fest = false) =>
    teile.push({ x: raum.x + u, y, z: raum.z + raum.vorne * (innenT / 2 - d), b, h, t, farbe, fest });
  const steht = (u, d, b, h, t, farbe, fest = true) => klotz(u, h / 2 + 0.08, d, b, h, t, farbe, fest);

  function tisch(u, d, b = 1.5, t = 1, farbe = HELLHOLZ) {
    klotz(u, 0.78, d, b, 0.08, t, farbe);
    steht(u, d, 0.16, 0.7, 0.16, METALL);
  }
  function stuhl(u, d, lehne, farbe) {
    steht(u, d, 0.46, 0.48, 0.46, farbe, false);
    klotz(u, 0.84, d + lehne * 0.2, 0.46, 0.6, 0.08, farbe);
  }
  function pflanze(u, d) {
    steht(u, d, 0.5, 0.5, 0.5, "#a4533d");
    klotz(u, 0.95, d, 0.75, 0.75, 0.75, "#3f8f47");
    klotz(u, 1.45, d, 0.45, 0.4, 0.45, "#4fa352");
  }
  function regal(u, d, tief, ware) {
    steht(u, d, 0.55, 2.05, tief, HOLZ);
    const zur = u > 0 ? -0.3 : 0.3;
    for (const y of [0.55, 1.15, 1.75]) {
      for (let w = -tief / 2 + 0.3; w < tief / 2 - 0.2; w += 0.42 + zufall() * 0.3) {
        klotz(u + zur, y, d + w, 0.14, 0.2 + zufall() * 0.2, 0.3, eins(ware));
      }
    }
  }
  function lampe(u, d) {
    klotz(u, 3.35, d, 1.1, 0.08, 0.35, "#fff2c4");
  }
  function bild(u, d) {
    klotz(u, 2, d, 1.2, 0.8, 0.06, SCHWARZ);
    klotz(u, 2, d - 0.04, 1.04, 0.64, 0.04, eins(BUNT));
  }

  const hinten = innenT - 0.5;
  const art = {
    laden() {
      for (const k of [-1, 1]) {
        regal(k * (rand - 0.32), innenT * 0.55, innenT * 0.6, BUNT);
        steht(k * 3.1, innenT * 0.6, 0.9, 1.1, 3.2, METALL);
        for (let i = 0; i < 6; i++) klotz(k * 3.1 + (i % 2 ? 0.2 : -0.2), 1.35, innenT * 0.6 - 1.2 + i * 0.46, 0.34, 0.3, 0.34, eins(BUNT));
      }
      steht(-1.2, hinten - 1.1, 3.4, 1.05, 0.7, HOLZ);
      klotz(-2.1, 1.3, hinten - 1.1, 0.55, 0.34, 0.4, SCHWARZ);
      steht(3.2, hinten, 2.8, 1.9, 0.6, WEISS);
    },
    cafe() {
      for (const k of [-1, 1]) {
        for (const d of [2.2, 5.2]) {
          const u = k * (rand - 1.9);
          tisch(u, d, 1, 1, WEISS);
          klotz(u + 0.2, 0.91, d - 0.1, 0.14, 0.18, 0.14, eins(BUNT));
          const sitz = eins(STOFF);
          stuhl(u, d - 0.9, -1, sitz);
          stuhl(u, d + 0.9, 1, sitz);
        }
      }
      steht(0, hinten - 1.2, 5.5, 1.1, 0.8, "#6b4a2d");
      klotz(-1.7, 1.45, hinten - 1.2, 0.8, 0.6, 0.55, METALL);
      for (let i = 0; i < 4; i++) klotz(0.2 + i * 0.5, 1.29, hinten - 1.2, 0.18, 0.2, 0.18, WEISS);
      klotz(0, 2.4, hinten + 0.3, 4.6, 0.9, 0.1, "#2e3a34");
      pflanze(rand - 0.5, hinten);
    },
    baecker() {
      for (const k of [-1, 1]) {
        const u = k * (rand - 0.4);
        steht(u, 4.5, 0.7, 1.7, 4.8, HOLZ);
        for (const y of [0.75, 1.35, 1.92]) for (let i = 0; i < 6; i++) klotz(u - k * 0.3, y, 2.6 + i * 0.75, 0.34, 0.22, 0.52, eins(["#d9a25a", "#b87732", "#e8c27e"]));
      }
      steht(0, hinten - 2, 6, 0.95, 0.9, WEISS);
      for (let i = 0; i < 9; i++) klotz(-2.6 + i * 0.65, 1.14, hinten - 2, 0.42, 0.2, 0.38, eins(["#d9a25a", "#c4863f", "#f0d9a8", "#8c4a2a"]));
      steht(-2.5, hinten, 2.2, 2.2, 0.9, METALL);
      klotz(-2.5, 1.1, hinten - 0.48, 1.3, 0.7, 0.06, "#ff8a2a");
      for (let i = 0; i < 4; i++) steht(1.4 + i * 0.75, hinten, 0.65, 0.5 + zufall() * 0.5, 0.65, "#e6dcc4");
    },
    werkstatt() {
      steht(-rand + 0.5, 4, 0.9, 0.95, 4.4, METALL);
      for (let i = 0; i < 7; i++) klotz(-rand + 0.1, 1.7 + (i % 3) * 0.35, 2.3 + i * 0.55, 0.08, 0.12 + zufall() * 0.3, 0.3, eins([SCHWARZ, "#d6463c", "#c9ccd1"]));
      for (const [d, hoch] of [[2, 4], [3.2, 3], [4.4, 2]]) {
        for (let i = 0; i < hoch; i++) klotz(rand - 0.8, 0.24 + i * 0.32, d, 0.95, 0.28, 0.95, SCHWARZ, i === 0);
      }
      steht(rand - 0.7, hinten - 1, 1, 1.6, 1.6, "#d6463c");
      for (const u of [-1.5, 1.5]) steht(u, hinten - 2.6, 0.35, 2.4, 0.35, "#e0952e");
      klotz(0, 0.12, hinten - 2.6, 2.4, 0.1, 3, "#4b4f55");
      for (let i = 0; i < 3; i++) steht(-3.4 + i * 0.8, hinten, 0.65, 0.95, 0.65, eins(["#2f7fc1", "#3f9b5b", "#e8d34a"]));
      const karre = eins(BUNT), wo = hinten - 2.6;
      klotz(0, 0.55, wo, 1.5, 0.45, 2.4, karre);
      klotz(0, 0.98, wo + 0.2, 1.3, 0.42, 1.1, "#9fb4c8");
      for (const u of [-0.78, 0.78]) for (const d of [-0.8, 0.8]) klotz(u, 0.38, wo + d, 0.22, 0.52, 0.52, SCHWARZ);
      for (let i = 0; i < 8; i++) klotz((zufall() - 0.5) * 6, 0.13, 1.5 + zufall() * 4, 0.12 + zufall() * 0.3, 0.08, 0.1, eins([METALL, SCHWARZ, "#c9ccd1"]));
    },
    wohnung() {
      const sofa = eins(STOFF), links = zufall() < 0.5 ? -1 : 1;
      steht(links * (rand - 0.65), 3.4, 1.1, 0.55, 3, sofa);
      klotz(links * (rand - 0.2), 0.95, 3.4, 0.3, 0.75, 3, sofa);
      klotz(links * (rand - 2.7), 0.11, 3.4, 2.6, 0.04, 3.4, eins(STOFF));
      tisch(links * (rand - 2.4), 3.4, 0.9, 1.5, HOLZ);
      steht(links * 1.9, 3.4, 0.4, 0.55, 2.2, SCHWARZ);
      klotz(links * 1.9, 1.15, 3.4, 0.1, 0.95, 1.8, "#11151b");
      steht(-links * (rand - 1.3), hinten - 0.8, 2.2, 0.55, 2, HOLZ);
      klotz(-links * (rand - 1.3), 0.72, hinten - 0.9, 2.05, 0.16, 1.7, WEISS);
      klotz(-links * (rand - 1.3), 0.84, hinten - 0.2, 0.9, 0.16, 0.45, eins(BUNT));
      steht(links * (rand - 1.9), hinten + 0.1, 3.2, 0.95, 0.65, WEISS);
      klotz(links * (rand - 2.6), 1.07, hinten + 0.1, 0.6, 0.06, 0.45, SCHWARZ);
      regal(-links * (rand - 0.32), 2.6, 2.2, STOFF);
      pflanze(links * (rand - 0.6), 0.9);
      bild(-links * 1.8, hinten + 0.4);
      const essen = -links * 2.2, mitte = innenT * 0.52;
      tisch(essen, mitte, 1.7, 1.1);
      for (const k of [-1, 1]) stuhl(essen, mitte + k * 0.95, k, HOLZ);
      klotz(essen + 0.3, 0.9, mitte, 0.3, 0.14, 0.3, eins(BUNT));
      steht(-links * (rand - 0.4), mitte + 0.4, 0.7, 2.3, 1.7, HELLHOLZ);
      klotz(links * (rand - 1.9), 2.3, hinten + 0.25, 3.2, 0.7, 0.35, HELLHOLZ);
    },
    buero() {
      for (const k of [-1, 1]) {
        for (const d of [2.4, 5.4]) {
          const u = k * (rand - 1.5);
          tisch(u, d, 2, 1, WEISS);
          klotz(u, 1.12, d + 0.25, 0.8, 0.5, 0.07, SCHWARZ);
          klotz(u, 0.84, d - 0.15, 0.6, 0.04, 0.22, METALL);
          if (zufall() < 0.7) klotz(u + 0.65, 0.93, d, 0.15, 0.2, 0.15, eins(BUNT));
          stuhl(u, d - 0.95, -1, SCHWARZ);
        }
      }
      for (let i = 0; i < 5; i++) steht(-3 + i * 0.95, hinten + 0.1, 0.85, 1.4 + (i % 2) * 0.5, 0.6, METALL);
      steht(rand - 0.6, hinten, 0.6, 1.3, 0.6, "#cfe6f2");
      pflanze(-rand + 0.6, hinten);
    },
    lobby() {
      steht(1.8, hinten - 1.8, 3.8, 1.15, 0.9, "#5a4632");
      klotz(1.2, 1.5, hinten - 1.8, 0.7, 0.45, 0.07, SCHWARZ);
      klotz(0, 0.11, innenT / 2, 2.6, 0.04, innenT - 1.4, "#8c2f36");
      for (const d of [2.4, 5]) {
        steht(-rand + 0.55, d, 0.8, 0.5, 1.9, "#3c4654");
        klotz(-rand + 0.2, 0.85, d, 0.2, 0.6, 1.9, "#3c4654");
      }
      for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) klotz(rand - 0.12, 0.9 + r * 0.42, 1.8 + i * 0.55, 0.14, 0.34, 0.46, "#b8a15a");
      for (const k of [-1, 1]) pflanze(k * (rand - 0.7), 0.8);
      steht(-3, hinten + 0.1, 2, 2.6, 0.4, METALL);
      klotz(-3, 1.4, hinten - 0.14, 0.05, 2.5, 0.04, SCHWARZ);
    },
    lager() {
      for (const k of [-1, 1]) {
        for (let d = 1.6; d < innenT - 1.2; d += 2.7) {
          const u = k * (rand - 0.95);
          if (zufall() < 0.18) {
            for (let i = 0; i < 3; i++) steht(u + (i - 1) * 0.1, d + (i - 1) * 0.7, 0.65, 0.95, 0.65, eins(BUNT));
            continue;
          }
          klotz(u, 0.17, d, 1.7, 0.18, 1.9, HELLHOLZ);
          let y = 0.26;
          for (let i = 0, n = 1 + Math.floor(zufall() * 3); i < n; i++) {
            const g = 1.45 - i * 0.2 - zufall() * 0.15;
            klotz(u, y + g * 0.4, d + (zufall() - 0.5) * 0.2, g, g * 0.8, g, eins(["#b58b57", "#a67c4a", "#c49a6c"]), i === 0);
            y += g * 0.8;
          }
        }
      }
    }
  };
  art[raum.art]();
  if (raum.art !== "lager") for (const u of [-3, 3]) for (const d of [3, 7.5]) lampe(u, d);
  return teile;
}
