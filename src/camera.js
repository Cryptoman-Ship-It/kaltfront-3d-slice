// Schräge RTS-Kamera: WASD/Pfeiltasten, Bildrand-Scrollen, Mausrad-Zoom mit Grenzen, Q/E drehen.
import * as THREE from 'three';
import { CAMERA, MAP } from './config.js';

export class RtsCamera {
  constructor(camera, dom) {
    this.camera = camera; this.dom = dom;
    this.target = new THREE.Vector3(0, 0, 0.6);
    this.yaw = 0; this.dist = CAMERA.startDist; this.goalDist = this.dist;
    this.keys = new Set(); this.mouse = { x: 0, y: 0, inside: false };
    this.edgeScroll = true;
    addEventListener('keydown', (e) => { if (/^(Key[WASDQE]|Arrow)/.test(e.code)) { this.keys.add(e.code); e.preventDefault(); } });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => { this.keys.clear(); this.mouse.inside = false; });
    dom.addEventListener('pointermove', (e) => { this.mouse.x = e.clientX; this.mouse.y = e.clientY; this.mouse.inside = true; });
    dom.addEventListener('pointerleave', () => { this.mouse.inside = false; });
    dom.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.goalDist = Math.min(CAMERA.maxDist, Math.max(CAMERA.minDist, this.goalDist * Math.pow(1.0012, e.deltaY)));
    }, { passive: false });
  }
  update(dt) {
    const k = this.keys; let mx = 0, mz = 0;
    if (k.has('KeyW') || k.has('ArrowUp')) mz += 1;
    if (k.has('KeyS') || k.has('ArrowDown')) mz -= 1;
    if (k.has('KeyA') || k.has('ArrowLeft')) mx -= 1;
    if (k.has('KeyD') || k.has('ArrowRight')) mx += 1;
    if (this.edgeScroll && this.mouse.inside) {
      const e = CAMERA.edgePx, w = innerWidth, h = innerHeight, m = this.mouse;
      if (m.x < e) mx -= 1; else if (m.x > w - e) mx += 1;
      if (m.y < e) mz += 1; else if (m.y > h - e) mz -= 1;
    }
    if (k.has('KeyQ')) this.yaw += CAMERA.rotSpeed * dt;
    if (k.has('KeyE')) this.yaw -= CAMERA.rotSpeed * dt;
    const sp = (3 + this.dist * 0.55) * dt, s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    this.target.x += (c * mx - s * mz) * sp;
    this.target.z += (-s * mx - c * mz) * sp;
    this.target.x = Math.max(-MAP.w / 2 + 1, Math.min(MAP.w / 2 - 1, this.target.x));
    this.target.z = Math.max(-MAP.d / 2 + 1, Math.min(MAP.d / 2 - 1, this.target.z));
    this.dist += (this.goalDist - this.dist) * Math.min(1, dt * 10);
    const cp = Math.cos(CAMERA.pitch) * this.dist;
    this.camera.position.set(this.target.x + s * cp, this.target.y + Math.sin(CAMERA.pitch) * this.dist, this.target.z + c * cp);
    this.camera.lookAt(this.target);
  }
}
