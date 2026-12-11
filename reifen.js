export const REIFEN = {
  normal: { name: ["Normal", "Standard"], grip: 2.2, seite: 1.1, zug: 1, haerte: 1, kippschutz: 0 },
  racing: { name: ["Racing", "Racing"], grip: 3.5, seite: 1.5, zug: 1.08, haerte: 1.35, kippschutz: 1 },
  alt: { name: ["Alt und glatt", "Old and bald"], grip: 1.05, seite: 0.42, zug: 0.94, haerte: 0.9, kippschutz: 0 },
  keine: { name: ["Keine (nur Felge)", "None (bare rim)"], grip: 0.7, seite: 0.3, zug: 0.42, haerte: 1.8, kippschutz: 0 }
};

export const FELGEN_GUETE = {
  racing: { name: ["Racing (leicht)", "Racing (light)"], masse: -6, zug: 1.05 },
  normal: { name: ["Normal", "Standard"], masse: 0, zug: 1 },
  alt: { name: ["Alt (schwer, rostig)", "Old (heavy, rusty)"], masse: 7, zug: 0.95 }
};

export const FELGEN_ANTEIL = 0.68;

export const FELGE_REGLER = [
  ["fspeichen", ["Speichen (1 = Vollscheibe)", "Spokes (1 = solid disc)"], 1, 30, 1, ""],
  ["fwoelbung", ["Konkav bis konvex", "Concave to convex"], -100, 100, 5, " %"],
  ["fbreite", ["Speichenbreite", "Spoke width"], 20, 250, 5, " %"],
  ["fdrall", ["Drall", "Twist"], -90, 90, 5, "°"],
  ["fnabe", ["Nabe", "Hub"], 10, 70, 2, " %"]
];

export const FELGE_STANDARD = { fspeichen: 1, fwoelbung: 0, fbreite: 100, fdrall: 0, fnabe: 28 };

export const FELGEN_VORLAGEN = [
  { id: "block", name: ["Ein-Block", "One block"], k: { fspeichen: 1, fwoelbung: 0, fbreite: 100, fdrall: 0, fnabe: 28, fguete: "normal" } },
  { id: "s21", name: ["21 Speichen", "21 spokes"], k: { fspeichen: 21, fwoelbung: -35, fbreite: 45, fdrall: 0, fnabe: 24, fguete: "racing" } },
  { id: "s18", name: ["18 Speichen", "18 spokes"], k: { fspeichen: 18, fwoelbung: 20, fbreite: 60, fdrall: 14, fnabe: 30, fguete: "normal" } },
  { id: "s3", name: ["3 Speichen", "3 spokes"], k: { fspeichen: 3, fwoelbung: -60, fbreite: 210, fdrall: 0, fnabe: 36, fguete: "racing" } },
  { id: "turbine", name: ["Turbine", "Turbine"], k: { fspeichen: 9, fwoelbung: -80, fbreite: 130, fdrall: 55, fnabe: 20, fguete: "racing" } },
  { id: "schrott", name: ["Vom Schrottplatz", "Scrapyard"], k: { fspeichen: 5, fwoelbung: 45, fbreite: 90, fdrall: -10, fnabe: 46, fguete: "alt" } }
];

export const RAD_SCHLUESSEL = ["reifen", "fguete", "ffarbe", ...FELGE_REGLER.map(r => r[0])];

export const reifenVon = p => (Object.hasOwn(REIFEN, p.k?.reifen) ? p.k.reifen : "normal");
export const gueteVon = p => (Object.hasOwn(FELGEN_GUETE, p.k?.fguete) ? p.k.fguete : "normal");
export const hubVon = p => Math.max(-8, Math.min(25, Number(p.k?.hoehe) || 0)) / 100;

const FELGEN_STAND = { S: 0.04, M: 0.065, L: 0.1 };
export const radHub = p => hubVon(p) + (reifenVon(p) === "keine" && p.t !== "rad_bock" ? FELGEN_STAND[p.k?.groesse] ?? FELGEN_STAND.M : 0);

export function istSerienrad(p) {
  const k = p.k || {};
  if (reifenVon(p) !== "normal" || gueteVon(p) !== "normal" || k.ffarbe) return false;
  return FELGE_REGLER.every(([key]) => k[key] === undefined || k[key] === FELGE_STANDARD[key]);
}

export function alsSerienrad(p) {
  const k = { ...p.k };
  for (const key of RAD_SCHLUESSEL) delete k[key];
  return { ...p, k };
}
