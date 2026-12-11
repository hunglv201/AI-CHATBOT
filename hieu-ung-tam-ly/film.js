// Hiệu ứng tâm lý nổi tiếng — Stick-figure Explainer. Everything is a pure function of time t.
import { clamp, lerp, seg, ss, eio, eo, back, monotone, mulberry, TAU } from '/core/lib.js';

const W = 1920, H = 1080;
const C = { paper: '#F3F0EA', ink: '#24242C', mute: '#9C978C', tint: '#E2DDD2', acc: '#EB4A2A' };
const cv = document.getElementById('c'); const ctx = cv.getContext('2d');
window.DUR = 42.0;
const LN = [
  ['Có những hiệu ứng tâm lý nổi tiếng đến mức, ai cũng từng là nhân vật chính của một trong số đó.', 0.8, 4.964],
  ['Hiệu ứng đám đông: một người ngước nhìn trời, thế là cả phố ngước theo, dù chẳng ai biết trên đó có gì.', 6.7, 6.326],
  ['Hiệu ứng Dunning-Kruger: người mới học một buổi thường tự tin nhất, còn người giỏi thật lại hay nghi ngờ mình.', 14.0, 5.959],
  ['Hội chứng kẻ mạo danh: được khen, được thăng chức, nhưng vẫn lo mình chỉ may mắn, và sắp bị phát hiện.', 20.9, 6.541],
  ['Nghe quen không? Rất nhiều người, kể cả người giỏi, từng như vậy.', 28.4, 5.014],
  ['Biết tên chúng rồi, lần sau gặp lại chính mình, ta cười nhẹ hơn một chút.', 34.3, 4.326],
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

// ───────────────────────── scene 1: everyone has a starring role
function scene1(t) {
  cam.z = 1.0; cam.cx = -380; cam.gy = 830; groundLine(-1300, 1300);
  const xs = [-80, 140, 360];
  const A = { x: xs[0], s: .95 * popS(t - .5), tilt: -.5 * ss(seg(t, 1.5, 2.0)), lean: -.05 };
  const B = { x: xs[1], s: .95 * popS(t - .8), lean: -.13, accent: true, hl: [-.16, .42], hr: [.16, .42] };
  const Cc = { x: xs[2], s: .95 * popS(t - 1.1), lean: .26, hl: [-.12, .45], hr: [-.1, .5] };
  [A, B, Cc].forEach(o => { if (o.s > .02) drawRig(rig(o)); });
  txt('t1', 'Hiệu ứng\ntâm lý nổi tiếng', 124, 250, { t0: 1.0, t1: 6.6 }, t);
  txt('t1b', 'AI CŨNG TỪNG LÀ NHÂN VẬT CHÍNH', 124, 380, { size: 22, weight: 500, tr: 3, color: C.mute, t0: 1.6, t1: 6.6 }, t);
}

// ───────────────────────── scene 2: the crowd looks up
const SKY = [0, -640], CROWD = [[0, 7.6], [-230, 9.5], [230, 9.8], [-460, 10.1], [460, 10.4], [-690, 10.7], [690, 11.0]];
function scene2(t) {
  cam.z = K([[6.7, .96], [13.0, .72]])(t); cam.cx = 0; cam.gy = 820; groundLine(-1800, 1800);
  const gs = CROWD.map(([x, tp], i) => { const o = { x, y: 0, s: popS(t - tp), lean: .02 + sway(t, i, .01) }; const up = ss(seg(t, tp + (i ? .3 : .5), tp + (i ? .7 : 1.0))); o.tilt = -.55 * up; o.up = up; o.hx = sway(t, i);
    o.hl = [-.06, .46]; o.hr = [.06, .46]; return o.s > .02 ? rig(o) : null; });
  // sight lines to the same empty spot
  gs.forEach((g, i) => { if (!g) return; const u = g.o.up; if (u <= 0) return; ctx.save(); ctx.globalAlpha = .75 * u; line(g.head, [lerp(g.head[0], SKY[0], u), lerp(g.head[1] - 40, SKY[1], u)], C.acc, 3); ctx.restore(); });
  gs.forEach(g => g && drawRig(g));
  const qa = seg(t, 9.0, 9.6); ctx.save(); ctx.globalAlpha = qa; ctx.font = '600 150px BVP, sans-serif'; ctx.fillStyle = C.mute; ctx.textAlign = 'center'; const sp = P(SKY); ctx.fillText('?', sp[0], sp[1] + 50); ctx.restore();
  txt('t2', 'Hiệu ứng\nđám đông', 124, 190, { t0: 7.0, t1: 14.0 }, t);
  txt('t2b', 'CẢ PHỐ NGƯỚC NHÌN THEO', 124, 346, { size: 22, weight: 500, tr: 3, color: C.mute, t0: 9.6, t1: 14.0 }, t);
}

// ───────────────────────── scene 3: Dunning–Kruger
function scene3(t) {
  cam.z = 1.0; cam.cx = -50; cam.gy = 830; groundLine(-1400, 1400);
  const nov = { x: -430, s: .8 * popS(t - 14.2), lean: -.12, hl: [-.13, .43], hr: [.13, .43], tilt: -.03 + .02 * Math.sin(t * 2) };
  const exp = { x: 300, s: 1.2 * popS(t - 14.4), lean: .12, hl: [.08, .5], hr: [.07, .84], tilt: .05 * Math.sin(t * 1.4) };
  if (nov.s < .02) return; const gn = rig(nov), ge = rig(exp); drawRig(gn); drawRig(ge);
  bubble(gn, 70, '!', C.acc, 90, t, 15.6); bubble(ge, 38, '?', C.ink, 52, t, 18.0);
  if (t > 18.0) { const dy = (Math.sin(t * 4) * .5 + .5) * 12; dot(ge.head[0] + 46, ge.head[1] + 6 + dy, 6 * cam.z + 1, C.acc); }
  // two bars each: confidence (accent) and skill (ink)
  const fn = ss(seg(t, 15.8, 17.4)), fe = ss(seg(t, 18.2, 19.6));
  bar(-310, .92 * fn, C.acc, t, 15.4, 20.9); bar(-190, .14 * fn + .02, C.ink, t, 15.4, 20.9);
  bar(470, .42 * fe, C.acc, t, 15.4, 20.9); bar(590, .9 * fe, C.ink, t, 15.4, 20.9);
  const lab = (id, s, x, t0) => txt(id, s, SX(x) - 34, SY(0) + 40, { size: 18, weight: 500, tr: 2, color: C.mute, t0, t1: 20.9 }, t);
  lab('b1', 'TỰ TIN', -310, 15.6); lab('b2', 'KỸ NĂNG', -190, 15.6); lab('b3', 'TỰ TIN', 470, 18.2); lab('b4', 'KỸ NĂNG', 590, 18.2);
  txt('t3', 'Dunning-Kruger', 124, 190, { t0: 14.2, t1: 20.9 }, t);
  txt('t3b', 'NGƯỜI MỚI THƯỜNG TỰ TIN HƠN', 124, 236, { size: 22, weight: 500, tr: 3, color: C.mute, t0: 14.8, t1: 20.9 }, t);
}

// ───────────────────────── scene 4: impostor syndrome
function scene4(t) {
  cam.z = 1.0; cam.cx = 0; cam.gy = 850; groundLine(-1400, 1400);
  // podium
  const bx0 = -140, bx1 = 140, top = -150; line([bx0, 0], [bx0, top], C.mute, 7); line([bx1, 0], [bx1, top], C.mute, 7); line([bx0 - 8, top], [bx1 + 8, top], C.mute, 7);
  const tl = t > 21.5 ? 1 : 0;
  // applauding people
  const clap = (x, tp) => { const o = { x, s: .85 * popS(t - tp), dir: x < 0 ? 1 : -1 }; const c = .5 + .5 * Math.sin(t * 8); o.hl = [.13 - .09 * c, .6]; o.hr = [.13 + .02 + .09 * c, .6]; if (o.s > .02) drawRig(rig(o)); };
  clap(-380, 21.4); clap(380, 21.6);
  // the star
  const lower = ss(seg(t, 24.2, 24.7)), hide = ss(seg(t, 26.3, 26.8));
  const o = { x: 0, y: top, s: popS(t - 21.1), dir: 1, lean: lerp(-.05, .16, lower) + .06 * hide, tilt: lower * .16 * Math.sin(t * 2.6) };
  o.hr = [lerp(.18, -.1, lower), lerp(.95, .5, lower)]; o.hl = [-.12, .46]; if (hide > 0) { o.hr = [lerp(-.1, .02, hide), lerp(.5, .92, hide)]; o.hl = [lerp(-.12, -.02, hide), lerp(.46, .93, hide)]; }
  if (o.s < .02) return; const g = rig(o);
  if (lower > .5) cup(P([g.hip[0] - 24 * g.s, g.hip[1] - 30 * g.s]), .8 * cam.z, C.mute);   // hidden behind the back
  drawRig(g);
  if (lower < .5) cup(P([g.handR[0], g.handR[1] - 6]), (1 - lower) * cam.z, C.acc);
  if (t > 22.0 && t < 23.8) { for (let k = 0; k < 16; k++) { const tt = t - 22.0 - k * .05; if (tt < 0) continue; const x = -330 + hashU(k) * 660, y = -500 + tt * 330 + hashU(k + 9) * 60; if (y < 0) dot(x, y, 4 * cam.z, k % 2 ? C.mute : C.tint); } }
  if (lower > .6) { const dy = (Math.sin(t * 4) * .5 + .5) * 14; dot(g.head[0] + 44 * g.s, g.head[1] + 4 + dy, 6 * cam.z + 1, C.acc); }
  // the magnifying glass arrives
  if (t > 26.0) { const e = ss(seg(t, 26.0, 26.9)); const mx = lerp(950, 330, e), my = -430 + Math.sin(t * 3) * 8; const p = P([mx, my]), r = 92 * cam.z;
    ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p[0] + r * .72, p[1] + r * .72); ctx.lineTo(p[0] + r * 1.55, p[1] + r * 1.55); ctx.lineWidth = 12; ctx.stroke();
    ctx.strokeStyle = C.acc; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(p[0], p[1], r * .74, Math.PI * 1.1, Math.PI * 1.45); ctx.stroke(); ctx.restore(); }
  txt('t4', 'Hội chứng\nkẻ mạo danh', 124, 190, { t0: 21.1, t1: 28.4 }, t);
  txt('t4b', 'IMPOSTOR SYNDROME', 124, 346, { size: 22, weight: 500, tr: 3, color: C.mute, t0: 21.6, t1: 28.4 }, t);
  txt('t4c', 'CHỈ LÀ MAY MẮN THÔI?', 124, 400, { size: 22, weight: 500, tr: 3, color: C.ink, t0: 24.6, t1: 28.4 }, t);
}
const hashU = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ───────────────────────── scene 5: all three join hands
const XS5 = [-230, 0, 230], pop5 = [28.5, 28.8, 29.1], cl5 = [30.4, 30.65];
function scene5(t) {
  cam.z = 1.15; cam.cx = 0; cam.gy = 850; groundLine(-1400, 1400);
  const gs = drawChain(t, {
    xs: XS5, pop: i => pop5[i], clasp: j => cl5[j], reach: (j, t) => seg(t, cl5[j] - .5, cl5[j]),
    opts: (i, t) => { const o = { hx: sway(t, i), s: .95 }; if (i === 0) o.tilt = -.5; if (i === 1) { o.lean = -.1; o.accent = true; } if (i === 2) o.lean = .2; return o; },
    run: t => seg(t, 31.4, 33.6),
  });
  txt('t5', 'Ai cũng\ntừng như vậy', 124, 190, { t0: 28.7, t1: 34.3 }, t);
}

// ───────────────────────── scene 6: meeting yourself
function scene6(t) {
  cam.z = 1.15; cam.cx = 0; cam.gy = 850; groundLine(-1400, 1400);
  const wave = ss(seg(t, 35.6, 36.0)); const w = Math.sin(t * 6) * .05 * wave;
  const me = { x: -170, s: 1.1 * popS(t - 34.5), dir: 1, hx: sway(t, 1), tilt: .03 * Math.sin(t * 1.1) }; me.hl = [-.06, .46]; me.hr = [.2 + w, .9 + w * 2];
  const sh = { x: 170, s: 1.1 * popS(t - 34.7), dir: -1, col: C.mute, hx: sway(t, 4), tilt: .03 * Math.sin(t * 1.1 + 1) }; sh.hl = [-.06, .46]; sh.hr = [.2 - w, .9 - w * 2];
  if (me.s < .02) return; const g1 = rig(me), g2 = rig(sh); drawRig(g1); drawRig(g2);
  ringsAt([0, -400], t, 36.0, 1.4, 90, C.acc, 42.0);
  txt('t6', 'Cười nhẹ\nvới chính mình', 124, 190, { t0: 35.0, t1: 1e9 }, t);
}

// ───────────────────────── sound events
(function events() {
  [.5, .8, 1.1].forEach((x, i) => ev(x, 'pop', { i })); ev(1.7, 'ping', { i: 4 });
  CROWD.forEach(([x, tp], i) => { ev(tp, 'pop', { i: i + 3 }); ev(tp + .55, 'ping', { i: 3 + i }); });
  ev(14.2, 'pop', { i: 2 }); ev(14.4, 'pop', { i: 4 }); ev(15.6, 'bell', { i: 0 }); ev(15.8, 'sweep', { d: 1.6 }); ev(18.0, 'ping', { i: 1 }); ev(18.2, 'sweep', { d: 1.4 });
  ev(21.1, 'pop', { i: 5 }); for (let k = 0; k < 7; k++) ev(21.6 + k * .39, 'tap'); ev(22.0, 'bell', { i: 1 });
  ev(24.4, 'drop'); ev(26.0, 'whoosh'); ev(26.9, 'tick', { i: 0 });
  pop5.forEach((x, i) => ev(x, 'pop', { i: 7 + i })); cl5.forEach((x, i) => ev(x, 'clasp', { i: 5 + i })); ev(31.4, 'sweep', { d: 2.2 }); ev(31.4, 'bell', { i: 1 });
  ev(34.5, 'pop', { i: 11 }); ev(34.7, 'pop', { i: 12 }); [36.0, 37.2, 38.4].forEach((x, i) => ev(x, 'ping', { i: 4 + i }));
})();

// ───────────────────────── render
function render(t) {
  TXT = []; cam = { cx: 0, z: 1, gy: 800, sx: 0, sy: 0 };
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(paper, 0, 0);
  if (t < 6.7) scene1(t); else if (t < 14.0) scene2(t); else if (t < 20.9) scene3(t); else if (t < 28.4) scene4(t); else if (t < 34.3) scene5(t); else scene6(t);
  subtitles(t);
}
window.render = render;
window.TEXTS = t => { render(t); return TXT; };
document.fonts.load('600 40px BVP').then(() => document.fonts.load('500 40px BVP')).then(() => { render(0); window.READY = true; });
