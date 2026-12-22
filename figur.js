import { startVorschau } from "./vorschau.js";
const KONTO = ["https://krox-accounts.kroxenstudios.workers.dev", "http://localhost:8799"];
startVorschau(document.getElementById("figur"), {});
addEventListener("message", e => {
  if (e.source !== parent || !KONTO.includes(e.origin) || !e.data || typeof e.data !== "object") return;
  const { name, color, look } = e.data;
  dispatchEvent(new CustomEvent("krox-look", { detail: { name: String(name || "").slice(0, 20), color: /^#[0-9a-f]{6}$/i.test(color) ? color : "#62e6b2", look } }));
});
if (parent !== window) for (const ziel of KONTO) parent.postMessage("figur-da", ziel);
