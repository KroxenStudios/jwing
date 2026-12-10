import * as THREE from "three";

const HEMDEN = ["#e5484d", "#3a86d4", "#f2b134", "#4cae6a", "#9b6bd3", "#e9e4da", "#32414f", "#ef7fae", "#2aa7a0"];
const HAUT = ["#f1c7a3", "#e8e4de", "#d9a47a", "#a8714c", "#7a4f35"];
const HAARE = ["#2b1d14", "#5a3a20", "#c9a14a", "#8f9296", "#151515", "#a4482c"];
const HOSEN = ["#2c3442", "#5b5048", "#3f5b7a", "#4a4a4a", "#7d6a4f"];
const MASS = 0.62, SCHWUNG = 1.8, SCHWERE = 14, PLAETZE = 130, SICHT = 75;

const teil = (form, farbe, x, y, z, extra) => ({ form, farbe, x, y, z, ...extra });
const GLIEDER = [
  teil("rumpf", "hemd", 0, 0.9, 0, { s: [1, 1, 0.8] }),
  teil("kugel", "haut", 0, 1.25, 0, { s: [0.3, 0.5, 0.3] }),
  teil("kugel", "haut", 0, 1.44, 0),
  teil("schopf", "haar", 0, 1.465, 0.012),
  teil("kugel", "auge", -0.058, 1.455, -0.152, { s: [0.14, 0.17, 0.1] }),
  teil("kugel", "auge", 0.058, 1.455, -0.152, { s: [0.14, 0.17, 0.1] }),
  ...[-1, 1].flatMap(k => [
    teil("arm", "hemd", k * 0.222, 1.12, 0, { tief: -0.2, pendel: -k }),
    teil("kugel", "haut", k * 0.222, 1.12, 0, { tief: -0.47, pendel: -k, s: [0.32, 0.32, 0.32] }),
    teil("bein", "hose", k * 0.093, 0.5, 0, { tief: -0.21, pendel: k }),
    teil("schuh", "leder", k * 0.093, 0.5, 0, { tief: -0.47, vor: -0.045, pendel: k })
  ])
];
const NABE = 0.78 * MASS;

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

export function erzeugePassanten({ gruppe, bloecke }) {
  const eins = l => l[Math.floor(Math.random() * l.length)];
  const formen = {
    rumpf: new THREE.CapsuleGeometry(0.165, 0.5, 3, 10),
    kugel: new THREE.SphereGeometry(0.165, 12, 9),
    schopf: new THREE.SphereGeometry(0.178, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.46),
    arm: new THREE.CapsuleGeometry(0.052, 0.36, 2, 7),
    bein: new THREE.CapsuleGeometry(0.068, 0.34, 2, 7),
    schuh: new THREE.BoxGeometry(0.12, 0.08, 0.24)
  };
  const netze = {};
  const stoff = new THREE.MeshStandardMaterial({ roughness: 0.75 });
  for (const [name, form] of Object.entries(formen)) {
    const wie = GLIEDER.filter(g => g.form === name).length;
    netze[name] = new THREE.InstancedMesh(form, stoff, PLAETZE * wie);
    netze[name].castShadow = name !== "schuh";
    netze[name].frustumCulled = false;
    gruppe.add(netze[name]);
  }
  const platzIn = {};
  const ordnung = GLIEDER.map(g => (platzIn[g.form] = (platzIn[g.form] ?? -1) + 1));
  const ton = new THREE.Color();

  const leute = Array.from({ length: PLAETZE }, () => ({
    block: null, s: 0, richtung: 1, tempo: 1, ort: new THREE.Vector3(), flug: new THREE.Vector3(), wirbel: new THREE.Vector3(),
    lage: new THREE.Quaternion(), blickt: 0, schritt: Math.random() * 6, zustand: "geht", pause: 0, gross: 1
  }));

  function einkleiden(p, nr) {
    const farben = { hemd: eins(HEMDEN), haut: eins(HAUT), haar: eins(HAARE), hose: eins(HOSEN), auge: "#14161a", leder: "#2a2f38" };
    GLIEDER.forEach((g, k) => {
      const netz = netze[g.form];
      netz.setColorAt(nr * (netz.count / PLAETZE) + ordnung[k], ton.set(farben[g.farbe]));
      netz.instanceColor.needsUpdate = true;
    });
  }

  function ansiedeln(p, nr, block) {
    p.block = block;
    p.s = Math.random() * 2 * (block.b + block.t);
    p.richtung = Math.random() < 0.5 ? -1 : 1;
    p.tempo = 0.55 + Math.random() * 0.7;
    p.gross = 0.88 + Math.random() * 0.2;
    p.zustand = "geht";
    const [x, z] = umRand(block, p.s);
    p.ort.set(x, NABE, z);
    einkleiden(p, nr);
  }

  const q = new THREE.Quaternion(), euler = new THREE.Euler();
  const achseX = new THREE.Vector3(1, 0, 0), achseY = new THREE.Vector3(0, 1, 0);
  const rumpf = new THREE.Matrix4(), glied = new THREE.Matrix4(), schieb = new THREE.Matrix4();
  const v = new THREE.Vector3(), eng = new THREE.Vector3(), voll = new THREE.Vector3();
  const spuren = new Map();

  function wegschleudern(p, st, vx, vz, wucht) {
    const dx = p.ort.x - st.x, dz = p.ort.z - st.z, weit = Math.hypot(dx, dz) || 1;
    p.flug.set(vx * 1.05 + (dx / weit) * SCHWUNG, 2.6 + Math.min(wucht, 35) * 0.26, vz * 1.05 + (dz / weit) * SCHWUNG);
    p.wirbel.set((Math.random() - 0.5) * 15, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 15);
    p.zustand = "fliegt";
  }

  function bewege(p, dt) {
    if (p.zustand === "geht") {
      p.s += p.richtung * p.tempo * dt;
      p.schritt += p.tempo * dt * 8.5;
      const [x, z] = umRand(p.block, p.s);
      if (Math.hypot(x - p.ort.x, z - p.ort.z) > 1e-4) p.blickt = Math.atan2(p.ort.x - x, p.ort.z - z);
      p.ort.set(x, NABE, z);
      p.lage.setFromAxisAngle(achseY, p.blickt);
    } else if (p.zustand === "fliegt") {
      p.flug.y -= SCHWERE * dt;
      p.ort.addScaledVector(p.flug, dt);
      p.lage.premultiply(q.setFromEuler(euler.set(p.wirbel.x * dt, p.wirbel.y * dt, p.wirbel.z * dt)));
      if (p.ort.y > 0.2 || p.flug.y > 0) return;
      p.ort.y = 0.2;
      if (p.flug.y < -5) {
        p.flug.set(p.flug.x * 0.5, -p.flug.y * 0.35, p.flug.z * 0.5);
        p.wirbel.multiplyScalar(0.5);
      } else {
        p.zustand = "liegt";
        p.pause = 2 + Math.random() * 2.5;
        p.lage.setFromAxisAngle(achseY, p.blickt).multiply(q.setFromAxisAngle(achseX, Math.PI / 2));
      }
    } else if (p.zustand === "liegt") {
      p.pause -= dt;
      if (p.pause <= 0) p.zustand = "heim";
    } else {
      const [x, z] = umRand(p.block, p.s);
      const dx = x - p.ort.x, dz = z - p.ort.z, weit = Math.hypot(dx, dz);
      if (weit < 0.15) { p.zustand = "geht"; return; }
      const zug = Math.min(weit, 1.8 * dt);
      p.ort.set(p.ort.x + (dx / weit) * zug, NABE, p.ort.z + (dz / weit) * zug);
      p.blickt = Math.atan2(-dx, -dz);
      p.schritt += dt * 14;
      p.lage.setFromAxisAngle(achseY, p.blickt);
    }
  }

  function male(p, nr) {
    const m = MASS * p.gross;
    rumpf.compose(p.ort, p.lage, voll.setScalar(m));
    rumpf.multiply(schieb.makeTranslation(0, -NABE / MASS, 0));
    const laeuft = p.zustand === "geht" || p.zustand === "heim";
    GLIEDER.forEach((g, k) => {
      const winkel = !g.pendel ? 0 : laeuft ? Math.sin(p.schritt) * 0.65 * g.pendel : p.zustand === "fliegt" ? 2.3 * g.pendel : 0;
      q.setFromAxisAngle(achseX, winkel);
      v.set(0, g.tief || 0, g.vor || 0).applyQuaternion(q);
      v.x += g.x; v.y += g.y; v.z += g.z;
      glied.compose(v, q, g.s ? eng.fromArray(g.s) : eng.setScalar(1)).premultiply(rumpf);
      const netz = netze[g.form];
      netz.setMatrixAt(nr * (netz.count / PLAETZE) + ordnung[k], glied);
    });
  }

  let umzug = 0;
  function verteile(blick) {
    const nah = bloecke.filter(b => Math.hypot(b.x - blick.x, b.z - blick.z) < SICHT);
    if (!nah.length) return;
    const dicht = new Map(nah.map(b => [b, 0]));
    for (const p of leute) if (dicht.has(p.block)) dicht.set(p.block, dicht.get(p.block) + 1);
    leute.forEach((p, nr) => {
      if (p.block && Math.hypot(p.ort.x - blick.x, p.ort.z - blick.z) < SICHT + 35) return;
      const [leer, wie] = [...dicht].reduce((a, b) => (b[1] < a[1] ? b : a));
      dicht.set(leer, wie + 1);
      ansiedeln(p, nr, leer);
    });
  }

  return {
    leute,
    takt(dt, blick, stoesser = [], beimTreffer) {
      if (!(dt > 0)) return;
      umzug -= dt;
      if (umzug <= 0) { umzug = 0.6; verteile(blick); }
      const bewegt = [];
      for (const st of stoesser) {
        const vorher = spuren.get(st.wer);
        const vx = st.vx ?? (vorher ? (st.x - vorher.x) / dt : 0), vz = st.vz ?? (vorher ? (st.z - vorher.z) / dt : 0);
        spuren.set(st.wer, { x: st.x, z: st.z });
        const wucht = Math.hypot(vx, vz);
        if (wucht > 2.5 && wucht < 150) bewegt.push({ st, vx, vz, wucht });
      }
      leute.forEach((p, nr) => {
        if (!p.block) return;
        if (p.zustand !== "fliegt") {
          for (const { st, vx, vz, wucht } of bewegt) {
            if (Math.abs(st.y - p.ort.y) > 1.6 || Math.hypot(p.ort.x - st.x, p.ort.z - st.z) > st.r) continue;
            wegschleudern(p, st, vx, vz, wucht);
            beimTreffer?.(p, wucht);
            break;
          }
        }
        bewege(p, dt);
        male(p, nr);
      });
      for (const n of Object.values(netze)) n.instanceMatrix.needsUpdate = true;
    }
  };
}
