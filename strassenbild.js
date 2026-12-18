import * as THREE from "three";
import { strassenKurve } from "./fightkarten.js";

let belag = null;
function belagStoff() {
  if (belag) return belag;
  const w = 128, h = 256;
  const lw = document.createElement("canvas");
  lw.width = w; lw.height = h;
  const g = lw.getContext("2d");
  g.fillStyle = "#4a4d52";
  g.fillRect(0, 0, w, h);
  let korn = 7;
  const zuf = () => ((korn = (korn * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < 1400; i++) {
    const v = 58 + Math.floor(zuf() * 42);
    g.fillStyle = `rgba(${v},${v + 2},${v + 6},0.42)`;
    g.fillRect(zuf() * w, zuf() * h, 2, 2);
  }
  g.fillStyle = "#e6e6e6";
  g.fillRect(w * 0.07, 0, 4, h);
  g.fillRect(w * 0.93 - 4, 0, 4, h);
  g.fillStyle = "#f2d34a";
  g.fillRect(w / 2 - 2, 8, 4, h * 0.42);
  const tex = new THREE.CanvasTexture(lw);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  belag = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.93, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  return belag;
}

export function bandGeometrie(strasse, hoehe, lift = 0.09) {
  const kurve = strassenKurve(strasse.p, 3);
  if (kurve.length < 2) return null;
  const halb = strasse.b / 2;
  const pos = [], uv = [], idx = [];
  let lauf = 0;
  kurve.forEach((p, i) => {
    const vor = kurve[Math.max(0, i - 1)], nach = kurve[Math.min(kurve.length - 1, i + 1)];
    const tx = nach[0] - vor[0], tz = nach[1] - vor[1], l = Math.hypot(tx, tz) || 1;
    const nx = -tz / l, nz = tx / l;
    if (i) lauf += Math.hypot(p[0] - vor[0], p[1] - vor[1]);
    for (const q of [-1, 0, 1]) {
      const x = p[0] + nx * halb * q, z = p[1] + nz * halb * q;
      pos.push(x, hoehe(x, z) + lift, z);
      uv.push((q + 1) / 2, lauf / 16);
    }
  });
  for (let i = 0; i < kurve.length - 1; i++) {
    const a = i * 3, b = a + 3;
    idx.push(a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  if (geo.attributes.normal.getY(0) < 0) {
    for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
    geo.setIndex(idx);
    geo.computeVertexNormals();
  }
  return geo;
}

export function baueStrassen(ziel, strassen, hoehe) {
  const gruppe = new THREE.Group();
  for (const s of strassen || []) {
    const geo = bandGeometrie(s, hoehe);
    if (!geo) continue;
    const m = new THREE.Mesh(geo, belagStoff());
    m.receiveShadow = true;
    m.frustumCulled = false;
    m.renderOrder = 2;
    gruppe.add(m);
  }
  ziel.add(gruppe);
  return {
    gruppe,
    weg() {
      ziel.remove(gruppe);
      gruppe.traverse(o => o.geometry?.dispose());
    }
  };
}
