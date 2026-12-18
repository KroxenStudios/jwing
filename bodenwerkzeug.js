import * as THREE from "three";
import { GRENZEN, BODEN, imUmriss } from "./weltplatz.js";
import { STOFFE, markiereBoeden } from "./bodenstoffe.js";

const L = (de, en) => (window.WG ? WG.L(de, en) : de);
const rund = v => Math.round(v * 10) / 10;

export function erzeugeBodenWerkzeug({ el, scene, welt, d, netz, hoehe, melde, geaendert }) {
  let stoff = "sand";
  let entwurf = [], nr = -1, griff = -1, neuBauen = () => {};
  const marken = new THREE.Group();
  const weiss = new THREE.MeshBasicMaterial({ color: "#ffffff", depthTest: false });
  const gruen = new THREE.MeshBasicMaterial({ color: "#7dffa8", depthTest: false });
  const strich = new THREE.LineBasicMaterial({ color: "#ffb24a", depthTest: false });
  const kugel = new THREE.OctahedronGeometry(1.3);

  const liste = () => (welt().boeden ||= []);
  const gewaehlt = () => liste()[nr] || null;

  function male() {
    for (const m of [...marken.children]) { marken.remove(m); if (m.isLine) m.geometry.dispose(); }
    const b = gewaehlt();
    const ecken = b ? b.p : entwurf;
    const oben = ([x, z]) => new THREE.Vector3(x, hoehe(x, z) + 0.8, z);
    ecken.forEach((q, i) => {
      const m = new THREE.Mesh(kugel, i === griff ? gruen : weiss);
      m.position.copy(oben(q));
      m.renderOrder = 13;
      marken.add(m);
    });
    if (ecken.length < 2) return;
    const zug = (b ? [...ecken, ecken[0]] : ecken).flatMap((q, i, a) => {
      if (!i) return [];
      const von = a[i - 1], n = Math.max(1, Math.ceil(Math.hypot(q[0] - von[0], q[1] - von[1]) / 6));
      return Array.from({ length: n }, (_, k) => oben([von[0] + ((q[0] - von[0]) * (k + 1)) / n, von[1] + ((q[1] - von[1]) * (k + 1)) / n]));
    });
    zug.unshift(oben(ecken[0]));
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(zug), strich);
    l.renderOrder = 13;
    marken.add(l);
  }

  function anwenden() {
    markiereBoeden(d, liste());
    netz.frisch(0, d.n - 1, 0, d.n - 1);
    netz.huelle();
  }
  const frisch = () => { male(); neuBauen(); };
  const aendern = () => { geaendert(); anwenden(); frisch(); };

  function fertig() {
    if (entwurf.length < 3) return melde(L("Mindestens drei Punkte setzen.", "Set at least three points."), true);
    if (liste().length >= GRENZEN.boeden) return melde(L("Zu viele Flächen.", "Too many areas."), true);
    liste().push({ m: stoff, p: entwurf });
    entwurf = [];
    nr = liste().length - 1;
    griff = -1;
    aendern();
    melde(L("Fläche angelegt. Das Material lässt sich unten wechseln.", "Area created. The material can be changed below."));
  }

  function entferne() {
    const b = gewaehlt();
    if (!b) return false;
    if (griff >= 0 && b.p.length > 3) b.p.splice(griff, 1);
    else { liste().splice(nr, 1); nr = -1; }
    griff = -1;
    aendern();
    return true;
  }

  function stoffWahl(aktuell, bei) {
    return el("div", { class: "dekoWahl" }, ...BODEN.map(id => el("button", { type: "button", class: id === aktuell ? "an" : "", style: `border-left:10px solid ${STOFFE[id].farbe}`, onclick: () => bei(id) }, L(STOFFE[id].de, STOFFE[id].en))));
  }

  return {
    marken,
    klick(ort) {
      if (!ort) return;
      const q = [rund(ort.x), rund(ort.z)];
      const b = gewaehlt();
      if (b) {
        if (griff >= 0) { b.p[griff] = q; griff = -1; return aendern(); }
        const nah = b.p.findIndex(([x, z]) => Math.hypot(x - q[0], z - q[1]) < 6);
        if (nah >= 0) { griff = nah; frisch(); return melde(L("Punkt gewählt. Neue Stelle anklicken, Entf löscht ihn.", "Point picked. Click its new spot, Del removes it.")); }
      }
      if (!entwurf.length) {
        let treffer = -1;
        liste().forEach((f, i) => { if (imUmriss(f.p, q[0], q[1])) treffer = i; });
        if (treffer >= 0 || b) { nr = treffer; griff = -1; return frisch(); }
      }
      if (entwurf.length >= 3 && Math.hypot(entwurf[0][0] - q[0], entwurf[0][1] - q[1]) < 6) return fertig();
      if (entwurf.length >= GRENZEN.ecken) return melde(L("Zu viele Punkte.", "Too many points."), true);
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
      const b = gewaehlt();
      ziel.append(el("h3", {}, b ? `${L("Bodenfläche", "Ground area")} ${nr + 1}` : L("Neue Bodenfläche", "New ground area")));
      if (b) {
        ziel.append(stoffWahl(b.m, id => { b.m = id; aendern(); }),
          el("button", { type: "button", onclick: () => entferne() }, L("Löschen (Entf)", "Delete (Del)")),
          el("button", { type: "button", onclick: () => { nr = griff = -1; frisch(); } }, L("Auswahl aufheben", "Deselect")));
      } else {
        ziel.append(stoffWahl(stoff, id => { stoff = id; neuBauen(); }),
          el("button", { type: "button", class: "primaer", disabled: entwurf.length < 3, onclick: fertig }, L(`Fläche schließen (${entwurf.length} Punkte)`, `Close area (${entwurf.length} points)`)),
          el("div", { class: "hilfe" }, L("Material wählen, Punkte auf den Boden klicken, dann Enter oder den ersten Punkt erneut. Bei Überlappung gewinnt die später angelegte Fläche. Die Kanten folgen dem 16-m-Raster und sind weich. Klick in eine Fläche wählt sie.", "Pick a material, click points on the ground, then Enter or the first point again. The area created later wins where they overlap. Edges follow the 16 m grid and are soft. Clicking inside an area selects it.")));
      }
    },
    betrete() { entwurf = []; nr = griff = -1; scene.add(marken); male(); },
    verlasse() { entwurf = []; nr = griff = -1; scene.remove(marken); male(); },
    schliesse() { scene.remove(marken); }
  };
}
