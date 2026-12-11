// Tâm lý học hành vi hằng ngày — Stick-figure Explainer. Everything is a pure function of time t.
import { clamp, lerp, seg, ss, eio, eo, back, monotone, mulberry, TAU } from '/core/lib.js';

const W = 1920, H = 1080;
const C = { paper: '#F3F0EA', ink: '#24242C', mute: '#9C978C', tint: '#E2DDD2', acc: '#EB4A2A' };
const cv = document.getElementById('c'); const ctx = cv.getContext('2d');
window.DUR = 43.0;
const LN = [
  ['Mỗi ngày, cơ thể bạn làm rất nhiều việc mà bạn không hề quyết định.', 0.8, 3.741],
  ['Rung chân khi ngồi? Đó thường là cách cơ thể xả bớt căng thẳng và sự buồn chán, để bạn tỉnh táo hơn.', 5.5, 6.735],
  ['Vừa bước qua cửa đã quên mình định làm gì? Qua ngưỡng cửa, não có xu hướng khép lại cảnh cũ, nên ý định bị rơi mất.', 13.2, 8.091],
  ['Bấm bút liên tục khi căng thẳng? Một nhịp lặp lại đều đặn giúp ta tự trấn an, và lấy lại cảm giác kiểm soát.', 22.2, 7.389],
  ['Những thói quen ấy không phải là lỗi. Chúng là cách cơ thể tự tìm lại cân bằng.', 30.5, 5.391],
  ['Chỉ cần nhận ra chúng, bạn đã hiểu mình hơn một chút.', 36.8, 3.008],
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
  const L2W = (lx, ly) => [o.x + H0 * (lx * dir * cr + ly * sr), o.y + H0 * (-ly * cr + lx * dir * sr)];
  const W2L = (X, Y) => { const dx = (X - o.x) / H0, dy = (Y - o.y) / H0; return [(dx * cr + dy * sr) * (dir || 1e-6), dx * sr - dy * cr]; };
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

// ───────────────────────── scene 1: the hook — three habits, one body
function scene1(t) {
  cam.z = K([[0, 1.0], [5.5, 1.08]])(t); cam.cx = 0; cam.gy = 830;
  groundLine(-1200, 1200);
  const u = popS(t - .4); const o = { x: 380, y: 0, s: 1.1 * u, lean: .03, tilt: Math.sin(t * 1.3) * .05 };
  const tap = Math.max(0, Math.sin(t * 8)) * .05; o.fr = [.14, tap]; o.fl = [-.1, 0];
  o.hl = [.02, .44]; o.hr = [.12 + .02 * Math.sin(t * 5), .53 + .02 * Math.cos(t * 5)];
  if (o.s < .02) return; const g = rig(o); drawRig(g);
  ringsAt(g.footR, t, 1.8, .8, 70, C.acc, 5.4); ringsAt(g.head, t, 2.8, .8, 90, C.acc, 5.4); ringsAt(g.handR, t, 3.6, .8, 70, C.acc, 5.4);
  txt('t1', 'Tâm lý học\nhành vi hằng ngày', 124, 270, { t0: 1.0, t1: 5.5 }, t);
  txt('t1b', 'NHỮNG THÓI QUEN VÔ THỨC', 124, 400, { size: 22, weight: 500, tr: 3, color: C.mute, t0: 1.5, t1: 5.5 }, t);
}

// ───────────────────────── scene 2: the jiggling leg releases tension
const F2 = 3.6;
function scene2(t) {
  cam.z = K([[5.5, 1.0], [13.2, 1.12]])(t); cam.cx = 120; cam.gy = 850; groundLine(-1300, 1300);
  chair(-100); desk(-100);
  const u = popS(t - 5.6); const sit = { x: -100, y: 0, s: u, drop: .22, lean: .1, fl: [.27, 0], tilt: .03 * Math.sin(t * .9) };
  const on = ss(seg(t, 5.9, 6.3)), jig = on * (.03 + .035 * (.5 + .5 * Math.sin(2 * Math.PI * F2 * t)));
  sit.fr = [.33, jig]; sit.hl = [.27, .575]; sit.hr = [.33, .575];
  if (sit.s < .02) return; const g = rig(sit); drawRig(g);
  const level = t < 7.6 ? lerp(.15, .92, ss(seg(t, 6.0, 7.4))) : lerp(.92, .34, ss(seg(t, 7.8, 11.2)));
  gauge(-640, level, t, 6.2, 13.1);
  txt('g1', 'CĂNG THẲNG', SX(-640) - 60, SY(0) + 46, { size: 22, weight: 500, tr: 3, color: C.mute, t0: 6.4, t1: 13.1 }, t);
  // each bounce sends a ripple across the floor
  if (t > 6.3 && t < 12.6) { const per = 1 / F2; for (let k = 0; k < 2; k++) { const ph = ((t - 6.3) / per + k * .5) % 1; const p = P([g.footR[0], 0]); ctx.save(); ctx.globalAlpha = (1 - ph) * .85 * on; ctx.strokeStyle = C.acc; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(p[0], p[1] + 14 * cam.z, (20 + ph * 220) * cam.z, (4 + ph * 22) * cam.z, 0, 0, TAU); ctx.stroke(); ctx.restore(); } }
  txt('t2', 'Rung chân', 124, 190, { t0: 5.7, t1: 13.1 }, t);
  txt('t2b', 'XẢ BỚT CĂNG THẲNG', 124, 236, { size: 22, weight: 500, tr: 3, color: C.mute, t0: 8.0, t1: 13.1 }, t);
}

// ───────────────────────── scene 3: the doorway effect
const WALK3 = K([[13.7, -420], [16.0, 430], [16.6, 690], [16.9, 690]]);
const DOOR = { x0: 330, x1: 530, top: -450, mid: 430 };
const TCROSS = 15.95, TFALL = 19.9, TSHUT = [17.7, 18.9];
function scene3(t) {
  cam.z = 1.0; cam.cx = lerp(0, 220, ss(seg(t, 13.5, 16.5))); cam.gy = 810; groundLine(-1400, 1400);
  // the doorway
  line([DOOR.x0, 0], [DOOR.x0, DOOR.top], C.mute, 8); line([DOOR.x1, 0], [DOOR.x1, DOOR.top], C.mute, 8); line([DOOR.x0 - 22, DOOR.top], [DOOR.x1 + 22, DOOR.top], C.mute, 8);
  const sh = ss(seg(t, ...TSHUT)); if (sh > 0) line([DOOR.x0 + 4, DOOR.top * (1 - sh)], [DOOR.x1 - 4, DOOR.top * (1 - sh)], C.acc, 6);
  const wx = WALK3(t), walking = t < 16.9 && t > 13.7;
  const o = { x: wx, y: 0, s: popS(t - 13.3), lean: .05 }; if (walking) walkFeet(wx * .05, o);
  const doing = ss(seg(t, 17.0, 17.4)); o.tilt = .14 * doing;
  if (t > 17.0) { o.hr = [.03 + .018 * Math.sin(t * 7), .88]; o.hl = [-.05, .46]; }
  if (o.s < .02) return; const g = rig(o); drawRig(g);
  // thought bubble with the intention (accent dot)
  const bx = g.head[0] + 70, by = g.head[1] - 150; const trailR = [[g.head[0] + 22, g.head[1] - 70, 7], [g.head[0] + 44, g.head[1] - 108, 11]];
  const showB = t > 13.6; if (showB) {
    ctx.save(); trailR.forEach(([x, y, r]) => { const p = P([x, y]); ctx.beginPath(); ctx.arc(p[0], p[1], r * cam.z, 0, TAU); ctx.fillStyle = C.paper; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 3.5; ctx.stroke(); });
    const p = P([bx, by]); ctx.beginPath(); ctx.arc(p[0], p[1], 52 * cam.z, 0, TAU); ctx.fillStyle = C.paper; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.stroke(); ctx.restore();
    if (t < TCROSS) dot(bx, by, 16 * cam.z, C.acc);
    else if (t > 17.0) { ctx.save(); ctx.font = '600 44px BVP, sans-serif'; ctx.fillStyle = C.ink; ctx.globalAlpha = seg(t, 17.0, 17.4); const p2 = P([bx, by]); ctx.textAlign = 'center'; ctx.fillText('?', p2[0], p2[1] + 15); ctx.restore(); }
  }
  // the intention stays behind in the old room, then drops
  if (t >= TCROSS) { const fall = ss(seg(t, TFALL, TFALL + .6)); const y = lerp(-330, -16, fall * fall) - (t > TFALL + .6 ? Math.abs(Math.sin((t - TFALL - .6) * 9)) * 22 * Math.exp(-(t - TFALL - .6) * 5) : 0);
    const col = mixHex(C.acc, C.mute, ss(seg(t, TFALL + .5, TFALL + 1.2))); dot(DOOR.mid - 60 + 0, y, 16 * cam.z, col); }
  txt('t3', 'Hiệu ứng\nngưỡng cửa', 124, 190, { t0: 15.4, t1: 22.0 }, t);
  txt('t3b', 'DOORWAY EFFECT', 124, 346, { size: 22, weight: 500, tr: 3, color: C.mute, t0: 15.8, t1: 22.0 }, t);
}

// ───────────────────────── scene 4: the pen clicks, the rhythm calms
const CLK = [22.8, 23.3, 23.5, 24.2, 24.35, 24.9, ...Array.from({ length: 10 }, (_, k) => 25.4 + .5 * k)];
function scene4(t) {
  cam.z = 1.12; cam.cx = 0; cam.gy = 850; groundLine(-1400, 1400);
  const o = { x: -150, y: 0, s: 1.2 * popS(t - 22.3), lean: .04, tilt: .04 * Math.sin(t * .8) };
  o.hl = [.1, .45]; o.hr = [.2, .64]; if (o.s < .02) return; const g = rig(o); drawRig(g);
  // pen (ink body, accent clicker) between the fingers; it dips on each click
  let dip = 0, since = 9; for (const c of CLK) if (t >= c && t - c < .35) { since = t - c; dip = 7 * Math.exp(-since * 18); }
  const hx = g.handR[0], hy = g.handR[1]; const pl = 92 * g.s;
  line([hx - 6, hy + 14], [hx + 10, hy - pl], C.ink, 7); line([hx + 10, hy - pl - 2 + dip], [hx + 12, hy - pl - 24 + dip], C.acc, 9);
  for (const c of CLK) if (t >= c && t - c < .5) { const ph = (t - c) / .5; ring(P([hx + 12, hy - pl - 20]), (10 + 50 * ph) * cam.z, 1 - ph); }
  const lvl = lerp(.92, .36, ss(seg(t, 25.2, 29.6))) + (t < 25.4 ? .05 * Math.sin(t * 9) : 0);
  gauge(-560, t < 22.7 ? .15 : lvl, t, 22.5, 30.4);
  txt('g4', 'CĂNG THẲNG', SX(-560) - 60, SY(0) + 46, { size: 22, weight: 500, tr: 3, color: C.mute, t0: 22.7, t1: 30.4 }, t);
  // the rhythm strip: where each click fell in time; irregular at first, then even
  const sy = 290; ctx.save(); ctx.strokeStyle = C.tint; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(780, sy); ctx.lineTo(1800, sy); ctx.stroke();
  ctx.fillStyle = C.acc; for (const c of CLK) if (t >= c) { ctx.beginPath(); ctx.arc(800 + (c - 22.8) * 138, sy, 11, 0, TAU); ctx.fill(); } ctx.restore();
  txt('t4', 'Bấm bút', 124, 190, { t0: 22.5, t1: 30.4 }, t);
  txt('t4b', 'NHỊP ĐỀU GIÚP TỰ TRẤN AN', 124, 236, { size: 22, weight: 500, tr: 3, color: C.mute, t0: 25.0, t1: 30.4 }, t);
  txt('t4c', 'NHỊP', 780, sy - 30, { size: 22, weight: 500, tr: 3, color: C.mute, t0: 23.0, t1: 30.4 }, t);
}

// ───────────────────────── scene 5: the three habits join hands
const XS5 = [-230, 0, 230], pop5 = [30.6, 30.9, 31.2], cl5 = [33.7, 33.95];
function scene5(t) {
  cam.z = 1.15; cam.cx = 0; cam.gy = 850; groundLine(-1400, 1400);
  const habit = 1 - seg(t, 33.4, 33.9);
  const gs = drawChain(t, {
    xs: XS5, pop: i => pop5[i], clasp: j => cl5[j], reach: (j, t) => seg(t, cl5[j] - .5, cl5[j]),
    opts: (i, t) => {
      const o = { hx: sway(t, i), s: .95 };
      if (i === 0) { o.fr = [.14, Math.max(0, Math.sin(t * 8)) * .05 * habit]; o.fl = [-.1, 0]; }
      if (i === 1) { o.tilt = Math.sin(t * 1.6) * .12 * habit; }
      if (i === 2) { o.hr = [.2, .62 + .02 * Math.sin(t * 9) * habit]; }
      return o;
    },
    run: t => seg(t, 34.3, 36.2),
  });
  const g2 = gs[2]; if (g2 && t < 36.0) { const hx = g2.handR[0], hy = g2.handR[1]; const dip = 6 * Math.max(0, Math.sin(t * 9)) * habit; line([hx, hy + 12], [hx + 8, hy - 70], C.ink, 6); line([hx + 8, hy - 72 + dip], [hx + 9, hy - 92 + dip], C.acc, 8); }
  txt('t5', 'Không phải lỗi', 124, 190, { t0: 30.5, t1: 33.6 }, t);
  txt('t5b', 'Tự cân bằng', 124, 190, { t0: 33.65, t1: 36.8 }, t);
}

// ───────────────────────── scene 6: noticing
function scene6(t) {
  cam.z = 1.15; cam.cx = 130; cam.gy = 850; groundLine(-1400, 1400);
  const o = { x: 260, y: 0, s: 1.15 * popS(t - 36.9), hx: sway(t, 1), tilt: Math.sin(t * .9) * .03, lean: .02 }; o.hl = [-.04, .46]; o.hr = [.05, .46];
  if (o.s < .02) return; const g = rig(o); drawRig(g);
  ringsAt(g.head, t, 37.4, 1.3, 110, C.acc, 43.0);
  txt('t6', 'Nhận ra,\nđể hiểu mình.', 124, 190, { t0: 37.2, t1: 1e9 }, t);
}

// ───────────────────────── sound events
(function events() {
  ev(.4, 'pop', { i: 0 }); [1.8, 2.8, 3.6].forEach((x, k) => ev(x, 'ping', { i: 3 + k * 2 }));
  ev(5.6, 'pop', { i: 2 }); for (let k = 0; k < 24; k++) { const x = 6.3 + k / F2; if (x < 12.6) ev(x, 'tick', { i: k }); }
  ev(7.4, 'sweep', { d: 1.4 }); ev(11.2, 'bell', { i: 0 });
  ev(13.3, 'pop', { i: 4 }); for (let k = 0; k < 14; k++) { const x = 13.9 + k * .34; if (x < 16.7) ev(x, 'step', { i: k }); }
  ev(TCROSS, 'whoosh'); ev(TSHUT[0], 'sweep', { d: 1.1 }); ev(TFALL + .6, 'drop'); ev(17.2, 'tap');
  ev(22.3, 'pop', { i: 6 }); CLK.forEach((x, k) => ev(x, 'click', { i: k })); ev(29.0, 'bell', { i: 1 });
  pop5.forEach((x, i) => ev(x, 'pop', { i: 8 + i })); cl5.forEach((x, i) => ev(x, 'clasp', { i: 5 + i })); ev(34.3, 'sweep', { d: 1.9 }); ev(34.3, 'bell', { i: 1 });
  ev(36.9, 'pop', { i: 12 }); [37.4, 38.7, 40.0].forEach((x, i) => ev(x, 'ping', { i: 4 + i }));
})();

// ───────────────────────── render
function render(t) {
  TXT = []; cam = { cx: 0, z: 1, gy: 800, sx: 0, sy: 0 };
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(paper, 0, 0);
  if (t < 5.5) scene1(t); else if (t < 13.2) scene2(t); else if (t < 22.2) scene3(t); else if (t < 30.5) scene4(t); else if (t < 36.8) scene5(t); else scene6(t);
  subtitles(t);
}
window.render = render;
window.TEXTS = t => { render(t); return TXT; };
document.fonts.load('600 40px BVP').then(() => document.fonts.load('500 40px BVP')).then(() => { render(0); window.READY = true; });
