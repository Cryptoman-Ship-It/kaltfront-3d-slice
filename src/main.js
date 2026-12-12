// Kaltfront 3D – Vertical Slice, Etappe A: Gelände, Kamera, Einheiten, Steuerung, Grund-Look.
import * as THREE from 'three';
import { GFX, CAMERA, BASES } from './config.js';
import { buildTerrain } from './terrain.js';
import { RtsCamera } from './camera.js';
import { setupLighting, setOutlineScale } from './look.js';
import { loadModels } from './models.js';
import { World } from './units.js';
import { Selection } from './selection.js';
import { FpsMeter } from './hud.js';

const renderer = new THREE.WebGLRenderer({ antialias: GFX.antialias, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, GFX.pixelRatioMax));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = GFX.shadows;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(CAMERA.fov, innerWidth / innerHeight, 0.1, 200);
setupLighting(scene, renderer);
const terrain = buildTerrain(scene);
const rts = new RtsCamera(camera, renderer.domElement);
const fps = new FpsMeter(document.getElementById('fps'));
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

let world = null, selection = null;
const slice = window.__slice = { THREE, scene, camera, rts, renderer, terrain, fps, ready: false, get world() { return world; }, get selection() { return selection; } };
slice.project = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; };

function spawnArmies(w) {
  const toward = (fx, fz, tx, tz) => Math.atan2(-(tx - fx), -(tz - fz));
  const R = BASES.men, M = BASES.mas;
  w.spawn('kaserne', 'men', R.x - 0.6, R.z + 0.4, 0);
  w.spawn('masBuilding', 'mas', M.x + 0.6, M.z - 0.4, Math.PI);
  const hR = toward(R.x, R.z, M.x, M.z), hM = toward(M.x, M.z, R.x, R.z);
  [[-6.6, 2.4], [-6.0, 3.0], [-6.9, 3.3], [-6.2, 3.9], [-7.2, 4.3]].forEach(([x, z]) => w.spawn('kaempfer', 'men', x, z, hR));
  w.spawn('kpz', 'men', -8.0, 1.5, hR); w.spawn('kpz', 'men', -6.4, 1.0, hR);
  [[6.6, -2.4], [6.0, -3.0], [6.9, -3.3], [6.2, -3.9], [7.2, -4.3]].forEach(([x, z]) => w.spawn('jaeger', 'mas', x, z, hM));
  w.spawn('masVehicle', 'mas', 8.0, -1.5, hM); w.spawn('masVehicle', 'mas', 6.4, -1.0, hM);
}

const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  rts.update(dt); setOutlineScale(rts.dist);
  if (world) world.update(dt);
  renderer.render(scene, camera);
  fps.tick(renderer);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

try {
  const protos = await loadModels(new URL('../assets/models/', import.meta.url).href, new URL('../assets/decals/resistance-emblem.png', import.meta.url).href);
  world = new World(scene, terrain, protos);
  // Kämpfer-Modell: ?fighter=painted oder ?fighter=blender (Standard: blender), Taste F oder Knopf zum Umschalten.
  const params = new URLSearchParams(location.search);
  const btn = document.getElementById('fighter');
  const setFighter = (mode) => {
    const m = world.setFighter(mode);
    btn.textContent = 'Kämpfer: ' + (m === 'painted' ? 'bemalt' : 'Blender') + ' (F)';
    const u = new URL(location.href); u.searchParams.set('fighter', m); history.replaceState(null, '', u);
    slice.fighter = m;
  };
  world.setFighter(params.get('fighter') === 'painted' ? 'painted' : 'blender');
  spawnArmies(world);
  setFighter(world.fighter);
  btn.style.display = 'block';
  btn.addEventListener('click', () => { setFighter(world.fighter === 'painted' ? 'blender' : 'painted'); btn.blur(); });
  addEventListener('keydown', (e) => { if (e.code === 'KeyF' && !e.repeat) setFighter(world.fighter === 'painted' ? 'blender' : 'painted'); });
  selection = new Selection({ dom: renderer.domElement, camera, world, terrain, boxEl: document.getElementById('selbox'), infoEl: document.getElementById('info') });
  document.getElementById('loading').style.display = 'none';
  slice.ready = true;
} catch (e) {
  console.error(e);
  const l = document.getElementById('loading'); l.classList.add('err'); l.textContent = 'Fehler beim Laden: ' + (e && e.message || e);
}
