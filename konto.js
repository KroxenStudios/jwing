import { Konto } from "./accounts.js";
document.getElementById("langBtn").onclick = () => WG.set(WG.lang === "en" ? "de" : "en");
location.replace(await Konto.weiterleiten());
