// Lädt die GLB-Modelle, macht die Sprite-Stauchung rückgängig, fasst starre Teile pro Material
// zusammen (wenige Draw Calls) und hängt die Pflaumen-Umrisse an. Bewegliche Knoten
// (Hüften, Knie, Waffe, Turm) bleiben eigene Gruppen; die 'muzzle'-Knoten bleiben für Etappe B erhalten.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { partGeometry } from './geom.js';
import { toonFrom, outlineMaterial, gradientMap } from './look.js';
import { FACTIONS } from './config.js';
import { buildMachineVehicle, buildMachineBuilding } from './placeholders.js';

const ARTIC = new Set(['yaw', 'hipL', 'hipR', 'knL', 'knR', 'gun', 'turret']);
// Der Kämpfer hat zwei übereinanderliegende Helmkuppeln (helmDome / helmDome34); eine wird ausgeblendet.
const HIDE = new Set(['helmDome34']);

export const MODEL_FILES = {
  kaempfer: 'men_kaempfer.glb', kpzHull: 'men_kpz_hull.glb', kpzTurret: 'men_kpz_turret.glb',
  kaserne: 'men_kaserne.glb', jaeger: 'mas_jaeger.glb',
  kaempferPainted: 'kaempfer_painted.glb' // alternatives Kämpfer-Modell (Vertex-Farben), umschaltbar
};

export async function loadModels(base, decalUrl) {
  const loader = new GLTFLoader();
  const decalTex = await new THREE.TextureLoader().loadAsync(decalUrl).catch(() => null);
  if (decalTex) { decalTex.colorSpace = THREE.SRGBColorSpace; decalTex.flipY = false; }
  const raw = {};
  await Promise.all(Object.entries(MODEL_FILES).map(async ([k, f]) => { raw[k] = (await loader.loadAsync(base + f)).scene; }));
  const men = FACTIONS.men, mas = FACTIONS.mas;
  const protos = {
    kaempfer: ground(prepare(raw.kaempfer, men, decalTex), false),
    kaserne: ground(prepare(raw.kaserne, men, decalTex), true),
    jaeger: ground(prepare(raw.jaeger, mas, decalTex), false),
    masVehicle: ground(prepare(buildMachineVehicle(), mas), false),
    masBuilding: ground(prepare(buildMachineBuilding(), mas), true),
    kaempferPainted: null,
    kpz: composeTank(prepare(raw.kpzHull, men, decalTex), prepare(raw.kpzTurret, men, decalTex))
  };
  if (raw.kaempferPainted) protos.kaempferPainted = preparePainted(raw.kaempferPainted, protos.kaempfer.size.y);
  return protos;
}

// Bemalter Kämpfer (TripoSR, Vertex-Farben COLOR_0, linear): ein statisches Mesh ohne Rig.
// Wird auf die Höhe des Blender-Kämpfers skaliert und um 180° gedreht, weil er nach +Z schaut,
// der Blender-Kämpfer (Gewehrlauf) aber nach -Z. Ein Knoten 'yaw' trägt das Laufwippen.
function preparePainted(scene, targetHeight) {
  scene.updateMatrixWorld(true);
  let src = null; scene.traverse((o) => { if (o.isMesh && !src) src = o; });
  const g = src.geometry.clone().applyMatrix4(src.matrixWorld);
  g.rotateY(Math.PI);
  // Das Mesh ist invertiert (negative signierte Fläche, Normalen zeigen nach innen): Wicklung und Normalen umdrehen,
  // sonst ist die Beleuchtung dunkel und der Inverted-Hull-Umriss überdeckt die Figur.
  if (g.index) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } g.index.needsUpdate = true; }
  const na = g.attributes.normal; if (na) { for (let i = 0; i < na.array.length; i++) na.array[i] = -na.array[i]; na.needsUpdate = true; }
  g.computeBoundingBox();
  const s = targetHeight / (g.boundingBox.max.y - g.boundingBox.min.y);
  g.scale(s, s, s);
  g.translate(0, -g.boundingBox.min.y * s, 0);
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
  g.computeBoundingBox();
  // outlineDir wie in partGeometry: vom Mittelpunkt der Box nach außen (Box-Koordinaten).
  const bb = g.boundingBox, c = bb.getCenter(new THREE.Vector3()), h = bb.getSize(new THREE.Vector3()).multiplyScalar(0.5);
  const pos = g.attributes.position, D = new Float32Array(pos.count * 3), cl = (x) => Math.max(-1, Math.min(1, x));
  for (let i = 0; i < pos.count; i++) {
    D[i * 3] = cl((pos.getX(i) - c.x) / Math.max(h.x, 1e-4));
    D[i * 3 + 1] = cl((pos.getY(i) - c.y) / Math.max(h.y, 1e-4));
    D[i * 3 + 2] = cl((pos.getZ(i) - c.z) / Math.max(h.z, 1e-4));
  }
  g.setAttribute('outlineDir', new THREE.BufferAttribute(D, 3));
  const mat = new THREE.MeshToonMaterial({ name: 'painted', color: 0xffffff, vertexColors: true, gradientMap: gradientMap() });
  const body = new THREE.Group(); body.name = 'yaw';
  const mesh = new THREE.Mesh(g, mat); mesh.castShadow = true; mesh.receiveShadow = true; body.add(mesh);
  const ol = outlineMaterial();
  if (ol) { const o = new THREE.Mesh(g, ol); o.name = 'outline'; body.add(o); }
  const w = new THREE.Group(); w.add(body);
  return { object: w, size: bb.getSize(new THREE.Vector3()) };
}

function prepare(scene, faction, decalTex) {
  const root = scene.getObjectByName('root') || scene;
  root.scale.set(1, 1, 1); // Stauchung (0.765 / 0.694 / Jäger 1.1×) steckt im root-Knoten → zurück auf 1
  scene.updateMatrixWorld(true);
  const meshes = [];
  scene.traverse((o) => { if (o.isMesh) meshes.push(o); });
  const groups = new Map(), extra = [], inv = new THREE.Matrix4();
  const hidden = (m) => HIDE.has(m.name) || (m.parent && HIDE.has(m.parent.name) && m.parent.children.length === 1);
  for (const m of meshes) {
    if (hidden(m)) continue;
    let a = m.parent; while (a !== scene && !ARTIC.has(a.name)) a = a.parent;
    inv.copy(a.matrixWorld).invert();
    const rel = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld);
    const mat = toonFrom(m.material, faction, decalTex);
    if (mat.map) { // Abziehbild mit UVs: eigenes Mesh
      const g = m.geometry.clone(); g.applyMatrix4(rel);
      extra.push({ a, mesh: new THREE.Mesh(g, mat) }); continue;
    }
    if (!groups.has(a)) groups.set(a, new Map());
    const gm = groups.get(a);
    if (!gm.has(mat)) gm.set(mat, []);
    gm.get(mat).push(partGeometry(m.geometry, rel));
  }
  const stubs = new Map();
  for (const m of meshes) {
    const s = new THREE.Object3D(); s.name = m.name;
    s.position.copy(m.position); s.quaternion.copy(m.quaternion); s.scale.copy(m.scale);
    while (m.children.length) s.add(m.children[0]);
    m.parent.add(s); m.parent.remove(m); stubs.set(m, s);
  }
  const ol = outlineMaterial();
  for (const [a0, gm] of groups) {
    const a = stubs.get(a0) || a0;
    const all = [];
    for (const [mat, geos] of gm) {
      const g = mergeGeometries(geos); all.push(g);
      const mesh = new THREE.Mesh(g, mat); mesh.castShadow = true; mesh.receiveShadow = true; a.add(mesh);
    }
    if (ol) { const og = mergeGeometries(all); const o = new THREE.Mesh(og, ol); o.name = 'outline'; a.add(o); }
  }
  for (const e of extra) { const a = stubs.get(e.a) || e.a; e.mesh.castShadow = true; a.add(e.mesh); }
  return scene;
}

function bbox(obj) { obj.updateMatrixWorld(true); return new THREE.Box3().setFromObject(obj); }

function ground(obj, center) {
  const b = bbox(obj), w = new THREE.Group();
  const c = b.getCenter(new THREE.Vector3());
  obj.position.set(center ? -c.x : 0, -b.min.y, center ? -c.z : 0);
  w.add(obj);
  return { object: w, size: b.getSize(new THREE.Vector3()) };
}

function composeTank(hull, turret) {
  const hb = bbox(hull), tb = bbox(turret), w = new THREE.Group();
  hull.position.y = -hb.min.y; w.add(hull);
  const pivot = new THREE.Group(); pivot.name = 'turretPivot';
  // Turm-GLB liegt im eigenen Ursprung; wir setzen ihn auf die Wannenoberseite.
  pivot.position.y = hb.max.y - hb.min.y - 0.02 - Math.max(0, tb.min.y) ;
  pivot.add(turret); w.add(pivot);
  console.info('[slice] Wanne', hb.min.toArray().map(v => v.toFixed(2)), hb.max.toArray().map(v => v.toFixed(2)), 'Turm', tb.min.toArray().map(v => v.toFixed(2)), tb.max.toArray().map(v => v.toFixed(2)));
  return { object: w, size: hb.getSize(new THREE.Vector3()) };
}
