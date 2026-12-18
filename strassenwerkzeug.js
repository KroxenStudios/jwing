import * as THREE from "three";
import { GRENZEN } from "./weltplatz.js";
import { strassenKurve } from "./fightkarten.js";
import { baueStrassen } from "./strassenbild.js";

const L = (de, en) => (window.WG ? WG.L(de, en) : de);
const rund = v => Math.round(v * 10) / 10;

function abstand(kurve, x, z) {
  let best = Infinity;
  for (let i = 0; i < kurve.length - 1; i++) {
    const [ax, az] = kurve[i], [bx, bz] = kurve[i + 1];
    const ex = bx - ax, ez = bz - az, l2 = ex * ex + ez * ez;
    const t = l2 > 1e-9 ? Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / l2)) : 0;
    best = Math.min(best, Math.hypot(ax + ex * t - x, az + ez * t - z));
  }
  return best;
}

export function zurStrasse(strassen, x, z, reichweite = 150) {
  let best = null;
  for (const s of strassen || []) {
    const k = strassenKurve(s.p, 3);
    for (let i = 0; i < k.length - 1; i++) {
      const [ax, az] = k[i], [bx, bz] = k[i + 1];
      const ex = bx - ax, ez = bz - az, l2 = ex * ex + ez * ez;
      const t = l2 > 1e-9 ? Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / l2)) : 0;
      const px = ax + ex * t, pz = az + ez * t, dist = Math.hypot(px - x, pz - z);
      if (dist < reichweite && (!best || dist < best.dist)) best = { dist, px, pz };
    }
  }
  if (!best || best.dist < 0.01) return null;
  const grad = Math.atan2(best.px - x, best.pz - z) * 180 / Math.PI;
  return { ...best, r: ((Math.round(grad) % 360) + 360) % 360 };
}

export function erzeugeStrassenWerkzeug({ el, regler, scene, welt, hoehe, melde, geaendert }) {
  let breite = 8;
  let entwurf = [], nr = -1, griff = -1, bild = null, neuBauen = () => {};
  const marken = new THREE.Group();
  const weiss = new THREE.MeshBasicMaterial({ color: "#ffffff", depthTest: false });
  const gruen = new THREE.MeshBasicMaterial({ color: "#7dffa8", depthTest: false });
  const strich = new THREE.LineBasicMaterial({ color: "#ffd24a", depthTest: false });
  const kugel = new THREE.OctahedronGeometry(1.3);

  const liste = () => (welt().strassen ||= []);
  const gewaehlt = () => liste()[nr] || null;

  function male() {
    bild?.weg();
    bild = baueStrassen(scene, liste(), hoehe);
    for (const m of [...marken.children]) { marken.remove(m); if (m.isLine) m.geometry.dispose(); }
    const s = gewaehlt();
    const punkte = s ? s.p : entwurf;
    const oben = ([x, z]) => new THREE.Vector3(x, hoehe(x, z) + 0.7, z);
    punkte.forEach((q, i) => {
      const m = new THREE.Mesh(kugel, i === griff ? gruen : weiss);
      m.position.copy(oben(q));
      m.renderOrder = 13;
      marken.add(m);
    });
    if (punkte.length < 2) return;
    const zug = (s ? strassenKurve(punkte) : punkte).map(oben);
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(zug), strich);
    l.renderOrder = 13;
    marken.add(l);
  }
  const frisch = () => { male(); neuBauen(); };

  function fertig() {
    if (entwurf.length < GRENZEN.strassePunkte[0]) return melde(L("Mindestens zwei Punkte setzen.", "Set at least two points."), true);
    if (liste().length >= GRENZEN.strassen) return melde(L("Zu viele Straßen.", "Too many roads."), true);
    liste().push({ b: breite, p: entwurf });
    entwurf = [];
    nr = liste().length - 1;
    griff = -1;
    geaendert();
    frisch();
    melde(L("Straße angelegt. Punkte lassen sich verschieben.", "Road created. Points can be moved."));
  }

  function entferne() {
    const s = gewaehlt();
    if (!s) return false;
    if (griff >= 0 && s.p.length > GRENZEN.strassePunkte[0]) s.p.splice(griff, 1);
    else { liste().splice(nr, 1); nr = -1; }
    griff = -1;
    geaendert();
    frisch();
    return true;
  }

  function treffer(x, z) {
    let best = -1, bd = Infinity;
    liste().forEach((s, i) => {
      const d = abstand(strassenKurve(s.p), x, z);
      if (d <= s.b / 2 + 2 && d < bd) { bd = d; best = i; }
    });
    return best;
  }

  function verlaengere() {
    const s = gewaehlt();
    if (!s) return;
    entwurf = s.p.slice();
    breite = s.b;
    liste().splice(nr, 1);
    nr = griff = -1;
    geaendert();
    frisch();
    melde(L("Weiter klicken, Enter schließt ab.", "Keep clicking, Enter finishes."));
  }

  return {
    marken,
    klick(ort) {
      if (!ort) return;
      const q = [rund(ort.x), rund(ort.z)];
      const s = gewaehlt();
      if (s) {
        if (griff >= 0) { s.p[griff] = q; griff = -1; geaendert(); return frisch(); }
        const nah = s.p.findIndex(([x, z]) => Math.hypot(x - q[0], z - q[1]) < 5);
        if (nah >= 0) { griff = nah; frisch(); return melde(L("Punkt gewählt. Neue Stelle anklicken, Entf löscht ihn.", "Point picked. Click its new spot, Del removes it.")); }
      }
      if (!entwurf.length) {
        const t = treffer(q[0], q[1]);
        if (t >= 0 || s) { nr = t; griff = -1; return frisch(); }
      }
      if (entwurf.length >= GRENZEN.strassePunkte[1]) return melde(L("Zu viele Punkte.", "Too many points."), true);
      entwurf.push(q);
      frisch();
    },
    taste(k) {
      if (k === "enter") { if (entwurf.length) fertig(); return true; }
      if (k === "delete" || k === "backspace") { if (entwurf.length) { entwurf.pop(); frisch(); } else entferne(); return true; }
      if (k === "escape" && (entwurf.length || gewaehlt())) { entwurf = []; nr = griff = -1; frisch(); return true; }
      return false;
    },
    tafel(ziel, nachbauen) {
      neuBauen = nachbauen;
      const s = gewaehlt();
      ziel.append(el("h3", {}, s ? `${L("Straße", "Road")} ${nr + 1}` : L("Neue Straße", "New road")));
      const breiteRegler = regler(L("Breite (m)", "Width (m)"), s ? s.b : breite, GRENZEN.strasseBreite[0], GRENZEN.strasseBreite[1], 0.5, v => {
        if (s) { s.b = v; geaendert(); male(); } else breite = v;
      });
      if (s) {
        ziel.append(breiteRegler,
          el("div", { class: "hilfe" }, `${s.p.length} ${L("Punkte", "points")}`),
          el("button", { type: "button", onclick: verlaengere }, L("Weiterzeichnen", "Keep drawing")),
          el("button", { type: "button", onclick: () => entferne() }, L("Löschen (Entf)", "Delete (Del)")),
          el("button", { type: "button", onclick: () => { nr = griff = -1; frisch(); } }, L("Auswahl aufheben", "Deselect")));
      } else {
        ziel.append(breiteRegler,
          el("button", { type: "button", class: "primaer", disabled: entwurf.length < 2, onclick: fertig }, L(`Straße abschließen (${entwurf.length} Punkte)`, `Finish road (${entwurf.length} points)`)),
          el("div", { class: "hilfe" }, L("Punkte auf den Boden klicken, Enter schließt ab. Klick auf eine vorhandene Straße wählt sie. Das Band folgt dem Gelände, geformt wird es mit dem Geländewerkzeug.", "Click points on the ground, Enter finishes. Clicking an existing road selects it. The ribbon follows the terrain, shape it with the terrain tool.")));
      }
    },
    betrete() { entwurf = []; nr = griff = -1; scene.add(marken); male(); },
    verlasse() { entwurf = []; nr = griff = -1; scene.remove(marken); male(); },
    schliesse() { scene.remove(marken); bild?.weg(); bild = null; }
  };
}
