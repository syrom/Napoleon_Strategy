// Shared drawing tools: camera, pointer input, tweens, sprites, lettering.
import sheetUrl from './assets/sprites.webp';
import frames from './assets/sprites.json';

export const FIG = frames, sheet = new Image();
export const ready = new Promise(ok => { sheet.onload = ok; sheet.src = sheetUrl; });
export const dpr = () => Math.min(2, window.devicePixelRatio || 1);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const memo = new Map();
export function sprite(name, h, flip = false, grey = false) { // figure scaled to h device pixels, cached
  const f = frames[name] || frames.fr_line; h = Math.max(8, Math.round(h / 2) * 2); const k = `${name}|${h}|${flip ? 1 : 0}|${grey ? 1 : 0}`; let c = memo.get(k); if (c) return c;
  c = document.createElement('canvas'); c.height = h; c.width = Math.max(1, Math.round(f[2] * h / f[3])); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; if (flip) { g.translate(c.width, 0); g.scale(-1, 1); } if (grey) g.filter = 'grayscale(.85) brightness(1.08)';
  g.drawImage(sheet, f[0], f[1], f[2], f[3], 0, 0, c.width, h); if (memo.size > 900) memo.clear(); memo.set(k, c); return c;
}
export function figHtml(name, h, flip = false) { // the same figure as an HTML element
  const f = frames[name] || frames.fr_line, k = h / f[3]; return `<i class="fig" style="width:${(f[2] * k).toFixed(1)}px;height:${h}px;background-size:${2048 * k}px auto;background-position:${-f[0] * k}px ${-f[1] * k}px${flip ? ';transform:scaleX(-1)' : ''}"></i>`;
}

export class Cam {
  constructor(cv) { this.cv = cv; this.x = 0; this.y = 0; this.z = 5; this.w = 1; this.h = 1; this.W = 100; this.H = 100; this.inset = { l: 0, t: 0, r: 0, b: 0 }; this.max = 40; this.k = 1; }
  resize() { this.k = dpr(); this.w = this.cv.clientWidth; this.h = this.cv.clientHeight; this.cv.width = Math.round(this.w * this.k); this.cv.height = Math.round(this.h * this.k); }
  world(W, H, max) { this.W = W; this.H = H; this.max = max; }
  get iw() { return Math.max(80, this.w - this.inset.l - this.inset.r); } get ih() { return Math.max(80, this.h - this.inset.t - this.inset.b); }
  get min() { return Math.min(this.iw / this.W, this.ih / this.H) * .96; }
  toS(x, y) { return [(x - this.x) * this.z + this.inset.l + this.iw / 2, (y - this.y) * this.z + this.inset.t + this.ih / 2]; }
  toW(sx, sy) { return [(sx - this.inset.l - this.iw / 2) / this.z + this.x, (sy - this.inset.t - this.ih / 2) / this.z + this.y]; }
  fit() { this.z = this.min; this.x = this.W / 2; this.y = this.H / 2; }
  bound() { this.z = clamp(this.z, this.min, this.max); const hx = this.iw / 2 / this.z, hy = this.ih / 2 / this.z, m = 2; this.x = hx * 2 > this.W + m * 2 ? this.W / 2 : clamp(this.x, hx - m, this.W - hx + m); this.y = hy * 2 > this.H + m * 2 ? this.H / 2 : clamp(this.y, hy - m, this.H - hy + m); }
  zoom(f, sx = this.inset.l + this.iw / 2, sy = this.inset.t + this.ih / 2) { const [wx, wy] = this.toW(sx, sy); this.z = clamp(this.z * f, this.min, this.max); const [nx, ny] = this.toW(sx, sy); this.x += wx - nx; this.y += wy - ny; this.bound(); }
  apply(g) { const s = this.z * this.k; g.setTransform(s, 0, 0, s, (this.inset.l + this.iw / 2 - this.x * this.z) * this.k, (this.inset.t + this.ih / 2 - this.y * this.z) * this.k); }
  screen(g) { g.setTransform(this.k, 0, 0, this.k, 0, 0); }
  shows(x, y, m = 0) { const [a, b] = this.toS(x, y); return a > this.inset.l + m && b > this.inset.t + m && a < this.w - this.inset.r - m && b < this.h - this.inset.b - m; }
}

// ---- time ------------------------------------------------------------------
export const clock = { speed: 1, dirty: true, jobs: new Set() };
export const poke = () => { clock.dirty = true; };
export function tween(ms, fn) { ms = clock.speed ? ms / clock.speed : 0; if (ms < 1) { fn(1); poke(); return Promise.resolve(); } return new Promise(ok => clock.jobs.add({ t: 0, ms, fn, ok })); }
export const wait = ms => tween(ms, () => {});
export function tick(dt) { for (const j of [...clock.jobs]) { j.t += dt; const p = Math.min(1, j.t / j.ms); j.fn(p); clock.dirty = true; if (p >= 1) { clock.jobs.delete(j); j.ok(); } } }

export function input(cv, cam, view) { // drag, pinch, wheel, tap, hover
  const pts = new Map(); let moved = 0, pinch = 0, last = null; const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, at(e)); if (pts.size === 1) moved = 0; else { moved = 99; const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  cv.addEventListener('pointermove', e => {
    const p = at(e), o = pts.get(e.pointerId); if (!o) { if (e.pointerType === 'mouse') view()?.hover?.(...cam.toW(...p), p); return; }
    if (pts.size === 1) { const dx = p[0] - o[0], dy = p[1] - o[1]; moved += Math.abs(dx) + Math.abs(dy); if (moved > 7) { cam.x -= dx / cam.z; cam.y -= dy / cam.z; cam.bound(); view()?.hover?.(null); poke(); cv.style.cursor = 'grabbing'; } pts.set(e.pointerId, p); }
    else { pts.set(e.pointerId, p); const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (pinch) cam.zoom(d / pinch, ...c); if (last) { cam.x -= (c[0] - last[0]) / cam.z; cam.y -= (c[1] - last[1]) / cam.z; cam.bound(); } pinch = d; last = c; poke(); }
  });
  const up = e => { const p = pts.get(e.pointerId); pts.delete(e.pointerId); last = null; cv.style.cursor = ''; if (p && moved <= 7 && e.type === 'pointerup' && e.button === 0) view()?.tap?.(...cam.toW(...p), p); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', () => view()?.hover?.(null));
  cv.addEventListener('contextmenu', e => { e.preventDefault(); view()?.alt?.(...cam.toW(...at(e)), at(e)); });
  cv.addEventListener('wheel', e => { e.preventDefault(); cam.zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0014)), ...at(e)); poke(); }, { passive: false });
}

// ---- lettering and shapes --------------------------------------------------
export const SERIF = '"IM Fell English", Georgia, serif', SANS = '"Alegreya Sans", "Segoe UI", sans-serif';
export function label(g, t, x, y, { font, fill = '#2a2117', halo = 'rgba(244,234,208,.88)', w = 3, align = 'center', base = 'middle' } = {}) { g.font = font; g.textAlign = align; g.textBaseline = base; if (halo) { g.lineJoin = 'round'; g.strokeStyle = halo; g.lineWidth = w; g.strokeText(t, x, y); } g.fillStyle = fill; g.fillText(t, x, y); }
export function hexPath(g, x, y, s) { g.moveTo(x, y - s); for (let k = 1; k < 6; k++) { const a = (k * 60 - 90) * Math.PI / 180; g.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s); } g.closePath(); }
export const corner = (x, y, s, k) => { const a = (k * 60 - 90) * Math.PI / 180; return [x + Math.cos(a) * s, y + Math.sin(a) * s]; }; // corner k and k+1 bound direction k
export function smooth(g, P) { if (P.length < 2) return; g.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length - 1; i++) g.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2); const e = P[P.length - 1]; g.lineTo(e[0], e[1]); }
export function pill(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, r); }
export function flag(g, x, y, h, color, light) { g.strokeStyle = '#2a2117'; g.lineWidth = Math.max(1, h * .07); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h); g.stroke(); g.beginPath(); g.moveTo(x, y - h); g.quadraticCurveTo(x + h * .3, y - h * 1.12, x + h * .7, y - h * .95); g.lineTo(x + h * .7, y - h * .52); g.quadraticCurveTo(x + h * .3, y - h * .66, x, y - h * .5); g.closePath(); g.fillStyle = color; g.fill(); g.strokeStyle = light; g.lineWidth = Math.max(.6, h * .05); g.stroke(); }
export function star(g, x, y, r, n = 6, inner = .62) { for (let i = 0; i < n * 2; i++) { const a = Math.PI * i / n - Math.PI / 2, q = i % 2 ? r * inner : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); }
