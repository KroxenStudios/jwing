import * as THREE from "three";

const HEMDEN = ["#e5484d", "#3a86d4", "#f2b134", "#4cae6a", "#9b6bd3", "#e9e4da", "#32414f", "#ef7fae"];
const HAUT = ["#f1c7a3", "#d9a47a", "#a8714c", "#7a4f35"];
const SCHWUNG = 2.6, SCHWERE = 17;

const GLIEDER = [
  { ort: [0, 0.12, 0], mass: [0.36, 0.44, 0.22], farbe: "hemd" },
  { ort: [0, 0.48, 0], mass: [0.26, 0.26, 0.26], farbe: "haut" },
  { ort: [-0.1, -0.1, 0], mass: [0.13, 0.46, 0.15], farbe: "hose", pendel: 1 },
  { ort: [0.1, -0.1, 0], mass: [0.13, 0.46, 0.15], farbe: "hose", pendel: -1 },
  { ort: [-0.25, 0.3, 0], mass: [0.1, 0.42, 0.12], farbe: "hemd", pendel: -1 },
  { ort: [0.25, 0.3, 0], mass: [0.1, 0.42, 0.12], farbe: "hemd", pendel: 1 }
];
const HUEFTE = 0.56;

function umRand(block, s) {
  const { b, t } = block, rund = 2 * (b + t);
  let u = ((s % rund) + rund) % rund;
  if (u < b) return [block.x - b / 2 + u, block.z - t / 2];
  u -= b;
  if (u < t) return [block.x + b / 2, block.z - t / 2 + u];
  u -= t;
  if (u < b) return [block.x + b / 2 - u, block.z + t / 2];
  return [block.x - b / 2, block.z + t / 2 - (u - b)];
}

export function erzeugePassanten({ gruppe, bloecke, jeBlock = 3 }) {
  const leute = [];
  bloecke.forEach(block => {
    for (let i = 0; i < jeBlock; i++) {
      const s = Math.random() * 2 * (block.b + block.t);
      const [x, z] = umRand(block, s);
      leute.push({
        block, s, richtung: Math.random() < 0.5 ? -1 : 1, tempo: 0.8 + Math.random() * 0.8,
        ort: new THREE.Vector3(x, HUEFTE, z), flug: new THREE.Vector3(), wirbel: new THREE.Vector3(),
        taumel: new THREE.Quaternion(), blickt: 0, schritt: Math.random() * 6, zustand: "geht", pause: 0,
        hemd: HEMDEN[Math.floor(Math.random() * HEMDEN.length)], haut: HAUT[Math.floor(Math.random() * HAUT.length)], hose: Math.random() < 0.5 ? "#2c3442" : "#5b5048"
      });
    }
  });

  const wuerfel = new THREE.BoxGeometry(1, 1, 1);
  const netz = new THREE.InstancedMesh(wuerfel, new THREE.MeshStandardMaterial({ roughness: 0.8 }), leute.length * GLIEDER.length);
  const ton = new THREE.Color();
  leute.forEach((p, i) => GLIEDER.forEach((g, k) => netz.setColorAt(i * GLIEDER.length + k, ton.set(p[g.farbe]))));
  netz.castShadow = true;
  netz.frustumCulled = false;
  gruppe.add(netz);

  const rumpf = new THREE.Matrix4(), glied = new THREE.Matrix4(), q = new THREE.Quaternion();
  const eins = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(), mass = new THREE.Vector3();
  const achseX = new THREE.Vector3(1, 0, 0), achseY = new THREE.Vector3(0, 1, 0), euler = new THREE.Euler();
  const spuren = new Map();

  function wegschleudern(p, st, vx, vz, wucht) {
    const dx = p.ort.x - st.x, dz = p.ort.z - st.z, weit = Math.hypot(dx, dz) || 1;
    p.flug.set(vx * 1.15 + (dx / weit) * SCHWUNG, 3.5 + Math.min(wucht, 40) * 0.32, vz * 1.15 + (dz / weit) * SCHWUNG);
    p.wirbel.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 14);
    p.zustand = "fliegt";
  }

  function bewege(p, dt) {
    if (p.zustand === "geht") {
      p.s += p.richtung * p.tempo * dt;
      p.schritt += p.tempo * dt * 6;
      const [x, z] = umRand(p.block, p.s);
      if (Math.hypot(x - p.ort.x, z - p.ort.z) > 1e-4) p.blickt = Math.atan2(x - p.ort.x, z - p.ort.z);
      p.ort.set(x, HUEFTE, z);
      p.taumel.setFromAxisAngle(achseY, p.blickt);
    } else if (p.zustand === "fliegt") {
      p.flug.y -= SCHWERE * dt;
      p.ort.addScaledVector(p.flug, dt);
      p.taumel.premultiply(q.setFromEuler(euler.set(p.wirbel.x * dt, p.wirbel.y * dt, p.wirbel.z * dt)));
      if (p.ort.y > 0.18 || p.flug.y > 0) return;
      p.ort.y = 0.18;
      if (p.flug.y < -6) {
        p.flug.set(p.flug.x * 0.55, -p.flug.y * 0.35, p.flug.z * 0.55);
        p.wirbel.multiplyScalar(0.5);
      } else {
        p.zustand = "liegt";
        p.pause = 2 + Math.random() * 2;
        p.taumel.setFromAxisAngle(achseY, p.blickt).multiply(q.setFromAxisAngle(achseX, -Math.PI / 2));
      }
    } else if (p.zustand === "liegt") {
      p.pause -= dt;
      if (p.pause <= 0) p.zustand = "heim";
    } else {
      const [x, z] = umRand(p.block, p.s);
      const dx = x - p.ort.x, dz = z - p.ort.z, weit = Math.hypot(dx, dz);
      if (weit < 0.2) { p.zustand = "geht"; return; }
      const zug = Math.min(weit, 2.4 * dt);
      p.ort.set(p.ort.x + (dx / weit) * zug, HUEFTE, p.ort.z + (dz / weit) * zug);
      p.blickt = Math.atan2(dx, dz);
      p.schritt += dt * 11;
      p.taumel.setFromAxisAngle(achseY, p.blickt);
    }
  }

  function male(p, nr) {
    rumpf.compose(p.ort, p.taumel, eins);
    const laeuft = p.zustand === "geht" || p.zustand === "heim";
    GLIEDER.forEach((g, k) => {
      const winkel = g.pendel ? (laeuft ? Math.sin(p.schritt) * 0.6 * g.pendel : p.zustand === "fliegt" ? 2.2 * g.pendel : 0) : 0;
      q.setFromAxisAngle(achseX, winkel);
      v.set(0, g.pendel ? -g.mass[1] / 2 : 0, 0).applyQuaternion(q);
      if (g.pendel) v.y += g.mass[1] / 2;
      v.x += g.ort[0]; v.y += g.ort[1]; v.z += g.ort[2];
      glied.compose(v, q, mass.fromArray(g.mass)).premultiply(rumpf);
      netz.setMatrixAt(nr * GLIEDER.length + k, glied);
    });
  }

  return {
    leute,
    takt(dt, stoesser = [], beimTreffer) {
      if (!(dt > 0)) return;
      const bewegt = [];
      for (const st of stoesser) {
        const vorher = spuren.get(st.wer);
        const vx = st.vx ?? (vorher ? (st.x - vorher.x) / dt : 0), vz = st.vz ?? (vorher ? (st.z - vorher.z) / dt : 0);
        spuren.set(st.wer, { x: st.x, z: st.z });
        const wucht = Math.hypot(vx, vz);
        if (wucht > 2.5 && wucht < 150) bewegt.push({ st, vx, vz, wucht });
      }
      leute.forEach((p, nr) => {
        if (p.zustand !== "fliegt") {
          for (const { st, vx, vz, wucht } of bewegt) {
            if (Math.abs(st.y - p.ort.y) > 2 || Math.hypot(p.ort.x - st.x, p.ort.z - st.z) > st.r) continue;
            wegschleudern(p, st, vx, vz, wucht);
            beimTreffer?.(p, wucht);
            break;
          }
        }
        bewege(p, dt);
        male(p, nr);
      });
      netz.instanceMatrix.needsUpdate = true;
    }
  };
}
