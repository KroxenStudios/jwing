const HALTBAR = 6 * 3600 * 1000;
const GNADE = 60 * 1000;
const L = (de, en) => (window.WG ? WG.L(de, en) : de);

const erreichbar = () => fetch(location.pathname, { method: "HEAD", cache: "no-store" }).then(r => r.ok, () => false);

export function haltFrisch(melde) {
  if (window.JUNKWING_DESKTOP) return;
  const seit = Date.now();
  let faellig = 0, unterwegs = false;

  async function schau() {
    if (unterwegs || Date.now() - seit < HALTBAR) return;
    if (!faellig && !document.hidden) {
      faellig = Date.now() + GNADE;
      melde(L("Neue Version: die Seite lädt in einer Minute neu.", "Updating: the page reloads in one minute."), 8000);
      setTimeout(schau, GNADE);
      return;
    }
    if (!document.hidden && Date.now() < faellig) return;
    unterwegs = true;
    if (!(await erreichbar())) return void (unterwegs = false);
    window.LADE?.merke();
    location.reload();
  }

  setInterval(schau, 30000);
  document.addEventListener("visibilitychange", schau);
}
