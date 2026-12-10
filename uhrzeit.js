export const TAG_SEK = 1200;
const SONNENAUFGANG = 6;
const HELL = 2 / 3;

const rest = x => ((x % 1) + 1) % 1;
const phase = ms => rest((ms / 1000 / TAG_SEK));
const zeiger = p => p < HELL ? p / HELL / 2 : 0.5 + (p - HELL) / (1 - HELL) / 2;
const takt = u => u < 0.5 ? u * 2 * HELL : HELL + (u - 0.5) * 2 * (1 - HELL);

export const sonnenUmlauf = ms => zeiger(phase(ms));

export function versatzFuer(stunde, jetzt = Date.now()) {
  return Math.round(rest(takt(rest((stunde - SONNENAUFGANG) / 24)) - phase(jetzt)) * TAG_SEK * 1000);
}

export function stundeBei(versatz, jetzt = Date.now()) {
  return (sonnenUmlauf(jetzt + versatz) * 24 + SONNENAUFGANG) % 24;
}

export function liesUhrzeit(text) {
  const m = /^(\d{1,2})(?::?(\d{2}))?$/.exec(String(text ?? "").trim());
  if (!m) return null;
  const h = Number(m[1]), min = Number(m[2] ?? 0);
  return h < 24 && min < 60 ? h + min / 60 : null;
}

export function uhrText(stunde) {
  const min = Math.round(stunde * 60) % 1440;
  return `${String(Math.floor(min / 60)).padStart(2, "0")}${String(min % 60).padStart(2, "0")}`;
}
