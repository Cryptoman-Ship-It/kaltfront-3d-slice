// Einheiten, Gebäude und die kleine Welt-Simulation (Bewegung, Abstand halten, Zielmarker).
// Etappe B hängt hier Waffen, Treffer, Gegner-KI und Sieg/Niederlage an (hp, refs.muzzles, refs.turret).
import * as THREE from 'three';
import { FACTIONS } from './config.js';

export const UNIT_DEFS = {
  kaempfer: { type: 'infantry', proto: 'kaempfer', name: 'Kämpfer', radius: 0.2, speed: 1.5, mass: 1, height: 0.55 },
  kpz: { type: 'vehicle', proto: 'kpz', name: 'Kampfpanzer', radius: 0.5, speed: 2.0, turnRate: 2.4, mass: 5, height: 0.5 },
  kaserne: { type: 'building', proto: 'kaserne', name: 'Kaserne', radius: 1.15, height: 1.0 },
  jaeger: { type: 'infantry', proto: 'jaeger', name: 'Jäger', radius: 0.2, speed: 1.5, mass: 1, height: 0.6 },
  masVehicle: { type: 'vehicle', proto: 'masVehicle', name: 'Maschinen-Gleiter (Platzhalter)', radius: 0.5, speed: 2.2, turnRate: 2.6, mass: 5, height: 0.5 },
  masBuilding: { type: 'building', proto: 'masBuilding', name: 'Maschinen-Knoten (Platzhalter)', radius: 1.15, height: 1.4 }
};

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function angleDiff(a, b) { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }
function turnToward(a, b, max) { const d = angleDiff(a, b); return Math.abs(d) <= max ? b : a + Math.sign(d) * max; }

function collectRefs(o) {
  const r = { muzzles: [] };
  o.traverse((n) => {
    if (n.name === 'muzzle') r.muzzles.push(n);
    if (!r.body && n.name === 'yaw') r.body = n;
    if (['hipL', 'hipR', 'knL', 'knR'].includes(n.name) && !r[n.name]) r[n.name] = n;
    if (n.name === 'turretPivot' || (n.name === 'turret' && !r.turret)) r.turret = n;
  });
  r.bodyY = r.body ? r.body.position.y : 0;
  for (const k of ['hipL', 'hipR', 'knL', 'knR']) r[k + 'X'] = r[k] ? r[k].rotation.x : 0;
  return r;
}

let _id = 0;
export class Unit {
  constructor(def, faction, object, x, z, heading) {
    this.id = ++_id; this.def = def; this.kind = def.kind; this.type = def.type; this.faction = faction; this.object = object;
    this.radius = def.radius; this.speed = def.speed || 0; this.turnRate = def.turnRate || 12; this.mass = def.mass || Infinity; this.height = def.height;
    this.mobile = def.type !== 'building';
    this.x = x; this.z = z; this.y = 0; this.heading = heading || 0;
    this.target = null; this.velocity = 0; this.selected = false;
    this.phase = Math.random() * TAU; this.walkAmp = 0; this.pitch = 0; this.roll = 0; this.stuck = 0; this.lastD = Infinity;
    this.hp = 100; this.maxHp = 100; // Etappe B
    this.refs = collectRefs(object);
    this.ring = null;
  }
  setTarget(x, z) { this.target = { x, z }; this.stuck = 0; this.lastD = Infinity; }
  step(dt, terrain) {
    this.velocity = 0;
    if (!this.mobile || !this.target) return;
    const dx = this.target.x - this.x, dz = this.target.z - this.z, d = Math.hypot(dx, dz);
    if (d < (this.type === 'vehicle' ? 0.12 : 0.05)) { this.target = null; return; }
    if (d < this.lastD - 0.01) { this.lastD = d; this.stuck = 0; }
    else { this.stuck += dt; if ((this.stuck > 1.2 && d < 1.5) || this.stuck > 4) { this.target = null; return; } }
    const desired = Math.atan2(-dx, -dz);
    this.heading = turnToward(this.heading, desired, this.turnRate * dt);
    let v = this.speed;
    if (this.type === 'vehicle') v *= Math.max(0, 1 - Math.abs(angleDiff(this.heading, desired)) / 1.1) * Math.min(1, d / 0.7 + 0.15);
    const s = Math.min(v * dt, d);
    const nx = this.x - Math.sin(this.heading) * s, nz = this.z - Math.cos(this.heading) * s;
    if (terrain.isWater(nx, nz)) { this.target = null; return; }
    this.x = nx; this.z = nz; this.velocity = dt > 0 ? s / dt : 0;
  }
  sync(dt, terrain) {
    const b = terrain.bounds;
    this.x = clamp(this.x, b.minX, b.maxX); this.z = clamp(this.z, b.minZ, b.maxZ);
    this.y = terrain.heightAt(this.x, this.z);
    const o = this.object;
    o.position.set(this.x, this.y, this.z);
    if (this.type === 'vehicle') {
      const fx = -Math.sin(this.heading), fz = -Math.cos(this.heading), rx = Math.cos(this.heading), rz = -Math.sin(this.heading), L = 0.45, W = 0.3;
      const hf = terrain.heightAt(this.x + fx * L, this.z + fz * L), hb = terrain.heightAt(this.x - fx * L, this.z - fz * L);
      const hr = terrain.heightAt(this.x + rx * W, this.z + rz * W), hl = terrain.heightAt(this.x - rx * W, this.z - rz * W);
      const k = Math.min(1, dt * 8);
      this.pitch += (Math.atan2(hf - hb, 2 * L) - this.pitch) * k;
      this.roll += (Math.atan2(hr - hl, 2 * W) - this.roll) * k;
      o.position.y = Math.max(this.y, (hf + hb + hr + hl) / 4);
      o.rotation.set(this.pitch, this.heading, this.roll, 'YXZ');
    } else o.rotation.set(0, this.heading, 0);
    if (this.type === 'infantry') {
      const moving = this.velocity > 0.05, r = this.refs;
      this.walkAmp += ((moving ? 1 : 0) - this.walkAmp) * Math.min(1, dt * 10);
      if (moving) this.phase += dt * this.velocity * 7.5;
      const s = Math.sin(this.phase), a = this.walkAmp;
      if (r.body) r.body.position.y = r.bodyY + Math.abs(Math.cos(this.phase)) * 0.018 * a;
      if (r.hipL) r.hipL.rotation.x = r.hipLX + s * 0.55 * a;
      if (r.hipR) r.hipR.rotation.x = r.hipRX - s * 0.55 * a;
      if (r.knL) r.knL.rotation.x = r.knLX - Math.max(0, -s) * 0.7 * a;
      if (r.knR) r.knR.rotation.x = r.knRX - Math.max(0, s) * 0.7 * a;
    }
    if (this.ring) { this.ring.visible = this.selected; if (this.selected) this.ring.position.set(this.x, o.position.y + 0.05, this.z); }
  }
}

export class World {
  constructor(scene, terrain, protos) {
    this.scene = scene; this.terrain = terrain; this.protos = protos; this.units = []; this.markers = [];
    this.fighter = 'blender'; // 'blender' | 'painted' (nur Widerstandskämpfer)
    this.ringMats = {};
  }
  spawn(kind, factionId, x, z, heading) {
    const def = Object.assign({ kind }, UNIT_DEFS[kind]);
    let obj;
    if (kind === 'kaempfer' && this.protos.kaempferPainted) {
      obj = new THREE.Group(); // Hülle, damit das Modell live getauscht werden kann
      obj.add(this.fighterProto().clone(true));
    } else obj = this.protos[def.proto].object.clone(true);
    this.scene.add(obj);
    const u = new Unit(def, FACTIONS[factionId], obj, x, z, heading);
    u.ring = this.makeRing(u);
    this.units.push(u); u.sync(0, this.terrain);
    return u;
  }
  fighterProto() { return this.fighter === 'painted' && this.protos.kaempferPainted ? this.protos.kaempferPainted.object : this.protos.kaempfer.object; }
  // Tauscht das Modell aller Widerstandskämpfer; Position, Blickrichtung, Auswahl und Ring bleiben erhalten.
  setFighter(mode) {
    if (mode === 'painted' && !this.protos.kaempferPainted) mode = 'blender';
    this.fighter = mode === 'painted' ? 'painted' : 'blender';
    for (const u of this.units) {
      if (u.kind !== 'kaempfer' || !this.protos.kaempferPainted) continue;
      while (u.object.children.length) u.object.remove(u.object.children[0]);
      u.object.add(this.fighterProto().clone(true));
      u.refs = collectRefs(u.object);
    }
    return this.fighter;
  }
  ringMat(color) {
    if (!this.ringMats[color]) this.ringMats[color] = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, fog: false });
    return this.ringMats[color];
  }
  makeRing(u) {
    const r = u.type === 'building' ? 1.5 : u.radius * 1.3;
    const g = new THREE.RingGeometry(r * 0.8, r, 40); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, this.ringMat(u.faction.neon)); m.visible = false; m.renderOrder = 2;
    this.scene.add(m); return m;
  }
  issueMove(list, x, z) {
    const mob = list.filter((u) => u.mobile);
    if (!mob.length) return;
    let cx = 0, cz = 0; for (const u of mob) { cx += u.x; cz += u.z; } cx /= mob.length; cz /= mob.length;
    let dx = x - cx, dz = z - cz; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
    const rx = -dz, rz = dx, n = mob.length, cols = Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols);
    const sp = mob.some((u) => u.type === 'vehicle') ? 1.15 : 0.55;
    const slots = [];
    for (let i = 0; i < n; i++) {
      const c = i % cols - (cols - 1) / 2, r = Math.floor(i / cols) - (rows - 1) / 2;
      slots.push({ x: x + rx * c * sp - dx * r * sp, z: z + rz * c * sp - dz * r * sp, k: c });
    }
    const byRight = (p) => p.x * rx + p.z * rz;
    const us = mob.slice().sort((a, b) => byRight(a) - byRight(b));
    slots.sort((a, b) => byRight(a) - byRight(b));
    us.forEach((u, i) => u.setTarget(slots[i].x, slots[i].z));
    this.marker(x, z);
  }
  marker(x, z) {
    let m = this.markers.find((k) => k.t >= 1);
    if (!m) {
      const g = new THREE.RingGeometry(0.28, 0.36, 32); g.rotateX(-Math.PI / 2);
      const mat = this.ringMat('#34f2ff').clone();
      m = { mesh: new THREE.Mesh(g, mat), t: 1 }; m.mesh.renderOrder = 2; this.scene.add(m.mesh); this.markers.push(m);
    }
    m.t = 0; m.mesh.position.set(x, this.terrain.heightAt(x, z) + 0.06, z); m.mesh.visible = true;
  }
  separate() {
    const U = this.units, n = U.length;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = U[i], b = U[j]; if (!a.mobile && !b.mobile) continue;
      let dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); const min = a.radius + b.radius;
      if (d >= min) continue;
      if (d < 1e-4) { dx = Math.random() - 0.5; dz = Math.random() - 0.5; d = Math.hypot(dx, dz); }
      const ov = (min - d), wa = a.mobile ? 1 / a.mass : 0, wb = b.mobile ? 1 / b.mass : 0, ws = wa + wb;
      a.x -= dx / d * ov * wa / ws; a.z -= dz / d * ov * wa / ws;
      b.x += dx / d * ov * wb / ws; b.z += dz / d * ov * wb / ws;
    }
    for (const u of U) {
      if (!u.mobile) continue;
      for (const o of this.terrain.obstacles) {
        const dx = u.x - o.x, dz = u.z - o.z, d = Math.hypot(dx, dz), min = u.radius * 0.8 + o.r;
        if (d < min && d > 1e-4) { u.x += dx / d * (min - d); u.z += dz / d * (min - d); }
      }
    }
  }
  update(dt) {
    for (const u of this.units) if (u.mobile) u.step(dt, this.terrain);
    this.separate();
    for (const u of this.units) u.sync(dt, this.terrain);
    for (const m of this.markers) {
      if (m.t >= 1) continue;
      m.t = Math.min(1, m.t + dt / 0.6);
      const s = 1.4 - m.t; m.mesh.scale.set(s, 1, s); m.mesh.material.opacity = 1 - m.t; m.mesh.visible = m.t < 1;
    }
  }
}
