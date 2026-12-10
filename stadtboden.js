import { STADT } from "./stadtplan.js";

const SAUM = 110;
const ZUFAHRT_AB = 560;
export const VORPLATZ = 16;
const VERSENKT = 0.5;
const weich = t => t * t * (3 - 2 * t);

export function zufahrt(d) {
  const { x0, y, zufahrtZ } = STADT;
  const von = d.zufahrtVon ?? (d.zufahrtVon = hoeheRoh(d, ZUFAHRT_AB, zufahrtZ));
  const bis = x0 - VORPLATZ;
  return { ab: ZUFAHRT_AB, bis, z: zufahrtZ, von, nach: y, hoehe: x => von + (y - von) * Math.min(1, Math.max(0, (x - ZUFAHRT_AB) / (bis - ZUFAHRT_AB))) };
}

function hoeheRoh(d, x, z) {
  const ix = Math.round((x - d.x0) / d.schritt), iz = Math.round((z - d.z0) / d.schritt);
  return d.h[ix * d.n + iz] ?? 0;
}

export function ebneStadt(d) {
  if (!d?.h || !d.n) return;
  const { x0, z0, breite, tiefe, y } = STADT;
  const weg = zufahrt(d);
  const rand = VORPLATZ + 2;
  const stadtWeit = (x, z) => Math.hypot(Math.max(x0 - rand - x, 0, x - x0 - breite - rand), Math.max(z0 - rand - z, 0, z - z0 - tiefe - rand));
  const wegWeit = (x, z) => (x < weg.ab - 20 || x > weg.bis + 20 ? Infinity : Math.max(0, Math.abs(z - weg.z) - 18));

  for (let ix = 0; ix < d.n; ix++) {
    const x = d.x0 + ix * d.schritt;
    if (x < weg.ab - 40 || x > x0 + breite + SAUM + 20) continue;
    for (let iz = 0; iz < d.n; iz++) {
      const z = d.z0 + iz * d.schritt, k = ix * d.n + iz;
      const stadt = stadtWeit(x, z), rampe = wegWeit(x, z);
      if (stadt < SAUM) d.h[k] += (y - (stadt ? 0 : VERSENKT) - d.h[k]) * (1 - weich(stadt / SAUM));
      if (stadt && rampe < 55) d.h[k] += (weg.hoehe(x) - 0.12 - d.h[k]) * (1 - weich(rampe / 55));
    }
  }

  const frei = (x, z) => stadtWeit(x, z) > 18 && wegWeit(x, z) > 2;
  for (const feld of ["baeume", "felsen"]) {
    const alt = d[feld] || [], neu = [], arten = [];
    for (let i = 0; i < alt.length; i += 3) {
      if (!frei(alt[i], alt[i + 1])) continue;
      neu.push(alt[i], alt[i + 1], alt[i + 2]);
      if (feld === "baeume" && d.baumArten) arten.push(d.baumArten[i / 3]);
    }
    d[feld] = neu;
    if (feld === "baeume" && d.baumArten) d.baumArten = arten;
  }
  if (d.gebaeude) d.gebaeude = d.gebaeude.filter(g => frei(g[0], g[1]));
  if (d.wege) d.wege = d.wege.filter(w => {
    for (let i = 0; i + 1 < w.length; i += 2) if (!frei(w[i], w[i + 1])) return false;
    return true;
  });
}
