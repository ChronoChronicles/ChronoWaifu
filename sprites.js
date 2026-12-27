/* ============================================================================
 * sprites.js — Générateur de sprites pixel art (80×128) pour ChronoWaifu Chronicles
 * Port JavaScript du générateur Python : vues face / profil / dos, 3 frames d'animation.
 *
 * API publique : window.CWSprites
 *   .render(params, view, frame)  → canvas 80×128  (view : 'face' | 'side' | 'back', frame : 0|1|2)
 *   .fromSheet(fiche)             → paramètres de rendu depuis une fiche de personnage
 *   .defaultSheet()               → fiche par défaut
 *   .detectFromImage(img)         → fiche suggérée (couleurs) depuis un portrait
 *   .animate(canvas, sheet, view, scale) → démarre l'animation, retourne stop()
 *   .OPTIONS                      → listes de choix pour l'interface
 * ==========================================================================*/
(function (global) {
  'use strict';
  const W = 80, H = 128, CX = 40, N = W * H;

  /* ───────────── utilitaires ───────────── */
  const pyround = (x) => { const f = Math.floor(x), d = x - f; return d < .5 ? f : d > .5 ? f + 1 : (f % 2 === 0 ? f : f + 1); };
  const mul = (c, f) => c.map(v => Math.max(0, Math.min(255, Math.trunc(v * f))));
  function interp(x, xs, ys) {
    if (x <= xs[0]) return ys[0]; if (x >= xs[xs.length - 1]) return ys[ys.length - 1];
    for (let i = 1; i < xs.length; i++) if (x <= xs[i]) { const t = (x - xs[i - 1]) / (xs[i] - xs[i - 1]); return ys[i - 1] + t * (ys[i] - ys[i - 1]); }
    return ys[ys.length - 1];
  }
  const I = (pts, y) => interp(y, pts.map(q => q[0]), pts.map(q => q[1]));

  /* ───────────── masques ───────────── */
  const Z = () => new Uint8Array(N);
  const M_ = (fn) => { const m = Z(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (fn(x, y)) m[y * W + x] = 1; return m; };
  const ell = (cx, cy, rx, ry) => M_((x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1);
  const rect = (x0, y0, x1, y1) => M_((x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1);
  const OR = (...ms) => { const r = Z(); for (const m of ms) for (let i = 0; i < N; i++) if (m[i]) r[i] = 1; return r; };
  const AND = (a, b) => { const r = Z(); for (let i = 0; i < N; i++) r[i] = a[i] & b[i]; return r; };
  const ANDN = (a, ...bs) => { const r = Uint8Array.from(a); for (const b of bs) for (let i = 0; i < N; i++) if (b[i]) r[i] = 0; return r; };
  const at = (m, x, y) => (x >= 0 && x < W && y >= 0 && y < H) ? m[y * W + x] : 0;
  const shiftM = (m, dx, dy) => M_((x, y) => at(m, x - dx, y - dy));
  const dil = (m) => M_((x, y) => at(m, x, y) || at(m, x - 1, y) || at(m, x + 1, y) || at(m, x, y - 1) || at(m, x, y + 1));
  const setRow = (m, y, x0, x1) => { if (y < 0 || y >= H) return; x0 = Math.max(0, x0); x1 = Math.min(W, x1); for (let x = x0; x < x1; x++) m[y * W + x] = 1; };
  const setBox = (m, y0, y1, x) => { for (let y = Math.max(0, y0); y < Math.min(H, y1); y++) if (x >= 0 && x < W) m[y * W + x] = 1; };
  function poly(pts) {            // remplissage de polygone (centre de pixel + arêtes)
    const m = Z(), n = pts.length;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let inside = false;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
      }
      if (inside) m[y * W + x] = 1;
    }
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; for (const q of bres(a, b)) px(m, q[0], q[1]); }
    return m;
  }
  function segMask(a, b, wd) {
    const r = wd / 2, ax = a[0], ay = a[1], bx = b[0], by = b[1], dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1;
    return M_((x, y) => { let t = ((x - ax) * dx + (y - ay) * dy) / L2; t = Math.max(0, Math.min(1, t)); const px_ = ax + t * dx, py_ = ay + t * dy; return Math.hypot(x - px_, y - py_) <= r - .05; });
  }
  function px(m, x, y) { x = pyround(x); y = pyround(y); if (x >= 0 && x < W && y >= 0 && y < H) m[y * W + x] = 1; }
  function bres(a, b) {
    let x0 = pyround(a[0]), y0 = pyround(a[1]); const x1 = pyround(b[0]), y1 = pyround(b[1]);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy; const pts = [];
    for (let k = 0; k < 400; k++) { pts.push([x0, y0]); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
    return pts;
  }
  const idx = (x, y) => y * W + x;

  /* ───────────── canevas de peinture ───────────── */
  class C {
    constructor() { this.img = new Uint8ClampedArray(N * 4); this.u = Z(); }
    _set(i, col) { this.img[i * 4] = col[0]; this.img[i * 4 + 1] = col[1]; this.img[i * 4 + 2] = col[2]; this.img[i * 4 + 3] = 255; }
    put(m, col, shade = true, band = 0, hi = 1.16, lo = .8) {
      const hC = mul(col, hi), lC = mul(col, lo);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = idx(x, y); if (!m[i]) continue; this._set(i, col); }
      if (shade) {
        const hs = [], ls = [];
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const i = idx(x, y); if (!m[i]) continue;
          if (!at(m, x - 1, y - 1)) hs.push(i);
          if (!at(m, x + 1, y + 1) || (band && !at(m, x + band, y))) ls.push(i);
        }
        for (const i of ls) this._set(i, lC); for (const i of hs) this._set(i, hC);
      }
      for (let i = 0; i < N; i++) if (m[i]) this.u[i] = 1;
    }
    raw(m, col) { for (let i = 0; i < N; i++) if (m[i]) { this._set(i, col); this.u[i] = 1; } }
    tone(m, f) { for (let i = 0; i < N; i++) if (m[i]) for (let k = 0; k < 3; k++) this.img[i * 4 + k] = Math.max(0, Math.min(255, Math.trunc(this.img[i * 4 + k] * f))); }
    toned(m, f, P) { this.tone(ANDN(m, P), f); this.tone(AND(m, P), Math.pow(f, .35)); }
    outline(col = [40, 22, 30]) {
      const o = ANDN(dil(this.u), this.u);
      for (let i = 0; i < N; i++) if (o[i]) this._set(i, col);
      const base = Uint8ClampedArray.from(this.img), got = Z();
      for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const i = idx(x, y); if (!o[i] || got[i]) continue;
          const sx = x - dx, sy = y - dy; if (!at(this.u, sx, sy)) continue;
          const j = idx(sx, sy);
          for (let k = 0; k < 3; k++) this.img[i * 4 + k] = Math.max(0, Math.min(255, Math.trunc(base[j * 4 + k] * .36 + col[k] * .45)));
          got[i] = 1;
        }
      }
    }
  }

  /* ───────────── données ───────────── */
  const DRESS = [[30, 12.5], [34, 14.5], [40, 15.5], [46, 14.5], [50, 11.5], [54, 9], [58, 8.3], [62, 9.6], [66, 12], [70, 13.6], [78, 13.9], [86, 14.3], [92, 15.6], [98, 18], [102, 19.8]];
  const MORPH = {
    mince: { belly: 0, sf: .94, bf: .92, wf: .92, hf: .9, legs: 1, arm: .85, face: 0 },
    sablier: { belly: 0, sf: 1, bf: 1, wf: 1, hf: 1, legs: 0, arm: 1, face: 0 },
    athletique: { belly: 0, sf: 1.1, bf: .98, wf: .98, hf: .96, legs: -1, arm: 1.15, face: 0 },
    ronde: { belly: 2.6, sf: 1.1, bf: 1.18, wf: 1.36, hf: 1.3, legs: -4, arm: 1.4, face: .5 },
  };
  const mf = (M, y) => interp(y, [30, 46, 58, 70, 102], [M.sf, M.bf, M.wf, M.hf, M.hf]);
  const ETH = {
    asiatique: { skin: [234, 196, 168], iris: [48, 32, 28], mono: true, tilt: 1, eh: 1, nose: 1, lips: [1, 1, 5], lc: [188, 90, 100], lc2: [214, 128, 134], brow: 1, facew: .5, sp: 3.7, tb: 47.7, tn: 49.6, lu: 49.0, ll: 48.0, cx: 47.0, hair: [32, 24, 28] },
    caucasienne: { skin: [240, 206, 186], iris: [98, 128, 150], mono: false, tilt: 0, eh: 2, nose: 1, lips: [1, 1, 5], lc: [190, 84, 96], lc2: [220, 124, 130], brow: 1, facew: 0, sp: 3.6, tb: 48.6, tn: 51.8, lu: 49.6, ll: 48.6, cx: 48.0, hair: [120, 82, 56] },
    latina: { skin: [210, 160, 124], iris: [66, 40, 30], mono: false, tilt: 0, eh: 2, nose: 2, lips: [1, 2, 6], lc: [170, 70, 84], lc2: [204, 104, 110], brow: 2, facew: .2, sp: 3.6, tb: 48.2, tn: 50.8, lu: 50.0, ll: 49.0, cx: 47.6, hair: [52, 32, 28] },
    orientale: { skin: [200, 152, 116], iris: [56, 38, 28], mono: false, tilt: 1, eh: 2, nose: 2, lips: [2, 2, 6], lc: [164, 74, 82], lc2: [196, 106, 108], brow: 2, facew: 0, sp: 3.6, tb: 48.9, tn: 51.9, lu: 49.6, ll: 48.8, cx: 47.8, hair: [28, 20, 24] },
    black: { skin: [120, 78, 56], iris: [40, 26, 22], mono: false, tilt: 0, eh: 2, nose: 3, lips: [2, 2, 6], lc: [140, 64, 66], lc2: [170, 88, 86], brow: 1, facew: .3, sp: 3.7, tb: 47.6, tn: 50.6, lu: 50.8, ll: 49.8, cx: 47.4, hair: [24, 18, 20] },
    metisse: { skin: [176, 126, 94], iris: [64, 40, 30], mono: false, tilt: 0, eh: 2, nose: 2, lips: [1, 2, 6], lc: [160, 72, 80], lc2: [196, 102, 106], brow: 1, facew: .2, sp: 3.6, tb: 48.0, tn: 50.6, lu: 50.2, ll: 49.2, cx: 47.6, hair: [40, 26, 24] },
  };
  function baseProfile(p, HEM) {
    const AL = [[30, 11], [34, 12.2], [40, 12.8], [46, 11.8], [50, 10], [54, 8.4], [58, 7.8], [62, 9.6], [68, 12.6], [HEM - 12, 16.2], [HEM, 18.6]];
    const TUBE = [[30, 11], [34, 12.2], [40, 14.2], [46, 13], [50, 10.4], [54, 8.4], [58, 8.2], [62, 10], [68, 12.4], [76, 13.2], [HEM, 13.6]];
    return p.cut === 'aline' ? AL : p.cut === 'tube' ? TUBE : DRESS;
  }
  function prof(pts, dy = 0) {
    const m = Z(), a = pts[0][0], b = pts[pts.length - 1][0];
    for (let y = a; y <= b; y++) { const hw = I(pts, y); if (y + dy >= 0 && y + dy < H) setRow(m, y + dy, pyround(CX - hw), pyround(CX + hw)); }
    return m;
  }
  function putZones(c, dm, p, d) {
    const z = p.zones;
    if (!z) { c.put(dm, p.dress, true, 3, 1.16, .78); return; }
    for (const [y0, y1, col] of z) {
      const M = AND(dm, rect(0, y0 + d, W, y1 + d));
      c.put(M, col, true, 3, 1.16, .78);
    }
  }
  const pget = (p, k, dflt) => (p[k] === undefined || p[k] === null) ? dflt : p[k];

  /* ───────────── mains articulées ───────────── */
  const LEN = [3.8, 2.8, 2.4], FL = { i: .95, m: 1.05, r: .95, p: .78 };
  const POSES = {
    repos: { solid: true, sp: [0, 0, 0, 0], cu: [8, 12, 16, 22], th: [-26, 10], view: 'front' },
    repos_side: { sp: [0, 3, 5, 8], cu: [16, 24, 32, 40], th: [-22, 12], view: 'side' },
    ouverte: { sp: [-13, -3, 7, 18], cu: [0, 0, 0, 0], th: [-52, 0], view: 'front' },
  };
  function hand(img, x, y, rot, mirror, pose, skin, nail) {
    const P = POSES[pose], view = P.view, ang = rot * Math.PI / 180, ca = Math.cos(ang), sa = Math.sin(ang), mx = mirror ? -1 : 1;
    const Wf = (lx, ly) => { lx *= mx; return [x + (lx * ca - ly * sa), y + (lx * sa + ly * ca)]; };
    const shade = mul(skin, .8), lite = mul(skin, 1.1), nailc = nail || skin.map(v => Math.trunc(v * .78 + 255 * .22));
    const palm = poly([[-1.5, .3], [1.5, .3], [2.5, -1.8], [2.5, -4.6], [-1.5, -4.6], [-2.5, -2.4]].map(q => Wf(q[0], q[1])));
    const bases = [[-1, -4.6], [0, -4.9], [1, -4.8], [2, -4.4]], keys = 'imrp', fingers = [];
    for (let k = 0; k < 4; k++) {
      const [bx, by] = bases[k], sp = P.sp[k], cu = P.cu[k], L = FL[keys[k]], pts = [[bx, by]]; let cx_ = bx, cy_ = by;
      for (let j = 0; j < 3; j++) {
        let a_, ll;
        if (view === 'side') { a_ = sp + cu * (j + 1); ll = LEN[j] * L; }
        else { a_ = sp; ll = LEN[j] * L * Math.cos(cu * (j + 1) * Math.PI / 180); }
        cx_ += Math.sin(a_ * Math.PI / 180) * ll; cy_ -= Math.cos(a_ * Math.PI / 180) * ll; pts.push([cx_, cy_]);
      }
      fingers.push(pts);
    }
    const sgn = view === 'side' ? -1 : 1; const ta = P.th[0] * sgn, tc = P.th[1] * sgn, tb = [-2.2 * sgn, -1.6], tl = [2.6, 2.2], tp = [tb];
    { let cx_ = tb[0], cy_ = tb[1]; for (let j = 0; j < 2; j++) { const a_ = ta + tc * (j + 1) * (view === 'side' ? 1 : .6); cx_ += Math.sin(a_ * Math.PI / 180) * tl[j]; cy_ -= Math.cos(a_ * Math.PI / 180) * tl[j]; tp.push([cx_, cy_]); } }
    const wr = poly([Wf(-1.7, 2.5), Wf(1.7, 2.5), Wf(1.8, .2), Wf(-1.8, .2)]);
    const HM = Z();
    const paint = (m, col) => { for (let i = 0; i < N; i++) if (m[i]) { img[i * 4] = col[0]; img[i * 4 + 1] = col[1]; img[i * 4 + 2] = col[2]; img[i * 4 + 3] = 255; HM[i] = 1; } };
    paint(wr, skin); paint(palm, skin);
    paint(M_((X, Y) => palm[idx(X, Y)] && !at(palm, X + 1, Y + 1)), shade);
    paint(M_((X, Y) => palm[idx(X, Y)] && !at(palm, X - 1, Y - 1)), lite);
    const Mt = Z(); for (let i = 0; i < tp.length - 1; i++) for (const q of bres(Wf(...tp[i]), Wf(...tp[i + 1]))) px(Mt, q[0], q[1]);
    paint(Mt, skin);
    const tEnd = Wf(...tp[tp.length - 1]);
    const FA = Z();
    for (const k of [3, 0, 2, 1]) {
      const pts = fingers[k].map(q => Wf(q[0], q[1])), Mf = Z();
      for (let i = 0; i < 3; i++) for (const q of bres(pts[i], pts[i + 1])) px(Mf, q[0], q[1]);
      paint(Mf, skin); for (let i = 0; i < N; i++) if (Mf[i]) FA[i] = 1;
      for (const q of pts.slice(1, 3)) { const xx = pyround(q[0]), yy = pyround(q[1]); if (xx >= 0 && xx < W && yy >= 0 && yy < H) { const i = idx(xx, yy); img[i * 4] = shade[0]; img[i * 4 + 1] = shade[1]; img[i * 4 + 2] = shade[2]; } }
      const xx = pyround(pts[3][0]), yy = pyround(pts[3][1]); if (xx >= 0 && xx < W && yy >= 0 && yy < H) { const i = idx(xx, yy); img[i * 4] = nailc[0]; img[i * 4 + 1] = nailc[1]; img[i * 4 + 2] = nailc[2]; }
    }
    if (P.solid) {
      const f9 = mul(skin, .9);
      for (let yy = 0; yy < H; yy++) {
        let lo = -1, hi = -1; for (let xx = 0; xx < W; xx++) if (FA[idx(xx, yy)]) { if (lo < 0) lo = xx; hi = xx; }
        if (hi > lo) for (let xx = lo; xx <= hi; xx++) { const i = idx(xx, yy); if (!FA[i]) { img[i * 4] = f9[0]; img[i * 4 + 1] = f9[1]; img[i * 4 + 2] = f9[2]; img[i * 4 + 3] = 255; HM[i] = 1; } }
      }
    }
    { const xx = pyround(tEnd[0]), yy = pyround(tEnd[1]); if (xx >= 0 && xx < W && yy >= 0 && yy < H) { const i = idx(xx, yy); img[i * 4] = nailc[0]; img[i * 4 + 1] = nailc[1]; img[i * 4 + 2] = nailc[2]; } }
    if (P.solid) for (let it = 0; it < 2; it++) {
      const g = M_((X, Y) => !HM[idx(X, Y)] && ((at(HM, X - 1, Y) && at(HM, X + 1, Y)) || (at(HM, X, Y - 1) && at(HM, X, Y + 1))));
      for (let i = 0; i < N; i++) if (g[i]) { img[i * 4] = shade[0]; img[i * 4 + 1] = shade[1]; img[i * 4 + 2] = shade[2]; img[i * 4 + 3] = 255; HM[i] = 1; }
    }
  }

  /* ───────────── rendu de face / de dos ───────────── */
  function renderFront(p, bob = 0, sway = 0, blink = false) {
    const back = !!p._back, E = ETH[p.ethnie] || null, c = new C(), d = bob;
    const skin = p.skin || E.skin, hair = p.hair || (E ? E.hair : [60, 40, 34]), b = pget(p, 'bust', 3), hl = p.hair_hi || mul(hair, 1.5);
    const MO = MORPH[p.morph || 'sablier'], bfm = MO.bf;
    const rx = (6.6 + b * .7) * bfm, ry = (5.6 + b * .6) * (1 + (bfm - 1) * .5), bx = (6.2 + b * .18) * bfm, cy = 42 + b * .35;
    // cheveux arrière
    const hb = ell(CX, 15 + d, 13.5, 16), HL = pget(p, 'hair_len', 66), WA = pget(p, 'wave', 1.2);
    for (let y = 24; y <= HL; y++) {
      const wv = WA * Math.sin(y / (WA < 2 ? 4.5 : 3.2) + sway * .6), shf = sway * Math.max(0, y - 52) / 9;
      let L = pyround(CX - 13.5 - (y - 24) * .02 + wv - shf), R = pyround(CX + 13.5 + (y - 24) * .02 - wv - shf);
      if (y > HL - 10) { L += Math.floor((y - (HL - 10)) / 2); R -= Math.floor((y - (HL - 10)) / 2); }
      setRow(hb, y + d, L, R);
    }
    c.put(hb, hair, true, 3);
    for (let k = 0; k < 6; k++) { const yy = 30 + k * 6; c.raw(AND(rect(CX - 12 + (k % 2) * 2, yy + d, CX - 11 + (k % 2) * 2, yy + 3 + d), hb), hl); }
    // jambes
    const HEM = pget(p, 'hem', 102), legsP = pget(p, 'legs', 0);
    for (const sg of [-1, 1]) for (let y = HEM + 1; y < 118; y++) {
      const w = pyround((y < HEM + 6 ? 7 : y < HEM + 11 ? 6 : 4) - (legsP + MO.legs) * (y < HEM + 11 ? 1 : .4));
      const cxl = CX + sg * (5.2 * mf(MO, HEM) - (y - HEM) * .04), x0 = pyround(cxl - w / 2), m = Z(); setRow(m, y, x0, x0 + w);
      c.put(m, skin, true, 2, 1.1, .86);
    }
    c.tone(AND(rect(0, HEM + 1, W, 128), M_((x, y) => c.u[idx(x, y)] && x >= CX + 2)), .9);
    // chaussures
    const sc = p.shoe || [242, 238, 232];
    for (const sg of [-1, 1]) {
      const fx = CX + sg * 5.8;
      if (p.wedge) { c.put(ell(fx, 120.5, 4.4, 2.8), sc, true, 2); c.raw(rect(Math.trunc(fx) - 1, 115, Math.trunc(fx) + 1, 115), mul(sc, .85)); c.put(rect(Math.trunc(fx) - 3, 122, Math.trunc(fx) + 3, 126), p.wedge, true, 2); continue; }
      const ix = pyround(fx);
      if (p.flat) { c.put(ell(fx, 121.5, 4.2, 2.2), sc, true, 1); c.raw(rect(ix - 2, 123, ix + 2, 123), mul(sc, .55)); continue; }
      c.put(rect(ix - 1, 124, ix, 127), mul(sc, .8), false);
      const up = Z();
      for (const [yy, wd] of [[118, 4], [119, 5], [120, 6], [121, 6], [122, 5], [123, 3]]) { const sx = pyround(sg * (yy >= 121 ? .5 : 0)); setRow(up, yy, ix - Math.floor(wd / 2) + sx, ix - Math.floor(wd / 2) + wd + sx); }
      c.put(up, sc, true, 1, 1.16, .82);
      c.raw(rect(ix - 1, 118, ix, 119), skin); c.raw(rect(ix - 2, 123, ix + 1, 123), mul(sc, .55)); c.raw(rect(ix - 2, 115, ix + 1, 116), mul(sc, .9));
    }
    // bras
    const OFF = [[31, 13.4], [38, 16.4], [48, 17.7], [58, 17.9], [66, 17.0], [74, 16.0], [78, 15.7]];
    const WD = [[31, 5.6], [38, 5.6], [48, 5.2], [58, 4.6], [66, 3.6], [72, 2.8], [78, 2.8]];
    const HANDS = [];
    for (const sg of [-1, 1]) {
      const M = Z();
      for (let y = 31; y < 77; y++) {
        const yy_ = Math.min(y, HEM - 1), b0 = baseProfile(p, HEM);
        const gr = I(b0.map(q => [q[0], q[1] * mf(MO, q[0])]), yy_) - I(b0, yy_), w = I(WD, y) * MO.arm, o = I(OFF, y) + gr + (w - I(WD, y)) / 2;
        const l = pyround(CX + sg * o - w / 2), r = pyround(CX + sg * o + w / 2);
        setRow(M, y + (y < 58 ? d : 0), l, r);
      }
      c.put(M, skin, true, 1, 1.07, .84);
      if (p.bracelet && sg > 0) c.raw(AND(M, rect(0, 70, W, 73)), p.bracelet);
      const b0 = baseProfile(p, HEM), yy = Math.min(76, HEM - 1);
      const hx = CX + sg * (15.6 + I(b0.map(q => [q[0], q[1] * mf(MO, q[0])]), yy) - I(b0, yy) + (MO.arm - 1) * 1.5);
      HANDS.push([hx, sg]);
    }
    c.put(AND(rect(CX - 15, 28 + d, CX + 15, 34 + d), ell(CX, 34 + d, 16, 6.5)), skin, true, 2);
    c.put(rect(CX - 3, 22 + d, CX + 3, 32 + d), skin, false); c.tone(rect(CX - 3, 22 + d, CX + 3, 25 + d), .82);
    // robe
    const PR0 = baseProfile(p, HEM), GL = pget(p, 'glutes', 2);
    let PR = PR0.map(q => [q[0], q[1] * mf(MO, q[0])]);
    PR = PR.map(q => [q[0], q[1] + GL * .55 * Math.exp(-(((q[0] - 72) / 9.0) ** 2))]);
    let dr = prof(PR, d);
    let Bl = ell(CX - bx, cy + d, rx, ry), Br = ell(CX + bx, cy + d, rx, ry);
    if (back) { Bl = Z(); Br = Z(); dr = OR(dr, ell(CX - 5.8, 73 + d, 6.6 + GL * .5, 6.2 + GL * .45), ell(CX + 5.8, 73 + d, 6.6 + GL * .5, 6.2 + GL * .45)); }
    else dr = OR(dr, Bl, Br);
    const hem = Z(), lace = Z();
    for (let x = 0; x < W; x++) if (at(dr, x, HEM + d)) { const e = Math.floor(x / 3) % 2 ? 1 : 0; hem[idx(x, HEM + 1 + d + e)] = 1; for (let yy = HEM + 2 + d + e; yy < HEM + 4 + d + e; yy++) if (yy < H) lace[idx(x, yy)] = 1; }
    let scoop = back ? ell(CX, 26 + d, 8.5, 6.5) : ell(CX, 31 + d, 9.2, 10.2);
    const swd = pget(p, 'strap_w', 3);
    let straps = OR(rect(CX - 10, 29 + d, CX - 10 + swd - 1, 37 + d), rect(CX + 10 - swd + 1, 29 + d, CX + 10, 37 + d));
    let dm = OR(ANDN(OR(dr, hem), scoop, rect(0, 0, W, 28 + d)), AND(straps, OR(dr, rect(CX - 11, 26 + d, CX + 11, 38 + d))));
    if (p.halter) {
      const tri = poly([[CX - 2, 28 + d], [CX + 2, 28 + d], [CX + 14, 41 + d], [CX - 14, 41 + d]]);
      scoop = ANDN(rect(CX - 18, 26 + d, CX + 18, 39 + d), tri);
      straps = OR(segMask([CX - 7, 36 + d], [CX - 2, 27 + d], 2), segMask([CX + 7, 36 + d], [CX + 2, 27 + d], 2));
      dm = OR(ANDN(OR(dr, hem), scoop, rect(0, 0, W, 28 + d)), straps);
    }
    const laceM = ANDN(lace, dm, rect(0, 0, W, HEM + 1 + d));
    putZones(c, dm, p, d);
    if (pget(p, 'lace', true)) { c.put(laceM, [244, 236, 230], false); c.tone(laceM, .96); }
    const chest = AND(AND(ANDN(scoop, dm), OR(dr, Bl, Br)), rect(0, 26 + d, W, H));
    c.put(chest, skin, false); c.tone(AND(chest, rect(0, 0, W, 33 + d)), .9);
    // pois
    const D = Z();
    if (p.dots) {
      for (let y = 36; y < 110; y++) { const r = Math.floor(y / 9); for (let x = 0; x < W; x++) { const dx = (x + (r % 2) * 5) % 10, dy = y % 9; if (dx < 4 && dy < 4 && !((dx === 0 || dx === 3) && (dy === 0 || dy === 3))) { if (y + d < H) D[idx(x, y + d)] = 1; } } }
      const Dm = ANDN(AND(D, dm), straps, hem); D.fill(0); for (let i = 0; i < N; i++) D[i] = Dm[i]; c.raw(D, p.dots);
    }
    for (const [B, sg] of [[Bl, -1], [Br, 1]]) {
      c.toned(AND(AND(B, dm), rect(0, cy + d + ry - 2.5, W, H)), .74, D);
      const crease = AND(AND(M_((x, y) => B[idx(x, y)] && !at(B, x, y + 1)), rect(0, 0, W, H)), AND(dm, M_((x, y) => y > cy + d + 2)));
      c.toned(crease, .58, D);
      c.toned(AND(ell(CX + sg * bx - 2, cy + d - 2, rx * .42, ry * .36), dm), 1.2, D);
    }
    c.toned(AND(rect(CX - 1, 38 + d, CX, Math.trunc(cy + d + ry - 1)), dm), .66, D);
    for (const off of [-9, -4, 4, 9]) for (let y = HEM - 14; y <= HEM; y++) {
      const x = pyround(CX + off * (1 + (y - 88) * .025)); if (at(dm, x, y + d)) { const m = Z(); if (y + d < H) m[idx(x, y + d)] = 1; c.toned(m, .84, D); }
    }
    c.toned(AND(dm, M_((x, y) => x >= CX + I(PR, 70) - 3 && y > 58 + d && y < HEM + d)), .88, D);
    if (back) {
      for (const sx of [-5.8, 5.8]) {
        const lb = AND(ell(CX + sx, 73 + d, 6.6 + GL * .5, 6.2 + GL * .45), dm);
        c.tone(AND(lb, rect(0, 73 + d + 3, W, H)), .8); c.tone(AND(ell(CX + sx - 1.5, 73 + d - 2, 3.2, 2.6), dm), 1.2);
      }
      c.tone(AND(rect(CX - 1, 64 + d, CX, 84 + d), dm), .66);
      c.tone(AND(dm, rect(CX - 14, 84 + d - 1, CX + 14, 84 + d)), .85);
      c.put(AND(hb, rect(0, 26 + d, W, H)), hair, true, 3);
      for (let k = 0; k < 6; k++) { const yy = 32 + k * 6; c.raw(AND(rect(CX - 9 + (k % 2) * 3, yy + d, CX - 8 + (k % 2) * 3, yy + 3 + d), hb), hl); }
    }
    // tête
    const head = ell(CX, 14.5 + d, 7.2 + MO.face + (E ? E.facew : 0), 10);
    let hf = ANDN(ell(CX, 10 + d, 10.8, 10), ell(CX + 1, 19 + d, 7.4, 12));
    hf = OR(hf, rect(CX - 11, 13 + d, CX - 8, pget(p, 'lockL', 32) + d), rect(CX + 8, 13 + d, CX + 11, pget(p, 'lockR', 29) + d));
    const sw = Z();
    for (let x = CX - 9; x < CX + 10; x++) { const yy = 5 + (x > CX - 3 ? Math.abs(x - (CX - 3)) * .2 : Math.abs(x - (CX - 3)) * .4); for (let y = Math.trunc(yy) + d - 5; y < Math.trunc(yy) + d + 3; y++) if (y >= 0 && y < H) sw[idx(x, y)] = 1; }
    hf = OR(hf, AND(sw, ell(CX, 12 + d, 10.5, 10))); hf = AND(hf, ell(CX, 14 + d, 13, 16));
    c.put(ANDN(head, hf), skin, false); c.put(hf, hair, true, 3);
    const ey = 14 + d;
    const E_ = E ? Object.assign({}, E, { iris: p.eye || E.iris }) : { mono: false, tilt: 0, eh: 2, nose: 1, lips: [1, 1, 5], lc: [176, 52, 68], lc2: [214, 100, 110], brow: 1, sp: 3.6, iris: p.eye || [70, 40, 30] };
    for (const sg of [-1, 1]) {
      const ex = pyround(CX + sg * E_.sp - 1), o = sg < 0 ? ex : ex + 2, wing = sg < 0 ? o - 1 : o + 1, liner = [40, 22, 28], iris = E_.iris;
      if (blink) {
        if (E_.mono) c.raw(rect(Math.min(CX + sg * 6, CX + sg * 3), ey, Math.max(CX + sg * 6, CX + sg * 3), ey), liner);
        else c.raw(rect(ex, ey + 1, ex + 2, ey + 1), liner);
      } else if (E_.mono) {
        const xs = [CX + sg * 6, CX + sg * 5, CX + sg * 4, CX + sg * 3];
        for (const x of xs) c.raw(rect(x, ey - 1, x, ey - 1), liner);
        c.raw(rect(xs[0] + sg, ey - 2, xs[0] + sg, ey - 2), liner);
        c.raw(rect(xs[3] - sg, ey - 1, xs[3] - sg, ey - 1), mul(liner, 1.4));
        for (const x of [xs[0], xs[3]]) { c.raw(rect(x, ey, x, ey), [238, 234, 230]); c.raw(rect(x, ey + 1, x, ey + 1), mul(skin, .9)); }
        const lo = Math.min(xs[1], xs[2]), hi = Math.max(xs[1], xs[2]);
        c.raw(rect(lo, ey, hi, ey + 1), iris); c.raw(rect(xs[2], ey, xs[2], ey), mul(iris, 2.3)); c.raw(rect(lo, ey + 1, hi, ey + 1), mul(iris, .8));
      } else {
        c.raw(rect(ex, ey, ex + 2, ey + 1), [255, 255, 255]); c.raw(rect(ex + 1, ey, ex + 1, ey + 1), iris); c.raw(rect(ex + 1, ey, ex + 1, ey), mul(iris, .7));
        c.raw(rect(ex, ey - 1, ex + 2, ey - 1), liner);
        if (E_.tilt) c.raw(rect(wing, ey - 2, wing, ey - 1), liner);
      }
      const by = E_.mono ? ey - 4 : ey - 3;
      c.raw(rect(ex - (sg < 0 ? 1 : 0), by, ex + 2 + (sg > 0 ? 1 : 0), by), mul(hair, .8));
      if (E_.brow > 1) c.raw(rect(ex - (sg < 0 ? 1 : 0), by - 1, ex + 2 + (sg > 0 ? 1 : 0), by - 1), mul(hair, .8));
    }
    const n = E_.nose;
    if (n === 1) c.raw(rect(CX, 17 + d, CX, 18 + d), mul(skin, .76));
    else if (n === 2) { c.raw(OR(rect(CX - 1, 18 + d, CX - 1, 18 + d), rect(CX + 1, 18 + d, CX + 1, 18 + d)), mul(skin, .72)); c.raw(rect(CX, 17 + d, CX, 17 + d), mul(skin, 1.08)); }
    else { c.raw(OR(rect(CX - 2, 18 + d, CX - 2, 18 + d), rect(CX + 2, 18 + d, CX + 2, 18 + d)), mul(skin, .68)); c.raw(rect(CX - 1, 18 + d, CX + 1, 18 + d), mul(skin, .84)); c.raw(rect(CX, 16 + d, CX, 17 + d), mul(skin, 1.1)); }
    const [up, low, mw] = E_.lips, ML = 20 + d, lc = E_.lc, lc2 = E_.lc2, hw_ = Math.floor(mw / 2);
    c.raw(rect(CX - hw_, ML, CX - hw_ + mw - 1, ML), mul(lc, .62));
    c.raw(rect(CX - hw_ + 1, ML - 1, CX - hw_ + mw - 2, ML - 1), lc);
    c.raw(rect(CX, ML - 1, CX, ML - 1), mul(lc, .8));
    if (up > 1) c.raw(rect(CX - hw_ + 2, ML - 2, CX - hw_ + mw - 3, ML - 2), mul(lc, 1.05));
    c.raw(rect(CX - hw_ + 1, ML + 1, CX - hw_ + mw - 2, ML + 1), lc2);
    if (low > 1) c.raw(rect(CX - hw_ + 2, ML + 2, CX - hw_ + mw - 3, ML + 2), mul(lc2, .94));
    c.raw(rect(CX, ML + 1, CX, ML + 1), mul(lc2, 1.15));
    c.raw(OR(rect(CX - 6, 18 + d, CX - 5, 18 + d), rect(CX + 5, 18 + d, CX + 6, 18 + d)), skin[0] > 170 ? [226, 130, 120] : mul(skin, 1.12));
    if (back) {
      c.put(ell(CX, 14 + d, 10.8, 13.2), hair, true, 3);
      for (let k = 0; k < 4; k++) c.raw(rect(CX - 6 + k * 3, 5 + d + (k % 2), CX - 6 + k * 3, 9 + d + (k % 2)), hl);
    }
    if (p.hoop && !back) for (const sg of [-1, 1]) { const hr = p.hoopr || [1.9, 2.6]; c.raw(ANDN(ell(CX + sg * 7.8, 21 + d + (hr[1] - 2.6), hr[0], hr[1]), ell(CX + sg * 7.8, 21 + d + (hr[1] - 2.6), hr[0] - 1, hr[1] - 1.2)), p.hoop); }
    for (const [hx, sg] of HANDS) hand(c.img, hx + sg * .6, 74, 180, sg > 0, 'repos', skin, p.nail);
    for (let i = 0; i < N; i++) if (c.img[i * 4 + 3] > 0) c.u[i] = 1;
    c.outline();
    return c.img;
  }

  /* ───────────── rendu de profil ───────────── */
  const BACK = [[30, 32.5], [40, 31.5], [50, 32], [56, 33.5], [62, 31.5], [68, 28.5], [74, 27.5], [80, 28], [90, 28.5], [98, 27], [103, 26]];
  const FRONT = [[30, 40], [35, 45], [42, 54.5], [47, 52.5], [52, 46], [56, 42.5], [60, 43], [66, 45.5], [72, 47], [80, 47.5], [90, 48], [98, 49.5], [103, 51]];
  const BACK2 = [[30, 33], [40, 32.5], [50, 33], [56, 34], [62, 33.5], [68, 31], [76, 28], [90, 25], [102, 22]];
  const FRONT2 = [[30, 41], [35, 44], [42, 47.5], [47, 46.5], [52, 44], [56, 41], [60, 42], [66, 46], [76, 51], [90, 55], [102, 58]];
  function renderSide(p, bob = 0, sway = 0, blink = false) {
    const CUT = { v: p.cut, M: MORPH[p.morph || 'sablier'], gl: pget(p, 'glutes', 2), h: pget(p, 'hem', 102) };
    const gb = (y) => CUT.gl * 1.6 * Math.exp(-(((y - 70) / 8.5) ** 2));
    const _bk = (y) => {
      if (CUT.v === 'tube') return I(BACK.filter(q => q[0] <= 74).concat([[CUT.h, 29.5]]), y);
      if (CUT.v !== 'aline') return I(BACK, y);
      return I(BACK2.filter(q => q[0] <= 62).concat([[CUT.h - 12, 28.5], [CUT.h, 26.5]]), y);
    };
    const bk = (y) => 39.5 - (39.5 - (_bk(y) - gb(y))) * mf(CUT.M, y);
    const _fr = (y) => {
      if (CUT.v === 'tube') return I(FRONT.filter(q => q[0] <= 72).concat([[CUT.h, 47.4]]), y);
      if (CUT.v !== 'aline') return I(FRONT, y);
      return I(FRONT2.filter(q => q[0] <= 62).concat([[CUT.h - 12, 48.5], [CUT.h, 52]]), y);
    };
    const fr = (y) => 39.5 + (_fr(y) - 39.5) * mf(CUT.M, y) + CUT.M.belly * Math.exp(-(((y - 60) / 7.0) ** 2));
    const c = new C(), d = bob, E0 = ETH[p.ethnie] || null;
    const skin = p.skin || E0.skin, hair = p.hair || (E0 ? E0.hair : [60, 40, 34]), hl = p.hair_hi || mul(hair, 1.5), b = pget(p, 'bust', 4);
    const shoe = p.shoe || [242, 238, 232];
    const hb = ell(36, 15 + d, 11.5, 16), HL = pget(p, 'hair_len', 66), WA = pget(p, 'wave', 1.3);
    for (let y = 24; y <= HL + 1; y++) {
      const wv = WA * Math.sin(y / (WA < 2 ? 4.5 : 3.2) + sway * .6), swy = sway * Math.max(0, y - 52) / 9;
      const L = pyround(25 - (y - 24) * .03 + wv - swy + Math.floor(Math.max(0, y - (HL - 8)) / 2)); setRow(hb, y + d, L, 42);
    }
    c.put(hb, hair, true, 3);
    for (let k = 0; k < 6; k++) { const yy = 30 + k * 6; c.raw(AND(rect(28 + (k % 2) * 2, yy + d, 29 + (k % 2) * 2, yy + 3 + d), hb), hl); }
    const legsP = pget(p, 'legs', 0), legW = (y) => pyround((y < CUT.h + 6 ? 7 : y < CUT.h + 11 ? 6 : 4) - (legsP + CUT.M.legs) * (y < CUT.h + 11 ? 1 : .4));
    for (let y = CUT.h + 1; y < 118; y++) { const w = legW(y), x0 = pyround(43.5 - w / 2 + (y - 103) * .02), m = Z(); setRow(m, y, x0, x0 + w); c.put(m, mul(skin, .86), false); }
    if (p.wedge) { c.put(ell(46, 120.5, 6, 2.8), mul(shoe, .86), true, 2); c.raw(rect(40, 123, 41, 127), mul(shoe, .86)); }
    else if (p.flat) c.put(poly([[39, 119], [45, 118], [50, 121], [56, 124], [56, 126], [40, 126]]), mul(shoe, .86), true, 2);
    else c.put(OR(poly([[40, 117], [46, 116], [50, 119], [54, 122], [58, 125], [58, 127], [52, 127], [48, 125], [44, 122], [41, 121]]), rect(40, 121, 41, 127)), mul(shoe, .86), true, 2);
    for (let y = CUT.h + 1; y < 118; y++) { const w = legW(y), x0 = pyround(38.5 - w / 2), m = Z(); setRow(m, y, x0, x0 + w); c.put(m, skin, false); }
    if (p.flat) c.put(poly([[35, 119], [41, 118], [46, 121], [52, 124], [52, 126], [36, 126]]), shoe, true, 2);
    else if (!p.wedge) {
      c.put(OR(poly([[35, 117], [41, 116], [45, 119], [49, 122], [53, 125], [53, 127], [47, 127], [43, 125], [39, 122], [36, 121]]), rect(35, 121, 36, 127)), shoe, true, 2);
      c.raw(rect(36, 115, 41, 116), mul(shoe, .85)); c.raw(rect(41, 118, 42, 119), skin);
    } else c.put(ell(42, 120.5, 6.2, 2.8), shoe, true, 2);
    if (p.wedge) { c.put(OR(rect(34, 122, 40, 126), rect(41, 124, 47, 126)), p.wedge, true, 2); c.raw(rect(36, 115, 40, 115), mul(shoe, .85)); }
    const neck = Z();
    for (let y = 21; y < 34; y++) setRow(neck, y + d, pyround(36 + (y - 21) * .15), pyround(41.5 + (y - 21) * .3));
    c.put(neck, skin, false); c.tone(AND(neck, M_((x, y) => y <= 26 + d && x >= 38)), .84);
    const rx = 6.8 + b * .7, ry = 5.6 + b * .6, cy = 42 + b * .35;
    const span = (y0, y1, dy) => { const m = Z(); for (let y = y0; y <= y1; y++) if (y + dy >= 0 && y + dy < H) setRow(m, y + dy, pyround(bk(y)), pyround(fr(y))); return m; };
    let dr = span(36, CUT.h, d); const Bu = ell(fr(42) - rx + .8, cy + d, rx, ry); dr = OR(dr, Bu);
    const hem = Z(), lace = Z();
    for (let x = 0; x < W; x++) if (at(dr, x, CUT.h + d)) { const e = Math.floor(x / 3) % 2 ? 1 : 0; hem[idx(x, CUT.h + 1 + d + e)] = 1; for (let yy = CUT.h + 2 + d + e; yy < CUT.h + 4 + d + e; yy++) if (yy < H) lace[idx(x, yy)] = 1; }
    const strap = rect(38, 30 + d, 40, 40 + d), dm = ANDN(OR(dr, hem, strap), rect(0, 0, W, 29 + d));
    const laceM = ANDN(lace, dm, rect(0, 0, W, CUT.h + 1 + d));
    putZones(c, dm, p, d);
    if (pget(p, 'lace', true)) c.put(laceM, [244, 236, 230], false);
    const scl = AND(AND(AND(ell(47, 34 + d, 6.5, 6), dm), ANDN(rect(0, 0, W, H), strap)), rect(0, 0, W, 40 + d));
    c.put(scl, skin, false);
    const D = Z();
    if (p.dots) {
      for (let y = 40; y < 110; y++) { const r = Math.floor(y / 9); for (let x = 0; x < W; x++) { const dx = (x + (r % 2) * 5) % 10, dy = y % 9; if (dx < 4 && dy < 4 && !((dx === 0 || dx === 3) && (dy === 0 || dy === 3)) && y + d < H) D[idx(x, y + d)] = 1; } }
      const Dm = ANDN(AND(D, dm), strap, hem, scl); for (let i = 0; i < N; i++) D[i] = Dm[i]; c.raw(D, p.dots);
    }
    c.toned(AND(AND(Bu, dm), rect(0, cy + d + ry - 2.5, W, H)), .74, D);
    c.toned(AND(M_((x, y) => Bu[idx(x, y)] && !at(Bu, x, y + 1) && y > cy + d + 2), dm), .58, D);
    c.toned(AND(ell(fr(42) - rx + 3, cy + d - 2, rx * .42, ry * .36), dm), 1.2, D);
    c.toned(AND(dm, M_((x, y) => x <= bk(80) + 3 && y > 58 + d && y < CUT.h + d)), .86, D);
    // bras proche
    const S0 = [40, 35 + d], E1 = [41, 57], Wr = [46, 75];
    const arm = OR(segMask(S0, E1, 6), segMask(E1, Wr, 4));
    const ao = AND(ANDN(dil(arm), arm), dm); const dc = mul(p.dress, .4); for (let i = 0; i < N; i++) if (ao[i]) { c.img[i * 4] = dc[0]; c.img[i * 4 + 1] = dc[1]; c.img[i * 4 + 2] = dc[2]; }
    c.put(arm, skin, true, 1, 1.07, .84);
    if (p.bracelet) c.raw(AND(arm, rect(0, 71, W, 74)), p.bracelet);
    c.raw(rect(41, 56, 42, 57), mul(skin, .8));
    c.put(ell(40, 33 + d, 5, 4), skin, false);
    // tête de profil
    let FC;
    if (E0) { const { tb, tn, lu, ll, cx } = E0; FC = [[4, 43], [6, 46], [8, 47.6], [10, 48.3], [12, 48.5], [13.5, 48.2], [15, tb], [16.5, (tb + tn) / 2], [18, tn], [19, tn - 1.6], [20, lu], [21, lu - .2], [22, ll], [23, ll - .8], [24.5, cx], [26, cx - 1.6]]; }
    else FC = [[4, 43], [6, 46], [8, 47.6], [10, 48.3], [12, 48.5], [13.5, 48.2], [15, 48.0], [16.5, 49.2], [18, 50.9], [19, 49.4], [20, 49.4], [21, 49.0], [22, 48.1], [23, 47.3], [24.5, 47.5], [26, 46.0]];
    const head = Z();
    for (let y = 4; y < 27; y++) setRow(head, y + d, 33, pyround(I(FC, y)));
    for (let x = 33; x < 48; x++) { const yb = pyround(22.5 + Math.max(0, x - 38) * .45); for (let y = yb + 1 + d; y < 30 + d; y++) head[idx(x, y)] = 0; }
    let hf = ANDN(ell(41, 10 + d, 10, 10), ell(45, 19 + d, 7, 12)); hf = OR(hf, rect(37, 13 + d, 39, 27 + d));
    const sw = Z(); for (let x = 38; x < 51; x++) { const yy = 5 + (x - 38) * .3; for (let y = Math.trunc(yy) + d - 5; y < Math.trunc(yy) + d + 3; y++) if (y >= 0 && y < H) sw[idx(x, y)] = 1; }
    hf = OR(hf, AND(sw, ell(42, 12 + d, 10, 10))); hf = AND(hf, ell(40, 15 + d, 12, 15));
    c.put(ANDN(head, hf), skin, false); c.put(hf, hair, true, 3);
    const ey = 14 + d, ex = 44, iris = p.eye || (E0 ? E0.iris : [70, 40, 30]), mono = !!(E0 && E0.mono), liner = [40, 22, 28];
    if (mono) {
      if (blink) c.raw(rect(ex, ey, ex + 3, ey), liner); else { c.raw(rect(ex, ey, ex + 1, ey), [255, 255, 255]); c.raw(rect(ex + 2, ey, ex + 3, ey), iris); c.raw(rect(ex + 2, ey + 1, ex + 2, ey + 1), mul(iris, .8)); }
      c.raw(rect(ex - 1, ey - 1, ex + 3, ey - 1), liner); c.raw(rect(ex + 3, ey - 2, ex + 4, ey - 2), liner);
    } else {
      if (blink) c.raw(rect(ex, ey + 1, ex + 3, ey + 1), liner); else { c.raw(rect(ex, ey, ex + 3, ey + 1), [255, 255, 255]); c.raw(rect(ex + 2, ey, ex + 3, ey + 1), iris); c.raw(rect(ex + 3, ey, ex + 3, ey), [20, 10, 14]); }
      c.raw(rect(ex - 1, ey - 1, ex + 3, ey - 1), liner); c.raw(rect(ex + 3, ey - 2, ex + 4, ey - 2), liner);
    }
    const by = mono ? ey - 4 : ey - 3;
    c.raw(rect(ex - 1, by, ex + 3, by), mul(hair, .8)); if (E0 && E0.brow > 1) c.raw(rect(ex - 1, by - 1, ex + 2, by - 1), mul(hair, .8));
    const lu_ = E0 ? E0.lips[0] : 1, ll_ = E0 ? E0.lips[1] : 1, lc = E0 ? E0.lc : [176, 52, 68], lc2 = E0 ? E0.lc2 : [214, 100, 110];
    const lxu = E0 ? pyround(E0.lu) : 49, lxl = E0 ? pyround(E0.ll) : 48;
    for (let k = 0; k < lu_; k++) c.raw(rect(lxu - 2, 20 - k + d, lxu - 1, 20 - k + d), lc);
    c.raw(rect(lxu - 3, 21 + d, lxu - 1, 21 + d), mul(lc, .6));
    for (let k = 0; k < ll_; k++) c.raw(rect(lxl - 2, 22 + k + d, lxl - 1, 22 + k + d), lc2);
    const tnx = E0 ? pyround(E0.tn) : 50;
    c.raw(rect(tnx, 18 + d, tnx, 18 + d), mul(skin, .78)); c.raw(rect(44, 17 + d, 45, 17 + d), skin[0] > 170 ? [226, 130, 120] : mul(skin, 1.12));
    if (p.hoop) { const hr = p.hoopr || [1.9, 2.6]; c.raw(ANDN(ell(40, 21 + d + (hr[1] - 2.6), hr[0], hr[1]), ell(40, 21 + d + (hr[1] - 2.6), hr[0] - 1, hr[1] - 1.2)), p.hoop); }
    hand(c.img, Wr[0] + .5, Wr[1] - 1, 165, true, 'repos_side', skin, p.nail);
    for (let i = 0; i < N; i++) if (c.img[i * 4 + 3] > 0) c.u[i] = 1;
    c.outline();
    return c.img;
  }

  /* ───────────── API de rendu ───────────── */
  const _cache = new Map();
  function renderPixels(p, view = 'face', frame = 0) {
    const bob = frame === 1 ? 1 : 0, sway = frame === 1 ? 1 : frame === 2 ? -1 : 0, blink = frame === 2;
    if (view === 'side') return renderSide(p, bob, sway, blink);
    return renderFront(view === 'back' ? Object.assign({}, p, { _back: true }) : p, bob, sway, blink);
  }
  function render(p, view = 'face', frame = 0) {
    const key = JSON.stringify([p, view, frame]);
    if (_cache.has(key)) return _cache.get(key);
    const px_ = renderPixels(p, view, frame);
    const cv = (typeof document !== 'undefined') ? document.createElement('canvas') : { getContext: () => null };
    cv.width = W; cv.height = H;
    const ctx = cv.getContext && cv.getContext('2d');
    if (ctx) ctx.putImageData(new ImageData(px_, W, H), 0, 0);
    if (_cache.size > 400) _cache.clear();
    _cache.set(key, cv); return cv;
  }

  /* ───────────── fiche de personnage ───────────── */
  const OPTIONS = {
    ethnie: [['asiatique', 'Asiatique'], ['caucasienne', 'Caucasienne'], ['latina', 'Latina'], ['orientale', 'Orientale'], ['black', 'Black'], ['metisse', 'Métisse']],
    morpho: [['normal', 'Normal'], ['enrobe', 'Enrobé'], ['mince', 'Mince'], ['fitness', 'Fitness']],
    poitrine: [['petit', 'Petite'], ['moyen', 'Moyenne'], ['gros', 'Grosse'], ['enorme', 'Énorme']],
    fessier: [['normal', 'Normal'], ['rebondi', 'Rebondi']],
    taille: [['petit', 'Petite'], ['normal', 'Normale'], ['grand', 'Grande']],
    coupe: [['sirene', 'Sirène (près du corps)'], ['evasee', 'Évasée'], ['moulante', 'Moulante droite']],
  };
  const MAP = {
    morpho: { normal: 'sablier', enrobe: 'ronde', mince: 'mince', fitness: 'athletique' },
    poitrine: { petit: 1, moyen: 2.3, gros: 3.5, enorme: 5 },
    fessier: { normal: 1.5, rebondi: 3.6 },
    coupe: { sirene: undefined, evasee: 'aline', moulante: 'tube' },
    taille: { petit: .92, normal: 1, grand: 1.08 },
  };
  const hex2rgb = (h) => { h = (h || '#000000').replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; };
  const rgb2hex = (c) => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  function defaultSheet(ethnie = 'caucasienne') {
    const E = ETH[ethnie];
    return {
      version: 1, validated: false, ethnie, morpho: 'normal', poitrine: 'moyen', fessier: 'normal', taille: 'normal',
      peau: rgb2hex(E.skin), cheveux: rgb2hex(E.hair), yeux: rgb2hex(E.iris), haut: '#c0305a', bas: '#c0305a', chaussures: '#f2eee8',
      coupe: 'sirene', longueurRobe: 100, longueurCheveux: 66, ondulation: 1.2, talons: true, boucles: '', ongles: '',
    };
  }
  function fromSheet(f) {
    f = Object.assign(defaultSheet(f && f.ethnie), f || {});
    const p = {
      ethnie: f.ethnie, skin: hex2rgb(f.peau), hair: hex2rgb(f.cheveux), eye: hex2rgb(f.yeux), dress: hex2rgb(f.haut), shoe: hex2rgb(f.chaussures),
      morph: MAP.morpho[f.morpho] || 'sablier', bust: MAP.poitrine[f.poitrine] ?? 2.3, glutes: MAP.fessier[f.fessier] ?? 1.5,
      hem: Math.max(78, Math.min(102, +f.longueurRobe || 100)), hair_len: Math.max(30, Math.min(70, +f.longueurCheveux || 66)), wave: +f.ondulation || 1.2,
    };
    const cut = MAP.coupe[f.coupe]; if (cut) p.cut = cut;
    if (!f.talons) p.flat = true;
    if (f.boucles) p.hoop = hex2rgb(f.boucles);
    if (f.ongles) p.nail = hex2rgb(f.ongles);
    if (f.bas && f.haut && f.bas.toLowerCase() !== f.haut.toLowerCase()) p.zones = [[0, 64, hex2rgb(f.haut)], [65, 200, hex2rgb(f.bas)]];
    p.hair_hi = mul(p.hair, 1.5);
    return p;
  }
  const heightFactor = (f) => MAP.taille[(f && f.taille) || 'normal'] || 1;

  /* ───────────── animation ───────────── */
  const SEQ = [0, 1, 0, 2], DUR = [500, 300, 500, 150];
  function animate(canvas, sheet, view = 'face', scale = 3) {
    const ctx = canvas.getContext('2d'); canvas.width = W * scale; canvas.height = H * scale; canvas.style.imageRendering = 'pixelated';
    const p = fromSheet(sheet); let i = 0, timer = null, stopped = false;
    const draw = () => { if (stopped) return; ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.drawImage(render(p, view, SEQ[i]), 0, 0, W * scale, H * scale); const t = DUR[i]; i = (i + 1) % SEQ.length; timer = setTimeout(draw, t); };
    draw(); return () => { stopped = true; clearTimeout(timer); };
  }

  /* ───────────── détection de couleurs depuis un portrait ───────────── */
  function detectFromImage(img) {
    const sw = 96, sh = Math.max(32, Math.round(96 * (img.naturalHeight || img.height) / (img.naturalWidth || img.width)));
    const cv = document.createElement('canvas'); cv.width = sw; cv.height = sh; const ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, sw, sh);
    const data = ctx.getImageData(0, 0, sw, sh).data;       // lève une exception si l'image est protégée (CORS)
    const px = (x, y) => { const i = (y * sw + x) * 4; return [data[i], data[i + 1], data[i + 2]]; };
    // fond : médiane des bords
    const edge = []; for (let x = 0; x < sw; x++) { edge.push(px(x, 0), px(x, sh - 1)); } for (let y = 0; y < sh; y++) { edge.push(px(0, y), px(sw - 1, y)); }
    const med = (arr, k) => { const v = arr.map(c => c[k]).sort((a, b) => a - b); return v[v.length >> 1]; };
    const bg = [med(edge, 0), med(edge, 1), med(edge, 2)];
    const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const isSkin = (c) => { const [r, g, b] = c; const Y = .299 * r + .587 * g + .114 * b, cb = 128 - .1687 * r - .3313 * g + .5 * b, cr = 128 + .5 * r - .4187 * g - .0813 * b; return cr > 135 && cr < 180 && cb > 85 && cb < 135 && Y > 62 && r > g && g > b * .8; };
    const dominant = (list, fallback) => {
      if (list.length < 8) return fallback; const bins = new Map();
      for (const c of list) { const k = (c[0] >> 4) + ',' + (c[1] >> 4) + ',' + (c[2] >> 4); const e = bins.get(k) || { n: 0, s: [0, 0, 0] }; e.n++; e.s[0] += c[0]; e.s[1] += c[1]; e.s[2] += c[2]; bins.set(k, e); }
      let best = null; for (const e of bins.values()) if (!best || e.n > best.n) best = e; return best.s.map(v => v / best.n);
    };
    const region = (x0, y0, x1, y1, keep) => { const out = []; for (let y = Math.floor(y0 * sh); y < Math.ceil(y1 * sh); y++) for (let x = Math.floor(x0 * sw); x < Math.ceil(x1 * sw); x++) { const c = px(x, y); if (dist(c, bg) > 40 && keep(c)) out.push(c); } return out; };
    // visage : pixels « peau » du haut de l'image (fond exclu seulement s'il n'est pas lui-même couleur de peau)
    const bgSkin = isSkin(bg);
    const keepBg = (c) => bgSkin ? dist(c, bg) > 14 : dist(c, bg) > 40;
    const sk = []; for (let y = 0; y < Math.floor(sh * .5); y++) for (let x = 0; x < sw; x++) { const c = px(x, y); if (isSkin(c) && keepBg(c)) sk.push([x / sw, y / sh, c]); }
    let fx = .5, fy = .15, ftop = .04, fh = .15, skinCol = [226, 184, 150];
    if (sk.length > 20) {
      const xs = sk.map(q => q[0]).sort((a, b) => a - b); fx = xs[xs.length >> 1];
      const near = sk.filter(q => Math.abs(q[0] - fx) < .14), ys = near.map(q => q[1]).sort((a, b) => a - b);
      if (near.length > 12) { ftop = ys[Math.floor(ys.length * .03)]; const fb = ys[Math.floor(ys.length * .75)]; fh = Math.max(.06, (fb - ftop)); fy = ftop + fh / 2; }
      const faceSk = near.filter(q => q[1] < ftop + fh * .8).map(q => q[2]); const lums = faceSk.map(c => .299 * c[0] + .587 * c[1] + .114 * c[2]).sort((a, b) => a - b); const lo = lums[Math.floor(lums.length * .3)] || 0; skinCol = dominant(faceSk.filter(c => .299 * c[0] + .587 * c[1] + .114 * c[2] >= lo), skinCol);
    }
    const skin = skinCol;
    const notSkin = (c) => !isSkin(c) || dist(c, skin) > 60;
    const reg = (x0, y0, x1, y1, keep) => region(Math.max(0, x0), Math.max(0, y0), Math.min(1, x1), Math.min(1, y1), keep);
    const hairBox = reg(fx - .12, ftop - .07, fx + .12, ftop + .05, (c) => notSkin(c) && (!bgSkin || dist(c, bg) > 30));
    const hair = dominant(hairBox, [70, 44, 36]);
    const fullBody = fh < .12, chestY = Math.min(.8, fy + fh * 1.9);
    const top = dominant(reg(fx - .12, chestY, fx + .12, chestY + (fullBody ? .1 : fh * .7), notSkin), [190, 50, 90]);
    const botList = fullBody ? reg(fx - .12, .62, fx + .12, .82, notSkin) : [];
    const bot = botList.length > 25 ? dominant(botList, top) : top;
    const shoeList = fullBody ? reg(fx - .14, .93, fx + .14, 1, notSkin) : [];
    const shoe = shoeList.length > 12 ? dominant(shoeList, [240, 236, 230]) : [240, 236, 230];
    const lum = (c) => .299 * c[0] + .587 * c[1] + .114 * c[2];
    return { skin, hair, top, bot, shoe, lum: lum(skin), hadLegs: botList.length > 25 };
  }
  // ethnie suggérée uniquement d'après la teinte de peau (à confirmer par l'utilisateur)
  function suggestEthnie(skin) {
    let best = 'caucasienne', bd = 1e9; for (const [k, E] of Object.entries(ETH)) { const dd = Math.hypot(skin[0] - E.skin[0], skin[1] - E.skin[1], skin[2] - E.skin[2]); if (dd < bd) { bd = dd; best = k; } } return best;
  }
  function sheetFromDetection(det, ethnie) {
    const e = ethnie || suggestEthnie(det.skin), s = defaultSheet(e);
    s.peau = rgb2hex(det.skin); s.cheveux = rgb2hex(det.hair); s.haut = rgb2hex(det.top); s.bas = rgb2hex(det.bot); s.chaussures = rgb2hex(det.shoe);
    return s;
  }

  global.CWSprites = { W, H, render, renderPixels, fromSheet, defaultSheet, animate, detectFromImage, sheetFromDetection, suggestEthnie, heightFactor, OPTIONS, hex2rgb, rgb2hex, ETH };
  if (typeof module !== 'undefined') module.exports = global.CWSprites;
})(typeof window !== 'undefined' ? window : globalThis);
