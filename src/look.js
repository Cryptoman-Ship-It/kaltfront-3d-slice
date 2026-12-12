// Einfacher Platzhalter-Look (Lambert); Toon/Umriss folgen im Schritt "Look".
import * as THREE from 'three';
import { COLORS, GFX } from './config.js';
export const outlineUniforms = { uThickness: { value: 0 } };
export function outlineMaterial() { return null; }
export function setOutlineScale() {}
const _mats = new Map();
export function toonFrom(src, faction, decalTex) {
  const name = (src.name || '').replace(/\.\d+$/, '');
  const key = faction.id + '|' + name;
  if (_mats.has(key)) return _mats.get(key);
  const color = src.color ? src.color.clone() : new THREE.Color(1, 1, 1);
  if (/^team$/i.test(name)) color.set(faction.team);
  const mat = new THREE.MeshLambertMaterial({ name, color, emissive: src.emissive || new THREE.Color(0) });
  if (name === 'decal' && decalTex) { mat.map = decalTex; mat.color.set(1, 1, 1); mat.alphaTest = 0.5; }
  _mats.set(key, mat); return mat;
}
export function toon(color, extra) { return new THREE.MeshLambertMaterial(Object.assign({ color }, extra || {})); }
export function terrainMaterial() { return new THREE.MeshLambertMaterial({ vertexColors: true }); }
export function waterMaterial() { return new THREE.MeshLambertMaterial({ color: '#46c3d1', transparent: true, opacity: 0.82 }); }
export function setupLighting(scene) {
  scene.background = new THREE.Color(COLORS.sky);
  const hemi = new THREE.HemisphereLight('#ffffff', '#555555', 1.2);
  const sun = new THREE.DirectionalLight('#ffffff', 2.0);
  sun.position.set(-11, 19, 9); sun.castShadow = GFX.shadows;
  sun.shadow.mapSize.set(1024, 1024);
  const sc = sun.shadow.camera; sc.left = -21; sc.right = 21; sc.top = 16; sc.bottom = -16;
  scene.add(hemi, sun, sun.target);
  return { hemi, sun };
}
