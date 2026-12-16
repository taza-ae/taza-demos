// A small flat-map camera: metres in, screen pixels out. Drag, pinch, wheel, double click and keys.
import { calm } from "./ui.js";

const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export class Camera {
  /** el: the element to listen on. limits: {min, max} metres per pixel, {box} = [x0, y0, x1, y1] the centre stays inside. */
  constructor(el, { min, max, box }, draw) {
    Object.assign(this, { el, min, max, box, draw, x: 0, y: 0, s: 30, w: 1, h: 1 });
    this.pts = new Map();
    this.listen();
  }
  measure() { this.w = this.el.clientWidth; this.h = this.el.clientHeight; }
  toScreen(mx, my) { return [(mx - this.x) / this.s + this.w / 2, (my - this.y) / this.s + this.h / 2]; }
  toMap(px, py) { return [(px - this.w / 2) * this.s + this.x, (py - this.h / 2) * this.s + this.y]; }
  keep() {
    this.s = clamp(this.s, this.min, this.max);
    this.x = clamp(this.x, this.box[0], this.box[2]);
    this.y = clamp(this.y, this.box[1], this.box[3]);
  }
  /** Where the camera has to be to show `b` inside the free part of the screen. */
  framing(b, pad) {
    const s = clamp(Math.max((b[2] - b[0]) / Math.max(60, this.w - pad.left - pad.right), (b[3] - b[1]) / Math.max(60, this.h - pad.top - pad.bottom)), this.min, this.max);
    return { s, x: (b[0] + b[2]) / 2 - ((pad.left - pad.right) / 2) * s, y: (b[1] + b[3]) / 2 - ((pad.top - pad.bottom) / 2) * s };
  }
  jump(to) { this.stop(); Object.assign(this, to); this.keep(); this.draw(); }
  fly(to, ms = 900) {
    if (calm) return this.jump(to);
    this.stop();
    const from = { x: this.x, y: this.y, s: this.s }, t0 = performance.now();
    const step = (now) => {
      const k = ease(clamp((now - t0) / ms, 0, 1));
      this.s = from.s * Math.pow(to.s / from.s, k);
      // keep the path straight on screen while the scale changes
      const f = Math.abs(to.s - from.s) < 1e-6 ? k : (this.s - from.s) / (to.s - from.s);
      this.x = from.x + (to.x - from.x) * f; this.y = from.y + (to.y - from.y) * f;
      this.draw();
      this.raf = k < 1 ? requestAnimationFrame(step) : 0;
    };
    this.raf = requestAnimationFrame(step);
  }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  zoom(f, px = this.w / 2, py = this.h / 2) {
    const [mx, my] = this.toMap(px, py);
    this.s = clamp(this.s * f, this.min, this.max);
    this.x = mx - (px - this.w / 2) * this.s; this.y = my - (py - this.h / 2) * this.s;
    this.keep(); this.draw(); this.moved = true;
  }
  listen() {
    const el = this.el, at = (e) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    el.addEventListener("pointerdown", (e) => {
      if (e.button) return;
      this.stop(); el.setPointerCapture(e.pointerId); this.pts.set(e.pointerId, at(e)); this.trail = []; this.walked = 0;
    });
    el.addEventListener("pointermove", (e) => {
      const old = this.pts.get(e.pointerId);
      if (!old) return;
      const now = at(e);
      if (this.pts.size === 1) {
        this.walked += Math.hypot(now[0] - old[0], now[1] - old[1]);
        this.x -= (now[0] - old[0]) * this.s; this.y -= (now[1] - old[1]) * this.s;
        this.trail.push([e.timeStamp, ...now]); if (this.trail.length > 6) this.trail.shift();
      } else if (this.pts.size === 2) {
        const other = [...this.pts].find(([id]) => id !== e.pointerId)[1];
        const d0 = Math.hypot(old[0] - other[0], old[1] - other[1]), d1 = Math.hypot(now[0] - other[0], now[1] - other[1]);
        const m0 = [(old[0] + other[0]) / 2, (old[1] + other[1]) / 2], m1 = [(now[0] + other[0]) / 2, (now[1] + other[1]) / 2];
        const [mx, my] = this.toMap(...m0);
        this.s = clamp(this.s * (d0 / Math.max(d1, 1)), this.min, this.max);
        this.x = mx - (m1[0] - this.w / 2) * this.s; this.y = my - (m1[1] - this.h / 2) * this.s;
        this.walked = 99;
      }
      this.pts.set(e.pointerId, now); this.moved = this.walked > 5 || this.moved;
      this.keep(); this.draw();
    });
    const up = (e) => {
      if (!this.pts.delete(e.pointerId) || this.pts.size) return;
      if (e.type === "pointerup" && this.walked < 6) return this.tap?.(...at(e), e);
      const a = this.trail[0], b = this.trail.at(-1);
      if (calm || !a || b[0] - a[0] < 8 || e.timeStamp - b[0] > 60) return;
      let vx = (b[1] - a[1]) / (b[0] - a[0]), vy = (b[2] - a[2]) / (b[0] - a[0]), last = performance.now();
      const glide = (now) => {
        const dt = Math.min(40, now - last); last = now;
        this.x -= vx * dt * this.s; this.y -= vy * dt * this.s; vx *= Math.exp(-dt / 160); vy *= Math.exp(-dt / 160);
        this.keep(); this.draw();
        this.raf = Math.hypot(vx, vy) > 0.02 ? requestAnimationFrame(glide) : 0;
      };
      this.raf = requestAnimationFrame(glide);
    };
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    el.addEventListener("wheel", (e) => { e.preventDefault(); this.stop(); this.zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 20 : 1), -120, 120) * (e.ctrlKey ? 0.01 : 0.0022)), ...at(e)); }, { passive: false });
    el.addEventListener("dblclick", (e) => { const p = at(e), m = this.toMap(...p), s = clamp(this.s / 2, this.min, this.max); this.fly({ s, x: m[0] - (p[0] - this.w / 2) * s, y: m[1] - (p[1] - this.h / 2) * s }, 350); });
    el.addEventListener("keydown", (e) => {
      const d = 70 * this.s, k = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] }[e.key];
      if (k) { this.x += k[0]; this.y += k[1]; this.keep(); this.draw(); this.moved = true; }
      else if (e.key === "+" || e.key === "=") this.zoom(0.75);
      else if (e.key === "-") this.zoom(1 / 0.75);
      else return;
      e.preventDefault();
    });
  }
}

/** Place text labels over the map; a label that would cover an earlier one, or leave the screen, is hidden. */
export function layLabels(cam, labels, blocked = []) {
  const taken = blocked.slice();
  for (const l of labels) {
    const [x, y] = cam.toScreen(l.x, l.y);
    l.bw ??= l.el.offsetWidth; l.bh ??= l.el.offsetHeight;
    const a = l.anchor ?? 0.5, left = x - l.bw * a + (l.dx ?? 0), top = y - l.bh / 2 + (l.dy ?? 0);
    const box = [left - 3, top - 1, left + l.bw + 3, top + l.bh + 1];
    const show = l.on !== false && cam.s <= (l.far ?? 1e9) && box[0] > 2 && box[2] < cam.w - 2 && box[1] > 2 && box[3] < cam.h - 2
      && !taken.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1]);
    if (show) { taken.push(box); l.el.style.transform = `translate(${left.toFixed(1)}px,${top.toFixed(1)}px)`; }
    l.el.classList.toggle("off", !show);
  }
}
