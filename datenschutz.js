const gewuenscht = new URLSearchParams(location.search).get("lang");
const zunge = gewuenscht === "de" || gewuenscht === "en" ? gewuenscht : WG.lang;
for (const el of document.querySelectorAll("[data-lang]")) el.hidden = el.dataset.lang !== zunge;
for (const k of document.querySelectorAll("[data-sprache]")) k.onclick = () => {
  history.replaceState(null, "", location.pathname);
  WG.set(k.dataset.sprache);
};
document.documentElement.lang = zunge;
if (zunge === "en") document.title = "Privacy – Junkwing";
