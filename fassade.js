import * as THREE from "three";
import { ERDGESCHOSS } from "./stadtplan.js";

const KOPF = `
varying vec3 vOrt;
varying vec3 vKante;
uniform float uNacht;
uniform float uSockel;
float wuerfle(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
`;

const RASTER = `
  float glasig = 0.0;
  vec3 gluehen = vec3(0.0);
  if (abs(vKante.y) < 0.5) {
    bool seitlich = abs(vKante.x) > 0.5;
    float quer = seitlich ? vOrt.z : vOrt.x;
    vec2 feld = vec2(quer / 1.15, (vOrt.y - uSockel) / 1.55);
    vec2 rest = fract(feld);
    float scharf = step(0.09, rest.x) * step(rest.x, 0.91) * step(0.17, rest.y) * step(rest.y, 0.88);
    vec2 korn = fwidth(feld);
    float matsch = smoothstep(0.45, 1.1, max(korn.x, korn.y));
    float etagen = mix(step(0.17, rest.y) * step(rest.y, 0.88), 0.7, smoothstep(0.5, 1.2, korn.y));
    vec3 blick = normalize(vOrt - cameraPosition);
    vec2 zimmer = vec2(floor(quer / 2.3), floor(feld.y)) + floor(vOrt.xz / 11.0) * 7.0;
    float los = wuerfle(zimmer), ton = wuerfle(zimmer + 31.7);
    float lampe = step(0.55, los);
    vec3 himmel = mix(vec3(0.32, 0.5, 0.7), vec3(0.7, 0.84, 0.95), clamp(blick.y * 1.4 + ton * 0.25, 0.0, 1.0)) * (1.0 - uNacht * 0.92);
    vec3 fern = mix(vec3(0.17, 0.27, 0.4), himmel, 0.35 + los * 0.3);
    vec3 scheibe = fern, raum = vec3(0.45, 0.42, 0.38);
    if (matsch < 0.98 && scharf > 0.5) {

    vec3 weite = vec3(2.3, 1.55, 2.4);
    vec3 start = vec3(fract(quer / weite.x) * weite.x, rest.y * weite.y, 0.0);
    vec3 weg = vec3(seitlich ? blick.z : blick.x, blick.y, max(-dot(blick, vKante), 0.04));
    weg.xy = sign(weg.xy + 1e-5) * max(abs(weg.xy), vec2(1e-4));
    vec3 bis = (step(vec3(0.0), weg) * weite - start) / weg;
    float t = min(min(bis.x, bis.y), bis.z);
    vec3 treffer = (start + weg * t) / weite;
    vec3 tapete = mix(vec3(0.75, 0.62, 0.45), vec3(0.45, 0.58, 0.7), ton);
    if (t == bis.y) raum = weg.y > 0.0 ? vec3(0.9, 0.88, 0.82) : vec3(0.36, 0.25, 0.17);
    else if (t == bis.x) raum = tapete * 0.68;
    else {
      raum = tapete;
      float schrank = step(abs(treffer.x - 0.25 - ton * 0.5), 0.17) * step(treffer.y, 0.3 + los * 0.35);
      raum = mix(raum, vec3(0.2, 0.13, 0.09), schrank);
    }
    raum *= 1.0 - 0.4 * clamp(treffer.z, 0.0, 1.0);
    float streif = pow(1.0 - clamp(weg.z, 0.0, 1.0), 3.0);
    scheibe = mix(raum * 0.9, himmel, 0.12 + 0.68 * streif);
    }

    glasig = mix(scharf, 0.68 * etagen, matsch);
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(scheibe, fern, matsch), glasig);
    vec3 licht = mix(raum * lampe, vec3(0.5, 0.38, 0.2), matsch) * vec3(1.15, 0.95, 0.65);
    gluehen = glasig * (licht * uNacht * 1.25 + mix(raum * (0.18 + lampe * 0.22) + himmel * 0.08, himmel * 0.18, matsch) * (1.0 - uNacht));
  }
`;

export function erzeugeFassade(spiegel, boden) {
  const werte = { uNacht: { value: 0 }, uSockel: { value: boden + ERDGESCHOSS } };
  const stoff = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, envMap: spiegel });
  stoff.onBeforeCompile = s => {
    Object.assign(s.uniforms, werte);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vOrt;\nvarying vec3 vKante;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvOrt = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;\nvKante = normal;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>" + KOPF)
      .replace("#include <color_fragment>", "#include <color_fragment>\n" + RASTER)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.2, glasig);")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.15, glasig);")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += gluehen;");
  };
  return {
    stoff,
    licht(tag) {
      werte.uNacht.value = 1 - tag;
      stoff.envMapIntensity = 0.15 + tag * 0.85;
    }
  };
}
