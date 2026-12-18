import * as THREE from "three";
import { MOEBEL, moebelTeile, defAusDoc } from "./hausformat.js";
import { materialFuer, boxGeo, istGlas } from "./texturen.js";
import { hoeheBei } from "./weltdaten.js";

const glatt = t => t * t * (3 - 2 * t);
const RAND = 14;
const WUERFEL = new THREE.BoxGeometry(1, 1, 1);

const lokal = (a, x, z) => {
  const w = (a.r * Math.PI) / 180, dx = x - a.x, dz = z - a.z;
  return [dx * Math.cos(w) - dz * Math.sin(w), dx * Math.sin(w) + dz * Math.cos(w)];
};

export function ebneHausAssets(d, assets, defs) {
  if (!d?.h || !d.n) return;
  const n = d.n, s = d.schritt;
  for (const a of assets || []) {
    const def = a.k === "haus" && defs.get(a.t);
    if (!def) continue;
    const hb = (def.b * a.s) / 2, ht = (def.t * a.s) / 2;
    let summe = 0;
    for (let i = 0; i <= 4; i++) for (let k = 0; k <= 4; k++) {
      const lx = hb * (i / 2 - 1), lz = ht * (k / 2 - 1), w = (a.r * Math.PI) / 180;
      summe += hoeheBei(d, a.x + lx * Math.cos(w) + lz * Math.sin(w), a.z - lx * Math.sin(w) + lz * Math.cos(w));
    }
    const y0 = a.y ?? summe / 25;
    const kernX = hb + s, kernZ = ht + s, reich = Math.hypot(hb, ht) + s + RAND;
    for (let ix = 0; ix < n; ix++) {
      const x = d.x0 + ix * s;
      if (Math.abs(x - a.x) > reich) continue;
      for (let iz = 0; iz < n; iz++) {
        const z = d.z0 + iz * s;
        if (Math.abs(z - a.z) > reich) continue;
        const [lx, lz] = lokal(a, x, z);
        const ab = Math.hypot(Math.max(Math.abs(lx) - kernX, 0), Math.max(Math.abs(lz) - kernZ, 0));
        if (ab >= RAND) continue;
        const k = ix * n + iz;
        d.h[k] += (y0 - d.h[k]) * (1 - glatt(ab / RAND));
      }
    }
    for (const schluessel of ["baeume", "felsen"]) {
      const alt = d[schluessel];
      if (!alt?.length) continue;
      const rest = [];
      for (let i = 0; i + 2 < alt.length; i += 3) {
        const [lx, lz] = lokal(a, alt[i], alt[i + 1]);
        if (Math.abs(lx) > hb + 5 || Math.abs(lz) > ht + 5) rest.push(alt[i], alt[i + 1], alt[i + 2]);
      }
      d[schluessel] = Array.isArray(alt) ? rest : Float32Array.from(rest);
    }
  }
}

export function baueHausAsset(a, def, y, physik) {
  const gruppe = new THREE.Group();
  gruppe.position.set(a.x, y, a.z);
  gruppe.rotation.y = (a.r * Math.PI) / 180;
  gruppe.scale.setScalar(a.s);
  const dreh = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), gruppe.rotation.y);
  const fest = (mx, my, mz, sx, sy, sz) => {
    if (!physik) return;
    const wo = new THREE.Vector3(mx, my, mz).multiplyScalar(a.s).applyQuaternion(dreh).add(gruppe.position);
    physik.world.createCollider(physik.RAPIER.ColliderDesc.cuboid((sx * a.s) / 2, (sy * a.s) / 2, (sz * a.s) / 2).setTranslation(wo.x, wo.y, wo.z).setRotation(dreh).setFriction(0.9));
  };
  for (const [mx, my, mz, sx, sy, sz, farbe, art] of def.boxen) {
    const m = new THREE.Mesh(boxGeo(sx, sy, sz), materialFuer(farbe, art || "glatt"));
    m.position.set(mx, my, mz);
    m.castShadow = !istGlas(art);
    m.receiveShadow = true;
    gruppe.add(m);
  }
  for (const [mx, my, mz, sx, sy, sz] of def.kollision || def.boxen) fest(mx, my, mz, sx, sy, sz);
  for (const [typ, mx, mz, wende, my0, laenge] of def.moebel) {
    const m = MOEBEL[typ];
    if (!m) continue;
    const hoch = my0 || 0, g = new THREE.Group();
    g.position.set(mx, hoch, mz);
    g.rotation.y = ((wende || 0) * Math.PI) / 2;
    for (const [ox, oy, oz, sx, sy, sz, farbe, extra] of moebelTeile(typ, laenge)) {
      const t = new THREE.Mesh(WUERFEL, materialFuer(farbe, "glatt", { roughness: 0.8, ...(extra || {}) }));
      t.scale.set(sx, sy, sz);
      t.position.set(ox, oy, oz);
      t.castShadow = t.receiveShadow = true;
      g.add(t);
    }
    gruppe.add(g);
    if (m.solid) {
      const quer = (wende || 0) % 2 === 1;
      fest(mx, hoch + m.solid[1] / 2, mz, quer ? m.solid[2] : m.solid[0], m.solid[1], quer ? m.solid[0] : m.solid[2]);
    }
  }
  return gruppe;
}

const gemerkt = new WeakMap();
export function hausDefs(haeuser) {
  const aus = new Map();
  for (const h of haeuser || []) {
    if (!gemerkt.has(h.doc)) gemerkt.set(h.doc, defAusDoc(h.doc));
    aus.set(h.id, gemerkt.get(h.doc));
  }
  return aus;
}
