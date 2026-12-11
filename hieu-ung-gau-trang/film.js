// Hiệu ứng gấu trắng — Stick-figure Explainer.
import { clamp, lerp, seg, ss, eio, eo, back, monotone, mulberry, TAU } from '/core/lib.js';

const W = 1920, H = 1080;
const C = { paper: '#F3F0EA', ink: '#24242C', mute: '#9C978C', tint: '#E2DDD2', acc: '#EB4A2A' };
const cv = document.getElementById('c'); const ctx = cv.getContext('2d');
window.DUR = 36.0;
const LN = [
  ['Đừng nghĩ đến một con gấu trắng. Bạn vừa nghĩ đến nó rồi đấy.', 0.8, 4.521],
  ['Đó là hiệu ứng gấu trắng: càng cố không nghĩ đến điều gì, ta càng hay nghĩ về nó.', 6.3, 5.037],
  ['Lý do là não phải liên tục kiểm tra xem mình đã quên chưa, và chính việc kiểm tra ấy lại nhắc nó lên.', 12.3, 5.678],
  ['Cố khóa ý nghĩ trong một chiếc két sắt, con gấu vẫn đập cửa, chui ra, và nhảy múa.', 19.0, 5.555],
  ['Thay vì ép bản thân, thử chấp nhận ý nghĩ ấy và nhẹ nhàng chuyển sự chú ý sang việc khác. Cách đó thường hiệu quả hơn.', 25.5, 7.708],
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
  [-.42, .42].forEach(sd => drumstick([c[0] + sd * r, c[1] - r * .05], sd * .25, r * .022 * 1.3 * a)); }
function cartAt(x, s, items, t0 = 0) { const w = 200 * s, h = 110 * s; const g0 = P([x, 0]);
  line([x, -190 * s], [x + 40 * s, -190 * s], C.ink, 7); line([x + 40 * s, -190 * s], [x + 66 * s, -110 * s - 0], C.ink, 6);
  const a = [x + 40 * s, -200 * s], b = [x + w + 40 * s, -200 * s], c2 = [x + w, -90 * s], d = [x + 70 * s, -90 * s];
  const p = [a, b, c2, d].map(P); ctx.save(); ctx.fillStyle = C.paper; ctx.strokeStyle = C.ink; ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(...p[0]); p.slice(1).forEach(q => ctx.lineTo(...q)); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  line([x + 85 * s, -90 * s], [x + 85 * s, -30 * s], C.ink, 6); [x + 85 * s, x + w - 20 * s].forEach(wx => { const q = P([wx, -18 * s]); ctx.beginPath(); ctx.arc(q[0], q[1], 16 * s * cam.z, 0, TAU); ctx.fillStyle = C.paper; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 5; ctx.stroke(); });
  return { x0: x + 70 * s, x1: x + w, top: -200 * s, bot: -90 * s }; }


// ───────────────────────── the white bear (upright, cartoon)
function bear(p, s, t, o = {}) {   // p = screen centre of belly; s = scale; o.dance, o.alpha
  const dance = o.dance ?? 0, sw = Math.sin(t * 7) * dance; ctx.save(); ctx.globalAlpha = o.alpha ?? 1; ctx.translate(p[0], p[1] + Math.abs(Math.sin(t * 7)) * -14 * dance * s); ctx.rotate(sw * .1); ctx.scale(s, s);
  ctx.lineWidth = 5 / s; ctx.strokeStyle = C.ink; ctx.fillStyle = C.paper; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // legs
  [[-24, 1], [24, -1]].forEach(([x, d], i) => { ctx.beginPath(); ctx.moveTo(x, 44); ctx.lineTo(x + d * -4 + sw * 10 * (i ? 1 : -1), 92); ctx.stroke(); ctx.beginPath(); ctx.ellipse(x + d * -4 + sw * 10 * (i ? 1 : -1) + 6 * (i ? 1 : -1), 96, 14, 8, 0, 0, TAU); ctx.fill(); ctx.stroke(); });
  // arms up when dancing
  [[-1], [1]].forEach(([d], i) => { ctx.beginPath(); ctx.moveTo(d * 44, -10); ctx.quadraticCurveTo(d * (80 + 10 * dance), -20 - 40 * dance, d * (70 + 20 * dance), -60 - 60 * dance + sw * 20 * d); ctx.stroke(); });
  ctx.beginPath(); ctx.ellipse(0, 10, 50, 62, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -68, 36, 0, TAU); ctx.fill(); ctx.stroke();
  [-1, 1].forEach(d => { ctx.beginPath(); ctx.arc(d * 28, -98, 13, 0, TAU); ctx.fill(); ctx.stroke(); });
  ctx.beginPath(); ctx.ellipse(0, -58, 16, 12, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(0, -62, 4.5, 0, TAU); ctx.fillStyle = C.ink; ctx.fill();
  [-1, 1].forEach(d => { ctx.beginPath(); ctx.arc(d * 14, -76, 3.5, 0, TAU); ctx.fill(); });
  ctx.restore();
}
function safe(c, w, h, open, shake, lit) {   // c = screen centre
  ctx.save(); ctx.translate(c[0] + shake, c[1]); ctx.lineWidth = 7; ctx.strokeStyle = C.ink; ctx.fillStyle = C.tint; rrect(-w / 2, -h / 2, w, h, 12); ctx.fill(); ctx.stroke();
  if (open > 0) { ctx.fillStyle = '#d6d0c4'; rrect(-w / 2 + 14, -h / 2 + 14, w - 28, h - 28, 6); ctx.fill(); }
  const dw = (w - 28) * (1 - open * .9); ctx.fillStyle = C.paper; ctx.lineWidth = 5; rrect(-w / 2 + 14, -h / 2 + 14, dw, h - 28, 6); ctx.fill(); ctx.stroke();
  if (open < .5) { const dx = -w / 2 + 14 + dw * .55; ctx.beginPath(); ctx.arc(dx, 0, 28, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(dx, 0); ctx.lineTo(dx + 14, -16); ctx.stroke(); ctx.beginPath(); ctx.arc(dx + w * .12 + 20, -h * .28, 7, 0, TAU); ctx.fillStyle = lit ? C.acc : C.mute; ctx.fill(); }
  ctx.restore(); }

// ───────────────────────── scene 1: do not think of it
function scene1(t) {
  cam.z = 1.1; cam.cx = 0; cam.gy = 850; groundLine(-1400, 1400);
  const o = { x: 120, s: 1.1 * popS(t - .5), lean: .02, tilt: .03 * Math.sin(t * 1.6), hl: [-.05, .42], hr: [.06, .42] }; if (o.s < .02) return; const g = rig(o); drawRig(g);
  bubble(g, 130, '', C.ink, 10, t, 1.6);
  const bx = g.head[0] + 130 * .9, by = g.head[1] - 130 - 70 * g.s; const bp = P([bx, by]);
  if (t > 1.6 && t < 3.6) { ctx.save(); ctx.font = `600 ${90 * cam.z}px BVP, sans-serif`; ctx.fillStyle = C.mute; ctx.textAlign = 'center'; ctx.fillText('?', bp[0], bp[1] + 30 * cam.z); ctx.restore(); }
  if (t >= 3.3) bear([bp[0], bp[1] + 6], .8 * popS(t - 3.3) * cam.z, t, { dance: seg(t, 4.2, 5.0) });
  if (t >= 3.0) { const a = ss(seg(t, 3.0, 3.3)); ring(P(g.head), (g.hr + 12 * a) * cam.z, a * (1 - seg(t, 4.5, 5.2)), C.acc, 5); }
  txt('t1', 'Đừng nghĩ đến\ngấu trắng', 124, 250, { t0: 1.0, t1: 6.3 }, t);
}

// ───────────────────────── scene 2: the harder you try, the more it appears
function scene2(t) {
  cam.z = 1.1; cam.cx = 100; cam.gy = 850; groundLine(-1400, 1400);
  const push = ss(seg(t, 8.0, 8.6)); const o = { x: 0, s: 1.1 * popS(t - 6.4), lean: -.05 * push, hl: [.22, .55], hr: [.28, .6], tilt: .02 * Math.sin(t * 5) * push }; if (o.s < .02) return; const g = rig(o); drawRig(g);
  const sz = 1 + 1.2 * ss(seg(t, 8.4, 11.6)); bubble(g, 120, '', C.ink, 10, t, 6.8);
  const bx = g.head[0] + 120 * .9, by = g.head[1] - 120 - 70 * g.s; const bp = P([bx, by]);
  if (t > 7.2) bear([bp[0], bp[1] + 6], .62 * sz * cam.z * popS(t - 7.2), t, { dance: .5 });
  // the "no thinking" sign over it
  if (t > 8.0) { ctx.save(); ctx.strokeStyle = C.acc; ctx.lineWidth = 8; ctx.globalAlpha = seg(t, 8.0, 8.4); ctx.beginPath(); ctx.arc(bp[0], bp[1], 120 * cam.z, 0, TAU); ctx.moveTo(bp[0] - 84 * cam.z, bp[1] - 84 * cam.z); ctx.lineTo(bp[0] + 84 * cam.z, bp[1] + 84 * cam.z); ctx.stroke(); ctx.restore(); }
  // the tally of how many times it came back
  const nt = Math.min(14, Math.floor(Math.max(0, t - 8.2) * 2.3)); for (let i = 0; i < nt; i++) { const u = popS(t - (8.2 + i / 2.3)); bear([1180 + (i % 7) * 86, 470 + Math.floor(i / 7) * 110], .34 * u, t, { dance: 0 }); }
  txt('tl', 'SỐ LẦN NÓ QUAY LẠI', 1120, 400, { size: 20, weight: 500, tr: 3, color: C.mute, t0: 8.2, t1: 12.3 }, t);
  txt('t2', 'Hiệu ứng\ngấu trắng', 124, 190, { t0: 6.5, t1: 12.3 }, t);
  txt('t2b', 'CÀNG CỐ QUÊN, CÀNG NHỚ', 124, 346, { size: 22, weight: 500, tr: 3, color: C.mute, t0: 8.0, t1: 12.3 }, t);
}

// ───────────────────────── scene 3: the brain keeps checking
function scene3(t) {
  cam.z = 1.0; cam.cx = 0; cam.gy = 850;
  const hc = [1120, 500]; ctx.save(); ctx.beginPath(); ctx.ellipse(hc[0], hc[1], 480, 340, 0, 0, TAU); ctx.fillStyle = C.paper; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 6; ctx.stroke(); ctx.restore();
  const sc = [1330, 500]; const pk = { k: Math.floor((t - 12.8) / 1.5), u: ((t - 12.8) % 1.5) / 1.5 }, checking = t >= 12.8 && t < 17.9;
  const gap = checking && t >= 15.8 ? Math.sin(pk.u * Math.PI) : 0; const lit = checking && pk.u > .45 && pk.u < .6;
  if (gap > .1) bear([sc[0] + 10, sc[1] - 20 - 90 * gap], .42, t, { dance: .3, alpha: gap });
  safe(sc, 220, 260, gap * .5, 0, true);
  // the checker (a tiny person) walks to the safe, peeks, and goes back
  const u = checking ? Math.sin(pk.u * Math.PI) : 0; const xs = lerp(820, 1130, ss(clamp(u * 1.5)));
  if (t > 12.6) { const r = rig({ x: xs - 960, y: -150, s: .36 * popS(t - 12.6), dir: 1, lean: .1 + .1 * u, hl: [.2, .6], hr: [.3, .5] }); drawRig(r); }
  if (lit) { const a = (pk.u - .45) / .15; ring([sc[0], sc[1]], 150, 1 - a * .4, C.acc, 6); }
  for (let i = 0; i < 8; i++) { const ti = 13.1 + i * .6; if (t < ti) break; const x = 130 + i * 48; ctx.save(); ctx.strokeStyle = C.acc; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, 760); ctx.lineTo(x + 10, 775); ctx.lineTo(x + 28, 745); ctx.stroke(); ctx.restore(); }
  txt('tl', 'ĐÃ QUÊN CHƯA?', 124, 720, { size: 20, weight: 500, tr: 3, color: C.mute, t0: 13.0, t1: 19.0 }, t);
  txt('t3', 'Não cứ\nkiểm tra mãi', 124, 190, { t0: 12.5, t1: 19.0 }, t);
}

// ───────────────────────── scene 4: the bear breaks out of the safe
function scene4(t) {
  cam.z = 1.0; cam.cx = 0; cam.gy = 850; groundLine(-1400, 1400);
  const sc = [1150, 560]; const bang = t > 21.3 && t < 22.9 ? Math.sin(t * 60) * 7 * ss(seg(t, 21.3, 22.0)) : 0; const open = ss(seg(t, 22.9, 23.3));
  if (open > 0) { const hop = 23.3 + .0; const by = lerp(sc[1], 520, 1) - 280 * Math.sin(Math.min(1, (t - 23.2) * 1.4) * Math.PI / 2 ** 1) ; }
  safe(sc, 300, 340, open, bang, t < 22.9);
  if (t > 21.3 && t < 23.0) for (let k = 0; k < 4; k++) { const ph = ((t - 21.3) * 5 + k * .25) % 1; ctx.save(); ctx.globalAlpha = 1 - ph; ctx.strokeStyle = C.acc; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(sc[0] + 180 + ph * 40, sc[1] - 60 + k * 40 - 30); ctx.lineTo(sc[0] + 220 + ph * 50, sc[1] - 70 + k * 40 - 30); ctx.stroke(); ctx.restore(); }
  if (t > 22.9) { const u = seg(t, 22.9, 23.6); const bx = lerp(sc[0], 1580, ss(u)); const jump = Math.sin(u * Math.PI) * 120; bear([bx, 700 - jump * 0 - 120 - jump], .95 * cam.z, t, { dance: ss(seg(t, 23.6, 24.0)) }); }
  const o = { x: -330, s: popS(t - 19.1), lean: .02, hl: [-.05, .42], hr: [.18, .52] }; if (o.s > .02) { cam.cx = 40; const g = rig(o); drawRig(g); const ex = seg(t, 23.0, 23.3); if (ex > 0) { ctx.save(); ctx.font = '600 70px BVP, sans-serif'; ctx.fillStyle = C.acc; ctx.textAlign = 'center'; const hp = P(g.head); ctx.fillText('!', hp[0] + 80, hp[1] - 60); ctx.restore(); } cam.cx = 0; }
  txt('t4', 'Khóa mãi\nkhông được', 124, 190, { t0: 19.2, t1: 25.5 }, t);
}

// ───────────────────────── scene 5: let it be, and turn your attention elsewhere
function scene5(t) {
  cam.z = 1.1; cam.cx = 60; cam.gy = 850; groundLine(-1400, 1400);
  const turn = ss(seg(t, 28.0, 29.0)); const o = { x: 200, s: 1.1 * popS(t - 25.6), lean: .02, tilt: -.1 * turn, hl: [.15, .55 + .15 * ss(seg(t, 26.8, 27.5))], hr: [.12, .5] }; if (o.s < .02) return; const g = rig(o); drawRig(g);
  const bx = g.head[0] + 170, by = g.head[1] - 130; const shrink = 1 - .7 * ss(seg(t, 26.6, 29.2)); const drift = ss(seg(t, 26.6, 30.0));
  const bpos = P([lerp(bx, bx + 420, drift), lerp(by, by - 60 - 60 * drift, 1)]); bear(bpos, .7 * shrink * cam.z, t, { dance: .4 * (1 - drift), alpha: 1 - .35 * drift });
  // attention moves to something else (a cup of tea and a book)
  if (t > 28.4) { const a = popS(t - 28.4); itemGlyph(1, g.head[0] - 300, g.head[1] + 40, 1.3 * a, C.acc, 4); itemGlyph(0, g.head[0] - 400, g.head[1] + 60, 1.1 * a, C.ink, 4); ctx.save(); ctx.globalAlpha = .8 * a; line(g.head, [g.head[0] - 260, g.head[1] + 30], C.acc, 3); ctx.restore(); }
  txt('t5', 'Chấp nhận,\nrồi chuyển hướng', 124, 190, { t0: 25.7, t1: 36.0 }, t);
}

(function events() {
  ev(.5, 'pop', { i: 0 }); ev(1.6, 'pop', { i: 2 }); ev(3.3, 'pop', { i: 4 }); ev(3.4, 'ping', { i: 6 });
  ev(6.4, 'pop', { i: 2 }); ev(8.0, 'sweep', { d: .8 }); for (let k = 0; k < 14; k++) ev(8.2 + k / 2.3, 'tick', { i: k }); for (let k = 0; k < 14; k++) ev(8.2 + k / 2.3, 'ping', { i: 3 + (k % 5) });
  for (let k = 0; k < 4; k++) ev(13.1 + k * .6 * 1, 'click', { i: k }); for (let k = 0; k < 4; k++) ev(16.0 + k * 1.5 * .9, 'drop');
  for (let k = 0; k < 16; k++) ev(21.4 + k * .1, 'tap'); ev(22.9, 'thud'); ev(22.9, 'drum', { v: 1 }); ev(23.3, 'whoosh'); for (let k = 0; k < 6; k++) ev(23.6 + k * .35, 'marimba', { i: k + 4 });
  ev(25.6, 'pop', { i: 5 }); ev(26.6, 'sweep', { d: 3 }); ev(28.4, 'bell', { i: 1 }); ev(28.5, 'pop', { i: 7 });
})();

function render(t) {
  TXT = []; cam = { cx: 0, z: 1, gy: 800, sx: 0, sy: 0 };
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(paper, 0, 0);
  if (t < 6.3) scene1(t); else if (t < 12.3) scene2(t); else if (t < 19.0) scene3(t); else if (t < 25.5) scene4(t); else scene5(t);
  subtitles(t);
}
window.render = render;
window.TEXTS = t => { render(t); return TXT; };
document.fonts.load('600 40px BVP').then(() => document.fonts.load('500 40px BVP')).then(() => { render(0); window.READY = true; });
