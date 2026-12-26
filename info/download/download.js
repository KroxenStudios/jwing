const { L, lang } = window.WG;
const fach = document.querySelector("#pakete");
const neu = (tag, mehr = {}) => Object.assign(document.createElement(tag), mehr);

document.querySelector("#sprache").textContent = lang === "de" ? "EN" : "DE";
document.querySelector("#sprache").onclick = () => window.WG.set(lang === "de" ? "en" : "de");

function ersatz() {
  const p = neu("p", { textContent: L("Die Release-Angaben liessen sich nicht laden. ", "Could not load the release details. ") });
  p.append(neu("a", { href: "https://github.com/KroxenStudios/jwing/releases/latest", textContent: L("Release auf GitHub öffnen", "Open the release on GitHub") }));
  fach.replaceChildren(p);
}

fach.textContent = L("Lädt ...", "Loading ...");
try {
  const antwort = await fetch("https://api.github.com/repos/KroxenStudios/jwing/releases/latest");
  if (!antwort.ok) throw new Error(antwort.status);
  const { tag_name, published_at, assets } = await antwort.json();
  const programme = assets.filter(a => /\.(exe|msi|zip|dmg|appimage)$/i.test(a.name));
  if (!programme.length) throw new Error("leer");
  fach.replaceChildren(...programme.map(a => {
    const kasten = neu("div", { className: "paket" });
    kasten.append(
      neu("strong", { textContent: `Junkwing ${tag_name.replace(/^v/, "")}` }),
      neu("span", { className: "leise", textContent: `${new Date(published_at).toLocaleDateString(lang)} · ${Math.round(a.size / 1048576)} MB · ${a.name}` }),
      neu("a", { className: "los", href: a.browser_download_url, textContent: L("Herunterladen", "Download") }));
    if (a.digest) kasten.append(neu("code", { textContent: a.digest }));
    return kasten;
  }));
} catch {
  ersatz();
}
