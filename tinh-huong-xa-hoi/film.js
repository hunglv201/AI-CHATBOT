// Tình huống xã hội — Stick-figure Explainer.
import { clamp, lerp, seg, ss, eio, eo, back, monotone, mulberry, TAU } from '/core/lib.js';

const W = 1920, H = 1080;
const C = { paper: '#F3F0EA', ink: '#24242C', mute: '#9C978C', tint: '#E2DDD2', acc: '#EB4A2A' };
const cv = document.getElementById('c'); const ctx = cv.getContext('2d');
window.DUR = 49.0;
const LN = [
  ['Có những khoảnh khắc ngại ngùng mà ai cũng từng gặp.', 0.8, 2.553],
  ['Gặp người quen ngoài đường, nhớ mặt mà không nhớ nổi tên. Ta vừa cười vừa lục trong đầu, và lo bị bắt gặp càng nhiều thì tên càng khó hiện lên.', 4.3, 9.082],
  ['Đọc tin nhắn rồi để đó, chưa trả lời. Thường không phải vì vô tâm, mà vì câu trả lời cần nghĩ, cần cảm xúc, cần một quyết định, và ta chưa sẵn sàng.', 14.3, 10.521],
  ['Rồi thời gian trôi, việc trả lời càng thấy nặng hơn. Cả hai chuyện đều là cách não ngại bị đánh giá.', 25.8, 6.639],
  ['Một câu đơn giản thường là đủ: xin lỗi, mình quên tên bạn rồi. Hoặc: mình thấy rồi, tối nay mình trả lời nhé.', 33.4, 8.127],
  ['Sự thành thật nhỏ ấy thường làm người đối diện nhẹ nhõm hơn ta nghĩ.', 42.5, 3.824],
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

// ───────────────────────── scene 1: awkward moments
function scene1(t) {
  cam.z = 1.0; cam.cx = 150; cam.gy = 830; groundLine(-1300, 1300);
  const a = ss(seg(t, 1.6, 2.1)); const o = { x: 330, s: popS(t - .5), lean: .12 * a, hl: [lerp(-.06, .02, a), lerp(.46, .9, a)], hr: [lerp(.06, -.02, a), lerp(.46, .93, a)] };
  const p = { x: 560, s: .95 * popS(t - .9), lean: -.05 };
  [o, p].forEach(q => { if (q.s > .02) drawRig(rig(q)); });
  txt('t1', 'Khoảnh khắc\nngại ngùng', 124, 250, { t0: 0.8, t1: 4.3 }, t);
}

// ───────────────────────── scene 2: you know the face, not the name
function scene2(t) {
  cam.z = 1.05; cam.cx = 60; cam.gy = 840; groundLine(-1300, 1300);
  const ax = K([[4.3, -520], [6.0, -170], [14.3, -170]])(t); const walk = t < 6.0;
  const A = { x: ax, s: popS(t - 4.3), lean: .04 }; if (walk) walkFeet(ax * .05, A);
  const wv = ss(seg(t, 5.2, 5.6)); const B = { x: 360, s: popS(t - 4.6), hr: [.14 + .03 * Math.sin(t * 7) * wv, lerp(.46, .98, wv)], hl: [-.05, .46], tilt: .03 * Math.sin(t * 1.5) };
  if (A.s < .02) return; const gA = rig(A), gB = B.s > .02 ? rig(B) : null; drawRig(gA); gB && drawRig(gB);
  // A's thought: a blank name tag with search dots going faster
  if (t > 5.9) { const br = 120, bx = gA.head[0] + 130, by = gA.head[1] - 190; const pp = P([bx, by]); const a = popS(t - 5.9);
    [[gA.head[0] + 20, gA.head[1] - 70, 7], [gA.head[0] + 60, gA.head[1] - 120, 11]].forEach(([x, y, r]) => { const q = P([x, y]); ctx.beginPath(); ctx.arc(q[0], q[1], r * cam.z * a, 0, TAU); ctx.fillStyle = C.paper; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 3.5; ctx.stroke(); });
    ctx.save(); ctx.beginPath(); ctx.ellipse(pp[0], pp[1], br * 1.15 * cam.z * a, br * .78 * cam.z * a, 0, 0, TAU); ctx.fillStyle = C.paper; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.stroke();
    ctx.font = `600 ${44 * cam.z * a}px BVP, sans-serif`; ctx.fillStyle = C.ink; ctx.textAlign = 'center'; ctx.fillText('Tên: ?', pp[0], pp[1] + 14 * cam.z * a);
    const n = Math.round(lerp(3, 9, ss(seg(t, 6.2, 12.6)))), sp = lerp(1.6, 6.5, ss(seg(t, 6.2, 12.6)));
    for (let k = 0; k < n; k++) { const ang = t * sp + k * TAU / n; ctx.beginPath(); ctx.arc(pp[0] + Math.cos(ang) * br * 1.35 * cam.z, pp[1] + Math.sin(ang) * br * .95 * cam.z, 8 * cam.z, 0, TAU); ctx.fillStyle = C.acc; ctx.fill(); }
    ctx.restore(); }
  const lo = ss(seg(t, 6.2, 12.4)); bar(-640, .12 + .8 * lo, C.acc, t, 6.4, 14.3); bar(-540, .85 - .7 * lo, C.ink, t, 6.4, 14.3);
  const lab = (id, s, x, t0) => txt(id, s, SX(x) - 40, SY(0) + 40, { size: 18, weight: 500, tr: 2, color: C.mute, t0, t1: 14.3 }, t);
  lab('b1', 'LO LẮNG', -640, 6.6); lab('b2', 'NHỚ TÊN', -540, 6.6);
  txt('t2', 'Quên tên\nngười quen', 124, 190, { t0: 4.5, t1: 14.3 }, t);
}

// ───────────────────────── scene 3: read, not replied
const REASONS = [['CẦN NGHĨ', 19.7], ['CẦN CẢM XÚC', 21.4], ['CẦN QUYẾT ĐỊNH', 22.5]];
function scene3(t) {
  cam.z = 1.0; cam.cx = 100; cam.gy = 840; groundLine(-1300, 1300);
  const me = { x: -360, s: popS(t - 14.4), lean: .1, hl: [.12, .5], hr: [.2, .62] }; if (me.s < .02) return; const g = rig(me); drawRig(g);
  // the phone
  const px = 20, py = -250, pw = 230, ph = 420; const p0 = P([px, py]); ctx.save(); ctx.lineWidth = 7; ctx.strokeStyle = C.ink; rrect(p0[0] - pw / 2 * cam.z, p0[1] - ph / 2 * cam.z, pw * cam.z, ph * cam.z, 30 * cam.z); ctx.fillStyle = C.paper; ctx.fill(); ctx.stroke();
  const sx = p0[0] - pw / 2 * cam.z + 24 * cam.z, sw = (pw - 48) * cam.z;
  ctx.fillStyle = C.tint; rrect(sx, p0[1] - ph / 2 * cam.z + 60 * cam.z, sw * .85, 64 * cam.z, 18 * cam.z); ctx.fill();
  ctx.fillStyle = C.tint; rrect(sx + sw * .15, p0[1] - ph / 2 * cam.z + 140 * cam.z, sw * .85, 64 * cam.z, 18 * cam.z); ctx.fill();
  const seen = seg(t, 15.3, 15.7); ctx.globalAlpha = seen; ctx.fillStyle = C.acc; ctx.font = `600 ${22 * cam.z}px BVP, sans-serif`; ctx.textAlign = 'right'; ctx.fillText('Đã xem ✓✓', sx + sw, p0[1] - ph / 2 * cam.z + 240 * cam.z); ctx.globalAlpha = 1;
  ctx.strokeStyle = C.mute; ctx.lineWidth = 4; rrect(sx, p0[1] + ph / 2 * cam.z - 80 * cam.z, sw, 52 * cam.z, 22 * cam.z); ctx.stroke();
  if (Math.sin(t * 5) > 0) { ctx.fillStyle = C.acc; ctx.fillRect(sx + 20 * cam.z, p0[1] + ph / 2 * cam.z - 68 * cam.z, 4, 28 * cam.z); } ctx.restore();
  // the reasons pile up as heavy boxes
  REASONS.forEach(([s, t0], k) => { if (t < t0) return; const u = popS(t - t0), bx = 330, by = -90 - k * 110, w2 = 330, h2 = 84; const p = P([bx, by]); ctx.save(); ctx.globalAlpha = Math.min(1, u * 1.4);
    const heavy = seg(t, 23.5, 24.0); ctx.fillStyle = mixHex(C.paper, C.tint, 1); rrect(p[0] - w2 / 2 * cam.z, p[1] - h2 / 2 * cam.z * u, w2 * cam.z, h2 * cam.z * u, 16); ctx.fill(); ctx.lineWidth = 4.5; ctx.strokeStyle = heavy > 0 ? C.acc : C.ink; ctx.stroke(); ctx.restore();
    txt('r' + k, s, p[0] - 120, p[1] + 8, { size: 26, weight: 600, tr: 1, t0: t0 + .1, t1: 25.8 }, t); });
  txt('t3', 'Đọc rồi,\nchưa trả lời', 124, 190, { t0: 14.6, t1: 25.8 }, t);
}

// ───────────────────────── scene 4: it only gets heavier, and the eyes are on you
function scene4(t) {
  cam.z = 1.0; cam.cx = 0; cam.gy = 840; groundLine(-1300, 1300);
  const grow = ss(seg(t, 26.2, 30.5)); const me = { x: -150, s: popS(t - 25.9), lean: .08 + .22 * grow, drop: .03 * grow }; me.hl = [.2, .62 + .2 * 0]; me.hr = [.28, .6];
  if (me.s < .02) return; const g = rig(me); drawRig(g);
  // the reply block on the figure's back grows heavier
  const sz = lerp(70, 230, grow); const p = P([g.sh[0] - 20 - sz * .35, g.sh[1] - sz * .1 - 10]); ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = 6; ctx.fillStyle = C.paper; ctx.translate(p[0], p[1]); ctx.rotate(-.08);
  ctx.fillRect(-sz / 2 * cam.z, -sz / 2 * cam.z, sz * cam.z, sz * cam.z); ctx.strokeRect(-sz / 2 * cam.z, -sz / 2 * cam.z, sz * cam.z, sz * cam.z);
  ctx.fillStyle = C.acc; ctx.font = `600 ${Math.min(34, sz * .22) * cam.z}px BVP, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('Trả lời', 0, 8 * cam.z); ctx.restore();
  clockFace([300, -420], 90, t * 3.2, seg(t, 26.2, 26.6));
  // watching eyes: fear of being judged
  const ea = popS(t - 29.8); if (ea > 0) [[560, -340], [680, -300], [520, -200]].forEach(([x, y], i) => { const q = P([x, y]); ctx.save(); ctx.beginPath(); ctx.ellipse(q[0], q[1], 46 * cam.z * ea, 28 * cam.z * ea, 0, 0, TAU); ctx.fillStyle = C.paper; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.stroke();
    ctx.beginPath(); ctx.arc(q[0] - 14 * cam.z, q[1] + Math.sin(t * 2 + i) * 3, 11 * cam.z * ea, 0, TAU); ctx.fillStyle = C.acc; ctx.fill(); ctx.restore(); });
  txt('t4', 'Càng để lâu,\ncàng nặng', 124, 190, { t0: 26.1, t1: 33.4 }, t);
}

// ───────────────────────── scene 5: say the small honest sentence
function scene5(t) {
  cam.z = 1.0; cam.cx = 100; cam.gy = 840; groundLine(-1300, 1300);
  const A = { x: -260, s: popS(t - 33.5), lean: .03, hr: [.15, .55 + .04 * Math.sin(t * 5)], hl: [-.05, .46] }, B = { x: 120, s: popS(t - 33.7), dir: -1, tilt: .03 * Math.sin(t * 1.4) };
  if (A.s < .02) return; const gA = rig(A), gB = rig(B); drawRig(gA); drawRig(gB);
  speech('s1', 'Xin lỗi, mình quên tên bạn rồi', gA.head[0] + 170, gA.head[1] - 150, gA.head[0] + 30, gA.head[1] - 40, t, 34.8, 38.5);
  speech('s2', 'Mình thấy rồi,\ntối trả lời nhé', gB.head[0] + 150, gB.head[1] - 170, gB.head[0] + 20, gB.head[1] - 40, t, 38.6, 42.5);
  txt('t5', 'Một câu đủ', 124, 190, { t0: 33.8, t1: 42.5 }, t);
}

// ───────────────────────── scene 6: relief
function scene6(t) {
  cam.z = 1.1; cam.cx = 0; cam.gy = 850; groundLine(-1300, 1300);
  const gs = drawChain(t, { xs: [-110, 110], pop: i => 42.6 + i * .2, clasp: j => 43.9, reach: (j, t) => seg(t, 43.4, 43.9), opts: (i, t) => ({ s: 1.05, hx: sway(t, i) }), run: t => seg(t, 44.3, 45.6) });
  const lo = lerp(.85, .1, ss(seg(t, 43.9, 46.5))); bar(-520, lo, C.acc, t, 42.8, 49.0); bar(520, .12 + .75 * ss(seg(t, 43.9, 46.5)), C.ink, t, 42.8, 49.0);
  txt('g1', 'LO LẮNG', SX(-520) - 36, SY(0) + 40, { size: 18, weight: 500, tr: 2, color: C.mute, t0: 43.0, t1: 49.0 }, t);
  txt('g2', 'NHẸ NHÕM', SX(520) - 40, SY(0) + 40, { size: 18, weight: 500, tr: 2, color: C.mute, t0: 43.0, t1: 49.0 }, t);
  txt('t6', 'Thành thật nhỏ,\nnhẹ nhõm lớn', 124, 190, { t0: 42.8, t1: 1e9 }, t);
}

// ───────────────────────── sound events
(function events() {
  [.5, .9].forEach((x, i) => ev(x, 'pop', { i })); ev(1.8, 'ping', { i: 2 });
  ev(4.3, 'pop', { i: 3 }); ev(4.6, 'pop', { i: 4 }); for (let k = 0; k < 8; k++) ev(4.7 + k * .17, 'step', { i: k }); ev(5.4, 'ping', { i: 5 }); ev(5.9, 'pop', { i: 6 }); ev(6.2, 'sweep', { d: 6 });
  ev(14.4, 'pop', { i: 2 }); ev(15.4, 'click', { i: 0 }); ev(15.5, 'ping', { i: 3 }); REASONS.forEach(([s, t0], i) => ev(t0, 'drop')); ev(23.6, 'bell', { i: 0 });
  ev(25.9, 'pop', { i: 3 }); for (let k = 0; k < 20; k++) ev(26.4 + k * .35, 'tick', { i: k }); ev(29.8, 'ping', { i: 1 }); ev(29.9, 'ping', { i: 3 });
  ev(33.5, 'pop', { i: 4 }); ev(33.7, 'pop', { i: 5 }); ev(35.4, 'ping', { i: 4 }); ev(39.0, 'ping', { i: 6 });
  ev(42.6, 'pop', { i: 7 }); ev(42.8, 'pop', { i: 8 }); ev(43.9, 'clasp', { i: 5 }); ev(44.3, 'sweep', { d: 1.3 }); ev(44.3, 'bell', { i: 1 });
})();

// ───────────────────────── render
function render(t) {
  TXT = []; cam = { cx: 0, z: 1, gy: 800, sx: 0, sy: 0 };
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(paper, 0, 0);
  if (t < 4.3) scene1(t); else if (t < 14.3) scene2(t); else if (t < 25.8) scene3(t); else if (t < 33.4) scene4(t); else if (t < 42.5) scene5(t); else scene6(t);
  subtitles(t);
}
window.render = render;
window.TEXTS = t => { render(t); return TXT; };
document.fonts.load('600 40px BVP').then(() => document.fonts.load('500 40px BVP')).then(() => { render(0); window.READY = true; });
