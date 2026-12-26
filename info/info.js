const { L, lang } = window.WG;
const $ = s => document.querySelector(s);
const neu = (tag, text = "", mehr) => Object.assign(document.createElement(tag), { textContent: text }, mehr);

$("#sprache").textContent = lang === "de" ? "EN" : "DE";
$("#sprache").onclick = () => window.WG.set(lang === "de" ? "en" : "de");

const reiter = [...document.querySelectorAll("[role=tab]")];
function zeigen() {
  const ziel = reiter.find(r => r.hash === location.hash) ?? reiter[0];
  for (const r of reiter) {
    const dran = r === ziel;
    r.setAttribute("aria-selected", dran);
    $(r.hash).hidden = !dran;
  }
  scrollTo(0, 0);
}
addEventListener("hashchange", zeigen);
zeigen();

const szenen = [
  ["day", "Tag", "Day", "Ein von Spielern gebauter Jet über dem Meer.", "A player-built jet over the sea."],
  ["crew", "Mitfahrer", "Crew", "Sitze werden geteilt, andere fahren mit.", "Seats are shared, others ride along."],
  ["space", "All", "Space", "Weit oben ist man schwerelos.", "High up you are weightless."],
  ["blast", "Fight", "Fight", "Treffer reissen Teile ab.", "Hits tear parts off."],
  ["night", "Abend", "Dusk", "Die Welt hat Tag und Nacht.", "The world has day and night."],
];
szenen.forEach(([id, de, en, satzDe, satzEn], nr) => {
  const k = neu("button", "", { type: "button" });
  k.append(neu("img", "", { src: `jw-${id}.webp`, alt: "", loading: "lazy" }), neu("span", L(de, en)));
  k.onclick = () => {
    $("#bild").src = `jw-${id}.webp`;
    $("#bild").alt = $("#bildtext").textContent = L(satzDe, satzEn);
    for (const b of $("#filmstreifen").children) b.setAttribute("aria-pressed", b === k);
  };
  $("#filmstreifen").append(k);
  if (!nr) k.click();
});

const gruppen = { rahmen: ["Rahmen", "Frame", "#8d99a8"], fahren: ["Antrieb", "Drive", "#ffb547"], luft: ["Luft", "Air", "#6ec6ff"], waffe: ["Fight", "Fight", "#ff6a5c"], extra: ["Extras", "Extras", "#7fe0a3"] };

const teile = [
  ["rahmen", "Sitz", "Seat", "Hier sitzt du. Beliebig viele, der erste legt vorne fest.", "You sit here. As many as you like, the first one defines the front.", "X"],
  ["rahmen", "Block und Schräge", "Block and slope", "Verkleidung und Rahmen.", "Body and frame."],
  ["rahmen", "Panzerblock", "Armour block", "Sehr schwer, hält Sprengungen aus.", "Very heavy, survives explosions."],
  ["rahmen", "Sollbruchstelle", "Breakaway joint", "Hält, bis du die Taste drückst.", "Holds until you press its key.", "1"],
  ["rahmen", "Leiter", "Ladder", "Zu Fuss hochklettern.", "Climb it on foot.", "W / S"],
  ["fahren", "Motor", "Engine", "Treibt die Räder an, egal wo er sitzt. PS einstellbar.", "Drives the wheels wherever it sits. Power adjustable.", "M"],
  ["fahren", "Lenkrad", "Steered wheel", "Lenkwinkel einstellbar.", "Adjustable steering angle.", "A / D"],
  ["fahren", "Starres Rad", "Fixed wheel", "Rollt geradeaus, angetrieben oder frei.", "Rolls straight, driven or free."],
  ["fahren", "Einkaufswagenrad", "Caster", "Dreht sich frei um 360 Grad.", "Swivels freely."],
  ["fahren", "Treibstofftank", "Fuel tank", "Versorgt, was fest mit ihm verbunden ist.", "Feeds whatever is firmly connected to it.", "K"],
  ["luft", "Tragfläche", "Wing", "Auftrieb bei Anstellwinkel, ab ca. 17 Grad reisst die Strömung ab.", "Lifts at an angle of attack, stalls around 17 degrees."],
  ["luft", "Steuerfläche", "Control surface", "Nicken, Rollen oder Gieren.", "Pitch, roll or yaw.", "Q E"],
  ["luft", "Propellermotor", "Propeller engine", "Gas bleibt eingestellt, im Weltraum ohne Schub.", "Throttle stays set, no thrust in space.", "G / H"],
  ["luft", "Triebwerk", "Thruster", "Schub, solange die Taste gehalten wird.", "Thrust while the key is held.", "Shift"],
  ["luft", "Raketentriebwerk", "Rocket engine", "Sehr stark, wenige Sekunden, lädt nach.", "Very strong, a few seconds, recharges.", "R"],
  ["luft", "Fallschirm", "Parachute", "Je schneller, desto mehr Bremswirkung.", "The faster you fall, the harder it brakes.", "P"],
  ["waffe", "Geschütz", "Cannon", "Kaliber 25 bis 155 mm, nur im Fight.", "Calibre 25 to 155 mm, Fight only."],
  ["waffe", "Munitionslager", "Ammo store", "HE, AP oder HEAT. Bei Treffer explodiert der Rest.", "HE, AP or HEAT. Explodes when hit.", "C"],
  ["waffe", "Richtmotor", "Aim motor", "Richtet die Waffe auf den Mauszeiger.", "Points the weapon at your cursor."],
  ["waffe", "Explosive", "Explosive", "Kappt Verbindungen im Umkreis.", "Cuts connections around it.", "Z"],
  ["extra", "Kamera", "Camera", "Ansicht durch die Linse, auch wenn du ausgestiegen bist.", "View through the lens, even when you are out.", "V"],
  ["extra", "Scheinwerfer", "Headlight", "Farbe einstellbar.", "Adjustable colour.", "L"],
  ["extra", "Stellmotor", "Servo", "Dreht alles, was oben dran hängt.", "Rotates whatever hangs on top.", "Q E"],
  ["extra", "Nebel und Auspuff", "Smoke and exhaust", "Farbe einstellbar.", "Adjustable colour.", "F"],
];

let wahl = "alle";
function auslegen() {
  const q = $("#suche").value.trim().toLowerCase();
  const passt = teile.filter(t => (wahl === "alle" || t[0] === wahl) && `${L(t[1], t[2])} ${L(t[3], t[4])}`.toLowerCase().includes(q));
  $("#kisten").replaceChildren(...passt.map(t => {
    const k = neu("button", L(t[1], t[2]), { type: "button" });
    k.style.setProperty("--farbe", gruppen[t[0]][2]);
    k.onclick = () => beschreiben(t, k);
    return k;
  }));
  if (passt.length) $("#kisten").firstChild.click();
  else $("#zettel").replaceChildren(neu("p", L("Nichts gefunden.", "Nothing found.")));
}
function beschreiben([gruppe, de, en, satzDe, satzEn, taste], knopf) {
  for (const b of $("#kisten").children) b.setAttribute("aria-pressed", b === knopf);
  const z = $("#zettel");
  z.style.setProperty("--farbe", gruppen[gruppe][2]);
  z.replaceChildren(neu("h3", L(de, en)), neu("p", L(satzDe, satzEn)));
  if (taste) {
    const p = neu("p", L("Vorgabe ", "Default "), { className: "leise" });
    p.append(neu("kbd", taste));
    z.append(p);
  }
}
for (const [id, [de, en]] of [["alle", ["Alle", "All"]], ...Object.entries(gruppen)]) {
  const k = neu("button", L(de, en), { type: "button" });
  k.setAttribute("aria-pressed", id === wahl);
  k.onclick = () => {
    wahl = id;
    for (const b of $("#filter").children) b.setAttribute("aria-pressed", b === k);
    auslegen();
  };
  $("#filter").append(k);
}
$("#suche").oninput = auslegen;
auslegen();

const weich = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const stufen = [
  [100000, "Weltraum. Keine Luft, schwerelos, Schub braucht Rakete oder Triebwerk.", "Space. No air, weightless, only rockets and thrusters push."],
  [60000, "Die Schwerkraft blendet aus, der Himmel ist fast schwarz.", "Gravity fades out, the sky is nearly black."],
  [30000, "Kaum noch Luft. Flügel tragen nur bei sehr hohem Tempo.", "Hardly any air. Wings only lift at very high speed."],
  [8000, "Dünne Luft. Alles, was Luft braucht, lässt deutlich nach.", "Thin air. Everything that needs air gets clearly weaker."],
  [0, "Über Gelände und Wolken. Die Luft nimmt langsam ab.", "Over terrain and clouds. The air slowly thins."],
];

function steigen() {
  const h = +$("#regler").value;
  const luft = Math.exp(-h / 8500) * (1 - weich(70000, 100000, h));
  $("#meter").textContent = h < 10000 ? `${h} m` : `${(h / 1000).toLocaleString(lang)} km`;
  const [, de, en] = stufen.find(s => h >= s[0]);
  $("#zone").textContent = L(de, en);
  $("#wirkung").replaceChildren(...[
    [L("Tragflächen und Ruder", "Wings and rudders"), luft],
    [L("Propeller", "Propeller"), luft],
    [L("Fallschirm", "Parachute"), luft],
    [L("Schwerkraft", "Gravity"), 1 - weich(60000, 100000, h)],
    [L("Triebwerk und Rakete", "Thruster and rocket"), 1],
  ].map(([name, anteil]) => {
    const li = neu("li", name);
    const zahl = anteil > 0 && anteil < 0.01 ? "<1 %" : `${Math.round(anteil * 100)} %`;
    li.append(neu("meter", "", { value: anteil }), neu("b", zahl));
    return li;
  }));
  $("#himmel").style.setProperty("--tief", weich(0, 80000, h) ** 0.6);
}
$("#regler").oninput = steigen;
steigen();

const belegung = {
  maus: ["Maus und Tastatur", "Mouse and keyboard", [
    ["Teil setzen / entfernen", "Place / remove part", "Linksklick / Rechtsklick", "Left click / right click"],
    ["Teil einstellen", "Part settings", "Mittelklick oder Alt + Klick", "Middle click or Alt + click"],
    ["Teil drehen / kippen", "Rotate / tilt", "R / T"],
    ["Verbindungen prüfen", "Check connections", "V"],
    ["Rückgängig", "Undo", "Strg + Z", "Ctrl + Z"],
    ["Bauen oder fahren", "Build or drive", "Tab"],
    ["Fahren", "Drive", "W A S D"],
    ["Bremse", "Brake", "Leertaste", "Space"],
    ["Ein- und aussteigen", "Get in and out", "X"],
    ["Ansicht", "Camera view", "C"],
    ["Neu starten", "Reset", "Rücktaste", "Backspace"],
    ["Chat", "Chat", "Enter"],
  ]],
  hand: ["Handy und Tablet", "Phone and tablet", [
    ["Fahren", "Drive", "Joystick links", "Joystick on the left"],
    ["Bremse und Teile", "Brake and parts", "Knöpfe rechts", "Buttons on the right"],
    ["Zielen", "Aim", "Ziel antippen", "Tap the target"],
    ["Einsteigen", "Get in", "Sitz antippen", "Tap a seat"],
  ]],
};
function belegen(art) {
  $("#tasten").replaceChildren(...belegung[art][2].map(([de, en, wieDe, wieEn]) => {
    const tr = neu("tr");
    tr.append(neu("th", L(de, en)), neu("td", L(wieDe, wieEn ?? wieDe)));
    return tr;
  }));
  for (const b of $("#geraete").children) b.setAttribute("aria-pressed", b.dataset.art === art);
}
for (const [art, [de, en]] of Object.entries(belegung)) {
  const k = neu("button", L(de, en), { type: "button", onclick: () => belegen(art) });
  k.dataset.art = art;
  $("#geraete").append(k);
}
belegen(matchMedia("(pointer: coarse)").matches ? "hand" : "maus");
