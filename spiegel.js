import * as THREE from "three";

const KANTE = 64;

function flaeche(maler) {
  const c = document.createElement("canvas");
  c.width = c.height = KANTE;
  maler(c.getContext("2d"));
  return c;
}

function rundblick(versatz) {
  return flaeche(g => {
    const verlauf = g.createLinearGradient(0, 0, 0, KANTE);
    for (const [wo, farbe] of [[0, "#4f86c4"], [0.46, "#d4e6f2"], [0.54, "#6d6a66"], [1, "#25272b"]]) verlauf.addColorStop(wo, farbe);
    g.fillStyle = verlauf;
    g.fillRect(0, 0, KANTE, KANTE);
    g.fillStyle = "#3b4654";
    let x = versatz;
    for (const [breit, hoch] of [[9, 14], [5, 7], [12, 19], [7, 4], [8, 11]]) {
      g.fillRect(x % KANTE, KANTE / 2 + 2 - hoch, breit, hoch);
      x += breit + 6;
    }
  });
}

export function spiegelBild() {
  const einfarbig = farbe => flaeche(g => { g.fillStyle = farbe; g.fillRect(0, 0, KANTE, KANTE); });
  const bild = new THREE.CubeTexture([rundblick(0), rundblick(23), einfarbig("#4f86c4"), einfarbig("#25272b"), rundblick(41), rundblick(11)]);
  bild.colorSpace = THREE.SRGBColorSpace;
  bild.needsUpdate = true;
  return bild;
}
