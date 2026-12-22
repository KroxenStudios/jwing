const b64url = b => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const zufall = () => b64url(crypto.getRandomValues(new Uint8Array(32)));

export function kroxKonto({ client, basis = "https://krox-accounts.kroxenstudios.workers.dev", token = () => null }) {
  const MERK = "krox-zutritt-" + client;

  async function anmelden({ stufe = 0, neu = false, ref = "", sprache = "", rueck = location.origin === "null" ? location.href.split(/[?#]/)[0] : location.origin + location.pathname } = {}) {
    const m = { state: zufall(), pruefer: zufall(), rueck, danach: location.search + location.hash };
    sessionStorage.setItem(MERK, JSON.stringify(m));
    const abdruck = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(m.pruefer)));
    const ziel = new URL(basis + "/authorize");
    ziel.search = new URLSearchParams({
      response_type: "code", client_id: client, redirect_uri: rueck, state: m.state, code_challenge: b64url(abdruck), code_challenge_method: "S256",
      ...(stufe ? { acr_values: stufe } : {}), ...(neu ? { prompt: "create" } : {}), ...(ref ? { ref } : {}), ...(sprache ? { ui_locales: sprache } : {})
    });
    location.assign(ziel);
  }

  function abholen() {
    const q = new URLSearchParams(location.search), code = q.get("code");
    try {
      const m = JSON.parse(sessionStorage.getItem(MERK));
      if (!code || !m || q.get("state") !== m.state) return null;
      sessionStorage.removeItem(MERK);
      history.replaceState(null, "", location.pathname + m.danach);
      return { ...m, code };
    } catch { return null; }
  }
  let eingang = abholen();

  async function rueckkehr() {
    const m = eingang;
    eingang = null;
    if (!m) return null;
    const r = await fetch(basis + "/token", { method: "POST", body: new URLSearchParams({ grant_type: "authorization_code", client_id: client, redirect_uri: m.rueck, code: m.code, code_verifier: m.pruefer }) });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error || "fehler");
    return { token: d.access_token, username: d.username, neu: d.neu, warnung: d.warnung };
  }

  function zaehlen({ version = "", beiKlopfen = () => {} } = {}) {
    if (navigator.globalPrivacyControl) return;
    let regung = 0, uhr = 0;
    for (const e of ["pointerdown", "pointermove", "keydown", "touchstart"]) addEventListener(e, () => { regung = Date.now(); }, { passive: true, capture: true });
    const melde = async start => {
      const t = token();
      try {
        const r = await fetch(basis + "/zaehlwerk", { method: "POST", headers: { "content-type": "application/json", ...(t ? { authorization: "Bearer " + t } : {}) }, body: JSON.stringify({ app: client, version, start }) });
        const d = await r.json();
        if (d.klopft) beiKlopfen();
        if (!uhr && d.takt) uhr = setInterval(() => { if (!document.hidden && Date.now() - regung < d.takt * 60000) melde(false); }, d.takt * 60000);
      } catch {}
    };
    melde(true);
  }

  return { anmelden, rueckkehr, zaehlen, seite: `${basis}/konto/?${new URLSearchParams({ von: client, her: location.origin })}` };
}
