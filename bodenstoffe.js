import * as THREE from "three";
import { BODEN, imUmriss } from "./weltplatz.js";

export const STOFFE = {
  gras: { farbe: "#5f9f50", splat: [1, 0, 0, 0], de: "Gras", en: "Grass" },
  erde: { farbe: "#7d6347", splat: [0, 1, 0, 0], de: "Erde", en: "Soil" },
  sand: { farbe: "#d6c28c", splat: [0, 0, 0, 1], de: "Sand", en: "Sand" },
  kies: { farbe: "#9a968c", splat: [0.2, 0, 0.8, 0], de: "Kies", en: "Gravel" },
  fels: { farbe: "#8d8a84", splat: [0, 0, 1, 0], de: "Fels", en: "Rock" },
  schnee: { farbe: "#eef2f7", splat: [0, 0, 0, 1], de: "Schnee", en: "Snow" },
  asphalt: { farbe: "#4d5055", splat: [0, 0, 0, 1], de: "Asphalt", en: "Asphalt" }
};

const farben = new Map();
export function stoffFarbe(id) {
  if (!farben.has(id)) farben.set(id, new THREE.Color(STOFFE[id].farbe));
  return farben.get(id);
}

export function markiereBoeden(d, boeden) {
  if (!d?.h) return;
  d.boden = boeden?.length ? new Uint8Array(d.n * d.n) : null;
  if (!d.boden) return;
  const n = d.n, s = d.schritt;
  for (const b of boeden) {
    const nr = BODEN.indexOf(b.m) + 1;
    if (!nr) continue;
    const xs = b.p.map(q => q[0]), zs = b.p.map(q => q[1]);
    const i0 = Math.max(0, Math.floor((Math.min(...xs) - d.x0) / s)), i1 = Math.min(n - 1, Math.ceil((Math.max(...xs) - d.x0) / s));
    const j0 = Math.max(0, Math.floor((Math.min(...zs) - d.z0) / s)), j1 = Math.min(n - 1, Math.ceil((Math.max(...zs) - d.z0) / s));
    for (let ix = i0; ix <= i1; ix++) for (let iz = j0; iz <= j1; iz++) if (imUmriss(b.p, d.x0 + ix * s, d.z0 + iz * s)) d.boden[ix * n + iz] = nr;
  }
}
