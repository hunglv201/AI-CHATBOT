// Giấc mơ và tiềm thức — Stick-figure Explainer.
import { clamp, lerp, seg, ss, eio, eo, back, monotone, mulberry, TAU } from '/core/lib.js';

const W = 1920, H = 1080;
const C = { paper: '#F3F0EA', ink: '#24242C', mute: '#9C978C', tint: '#E2DDD2', acc: '#EB4A2A' };
const cv = document.getElementById('c'); const ctx = cv.getContext('2d');
window.DUR = 47.5;
const LN = [
  ['Giấc mơ kỳ lạ nào cũng có thể giải thích một phần bằng khoa học thần kinh.', 0.8, 3.771],
  ['Mơ thấy mình rơi, rồi giật mình tỉnh dậy. Lúc sắp ngủ, cơ bắp thả lỏng đột ngột, não có thể hiểu nhầm đó là một cú ngã và ra lệnh giật tay chân.', 5.5, 10.01],
  ['Mơ bị rượt đuổi: khi ngủ mơ, vùng não liên quan đến sợ hãi hoạt động khá mạnh, và não xử lý lại những nỗi lo ban ngày.', 17.5, 7.533],
  ['Bóng đè thì lạ hơn. Não đã thức, nhưng cơ thể vẫn đang bị khóa vận động của giấc ngủ mơ, nên ta tỉnh mà không cử động được.', 26.5, 8.614],
  ['Đó không phải ma quỷ, chỉ là hai hệ thống thức và ngủ lệch nhịp trong một lúc.', 36.2, 4.423],
  ['Ngủ đủ giấc và đều đặn thường giúp những hiện tượng này thưa dần.', 41.6, 3.473],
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

// ───────────────────────── props: bed, sleeper, dream bubble
function bed() { line([-800, -42], [-110, -42], C.mute, 10); line([-800, -42], [-800, 0], C.mute, 7); line([-110, -42], [-110, 0], C.mute, 7); line([-800, -42], [-800, -130], C.mute, 7); }
function sleeper(o) { return { x: -700, y: -58, s: .8, rot: 1.5, drop: 0, fl: [-.02, 0], fr: [.02, 0], hl: [-.02, .4], hr: [.02, .4], ...o }; }
function zs(g, t, t0 = 0, t1 = 1e9) { if (t < t0 || t > t1) return; for (let k = 0; k < 3; k++) { const ph = ((t - t0) * .5 + k / 3) % 1; const x = g.head[0] + 40 + ph * 80 + k * 14, y = g.head[1] - 50 - ph * 150; ctx.save(); ctx.globalAlpha = Math.sin(ph * Math.PI) * .8; ctx.fillStyle = C.mute; ctx.font = `600 ${(30 + k * 10) * cam.z}px BVP, sans-serif`; const p = P([x, y]); ctx.fillText('z', p[0], p[1]); ctx.restore(); } }
const BUB = { c: [340, -470], rx: 370, ry: 270 };
function dreamBubble(g, t, t0, t1, inside) {
  if (t < t0 || t > t1) return; const a = popS(t - t0) * (1 - seg(t, t1 - .3, t1)); if (a <= 0) return; const c = P(BUB.c);
  [[g.head[0] + 50, g.head[1] - 60, 8], [g.head[0] + 120, g.head[1] - 130, 13], [g.head[0] + 230, g.head[1] - 230, 20]].forEach(([x, y, r]) => { const q = P([x, y]); ctx.beginPath(); ctx.arc(q[0], q[1], r * cam.z * a, 0, TAU); ctx.fillStyle = C.paper; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 3.5; ctx.stroke(); });
  ctx.save(); ctx.beginPath(); ctx.ellipse(c[0], c[1], BUB.rx * cam.z * a, BUB.ry * cam.z * a, 0, 0, TAU); ctx.fillStyle = C.paper; ctx.fill(); ctx.save(); ctx.clip(); inside(a); ctx.restore();
  ctx.beginPath(); ctx.ellipse(c[0], c[1], BUB.rx * cam.z * a, BUB.ry * cam.z * a, 0, 0, TAU); ctx.strokeStyle = C.ink; ctx.lineWidth = 4.5; ctx.stroke(); ctx.restore();
}
function sw(x, label, on, t, t0, t1, locked) {   // a labelled bar that shows a brain/muscle system state
  bar(x, on, locked ? C.ink : C.acc, t, t0, t1, 260);
}

// ───────────────────────── scene 1
function scene1(t) {
  cam.z = 1.0; cam.cx = -250; cam.gy = 840; groundLine(-1400, 1400); bed();
  const o = sleeper({ s: .8 * popS(t - .5), tilt: .0 }); if (o.s < .02) return; const g = rig(o); drawRig(g); zs(g, t, 1.4);
  line([-760, -52], [-420, -52], C.tint, 22);
  txt('t1', 'Giấc mơ\nvà tiềm thức', 124, 250, { t0: 1.0, t1: 5.5 }, t);
}

// ───────────────────────── scene 2: falling
function scene2(t) {
  cam.z = 1.0; cam.cx = 0; cam.gy = 840; groundLine(-1400, 1400); bed();
  const jolt = t > 14.5 ? Math.exp(-(t - 14.5) * 7) : 0, hop = jolt * Math.abs(Math.sin((t - 14.5) * 16));
  const o = sleeper({ y: -58 - 70 * hop, fl: [-.02 + .3 * jolt, .15 * jolt], fr: [.02 + .35 * jolt, .2 * jolt], hl: [.1 * jolt, .4 + .2 * jolt], hr: [.14 * jolt, .45 + .2 * jolt] });
  const g = rig(o); drawRig(g); if (t < 14.5) zs(g, t, 5.6);
  if (t > 14.5 && t < 15.6) for (let k = 0; k < 4; k++) { const a = -.5 + k * .35, p = g.footR; line([p[0] + Math.cos(a) * 40, p[1] - 40 + Math.sin(a) * 40], [p[0] + Math.cos(a) * 80, p[1] - 40 + Math.sin(a) * 80], C.acc, 5); }
  dreamBubble(g, t, 6.4, 15.0, (a) => {
    line([20, -640], [330, -640], C.ink, 8); line([20, -640], [20, -200], C.ink, 8);
    const T = ((t - 6.4) % 1.6) / 1.6; const fy = -640 + ss(T) * 520, fx = 330 + 30 * Math.sin(T * 6);
    const f = { x: fx, y: fy + 120, s: .3, rot: T * 5 - 1, hl: [-.3, .9], hr: [.3, .9], fl: [-.15, .25], fr: [.15, .3] }; drawRig(rig(f));
    for (let k = 0; k < 4; k++) line([fx - 30 + k * 20, fy - 60 - k * 12], [fx - 30 + k * 20, fy - 130 - k * 12], C.acc, 4);
  });
  // what the body is really doing: muscles relax, the brain misreads it as a fall
  const relax = ss(seg(t, 9.3, 11.0)); sw(760, 'CƠ BẮP', 1 - .85 * relax, t, 9.0, 17.5, true); sw(860, 'NÃO', 0.15 + .8 * ss(seg(t, 11.4, 13.4)), t, 9.0, 17.5, false);
  txt('m1', 'CƠ BẮP', SX(760) - 40, SY(0) + 40, { size: 18, weight: 500, tr: 2, color: C.mute, t0: 9.2, t1: 17.5 }, t);
  txt('m2', 'BÁO "NGÃ!"', SX(860) - 44, SY(0) + 40, { size: 18, weight: 500, tr: 2, color: C.mute, t0: 11.4, t1: 17.5 }, t);
  txt('t2', 'Mơ thấy rơi', 124, 190, { t0: 5.7, t1: 17.5 }, t);
  txt('t2b', 'GIẬT MÌNH KHI SẮP NGỦ', 124, 236, { size: 22, weight: 500, tr: 3, color: C.mute, t0: 9.2, t1: 17.5 }, t);
}

// ───────────────────────── scene 3: chased
function scene3(t) {
  cam.z = 1.0; cam.cx = 0; cam.gy = 840; groundLine(-1400, 1400); bed();
  const o = sleeper({ fl: [-.02 + .06 * Math.sin(t * 9), .06 * Math.max(0, Math.sin(t * 9))], fr: [.02 - .06 * Math.sin(t * 9), .06 * Math.max(0, -Math.sin(t * 9))] }); const g = rig(o); drawRig(g); zs(g, t, 17.6);
  dreamBubble(g, t, 18.0, 26.0, (a) => {
    const tt = t - 18.0; line([-100, -250], [800, -250], C.tint, 6);
    const rx = 130 + 40 * Math.sin(tt * .6), run = Math.sin(tt * 7);
    const f = { x: 420 + 20 * Math.sin(tt * .8), y: -250, s: .33, dir: 1, fl: [-.12 + .25 * run, Math.max(0, .12 * Math.cos(tt * 7))], fr: [.12 - .25 * run, Math.max(0, -.12 * Math.cos(tt * 7))], lean: .15, hl: [.2, .6], hr: [-.1, .5] };
    const grow = ss(seg(t, 22.6, 24.8)); const h = { x: 130 + 60 * Math.sin(tt * .5), y: -250, s: lerp(.35, .6, grow), dir: 1, col: C.mute, fl: [-.12 + .25 * Math.sin(tt * 7 + 1), Math.max(0, .12 * Math.cos(tt * 7 + 1))], fr: [.12 - .25 * Math.sin(tt * 7 + 1), 0], lean: .2, hl: [.3, .8], hr: [.34, .75] };
    drawRig(rig(h)); drawRig(rig(f));
  });
  // daytime worries fly into the dream and feed the chaser
  [['DEADLINE', 22.9], ['BÀI THI', 23.6], ['LỜI NÓI', 24.2]].forEach(([s, t0], k) => { const u = seg(t, t0, t0 + .9); if (u <= 0 || u >= 1) return; const x = lerp(-300, 220, eo(u)), y = lerp(-760 + k * 60, -420, eo(u)); const p = P([x, y]); ctx.save(); ctx.globalAlpha = 1 - u * u; ctx.fillStyle = C.paper; ctx.strokeStyle = C.acc; ctx.lineWidth = 4; rrect(p[0] - 80, p[1] - 28, 160, 56, 14); ctx.fill(); ctx.stroke(); ctx.fillStyle = C.ink; ctx.font = '600 22px BVP, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(s, p[0], p[1] + 8); ctx.restore(); });
  bar(790, lerp(.2, .88, ss(seg(t, 19.0, 21.5))), C.acc, t, 18.6, 26.5, 260);
  txt('m3', 'VÙNG SỢ HÃI', SX(790) - 56, SY(0) + 40, { size: 18, weight: 500, tr: 2, color: C.mute, t0: 18.8, t1: 26.5 }, t);
  txt('t3', 'Mơ bị rượt đuổi', 124, 190, { t0: 17.7, t1: 26.5 }, t);
}

// ───────────────────────── scene 4: sleep paralysis
function scene4(t) {
  cam.z = 1.0; cam.cx = -250; cam.gy = 840; groundLine(-1400, 1400); bed();
  const strive = ss(seg(t, 31.6, 32.2)) * Math.max(0, Math.sin(t * 3.2)) * .5;
  const o = sleeper({ s: .8, hr: [.02, .4 + .25 * strive], hl: [-.02, .4], fl: [-.02, .08 * strive], tilt: -.1 * strive }); const g = rig(o); drawRig(g);
  // awake brain
  const aw = ss(seg(t, 28.9, 29.6)); if (aw > 0) { ring(P(g.head), 70 * cam.z, aw, C.acc, 5); }
  // lock on the body
  const lk = popS(t - 30.2); if (lk > 0) { const p = P([g.hip[0] + 30, g.hip[1] - 70]); ctx.save(); ctx.scale(1, 1); ctx.translate(p[0], p[1]); ctx.scale(lk * cam.z, lk * cam.z); ctx.strokeStyle = C.ink; ctx.fillStyle = C.paper; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, -22, 22, Math.PI, 0); ctx.stroke(); rrect(-34, -22, 68, 52, 10); ctx.fill(); ctx.stroke(); ctx.fillStyle = C.acc; ctx.beginPath(); ctx.arc(0, 4, 7, 0, TAU); ctx.fill(); ctx.restore(); }
  bar(480, .95 * ss(seg(t, 28.8, 29.8)), C.acc, t, 28.6, 36.2, 260); bar(620, .9, C.ink, t, 30.0, 36.2, 260);
  txt('m4', 'NÃO: THỨC', SX(480) - 50, SY(0) + 40, { size: 18, weight: 500, tr: 2, color: C.mute, t0: 28.8, t1: 36.2 }, t);
  txt('m5', 'CƠ: BỊ KHÓA', SX(620) - 50, SY(0) + 40, { size: 18, weight: 500, tr: 2, color: C.mute, t0: 30.2, t1: 36.2 }, t);
  txt('t4', 'Bóng đè', 124, 190, { t0: 26.7, t1: 36.2 }, t);
  txt('t4b', 'TỈNH NHƯNG KHÔNG CỬ ĐỘNG ĐƯỢC', 124, 236, { size: 22, weight: 500, tr: 3, color: C.mute, t0: 30.0, t1: 36.2 }, t);
}

// ───────────────────────── scene 5: two systems out of step
function scene5(t) {
  cam.z = 1; cam.gy = 840;
  const wave = (y, ph, col, amp) => { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); for (let x = 300; x <= 1800; x += 8) { const u = (x - 300) / 1500; const v = Math.sin((x * .012) - t * 2.2 + ph) * amp * seg(t, 36.4, 37.4); x === 300 ? ctx.moveTo(x, y + v) : ctx.lineTo(x, y + v); } ctx.stroke(); ctx.restore(); };
  const lag = ss(seg(t, 37.6, 39.6)) * 1.9; wave(430, 0, C.ink, 70); wave(690, lag, C.acc, 70);
  txt('w1', 'THỨC', 124, 440, { size: 24, weight: 500, tr: 3, color: C.ink, t0: 36.5, t1: 41.6 }, t);
  txt('w2', 'NGỦ MƠ', 124, 700, { size: 24, weight: 500, tr: 3, color: C.acc, t0: 36.7, t1: 41.6 }, t);
  txt('t5', 'Hai hệ thống lệch nhịp', 124, 190, { t0: 36.3, t1: 41.6 }, t);
}

// ───────────────────────── scene 6: sleep well
function scene6(t) {
  cam.z = 1.0; cam.cx = -250; cam.gy = 840; groundLine(-1400, 1400); bed();
  const o = sleeper({ s: .8 * popS(t - 41.7), lean: 0 }); const g = rig(o); drawRig(g); zs(g, t, 42.4);
  const mp = P([420, -520]); ctx.save(); ctx.beginPath(); ctx.arc(mp[0], mp[1], 70, 0, TAU); ctx.fillStyle = C.tint; ctx.fill(); ctx.beginPath(); ctx.arc(mp[0] + 28, mp[1] - 10, 62, 0, TAU); ctx.fillStyle = C.paper; ctx.fill(); ctx.restore();
  ringsAt([g.head[0] + 120, g.head[1] - 20], t, 42.6, 3.2, 40, C.acc, 47.5);
  txt('t6', 'Ngủ đủ,\nngủ đều', 124, 190, { t0: 41.8, t1: 1e9 }, t);
}

// ───────────────────────── sound events
(function events() {
  ev(.5, 'pop', { i: 0 }); ev(1.4, 'bell', { i: 0 });
  ev(6.4, 'pop', { i: 3 }); ev(9.4, 'sweep', { d: 1.8 }); ev(12.0, 'ping', { i: 4 }); ev(14.5, 'thud'); ev(14.5, 'drum', { v: .8 });
  ev(18.0, 'pop', { i: 5 }); for (let k = 0; k < 28; k++) ev(18.2 + k * .28, 'step', { i: k }); [22.9, 23.6, 24.2].forEach(x => ev(x, 'whoosh')); ev(19.0, 'sweep', { d: 2.4 });
  ev(26.7, 'pop', { i: 2 }); ev(28.9, 'bell', { i: 1 }); ev(30.2, 'drop'); for (let k = 0; k < 4; k++) ev(31.7 + k * .98, 'tick', { i: k });
  ev(36.4, 'sweep', { d: 2.5 }); ev(41.7, 'pop', { i: 6 }); ev(42.6, 'bell', { i: 0 });
})();

function render(t) {
  TXT = []; cam = { cx: 0, z: 1, gy: 800, sx: 0, sy: 0 };
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(paper, 0, 0);
  if (t < 5.5) scene1(t); else if (t < 17.5) scene2(t); else if (t < 26.5) scene3(t); else if (t < 36.2) scene4(t); else if (t < 41.6) scene5(t); else scene6(t);
  subtitles(t);
}
window.render = render;
window.TEXTS = t => { render(t); return TXT; };
document.fonts.load('600 40px BVP').then(() => document.fonts.load('500 40px BVP')).then(() => { render(0); window.READY = true; });
