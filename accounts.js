
import { NAMEN, bereinigeLook } from "./look.js";
import { kroxKonto } from "./krox-konto.js";

const L = (de, en) => (window.WG ? WG.L(de, en) : de);
const LOOK_FELDER = ["kleidung", "frisur", "haar", "haut", "koerper", "mund"];
const HOST = "krox-accounts.kroxenstudios.workers.dev";
const params = new URLSearchParams(location.search);
function gueltigeAccountsBasis(raw) {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    if (u.hostname === HOST) return u.origin;
    if ((u.hostname === "localhost" || u.hostname === "127.0.0.1") && u.port === "8799") return u.origin;
    return null;
  } catch {
    return null;
  }
}
const accountsBasis = gueltigeAccountsBasis(params.get("accounts"));
const BASE = accountsBasis || (location.port === "8787" || location.port === "8799" ? `${location.protocol}//${location.hostname}:8799` : `https://${HOST}`);
const TOKEN_KEY = "krox-token", USER_KEY = "krox-user", SYNC_KEY = "krox-sync";

const REF_KEY = "krox-ref";
{
  const r = String(params.get("ref") || "").toUpperCase().replace(/[^A-Z2-9]/g, "");
  if (r.length === 8) { try { localStorage.setItem(REF_KEY, r); } catch {} }
}

const store = {
  get: k => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
  del: k => { try { localStorage.removeItem(k); } catch {} }
};

const zugang = kroxKonto({ client: "junkwing", basis: BASE, token: () => store.get(TOKEN_KEY) });

const SUPPORT = "KroxenStudios@proton.me";
const FEHLER = {
  faktor_noetig: ["Dafür brauchst du kurz deinen zweiten Faktor.", "This briefly needs your second factor."],
  passwort_noetig: ["Du bist per Anklopfen angemeldet. Dafür braucht es dein Passwort.", "You signed in by knocking. This needs your password."],
  login_falsch: ["Benutzername oder Passwort falsch.", "Wrong username or password."],
  zu_viele_versuche: ["Zu viele Versuche. Bitte später erneut probieren.", "Too many attempts. Please try again later."],
  name_vergeben: ["Dieser Benutzername ist schon vergeben.", "This username is already taken."],
  name_ungueltig: ["Benutzername: 3–20 Zeichen aus a–z, 0–9, _ und -.", "Username: 3–20 characters from a–z, 0–9, _ and -."],
  garage_voll: ["Die Garage ist voll (maximal 12 Fahrzeuge).", "The garage is full (12 vehicles max)."],
  plan_ungueltig: ["Der Bauplan ist ungültig oder zu groß.", "The build is invalid or too large."],
  karte_ungueltig: ["Die Karte ist ungültig (mindestens 1 Basis und 2 Startpunkte nötig).", "The map is invalid (needs at least 1 base and 2 spawn points)."],
  zu_viele_karten: ["Du hast die maximale Zahl veröffentlichter Karten erreicht (15).", "You reached the maximum number of published maps (15)."],
  nicht_angemeldet: ["Du bist nicht angemeldet.", "You are not signed in."],
  zu_gross: ["Zu viele Daten.", "Too much data."],
  name_reserviert: ["Dieser Name ist reserviert.", "This name is reserved."],
  titel_ungueltig: ["Der Titel braucht mindestens 3 Zeichen.", "The title needs at least 3 characters."],
  sitz_fehlt: ["Das Fahrzeug braucht mindestens einen Sitz.", "The vehicle needs at least one seat."],
  zu_viele_wartend: ["Du hast schon 5 Fahrzeuge in der Prüfung. Bitte warte auf die Freigabe.", "You already have 5 vehicles awaiting review. Please wait for approval."],
  zu_viele_modelle: ["Du hast die maximale Zahl veröffentlichter Fahrzeuge erreicht (30).", "You reached the maximum number of published vehicles (30)."],
  nicht_gefunden: ["Nicht gefunden.", "Not found."],
  schon_vorhanden: ["Es gibt schon eine Anfrage oder Freundschaft.", "There is already a request or friendship."],
  zu_viele_freunde: ["Die Freundesliste ist voll (100).", "The friends list is full (100)."],
  zu_viele_anfragen: ["Du hast schon 20 offene Anfragen.", "You already have 20 open requests."],
  eigenes_modell: ["Eigene Fahrzeuge kannst du nicht bewerten.", "You cannot rate your own vehicles."],
  nicht_verfuegbar: ["Gerade nicht verfügbar.", "Not available right now."],
  text_kurz: ["Bitte etwas mehr schreiben.", "Please write a bit more."],
  kein_entwickler: ["Kein aktiver Entwicklerzugang.", "No active developer access."],
  station_voll: ["Mehr Dauerobjekte gehen nicht. Entferne zuerst eines.", "No more persistent objects possible. Remove one first."],
  station_teile: ["Waffen, Sprengladungen und Raketen gehen bei Stationen nicht.", "Weapons, explosives and rockets are not allowed on stations."],
  ort_ungueltig: ["An diesem Ort geht das nicht.", "Not possible at this location."],
  ort_gesperrt: ["Direkt bei den Parkplätzen darf nichts dauerhaft stehen.", "Nothing may stay right at the parking lots."],
  ort_belegt: ["Zu nah an einem anderen Dauerobjekt (40 m Abstand).", "Too close to another persistent object (40 m spacing)."],
  zu_weit_voraus: ["Höchstens 90 Tage im Voraus.", "At most 90 days in advance."],
  geschuetzt: ["Das Betreiber-Konto lässt sich hier nicht löschen.", "The operator account cannot be deleted here."],
  gesperrt: [`Dieses Konto wurde vom Moderator gesperrt. Support: ${SUPPORT}`, `This account was suspended by a moderator. Support: ${SUPPORT}`],
  netz_gesperrt: [`Dein Netz ist für Konten gesperrt. Support: ${SUPPORT}`, `Accounts are blocked from your network. Support: ${SUPPORT}`],
  blockiert: ["Du hast dieses Konto blockiert.", "You have blocked this account."],
  schon_gemeldet: ["Das hast du schon gemeldet.", "You already reported this."],
  bild_ungueltig: ["Das Vorschaubild ist ungültig.", "The preview image is invalid."],
  zu_viele_blockiert: ["Du kannst höchstens 200 Konten blockieren.", "You can block at most 200 accounts."],
  code_ungueltig: ["Dieser Code ist ungültig, abgelaufen oder aufgebraucht.", "This code is invalid, expired or used up."],
  code_benutzt: ["Diesen Code hast du schon eingelöst.", "You already redeemed this code."],
  schon_gekauft: ["Dieses Paket gehört dir schon.", "You already own this pack."],
  zu_wenig_coins: ["Dafür hast du nicht genug Coins.", "You do not have enough coins."],
  paket_fehlt: ["Das Fahrzeug nutzt Teile aus einem Paket, das du nicht besitzt (siehe Shop).", "The vehicle uses parts from a pack you do not own (see the shop)."]
};
const minutenText = sek => {
  const min = Math.max(1, Math.ceil((Number(sek) || 900) / 60));
  return L(`${min} Minute${min === 1 ? "" : "n"}`, `${min} minute${min === 1 ? "" : "s"}`);
};
const fehlerText = (code, daten) => {
  if (code === "zu_viele_versuche" && daten?.retry) {
    return L(`Zu viele Versuche. Aus Sicherheitsgründen ist das für ${minutenText(daten.retry)} gesperrt (Request-Timeout).`,
      `Too many attempts. For security this is blocked for ${minutenText(daten.retry)} (request timeout).`);
  }
  if (code === "login_falsch" && daten && typeof daten.left === "number") {
    return daten.left > 0
      ? L(`Benutzername oder Passwort falsch. Noch ${daten.left} Versuch${daten.left === 1 ? "" : "e"}, danach ${minutenText(900)} Pause.`, `Wrong username or password. ${daten.left} attempt${daten.left === 1 ? "" : "s"} left, then a ${minutenText(900)} timeout.`)
      : L(`Benutzername oder Passwort falsch. Die Anmeldung ist jetzt für ${minutenText(daten.retry)} gesperrt (Request-Timeout).`, `Wrong username or password. Sign-in is now blocked for ${minutenText(daten.retry)} (request timeout).`);
  }
  const e = FEHLER[code];
  return e ? L(e[0], e[1]) : L("Der Server ist gerade nicht erreichbar.", "The server is not reachable right now.");
};

const WARN_KEY = "krox-warnung";
function warnungLesen() {
  try { return JSON.parse(sessionStorage.getItem(WARN_KEY) || "null"); } catch { return null; }
}
function warnungText(w) {
  const zeit = w.zuletzt ? new Date(w.zuletzt).toLocaleString(WG?.lang === "en" ? "en-GB" : "de-DE", { dateStyle: "short", timeStyle: "short" }) : "";
  return L(`Seit deiner letzten Anmeldung gab es ${w.n} fehlgeschlagene Anmeldeversuche an deinem Konto${zeit ? " (zuletzt " + zeit + ")" : ""}. Warst du das nicht, ändere dein Passwort.`,
    `Since your last sign-in there ${w.n === 1 ? "was 1 failed sign-in attempt" : "were " + w.n + " failed sign-in attempts"} on your account${zeit ? " (latest " + zeit + ")" : ""}. If that was not you, change your password.`);
}

async function anfrage(method, pfad, body, token = store.get(TOKEN_KEY)) {
  let res;
  try {
    res = await fetch(BASE + pfad, {
      method,
      headers: { ...(body ? { "content-type": "application/json" } : {}), ...(token ? { authorization: "Bearer " + token } : {}) },
      body: body ? JSON.stringify(body) : undefined
    });
  } catch {
    throw new Error("netz");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) abmelden(false);
    const err = new Error(data.error || "fehler");
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

function lokalesProfil() {
  let ch = {};
  try { ch = JSON.parse(store.get("characterSettings") || "{}"); } catch {}
  const p = {};
  if (typeof ch.name === "string" && ch.name) p.name = ch.name.slice(0, 20);
  if (/^#[0-9a-f]{6}$/i.test(ch.color || "")) p.color = ch.color;
  if (LOOK_FELDER.some(k => ch[k])) Object.assign(p, bereinigeLook(ch));
  const settings = {};
  const lang = store.get("wg-lang");
  if (lang === "de" || lang === "en") settings.lang = lang;
  const v = store.get("bastelkarre-verbrauch");
  if (v === "0" || v === "1") settings.verbrauch = v === "1";
  if (Object.keys(settings).length) p.settings = settings;
  return p;
}

function profilUebernehmen(p) {
  const vorher = JSON.stringify(lokalesProfil());
  if (p.name || p.color || LOOK_FELDER.some(k => p[k])) {
    let ch = {};
    try { ch = JSON.parse(store.get("characterSettings") || "{}"); } catch {}
    if (p.name) ch.name = p.name; else delete ch.name;
    if (p.color) ch.color = p.color;
    for (const k of LOOK_FELDER) if (p[k]) ch[k] = p[k];
    store.set("characterSettings", JSON.stringify(ch));
  }
  if (p.settings?.lang) store.set("wg-lang", p.settings.lang);
  if (typeof p.settings?.verbrauch === "boolean") store.set("bastelkarre-verbrauch", p.settings.verbrauch ? "1" : "0");
  return JSON.stringify(lokalesProfil()) !== vorher;
}

let hooks = { getPlan: () => null, setPlan: () => {} };
let hud, knopf, dialog, inhalt;
let garage = [];
let freundeSet = new Set();
let klopft = false;

let blockiertSet = new Set();

async function ladeBlockiert() {
  if (!angemeldet()) { blockiertSet = new Set(); return; }
  try {
    blockiertSet = new Set((await anfrage("GET", "/blocks")).blocked.map(n => n.toLowerCase()));
  } catch {}
}

async function ladeFreunde() {
  if (!angemeldet()) { freundeSet = new Set(); return null; }
  try {
    const f = await anfrage("GET", "/friends");
    freundeSet = new Set(f.friends.map(n => n.toLowerCase()));
    return f;
  } catch {
    return null;
  }
}

const angemeldet = () => !!store.get(TOKEN_KEY);

let verwalter = false;
const stand = { coins: null, owned: new Set(), streak: 0, streakShow: true, fx: { bg: "", tag: "" }, dev: null, devOffen: 0, ref: null };
function standSetzen(teil) {
  if (typeof teil.coins === "number") stand.coins = teil.coins;
  if (Array.isArray(teil.owned)) stand.owned = new Set(teil.owned);
  if (typeof teil.streak === "number") stand.streak = teil.streak;
  if (typeof teil.streakShow === "boolean") stand.streakShow = teil.streakShow;
  if (teil.fx && typeof teil.fx === "object") stand.fx = { bg: String(teil.fx.bg || ""), tag: String(teil.fx.tag || "") };
  if (typeof teil.dev === "string") stand.dev = teil.dev;
  if (teil.ref && typeof teil.ref === "object") stand.ref = teil.ref;
  if (typeof teil.devOffen === "number") stand.devOffen = teil.devOffen;
  window.dispatchEvent(new Event("krox-stand"));
}
async function anmeldeTag() {
  if (!angemeldet()) return;
  try {
    await anfrage("POST", "/ping");
  } catch {}
}

function abmelden(server = true) {
  if (server) anfrage("POST", "/logout").catch(() => {});
  store.del(TOKEN_KEY);
  store.del(USER_KEY);
  verwalter = false;
  store.del("krox-admin");
  store.del(SYNC_KEY);
  garage = [];
  blockiertSet = new Set();
  freundeSet = new Set();
  stand.coins = null; stand.owned = new Set(); stand.streak = 0; stand.fx = { bg: "", tag: "" }; stand.dev = null; stand.devOffen = 0; stand.ref = null;
  window.dispatchEvent(new Event("krox-stand"));
  aktualisiereKnopf();
  if (dialog?.open) zeige();
}

function aktualisiereKnopf() {
  pflichtPruefen();
  if (!knopf) return;
  const u = store.get(USER_KEY);
  knopf.textContent = u ? u : L("Anmelden", "Sign in");
  knopf.title = u ? L("Konto", "Account") : L("Anmelden – Fortschritt auf allen Geräten", "Sign in – use your builds on all devices");
}

let neuLaden = false;
const ohneName = () => { try { return !JSON.parse(store.get("characterSettings") || "{}").name; } catch { return true; } };

async function nachAnmeldung(daten, frisch) {
  neuLaden = ohneName();
  try {
    if (daten.warnung && daten.warnung.n > 0) sessionStorage.setItem(WARN_KEY, JSON.stringify(daten.warnung));
    else sessionStorage.removeItem(WARN_KEY);
  } catch {}
  store.set(TOKEN_KEY, daten.token);
  store.set(USER_KEY, daten.username);
  aktualisiereKnopf();
  return abgleichen(frisch);
}

async function ankommen() {
  try {
    const d = await zugang.rueckkehr();
    if (!d) return false;
    store.del(REF_KEY);
    if (!await nachAnmeldung(d, !d.neu) && neuLaden) location.reload();
    return true;
  } catch (e) {
    hinweis = fehlerText(e.message);
    hinweisArt = "fehler";
    return false;
  }
}

function zurAnmeldung(eig = {}) {
  window.LADE?.merke();
  return zugang.anmelden({ ref: store.get(REF_KEY) || "", sprache: window.WG?.lang || "", ...eig });
}

async function abgleichen(frisch = false) {
  let me;
  try {
    me = await anfrage("GET", "/me");
  } catch {
    return false;
  }
  store.set(USER_KEY, me.username);
  standSetzen({ coins: me.coins, owned: me.owned, streak: me.streak, streakShow: me.streakShow, fx: me.fx, dev: me.dev, devOffen: me.devOffen, ref: me.ref });
  ladeFreunde();
  ladeBlockiert();
  verwalter = !!me.admin;
  verwalter ? store.set("krox-admin", "1") : store.del("krox-admin");
  klopft = !!me.klopft;
  garage = me.garage.filter(g => g.slot !== "auto");
  aktualisiereKnopf();

  const lokal = lokalesProfil();
  const hl = JSON.stringify(lokal);
  const letzter = store.get(SYNC_KEY);
  const cloudLeer = !me.profile || !Object.keys(me.profile).length;
  if (cloudLeer || (!frisch && letzter !== null && letzter !== hl)) {
    if (Object.keys(lokal).length) {
      try { await anfrage("PUT", "/profile", { profile: lokal }); } catch {}
    }
    store.set(SYNC_KEY, hl);
  } else {
    const geaendert = profilUebernehmen(me.profile);
    store.set(SYNC_KEY, JSON.stringify(lokalesProfil()));
    if (geaendert) { window.LADE?.merke(); location.reload(); return true; }
  }

  if (me.garage.some(g => g.slot === "auto")) {
    try {
      const cloud = await anfrage("GET", "/garage/auto");
      const lokalPlan = JSON.stringify(hooks.getPlan());
      if (cloud.data !== lokalPlan) {
        if (frisch && !confirm(L("In deinem Konto ist ein gespeichertes Fahrzeug. Dieses Gerät damit ersetzen?", "Your account has a saved vehicle. Replace the one on this device with it?"))) {
          planSpeichernJetzt();
        } else if (frisch || cloud.updated > (Number(store.get("krox-plan-t")) || 0)) {
          hooks.setPlan(cloud.data);
          store.set("krox-plan-t", String(cloud.updated));
        } else {
          planSpeichernJetzt();
        }
      }
    } catch {}
  } else if (hooks.getPlan()) {
    planSpeichernJetzt();
  }
  return false;
}

let planTimer = null;
function planSpeichern() {
  if (!angemeldet()) return;
  clearTimeout(planTimer);
  planTimer = setTimeout(planSpeichernJetzt, 4000);
}
async function planSpeichernJetzt() {
  if (!angemeldet()) return;
  try {
    const r = await anfrage("PUT", "/garage/auto", { name: "Auto", data: JSON.stringify(hooks.getPlan()) });
    store.set("krox-plan-t", String(r.updated));
  } catch {}
}

function el(tag, props = {}, ...kinder) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") e.className = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e[k] = v;
  }
  for (const k of kinder) e.append(k);
  return e;
}

let hinweis = "";
let hinweisArt = "";

function zeige() {
  inhalt.replaceChildren();
  if (!(pflicht && !angemeldet())) inhalt.append(el("button", { type: "button", class: "kontoZu", textContent: "✕", ariaLabel: L("Schließen", "Close"), onclick: () => dialog.close() }));
  const warnung = angemeldet() ? warnungLesen() : null;
  if (warnung) {
    inhalt.append(el("div", { class: "kontoMeldung fehler kontoWarnung", role: "alert" },
      el("b", { textContent: L("Achtung: Fehlversuche", "Warning: failed attempts") }),
      el("span", { textContent: warnungText(warnung) }),
      el("button", { type: "button", textContent: L("Verstanden", "Got it"), onclick: () => { try { sessionStorage.removeItem(WARN_KEY); } catch {} zeige(); } })));
  }

  if (angemeldet()) zeigeKonto();
  else zeigeFormular();
  inhalt.append(el("p", { class: "seitenFuss" }, el("a", { href: "datenschutz.html", target: "_blank", rel: "noopener", textContent: L("Datenschutz", "Privacy") }), " · ", el("a", { href: "lizenzen.html", target: "_blank", rel: "noopener", textContent: L("Lizenzen", "Licences") })));
}

function meldung() {
  return hinweis ? el("p", { class: "kontoMeldung " + hinweisArt, textContent: hinweis }) : "";
}

function setzeHinweis(text, art = "fehler") {
  hinweis = text;
  hinweisArt = art;
  zeige();
}

function charakterEditor() {
  let ch = {};
  try { ch = JSON.parse(store.get("characterSettings") || "{}"); } catch {}
  const z = { name: ch.name || "", color: /^#[0-9a-f]{6}$/i.test(ch.color || "") ? ch.color : "#62e6b2", ...bereinigeLook(ch) };
  const standardName = () => store.get(USER_KEY) || L("Gast", "Guest");
  const melden = () => window.dispatchEvent(new CustomEvent("krox-look", { detail: { name: z.name.trim() || standardName(), color: z.color, look: bereinigeLook(z) } }));

  const name = el("input", { type: "text", maxLength: 20, placeholder: standardName(), value: z.name, ariaLabel: L("Spielername", "Player name") });
  name.addEventListener("input", () => { z.name = name.value; melden(); });
  const farbe = el("input", { type: "color", value: z.color, ariaLabel: L("Kleidungsfarbe", "Clothing colour") });
  farbe.addEventListener("input", () => { z.color = farbe.value; melden(); });

  const speichern = el("button", { type: "submit", class: "primaer", textContent: L("Speichern", "Save") });
  const form = el("form", { class: "kontoForm", onsubmit: async e => {
    e.preventDefault();
    const neu = { ...ch, ...bereinigeLook(z), color: z.color };
    const n = z.name.trim().slice(0, 20);
    if (n) neu.name = n; else delete neu.name;
    store.set("characterSettings", JSON.stringify(neu));
    if (angemeldet()) await abgleichen(false);
    setzeHinweis(L("Gespeichert. Im Spiel gilt das Aussehen ab dem nächsten Beitritt.", "Saved. In the game it applies from your next join."), "ok");
  } },
    el("div", { class: "kontoCharakter" }, name, farbe),
    speichern);
  setTimeout(melden, 0);
  return el("div", { class: "kontoBox", id: "charakter" },
    el("h3", { textContent: L("Charakter", "Character") }), form,
    el("p", { class: "kontoInfo", textContent: L("Name und Outfit-Farbe sehen alle im Raum. Ohne Namen wird dein Kontoname benutzt, sonst „Gast“.", "Everyone in the room sees your name and outfit colour. Without a name your account name is used, otherwise “Guest”.") }));
}

const kontoLink = (teil, text) => el("a", { class: "kontoSeite", href: `${zugang.seite}#${teil}`, ...(pflicht ? {} : { target: "_blank", rel: "noopener" }), textContent: text });

function charakterBox() {
  if (!angemeldet()) return charakterEditor();
  return kontoLink("figur", L("Spielfigur anpassen →", "Customise your player →"));
}

function zeigeFormular() {
  inhalt.append(
    el("h2", { textContent: L("Anmelden", "Sign in") }),
    el("p", { class: "kontoInfo", textContent: L("Ein Konto ist freiwillig. Es speichert Name, Farbe, Einstellungen und deine Fahrzeuge, damit du sie auf jedem Gerät nutzen kannst. Es gilt auch im Messenger und in unseren anderen Spielen.", "An account is optional. It stores your name, colour, settings and vehicles so you can use them on any device. It also works in Messenger and our other games.") }),
    meldung(),
    el("div", { class: "kontoForm" },
      el("button", { type: "button", class: "primaer", textContent: L("Mit KroxenStudios-Konto anmelden", "Sign in with KroxenStudios account"), onclick: () => zurAnmeldung() }),
      el("button", { type: "button", textContent: L("Neues Konto erstellen", "Create an account"), onclick: () => zurAnmeldung({ neu: true }) })),
    charakterBox()
  );
}

function klopfHinweis() {
  return klopft ? el("div", { class: "kontoMeldung fehler", role: "alert" }, L("Jemand klopft an deinem Konto an. ", "Someone is knocking at your account. "),
    el("a", { href: zugang.seite, target: "_blank", rel: "noopener", textContent: L("Ansehen", "View") })) : "";
}

function zeigeKonto() {
  const liste = el("ul", { class: "kontoGarage" });
  if (!garage.length) liste.append(el("li", { class: "leer", textContent: L("Noch keine gespeicherten Fahrzeuge.", "No saved vehicles yet.") }));
  for (const g of garage) {
    liste.append(el("li", {},
      el("span", { textContent: g.name }),
      el("button", { type: "button", textContent: L("Laden", "Load"), onclick: async () => {
        try {
          const d = await anfrage("GET", "/garage/" + g.slot);
          hooks.setPlan(d.data);
          dialog.close();
        } catch (e) { setzeHinweis(fehlerText(e.message)); }
      } }),
      el("button", { type: "button", textContent: "✕", ariaLabel: L("Löschen", "Delete"), onclick: async () => {
        if (!confirm(L(`„${g.name}“ löschen?`, `Delete "${g.name}"?`))) return;
        try { await anfrage("DELETE", "/garage/" + g.slot); garage = garage.filter(x => x.slot !== g.slot); zeige(); } catch (e) { setzeHinweis(fehlerText(e.message)); }
      } })));
  }
  const nameFeld = el("input", { type: "text", maxLength: 30, placeholder: L("Name für das Fahrzeug", "Name for this vehicle") });
  const speichern = el("form", { class: "kontoSpeichern", onsubmit: async e => {
    e.preventDefault();
    const name = nameFeld.value.trim() || L("Fahrzeug", "Vehicle");
    const frei = Array.from({ length: 11 }, (_, i) => "s" + (i + 1)).find(s => !garage.some(g => g.slot === s));
    if (!frei) return setzeHinweis(fehlerText("garage_voll"));
    try {
      const r = await anfrage("PUT", "/garage/" + frei, { name, data: JSON.stringify(hooks.getPlan()) });
      garage.push({ slot: frei, name: r.name, updated: r.updated });
      setzeHinweis(L("Gespeichert.", "Saved."), "ok");
    } catch (err) { setzeHinweis(fehlerText(err.message)); }
  } }, nameFeld, el("button", { type: "submit", textContent: L("Aktuelles Fahrzeug speichern", "Save current vehicle") }));

  inhalt.append(
    el("h2", { textContent: `${store.get(USER_KEY) || ""}` }),
    chatZugang(),
    el("p", { class: "kontoInfo", textContent: L("Name, Farbe, Einstellungen und das zuletzt gebaute Fahrzeug werden automatisch synchronisiert.", "Name, colour, settings and your latest build sync automatically.") }),
    meldung(),
    klopfHinweis(),
    kontoLink("", L("Konto und Einstellungen: Profil, Freunde, Sicherheit →", "Account and settings: profile, friends, security →")),
    charakterBox(),
    el("h3", { textContent: L("Garage", "Garage") }), liste, speichern,
    el("div", { class: "kontoLinks" },
      el("button", { type: "button", textContent: L("Abmelden", "Sign out"), onclick: () => abmelden() }))
  );
}

function chatZugang() {
  const offen = Number(document.getElementById("chatBtn")?.dataset.ungelesen) || 0;
  return el("button", { type: "button", class: "kontoChat primaer", textContent: L("Chat mit Freunden", "Chat with friends") + (offen ? ` (${offen} ${L("neu", "new")})` : ""), onclick: () => {
    dialog.close();
    window.dispatchEvent(new Event("krox-chat"));
  } });
}

function baueOberflaeche() {
  hud = document.getElementById("hud");
  if (!hud) return;
  knopf = el("button", { type: "button", id: "kontoBtn", onclick: () => {
    hinweis = "";
    zeige();
    dialog.showModal();
    if (angemeldet()) abgleichen(false);
  } });
  const sprache = document.getElementById("langBtn");
  hud.insertBefore(knopf, sprache || null);

  inhalt = el("div", { class: "kontoInhalt" });
  dialog = el("dialog", { id: "kontoDialog" }, inhalt);
  // desktop-app: ohne konto geht es nicht weiter, esc und schliessen werden abgefangen
  dialog.addEventListener("cancel", e => { if (pflicht && !angemeldet()) e.preventDefault(); });
  dialog.addEventListener("close", () => { if (pflicht && !angemeldet()) pflichtPruefen(); });
  document.body.append(dialog);
  aktualisiereKnopf();
}

// in der desktop-app (einmal anmelden, token bleibt lokal gespeichert) ist ein konto pflicht
const pflicht = !!window.JUNKWING_DESKTOP;
function pflichtPruefen() {
  if (!pflicht || !dialog) return;
  document.body.classList.toggle("kontoPflicht", !angemeldet());
  if (angemeldet()) { if (dialog.open) dialog.close(); return; }
  if (!dialog.open) { offlineHinweis(); zeige(); dialog.showModal(); }
}
// ohne netz laesst sich kein konto anlegen oder anmelden: das steht dann gut sichtbar im dialog
function offlineHinweis() {
  if (navigator.onLine) { if (hinweisArt === "offline") { hinweis = ""; hinweisArt = ""; } return; }
  hinweis = L("Keine Internetverbindung. Für die erste Anmeldung brauchst du einmalig Internet – danach läuft Junkwing auch offline. Verbinde dich und versuche es erneut.",
    "No internet connection. You need to be online once for the first sign-in – after that Junkwing also works offline. Please connect and try again.");
  hinweisArt = "offline";
}
if (pflicht) {
  addEventListener("offline", () => { if (dialog?.open && !angemeldet()) { offlineHinweis(); zeige(); } });
  addEventListener("online", () => { if (dialog?.open && !angemeldet()) { offlineHinweis(); zeige(); } });
}

export const Konto = {
  async weiterleiten() {
    if (await ankommen()) return "index.html";
    return zugang.seite + location.hash.replace("charakter", "figur");
  },
  freunde: () => freundeSet,
  ladeFreunde,
  async ticket() {
    if (!angemeldet()) return null;
    try { return (await anfrage("POST", "/ticket")).ticket; } catch { return null; }
  },
  start(h) {
    hooks = h;
    baueOberflaeche();
    pflichtPruefen();
    ankommen().then(async da => {
      if (angemeldet()) await anmeldeTag();
      if (da) return;
      if (angemeldet()) return abgleichen(false);
      if (hinweis) knopf?.click();
    });
    zugang.zaehlen({ version: pflicht ? "desktop" : "web", beiKlopfen: () => { klopft = true; hooks.meldung?.(L("Jemand klopft an deinem Konto an. Öffne das Konto-Fenster.", "Someone is knocking at your account. Open the account window."), 12000); } });
  },
  stand,
  standSetzen,
  paketWarnung: fehlend => { if (fehlend?.length) hooks.paketWarnung?.(fehlend); },
  anmeldeTag,
  hochstufen: () => zurAnmeldung({ stufe: 2 }),
  hatPaket: id => stand.owned.has(id),
  refCode: () => store.get(REF_KEY),
  planGeaendert: planSpeichern,
  anfrage: (m, p, b) => anfrage(m, p, b),
  angemeldet,
  istAdmin: () => verwalter,
  darfSdk: () => verwalter || stand.dev === "sdk",
  benutzer: () => store.get(USER_KEY),
  plan: () => hooks.getPlan(),
  planSetzen: t => hooks.setPlan(t),
  fehlerText,
  warnungText: () => { const w = angemeldet() ? warnungLesen() : null; return w ? warnungText(w) : null; },
  basis: BASE,
  blockiert: () => blockiertSet,
  ladeBlockiert,
  async blockieren(name) {
    await anfrage("POST", "/blocks", { name });
    blockiertSet.add(String(name).toLowerCase());
    await ladeFreunde();
  },
  async entblocken(name) {
    await anfrage("DELETE", "/blocks/" + encodeURIComponent(name));
    blockiertSet.delete(String(name).toLowerCase());
  },
  oeffneKonto: () => knopf?.click()
};
