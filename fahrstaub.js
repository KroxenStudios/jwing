import * as THREE from "three";
import { BODEN } from "./weltplatz.js";
import { STADT } from "./stadtplan.js";

const WURF = {
  gras:    { toene: ["#4f8a3c", "#79b25a", "#6e5638"], je: 1.5, gross: [0.11, 0.07], lebt: 0.55, deckt: 0.95, hoch: -9, spur: [0.17, 0.12, 0.05] },
  erde:    { toene: ["#8a6d4d", "#a58a66"], je: 1, gross: [0.3, 1.7], lebt: 1.1, deckt: 0.45, hoch: 0.2, spur: [0.14, 0.09, 0.05] },
  sand:    { toene: ["#d9c590", "#c9ae74"], je: 1.3, gross: [0.35, 2.1], lebt: 1.2, deckt: 0.55, hoch: 0.1, spur: [0.45, 0.36, 0.2] },
  kies:    { toene: ["#8f8b83", "#b3aea3"], je: 1, gross: [0.14, 0.5], lebt: 0.7, deckt: 0.8, hoch: -6, spur: [0.2, 0.19, 0.17] },
  schnee:  { toene: ["#ffffff", "#dfe8f4"], je: 1.4, gross: [0.3, 1.5], lebt: 1, deckt: 0.7, hoch: -1.5, spur: [0.55, 0.62, 0.72] },
  fels:    { toene: ["#9b978f"], je: 0.3, gross: [0.2, 0.9], lebt: 0.6, deckt: 0.35, hoch: 0, spur: [0, 0, 0] },
  asphalt: { toene: ["#d8dadd", "#b9bcc2"], je: 0, gross: [0.35, 2.6], lebt: 1.7, deckt: 0.4, hoch: 0.9, spur: [0, 0, 0] }
};

const strahl = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0), 0, 0.9);
let decken = [], gemerkt = new Map(), frisch = -Infinity;

function liegtBelag(x, y, z, szene) {
  const jetzt = performance.now();
  if (jetzt - frisch > 4000) {
    frisch = jetzt;
    gemerkt = new Map();
    decken = [];
    szene.traverse(o => { if (o.isMesh && o.material?.polygonOffset && !o.material.transparent) decken.push(o); });
  }
  const zelle = Math.round(x * 2) + ":" + Math.round(z * 2) + ":" + Math.round(y);
  let da = gemerkt.get(zelle);
  if (da === undefined) {
    strahl.ray.origin.set(x, y + 0.5, z);
    gemerkt.set(zelle, da = strahl.intersectObjects(decken, false).length > 0);
  }
  return da;
}

export function untergrund([x, y, z], { daten, szene, hoehe, fremd }) {
  if (fremd) return "kies";
  const inStadt = x > STADT.x0 && x < STADT.x0 + STADT.breite && z > STADT.z0 && z < STADT.z0 + STADT.tiefe;
  if (inStadt || y - hoehe(x, z) > 0.14 || liegtBelag(x, y, z, szene)) return "asphalt";
  if (daten?.boden) {
    const ix = Math.round((x - daten.x0) / daten.schritt), iz = Math.round((z - daten.z0) / daten.schritt);
    const gemalt = ix >= 0 && iz >= 0 && ix < daten.n && iz < daten.n && daten.boden[ix * daten.n + iz];
    if (gemalt) return BODEN[gemalt - 1];
  }
  return y > 560 ? "schnee" : y > 420 ? "fels" : "gras";
}

const ort = new THREE.Vector3(), flug = new THREE.Vector3(), ton = new THREE.Color();
let guthaben = 0, reihum = 0;

export function wirbleAuf(raeder, dt, partikel, welt) {
  const rollend = [];
  for (const r of raeder) {
    const k = r.kontakt;
    if (!k) continue;
    k.stoff = untergrund(k.p, welt);
    if (r.spur) r.spur.farbe = WURF[k.stoff].spur;
    const tempo = Math.hypot(k.v[0], k.v[2]), wild = Math.max(r.spur?.t || 0, k.dreh);
    const menge = WURF[k.stoff].je * Math.min(1.4, Math.max(0, tempo - 3) / 16) + (tempo > 1 || k.dreh ? wild * 1.6 : 0);
    if (menge > 0.05) rollend.push({ k, menge, wild });
  }
  if (!rollend.length) return void (guthaben = 0);

  guthaben = Math.min(6, guthaben + dt * Math.min(70, rollend.reduce((s, e) => s + e.menge * 14, 0)));
  for (; guthaben >= 1; guthaben--) {
    const { k, wild } = rollend[reihum++ % rollend.length];
    const art = WURF[k.stoff], streu = () => Math.random() - 0.5;
    ort.set(k.p[0] + streu() * 0.25, k.p[1] + 0.08, k.p[2] + streu() * 0.25);
    flug.set(k.v[0] * 0.2 + streu() * 2, 0.6 + Math.random() * (art.hoch < -3 ? 3.2 : 1.1), k.v[2] * 0.2 + streu() * 2);
    const heck = k.dreh * (3 + Math.random() * 3);
    flug.x -= k.vor[0] * heck;
    flug.z -= k.vor[2] * heck;
    const qualm = k.dreh > 0.2 && (k.stoff === "asphalt" || Math.random() < 0.25) ? WURF.asphalt : art;
    ton.set(qualm.toene[Math.floor(Math.random() * qualm.toene.length)]);
    partikel.emit(ort, flug, ton, qualm.gross[0], qualm.gross[1] * (1 + wild * 0.4), qualm.lebt * (0.7 + Math.random() * 0.6), qualm.deckt, qualm.hoch);
  }
}
