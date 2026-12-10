import * as THREE from "three";
import { ERDGESCHOSS } from "./stadtplan.js";

const RASTER = `
  float glasig = 0.0, brennt = 0.0;
  if (abs(vKante.y) < 0.5) {
    float quer = abs(vKante.x) > 0.5 ? vOrt.z : vOrt.x;
    vec2 feld = vec2(quer / 1.15, (vOrt.y - uSockel) / 1.55);
    vec2 rest = fract(feld);
    float scharf = step(0.1, rest.x) * step(rest.x, 0.9) * step(0.2, rest.y) * step(rest.y, 0.86);
    float matsch = smoothstep(0.3, 0.85, max(fwidth(feld.x), fwidth(feld.y)));
    float los = fract(sin(dot(floor(feld) + floor(vOrt.xz / 9.0), vec2(12.9898, 78.233))) * 43758.5453);
    glasig = mix(scharf, 0.5, matsch);
    brennt = mix(scharf * step(0.64, los), 0.18, matsch);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.29, 0.4) * (0.75 + 0.5 * mix(los, 0.5, matsch)), glasig);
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
      .replace("#include <common>", "#include <common>\nvarying vec3 vOrt;\nvarying vec3 vKante;\nuniform float uNacht;\nuniform float uSockel;")
      .replace("#include <color_fragment>", "#include <color_fragment>\n" + RASTER)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.12, glasig);")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.7, glasig);")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.8, 0.45) * brennt * uNacht;");
  };
  return {
    stoff,
    licht(tag) {
      werte.uNacht.value = (1 - tag) * 0.85;
      stoff.envMapIntensity = 0.15 + tag * 0.85;
    }
  };
}
