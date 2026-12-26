const knopf = document.getElementById("sprache");
const andere = window.WG.lang === "de" ? "en" : "de";
knopf.textContent = andere.toUpperCase();
knopf.addEventListener("click", () => window.WG.set(andere));
