import { TEILE, ZELLE, zellMitte, radRadius } from "./bau.js";
import { REIFEN, FELGEN_GUETE, reifenVon, gueteVon, radHub } from "./reifen.js";

const LUFTSPALT = 0.038;
const FUEHLER = 0.32;
const FUNKEN_VORRAT = 40;
const RICHTUNGEN = [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]];

const skalar = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

function drehe(q, [x, y, z]) {
  const tx = 2 * (q.y * z - q.z * y), ty = 2 * (q.z * x - q.x * z), tz = 2 * (q.x * y - q.y * x);
  return [x + q.w * tx + q.y * tz - q.z * ty, y + q.w * ty + q.z * tx - q.x * tz, z + q.w * tz + q.x * ty - q.y * tx];
}

export function kufenPunkte(parts, body) {
  if (!body.vc) return [];
  const raeder = body.parts.filter(i => TEILE[parts[i].t].rad);
  const radTief = Math.min(...raeder.map(i => zellMitte(parts[i])[1] - radRadius(parts[i]) - radHub(parts[i])));
  const belegt = new Set(body.parts.map(i => `${parts[i].x},${parts[i].y},${parts[i].z}`));
  const unten = [];
  for (const i of body.parts) {
    const p = parts[i];
    if (TEILE[p.t].rad || belegt.has(`${p.x},${p.y - 1},${p.z}`)) continue;
    const m = zellMitte(p);
    const sohle = m[1] - ZELLE / 2;
    if (sohle < radTief + 0.01) continue;
    unten.push([m[0] - body.ursprung[0], sohle - body.ursprung[1], m[2] - body.ursprung[2]]);
  }
  if (!unten.length) return [];
  const tiefste = Math.min(...unten.map(p => p[1]));
  const bauch = unten.filter(p => p[1] < tiefste + ZELLE * 1.5);
  const wahl = new Set();
  for (const [dx, dz] of RICHTUNGEN) {
    wahl.add(bauch.reduce((a, b) => (b[0] * dx + b[2] * dz - b[1] * 4 > a[0] * dx + a[2] * dz - a[1] * 4 ? b : a)));
  }
  return [...wahl];
}

function funke(veh, ort, tempo, staerke) {
  const topf = veh.funkenFlug ||= [];
  if (topf.length < FUNKEN_VORRAT) topf.push({ ort, tempo, staerke });
}

function gleite(veh, b, dt, filter) {
  const rb = b.rb, q = rb.rotation();
  const hoch = drehe(q, [0, 1, 0]);
  if (hoch[1] < 0.72 || !b.kufen.length) return;
  const t = rb.translation();
  const runter = { x: -hoch[0], y: -hoch[1], z: -hoch[2] };
  const treffer = [];
  const fest = c => filter(c) && (!c.parent() || c.parent().isFixed());
  for (const lokal of b.kufen) {
    const r = drehe(q, lokal);
    const sohle = [t.x + r[0], t.y + r[1], t.z + r[2]];
    const start = { x: sohle[0] + hoch[0] * FUEHLER, y: sohle[1] + hoch[1] * FUEHLER, z: sohle[2] + hoch[2] * FUEHLER };
    const h = veh.world.castRayAndGetNormal(new veh.R.Ray(start, runter), FUEHLER + LUFTSPALT, true, undefined, undefined, undefined, undefined, fest);
    if (!h) continue;
    const weit = h.timeOfImpact ?? h.toi;
    if (weit < 0.03 || h.normal.y < 0.6) continue;
    treffer.push({ sohle, tief: LUFTSPALT - (weit - FUEHLER), n: [h.normal.x, h.normal.y, h.normal.z] });
  }
  if (!treffer.length) return;
  const anteil = rb.mass() / Math.max(3, treffer.length);
  for (const { sohle, tief, n } of treffer) {
    const v = rb.velocityAtPoint({ x: sohle[0], y: sohle[1], z: sohle[2] });
    const flug = [v.x, v.y, v.z];
    const rein = skalar(flug, n);
    const soll = Math.min(2.4, Math.max(0, tief) * 36);
    if (rein >= soll) continue;
    const stoss = Math.min(2.2, soll - rein) * anteil * 0.95;
    rb.applyImpulseAtPoint({ x: n[0] * stoss, y: n[1] * stoss, z: n[2] * stoss }, { x: sohle[0], y: sohle[1], z: sohle[2] }, true);
    const quer = flug.map((a, k) => a - n[k] * rein);
    const schnell = Math.hypot(...quer);
    if (schnell < 3 || tief < LUFTSPALT * 0.5) continue;
    const brems = Math.min(stoss * 0.06, anteil * schnell * dt * 0.2) / schnell;
    rb.applyImpulse({ x: -quer[0] * brems, y: -quer[1] * brems, z: -quer[2] * brems }, true);
    funke(veh, sohle, quer, Math.min(1, schnell / 30 + tief * 6));
  }
}

function felgenFunken(veh, b) {
  for (const r of b.raeder) {
    if (r.reifen !== "keine" || !b.vc.wheelIsInContact(r.w)) continue;
    const c = b.vc.wheelContactPoint(r.w);
    if (!c) continue;
    const v = b.rb.velocityAtPoint(c);
    const schnell = Math.hypot(v.x, v.z);
    if (schnell > 2.5 && Math.random() < Math.min(0.9, schnell / 25)) funke(veh, [c.x, c.y + 0.03, c.z], [v.x, v.y, v.z], Math.min(1, schnell / 28));
  }
}

function steheFest(b, dt) {
  let schutz = 0, boden = null;
  for (const r of b.raeder) {
    if (!b.vc.wheelIsInContact(r.w)) continue;
    schutz += REIFEN[r.reifen].kippschutz;
    boden ||= b.vc.wheelContactNormal(r.w);
  }
  if (!schutz || !boden) return;
  const staerke = schutz / b.raeder.length;
  const q = b.rb.rotation(), w = b.rb.angvel();
  const hoch = drehe(q, [0, 1, 0]);
  const n = [boden.x, boden.y, boden.z];
  if (skalar(hoch, n) < 0.45) return;
  const laengs = drehe(q, b.laengs);
  const schief = skalar(kreuz(hoch, n), laengs);
  const rollt = skalar([w.x, w.y, w.z], laengs);
  const dazu = (schief * 22 - rollt * Math.min(0.9 / dt, 9)) * staerke * dt;
  b.rb.setAngvel({ x: w.x + laengs[0] * dazu, y: w.y + laengs[1] * dazu, z: w.z + laengs[2] * dazu }, true);
}

export function radWerte(p) {
  const reifen = reifenVon(p), guete = gueteVon(p);
  return { reifen, ...REIFEN[reifen], zug: REIFEN[reifen].zug * FELGEN_GUETE[guete].zug };
}

export function radZug(veh) {
  let summe = 0, n = 0;
  for (const b of veh.bodies) for (const r of b.raeder) if (r.antrieb) { summe += r.zug; n++; }
  return n ? summe / n : 1;
}

export function pflegeFahrwerk(veh, dt, filter) {
  if (veh.kin) return;
  for (const b of veh.bodies) {
    if (!b.vc || !b.raeder.length) continue;
    steheFest(b, dt);
    felgenFunken(veh, b);
    gleite(veh, b, dt, filter);
  }
}
