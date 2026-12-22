import { el } from "./profil.js";
import { raumName, raumTitel } from "./raeume.js";
import { abzeichenLeiste, streakKarte } from "./abzeichen.js";

const L = (de, en) => (window.WG ? WG.L(de, en) : de);

const BASIS = "https://messenger.kroxenstudios.workers.dev";
const TOKEN = "krox-msg-token";

const fehlerTexte = {
  kein_freund: ["Nur an Freunde.", "Friends only."],
  blockiert: ["Nicht möglich (blockiert).", "Not possible (blocked)."],
  stumm: ["Du bist stumm geschaltet.", "You are muted."],
  zu_viele_versuche: ["Zu schnell, kurz warten.", "Too fast, wait a moment."],
  text_lang: ["Text zu lang.", "Text too long."],
  partner_unbekannt: ["Diesen Nutzer findet der Chat nicht.", "The chat cannot find that user."],
  zu_viele_chats: ["Zu viele offene Chats.", "Too many open chats."],
  konten_fehler: ["Konten-Dienst gerade nicht erreichbar.", "Account service unavailable right now."],
  faktor_noetig: ["Der Chat braucht auf diesem Gerät einmal deinen zweiten Faktor.", "Chat needs your second factor once on this device."],
  passwort_noetig: ["Der Chat braucht dein Passwort, Anklopfen reicht nicht.", "Chat needs your password, knocking is not enough."],
  anmelden: ["Chat-Anmeldung fehlgeschlagen, bitte neu laden.", "Chat sign-in failed, please reload."],
  netz: ["Keine Verbindung zum Chat.", "No connection to the chat."],
};
const fehlerText = code => { const t = fehlerTexte[code]; return t ? L(t[0], t[1]) : L(`Das hat nicht geklappt (${code}).`, `That did not work (${code}).`); };

export function startMessenger({ konto, raum, wechseln }) {
  const hud = document.getElementById("hud");
  if (!hud) return;

  let tok = null;
  try { tok = localStorage.getItem(TOKEN); } catch {}
  let ws = null, wsVersuch = 0, wsTimer = null, pingTimer = null, letzterRaum = undefined;
  let freunde = [], chats = [], online = {}, aktiv = null, letzteId = 0, meineId = null, sperreBis = 0, huerde = null;
  let ansicht = "liste";

  const knopf = el("button", { type: "button", id: "chatBtn", title: L("Nachrichten an Freunde", "Messages to friends"), onclick: () => umschalten() });
  hud.insertBefore(knopf, document.getElementById("raumBtn") || document.getElementById("kontoBtn") || null);
  const inhalt = el("div", { class: "kontoInhalt" });
  const dialog = el("dialog", { id: "chatDialog" }, inhalt);
  dialog.addEventListener("close", () => { aktiv = null; });
  document.body.append(dialog);
  const toasts = el("div", { id: "chatToasts", ariaLive: "polite" });
  document.body.append(toasts);

  const ungelesen = () => chats.reduce((s, c) => s + (c.ungelesen || 0), 0);
  const beschriftung = () => {
    const n = ungelesen();
    knopf.textContent = L("Nachrichten", "Messages") + (n ? ` (${n})` : "");
    knopf.classList.toggle("neu", n > 0);
    knopf.dataset.ungelesen = n;
  };
  window.addEventListener("krox-chat", () => oeffnen());
  beschriftung();

  async function ticketHolen() {
    if (!konto.angemeldet() || huerde || Date.now() < sperreBis) return false;
    try {
      const t = (await konto.anfrage("POST", "/sso", { ziel: "messenger" })).ticket;
      const r = await fetch(BASIS + "/api/sso", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ticket: t }) });
      if (!r.ok) { sperreBis = Date.now() + 30000; return false; }
      tok = (await r.json()).token;
      try { localStorage.setItem(TOKEN, tok); } catch {}
      return true;
    } catch (e) {
      if (e.message === "faktor_noetig" || e.message === "passwort_noetig") huerde = e.message;
      sperreBis = Date.now() + 30000;
      return false;
    }
  }

  async function api(methode, pfad, daten, nochmal = true) {
    if (!tok && !(await ticketHolen())) { const e = new Error("anmelden"); e.code = "anmelden"; throw e; }
    const ziel = new URL(BASIS + "/api" + pfad);
    if (ziel.origin !== BASIS || !ziel.pathname.startsWith("/api/")) throw new Error("pfad");
    let r;
    try {
      r = await fetch(ziel, {
        method: methode,
        headers: { authorization: "Bearer " + tok, ...(daten ? { "content-type": "application/json" } : {}) },
        body: daten ? JSON.stringify(daten) : undefined,
      });
    } catch { const e = new Error("netz"); e.code = "netz"; throw e; }
    if (r.status === 401 && nochmal) { tok = null; return api(methode, pfad, daten, false); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.fehler || "fehler"); e.code = j.fehler || "fehler"; throw e; }
    return j;
  }

  function verbinden() {
    clearTimeout(wsTimer);
    if (ws || !tok || !konto.angemeldet()) return;
    let s;
    try { s = new WebSocket(BASIS.replace("https", "wss") + "/ws", ["bearer." + tok]); } catch { return; }
    ws = s;
    s.onopen = () => {
      wsVersuch = 0;
      letzterRaum = undefined;
      statusSenden();
      clearInterval(pingTimer);
      pingTimer = setInterval(() => { if (s.readyState === 1) s.send("ping"); }, 25000);
    };
    s.onmessage = ev => {
      if (ev.data === "pong") return;
      let m; try { m = JSON.parse(ev.data); } catch { return; }
      if (m.t === "hallo") { online = m.online || {}; if (ansicht === "liste") zeigeListe(); }
      else if (m.t === "status") {
        if (m.on) online[m.k] = { s: m.s, r: m.r }; else delete online[m.k];
        if (ansicht === "liste" && dialog.open) zeigeListe();
      } else if (m.t === "nachricht") eingehend(m);
    };
    s.onclose = () => {
      clearInterval(pingTimer);
      if (ws === s) ws = null;
      if (!konto.angemeldet()) return;
      wsVersuch++;
      wsTimer = setTimeout(async () => { if (!tok) await ticketHolen(); verbinden(); }, Math.min(30000, 1000 * 2 ** Math.min(wsVersuch, 5)));
    };
  }

  function statusSenden() {
    if (!ws || ws.readyState !== 1) return;
    const r = raum();
    if (r === letzterRaum) return;
    letzterRaum = r;
    ws.send(JSON.stringify({ t: "status", spiel: "junkwing", raum: r }));
  }

  async function ladeChats() {
    try { chats = (await api("GET", "/chats")).chats; beschriftung(); } catch {}
  }

  async function ladeFreunde(frisch) {
    try { freunde = (await api("GET", "/freunde" + (frisch ? "?frisch=1" : ""))).freunde; } catch {}
  }

  function eingehend(m) {
    const imFenster = dialog.open && ansicht === "chat" && m.chat === aktiv;
    if (imFenster) {
      if (m.nachricht.id > letzteId) { anhaengen([m.nachricht]); api("POST", `/chats/${encodeURIComponent(aktiv)}/gelesen`, {}).catch(() => {}); }
    } else {
      popup(m);
    }
    ladeChats().then(() => { if (dialog.open && ansicht === "liste") zeigeListe(); });
  }

  const gezeigt = new Set();
  function popup(m) {
    const n = m.nachricht;
    if (gezeigt.has(n.id)) return;
    gezeigt.add(n.id);
    if (gezeigt.size > 200) gezeigt.delete(gezeigt.values().next().value);
    const einladung = n.art === "einladung" && n.daten && n.daten.spiel === "junkwing" && raumName(n.daten.raum);
    const vorschau = einladung
      ? L(`lädt dich in ${raumTitel(n.daten.raum)} ein`, `invites you to ${raumTitel(n.daten.raum)}`)
      : n.art === "einladung" ? L("Einladung", "Invitation") : (n.text.length > 90 ? n.text.slice(0, 90) + " …" : n.text);
    let uhr = 0;
    const weg = () => { clearTimeout(uhr); karte.remove(); };
    const tasten = el("div", { class: "chatToastTasten" });
    if (einladung) tasten.append(el("button", { type: "button", class: "primaer", textContent: L("Beitreten", "Join"), onclick: () => { weg(); beitreten(n.daten.raum); } }));
    tasten.append(el("button", { type: "button", textContent: einladung ? L("Chat", "Chat") : L("Antworten", "Reply"), onclick: () => { weg(); oeffnen(m.chat); } }));
    const karte = el("div", { class: "chatToast" + (einladung ? " karte" : ""), role: "status" },
      el("button", { type: "button", class: "chatToastZu", textContent: "✕", ariaLabel: L("Schließen", "Close"), onclick: weg }),
      el("strong", { textContent: n.name }),
      el("span", { textContent: vorschau }),
      tasten);
    karte.addEventListener("pointerenter", () => clearTimeout(uhr));
    karte.addEventListener("pointerleave", () => { uhr = setTimeout(weg, 4000); });
    while (toasts.children.length >= 3) toasts.firstChild.remove();
    toasts.append(karte);
    uhr = setTimeout(weg, einladung ? 20000 : 9000);
  }

  function umschalten() {
    if (dialog.open) dialog.close();
    else oeffnen();
  }

  function zeigeHuerde() {
    inhalt.replaceChildren(zu(), el("h2", { textContent: L("Nachrichten", "Messages") }), el("p", { class: "kontoInfo", textContent: fehlerText(huerde) }),
      el("button", { type: "button", class: "primaer", textContent: L("Bestätigen", "Confirm"), onclick: () => konto.hochstufen() }));
    if (!dialog.open) dialog.show();
  }

  async function oeffnen(chatId) {
    if (!konto.angemeldet()) {
      inhalt.replaceChildren(zu(), el("h2", { textContent: L("Nachrichten", "Messages") }), el("p", { class: "kontoInfo", textContent: L("Melde dich an, um mit Freunden zu schreiben.", "Log in to message your friends.") }));
      if (!dialog.open) dialog.show();
      return;
    }
    if (chatId) {
      if (!dialog.open) dialog.show();
      if (!tok) await ticketHolen();
      if (huerde) return zeigeHuerde();
      verbinden();
      await zeigeChat(chatId, null);
      return;
    }
    ansicht = "liste";
    zeigeListe();
    if (!dialog.open) dialog.show();
    if (!tok) await ticketHolen();
    if (huerde) return zeigeHuerde();
    verbinden();
    await Promise.all([ladeFreunde(true), ladeChats()]);
    if (ansicht === "liste" && dialog.open) zeigeListe();
  }

  const zu = () => el("button", { type: "button", class: "kontoZu", textContent: "✕", ariaLabel: L("Schließen", "Close"), onclick: () => dialog.close() });

  function chatMit(name) {
    const n = name.toLowerCase();
    return chats.find(c => c.gegenueber && (c.gegenueber.toLowerCase() === n || c.besitzer.toLowerCase() === n));
  }

  const spielStand = f => {
    const s = online[f.name.toLowerCase()];
    if (!s) return L("offline", "offline");
    if (s.s && s.r && raumName(s.r)) return `${L("im Spiel", "in game")} · ${raumTitel(s.r)}`;
    return s.s ? L("im Spiel", "in game") : L("online", "online");
  };

  function beitreten(id) {
    const r = raumName(id);
    if (!r) return;
    dialog.close();
    wechseln(r);
  }

  function zeigeListe() {
    ansicht = "liste";
    const nutzerListe = [...freunde].sort((a, b) => (!!online[b.name.toLowerCase()] - !!online[a.name.toLowerCase()]) || a.name.localeCompare(b.name));
    const frdn = el("ul", { class: "raumListe" });
    if (!nutzerListe.length) frdn.append(el("li", { class: "leer" }, el("span", { class: "raumName", textContent: L("Noch keine Freunde. Freunde findest du im Konto-Menü.", "No friends yet. Find friends in the account menu.") })));
    for (const f of nutzerListe) {
      const s = online[f.name.toLowerCase()];
      const imRaum = s && s.r && raumName(s.r);
      frdn.append(el("li", {},
        el("span", { class: "chatPunkt" + (s ? " on" : "") }),
        el("span", { class: "raumName" }, f.name, el("small", { textContent: " " + spielStand(f) })),
        imRaum ? el("button", { type: "button", textContent: L("Beitreten", "Join"), onclick: () => beitreten(s.r) }) : "",
        el("button", { type: "button", class: "primaer", textContent: L("Chat", "Chat"), onclick: () => zeigeChat(chatMit(f.name)?.id || null, f.name) })));
    }
    const verlauf = el("ul", { class: "raumListe" });
    if (!chats.length) verlauf.append(el("li", { class: "leer" }, el("span", { class: "raumName", textContent: L("Noch keine Chats.", "No chats yet.") })));
    for (const c of chats) {
      const name = c.gegenueber ? "@ " + (c.besitzer === konto.benutzer() ? c.gegenueber : c.besitzer) : L("Feedback: ", "Feedback: ") + c.titel;
      verlauf.append(el("li", { class: c.ungelesen ? "hier" : "", onclick: () => zeigeChat(c.id, null) },
        el("span", { class: "raumName" }, name, el("small", { textContent: "  " + (c.vorschau || "") })),
        c.ungelesen ? el("span", { class: "raumZahl", textContent: String(c.ungelesen) }) : ""));
    }
    inhalt.replaceChildren(zu(), el("h2", { textContent: L("Nachrichten", "Messages") }),
      el("h3", { textContent: L("Freunde", "Friends") }), frdn,
      el("h3", { textContent: L("Chats", "Chats") }), verlauf);
  }

  const verlaufBox = () => inhalt.querySelector("#chatVerlauf");

  function blase(n) {
    const meine = n.von === meineId;
    const b = el("div", { class: "chatBlase" + (meine ? " ich" : "") + (n.art === "einladung" ? " karte" : "") });
    b.append(el("small", { textContent: n.name }));
    if (n.art === "einladung" && n.daten && n.daten.spiel === "junkwing" && raumName(n.daten.raum)) {
      b.append(el("span", { textContent: L(`lädt dich in ${raumTitel(n.daten.raum)} ein`, `invites you to ${raumTitel(n.daten.raum)}`) }));
      if (!meine) b.append(el("button", { type: "button", class: "primaer", textContent: L("Beitreten", "Join"), onclick: () => beitreten(n.daten.raum) }));
    } else if (n.art === "einladung") {
      b.append(el("span", { textContent: L("Einladung", "Invitation") }));
    } else {
      b.append(el("span", { textContent: n.text }));
    }
    return b;
  }

  function anhaengen(liste) {
    const v = verlaufBox();
    if (!v) return;
    const unten = v.scrollHeight - v.scrollTop - v.clientHeight < 60 || !letzteId;
    for (const n of liste) { v.append(blase(n)); letzteId = n.id; }
    if (unten && liste.length) v.scrollTop = v.scrollHeight;
  }

  async function zeigeChat(id, neuAn) {
    ansicht = "chat";
    aktiv = id;
    letzteId = 0;
    const meldung = el("p", { class: "kontoMeldung fehler", hidden: true });
    const text = el("input", { type: "text", maxLength: 4000, placeholder: L("Nachricht …", "Message …"), autocomplete: "off" });
    const titel = el("h2", { textContent: neuAn ? "@ " + neuAn : "…" });
    const sende = async txt => {
      meldung.hidden = true;
      try {
        if (aktiv) await api("POST", `/chats/${encodeURIComponent(aktiv)}/nachrichten`, { text: txt });
        else {
          const r = await api("POST", "/chats", { an: neuAn.toLowerCase(), text: txt });
          aktiv = r.id;
        }
        await nachladen();
        ladeChats();
      } catch (e) { meldung.hidden = false; meldung.textContent = fehlerText(e.code); throw e; }
    };
    const form = el("form", { class: "chatEingabe", onsubmit: async e => {
      e.preventDefault();
      const t = text.value.trim();
      if (!t) return;
      text.disabled = true;
      try { await sende(t); text.value = ""; } catch {}
      text.disabled = false;
      text.focus();
    } }, text, el("button", { type: "submit", class: "primaer", textContent: L("Senden", "Send") }));
    const gegenName = () => {
      if (neuAn) return neuAn;
      const c = chats.find(x => x.id === aktiv);
      if (!c || !c.gegenueber) return null;
      return c.besitzer.toLowerCase() === (konto.benutzer() || "").toLowerCase() ? c.gegenueber : c.besitzer;
    };
    const zumSpielen = el("button", { type: "button", textContent: L("Zum Spielen einladen", "Invite to play"), onclick: async () => {
      const gegen = gegenName();
      if (!gegen) return;
      meldung.hidden = true;
      try {
        const r = await api("POST", "/einladung", { an: gegen.toLowerCase(), spiel: "junkwing", raum: raum() });
        aktiv = r.id;
        await nachladen();
        ladeChats();
      } catch (e) { meldung.hidden = false; meldung.textContent = fehlerText(e.code); }
    } });
    const profilZeile = el("div", { class: "chatProfil", hidden: true });
    const zurueck = el("button", { type: "button", textContent: "‹ " + L("Zurück", "Back"), onclick: () => { aktiv = null; zeigeListe(); ladeChats().then(() => { if (ansicht === "liste") zeigeListe(); }); } });
    inhalt.replaceChildren(zu(), el("div", { class: "chatKopf" }, zurueck, titel), profilZeile, el("div", { id: "chatVerlauf" }), meldung, form, zumSpielen);
    text.focus();
    const profilLaden = async () => {
      const gegen = gegenName();
      if (!gegen) return;
      try {
        const p = await konto.anfrage("GET", `/users/${encodeURIComponent(gegen)}`);
        const k = streakKarte(p.streak, { klein: true });
        profilZeile.replaceChildren(...(k ? [k] : []), abzeichenLeiste(p.abzeichen));
        profilZeile.hidden = !profilZeile.textContent && !k;
      } catch {}
    };
    if (neuAn) profilLaden();
    if (aktiv) {
      try {
        const d = await api("GET", `/chats/${encodeURIComponent(aktiv)}/nachrichten?nach=0`);
        meineId = d.ich;
        titel.textContent = d.chat.gegenueber ? "@ " + (d.chat.besitzer === konto.benutzer() ? d.chat.gegenueber : d.chat.besitzer) : d.chat.titel;
        anhaengen(d.nachrichten);
        profilLaden();
        await api("POST", `/chats/${encodeURIComponent(aktiv)}/gelesen`, {});
        ladeChats();
      } catch {}
    }
  }

  async function nachladen() {
    const d = await api("GET", `/chats/${encodeURIComponent(aktiv)}/nachrichten?nach=${encodeURIComponent(letzteId)}`);
    meineId = d.ich;
    anhaengen(d.nachrichten);
  }

  setInterval(() => {
    if (!konto.angemeldet()) {
      if (ws) { ws.onclose = null; ws.close(); ws = null; }
      tok = null; chats = []; freunde = []; online = {};
      try { localStorage.removeItem(TOKEN); } catch {}
      beschriftung();
      return;
    }
    if (!ws) { (tok ? Promise.resolve(true) : ticketHolen()).then(ok => { if (ok) { verbinden(); ladeChats(); } }); }
    statusSenden();
  }, 4000);
}
