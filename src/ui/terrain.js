// Paints hill shading, hachures and woods in the manner of a staff map of about 1800.
// Used for every battlefield and for campaign maps that come without a painted backdrop.
const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** grid: Grid, lvl: heights, wood: booleans, P: pixels per hex side. Returns a canvas and a height sampler. */
export function paint({ grid: G, lvl, wood, P, seed = 1, fields = true }) {
  const W = Math.ceil((G.cols + .5) * Math.sqrt(3) * P), H = Math.ceil((G.rows * 1.5 + .5) * P), cv = document.createElement('canvas'), R = rng(seed); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const S = 6, nx = Math.ceil(W / S) + 1, ny = Math.ceil(H / S) + 1, h = new Float32Array(nx * ny); let lo = 1e9, hi = -1e9; for (const v of lvl) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { // smooth surface through the hex heights
    const ux = x * S / P, uy = y * S / P, r0 = Math.round((uy - 1) / 1.5); let a = 0, w = 0;
    for (let r = r0 - 1; r <= r0 + 1; r++) { if (r < 0 || r >= G.rows) continue; const c0 = Math.round(ux / Math.sqrt(3) - .5 - (r & 1) * .5); for (let c = c0 - 1; c <= c0 + 1; c++) { const i = G.at(c, r); if (i < 0) continue; const [hx, hy] = G.xy(i), d = (hx - ux) ** 2 + (hy - uy) ** 2, k = Math.exp(-d * .75); a += lvl[i] * k; w += k; } }
    h[y * nx + x] = w ? a / w : lvl[0];
  }
  const at = (x, y) => h[Math.max(0, Math.min(ny - 1, y)) * nx + Math.max(0, Math.min(nx - 1, x))], small = document.createElement('canvas'); small.width = nx; small.height = ny; const sg = small.getContext('2d'), im = sg.createImageData(nx, ny), span = Math.max(4, hi - lo);
  const LOW = [205, 206, 158], MID = [226, 213, 170], TOP = [203, 176, 128];
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    const v = (at(x, y) - lo) / span, sl = (at(x + 1, y) - at(x - 1, y)) + (at(x, y + 1) - at(x, y - 1)), c = v < .5 ? mix(LOW, MID, v * 2) : mix(MID, TOP, v * 2 - 1), n = (R() - .5) * 5, sh = Math.max(-34, Math.min(26, -sl * -26 * .9)), i = (y * nx + x) * 4; im.data[i] = c[0] + sh + n; im.data[i + 1] = c[1] + sh + n; im.data[i + 2] = c[2] + sh * .85 + n; im.data[i + 3] = 255;
  }
  sg.putImageData(im, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(small, 0, 0, nx * S, ny * S);
  if (fields) for (let k = 0; k < G.n * .3; k++) { // ploughed strips and meadows
    const i = (R() * G.n) | 0; if (wood[i]) continue; const [x, y] = G.xy(i), a = R() * Math.PI, w = P * (.6 + R() * .8), d = P * (.35 + R() * .5); g.save(); g.translate(x * P, y * P); g.rotate(a); g.globalAlpha = .2; g.fillStyle = ['#b9b56a', '#c79f5c', '#a4a867', '#e6d9a0'][(R() * 4) | 0]; g.fillRect(-w / 2, -d / 2, w, d); g.globalAlpha = .16; g.strokeStyle = '#6b5a33'; g.lineWidth = .8; g.beginPath(); for (let q = -d / 2; q < d / 2; q += 4) { g.moveTo(-w / 2, q); g.lineTo(w / 2, q); } g.stroke(); g.restore();
  }
  g.lineCap = 'round'; const step = 7; // hachures run downhill; steeper means denser and darker
  for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) {
    const px = x + (R() - .5) * step, py = y + (R() - .5) * step, ix = Math.round(px / S), iy = Math.round(py / S), gx = (at(ix + 2, iy) - at(ix - 2, iy)) / 4, gy = (at(ix, iy + 2) - at(ix, iy - 2)) / 4, s = Math.hypot(gx, gy) * P / S; if (s < .7 || R() > s * .42) continue; const L = 5 + Math.min(9, s * 2.2), ux = -gx / (s * S / P), uy = -gy / (s * S / P);
    g.strokeStyle = `rgba(84,58,30,${Math.min(.62, .12 + s * .1)})`; g.lineWidth = Math.min(1.7, .6 + s * .16); g.beginPath(); g.moveTo(px - ux * L / 2, py - uy * L / 2); g.lineTo(px + ux * L / 2, py + uy * L / 2); g.stroke();
  }
  const T = []; for (let i = 0; i < G.n; i++) if (wood[i]) { const [x, y] = G.xy(i); for (let k = 0; k < 15; k++) { const a = R() * 6.283, d = Math.sqrt(R()) * .98; T.push([x * P + Math.cos(a) * d * P, y * P + Math.sin(a) * d * P, P * (.13 + R() * .1), R()]); } }
  T.sort((a, b) => a[1] - b[1]); for (const [x, y, r] of T) { g.fillStyle = 'rgba(50,56,30,.3)'; g.beginPath(); g.ellipse(x + r * .5, y + r * .45, r * 1.05, r * .7, 0, 0, 7); g.fill(); }
  for (const [x, y, r, v] of T) { g.fillStyle = v < .33 ? '#7c8f5a' : v < .66 ? '#8a9a62' : '#6d8250'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = 'rgba(46,58,30,.75)'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, r, -.3, 2.6); g.stroke(); g.fillStyle = 'rgba(226,226,164,.4)'; g.beginPath(); g.arc(x - r * .3, y - r * .32, r * .4, 0, 7); g.fill(); }
  return cv;
}
export function houses(g, x, y, s, n, seed, roof = ['#a8452f', '#b8553a', '#8f4a35']) { // a village seen from above, s = hex side in pixels
  const R = rng(seed * 7919 + 13), B = []; for (let t = 0; t < 60 && B.length < n; t++) { const a = R() * 6.283, d = Math.sqrt(R()) * s * .7, w = s * (.2 + R() * .14), h = s * (.14 + R() * .06), q = [x + Math.cos(a) * d, y + Math.sin(a) * d, w, h, (R() - .5) * 1.1]; if (B.every(o => Math.hypot(o[0] - q[0], o[1] - q[1]) > s * .3)) B.push(q); }
  B.sort((a, b) => a[1] - b[1]); B.forEach(([a, b, w, h, r], i) => { g.save(); g.translate(a, b); g.rotate(r); g.fillStyle = 'rgba(50,36,20,.35)'; g.fillRect(-w / 2 + s * .04, -h / 2 + s * .05, w, h); g.fillStyle = roof[i % roof.length]; g.fillRect(-w / 2, -h / 2, w, h); g.fillStyle = 'rgba(255,225,180,.28)'; g.fillRect(-w / 2, -h / 2, w, h / 2); g.strokeStyle = 'rgba(48,24,14,.8)'; g.lineWidth = Math.max(.7, s * .02); g.strokeRect(-w / 2, -h / 2, w, h); g.restore(); });
}
