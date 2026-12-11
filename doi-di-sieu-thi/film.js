// Đói đi siêu thị — Stick-figure Explainer.
import { clamp, lerp, seg, ss, eio, eo, back, monotone, mulberry, TAU } from '/core/lib.js';

const W = 1920, H = 1080;
const C = { paper: '#F3F0EA', ink: '#24242C', mute: '#9C978C', tint: '#E2DDD2', acc: '#EB4A2A' };
const cv = document.getElementById('c'); const ctx = cv.getContext('2d');
window.DUR = 31.0;
const LN = [
  ['Đi siêu thị lúc đói, bạn thường mang về nhiều thứ không cần thiết.', 0.8, 3.619],
  ['Khi đói, dạ dày tiết ra ghrelin, hormone báo hiệu cơn đói, và não bắt đầu chú ý đến thức ăn nhiều hơn.', 5.3, 6.73],
  ['Các nghiên cứu cho thấy lúc đó thức ăn trông hấp dẫn hơn, ta dễ đánh giá cao giá trị của nó, và mua theo cảm hứng.', 13.0, 6.732],
  ['Kết quả là chiếc xe đẩy đầy những món chẳng nằm trong danh sách.', 20.7, 3.269],
  ['Mẹo nhỏ: ăn nhẹ trước khi đi, và mang theo danh sách.', 25.0, 3.528],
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
function itemGlyph(k, x, y, s, col, w = 4) { const p = P([x, y]); ctx.save(); ctx.translate(p[0], p[1]); ctx.scale(s * cam.z, s * cam.z); ctx.strokeStyle = col; ctx.fillStyle = C.paper; ctx.lineWidth = w / (s * cam.z) * cam.z * s || w; ctx.lineWidth = w / (s * cam.z); ctx.lineJoin = 'round';
  if (k % 4 === 0) { rrect(-24, -30, 48, 60, 4); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-24, -10); ctx.lineTo(24, -10); ctx.stroke(); }
  else if (k % 4 === 1) { rrect(-20, -32, 40, 64, 10); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-20, -14); ctx.lineTo(20, -14); ctx.moveTo(-20, 14); ctx.lineTo(20, 14); ctx.stroke(); }
  else if (k % 4 === 2) { ctx.beginPath(); ctx.moveTo(-8, -38); ctx.lineTo(8, -38); ctx.lineTo(8, -20); ctx.quadraticCurveTo(24, -10, 22, 10); ctx.lineTo(22, 32); ctx.lineTo(-22, 32); ctx.lineTo(-22, 10); ctx.quadraticCurveTo(-24, -10, -8, -20); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  else { ctx.beginPath(); ctx.arc(0, 4, 26, 0, TAU); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(6, -36); ctx.stroke(); }
  ctx.restore(); }
function drumstick(p, ang, s, col = C.acc) { ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(ang); ctx.scale(s, s); ctx.strokeStyle = col; ctx.fillStyle = C.paper; ctx.lineWidth = 4 / s * .6 + 1.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.ellipse(0, -8, 22, 30, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, 20); ctx.lineTo(0, 44); ctx.stroke(); ctx.beginPath(); ctx.arc(-6, 48, 6, 0, TAU); ctx.arc(6, 48, 6, 0, TAU); ctx.stroke(); ctx.restore(); }
function drumEyes(g, a = 1) { const r = g.hr * cam.z; const c = P(g.head); ctx.save(); ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(c[0], c[1], r, 0, TAU); ctx.fillStyle = C.paper; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = g.w; ctx.stroke(); ctx.restore();
  [-.4, .4].forEach(sd => drumstick([c[0] + sd * r, c[1] - r * .12], sd * .5, r * .0075 * a)); }
function cartAt(x, s, items, t0 = 0) { const w = 200 * s, h = 110 * s; const g0 = P([x, 0]);
  line([x, -190 * s], [x + 40 * s, -190 * s], C.ink, 7); line([x + 40 * s, -190 * s], [x + 66 * s, -110 * s - 0], C.ink, 6);
  const a = [x + 40 * s, -200 * s], b = [x + w + 40 * s, -200 * s], c2 = [x + w, -90 * s], d = [x + 70 * s, -90 * s];
  const p = [a, b, c2, d].map(P); ctx.save(); ctx.fillStyle = C.paper; ctx.strokeStyle = C.ink; ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(...p[0]); p.slice(1).forEach(q => ctx.lineTo(...q)); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  line([x + 85 * s, -90 * s], [x + 85 * s, -30 * s], C.ink, 6); [x + 85 * s, x + w - 20 * s].forEach(wx => { const q = P([wx, -18 * s]); ctx.beginPath(); ctx.arc(q[0], q[1], 16 * s * cam.z, 0, TAU); ctx.fillStyle = C.paper; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 5; ctx.stroke(); });
  return { x0: x + 70 * s, x1: x + w, top: -200 * s, bot: -90 * s }; }

// ───────────────────────── scene 1: walking in hungry
function scene1(t) {
  cam.z = 1.0; cam.cx = 120; cam.gy = 840; groundLine(-1400, 1400);
  // the supermarket entrance (sliding doors open as he arrives)
  const open = ss(seg(t, 3.0, 3.8)); const dx = 660, dtop = -430;
  line([dx - 140, 0], [dx - 140, dtop], C.mute, 8); line([dx + 140, 0], [dx + 140, dtop], C.mute, 8); line([dx - 160, dtop], [dx + 160, dtop], C.mute, 8);
  line([dx - 135 - open * 0, 0], [dx - 135, dtop + 8], C.tint, 4 + 0); const pw = 130 * (1 - .85 * open); line([dx - 135, dtop + 10], [dx - 135 + pw, dtop + 10], C.ink, 5); line([dx + 135, dtop + 10], [dx + 135 - pw, dtop + 10], C.ink, 5);
  txt('sign', 'SIÊU THỊ', SX(dx) - 74, SY(dtop) - 24, { size: 28, tr: 4, weight: 600, color: C.ink, t0: 1.4, t1: 5.3 }, t);
  const x = K([[.5, -620], [3.6, 460], [5.3, 520]])(t); const walking = t < 3.7; const o = { x, s: popS(t - .5), lean: .12, tilt: .0 }; if (walking) walkFeet(x * .05, o); o.hl = [-.05, .42]; o.hr = [.1, .5];
  if (o.s < .02) return; const g = rig(o); drawRig(g);
  // the belly rumbles
  const rum = ss(seg(t, 1.0, 1.4)) * (1 - seg(t, 3.9, 4.6)); if (rum > 0) for (let k = 0; k < 3; k++) { const ph = ((t * 3 + k / 3) % 1); const bx = g.hip[0] + 30 + k * 6, by = g.hip[1] - 50; const p = P([bx, by]); ctx.save(); ctx.globalAlpha = rum * (1 - ph); ctx.strokeStyle = C.acc; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(p[0], p[1], (22 + ph * 50) * cam.z, -.7, .7); ctx.stroke(); ctx.restore(); }
  txt('rt', 'rột rột...', SX(g.hip[0]) + 70, SY(g.hip[1]) - 80, { size: 30, weight: 500, color: C.acc, t0: 1.2, t1: 4.2 }, t);
  txt('t1', 'Đi siêu thị\nlúc đói', 124, 250, { t0: .9, t1: 5.3 }, t);
}

// ───────────────────────── scene 2: ghrelin
function scene2(t) {
  cam.z = 1.1; cam.cx = 100; cam.gy = 850; groundLine(-1400, 1400);
  const o = { x: 0, s: 1.15 * popS(t - 5.4), lean: .02, hl: [-.05, .42], hr: [.05, .42] }; if (o.s < .02) return; const g = rig(o); drawRig(g);
  // stomach
  const sp = P([g.hip[0] + 18, g.hip[1] - 36]); ctx.save(); ctx.strokeStyle = C.acc; ctx.lineWidth = 5; ctx.fillStyle = C.paper; ctx.beginPath(); ctx.ellipse(sp[0], sp[1], 30 * cam.z, 22 * cam.z, -.5, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore();
  // ghrelin dots travel stomach → head
  if (t > 6.4) { const path = [[g.hip[0] + 18, g.hip[1] - 36], g.sh, g.head]; for (let k = 0; k < 7; k++) { const ph = ((t - 6.4) * .55 + k / 7) % 1; const seg1 = ph < .5, u = seg1 ? ph * 2 : (ph - .5) * 2; const a = seg1 ? path[0] : path[1], b = seg1 ? path[1] : path[2]; dot(lerp(a[0], b[0], u), lerp(a[1], b[1], u), 6 * cam.z + 1, C.acc); } }
  const brain = ss(seg(t, 10.2, 10.8)); if (brain > 0) { ring(P(g.head), (g.hr + 14 * brain + 6 * Math.sin(t * 6)) * cam.z, brain, C.acc, 5); }
  // desire: floating food glyphs gain attention
  if (t > 10.8) [[240, -430, 0], [330, -300, 1], [180, -240, 2]].forEach(([x, y, k], i) => { const u = popS(t - 10.8 - i * .25); if (u > 0) { ctx.save(); ctx.globalAlpha = .9; itemGlyph(k + 1, x, y + Math.sin(t * 2 + i) * 8, 1.1 * u, C.acc, 4); ctx.restore(); } });
  bar(-560, lerp(.12, .92, ss(seg(t, 6.2, 11.0))), C.acc, t, 6.0, 13.0, 300);
  txt('gl', 'GHRELIN', SX(-560) - 44, SY(0) + 40, { size: 20, weight: 500, tr: 3, color: C.mute, t0: 6.2, t1: 13.0 }, t);
  txt('stl', 'DẠ DÀY', SX(g.hip[0]) - 190, SY(g.hip[1]) - 34, { size: 20, weight: 500, tr: 3, color: C.mute, t0: 5.9, t1: 13.0 }, t);
  txt('t2', 'Ghrelin', 124, 190, { t0: 5.5, t1: 13.0 }, t);
  txt('t2b', 'HORMONE BÁO ĐÓI', 124, 236, { size: 22, weight: 500, tr: 3, color: C.mute, t0: 7.4, t1: 13.0 }, t);
}

// ───────────────────────── scene 3: everything looks like dinner
const ITEMS = Array.from({ length: 30 }, (_, i) => ({ k: i, x: -300 + i * 120 + hashU(i) * 30, row: i % 3 }));
const CARTITEMS = Array.from({ length: 14 }, (_, i) => ({ k: i * 3 + 1, dx: hashU(i + 3) * 120 + 20, dy: hashU(i + 7) * 70 }));
function scene3(t) {
  const fx = K([[13.0, 0], [20.7, 620]])(t); cam.z = 1.0; cam.cx = fx + 260; cam.gy = 850; groundLine(-1500, 2500);
  // shelves with food
  [[-190, 0], [-340, 1], [-490, 2]].forEach(([y, r]) => { line([-400, y + 40], [1800, y + 40], C.mute, 7); });
  const taken = it => { if (t < 18.2) return false; const i = it.k; const t0 = 18.2 + i * .05; return t > t0 + .001 && i % 3 !== 0 ? seg(t, t0, t0 + .7) >= .999 : false; };
  ITEMS.forEach((it, i) => { const y = [-190, -340, -490][it.row]; const t0 = 18.2 + i * .07; const u = t < 18.2 ? 0 : seg(t, t0, t0 + .75); if (u >= 1) return; const pulse = t > 14.0 ? 1 + .18 * (.5 + .5 * Math.sin(t * 4 + i)) * seg(t, 14.0, 15.5) : 1;
    const cx0 = it.x, cy0 = y; const cart = fx + 130 + 80; let X = cx0, Y = cy0; if (u > 0) { X = lerp(cx0, fx + 260 + 60, eo(u)); Y = lerp(cy0, -140 - (i % 5) * 18, eo(u)) - Math.sin(u * Math.PI) * 140; }
    if (t > 14.0 && u === 0) { ctx.save(); ctx.globalAlpha = .55 * seg(t, 14.0, 15.0); const p = P([cx0, cy0]); for (let k = 0; k < 3; k++) { const a = -2 + k * .8; ctx.strokeStyle = C.acc; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p[0] + Math.cos(a) * 40 * cam.z, p[1] + Math.sin(a) * 40 * cam.z); ctx.lineTo(p[0] + Math.cos(a) * 56 * cam.z, p[1] + Math.sin(a) * 56 * cam.z); ctx.stroke(); } ctx.restore(); }
    itemGlyph(it.k, X, Y, .9 * pulse, u > 0 ? C.acc : C.ink, 4); });
  // the shopper, drumstick eyes, pushing a cart
  const o = { x: fx, s: 1.05 * popS(t - 13.1), lean: .1, hl: [.28, .5], hr: [.3, .52] }; const wph = fx * .04; o.fl = [-.09 + .13 * Math.sin(wph), Math.max(0, .07 * Math.cos(wph))]; o.fr = [.09 - .13 * Math.sin(wph), Math.max(0, -.07 * Math.cos(wph))];
  if (o.s < .02) return; const g = rig(o); drawRig(g); drumEyes(g, seg(t, 13.4, 14.0));
  const cb = cartAt(fx + 115, .95); 
  // value tag grows
  if (t > 15.4) { const u = ss(seg(t, 15.4, 17.0)); bar(fx - 250, .15 + .75 * u, C.acc, t, 15.2, 20.7, 260); txt('gtv', 'GIÁ TRỊ TRONG MẮT', SX(fx - 250) - 70, SY(0) + 40, { size: 18, weight: 500, tr: 2, color: C.mute, t0: 15.4, t1: 20.7 }, t); }
  txt('t3', 'Đói thì món nào\ncũng hấp dẫn', 124, 190, { t0: 13.2, t1: 20.7 }, t);
}

// ───────────────────────── scene 4: the cart vs the list
function scene4(t) {
  cam.z = 1.0; cam.cx = 100; cam.gy = 850; groundLine(-1400, 1400);
  const o = { x: -330, s: popS(t - 20.8), lean: .02, hl: [-.05, .4], hr: [.2, .62] }; if (o.s < .02) return; const g = rig(o); drawRig(g);
  // the list
  const lp = P([g.handR[0] + 70, g.handR[1] - 70]); ctx.save(); ctx.fillStyle = C.paper; ctx.strokeStyle = C.ink; ctx.lineWidth = 4; rrect(lp[0] - 70, lp[1] - 100, 140, 190, 8); ctx.fill(); ctx.stroke(); for (let k = 0; k < 3; k++) { ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.strokeRect(lp[0] - 50, lp[1] - 70 + k * 52, 18, 18); ctx.strokeStyle = C.tint; ctx.beginPath(); ctx.moveTo(lp[0] - 22, lp[1] - 60 + k * 52); ctx.lineTo(lp[0] + 50, lp[1] - 60 + k * 52); ctx.stroke(); } ctx.restore();
  txt('ls', 'DANH SÁCH: 3 MÓN', SX(g.handR[0]) - 20, SY(0) + 40, { size: 20, weight: 500, tr: 2, color: C.mute, t0: 21.3, t1: 25.0 }, t);
  // the cart overflows
  const cb = cartAt(140, 1.6);
  const n = Math.round(lerp(0, CARTITEMS.length, ss(seg(t, 21.0, 23.3))));
  for (let i = 0; i < CARTITEMS.length; i++) { if (i >= n) break; const it = CARTITEMS[i]; const u = popS(t - (21.0 + i * .16)); const listed = i < 3; itemGlyph(it.k, cb.x0 + 30 + it.dx * 1.3 + (i % 5) * 20, cb.top + 40 - it.dy - Math.floor(i / 5) * 40 + 20, 1.0 * u, listed ? C.ink : C.acc, 4); }
  txt('ot', 'NHIỀU MÓN NGOÀI DANH SÁCH', SX(cb.x0) - 30, SY(0) + 40, { size: 20, weight: 500, tr: 2, color: C.acc, t0: 21.4, t1: 25.0 }, t);
  txt('t4', 'Xe đầy,\ndanh sách trống', 124, 190, { t0: 20.9, t1: 25.0 }, t);
}

// ───────────────────────── scene 5: tips
function scene5(t) {
  cam.z = 1.1; cam.cx = 50; cam.gy = 850; groundLine(-1400, 1400);
  const o = { x: -80, s: 1.1 * popS(t - 25.1), lean: .02 }; const eat = ss(seg(t, 25.8, 26.3)) * (1 - ss(seg(t, 27.0, 27.4)));
  o.hr = [lerp(.06, .06, eat), lerp(.44, .9, eat)]; o.hl = [lerp(-.04, .2, ss(seg(t, 27.2, 27.8))), lerp(.42, .6, ss(seg(t, 27.2, 27.8)))]; if (o.s < .02) return; const g = rig(o); drawRig(g);
  // banana
  if (eat > 0) { const p = P([g.handR[0] + 8, g.handR[1] - 10]); ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p[0] - 34, p[1] + 8); ctx.quadraticCurveTo(p[0], p[1] + 38, p[0] + 38, p[1] - 14); ctx.stroke(); ctx.restore(); }
  if (t > 27.2) { const lp = P([g.handL[0] + 40, g.handL[1] - 50]); ctx.save(); ctx.fillStyle = C.paper; ctx.strokeStyle = C.ink; ctx.lineWidth = 4; rrect(lp[0] - 55, lp[1] - 80, 110, 150, 8); ctx.fill(); ctx.stroke(); for (let k = 0; k < 3; k++) { ctx.strokeStyle = C.acc; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(lp[0] - 38, lp[1] - 46 + k * 40); ctx.lineTo(lp[0] - 28, lp[1] - 36 + k * 40); ctx.lineTo(lp[0] - 12, lp[1] - 56 + k * 40); ctx.stroke(); ctx.strokeStyle = C.tint; ctx.beginPath(); ctx.moveTo(lp[0] - 2, lp[1] - 46 + k * 40); ctx.lineTo(lp[0] + 38, lp[1] - 46 + k * 40); ctx.stroke(); } ctx.restore(); }
  bar(-520, lerp(.92, .2, ss(seg(t, 26.2, 28.4))), C.acc, t, 25.2, 31.0, 300); txt('gl2', 'GHRELIN', SX(-520) - 44, SY(0) + 40, { size: 20, weight: 500, tr: 3, color: C.mute, t0: 25.3, t1: 31.0 }, t);
  txt('t5', 'Ăn nhẹ trước,\nmang theo danh sách', 124, 190, { t0: 25.2, t1: 31.0 }, t);
}

(function events() {
  ev(.5, 'pop', { i: 0 }); for (let k = 0; k < 14; k++) ev(.7 + k * .2, 'step', { i: k }); ev(1.4, 'drum', { v: .6 }); ev(1.9, 'drum', { v: .5 }); ev(2.5, 'drum', { v: .6 }); ev(3.2, 'sweep', { d: .8 });
  ev(5.4, 'pop', { i: 2 }); for (let k = 0; k < 8; k++) ev(6.6 + k * .45, 'tick', { i: k }); ev(10.2, 'bell', { i: 0 }); [10.8, 11.05, 11.3].forEach((x, i) => ev(x, 'ping', { i: 3 + i }));
  ev(13.1, 'pop', { i: 4 }); ev(13.6, 'ping', { i: 6 }); for (let k = 0; k < 14; k++) ev(18.2 + k * .2, 'whoosh');
  ev(20.8, 'pop', { i: 5 }); for (let k = 0; k < 14; k++) ev(21.0 + k * .16, 'marimba', { i: k });
  ev(25.1, 'pop', { i: 6 }); ev(26.0, 'tap'); ev(26.2, 'sweep', { d: 2 }); ev(27.6, 'bell', { i: 1 });
})();

function render(t) {
  TXT = []; cam = { cx: 0, z: 1, gy: 800, sx: 0, sy: 0 };
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(paper, 0, 0);
  if (t < 5.3) scene1(t); else if (t < 13.0) scene2(t); else if (t < 20.7) scene3(t); else if (t < 25.0) scene4(t); else scene5(t);
  subtitles(t);
}
window.render = render;
window.TEXTS = t => { render(t); return TXT; };
document.fonts.load('600 40px BVP').then(() => document.fonts.load('500 40px BVP')).then(() => { render(0); window.READY = true; });
