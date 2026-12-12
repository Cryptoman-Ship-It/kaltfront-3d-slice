// Neon-Pop-Look: Toon-Shading (harter 3-Stufen-Verlauf), Pflaumen-Umriss (Inverted Hull),
// warmes Sonnenlicht mit Echtzeitschatten, violettes Umgebungslicht, leichter Nebel.
import * as THREE from 'three';
import { COLORS, GFX } from './config.js';

let _grad = null;
export function gradientMap() {
  if (!_grad) {
    _grad = new THREE.DataTexture(new Uint8Array([90, 175, 255]), 3, 1, THREE.RedFormat);
    _grad.minFilter = _grad.magFilter = THREE.NearestFilter;
    _grad.generateMipmaps = false;
    _grad.needsUpdate = true;
  }
  return _grad;
}

export const outlineUniforms = { uThickness: { value: 0.025 }, uColor: { value: new THREE.Color(COLORS.plum) } };
let _outline = null;
export function outlineMaterial() {
  if (!GFX.outlines) return null;
  if (!_outline) {
    _outline = new THREE.ShaderMaterial({
      name: 'outline',
      side: THREE.BackSide,
      fog: true,
      uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), outlineUniforms),
      vertexShader: [
        'attribute vec3 outlineDir;',
        'uniform float uThickness;',
        '#include <common>',
        '#include <fog_pars_vertex>',
        'void main() {',
        '  vec4 mvPosition = vec4(position + outlineDir * uThickness, 1.0);',
        '  #ifdef USE_INSTANCING',
        '  mvPosition = instanceMatrix * mvPosition;',
        '  #endif',
        '  mvPosition = modelViewMatrix * mvPosition;',
        '  gl_Position = projectionMatrix * mvPosition;',
        '  #include <fog_vertex>',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uColor;',
        '#include <common>',
        '#include <fog_pars_fragment>',
        'void main() {',
        '  gl_FragColor = vec4(uColor, 1.0);',
        '  #include <colorspace_fragment>',
        '  #include <fog_fragment>',
        '}'
      ].join('\n')
    });
  }
  return _outline;
}
// Umrissdicke wächst mit dem Kameraabstand, damit sie auf dem Bildschirm etwa gleich breit bleibt.
export function setOutlineScale(camDist) { outlineUniforms.uThickness.value = 0.004 + camDist * 0.0011; }

const NEON = /^n_|^cyan|^warm|^amber|neon/i;
const CYAN = /^cyan|^c_B|^n_B/;
const _mats = new Map();
export function toonFrom(src, faction, decalTex) {
  const name = (src.name || '').replace(/\.\d+$/, '');
  const key = faction.id + '|' + name + '|' + (src.color ? src.color.getHexString() : '');
  if (_mats.has(key)) return _mats.get(key);
  const color = src.color ? src.color.clone() : new THREE.Color(1, 1, 1);
  if (/^team$/i.test(name)) color.set(faction.team);
  if (faction.id === 'men' && CYAN.test(name)) color.set(COLORS.resNeon);
  const p = { name, color, gradientMap: gradientMap() };
  if (NEON.test(name) || name === 'c_B') { p.emissive = color.clone(); p.emissiveIntensity = name === 'c_B' ? 0.55 : 0.9; }
  else if (src.emissive && (src.emissive.r + src.emissive.g + src.emissive.b) > 0.01) { p.emissive = src.emissive.clone(); }
  if (name === 'decal' && decalTex) { p.map = decalTex; p.color = new THREE.Color(1, 1, 1); p.alphaTest = 0.5; p.transparent = false; }
  const mat = new THREE.MeshToonMaterial(p);
  _mats.set(key, mat);
  return mat;
}

export function toon(color, extra) { return new THREE.MeshToonMaterial(Object.assign({ color, gradientMap: gradientMap() }, extra || {})); }
export function terrainMaterial() { return new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: gradientMap() }); }
export function waterMaterial() { return new THREE.MeshToonMaterial({ color: '#46c3d1', emissive: '#0d3c52', transparent: true, opacity: 0.82, gradientMap: gradientMap() }); }

export function setupLighting(scene, renderer) {
  scene.background = new THREE.Color(COLORS.sky);
  scene.fog = new THREE.Fog(COLORS.fog, 26, 60);
  const hemi = new THREE.HemisphereLight(COLORS.ambientSky, COLORS.ambientGround, 1.15);
  const sun = new THREE.DirectionalLight(COLORS.sun, 2.7);
  sun.position.set(-11, 19, 9);
  sun.castShadow = GFX.shadows;
  sun.shadow.mapSize.set(GFX.shadowMapSize, GFX.shadowMapSize);
  const sc = sun.shadow.camera; sc.left = -21; sc.right = 21; sc.top = 16; sc.bottom = -16; sc.near = 1; sc.far = 60;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.025;
  scene.add(hemi, sun, sun.target);
  return { hemi, sun };
}
