import { Euler } from "three";

const TURM = [1505, 300, -165], SKYLINE = [1150, 120, -60], MITTE = [1600, 130, -150];

export const DREHBUCH = [
  [0, -900, 1130, 4300, SKYLINE],
  [5.5, -450, 800, 3380, SKYLINE],
  [9.5, -70, 250, 2600, [160, 10, 900]],
  [12, 30, 48, 2230],
  [14.5, 70, 36, 1930],
  [19, 430, 58, 1370, MITTE],
  [25, 1190, 76, 810, MITTE],
  [31, 2010, 92, 530, MITTE],
  [35, 2400, 92, 190, MITTE],
  [38.5, 2345, 70, -140, MITTE],
  [41, 2140, 50, -148],
  [43.5, 1950, 42, -148],
  [51, 1400, 39, -148],
  [57.5, 985, 60, -148],
  [60, 815, 102, -136],
  [62.5, 725, 158, -50],
  [65.5, 815, 240, 135, TURM],
  [70.5, 1160, 375, 215, TURM],
  [75.5, 1530, 490, 90, TURM],
  [79.5, 1740, 545, -130, TURM],
  [84, 1570, 600, -400, TURM],
  [88.5, 1290, 655, -330, TURM],
  [93.5, 1085, 735, 20, TURM],
  [101.5, 640, 900, 560, TURM],
  [109.5, 60, 1080, 1200, SKYLINE]
];

export const DAUER = DREHBUCH.at(-1)[0];
const ABENDSONNE = [-0.981, 0.16, 0.11];
const BLENDE_AUF = 1.2, BLENDE_ZU = 1.6;

const steigung = (reihe, wann, n) => {
  const a = Math.max(0, n - 1), b = Math.min(wann.length - 1, n + 1);
  return (reihe[b] - reihe[a]) / (wann[b] - wann[a]);
};

function saite(wann, reihe) {
  const neigung = reihe.map((_, n) => steigung(reihe, wann, n));
  return t => {
    let n = 0;
    while (n < wann.length - 2 && t > wann[n + 1]) n++;
    const spanne = wann[n + 1] - wann[n], u = (t - wann[n]) / spanne, rest = 1 - u;
    return rest * rest * ((1 + 2 * u) * reihe[n] + u * spanne * neigung[n])
      + u * u * ((3 - 2 * u) * reihe[n + 1] - rest * spanne * neigung[n + 1]);
  };
}

function schneide(buch) {
  const wann = buch.map(z => z[0]);
  const spur = [1, 2, 3].map(achse => buch.map(z => z[achse]));
  let letzter = null;
  const blicke = buch.map(([, x, y, z, ziel], n) => {
    const [dx, dy, dz] = ziel ? [ziel[0] - x, ziel[1] - y, ziel[2] - z] : spur.map(r => steigung(r, wann, n));
    let gier = Math.atan2(-dx, -dz);
    if (letzter !== null) gier -= Math.round((gier - letzter) / (2 * Math.PI)) * 2 * Math.PI;
    letzter = gier;
    return [gier, Math.atan2(dy, Math.hypot(dx, dz)) - (ziel ? 0 : 0.05)];
  });
  return [...spur, blicke.map(b => b[0]), blicke.map(b => b[1])].map(r => saite(wann, r));
}

const [X, Y, Z, GIER, NICK] = schneide(DREHBUCH);

export function flugbild(t) {
  const x = X(t), y = Y(t), z = Z(t), h = 0.05;
  const tempo = Math.hypot(X(t + h) - X(t - h), Y(t + h) - Y(t - h), Z(t + h) - Z(t - h)) / (2 * h);
  const drall = (GIER(t + h) - GIER(t - h)) / (2 * h);
  return { x, y, z, gier: GIER(t), nick: NICK(t), roll: 0.42 * Math.tanh(drall * 1.1), tempo };
}

export function startKamerafahrt({ boden, bereit }) {
  const ruhig = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lage = new Euler(0, 0, 0, "YXZ");
  const vorhang = document.createElement("div");
  vorhang.id = "flugBlende";
  let uhr = 0, unterwegs = !ruhig, weite = 60;
  if (unterwegs) {
    document.body.append(vorhang);
    document.body.classList.add("kamerafahrt");
  }

  return {
    an: () => unterwegs,
    dauer: DAUER,
    sonne: ABENDSONNE,
    weite: () => weite,
    springe: t => { uhr = t % DAUER; },
    ziehe(kamera, dt) {
      if (bereit()) uhr = (uhr + dt) % DAUER;
      const b = flugbild(uhr), grund = boden(b.x, b.z);
      kamera.position.set(b.x, Math.max(b.y, grund + 5), b.z);
      kamera.quaternion.setFromEuler(lage.set(b.nick, b.gier, b.roll));
      const tief = Math.max(0, 1 - (b.y - grund) / 90);
      weite = 60 + 16 * tief * Math.min(1, b.tempo / 140);
      vorhang.style.opacity = Math.max(0, 1 - uhr / BLENDE_AUF, 1 - (DAUER - uhr) / BLENDE_ZU);
    },
    lande() {
      if (!unterwegs) return;
      unterwegs = false;
      document.body.classList.remove("kamerafahrt");
      vorhang.style.opacity = 1;
      void vorhang.offsetWidth;
      vorhang.classList.add("weg");
      vorhang.style.opacity = 0;
      setTimeout(() => vorhang.remove(), 800);
    }
  };
}
