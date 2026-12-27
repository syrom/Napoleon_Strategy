// Pointy-top hexes, odd rows shifted right. Directions: 0 NE, 1 E, 2 SE, 3 SW, 4 W, 5 NW.
export const SQ3 = Math.sqrt(3);
export const opp = k => (k + 3) % 6;

export class Grid {
  constructor(cols, rows) { this.cols = cols; this.rows = rows; this.n = cols * rows; }
  col(i) { return i % this.cols; }
  row(i) { return (i / this.cols) | 0; }
  at(c, r) { return c >= 0 && r >= 0 && c < this.cols && r < this.rows ? r * this.cols + c : -1; }
  nb(i, k) {
    const c = i % this.cols, r = (i / this.cols) | 0, o = r & 1;
    switch (k) {
      case 0: return this.at(c + o, r - 1);
      case 1: return this.at(c + 1, r);
      case 2: return this.at(c + o, r + 1);
      case 3: return this.at(c - 1 + o, r + 1);
      case 4: return this.at(c - 1, r);
      default: return this.at(c - 1 + o, r - 1);
    }
  }
  neighbors(i) { const a = []; for (let k = 0; k < 6; k++) { const j = this.nb(i, k); if (j >= 0) a.push(j); } return a; }
  cube(i) { const c = this.col(i), r = this.row(i), x = c - ((r - (r & 1)) >> 1); return [x, r]; }
  dist(a, b) {
    const [q1, r1] = this.cube(a), [q2, r2] = this.cube(b), dq = q1 - q2, dr = r1 - r2;
    return Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr));
  }
  dirTo(a, b) { // direction of the neighbour of a that points best towards b
    const [x1, y1] = this.xy(a), [x2, y2] = this.xy(b);
    const ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI; // 0 = E
    return ((Math.round((ang + 60) / 60) % 6) + 6) % 6;
  }
  dirNb(a, b) { for (let k = 0; k < 6; k++) if (this.nb(a, k) === b) return k; return -1; }
  xy(i) { const c = this.col(i), r = this.row(i); return [(c + .5 + (r & 1) * .5) * SQ3, 1 + r * 1.5]; } // unit side length
  within(i, d) {
    const out = [], r = this.row(i);
    for (let y = Math.max(0, r - d); y <= Math.min(this.rows - 1, r + d); y++)
      for (let x = Math.max(0, this.col(i) - d - 1); x <= Math.min(this.cols - 1, this.col(i) + d + 1); x++) {
        const j = this.at(x, y); if (this.dist(i, j) <= d) out.push(j);
      }
    return out;
  }
  line(a, b) {
    const n = this.dist(a, b); if (!n) return [a];
    const [x1, y1] = this.xy(a), [x2, y2] = this.xy(b), out = [];
    for (let s = 0; s <= n; s++) out.push(this.pick(x1 + (x2 - x1) * s / n + 1e-4, y1 + (y2 - y1) * s / n + 1e-4));
    return out;
  }
  pick(x, y) { // coordinates in units of side length
    const r0 = Math.round((y - 1) / 1.5); let best = -1, bd = 1e9;
    for (let r = r0 - 1; r <= r0 + 1; r++) {
      const c0 = Math.round(x / SQ3 - .5 - (r & 1) * .5);
      for (let c = c0 - 1; c <= c0 + 1; c++) {
        const i = this.at(c, r); if (i < 0) continue;
        const [px, py] = this.xy(i), d = (px - x) ** 2 + (py - y) ** 2; if (d < bd) { bd = d; best = i; }
      }
    }
    return bd <= 1.05 ? best : -1;
  }
}

export class Heap {
  constructor() { this.a = []; }
  get size() { return this.a.length; }
  push(p, v) { const a = this.a; let i = a.length; a.push([p, v]); while (i) { const q = (i - 1) >> 1; if (a[q][0] <= a[i][0]) break; [a[q], a[i]] = [a[i], a[q]]; i = q; } }
  pop() {
    const a = this.a, t = a[0], l = a.pop();
    if (a.length) { a[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1][0] < a[c][0]) c++; if (a[i][0] <= a[c][0]) break; [a[c], a[i]] = [a[i], a[c]]; i = c; } }
    return t;
  }
}
