import * as THREE from 'three';
import { GFX, CAMERA } from './config.js';
import { buildTerrain } from './terrain.js';
import { RtsCamera } from './camera.js';
import { setupLighting, setOutlineScale } from './look.js';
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
document.getElementById('loading').style.display = 'none';
const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  rts.update(dt); setOutlineScale(rts.dist);
  renderer.render(scene, camera); fps.tick(renderer);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__slice = { THREE, scene, camera, rts, renderer, terrain, fps, ready: true };
