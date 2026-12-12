// Prozedurales Gelände: sanfte Hügel, Randhöhen, ein kleiner See, Bäume und Felsen (Instancing).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MAP, BASES, LAKE } from './config.js';
import { partGeometry } from './geom.js';
import { terrainMaterial, waterMaterial, toon, outlineMaterial } from './look.js';

export function mulberry32(a) {
  return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function hash(ix, iz) { let h = (Math.imul(ix, 374761393) + Math.imul(iz, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967295; }
function vnoise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash(ix, iz), b = hash(ix + 1, iz), c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, z) { let s = 0, amp = 1, f = 1, norm = 0; for (let i = 0; i < 4; i++) { s += amp * vnoise(x * f, z * f); norm += amp; amp *= 0.5; f *= 2.03; } return s / norm; }
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function heightFn(x, z) {
  let h = 0.12 + (fbm(x * 0.13 + 3.1, z * 0.13 - 1.7) - 0.5) * 1.8;
  if (h < 0) h *= 0.25; // Senken flach halten, Wasser gibt es nur im See
  const e = Math.max(Math.abs(x) / (MAP.w / 2), Math.abs(z) / (MAP.d / 2));
  h += smooth(0.72, 1.0, e) * 1.1;
  const out = Math.max(Math.abs(x) - MAP.w / 2, Math.abs(z) - MAP.d / 2, 0);
  h += out * 0.45;
  for (const k in BASES) { const b = BASES[k]; const f = smooth(2.6, 5.2, Math.hypot(x - b.x, z - b.z)); h = 0.06 + (h - 0.06) * f; }
  const l = 1 - smooth(1.0, LAKE.r + 0.4, Math.hypot(x - LAKE.x, (z - LAKE.z) * 1.25));
  h = h * (1 - l) - 0.95 * l;
  return h;
}

const C_LOW = new THREE.Color('#6f9a3c'), C_MID = new THREE.Color('#86a84a'), C_HIGH = new THREE.Color('#a7a35e'),
  C_TOP = new THREE.Color('#b39a74'), C_SAND = new THREE.Color('#d6bd7f'), C_WET = new THREE.Color('#4f6f5c'), C_BASE = new THREE.Color('#9c8a62');

export function buildTerrain(scene) {
  const W = MAP.w + 18, D = MAP.d + 16;
  const geo = new THREE.PlaneGeometry(W, D, W * MAP.seg, D * MAP.seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, heightFn(pos.getX(i), pos.getZ(i)));
  const g = geo.toNonIndexed();
  g.computeVertexNormals();
  const p = g.attributes.position, cols = new Float32Array(p.count * 3), rng = mulberry32(7), col = new THREE.Color();
  for (let i = 0; i < p.count; i += 3) {
    const cx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, cz = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
    const h = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
    if (h < MAP.waterLevel - 0.05) col.copy(C_WET);
    else if (h < MAP.waterLevel + 0.18) col.copy(C_SAND);
    else if (h < 0.35) col.copy(C_LOW).lerp(C_MID, Math.max(0, h + 0.2) / 0.55);
    else if (h < 0.95) col.copy(C_MID).lerp(C_HIGH, (h - 0.35) / 0.6);
    else col.copy(C_HIGH).lerp(C_TOP, Math.min(1, (h - 0.95) / 0.8));
    for (const k in BASES) { const b = BASES[k]; const d = Math.max(Math.abs(cx - b.x), Math.abs(cz - b.z)); if (d < 2.1) col.lerp(C_BASE, 0.75); }
    const j = 1 + (rng() - 0.5) * 0.07;
    for (let k = 0; k < 3; k++) { cols[(i + k) * 3] = col.r * j; cols[(i + k) * 3 + 1] = col.g * j; cols[(i + k) * 3 + 2] = col.b * j; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const mesh = new THREE.Mesh(g, terrainMaterial());
  mesh.receiveShadow = true;
  mesh.name = 'terrain';
  scene.add(mesh);

  const water = new THREE.Mesh(new THREE.CircleGeometry(LAKE.r + 0.9, 32).rotateX(-Math.PI / 2), waterMaterial());
  water.scale.set(1, 1, 0.82);
  water.position.set(LAKE.x, MAP.waterLevel, LAKE.z);
  water.receiveShadow = true;
  scene.add(water);

  const obstacles = [];
  scatter(scene, obstacles);

  const bounds = { minX: -MAP.w / 2 + 0.5, maxX: MAP.w / 2 - 0.5, minZ: -MAP.d / 2 + 0.5, maxZ: MAP.d / 2 - 0.5 };
  return { mesh, water, heightAt: heightFn, isWater: (x, z) => heightFn(x, z) < MAP.waterLevel + 0.06, obstacles, bounds };
}

function nearBase(x, z) { let m = Infinity; for (const k in BASES) m = Math.min(m, Math.hypot(x - BASES[k].x, z - BASES[k].z)); return m; }

function scatter(scene, obstacles) {
  const rng = mulberry32(1337);
  const ol = outlineMaterial();
  // Bäume: Stamm + zwei Kegel, flach schattiert
  const trunkG = partGeometry(new THREE.CylinderGeometry(0.06, 0.09, 0.34, 5), new THREE.Matrix4().makeTranslation(0, 0.17, 0));
  const leafG = mergeGeometries([
    partGeometry(new THREE.ConeGeometry(0.42, 0.62, 6), new THREE.Matrix4().makeTranslation(0, 0.56, 0)),
    partGeometry(new THREE.ConeGeometry(0.3, 0.5, 6), new THREE.Matrix4().makeTranslation(0, 0.92, 0))
  ]);
  leafG.computeVertexNormals(); // nicht-indiziert -> flache Facetten
  const rockSrc = new THREE.IcosahedronGeometry(0.32, 0);
  const rp = rockSrc.attributes.position;
  for (let i = 0; i < rp.count; i++) { const s = 0.8 + rng() * 0.4; rp.setXYZ(i, rp.getX(i) * s, rp.getY(i) * s * 0.75, rp.getZ(i) * s); }
  const rockG = partGeometry(rockSrc, null);
  rockG.computeVertexNormals();

  const trees = [], rocks = [];
  for (let t = 0; t < 4000 && trees.length < 72; t++) {
    const x = (rng() - 0.5) * (MAP.w + 8), z = (rng() - 0.5) * (MAP.d + 7), h = heightFn(x, z);
    if (h < MAP.waterLevel + 0.3 || nearBase(x, z) < 4.6 || Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 0.6) continue;
    const edge = Math.max(Math.abs(x) / (MAP.w / 2), Math.abs(z) / (MAP.d / 2));
    const cluster = vnoise(x * 0.35 + 11, z * 0.35 - 4);
    if (rng() > cluster * cluster * 1.4 + Math.max(0, edge - 0.6) * 1.2) continue;
    trees.push({ x, z, h, s: 0.75 + rng() * 0.55, r: rng() * Math.PI * 2 });
  }
  for (let t = 0; t < 3000 && rocks.length < 30; t++) {
    const x = (rng() - 0.5) * (MAP.w + 4), z = (rng() - 0.5) * (MAP.d + 3), h = heightFn(x, z);
    if (h < MAP.waterLevel - 0.1 || nearBase(x, z) < 4.0) continue;
    if (rng() > 0.25 + Math.max(0, h) * 0.5) continue;
    rocks.push({ x, z, h, s: 0.55 + rng() * 0.9, r: rng() * Math.PI * 2 });
  }
  const inMap = (o) => Math.abs(o.x) < MAP.w / 2 + 0.5 && Math.abs(o.z) < MAP.d / 2 + 0.5;
  const mk = (geo, mat, list, colorFn, castShadow) => {
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    list.forEach((o, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), o.r);
      m.compose(new THREE.Vector3(o.x, o.h - 0.03, o.z), q, new THREE.Vector3(o.s, o.s, o.s));
      im.setMatrixAt(i, m);
      if (colorFn) im.setColorAt(i, colorFn(c, o));
    });
    im.castShadow = castShadow; im.receiveShadow = true;
    scene.add(im);
    if (ol) { const oi = new THREE.InstancedMesh(geo, ol, list.length); oi.instanceMatrix = im.instanceMatrix; scene.add(oi); }
    return im;
  };
  mk(trunkG, toon('#5a3a22'), trees, null, true);
  mk(leafG, toon('#ffffff'), trees, (c) => c.set('#3f7a35').offsetHSL((rng() - 0.5) * 0.04, 0, (rng() - 0.5) * 0.08), true);
  mk(rockG, toon('#ffffff'), rocks, (c) => c.set('#8d8399').offsetHSL(0, 0, (rng() - 0.5) * 0.1), true);
  for (const o of trees) if (inMap(o)) obstacles.push({ x: o.x, z: o.z, r: 0.22 * o.s });
  for (const o of rocks) if (inMap(o)) obstacles.push({ x: o.x, z: o.z, r: 0.3 * o.s });
}
