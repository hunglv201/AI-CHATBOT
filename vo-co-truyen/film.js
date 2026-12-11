// Võ cổ truyền Việt Nam — Stick-figure Explainer. Everything is a pure function of time t.
import { clamp, lerp, seg, ss, eio, eo, back, monotone, mulberry, TAU } from '/core/lib.js';

const W = 1920, H = 1080;
const C = { paper: '#F3F0EA', ink: '#24242C', mute: '#9C978C', tint: '#E2DDD2', acc: '#EB4A2A' };
const cv = document.getElementById('c'); const ctx = cv.getContext('2d');
window.DUR = 50.5;

// ───────────────────────── timeline (seconds), from the real voice durations
const LN = [
  ['Võ cổ truyền Việt Nam là một sợi dây, nối bàn tay thầy với bàn tay trò, qua hàng trăm năm.', 0.8, 5.546],
  ['Từ sân đình đến chiến trường, người Việt học võ để giữ làng, giữ nước.', 7.3, 4.331],
  ['Bình Định được gọi là đất võ, nổi tiếng với những bài quyền, và đường roi dài.', 12.5, 4.684],
  ['Còn binh khí thì có mười tám loại, gọi là thập bát ban võ nghệ.', 18.0, 3.887],
  ['Tay không cũng có quyền cước: sức mạnh đi từ chân, qua hông, qua vai, đến nắm đấm.', 22.8, 5.67],
  ['Hội làng thì có đấu vật: hai người đối mặt, tiếng trống giục giã.', 29.4, 4.114],
  ['Nhưng võ không chỉ để thắng. Tôn sư trọng đạo, và nâng người yếu dậy, mới là võ đức.', 34.4, 6.658],
  ['Và hôm nay, sợi dây ấy vẫn chờ một bàn tay nữa.', 42.2, 3.26],
];
window.LINES = LN;
const S_CUT = [0, 7.3, 12.5, 18.0, 22.8, 29.4, 34.4, 42.2, 50.5];   // scene boundaries (cuts land on a voice line)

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

// ───────────────────────── scenes 1–3: the chain, the lift, the staff
const XS9 = Array.from({ length: 9 }, (_, i) => -760 + 190 * i);
const popT1 = [0.2, 0.5, ...Array.from({ length: 7 }, (_, k) => 1.8 + .3 * k)];
const claspT1 = i => i === 0 ? 1.3 : popT1[i + 1] + .5;
const tp = i => 7.5 + i * .19;                            // the ripple reaches person i
const RELEASE = 11.9;
const camA = { z: K([[0, 1.55], [1.4, 1.5], [5.0, .88], [7.3, .88], [9.5, .96], [11.8, .96], [13.4, 1.6], [17.6, 1.66]]),
  cx: K([[0, -665], [1.4, -665], [5.0, 0], [13.4, 0]]), gy: K([[0, 840], [5, 800], [11.8, 800], [13.4, 905], [17.6, 905]]) };
// staff (đường roi) for person 4
const STAFF_TH = K([[12.7, 1.5], [13.7, 1.5], [14.0, 1.8], [14.9, 1.8 - TAU], [15.5, 1.8 - TAU - .35], [16.2, .08], [17.6, .08]]);
function p4Opts(t) {
  const o = { lean: .1, drop: .03, fl: [-.13, 0], fr: [.13, 0] };
  if (t >= 12.6) {
    const th = STAFF_TH(t), lean = .1, drop = .03, hip = [0, .5 - drop], sh = [Math.sin(lean) * .3, hip[1] + Math.cos(lean) * .3];
    const c = [sh[0] + .09, sh[1] - .13]; o.stc = c; o.sth = th;
    o.hl = [c[0] - .11 * Math.cos(th), c[1] - .11 * Math.sin(th)]; o.hr = [c[0] + .11 * Math.cos(th), c[1] + .11 * Math.sin(th)];
    o.elUp = false;
  }
  return o;
}
function sceneChain(t) {
  cam.z = camA.z(t); cam.cx = camA.cx(t); cam.gy = camA.gy(t);
  const focus = seg(t, 11.8, 13.0);   // people other than #4 grey out while the camera pushes in
  groundLine(-1500, 1500);
  // ripple pulse on the ground (scene 2)
  const pf = lerp(XS9[0], XS9[8], eio(seg(t, 7.4, 9.2)));
  if (t > 7.4) { const q = P([XS9[0], 0]), r = P([pf, 0]); ctx.save(); ctx.strokeStyle = C.acc; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.globalAlpha = 1 - seg(t, 11.6, 12.2); ctx.beginPath(); ctx.moveTo(q[0], q[1] + 12 * cam.z); ctx.lineTo(r[0], r[1] + 12 * cam.z); ctx.stroke(); ctx.restore(); }
  XS9.forEach((x, i) => { const on = t > tp(i) && t < 12.2; dot(x, 12 + 0, 7 * cam.z + 1, on ? C.acc : C.tint); });
  const gs = drawChain(t, {
    xs: XS9, pop: i => popT1[i], clasp: claspT1,
    reach: (j, t) => {
      let u = seg(t, claspT1(j) - .5, claspT1(j)); if (j === 3 || j === 4) u *= 1 - seg(t, RELEASE + (j === 3 ? 0 : .12), RELEASE + (j === 3 ? .4 : .52));
      return t >= claspT1(j) - .5 ? Math.max(u, 0) : 0;
    },
    lift: (j, t) => { const a = tp(j) + .1, b = tp(j) + .55; return .2 * (seg(t, a, b) * (1 - seg(t, 11.0, 11.8))); },
    opts: (i, t) => {
      const o = { hx: sway(t, i), tilt: sway(t, i + 3, .02) }; const reacted = t > tp(i);
      if (reacted) { const u = seg(t, tp(i), tp(i) + .35) * (1 - seg(t, 10.9, 11.7)); o.drop = .02 * u; o.lean = .015 * u; }
      if (i === 4 && t >= 11.7) Object.assign(o, p4Opts(t));
      if (i !== 4) o.col = mixHex(C.ink, C.mute, focus);
      return o;
    },
    run: t => seg(t, 4.4, 6.4),
  });
  // staff and its accent trail
  const g4 = gs[4];
  if (g4 && t >= 12.6) {
    const stc = g4.o.stc, th = g4.o.sth, L = .64;
    const end = (tt, sgn) => { const gg = rig({ ...g4.o, ...p4Opts(tt) }); const th2 = STAFF_TH(tt), c = gg.o.stc; return gg.L2W(c[0] + sgn * L * Math.cos(th2), c[1] + sgn * L * Math.sin(th2)); };
    const trail = []; for (let k = 0; k <= 14; k++) trail.push(end(t - .4 + k * .4 / 14, 1));
    const spd = Math.abs(STAFF_TH(t) - STAFF_TH(t - .1));
    for (let k = 1; k < trail.length; k++) { const a = P(trail[k - 1]), b = P(trail[k]); ctx.save(); ctx.globalAlpha = clamp(spd * 2.2) * k / trail.length; ctx.strokeStyle = C.acc; ctx.lineWidth = 10 * Math.sqrt(k / trail.length); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.restore(); }
    const e1 = P(end(t, 1)), e2 = P(end(t, -1)); ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = g4.w * .95; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(e1[0], e1[1]); ctx.lineTo(e2[0], e2[1]); ctx.stroke(); ctx.restore();
    // re-draw hands on top
    ctx.save(); ctx.fillStyle = C.ink; for (const h of [g4.handL, g4.handR]) { const p = P(h); ctx.beginPath(); ctx.arc(p[0], p[1], g4.w * .55, 0, TAU); ctx.fill(); } ctx.restore();
  }
  // titles
  txt('t1', 'Võ cổ truyền\nViệt Nam', 124, 190, { t0: 3.9, t1: 7.3 }, t);
  txt('t2', 'Giữ làng,\ngiữ nước', 124, 190, { t0: 9.0, t1: 12.4 }, t);
  txt('t3', 'Bình Định', 124, 190, { t0: 12.9, t1: 17.9 }, t);
  txt('t3b', 'ĐẤT VÕ MIỀN TRUNG', 124, 236, { size: 22, weight: 500, tr: 3, color: C.mute, t0: 13.2, t1: 17.9 }, t);
}

// ───────────────────────── scene 4: eighteen weapons (screen space)
function weaponGlyph(k, x, y, sc, col, w) {
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = w / sc; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const L = (a, b, c, d) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); };
  if (k === 0) { L(0, -58, 0, 38); L(-16, 38, 16, 38); L(0, 38, 0, 58); ctx.beginPath(); ctx.arc(0, 62, 4, 0, TAU); ctx.fill(); }   // kiếm
  if (k === 1) { ctx.beginPath(); ctx.moveTo(-6, 58); ctx.quadraticCurveTo(-6, -50, 22, -58); ctx.quadraticCurveTo(14, -20, 6, 36); ctx.closePath(); ctx.stroke(); L(-8, 44, 8, 40); L(-2, 40, -4, 62); }   // đao
  if (k === 2) { L(0, -64, 0, 64); L(-9, -64, 9, -64); L(-9, 64, 9, 64); }   // côn
  if (k === 3) { L(0, -30, 0, 66); ctx.beginPath(); ctx.moveTo(0, -66); ctx.quadraticCurveTo(14, -48, 0, -28); ctx.quadraticCurveTo(-14, -48, 0, -66); ctx.stroke(); }   // thương
  if (k === 4) { L(-6, -56, -6, 66); ctx.beginPath(); ctx.moveTo(-6, -56); ctx.quadraticCurveTo(34, -52, 28, -20); ctx.quadraticCurveTo(10, -26, -6, -24); ctx.stroke(); }   // phủ / rìu
  if (k === 5) { L(-22, -52, 22, 52); L(22, -52, -22, 52); L(-30, 36, -14, 52); L(30, 36, 14, 52); }   // song kiếm
  ctx.restore();
}
function sceneWeapons(t) {
  const t0 = 18.0, cols = 6, cw = 168, ch = 190, gx = 800, gy0 = 270; let count = 0;
  for (let i = 0; i < 18; i++) {
    const ti = t0 + .35 + i * .15, u = popS(t - ti); if (u <= 0) continue; count++;
    const cx = gx + (i % cols) * cw + cw / 2, cy = gy0 + Math.floor(i / cols) * ch + ch / 2;
    weaponGlyph((i + Math.floor(i / 6) * 2) % 6, cx, cy, u * 1.12, i === 17 ? C.acc : C.ink, 7);
  }
  const shown = Math.min(18, count);
  ctx.save(); ctx.font = '600 230px BVP, sans-serif'; ctx.letterSpacing = '-6px'; ctx.fillStyle = C.acc; ctx.globalAlpha = seg(t, t0 + .1, t0 + .4);
  ctx.fillText(String(Math.max(shown, 1)), 124, 520); ctx.restore();
  txt('w1', 'loại binh khí', 124, 590, { size: 52, t0: t0 + .5 }, t);
  txt('w2', 'THẬP BÁT BAN VÕ NGHỆ', 124, 640, { size: 22, weight: 500, tr: 3, color: C.mute, t0: t0 + .8 }, t);
  if (t > t0 + .3 && count < 18) {}
  TXT.push({ id: 'cnt', text: '18', x0: 124, y0: 330, x1: 400, y1: 520, pass: true });
}

// ───────────────────────── scene 5: the force runs through the body
const A5 = { foot: [24.5, 25.5], hip: [25.9, 26.5], sh: [26.8, 27.4], fist: [27.6, 28.3] };
function figure5(t) {
  const s = 1.35;
  const kick = ss(seg(t, 23.35, 23.65)) * (1 - ss(seg(t, 23.9, 24.25)));       // a quick front kick on "quyền cước"
  const uF = ss(seg(t, ...A5.foot)), uH = ss(seg(t, ...A5.hip)), uS = ss(seg(t, ...A5.sh)), uP = ss(seg(t, ...A5.fist));
  const rel = ss(seg(t, 28.7, 29.3));
  const m = (a, b, u) => lerp(a, b, u);
  const o = { x: -60, y: 0, s, dir: 1 };
  o.drop = .1 + .02 * Math.sin(t * 2) * (1 - uF) - .02 * uH;
  o.hx = m(0, .09, uH) * (1 - rel);
  o.lean = m(.05, .3, uS) * (1 - rel) + .03 * (1 - uF) * Math.sin(t * 1.7);
  o.fl = [m(-.2, -.24, uF), 0];
  o.fr = [m(.2, .3, uF), 0];
  if (kick > 0) o.fr = [.2 + .24 * kick, .4 * kick];
  if (kick > 0) o.drop = .06;
  const hip = [o.hx, .5 - o.drop], sh = [hip[0] + Math.sin(o.lean) * .3, hip[1] + Math.cos(o.lean) * .3], a0 = [hip[0] + (sh[0] - hip[0]) * .92, hip[1] + (sh[1] - hip[1]) * .92];
  o.hl = [a0[0] + .12, a0[1] - .1]; o.hr = [m(a0[0] + .10, a0[0] + .29, uP), m(a0[1] - .13, a0[1] - .01, uP)];
  return o;
}
function scene5(t) {
  cam.z = 1.32; cam.cx = K([[22.8, 0], [28, 70], [29.4, 70]])(t); cam.gy = 930;
  groundLine(-1600, 1600);
  const u = popS(t - 22.9); const o = figure5(t); o.s *= u; if (o.s < .02) return;
  const g = rig(o); drawRig(g);
  // accent: the path of force, foot → hip → shoulder → hand
  const pts = [...qpts(g.legL, 8, true), ...qpts(g.spine, 10), ...qpts(g.armR, 10)];
  const f = ss(seg(t, 24.5, 28.4)) * (1 - ss(seg(t, 28.8, 29.3)));
  polyStroke(pts, f, C.acc, g.w + 1.5);
  const fs = (id, s, p, t0, dx, dy) => txt(id, s, SX(p[0]) + dx, SY(p[1]) + dy, { size: 22, weight: 500, tr: 3, color: C.ink, t0, t1: 29.4 }, t);
  fs('l-c', 'CHÂN', g.footL, 24.5, -150, 8); fs('l-h', 'HÔNG', g.hip, 26.0, -140, 8); fs('l-v', 'VAI', g.sh, 26.8, -110, -12); fs('l-d', 'ĐẤM', g.handR, 27.0, 24, -22);
  txt('t5', 'Quyền cước', 124, 190, { t0: 23.0, t1: 29.3 }, t);
  txt('t5b', 'LỰC ĐI TỪ CHÂN ĐẾN TAY', 124, 236, { size: 22, weight: 500, tr: 3, color: C.mute, t0: 24.2, t1: 29.3 }, t);
}

// ───────────────────────── scene 6: đấu vật
function scene6(t) {
  cam.z = 1.12; cam.cx = 40; cam.gy = 820;
  const shake = t > 32.9 && t < 33.5 ? Math.sin((t - 32.9) * 70) * 5 * Math.exp(-(t - 32.9) * 7) : 0; cam.sy = shake;
  groundLine(-1700, 1700);
  const s = 1.05;
  const appr = ss(seg(t, 29.9, 30.9)), grip = ss(seg(t, 31.9, 32.35));
  let ax = lerp(-300, -105, appr), bx = lerp(300, 105, appr);
  const push = ss(seg(t, 32.5, 32.75));     // A drives forward
  ax += 40 * push;
  const A = { x: ax, y: 0, s: s * popS(t - 29.5), dir: 1, drop: .09 + .02 * Math.sin(t * 3) * (1 - grip), lean: lerp(.08, .38, grip) + .1 * push };
  A.fl = [-.2, 0]; A.fr = [lerp(.15, .26, push) , 0];
  const fall = K([[32.4, 0], [32.55, -.1], [32.8, .9], [32.98, 1.62], [33.12, 1.50], [33.3, 1.57]]);
  const lift = K([[32.4, 0], [32.7, -30], [32.98, 0]]);
  const B = { x: bx - (t > 32.5 ? 28 * ss(seg(t, 32.5, 33.0)) : 0), y: (lift(t) - 26 * ss(seg(t, 32.8, 33.0))) * (t > 32.4 ? 1 : 0), s: s * popS(t - 29.55), dir: -1, rot: t > 32.4 ? fall(t) : 0,
    drop: (.09 + .02 * Math.sin(t * 3 + 1) * (1 - grip)) * (1 - ss(seg(t, 32.5, 32.8))), lean: lerp(.08, .3, grip) * (1 - ss(seg(t, 32.5, 32.7))) };
  B.fl = t > 32.6 ? [-.02, 0] : [-.2, 0]; B.fr = t > 32.6 ? [.02, 0] : [.17, 0];
  // hands: before the grip, guard; during grip, hands on the other's shoulders
  const gA = rig(A), gB = rig(B);
  if (t < 31.0 && gA.s) { A.hl = [gA.local.sh[0] + .08, gA.local.sh[1] - .04]; A.hr = [gA.local.sh[0] + .17, gA.local.sh[1] - .09]; B.hl = A.hl; B.hr = A.hr; }
  else if (t < 32.45) {
    const u = ss(seg(t, 31.0, 31.9)); const shA = gA.sh, shB = gB.sh;
    const wa = gA.W2L(shB[0], shB[1]); const wb = gB.W2L(shA[0], shA[1]);
    const hang = [gA.local.arm0[0] + .17, gA.local.arm0[1] - .09];
    A.hr = [lerp(hang[0], wa[0], u), lerp(hang[1], wa[1], u)]; B.hr = [lerp(hang[0], wb[0], u), lerp(hang[1], wb[1], u)];
    A.hl = [gA.local.sh[0] + .08, gA.local.sh[1] - .04]; B.hl = [gB.local.sh[0] + .08, gB.local.sh[1] - .04];
  } else { A.hr = [gA.local.arm0[0] + .26, gA.local.arm0[1] - .06]; A.hl = [gA.local.arm0[0] + .12, gA.local.arm0[1] - .1]; B.hl = [gB.local.arm0[0] - .1, gB.local.arm0[1] + .15]; B.hr = [gB.local.arm0[0] + .1, gB.local.arm0[1] + .2]; }
  if (A.s > .02) drawRig(rig(A)); if (B.s > .02) drawRig(rig(B));
  // drum rings: accent pulses on the ground at each beat (a sound you can see)
  const beats = [32.6, 32.95, 33.15, 33.3];
  beats.forEach((b, k) => { const dt = t - b; if (dt > 0 && dt < .7) { const r = (10 + dt * 160) * cam.z, a = 1 - dt / .7; const p = P([bx + 300, 0]); ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = C.acc; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(p[0] + 150, p[1] + 30, r * 1.5, r * .35, 0, 0, TAU); ctx.stroke(); ctx.restore(); } });
  txt('t6', 'Đấu vật', 124, 190, { t0: 29.7, t1: 34.3 }, t);
  txt('t6b', 'HỘI LÀNG', 124, 236, { size: 22, weight: 500, tr: 3, color: C.mute, t0: 30.0, t1: 34.3 }, t);
}

// ───────────────────────── scene 7: võ đức
function scene7(t) {
  cam.z = 1.12; cam.cx = 30; cam.gy = 830; cam.sy = 0;
  groundLine(-1700, 1700);
  const dirA = (() => { const u = seg(t, 38.35, 38.6); return -Math.cos(Math.PI * u); })();     // −1 → +1 through a flat turn
  const s = 1.0;
  // teacher
  const T = { x: -470, y: 0, s: 1.25 * popS(t - 36.35), dir: 1, drop: .02, lean: -.04 + sway(t, 5, .02), hl: [.12, .52], hr: [.12, .5], col: C.ink };
  T.hl = [.1, .5]; T.hr = [.14, .5];
  // student A bows on "Tôn sư trọng đạo"
  const bow = ss(seg(t, 37.3, 37.85)) * (1 - ss(seg(t, 38.0, 38.45)));
  const A = { x: -160, y: 0, s: s * popS(t - 34.5), dir: t < 38.35 ? -1 : dirA, lean: -.05 + 0 };
  if (t < 38.35) { A.dir = -1; A.lean = .12 + .8 * bow; A.drop = .04 + .03 * bow; A.hl = undefined; }
  // B: lying, then pulled up
  const riseT = [38.9, 39.9];
  const rise = ss(seg(t, ...riseT));
  const B = { x: 140, y: -24 * (1 - rise), s: s * popS(t - 34.5), dir: -1, rot: lerp(1.5, 0, rise), drop: 0, lean: 0 };
  B.fl = [-.02, 0]; B.fr = [.02, 0];
  // A reaches, then they clasp (accent hose) and lift
  const gA0 = rig(A);
  const reach = ss(seg(t, 38.55, 38.95));
  if (t >= 38.35) {
    A.dir = dirA; A.lean = .12; A.hl = [gA0.local.arm0[0] - .04, gA0.local.arm0[1] - .25];
  }
  const gB0 = rig(B);
  let cl = null;
  if (t >= 38.55) {
    const pt = [(gA0.arm0[0] + gB0.arm0[0]) / 2, (gA0.arm0[1] + gB0.arm0[1]) / 2 + 30 - 60 * rise - 70 * ss(seg(t, 39.8, 40.3))];
    A.cl = { R: { pt, tan: [1, 0], side: -1, u: reach } }; B.cl = { L: { pt, tan: [1, 0], side: 1, u: reach } };
  }
  const gT = T.s > .02 ? rig(T) : null, gA = A.s > .02 ? rig(A) : null, gB = B.s > .02 ? rig(B) : null;
  [gT, gA, gB].forEach(g => g && drawRig(g));
  if (gA && gB && reach >= 1 && gA.armR.w && gB.armL.w) { const pts = [...qpts(gA.armR, 10), ...qpts(gB.armL, 10, true)]; polyStroke(pts, ss(seg(t, 40.2, 41.0)), C.acc, gA.w + 1.5); }
  txt('t7', 'Võ đức', 124, 190, { t0: 39.6, t1: 42.2 }, t);
  txt('t7a', 'TÔN SƯ TRỌNG ĐẠO', 124, 236, { size: 22, weight: 500, tr: 3, color: C.mute, t0: 37.3, t1: 42.0 }, t);
}

// ───────────────────────── scene 8: the line goes on
const N8 = 15, XS8 = Array.from({ length: N8 }, (_, i) => -1330 + 190 * i);
const pop8 = i => 42.3 + .17 * Math.abs(i - 7);
const cl8 = j => Math.max(pop8(j), pop8(j + 1)) + .3;
const CHILD = { x: K([[43.4, 2000], [45.0, 1520], [45.4, 1520]]), t0: 43.4 };
function scene8(t) {
  cam.z = K([[42.2, .98], [43.6, .9], [45.4, .6], [50.5, .58]])(t); cam.cx = 0; cam.gy = K([[42.2, 800], [45.4, 760]])(t);
  groundLine(-2600, 2600);
  const joined = seg(t, 45.0, 45.4);
  const gs = drawChain(t, {
    xs: XS8, pop: pop8, clasp: cl8, reach: (j, t) => t >= cl8(j) - .5 ? seg(t, cl8(j) - .5, cl8(j)) : 0,
    opts: (i, t) => {
      const o = { hx: sway(t, i), tilt: sway(t, i + 3, .02) };
      if (i === N8 - 1) { const u = seg(t, 43.5, 44.4); o.hr = [.36 * u + .06 * (1 - u), .50 - .02 * u]; o.elUp = false; }
      return o;
    },
    run: t => seg(t, 45.6, 47.6),
  });
  // the open end: a pulsing accent dot at the fingertip until the child takes it
  const gl = gs[N8 - 1];
  if (gl && t > 43.6 && t < 45.3) { const p = gl.handR; const r = (9 + 4 * Math.sin(t * 7)) * (1 - ss(seg(t, 45.0, 45.3))); if (r > 0) dot(p[0], p[1], r * cam.z + 3, C.acc); }
  // child walks in
  if (t > CHILD.t0) {
    const cx = CHILD.x(t), walking = t < 45.0; const ph = t * 7;
    const c = { x: cx, y: 0, s: .5 * popS(t - CHILD.t0 + .3), dir: -1, hx: 0 };
    if (walking) { c.fl = [-.09 + .12 * Math.sin(ph), Math.max(0, .06 * Math.cos(ph))]; c.fr = [.09 - .12 * Math.sin(ph), Math.max(0, -.06 * Math.cos(ph))]; c.drop = .01 * Math.abs(Math.sin(ph)); }
    if (gl && joined > 0) { const pt = gl.handR.slice(); c.cl = { L: { pt, tan: [1, 0], side: 1, u: joined } }; }
    else if (gl) { c.hl = [-.10, .6]; }
    const gc = rig(c); drawRig(gc); gs.push(gc);
    if (gl && joined >= 1 && gl.armR) {
      // the run continues through the child
    }
  }
  txt('t8', 'Võ cổ truyền\nViệt Nam', 124, 190, { t0: 46.6, t1: 1e9 }, t);
}

// ───────────────────────── sound events
(function events() {
  popT1.forEach((p, i) => ev(p, 'pop', { i }));
  for (let i = 0; i < 8; i++) ev(claspT1(i), 'clasp', { i, pitch: i });
  ev(4.4, 'sweep', { d: 2.0 });
  for (let i = 0; i < 9; i++) ev(tp(i), 'ping', { i });
  ev(7.4, 'sweep', { d: 1.8 });
  ev(11.9, 'drop'); ev(12.0, 'drop'); ev(12.12, 'drop');
  ev(12.7, 'pop', { i: 20 });
  [14.0, 14.45, 14.85, 15.3, 16.1].forEach(x => ev(x, 'whoosh'));
  ev(16.25, 'tap');
  for (let i = 0; i < 18; i++) ev(18.35 + i * .15, 'marimba', { i });
  ev(23.45, 'whoosh'); ev(23.9, 'tap');
  [['foot', 24.5], ['hip', 26.0], ['sh', 26.83], ['fist', 27.65]].forEach(([n, x], k) => ev(x, 'ping', { i: 4 + k }));
  ev(28.3, 'tap'); ev(28.3, 'drum', { v: .8 });
  ev(29.5, 'pop', { i: 30 }); ev(29.55, 'pop', { i: 31 });
  ev(31.9, 'clasp', { i: 5 }); ev(32.4, 'whoosh');
  [32.6, 32.95, 33.15, 33.3].forEach((x, k) => ev(x, 'drum', { v: k === 1 ? 1.2 : .9 }));
  ev(32.98, 'thud');
  ev(34.5, 'pop', { i: 40 }); ev(36.35, 'pop', { i: 41 });
  ev(37.5, 'cloth'); ev(38.05, 'cloth');
  ev(38.95, 'clasp', { i: 6 }); ev(39.3, 'cloth');
  ev(40.2, 'sweep', { d: .9 }); ev(40.2, 'bell', { i: 0 });
  XS8.forEach((x, i) => ev(pop8(i), 'pop', { i: 50 + i })); for (let j = 0; j < N8 - 1; j++) ev(cl8(j), 'clasp', { i: j % 8 });
  ev(45.35, 'clasp', { i: 7 }); ev(45.6, 'sweep', { d: 2.0 }); ev(45.6, 'bell', { i: 1 });
})();

// ───────────────────────── render
function render(t) {
  TXT = []; cam = { cx: 0, z: 1, gy: 800, sx: 0, sy: 0 };
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(paper, 0, 0);
  if (t < 18.0) sceneChain(t); else if (t < 22.8) sceneWeapons(t); else if (t < 29.4) scene5(t); else if (t < 34.4) scene6(t); else if (t < 42.2) scene7(t); else scene8(t);
  subtitles(t);
}
window.render = render;
window.TEXTS = t => { render(t); return TXT; };
document.fonts.load('600 40px BVP').then(() => document.fonts.load('500 40px BVP')).then(() => { render(0); window.READY = true; });
