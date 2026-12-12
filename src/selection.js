// Auswahl: Linksklick, Rahmenauswahl, Rechtsklick = Bewegen (nur eigene Fraktion: Widerstand).
import * as THREE from 'three';

export class Selection {
  constructor({ dom, camera, world, terrain, boxEl, infoEl }) {
    Object.assign(this, { dom, camera, world, terrain, boxEl, infoEl });
    this.selected = new Set(); this.drag = null;
    this.ray = new THREE.Raycaster(); this.v = new THREE.Vector3();
    dom.addEventListener('contextmenu', (e) => e.preventDefault());
    dom.addEventListener('pointerdown', (e) => this.onDown(e));
    addEventListener('pointermove', (e) => this.onMove(e));
    addEventListener('pointerup', (e) => this.onUp(e));
  }
  onDown(e) {
    if (e.button === 0) this.drag = { x0: e.clientX, y0: e.clientY, x1: e.clientX, y1: e.clientY, active: false, add: e.shiftKey };
    else if (e.button === 2) this.command(e.clientX, e.clientY);
  }
  onMove(e) {
    const d = this.drag; if (!d) return;
    d.x1 = e.clientX; d.y1 = e.clientY;
    if (!d.active && Math.hypot(d.x1 - d.x0, d.y1 - d.y0) > 6) d.active = true;
    if (d.active) {
      const s = this.boxEl.style;
      s.display = 'block'; s.left = Math.min(d.x0, d.x1) + 'px'; s.top = Math.min(d.y0, d.y1) + 'px';
      s.width = Math.abs(d.x1 - d.x0) + 'px'; s.height = Math.abs(d.y1 - d.y0) + 'px';
    }
  }
  onUp(e) {
    if (e.button !== 0 || !this.drag) return;
    const d = this.drag; this.drag = null; this.boxEl.style.display = 'none';
    if (d.active) this.boxSelect(d); else this.clickSelect(d.x1, d.y1, d.add);
  }
  screenOf(u) {
    this.v.set(u.x, u.y + u.height * 0.5, u.z).project(this.camera);
    return { x: (this.v.x + 1) / 2 * innerWidth, y: (1 - this.v.y) / 2 * innerHeight, ok: this.v.z < 1 };
  }
  pxRadius(u) {
    const dist = this.camera.position.distanceTo(this.v.set(u.x, u.y, u.z));
    return u.radius * innerHeight / (2 * Math.tan(this.camera.fov * Math.PI / 360) * dist);
  }
  own() { return this.world.units.filter((u) => u.faction.player); }
  clickSelect(x, y, add) {
    let best = null, bd = Infinity;
    for (const u of this.own()) {
      const s = this.screenOf(u); if (!s.ok) continue;
      const d = Math.hypot(s.x - x, s.y - y), r = Math.max(14, this.pxRadius(u) * 1.6);
      if (d < r && d < bd) { bd = d; best = u; }
    }
    const next = add ? new Set(this.selected) : new Set();
    if (best) { if (add && next.has(best)) next.delete(best); else next.add(best); }
    this.set(next);
  }
  boxSelect(d) {
    const x0 = Math.min(d.x0, d.x1), x1 = Math.max(d.x0, d.x1), y0 = Math.min(d.y0, d.y1), y1 = Math.max(d.y0, d.y1);
    const next = d.add ? new Set(this.selected) : new Set();
    for (const u of this.own()) {
      if (!u.mobile) continue;
      const s = this.screenOf(u);
      if (s.ok && s.x >= x0 && s.x <= x1 && s.y >= y0 && s.y <= y1) next.add(u);
    }
    this.set(next);
  }
  set(next) {
    for (const u of this.selected) u.selected = false;
    this.selected = next;
    for (const u of next) u.selected = true;
    const n = next.size, el = this.infoEl;
    if (!n) { el.style.display = 'none'; return; }
    const counts = {}; for (const u of next) counts[u.def.name] = (counts[u.def.name] || 0) + 1;
    el.textContent = n + ' gewählt: ' + Object.entries(counts).map(([k, v]) => v + '× ' + k).join(', ');
    el.style.display = 'block';
  }
  command(x, y) {
    const list = [...this.selected].filter((u) => u.mobile);
    if (!list.length) return;
    this.ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1), this.camera);
    const hit = this.ray.intersectObject(this.terrain.mesh, false)[0];
    if (hit) this.world.issueMove(list, hit.point.x, hit.point.z);
  }
}
