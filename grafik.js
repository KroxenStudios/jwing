import * as THREE from "three";

export const STUFEN = [
  { id: "schlicht", de: "Schlicht", en: "Plain", dichte: 0.8, schatten: 0 },
  { id: "normal", de: "Normal", en: "Normal", dichte: 1, schatten: 1024 },
  { id: "schoen", de: "Schön", en: "Nice", dichte: 1.5, schatten: 2048 },
  { id: "voll", de: "Voll", en: "Full", dichte: 2, schatten: 4096 }
];
const AB = { bau: 1, eigen: 2, andere: 3 };
const MERKER = "junkwing-grafik";
const BILD_BUDGET = 11;

THREE.ShaderChunk.colorspace_fragment += `
{
  float hell = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
  vec3 ton = mix(vec3(0.94, 0.975, 1.065), vec3(1.02, 1.004, 0.975), smoothstep(0.18, 0.78, hell));
  gl_FragColor.rgb = clamp(mix(vec3(hell), gl_FragColor.rgb * ton, 1.09), 0.0, 1.0);
}
`;

const strich = instanziert => new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  defines: instanziert ? { VIELE: "" } : {},
  vertexShader: `
    #ifdef VIELE
    attribute mat4 lage;
    #endif
    varying float weg;
    void main() {
      vec4 p = vec4(position, 1.0);
      #ifdef VIELE
      p = lage * p;
      #endif
      vec4 sicht = modelViewMatrix * p;
      weg = -sicht.z;
      sicht.xyz *= 0.998;
      gl_Position = projectionMatrix * sicht;
    }`,
  fragmentShader: `
    varying float weg;
    void main() {
      gl_FragColor = vec4(0.07, 0.08, 0.1, 0.6 * (1.0 - smoothstep(22.0, 70.0, weg)));
    }`
});
const EINZELN = strich(false), VIELE = strich(true);
const kantenVorrat = new WeakMap();
const bekannt = new Set();

const kantenVon = geo => kantenVorrat.get(geo) || kantenVorrat.set(geo, new THREE.EdgesGeometry(geo, 35)).get(geo);

function zieheKanten(grafik) {
  const ziele = [];
  for (const g of grafik.groups) g.traverse(o => { if (o.isMesh && !o.material.transparent) ziele.push(o); });
  return ziele.map(o => {
    let geo = kantenVon(o.geometry);
    if (o.isInstancedMesh) {
      const viel = new THREE.InstancedBufferGeometry();
      viel.setAttribute("position", geo.attributes.position);
      viel.setAttribute("lage", o.instanceMatrix);
      viel.instanceCount = o.count;
      geo = viel;
    }
    const l = new THREE.LineSegments(geo, o.isInstancedMesh ? VIELE : EINZELN);
    l.userData.kante = true;
    l.frustumCulled = !o.isInstancedMesh;
    l.raycast = () => {};
    o.add(l);
    return l;
  });
}

export function erzeugeGrafikWahl({ renderer, sonne, nachGroesse }) {
  let stufe = 2, bericht = "", misst = false;
  try {
    const alt = STUFEN.findIndex(s => s.id === localStorage.getItem(MERKER));
    if (alt >= 0) stufe = alt;
  } catch {}

  const schalte = eintrag => {
    const an = stufe >= AB[eintrag.rolle];
    if (an && !eintrag.linien) {
      const g = eintrag.ref.deref();
      if (g) eintrag.linien = zieheKanten(g);
    }
    eintrag.linien?.forEach(l => { l.visible = an; });
  };

  function wende(n) {
    stufe = n;
    const s = STUFEN[n];
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, s.dichte));
    renderer.setSize(innerWidth, innerHeight);
    sonne.castShadow = s.schatten > 0;
    if (s.schatten && sonne.shadow.mapSize.x !== s.schatten) {
      sonne.shadow.mapSize.set(s.schatten, s.schatten);
      sonne.shadow.map?.dispose();
      sonne.shadow.map = null;
    }
    for (const e of bekannt) e.ref.deref() ? schalte(e) : bekannt.delete(e);
    nachGroesse?.();
  }

  function umrande(grafik, rolle) {
    const eintrag = { ref: new WeakRef(grafik), rolle, linien: null };
    bekannt.add(eintrag);
    schalte(eintrag);
    return grafik;
  }

  async function messen({ zeichne, aufbau }, fortschritt) {
    if (misst) return;
    misst = true;
    const vorher = stufe, gl = renderer.getContext(), punkt = new Uint8Array(4);
    const abbau = aufbau?.();
    const zeiten = [];
    let beste = 0;
    try {
      for (let n = 0; n < STUFEN.length; n++) {
        bericht = `${n + 1}/${STUFEN.length} …`;
        fortschritt?.();
        wende(n);
        await new Promise(weiter => setTimeout(weiter, 60));
        const proben = [];
        for (let k = 0; k < 26; k++) {
          const start = performance.now();
          zeichne();
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, punkt);
          if (k >= 6) proben.push(performance.now() - start);
        }
        proben.sort((a, b) => a - b);
        const typisch = proben[Math.floor(proben.length * 0.7)];
        zeiten.push(typisch);
        if (typisch > BILD_BUDGET) break;
        beste = n;
      }
      wende(beste);
      merke();
      bericht = zeiten.map((z, i) => `${STUFEN[i].de} ${z.toFixed(1)} ms`).join(" · ") + ` → ${STUFEN[beste].de}`;
    } catch (fehler) {
      console.warn(fehler);
      wende(vorher);
      bericht = "-";
    } finally {
      abbau?.();
      misst = false;
      fortschritt?.();
    }
  }

  const merke = () => { try { localStorage.setItem(MERKER, STUFEN[stufe].id); } catch {} };

  wende(stufe);
  return {
    stufe: () => stufe,
    setze: n => { if (misst) return; bericht = ""; wende(n); merke(); },
    bericht: () => bericht,
    misst: () => misst,
    umrande,
    messen
  };
}
