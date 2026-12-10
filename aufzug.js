const L = (de, en) => (window.WG ? WG.L(de, en) : de);

export function erzeugeAufzug() {
  let fenster = null, anker = null;

  function zu() {
    fenster?.remove();
    fenster = anker = null;
    removeEventListener("keydown", raus, true);
  }
  function raus(e) {
    if (e.key !== "Escape") return;
    e.stopImmediatePropagation();
    zu();
  }

  return {
    zu,
    offen: () => !!fenster,
    oeffne({ etagen, hier, steht, waehle }) {
      zu();
      anker = { x: steht.x, y: steht.y, z: steht.z };
      fenster = document.createElement("div");
      fenster.id = "aufzugFenster";
      const kopf = document.createElement("header");
      const titel = Object.assign(document.createElement("strong"), { textContent: L("Aufzug", "Lift") });
      const weg = Object.assign(document.createElement("button"), { type: "button", textContent: "×", onclick: zu });
      kopf.append(titel, weg);
      const tasten = document.createElement("div");
      for (let n = etagen - 1; n >= 0; n--) {
        const t = document.createElement("button");
        t.type = "button";
        t.textContent = n === 0 ? L("EG", "G") : String(n);
        t.disabled = n === hier;
        if (n === etagen - 1) t.className = "spitze";
        t.onclick = () => { zu(); waehle(n); };
        tasten.append(t);
      }
      fenster.append(kopf, tasten);
      document.body.append(fenster);
      addEventListener("keydown", raus, true);
    },
    pruefe(wer) {
      if (anker && (!wer || Math.hypot(wer.x - anker.x, wer.y - anker.y, wer.z - anker.z) > 2.5)) zu();
    }
  };
}
