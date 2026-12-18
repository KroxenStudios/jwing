import { strassenKurve } from "./fightkarten.js";
import { hoeheBei } from "./weltdaten.js";

const glatt = t => t * t * (3 - 2 * t);
const FENSTER = 8;

function sollHoehen(d, kurve) {
  const roh = kurve.map(([x, z]) => hoeheBei(d, x, z));
  return roh.map((_, i) => {
    let summe = 0, n = 0;
    for (let k = Math.max(0, i - FENSTER); k <= Math.min(roh.length - 1, i + FENSTER); k++) { summe += roh[k]; n++; }
    return summe / n;
  });
}

function naechster(kurve, hoehen, x, z, von, bis) {
  let best = Infinity, y = 0;
  for (let i = Math.max(0, von); i < Math.min(kurve.length - 1, bis); i++) {
    const [ax, az] = kurve[i], [bx, bz] = kurve[i + 1];
    const ex = bx - ax, ez = bz - az, l2 = ex * ex + ez * ez;
    const t = l2 > 1e-9 ? Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / l2)) : 0;
    const dist = Math.hypot(ax + ex * t - x, az + ez * t - z);
    if (dist < best) { best = dist; y = hoehen[i] + (hoehen[i + 1] - hoehen[i]) * t; }
  }
  return { dist: best, y };
}

export function ebneStrassen(d, strassen) {
  if (!d?.h || !d.n || !strassen?.length) return;
  const n = d.n, s = d.schritt, h = d.h;
  for (const str of strassen) {
    const kurve = strassenKurve(str.p, 3);
    if (kurve.length < 2) continue;
    const hoehen = sollHoehen(d, kurve);
    const kern = Math.max(str.b / 2 + 1, s * 0.8), rand = Math.max(s * 1.5, 14), reich = kern + rand;
    const xs = kurve.map(p => p[0]), zs = kurve.map(p => p[1]);
    const ax = Math.min(...xs) - reich, bx = Math.max(...xs) + reich, az = Math.min(...zs) - reich, bz = Math.max(...zs) + reich;
    const i0 = Math.max(0, Math.floor((ax - d.x0) / s)), i1 = Math.min(n - 1, Math.ceil((bx - d.x0) / s));
    const j0 = Math.max(0, Math.floor((az - d.z0) / s)), j1 = Math.min(n - 1, Math.ceil((bz - d.z0) / s));
    const neu = new Map();
    for (let ix = i0; ix <= i1; ix++) {
      const x = d.x0 + ix * s;
      for (let iz = j0; iz <= j1; iz++) {
        const z = d.z0 + iz * s;
        const { dist, y } = naechster(kurve, hoehen, x, z, 0, kurve.length);
        if (dist >= reich) continue;
        const k = ix * n + iz;
        const gewicht = dist <= kern ? 1 : 1 - glatt((dist - kern) / rand);
        neu.set(k, h[k] + (y - h[k]) * gewicht);
      }
    }
    for (const [k, v] of neu) h[k] = v;
    for (const schluessel of ["baeume", "felsen"]) {
      const alt = d[schluessel];
      if (!alt?.length) continue;
      const rest = [];
      for (let i = 0; i + 2 < alt.length; i += 3) {
        const fern = alt[i] < ax || alt[i] > bx || alt[i + 1] < az || alt[i + 1] > bz;
        if (fern || naechster(kurve, hoehen, alt[i], alt[i + 1], 0, kurve.length).dist > str.b / 2 + 3) rest.push(alt[i], alt[i + 1], alt[i + 2]);
      }
      d[schluessel] = Array.isArray(alt) ? rest : Float32Array.from(rest);
    }
  }
}
