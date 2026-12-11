// Trì hoãn — Stick-figure Explainer.
import { clamp, lerp, seg, ss, eio, eo, back, monotone, mulberry, TAU } from '/core/lib.js';

const W = 1920, H = 1080;
const C = { paper: '#F3F0EA', ink: '#24242C', mute: '#9C978C', tint: '#E2DDD2', acc: '#EB4A2A' };
const cv = document.getElementById('c'); const ctx = cv.getContext('2d');
window.DUR = 41.0;
const LN = [
  ['Vì sao ta cứ để đến sát hạn chót mới chịu làm?', 0.8, 2.933],
  ['Trong não có hai phe. Phần lý trí muốn làm việc đúng hạn. Còn phần cảm xúc, như một con khỉ ham vui, chỉ thích thứ dễ chịu ngay lúc này, ví dụ lướt điện thoại.', 4.7, 11.402],
  ['Việc khó thì khó chịu ngay, còn phần thưởng thì ở rất xa, nên con khỉ thường thắng.', 17.1, 5.0],
  ['Cho đến khi hạn chót kề sát. Nỗi sợ lớn hơn sự khó chịu của việc làm, và bỗng nhiên ta tập trung được.', 23.1, 7.338],
  ['Mẹo nhỏ: chia việc thật nhỏ, rồi bắt đầu chỉ năm phút. Thường thì khó nhất là bước đầu.', 31.5, 6.622],
];
window.LINES = LN;


// ───────────────────────── helpers
const K = (keys) => monotone(keys);
const mixHex = (a, b, u) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(lerp(v, B[i], u)).toString(16).padStart(2, '0')).join(''); };
const popS = dt => dt <= 0 ? 0 : dt >= .5 ? 1 : back(dt / .5, 1.7);   // grows out of the ground with ~20 % overshoot
const sway = (t, i, a = .006) => Math.sin(t * 1.5 + i * 1.9) * a;
const EV = []; window.EV = EV; const ev = (t, type, o = {}) => EV.push({ t, type, ...o });

// paper: one flat warm off-white, fine grain drawn once
const paper = document.createElement('canvas'); paper.width = W; paper.height = H;
{ const pc = paper.getContext('2d'); const im = pc.createImageData(W, H); const r = mulberry(11); const base = [0xF3, 0xF0, 0xEA];
  for (let i = 0; i < W * H; i++) { const g = Math.round((r() - .5) * 6); im.data[i * 4] = base[0] + g; im.data[i * 4 + 1] = base[1] + g; im.data[i * 4 + 2] = base[2] + g; im.data[i * 4 + 3] = 255; }
  pc.putImageData(im, 0, 0); }

// ───────────────────────── camera
let cam = { cx: 0, z: 1, gy: 800, sx: 0, sy: 0 };   // world → screen: sx=(x-cx)z+960, sy=y*z+gy
const SX = x => (x - cam.cx + cam.sx) * cam.z + 960, SY = y => y * cam.z + cam.gy + cam.sy;
const P = p => [SX(p[0]), SY(p[1])];

// ───────────────────────── figure rig (all in world coordinates; local frame: origin = feet, x forward, y up, unit = figure height)
function ik(root, tip, len, pick) {
  const dx = tip[0] - root[0], dy = tip[1] - root[1], d = Math.hypot(dx, dy) || 1e-6, dd = Math.min(d, len * .999);
  const h = Math.sqrt(Math.max(0, len * len / 4 - dd * dd / 4)); let px = -dy / d, py = dx / d;
  if (!pick(px, py)) { px = -px; py = -py; }
  const mx = root[0] + dx / 2, my = root[1] + dy / 2; return [mx + px * h, my + py * h];
}
const ctl = (a, b, j, k = 1.6) => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; return [mx + (j[0] - mx) * k, my + (j[1] - my) * k]; };

function rig(o) {
  const s = o.s ?? 1, H0 = 380 * s, dir = o.dir ?? 1, r = o.rot ?? 0, cr = Math.cos(r), sr = Math.sin(r);
  const oy = o.y ?? 0, ox = o.x ?? 0;
  const L2W = (lx, ly) => [ox + H0 * (lx * dir * cr + ly * sr), oy + H0 * (-ly * cr + lx * dir * sr)];
  const W2L = (X, Y) => { const dx = (X - ox) / H0, dy = (Y - oy) / H0; return [(dx * cr + dy * sr) * (dir || 1e-6), dx * sr - dy * cr]; };
  const drop = o.drop ?? 0, lean = o.lean ?? 0, tilt = o.tilt ?? 0;
  const hip = [o.hx ?? 0, .5 - drop];
  const sh = [hip[0] + Math.sin(lean) * .30, hip[1] + Math.cos(lean) * .30];
  const hc = [sh[0] + Math.sin(lean + tilt) * .115, sh[1] + Math.cos(lean + tilt) * .115];
  const arm0 = [hip[0] + (sh[0] - hip[0]) * .92, hip[1] + (sh[1] - hip[1]) * .92];
  const spC = [(hip[0] + sh[0]) / 2 - Math.cos(lean) * .03, (hip[1] + sh[1]) / 2 + Math.sin(lean) * .03];
  // legs
  const leg = (f, def) => {
    let t = f ?? def; let v = [t[0] - hip[0], t[1] - hip[1]]; const d = Math.hypot(v[0], v[1]);
    if (d > .5) { t = [hip[0] + v[0] / d * .5, hip[1] + v[1] / d * .5]; }
    const kn = ik(hip, t, .5, (px) => px >= 0); return { a: hip, b: t, c: ctl(hip, t, kn) };
  };
  const lL = leg(o.fl, [-.09, 0]), lR = leg(o.fr, [.09, 0]);
  // arms
  const eb = o.elUp ? (px, py) => (Math.abs(py) > .3 ? py > 0 : px > 0) : (px, py) => (Math.abs(py) > .3 ? py < 0 : px < 0);
  const arm = (key, hang, abs) => {
    const cl = o.cl && o.cl[key]; let tip = abs ?? hang;
    if (cl) {
      const hw = L2W(hang[0], hang[1]); const u = clamp(cl.u);
      if (u >= 1) {
        const rw = L2W(arm0[0], arm0[1]); const dist = Math.hypot(cl.pt[0] - rw[0], cl.pt[1] - rw[1]);
        const cw = [cl.pt[0] - cl.tan[0] * cl.side * -1 * 0, 0];
        const c2 = [cl.pt[0] + cl.tan[0] * cl.side * dist * .5, cl.pt[1] + cl.tan[1] * cl.side * dist * .5];
        return { w: true, a: rw, b: cl.pt, c: c2 };
      }
      const e = eo(u); const hx = lerp(hw[0], cl.pt[0], e), hy = lerp(hw[1], cl.pt[1], e); tip = W2L(hx, hy);
    }
    const j = ik(arm0, tip, .30, eb); return { a: arm0, b: tip, c: ctl(arm0, tip, j) };
  };
  const aL = arm('L', [arm0[0] - .06, arm0[1] - .265], o.hl), aR = arm('R', [arm0[0] + .06, arm0[1] - .265], o.hr);
  const W3 = q => q.w ? q : { a: L2W(...q.a), b: L2W(...q.b), c: L2W(...q.c) };
  const g = {
    o, s, H0, L2W, W2L, w: 0,
    hip: L2W(...hip), sh: L2W(...sh), head: L2W(...hc), hr: .072 * H0, arm0: L2W(...arm0),
    spine: { a: L2W(...hip), b: L2W(hc[0] - Math.sin(lean + tilt) * .075, hc[1] - Math.cos(lean + tilt) * .075), c: L2W(...spC) },
    legL: W3(lL), legR: W3(lR), armL: W3(aL), armR: W3(aR),
  };
  g.spine.b = L2W(hc[0] - Math.sin(lean + tilt) * .075, hc[1] - Math.cos(lean + tilt) * .075);
  g.handL = g.armL.b; g.handR = g.armR.b; g.footL = g.legL.b; g.footR = g.legR.b;
  g.local = { hip, sh, arm0 };
  return g;
}
const qpt = (q, t) => { const u = 1 - t; return [u * u * q.a[0] + 2 * u * t * q.c[0] + t * t * q.b[0], u * u * q.a[1] + 2 * u * t * q.c[1] + t * t * q.b[1]]; };
const qpts = (q, n = 14, rev = false) => { const a = []; for (let i = 0; i <= n; i++) a.push(qpt(q, rev ? 1 - i / n : i / n)); return a; };

function drawRig(g) {
  const o = g.o; const w = 8 * clamp(Math.sqrt(g.H0 * cam.z / 380), .6, 1.05); g.w = w;
  ctx.save(); ctx.globalAlpha = o.alpha ?? 1; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = w;
  const col = o.col ?? C.ink; ctx.strokeStyle = col;
  for (const q of [g.legL, g.legR, g.spine, g.armL, g.armR]) {
    const a = P(q.a), b = P(q.b), c = P(q.c); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(c[0], c[1], b[0], b[1]); ctx.stroke();
  }
  const h = P(g.head), rr = g.hr * cam.z;
  ctx.beginPath(); ctx.arc(h[0], h[1], rr, 0, TAU); ctx.fillStyle = o.accent ? C.acc : C.paper; ctx.fill();
  ctx.strokeStyle = o.accent ? C.acc : col; ctx.stroke();
  ctx.restore();
}
function polyStroke(pts, frac, col, w, alpha = 1) {
  const sp = pts.map(P); const L = [0]; for (let i = 1; i < sp.length; i++) L.push(L[i - 1] + Math.hypot(sp[i][0] - sp[i - 1][0], sp[i][1] - sp[i - 1][1]));
  const tot = L[L.length - 1], tgt = tot * clamp(frac); if (tgt <= 0) return;
  ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(sp[0][0], sp[0][1]);
  for (let i = 1; i < sp.length; i++) { if (L[i] <= tgt) ctx.lineTo(sp[i][0], sp[i][1]); else { const u = (tgt - L[i - 1]) / (L[i] - L[i - 1] || 1); ctx.lineTo(lerp(sp[i - 1][0], sp[i][0], u), lerp(sp[i - 1][1], sp[i][1], u)); break; } }
  ctx.stroke(); ctx.restore();
}
function groundLine(x0, x1, col = C.tint, w = 4) { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(SX(x0), SY(0) + 12 * cam.z); ctx.lineTo(SX(x1), SY(0) + 12 * cam.z); ctx.stroke(); ctx.restore(); }
function dot(x, y, r, col) { const p = P([x, y]); ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, TAU); ctx.fillStyle = col; ctx.fill(); }

// ───────────────────────── text
let TXT = [];
function txt(id, s, x, y, { size = 84, weight = 600, color = C.ink, t0, t1 = 1e9, tr = 0, slide = 16, lh = 1.08, aw = .4, report = true }, t) {
  if (t < t0 || t > t1) return; const a = Math.min(seg(t, t0, t0 + aw), 1 - seg(t, t1 - .3, t1)); if (a <= 0) return;
  const lines = s.split('\n'); ctx.save(); ctx.font = `${weight} ${size}px BVP, sans-serif`; ctx.letterSpacing = tr + 'px'; ctx.textBaseline = 'alphabetic';
  ctx.globalAlpha = a; ctx.fillStyle = color; const dy = (1 - eo(seg(t, t0, t0 + aw))) * slide; let wmax = 0;
  lines.forEach((ln, i) => { ctx.fillText(ln, x, y + i * size * lh + dy); wmax = Math.max(wmax, ctx.measureText(ln).width); });
  ctx.restore();
  if (report && a > .92) TXT.push({ id, text: s, x0: x, y0: y - size, x1: x + wmax, y1: y + (lines.length - 1) * size * lh });
}
function subtitles(t) {
  LN.forEach(([s, t0, d], k) => {
    const t1 = Math.max(t0 + d + .6, t0 + 1.8); if (t < t0 || t > t1) return;
    const a = Math.min(seg(t, t0, t0 + .18), 1 - seg(t, t1 - .25, t1)); if (a <= 0) return;
    ctx.save(); ctx.font = '500 36px BVP, sans-serif'; ctx.letterSpacing = '0px'; ctx.globalAlpha = a; ctx.fillStyle = C.ink;
    const maxW = 1640, words = s.split(' '), rows = []; let cur = '';
    for (const w of words) { const tt = cur ? cur + ' ' + w : w; if (ctx.measureText(tt).width > maxW && cur) { rows.push(cur); cur = w; } else cur = tt; }
    rows.push(cur); const lh = 50, y0 = 1010 - (rows.length - 1) * lh;
    ctx.fillStyle = C.acc; ctx.fillRect(124, y0 - 33, 4, rows.length * lh - 8);
    ctx.fillStyle = C.ink; rows.forEach((r, i) => ctx.fillText(r, 148, y0 + i * lh)); ctx.restore();
  });
}

// ───────────────────────── chain engine (a row of people holding hands)
function drawChain(t, cfg) {
  const N = cfg.xs.length, os = [];
  for (let i = 0; i < N; i++) {
    const sc = popS(t - cfg.pop(i)); const o = { x: cfg.xs[i], y: 0, ...(cfg.opts ? cfg.opts(i, t) : {}) };
    o.s = (o.s ?? 1) * sc; o.alpha = o.alpha ?? 1; os.push(o);
  }
  const g0 = os.map(o => o.s > .02 ? rig(o) : null);
  for (let j = 0; j < N - 1; j++) {
    const a = g0[j], b = g0[j + 1]; if (!a || !b) continue;
    let u = cfg.reach(j, t); if (u <= 0) continue;
    const hs = Math.min(a.H0, b.H0), tc = cfg.clasp(j);
    const dx = b.arm0[0] - a.arm0[0], dy = b.arm0[1] - a.arm0[1], dl = Math.hypot(dx, dy) || 1; const tan = [dx / dl, dy / dl];
    let pt = [(a.arm0[0] + b.arm0[0]) / 2, (a.arm0[1] + b.arm0[1]) / 2 + .13 * hs];
    const lift = cfg.lift ? cfg.lift(j, t) : 0; pt[1] -= lift * hs;
    const dt = t - tc; if (dt > 0 && dt < 1) pt[1] += hs * .03 * Math.exp(-6 * dt) * Math.cos(dt * 18);   // clasp rebound
    if (cfg.clPt) { const q = cfg.clPt(j, t, a, b, pt); if (q) pt = q; }
    (os[j].cl ??= {}).R = { pt, tan, side: -1, u }; (os[j + 1].cl ??= {}).L = { pt, tan, side: 1, u };
  }
  const gs = os.map(o => o.s > .02 ? rig(o) : null);
  if (cfg.under) cfg.under(gs, os);
  gs.forEach(g => g && drawRig(g));
  if (cfg.run) {   // the accent runs along the joined arms, end to end
    const pts = []; for (let j = 0; j < N - 1; j++) { const a = gs[j], b = gs[j + 1]; if (!a || !b || !a.armR.w || !b.armL.w) return gs;
      pts.push(...qpts(a.armR, 10)); pts.push(...qpts(b.armL, 10, true)); }
    const f = cfg.run(t); const w = (gs[0].w || 8) + 1; polyStroke(pts, f, C.acc, w);
  }
  return gs;
}

// ───────────────────────── props & small helpers
function ring(p, r, a, col = C.acc, w = 4) { ctx.save(); ctx.globalAlpha = clamp(a); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, TAU); ctx.stroke(); ctx.restore(); }
function ringsAt(wp, t, t0, period = .8, maxR = 80, col = C.acc, t1 = 1e9) {   // repeating accent pulses on a world point
  if (t < t0 || t > t1) return; const p = P(wp);
  for (let k = 0; k < 2; k++) { const ph = ((t - t0) / period + k * .5) % 1; ring(p, (14 + ph * maxR) * cam.z, (1 - ph) * .9 * (1 - seg(t, t1 - .3, t1)), col); }
}
function line(a, b, col, w) { const p = P(a), q = P(b); ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); ctx.restore(); }
function chair(x, col = C.mute) { line([x - 70, -106], [x + 36, -106], col, 7); line([x - 70, -106], [x - 70, -262], col, 7); line([x - 62, -106], [x - 62, 0], col, 6); line([x + 24, -106], [x + 24, 0], col, 6); }
function desk(x, col = C.mute) { line([x + 118, -224], [x + 470, -224], col, 8); line([x + 140, -224], [x + 140, 0], col, 6); line([x + 450, -224], [x + 450, 0], col, 6); }
function gauge(x, level, t, t0, t1 = 1e9) {
  if (t < t0 || t > t1) return; const a = Math.min(seg(t, t0, t0 + .4), 1 - seg(t, t1 - .3, t1)); const x0 = SX(x - 22), x1 = SX(x + 22), yb = SY(0), yt = SY(-380);
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = C.accent || C.acc; const hh = (yb - yt) * clamp(level); ctx.fillRect(x0 + 3, yb - hh, x1 - x0 - 6, hh);
  ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.strokeRect(x0, yt, x1 - x0, yb - yt); ctx.restore();
}
const walkFeet = (ph, o) => { o.fl = [-.09 + .13 * Math.sin(ph), Math.max(0, .07 * Math.cos(ph))]; o.fr = [.09 - .13 * Math.sin(ph), Math.max(0, -.07 * Math.cos(ph))]; };

// ───────────────────────── extra props
function bar(x, level, col, t, t0, t1 = 1e9, h = 300) {
  if (t < t0 || t > t1) return; const a = Math.min(seg(t, t0, t0 + .4), 1 - seg(t, t1 - .3, t1)); const x0 = SX(x - 15), x1 = SX(x + 15), yb = SY(0), yt = SY(-h);
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = col; const hh = (yb - yt) * clamp(level); ctx.fillRect(x0 + 3, yb - hh, x1 - x0 - 6, hh);
  ctx.strokeStyle = C.ink; ctx.lineWidth = 3.5; ctx.strokeRect(x0, yt, x1 - x0, yb - yt); ctx.restore();
}
function bubble(g, r, sym, col, size, t, t0) {
  if (t < t0) return; const a = popS(t - t0); const bx = g.head[0] + r * .9, by = g.head[1] - r - 70 * g.s;
  ctx.save(); const tr = [[g.head[0] + 12, g.head[1] - 60 * g.s, 6], [g.head[0] + r * .45, g.head[1] - 70 * g.s - r * .45, 9]];
  tr.forEach(([x, y, rr]) => { const p = P([x, y]); ctx.beginPath(); ctx.arc(p[0], p[1], rr * cam.z * a, 0, TAU); ctx.fillStyle = C.paper; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 3.5; ctx.stroke(); });
  const p = P([bx, by]); ctx.beginPath(); ctx.arc(p[0], p[1], r * cam.z * a, 0, TAU); ctx.fillStyle = C.paper; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.stroke();
  ctx.font = `600 ${size * cam.z * a}px BVP, sans-serif`; ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.fillText(sym, p[0], p[1] + size * cam.z * a * .35); ctx.restore();
}
function cup(p, s, col) { ctx.save(); ctx.translate(p[0], p[1]); ctx.scale(s, s); ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-24, -40); ctx.lineTo(24, -40); ctx.quadraticCurveTo(24, -6, 0, -4); ctx.quadraticCurveTo(-24, -6, -24, -40); ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(0, 12); ctx.moveTo(-15, 12); ctx.lineTo(15, 12); ctx.stroke(); ctx.restore(); }


const hashU = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
// speech bubble in world coordinates: text (may contain \n), tail points at (tx,ty)
function speech(id, text, wx, wy, tx, ty, t, t0, t1, size = 30) {
  if (t < t0 || t > t1) return; const a = Math.min(seg(t, t0, t0 + .3), 1 - seg(t, t1 - .3, t1)); if (a <= 0) return;
  const rows = text.split('\n'); ctx.save(); ctx.font = `500 ${size}px BVP, sans-serif`; const w = Math.max(...rows.map(r => ctx.measureText(r).width)) + 44, h = rows.length * size * 1.3 + 30;
  const p = P([wx, wy]), q = P([tx, ty]); ctx.globalAlpha = a; ctx.lineWidth = 4; ctx.strokeStyle = C.ink; ctx.fillStyle = C.paper;
  rrect(p[0] - w / 2, p[1] - h / 2, w, h, 26); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(p[0] - 16, p[1] + h / 2 - 1); ctx.lineTo(q[0], q[1]); ctx.lineTo(p[0] + 16, p[1] + h / 2 - 1); ctx.fillStyle = C.paper; ctx.fill(); ctx.stroke();
  ctx.fillStyle = C.paper; ctx.fillRect(p[0] - 14, p[1] + h / 2 - 5, 28, 8);
  ctx.fillStyle = C.ink; ctx.textAlign = 'center'; rows.forEach((r, i) => ctx.fillText(r, p[0], p[1] - h / 2 + 15 + size * 1.0 + i * size * 1.3 - 4)); ctx.restore();
  if (a > .92) TXT.push({ id, text, x0: p[0] - w / 2, y0: p[1] - h / 2, x1: p[0] + w / 2, y1: p[1] + h / 2 });
}
function clockFace(c, r, ang, a = 1) { const p = P(c), rr = r * cam.z; ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = C.ink; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(p[0], p[1], rr, 0, TAU); ctx.stroke();
  ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0] + Math.sin(ang) * rr * .75, p[1] - Math.cos(ang) * rr * .75); ctx.stroke();
  ctx.strokeStyle = C.acc; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0] + Math.sin(ang / 12) * rr * .5, p[1] - Math.cos(ang / 12) * rr * .5); ctx.stroke(); ctx.restore(); }

// ───────────────────────── props
function sofa() { line([-200, -70], [380, -70], C.mute, 10); line([-200, -70], [-200, -230], C.mute, 10); line([-200, 0], [-200, -70], C.mute, 7); line([380, 0], [380, -70], C.mute, 7); line([380, -70], [380, -140], C.mute, 10); }
function lyingGuy(o) { return { x: -130, y: -100, s: .8, rot: 1.5, drop: 0, fl: [-.02, 0], fr: [.02, 0], hl: [-.16, .44], hr: [-.2, .5], ...o }; }
function phoneAt(p, ang, s = 1, col = C.ink, glow = false) { const q = P(p); ctx.save(); ctx.translate(q[0], q[1]); ctx.rotate(ang); ctx.scale(s * cam.z, s * cam.z); ctx.lineWidth = 5; ctx.strokeStyle = col; ctx.fillStyle = C.paper; rrect(-26, -44, 52, 88, 9); ctx.fill(); ctx.stroke();
  if (glow) { ctx.fillStyle = C.acc; rrect(-18, -32, 36, 52, 4); ctx.fill(); } ctx.restore(); }
function monkeyDeco(g, col = C.acc) { const r = g.hr; [[-1, 1]].forEach(() => {}); for (const sd of [-1, 1]) { const p = P([g.head[0] + sd * r * 1.05, g.head[1] - r * .1]); ctx.beginPath(); ctx.arc(p[0], p[1], r * cam.z * .42, 0, TAU); ctx.fillStyle = C.paper; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = g.w; ctx.stroke(); }
  const h = P(g.hip), tl = P([g.hip[0] - 90 * g.s * (g.o.dir ?? 1), g.hip[1] - 20 * g.s]), tt = P([g.hip[0] - 150 * g.s * (g.o.dir ?? 1), g.hip[1] + 60 * g.s]); ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = g.w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(h[0], h[1]); ctx.quadraticCurveTo(tl[0], tl[1] - 30 * g.s, tt[0], tt[1]); ctx.stroke(); ctx.restore(); }
function cupAt(p, s, col) { cup(P(p), s * cam.z, col); }

// ───────────────────────── scene 1
function scene1(t) {
  cam.z = 1.0; cam.cx = 80; cam.gy = 840; groundLine(-1400, 1400); sofa();
  const o = lyingGuy({ s: .8 * popS(t - .5) }); if (o.s < .02) return; const g = rig(o); drawRig(g); phoneAt([g.handR[0], g.handR[1] - 40], 0, .8, C.ink, true);
  // the deadline card
  const a = popS(t - 1.6); if (a > 0) { const p = P([520, -420]); ctx.save(); ctx.scale(1, 1); ctx.translate(p[0], p[1]); ctx.scale(a, a); ctx.fillStyle = C.paper; ctx.strokeStyle = C.ink; ctx.lineWidth = 5; rrect(-130, -90, 260, 180, 16); ctx.fill(); ctx.stroke(); ctx.fillStyle = C.acc; ctx.fillRect(-130, -90, 260, 46); ctx.fillStyle = C.paper; ctx.font = '600 26px BVP, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('DEADLINE', 0, -56); ctx.fillStyle = C.ink; ctx.font = '600 56px BVP, sans-serif'; ctx.fillText('9:00', 0, 34); ctx.restore(); }
  txt('t1', 'Vì sao ta\ntrì hoãn?', 124, 250, { t0: .9, t1: 4.7 }, t);
}

// ───────────────────────── scene 2: the brain's two parties
function scene2(t) {
  cam.z = 1.0; cam.cx = 0; cam.gy = 840;
  const c = P([0, -400]); ctx.save(); ctx.beginPath(); ctx.ellipse(c[0] + 260, c[1], 640, 340, 0, 0, TAU); ctx.fillStyle = C.paper; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 5; ctx.stroke(); ctx.restore();
  const m = lerp(0, 150, ss(seg(t, 10.0, 13.0))) + 40 * ss(seg(t, 13.2, 16.0)); const pull = Math.sin(t * 5) * 10;
  const ry = -330, rx0 = -200, rx1 = 640;
  const R = { x: rx0, y: ry, s: .58 * popS(t - 5.6), lean: -.18, hl: [.3, .55], hr: [.34, .52], dir: 1, hx: -.02 + pull * .001 };
  const M = { x: rx1, y: ry, s: .5 * popS(t - 9.6), lean: -.2, dir: -1, accent: true, hl: [.3, .55], hr: [.34, .52], hx: -.02 - pull * .001 };
  if (R.s > .02) { const g = rig(R); const handsR = g.handR; line([handsR[0], handsR[1]], [rx1 - 60 + 0, handsR[1]], C.ink, 5); drawRig(g); }
  if (M.s > .02) { const g = rig(M); drawRig(g); monkeyDeco(g); }
  phoneAt([lerp(200, 350, ss(seg(t, 10.0, 13.0)) ), ry - 190 + 0], 0, .9 + .15 * ss(seg(t, 10, 12)), C.acc, true);
  txt('r1', 'LÝ TRÍ', SX(rx0) - 40, SY(0) + 40 - 220, { size: 22, weight: 500, tr: 3, color: C.ink, t0: 7.0, t1: 17.1 }, t);
  txt('r2', 'CON KHỈ HAM VUI', SX(rx1) - 100, SY(0) + 40 - 220, { size: 22, weight: 500, tr: 3, color: C.acc, t0: 10.1, t1: 17.1 }, t);
  txt('t2', 'Hai phe\ntrong não', 124, 190, { t0: 4.9, t1: 17.1 }, t);
}

// ───────────────────────── scene 3: now vs far
function scene3(t) {
  cam.z = 1.0; cam.cx = 80; cam.gy = 840; groundLine(-1400, 1400); sofa();
  const o = lyingGuy({}); const g = rig(o); drawRig(g); phoneAt([g.handR[0], g.handR[1] - 40], 0, .9, C.ink, true);
  const mk = { x: g.hip[0] + 90, y: g.hip[1] - 120, s: .26, accent: true, dir: 1, hl: [.3, .5], hr: [.3, .55], lean: .1 }; const gm = rig({ ...mk, y: -190 }); drawRig(gm); monkeyDeco(gm);
  const a = popS(t - 18.4); if (a > 0) { cupAt([760, -230], .8 * a, C.mute); line([430, -60], [740, -60], C.tint, 5); txt('xa', 'RẤT XA', SX(650), SY(0) - 20, { size: 22, weight: 500, tr: 3, color: C.mute, t0: 18.6, t1: 23.1 }, t); }
  txt('ng', 'NGAY', SX(g.handR[0]) - 10, SY(-30), { size: 22, weight: 500, tr: 3, color: C.acc, t0: 17.4, t1: 23.1 }, t);
  txt('t3', 'Khỉ thắng', 124, 190, { t0: 17.4, t1: 23.1 }, t);
  txt('t3b', 'KHÓ CHỊU NGAY, THƯỞNG Ở XA', 124, 236, { size: 22, weight: 500, tr: 3, color: C.mute, t0: 18.0, t1: 23.1 }, t);
}

// ───────────────────────── scene 4: the alarm explodes, the superhero types
const EXPL = 26.0;
function scene4(t) {
  cam.z = 1.0; cam.cx = 60; cam.gy = 850; groundLine(-1400, 1400);
  if (t < EXPL + .3) {
    sofa(); const o = lyingGuy({}); const g = rig(o); drawRig(g); phoneAt([g.handR[0], g.handR[1] - 40], 0, .9, C.ink, true);
    const shake = Math.sin(t * 50) * 4 * ss(seg(t, 24.3, 25.8)); const sc = lerp(.5, 1.5, ss(seg(t, 23.3, 25.8)));
    if (t < EXPL) { clockFace([560 + shake, -420], 90 * sc, t * 14, 1); for (let k = 0; k < 2; k++) { const ph = ((t - 24.0) * 2 + k * .5) % 1; if (t > 24) ring(P([560, -420]), (90 * sc + ph * 80) * cam.z, 1 - ph, C.acc, 5); } }
  }
  if (t >= EXPL) {
    const e = t - EXPL;
    for (let k = 0; k < 16; k++) { const a = k * TAU / 16, r0 = 40 + e * 700, r1 = r0 + 70 * Math.max(0, 1 - e * 2); if (e < .7) line([560 + Math.cos(a) * r0, -420 + Math.sin(a) * r0], [560 + Math.cos(a) * r1, -420 + Math.sin(a) * r1], k % 2 ? C.acc : C.ink, 6); }
    if (t > EXPL + .3) {
      desk(-100); chair(-100);
      const u = popS(t - (EXPL + .3)); const typ = Math.sin(t * 22);
      const o = { x: -100, y: 0, s: u, drop: .22, lean: .14, fl: [.27, 0], fr: [.33, 0], hl: [.28, .575 + .02 * typ], hr: [.34, .575 - .02 * typ], accent: false }; const g = rig(o);
      // cape
      const w1 = Math.sin(t * 9) * 18, w2 = Math.cos(t * 7) * 26; const a = P(g.sh), b = P([g.sh[0] - 120, g.sh[1] + 20 + w1]), cc = P([g.sh[0] - 240, g.sh[1] + 150 + w2]), d = P([g.sh[0] - 90, g.sh[1] + 190]), e2 = P([g.sh[0] - 20, g.sh[1] + 120]);
      ctx.save(); ctx.fillStyle = C.acc; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(b[0], b[1], cc[0], cc[1]); ctx.quadraticCurveTo(d[0], d[1], e2[0], e2[1]); ctx.closePath(); ctx.fill(); ctx.restore();
      drawRig(g);
      // laptop on the desk, with smoke
      line([380, -224], [380, -330], C.ink, 7); line([380, -330], [470, -312], C.ink, 7);
      for (let k = 0; k < 6; k++) { const ph = ((t - EXPL) * .9 + k / 6) % 1; const p = P([400 + Math.sin(ph * 6 + k) * 20 + k * 8, -330 - ph * 260]); ctx.save(); ctx.globalAlpha = (1 - ph) * .9; ctx.beginPath(); ctx.arc(p[0], p[1], (10 + ph * 26) * cam.z, 0, TAU); ctx.strokeStyle = C.mute; ctx.lineWidth = 4; ctx.stroke(); ctx.restore(); }
      for (let k = 0; k < 3; k++) { const y = -250 - k * 16; line([300 - k * 12, y], [250 - k * 12 - 30, y], C.acc, 4); }
    }
  }
  txt('t4a', 'Hạn chót\nkề sát', 124, 190, { t0: 23.1, t1: 26.1 }, t);
  txt('t4b', 'Chế độ\nsiêu nhân', 124, 190, { t0: 26.6, t1: 31.5 }, t);
}

// ───────────────────────── scene 5: five minutes
function scene5(t) {
  cam.z = 1.0; cam.cx = 0; cam.gy = 850; groundLine(-1400, 1400);
  // a big task is cut into small steps; the first is the hard one
  const cut = ss(seg(t, 32.5, 33.6));
  for (let i = 0; i < 5; i++) { const x = 260 + i * 120, h = 60 + i * 60; const u = popS(t - (32.7 + i * .12)); const col = i === 0 && t > 36.4 ? C.acc : C.ink; if (u > 0) { const p0 = P([x, 0]), p1 = P([x + 110, -h * u]); ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.strokeRect(p0[0], p1[1], p1[0] - p0[0], p0[1] - p1[1]); ctx.restore(); } }
  const step = ss(seg(t, 36.2, 36.9)); const o = { x: lerp(40, 200, ss(seg(t, 34.5, 36.2))), y: lerp(0, -60, step), s: popS(t - 31.7) * 1.0, lean: .06 };
  const wph = t * 6; if (t < 36.2 && t > 34.5) { o.fl = [-.09 + .13 * Math.sin(wph), Math.max(0, .07 * Math.cos(wph))]; o.fr = [.09 - .13 * Math.sin(wph), Math.max(0, -.07 * Math.cos(wph))]; }
  if (step > 0) o.fr = [.16, .16 * step];
  if (o.s > .02) drawRig(rig(o));
  // five-minute ring
  const rp = P([-420, -330]); const f = ss(seg(t, 33.0, 36.4)); ctx.save(); ctx.lineWidth = 12; ctx.strokeStyle = C.tint; ctx.beginPath(); ctx.arc(rp[0], rp[1], 80, 0, TAU); ctx.stroke(); ctx.strokeStyle = C.acc; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(rp[0], rp[1], 80, -Math.PI / 2, -Math.PI / 2 + TAU * f); ctx.stroke(); ctx.restore();
  txt('tm', '5', rp[0] - 18, rp[1] + 22, { size: 64, t0: 32.6, t1: 38.4 }, t);
  txt('tm2', 'PHÚT', rp[0] - 28, rp[1] + 128, { size: 20, weight: 500, tr: 3, color: C.mute, t0: 32.9, t1: 38.4 }, t);
  txt('t5', 'Chỉ 5 phút', 124, 190, { t0: 31.7, t1: 41.0 }, t);
  txt('t5b', 'BƯỚC ĐẦU LÀ KHÓ NHẤT', 124, 236, { size: 22, weight: 500, tr: 3, color: C.mute, t0: 35.4, t1: 41.0 }, t);
}

(function events() {
  ev(.5, 'pop', { i: 0 }); ev(1.6, 'ping', { i: 3 });
  ev(5.6, 'pop', { i: 2 }); ev(9.6, 'pop', { i: 4 }); for (let k = 0; k < 9; k++) ev(10.2 + k * .55, 'tick', { i: k }); ev(10.0, 'sweep', { d: 3 });
  ev(18.4, 'drop'); for (let k = 0; k < 8; k++) ev(23.3 + k * .33, 'click', { i: k });
  ev(EXPL, 'thud'); ev(EXPL, 'whoosh'); ev(EXPL + .3, 'pop', { i: 7 }); for (let k = 0; k < 20; k++) ev(EXPL + .6 + k * .2, 'click', { i: k });
  ev(31.7, 'pop', { i: 3 }); for (let k = 0; k < 5; k++) ev(32.7 + k * .12, 'marimba', { i: k + 3 }); ev(36.3, 'bell', { i: 1 }); ev(36.3, 'ping', { i: 6 });
})();

function render(t) {
  TXT = []; cam = { cx: 0, z: 1, gy: 800, sx: 0, sy: 0 };
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(paper, 0, 0);
  if (t < 4.7) scene1(t); else if (t < 17.1) scene2(t); else if (t < 23.1) scene3(t); else if (t < 31.5) scene4(t); else scene5(t);
  subtitles(t);
}
window.render = render;
window.TEXTS = t => { render(t); return TXT; };
document.fonts.load('600 40px BVP').then(() => document.fonts.load('500 40px BVP')).then(() => { render(0); window.READY = true; });
