// FPS-Anzeige im Bild (misst echte Bildzeit, nicht das gedeckelte Simulations-dt).
export class FpsMeter {
  constructor(el) { this.el = el; this.frames = 0; this.t0 = performance.now(); this.fps = 0; this.ms = 0; }
  tick(renderer) {
    this.frames++;
    const now = performance.now(), dt = now - this.t0;
    if (dt >= 500) {
      this.fps = this.frames * 1000 / dt; this.ms = dt / this.frames;
      const i = renderer.info.render;
      this.el.textContent = 'FPS ' + this.fps.toFixed(0) + ' · ' + this.ms.toFixed(1) + ' ms · Draws ' + i.calls + ' · Dreiecke ' + (i.triangles / 1000).toFixed(1) + 'k';
      this.frames = 0; this.t0 = now;
    }
  }
}
