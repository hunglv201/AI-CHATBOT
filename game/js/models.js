import * as THREE from 'three';
import { Kit, makeSolid } from './kit.js';
import { BEASTS, SLOTS } from './logic.js';

const C = { red: '#d42f1c', dred: '#8f1a12', gold: '#f0b030', dgold: '#a8741c', steel: '#cfd3d6', dark: '#2b2a33', joint: '#55545e', cream: '#fff0cf',
  slate: '#46546e', dslate: '#2b3448', horn: '#e6c88c', teal: '#23aaa0', dteal: '#11665f', white: '#f5f1e4', orange: '#f28a1a', stripe: '#33211a',
  green: '#5b9a3f', dgreen: '#2f5a2a', shell: '#8a6a2c', bronze: '#b98a3c', dbronze: '#6d4c1d', eye: '#8dfff0', hot: '#ffcf4a' };
const H = Math.PI / 2;

// ---- Đầu linh thú, mặt hướng +z, rộng khoảng 1 đơn vị; dùng chung cho dạng thú và bộ phận robot ----
const headRong = (k, skin = C.red, trim = C.gold) => {
  k.box(skin, 0.95, 0.7, 0.9, { z: -0.1 }).box(skin, 0.62, 0.34, 0.95, { y: 0.02, z: 0.7 }).box(trim, 0.66, 0.14, 0.8, { y: -0.34, z: 0.55, rx: 0.16 });
  k.sph(C.gold, 0.15, { x: 0.2, y: 0.2, z: 1.12 }).sph(C.gold, 0.15, { x: -0.2, y: 0.2, z: 1.12 });
  for (const s of [1, -1]) {
    k.box(C.hot, 0.1, 0.16, 0.26, { x: s * 0.44, y: 0.16, z: 0.3, glow: 1 }).box(C.gold, 0.16, 0.12, 0.5, { x: s * 0.4, y: 0.34, z: 0.25, rx: -0.3 });
    k.cyl(C.gold, 0.05, 0.1, 0.9, 5, { x: s * 0.32, y: 0.7, z: -0.35, rx: -0.6, rz: -s * 0.25 }).cyl(C.gold, 0.03, 0.06, 0.45, 5, { x: s * 0.52, y: 0.95, z: -0.4, rz: -s * 0.9 });
    k.cyl(C.gold, 0.02, 0.05, 1.1, 4, { x: s * 0.5, y: -0.05, z: 0.95, rx: -1.1, rz: -s * 0.8 }).cone(C.cream, 0.06, 0.24, 4, { x: s * 0.22, y: -0.22, z: 1.05, rx: Math.PI });
    k.cone(C.hot, 0.2, 0.8, 4, { x: s * 0.5, y: 0.1, z: -0.65, rx: -H, rz: s * 0.5 });
  }
  k.cone(C.hot, 0.24, 0.9, 4, { y: 0.35, z: -0.75, rx: -1.9 });
};
const headTrau = (k) => {
  k.box(C.slate, 0.9, 0.78, 0.85, {}).box(C.dslate, 0.66, 0.52, 0.6, { y: -0.16, z: 0.6 }).box(C.steel, 0.5, 0.2, 0.12, { y: -0.2, z: 0.93 }).tor(C.gold, 0.16, 0.035, Math.PI * 2, { y: -0.34, z: 0.95 });
  k.box(C.gold, 0.34, 0.4, 0.1, { y: 0.16, z: 0.44 });
  for (const s of [1, -1]) {
    k.box('#ff8a3c', 0.16, 0.1, 0.08, { x: s * 0.3, y: 0.1, z: 0.44, glow: 1 });
    k.cyl(C.horn, 0.14, 0.19, 0.6, 6, { x: s * 0.68, y: 0.38, rz: -s * 1.3 }).cyl(C.horn, 0.09, 0.14, 0.55, 6, { x: s * 1.05, y: 0.62, z: 0.08, rz: -s * 0.5 }).cone(C.cream, 0.09, 0.5, 6, { x: s * 1.07, y: 1.08, z: 0.14, rz: s * 0.3, rx: 0.2 });
    k.box(C.dslate, 0.34, 0.12, 0.2, { x: s * 0.6, y: 0.05, z: -0.1, rz: -s * 0.3 });
  }
};
const headLac = (k) => {
  k.box(C.teal, 0.55, 0.6, 0.7, {}).cone(C.gold, 0.2, 1.5, 4, { z: 1.05, y: -0.06, rx: H }).box(C.white, 0.57, 0.16, 0.5, { y: -0.14, z: 0.1 });
  for (const s of [1, -1]) k.sph(C.hot, 0.1, { x: s * 0.28, y: 0.12, z: 0.15, glow: 1 }, 8);
  k.box(C.gold, 0.1, 0.16, 1.1, { y: 0.46, z: -0.45, rx: 0.5 }).box(C.teal, 0.1, 0.12, 1, { y: 0.28, z: -0.6, rx: 0.25 }).box(C.white, 0.1, 0.1, 0.9, { y: 0.1, z: -0.7 });
};
const headHo = (k) => {
  k.box(C.orange, 1, 0.8, 0.8, {}).box(C.white, 0.62, 0.4, 0.4, { y: -0.16, z: 0.5 }).box(C.stripe, 0.24, 0.14, 0.1, { y: 0.02, z: 0.72 }).box(C.white, 0.5, 0.14, 0.34, { y: -0.44, z: 0.42 });
  for (const s of [1, -1]) {
    k.box('#c8ff5a', 0.2, 0.11, 0.06, { x: s * 0.27, y: 0.14, z: 0.42, rz: s * 0.25, glow: 1 }).cone(C.orange, 0.2, 0.36, 4, { x: s * 0.36, y: 0.52, ry: 0.78 });
    k.cone(C.cream, 0.06, 0.26, 4, { x: s * 0.2, y: -0.4, z: 0.66, rx: Math.PI });
    for (let i = 0; i < 3; i++) k.box(C.stripe, 0.3, 0.07, 0.3, { x: s * 0.42, y: 0.28 - i * 0.22, z: -0.1, rz: -s * 0.25 });
  }
  for (let i = 0; i < 3; i++) k.box(C.stripe, 0.4 - i * 0.08, 0.06, 0.1, { y: 0.41, z: 0.25 - i * 0.22 });
};
const headRua = (k) => {
  k.box(C.green, 0.72, 0.56, 0.85, {}).box(C.dgreen, 0.5, 0.18, 0.6, { y: -0.3, z: 0.12 }).box(C.gold, 0.4, 0.1, 0.5, { y: 0.32, z: 0.05 });
  for (const s of [1, -1]) k.box(C.hot, 0.07, 0.14, 0.2, { x: s * 0.35, y: 0.1, z: 0.2, glow: 1 });
};
const shell = (k) => {
  k.sph(C.shell, 1, { sy: 0.72 }, 8).cyl(C.gold, 1.06, 1.12, 0.18, 8, { y: -0.05 });
  k.cyl(C.dgreen, 0.36, 0.44, 0.16, 6, { y: 0.7 });
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; k.at({ ry: a }, (q) => q.cyl(C.dgreen, 0.26, 0.32, 0.14, 6, { y: 0.45, z: 0.68, rx: 0.85 })); }
};
const star = (k, c, r, t, n = 14) => { for (let i = 0; i < n; i++) k.at({ rz: i * Math.PI * 2 / n }, (q) => q.cone(c, r * 0.16, r * 0.62, 3, { y: r * 0.58, sz: t })); k.cyl(c, r * 0.3, r * 0.3, 0.12, 14, { rx: H }); };
export const HEAD = { rong: headRong, trau: headTrau, lac: headLac, ho: headHo, rua: headRua };

const part = (mat, parent, o, fn) => { const k = new Kit(); fn(k); const g = k.build(mat); g.position.set(o.x || 0, o.y || 0, o.z || 0); parent.add(g); return g; };

// ---- Dạng linh thú (dài khoảng 4 đơn vị) ----
export function makeBeast(id) {
  const root = new THREE.Group(), mat = makeSolid(), legs = [], body = new THREE.Group(); root.add(body);
  const rig = { id, root, body, mat, legs, wings: [], segs: [], phase: 0 };
  const quad = (c1, c2, w, h, l, hy) => {
    for (const [x, z, p] of [[1, 1, 0], [-1, 1, 1], [1, -1, 1], [-1, -1, 0]]) { const g = part(mat, body, { x: x * w * 0.5, y: hy, z: z * l * 0.36 }, (k) => k.box(c1, 0.48, hy * 0.62, 0.56, { y: -hy * 0.25 }).box(c2, 0.4, hy * 0.5, 0.44, { y: -hy * 0.68 }).box(C.dark, 0.5, 0.2, 0.66, { y: -hy + 0.1, z: 0.06 })); legs.push([g, p]); }
  };
  if (id === 'rong') {
    for (let i = 0; i < 8; i++) rig.segs.push(part(mat, body, { z: 0.6 - i * 0.56, y: 1.7 }, (k) => { const s = 1 - i * 0.085; k.at({ s }, (q) => { q.box(C.red, 0.86, 0.8, 0.66, {}).box(C.gold, 0.6, 0.16, 0.6, { y: -0.4 }).cone(C.hot, 0.16, 0.5, 4, { y: 0.56, rx: -0.5 }); if (i === 1 || i === 4) for (const e of [1, -1]) q.cyl(C.dred, 0.1, 0.14, 0.7, 5, { x: e * 0.5, y: -0.5, rz: e * 0.5 }).cone(C.gold, 0.16, 0.3, 4, { x: e * 0.68, y: -0.92, rx: Math.PI }); if (i === 7) q.cone(C.hot, 0.3, 1.1, 4, { z: -0.7, rx: -H }); }); }));
    rig.head = part(mat, body, { y: 2, z: 1.3 }, headRong);
  } else if (id === 'trau') {
    quad(C.slate, C.dslate, 1.4, 1.1, 3, 1.4);
    part(mat, body, { y: 1.9 }, (k) => k.box(C.slate, 1.7, 1.4, 2.9, {}).box(C.dslate, 1.5, 0.8, 1.2, { y: 0.55, z: 0.75 }).box(C.gold, 1.76, 0.2, 1.9, { y: 0.1, z: -0.3 }).box(C.steel, 0.9, 0.3, 1.5, { y: 0.78, z: -0.5 }).cyl(C.dslate, 0.05, 0.1, 1.2, 5, { y: 0.1, z: -1.7, rx: 0.5 }));
    rig.head = part(mat, body, { y: 2.15, z: 1.85 }, (k) => k.at({ s: 1.15 }, headTrau));
  } else if (id === 'ho') {
    quad(C.orange, C.white, 1.1, 1, 3, 1.3);
    part(mat, body, { y: 1.65 }, (k) => { k.box(C.orange, 1.2, 1, 2.9, {}).box(C.white, 0.8, 0.3, 2.4, { y: -0.46 }); for (let i = 0; i < 5; i++) k.box(C.stripe, 1.26, 0.7, 0.14, { y: 0.2, z: -1.1 + i * 0.55 }); });
    rig.tail = part(mat, body, { y: 1.9, z: -1.4 }, (k) => k.cyl(C.orange, 0.1, 0.13, 1.1, 6, { y: 0.35, z: -0.4, rx: -0.8 }).cyl(C.stripe, 0.07, 0.1, 0.6, 6, { y: 0.95, z: -0.72, rx: -0.2 }));
    rig.head = part(mat, body, { y: 2.1, z: 1.7 }, headHo);
  } else if (id === 'rua') {
    quad(C.green, C.dgreen, 1.9, 1, 2.4, 0.8);
    part(mat, body, { y: 1.1 }, (k) => k.at({ s: 1.5, sy: 0.9 }, shell).box(C.green, 2, 0.5, 2.3, { y: -0.2 }));
    rig.head = part(mat, body, { y: 1.15, z: 1.75 }, headRua);
  } else {
    part(mat, body, { y: 2.6 }, (k) => { k.box(C.teal, 0.8, 0.75, 1.9, {}).box(C.white, 0.6, 0.25, 1.5, { y: -0.35 }); for (const e of [-1, 0, 1]) k.box(e ? C.teal : C.gold, 0.18, 0.08, 1.9, { x: e * 0.26, z: -1.7, y: 0.05, ry: e * 0.2 }); });
    for (const s of [1, -1]) rig.wings.push([part(mat, body, { x: s * 0.4, y: 2.75 }, (k) => { k.box(C.teal, 1.5, 0.12, 1.1, { x: s * 0.75 }); for (let i = 0; i < 4; i++) k.box(i % 2 ? C.white : C.dteal, 1.1, 0.08, 0.26, { x: s * 1.9, z: 0.35 - i * 0.28, ry: s * (0.1 + i * 0.12) }); }), s]);
    rig.head = part(mat, body, { y: 2.95, z: 1.25 }, headLac);
  }
  return rig;
}
export function poseBeast(r, b, t, dt) {
  r.phase += (b.speed || 0) * dt * 0.95;
  const amp = Math.min(1, (b.speed || 0) / 9), atk = b.atkT > 0 ? Math.sin(Math.min(1, b.atkT / 0.34) * Math.PI) : 0;
  for (const [g, p] of r.legs) g.rotation.x = Math.sin(r.phase + p * Math.PI) * 0.75 * amp;
  r.body.position.y = Math.abs(Math.sin(r.phase)) * 0.14 * amp + (r.id === 'lac' ? Math.sin(t * 3) * 0.18 : r.id === 'rong' ? Math.sin(t * 2) * 0.15 + 0.1 : 0);
  r.body.position.z = atk * 0.9; r.body.rotation.x = b.dash ? 0.16 : atk * 0.12;
  r.head.rotation.x = -atk * 0.4 + Math.sin(t * 1.7) * 0.05;
  r.segs.forEach((g, i) => { g.position.x = Math.sin(t * 4 - i * 0.75) * 0.1 * i * 0.9; g.position.y = 1.7 + Math.cos(t * 3 - i * 0.7) * 0.06 * i; g.rotation.y = Math.cos(t * 4 - i * 0.75) * 0.25; });
  for (const [g, s] of r.wings) g.rotation.z = s * Math.sin(t * (b.speed > 2 ? 13 : 7)) * 0.5;
  if (r.tail) r.tail.rotation.y = Math.sin(t * 3) * 0.4;
  const down = b.down > 0;
  r.body.rotation.z += ((down ? 1.3 : 0) - r.body.rotation.z) * Math.min(1, dt * 8);
  r.mat.emissive.setRGB(b.hurtT > 0 ? 0.7 : 0, b.shieldT > 0 ? 0.25 : 0, 0);
}

// ---- Robot: cao khoảng 20 đơn vị, mặt hướng +z, tay phải ở -x ----
export function makeRobot() {
  const root = new THREE.Group(), mat = makeSolid(), hips = new THREE.Group(), torso = new THREE.Group(), R = { root, mat, hips, torso, limb: {}, phase: 0, p: {} };
  root.add(hips); hips.position.y = 9.4; hips.add(torso);
  R.pelvis = part(mat, hips, {}, (k) => k.box(C.dark, 3.6, 1.5, 2.2, { y: -0.2 }).box(C.gold, 4.3, 0.7, 2.5, { y: 0.55 }).taper(C.red, 2, 1.1, 2, { y: -0.9, z: 1.05, sz: 0.35 }).at({ y: 0.55, z: 1.35, s: 0.55 }, (q) => star(q, C.hot, 1, 0.4)));
  R.chest = part(mat, torso, {}, (k) => {
    k.box(C.joint, 2.9, 1.6, 2, { y: 1.5 }).box(C.red, 6.1, 4, 3.4, { y: 4.1, b: 0.55 }).box(C.dred, 4.2, 1.1, 3, { y: 1.9, b: 0.3 });
    for (const s of [1, -1]) k.box(C.gold, 0.5, 3.4, 0.5, { x: s * 2.5, y: 4.1, z: 1.65, rz: s * 0.2 }).box(C.gold, 2, 0.5, 3.6, { x: s * 2.2, y: 6.05, rz: -s * 0.12 }).cone(C.hot, 0.6, 3.2, 4, { x: s * 1.6, y: 5, z: -2.3, rx: -0.9, rz: -s * 0.35 });
    k.box(C.dred, 3.6, 3, 0.5, { y: 4.1, z: 1.65, b: 0.2 }).at({ y: 3.9, z: 2, s: 2.1 }, (q) => headRong(q, C.gold, C.cream));
    for (let i = 0; i < 4; i++) k.cone(C.gold, 0.4, 1.2, 4, { y: 2 + i * 1.3, z: -2.1, rx: -1.2 });
  });
  R.head = part(mat, torso, { y: 7.1 }, (k) => {
    k.cyl(C.joint, 0.6, 0.7, 0.8, 8, { y: -0.5 }).box(C.red, 1.7, 1.7, 1.8, { y: 0.5, b: 0.32 }).box(C.steel, 1.1, 0.95, 0.5, { y: 0.15, z: 0.8, b: 0.16 }).box(C.gold, 1.9, 0.34, 2, { y: 1, b: 0.1 });
    k.box(C.eye, 0.46, 0.17, 0.14, { x: 0.33, y: 0.58, z: 0.98, rz: 0.2, glow: 1 }).box(C.eye, 0.46, 0.17, 0.14, { x: -0.33, y: 0.58, z: 0.98, rz: -0.2, glow: 1 }).box(C.dred, 0.5, 0.1, 0.1, { y: -0.08, z: 1.06 });
    k.at({ y: 1.25, z: 1.02, s: 0.42 }, (q) => star(q, C.hot, 1, 0.5)).cone(C.red, 0.3, 1.6, 4, { y: 1.7, z: -0.3, rx: -0.5 });
    for (const s of [1, -1]) k.cyl(C.gold, 0.1, 0.2, 2, 6, { x: s * 0.95, y: 1.9, rz: -s * 0.4, rx: -0.2 }).cyl(C.gold, 0.06, 0.12, 1.1, 6, { x: s * 1.7, y: 2.1, rz: -s * 1.05 }).box(C.gold, 0.3, 1, 1, { x: s * 0.95, y: 0.35 });
  });
  const limb = (slot, parent, x, y, len, native, drum) => {
    const a = new THREE.Group(), b = new THREE.Group(); a.position.set(x, y, 0); parent.add(a); a.add(b); b.position.y = -len;
    const mk = (d) => [part(mat, a, {}, d[0]), part(mat, b, {}, d[1])];
    R.limb[slot] = { a, b, base: a.position.clone(), native: mk(native), drum: mk(drum) };
  };
  const drumArm = [(k) => k.box(C.dbronze, 2.3, 1.7, 2.3, { y: 0.1 }).cyl(C.joint, 0.7, 0.7, 2.6, 8, { y: -1.7 }), (k) => k.cyl(C.bronze, 1.5, 1.1, 2.6, 14, { y: -1.7 }).cyl(C.dbronze, 1.65, 1.65, 0.4, 14, { y: -0.4 }).at({ y: -3.1, rx: H, s: 1.45 }, (q) => star(q, C.hot, 1, 0.4)).cyl(C.bronze, 1.7, 1.4, 0.5, 14, { y: -2.9 })];
  const drumLeg = [(k) => k.cyl(C.joint, 0.8, 0.8, 3, 8, { y: -1.6 }).box(C.dbronze, 2, 2.2, 2.2, { y: -1.8 }), (k) => k.cyl(C.bronze, 1.1, 1.5, 3, 14, { y: -1.9 }).cyl(C.dbronze, 1.7, 1.7, 0.5, 14, { y: -0.5 }).cyl(C.bronze, 1.9, 2.1, 1, 14, { y: -4.1 }).at({ y: -1.9, z: 1.4, s: 0.9 }, (q) => star(q, C.hot, 1, 0.4))];
  limb('tayPhai', torso, -4.3, 5.1, 3.5, [
    (k) => k.box(C.slate, 3, 2.3, 3.2, { x: -0.3, y: 0.35, b: 0.5 }).box(C.gold, 3.1, 0.4, 3.3, { x: -0.3, y: -0.5 }).cone(C.horn, 0.5, 1.8, 6, { x: -1.3, y: 1.9, rz: 0.5 }).cyl(C.joint, 0.75, 0.75, 2.6, 8, { y: -2 }),
    (k) => k.sph(C.joint, 0.95).box(C.slate, 2.3, 3, 2.5, { y: -1.8, b: 0.4 }).box(C.steel, 1.2, 2.2, 0.4, { y: -1.7, z: 1.3 }).at({ y: -4, rx: H, s: 1.75 }, headTrau)], drumArm);
  limb('tayTrai', torso, 4.3, 5.1, 3.5, [
    (k) => k.box(C.teal, 2.7, 1.9, 2.9, { x: 0.25, y: 0.35, b: 0.45 }).box(C.white, 2.8, 0.4, 3, { x: 0.25, y: -0.4 }).box(C.gold, 0.3, 2.4, 1, { x: 1.4, y: 1.3, rz: -0.5 }).cyl(C.joint, 0.7, 0.7, 2.6, 8, { y: -2 }),
    (k) => { k.sph(C.joint, 0.9).box(C.teal, 1.9, 2.8, 2, { y: -1.7, b: 0.35 }).at({ y: -3.7, rx: H, s: 1.5 }, headLac); for (let i = 0; i < 5; i++) k.box(i % 2 ? C.white : C.dteal, 0.22, 4.4 - i * 0.45, 0.85, { x: 1.35 + i * 0.16, y: -0.9 + i * 0.35, z: 1.3 - i * 0.72, rz: 0.14, rx: -0.12 * (i - 2) }); }], drumArm);
  limb('chanPhai', hips, -1.95, -0.7, 4, [
    (k) => { k.cyl(C.joint, 0.8, 0.8, 1.6, 8, { y: -0.3 }).box(C.orange, 2.1, 3.1, 2.4, { y: -2, b: 0.35 }); for (let i = 0; i < 3; i++) k.box(C.stripe, 2.16, 0.24, 1.6, { y: -1.1 - i * 0.8, z: -0.3, rx: 0.2 }); },
    (k) => { k.sph(C.joint, 0.95).box(C.orange, 2.4, 3.3, 2.7, { y: -1.9, b: 0.4 }).box(C.white, 1.3, 2.3, 0.5, { y: -1.7, z: 1.4 }); for (let i = 0; i < 3; i++) k.box(C.stripe, 2.48, 0.26, 1.7, { y: -1 - i * 0.85, z: -0.4, rx: 0.2 }); k.box(C.dark, 2.3, 0.5, 3.6, { y: -4.45, z: 0.3 }).at({ y: -3.7, z: 0.9, s: 1.75 }, headHo); }], drumLeg);
  limb('chanTrai', hips, 1.95, -0.7, 4, [
    (k) => k.cyl(C.joint, 0.8, 0.8, 1.6, 8, { y: -0.3 }).box(C.green, 2.2, 3.1, 2.5, { y: -2, b: 0.35 }).box(C.gold, 2.3, 0.4, 2.6, { y: -2.9 }),
    (k) => k.sph(C.joint, 0.95).box(C.dgreen, 2.4, 3.4, 2.6, { y: -1.9, b: 0.4 }).at({ y: -1.5, z: 1.2, rx: H, s: 1.45 }, shell).box(C.dark, 2.5, 0.5, 3.7, { y: -4.45, z: 0.3 }).at({ y: -3.8, z: 1.1, s: 1.8 }, headRua)], drumLeg);
  // Kiếm Thuận Thiên, chỉ hiện khi kết liễu
  R.sword = part(mat, R.limb.tayPhai.b, { y: -4.6 }, (k) => k.at({ rx: Math.PI }, (q) => q.cyl(C.dred, 0.3, 0.3, 3, 8, {}).box(C.gold, 3.4, 0.6, 0.9, { y: 1.7 }).box(C.cream, 1.1, 12, 0.25, { y: 8, glow: 1 }).taper('#8dfff0', 0.02, 1.1, 2, { y: 15, sz: 0.25, glow: 1 }).box('#8dfff0', 0.3, 11, 0.4, { y: 7.6, glow: 1 })));
  R.sword.visible = false;
  R.shield = new THREE.Mesh(new THREE.IcosahedronGeometry(12.5, 1), new THREE.MeshBasicMaterial({ color: '#9be36b', wireframe: true, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
  R.shield.position.y = 10; R.shield.visible = false; root.add(R.shield);
  return R;
}
export function setSlots(R, slots) {
  for (const s of SLOTS) { if (s === 'than') continue; const L = R.limb[s], id = slots[s]; for (const g of L.native) g.visible = !!id && id !== 'trong'; for (const g of L.drum) g.visible = id === 'trong'; }
}
const REST = { ty: 0, tx: 0, y: 0, rx: 0, ra: -0.15, rz: -0.2, re: -0.45, la: -0.15, lz: 0.2, le: -0.45, rh: 0, rk: 0, lh: 0, lk: 0, hz: 0 };
export function poseRobot(R, r, mode, t, dt, onStep) {
  const P = { ...REST }, v = Math.hypot(r.vx, r.vz), f = Math.sin(r.yaw) * r.vx + Math.cos(r.yaw) * r.vz;
  const amp = Math.min(1, v / 12);
  if (mode === 'fight') {
    const old = Math.sin(R.phase); R.phase += Math.sign(f || 1) * Math.min(v, 18) * dt * 0.42;
    const s = Math.sin(R.phase), c = Math.cos(R.phase);
    if (amp > 0.3 && old * s < 0) onStep?.();
    P.rh = -s * 0.62 * amp; P.lh = s * 0.62 * amp; P.rk = Math.max(0, c) * 0.85 * amp + 0.12; P.lk = Math.max(0, -c) * 0.85 * amp + 0.12;
    P.ra += s * 0.4 * amp; P.la -= s * 0.4 * amp; P.ty = s * 0.12 * amp; P.tx = 0.06 + amp * 0.06; P.y = -Math.abs(s) * 0.35 * amp + Math.sin(t * 1.8) * 0.08;
    P.rh -= 0.12; P.lh -= 0.06;
    if (r.guarding) Object.assign(P, { ra: -1.25, la: -1.25, rz: 0.55, lz: -0.55, re: -1.5, le: -1.5, tx: 0.14, y: -0.5, rk: 0.4, lk: 0.4, rh: -0.3, lh: -0.25 });
    if (r.atkT > 0) {
      const dur = r.combo === 2 ? 0.62 : 0.46, q = 1 - r.atkT / dur, wind = q < 0.4, hit = !wind;
      if (r.combo === 0) Object.assign(P, { ty: wind ? -0.75 : 0.75, ra: wind ? 0.5 : -1.6, re: wind ? -1.9 : -0.05, rz: 0 });
      if (r.combo === 1) Object.assign(P, { ty: wind ? 0.75 : -0.75, la: wind ? 0.5 : -1.6, le: wind ? -1.9 : -0.05, lz: 0 });
      if (r.combo === 2) Object.assign(P, { tx: wind ? -0.35 : 0.5, ra: wind ? -2.9 : -1.1, la: wind ? -2.9 : -1.1, re: -0.2, le: -0.2, y: wind ? 0.5 : -0.8 });
      if (hit) { P.lh = -0.5; P.rh = 0.4; P.lk = 0.5; }
    }
    if (r.heavyT > 0) { const w = r.heavyT > 0.32; Object.assign(P, { ty: w ? -1.1 : 0.95, ra: w ? 0.9 : -1.62, re: w ? -2.1 : 0, rz: 0, tx: w ? 0 : 0.3, y: -0.7, lh: -0.6, lk: 0.6, rh: 0.5 }); }
    if (r.fireT > 0) Object.assign(P, { tx: -0.12 + Math.sin(t * 40) * 0.015, ra: 0.5, la: 0.5, rz: -0.8, lz: 0.8, y: -0.4, rk: 0.35, lk: 0.35, rh: -0.3, lh: -0.3 });
    if (r.castT > 0 && r.cast === 'lac') Object.assign(P, { la: -1.6, le: 0, lz: 0.1, ty: -0.5 });
    if (r.castT > 0 && (r.cast === 'rua' || r.cast === 'trong')) { const up = r.castT > 0.38; Object.assign(P, { lh: up ? -1.3 : 0, lk: up ? 1.2 : 0.2, tx: up ? -0.1 : 0.25, y: up ? 0.3 : -0.7, ra: -0.7, la: -0.7 }); }
    if (r.dashT > 0) Object.assign(P, { tx: 0.45, rh: -1.5, rk: 0.15, lh: 0.7, lk: 0.6, ra: 0.8, la: 0.6, y: 0.8 });
    if (r.dodgeT > 0) Object.assign(P, { y: -1, rk: 0.8, lk: 0.8, rh: -0.5, lh: -0.5, tx: 0.2 });
    if (r.hurtT > 0) Object.assign(P, { tx: -0.38, ra: 0.5, la: 0.5, rz: -0.7, lz: 0.7, y: -0.4, rk: 0.5 });
    if (!r.slots.chanPhai) { P.hz = 0.1; P.y -= 0.5; } else if (!r.slots.chanTrai) { P.hz = -0.1; P.y -= 0.5; }
  } else if (mode === 'pose') Object.assign(P, { ra: -2.5, rz: -0.25, re: -0.15, la: -0.3, lz: 0.55, le: -1.3, ty: -0.25, rh: -0.15, lh: 0.1, tx: -0.08, y: Math.sin(t * 1.6) * 0.08 });
  else if (mode === 'hero') Object.assign(P, { ra: -0.1, rz: -0.42, re: -0.75, la: -0.5, lz: 0.5, le: -1.5, ty: -0.2, rh: -0.18, rk: 0.1, lh: 0.16, y: Math.sin(t * 1.6) * 0.1 });
  else if (mode === 'raise') Object.assign(P, { ra: -2.9, re: -0.1, la: -2.6, le: -0.5, lz: -0.5, tx: -0.15, y: -0.3, rk: 0.25, lk: 0.25, rh: -0.25, lh: -0.15 });
  else if (mode === 'slash') Object.assign(P, { ra: -0.5, re: 0, rz: 0.4, la: 0.3, tx: 0.45, ty: 0.8, lh: -0.9, lk: 0.9, rh: 0.6, y: -1.3 });
  else if (mode === 'fall') Object.assign(P, { tx: 0.7, y: -3.6, rk: 1.9, lk: 1.9, rh: -0.6, lh: -0.6, ra: 0.1, la: 0.1 });
  const k = 1 - Math.exp(-dt * (mode === 'slash' ? 26 : r.atkT > 0 || r.heavyT > 0 ? 24 : 12)), p = R.p;
  for (const n in P) p[n] = p[n] === undefined ? P[n] : p[n] + (P[n] - p[n]) * k;
  R.hips.position.y = 9.4 + p.y; R.hips.rotation.z = p.hz; R.torso.rotation.set(p.tx, p.ty, 0);
  const L = R.limb; L.tayPhai.a.rotation.set(p.ra, 0, p.rz); L.tayPhai.b.rotation.x = p.re; L.tayTrai.a.rotation.set(p.la, 0, p.lz); L.tayTrai.b.rotation.x = p.le;
  L.chanPhai.a.rotation.x = p.rh; L.chanPhai.b.rotation.x = p.rk; L.chanTrai.a.rotation.x = p.lh; L.chanTrai.b.rotation.x = p.lk;
  R.head.rotation.y = -p.ty * 0.7;
  R.mat.emissive.setRGB(r.hurtT > 0.3 ? 0.6 : 0, 0, 0);
  R.shield.visible = r.shieldT > 0; R.shield.rotation.y = t;
}

// ---- Trùm Xương Cuồng: cây ma bọc sắt gỉ ----
export function makeBoss() {
  const B = { root: new THREE.Group(), mat: makeSolid(), plates: [], phase: 0, p: {} }, { root, mat } = B;
  const wood = '#4a2f38', wood2 = '#33202a', rust = '#b4562a', rust2 = '#7c3a20', fire = '#ff7a1c', bone = '#d9c3a0';
  mat.metalness = 0.15; mat.roughness = 0.7;
  const hips = new THREE.Group(); hips.position.y = 9; root.add(hips); const torso = new THREE.Group(); hips.add(torso); B.hips = hips; B.torso = torso;
  const plate = (parent, o, fn) => B.plates.push(part(mat, parent, o, fn));
  part(mat, torso, {}, (k) => {
    k.cyl(wood2, 2.2, 1.7, 3.2, 7, { y: 1 }).cyl(wood, 3.9, 2.3, 5.2, 8, { y: 4.8, ry: 0.3 }).cyl(wood2, 2.6, 3.7, 1.8, 7, { y: 8 });
    for (let i = 0; i < 9; i++) { const a = i * 0.7; k.cyl(i % 2 ? wood : wood2, 0.3, 0.6, 6, 5, { x: Math.sin(a) * 2.9, z: Math.cos(a) * 2.9, y: 4.2, rz: Math.sin(a) * -0.25, rx: Math.cos(a) * 0.25 }); }
    k.sph(fire, 1.5, { y: 4.9, z: 2.7, sz: 0.6, glow: 1 }, 8); for (let i = 0; i < 5; i++) k.box(fire, 0.16, 1.7, 0.2, { x: -2 + i, y: 2.4 + (i % 2), z: 2.6, rz: i - 2, glow: 1 });
    for (const [x, rz, h] of [[-2.6, 0.7, 5], [-1.2, 0.25, 6.5], [1.5, -0.35, 6], [2.8, -0.8, 4.6]]) k.cyl(wood2, 0.12, 0.55, h, 5, { x: x * 1.25, y: 9.8, z: -1.6, rz, rx: -0.35 }).sph('#7d2f3a', 0.9, { x: x * 1.9, y: 9 + h * 0.6, z: -2.6 }, 6);
  });
  plate(torso, {}, (k) => { k.box(rust, 5.6, 2.1, 0.8, { y: 7, z: 2.9, rx: -0.3 }).box(rust2, 2, 3.2, 0.7, { x: -2.5, y: 4.3, z: 2.9, ry: -0.5 }).box(rust2, 2, 3.2, 0.7, { x: 2.5, y: 4.3, z: 2.9, ry: 0.5 }).box(rust, 4, 1.3, 0.8, { y: 1.8, z: 2.4 }); for (let i = 0; i < 4; i++) k.cyl(bone, 0.18, 0.18, 0.3, 6, { x: -2 + i * 1.33, y: 7.2, z: 3.35, rx: H }); });
  B.head = part(mat, torso, { y: 9.3, z: 1.1 }, (k) => {
    k.cyl(wood, 1.3, 1.7, 2.2, 7, { y: 0.6 }).box(bone, 2, 1.5, 1.1, { y: 0.7, z: 0.95, b: 0.3 }).box(wood2, 1.5, 0.4, 0.5, { y: -0.1, z: 1.4 });
    for (const s of [1, -1]) { k.box(fire, 0.6, 0.34, 0.3, { x: s * 0.5, y: 0.85, z: 1.45, rz: s * 0.4, glow: 1 }).cyl(wood2, 0.14, 0.5, 3.6, 5, { x: s * 1.7, y: 2.4, rz: -s * 0.65 }).cyl(wood2, 0.08, 0.25, 2, 5, { x: s * 3, y: 2.9, rz: -s * 1.3 }).cyl(wood2, 0.05, 0.2, 2, 5, { x: s * 2.2, y: 4, rz: s * 0.2 }); for (let i = 0; i < 2; i++) k.cone(bone, 0.16, 0.7, 4, { x: s * (0.25 + i * 0.4), y: -0.25, z: 1.5, rx: Math.PI }); }
  });
  B.arm = []; B.leg = [];
  for (const s of [-1, 1]) {
    const a = new THREE.Group(), b = new THREE.Group(); a.position.set(s * 4.2, 7.1, 0); torso.add(a); b.position.y = -4.6; a.add(b);
    part(mat, a, {}, (k) => k.sph(wood, 1.6, {}, 7).cyl(wood, 1, 0.8, 4.6, 6, { y: -2.4 }).cyl(wood2, 0.3, 0.4, 4, 5, { x: s * 0.7, y: -2.4, rz: s * 0.15 }));
    part(mat, b, {}, (k) => { k.sph(wood2, 1, {}, 7).cyl(wood, 0.9, 1.5, 4.6, 7, { y: -2.4 }).box(fire, 0.2, 2.6, 0.3, { y: -2.2, z: 1.15, glow: 1 }).sph(wood2, 1.7, { y: -5, sy: 0.8 }, 7); for (let i = 0; i < 4; i++) k.cone(bone, 0.4, 2, 5, { x: (i - 1.5) * 0.75, y: -6.6, z: 0.4, rx: Math.PI - 0.15 }); });
    plate(a, {}, (k) => k.box(rust, 3, 2.2, 3.4, { x: s * 0.6, y: 0.7, rz: -s * 0.35, b: 0.5 }).cone(rust2, 0.6, 2.4, 5, { x: s * 1.6, y: 2.4, rz: -s * 0.5 }));
    plate(b, {}, (k) => k.box(rust2, 2.5, 2.8, 2.6, { y: -3, b: 0.4 }));
    B.arm.push([a, b, s]);
    const h = new THREE.Group(), n = new THREE.Group(); h.position.set(s * 2, -0.4, 0); hips.add(h); n.position.y = -4; h.add(n);
    part(mat, h, {}, (k) => k.cyl(wood, 1.3, 1, 4.2, 7, { y: -2 })); part(mat, n, {}, (k) => { k.cyl(wood2, 1, 1.5, 4, 7, { y: -2 }); for (let i = 0; i < 5; i++) k.cone(wood, 0.55, 2.4, 5, { x: (i - 2) * 0.7, y: -4.1, z: 1.1, rx: H + 0.2, rz: (2 - i) * 0.3 }); });
    plate(n, {}, (k) => k.box(rust, 2.3, 2.3, 0.8, { y: -1.2, z: 1.1 })); B.leg.push([h, n, s]);
  }
  return B;
}
export function poseBoss(B, b, t, dt, dying = 0, flat = false) {
  const P = { tx: 0.12 + Math.sin(t * 1.4) * 0.03, ty: 0, y: 0, a0: -0.25, a1: -0.25, z0: -0.2, z1: 0.2, e: -0.5, hx: 0 };
  B.phase += Math.min(b.speed, 20) * dt * 0.4; const s = Math.sin(B.phase), amp = b.speed > 0 ? 1 : 0;
  P.a0 += s * 0.35 * amp; P.a1 -= s * 0.35 * amp;
  if (b.act === 'wind') {
    if (b.move === 'sweep') Object.assign(P, { ty: -1, a0: -1.2, z0: -1.1, e: -0.3 });
    if (b.move === 'slam') Object.assign(P, { tx: -0.35, a0: -3, a1: -3, e: -0.1, y: 0.8 });
    if (b.move === 'charge') Object.assign(P, { tx: 0.75, a0: 0.9, a1: 0.9, y: -1.4 });
    if (b.move === 'bolt') Object.assign(P, { tx: -0.25, a0: 0.3, a1: 0.3, z0: -1.1, z1: 1.1 });
  } else if (b.act === 'dash') Object.assign(P, { tx: 0.9, a0: 0.8, a1: 0.8, y: -1 });
  else if (b.act === 'recover') { if (b.last === 'sweep') Object.assign(P, { ty: 1, a0: -1.2, z0: 0.5 }); if (b.last === 'slam') Object.assign(P, { tx: 0.8, a0: -1.1, a1: -1.1, y: -1.8, e: 0 }); if (b.last === 'bolt') Object.assign(P, { tx: 0.35 }); }
  else if (b.act === 'stun') Object.assign(P, { tx: 0.6 + Math.sin(t * 5) * 0.05, a0: 0.1, a1: 0.1, y: -3.2, hx: 1 });
  if (dying) Object.assign(P, { tx: -0.5, a0: 0.9, a1: 0.9, z0: -1, z1: 1, y: -1 });
  const k = 1 - Math.exp(-dt * (b.act === 'recover' || b.act === 'dash' ? 26 : 8)), p = B.p; for (const n in P) p[n] = p[n] === undefined ? P[n] : p[n] + (P[n] - p[n]) * k;
  B.hips.position.y = 9 + p.y; B.torso.rotation.set(p.tx, p.ty, 0);
  for (const [a, e, s2] of B.arm) { a.rotation.set(s2 < 0 ? p.a0 : p.a1, 0, s2 < 0 ? p.z0 : p.z1); e.rotation.x = p.e; }
  for (const [h, n, s2] of B.leg) { h.rotation.x = s * 0.5 * s2 * amp - p.hx * 0.7; n.rotation.x = Math.max(0, Math.cos(B.phase) * s2) * 0.6 * amp + p.hx * 1.5; }
  B.head.rotation.x = -p.tx * 0.6;
  for (const g of B.plates) g.visible = b.armor > 0;
  const h = b.hurtT > 0 && !flat ? 0.1 : 0; B.mat.emissive.setRGB(h + (b.rage ? 0.1 : 0), h * 0.7, h * 0.4);
}

// ---- Lính gỉ: dùng InstancedMesh vì có thể đông ----
export function makeGrunts(scene, n = 24) {
  const k = new Kit(), mat = makeSolid(); mat.metalness = 0.1;
  k.sph('#8f4324', 0.72, { y: 1.15 }, 7).cyl('#5a2a1e', 0.5, 0.78, 0.4, 7, { y: 0.72 }).sph('#ffcf4a', 0.3, { y: 1.25, z: 0.56, glow: 1 }, 8).box('#33202a', 1, 0.14, 0.3, { y: 1.58, z: 0.42, rx: 0.3 });
  for (const s of [1, -1]) k.cyl('#33202a', 0.04, 0.14, 0.9, 4, { x: s * 0.45, y: 2, rz: -s * 0.5 }).cyl('#4a2f38', 0.12, 0.2, 0.7, 5, { x: s * 0.34, y: 0.36 }).cone('#d9c3a0', 0.13, 0.7, 4, { x: s * 0.86, y: 0.95, z: 0.35, rx: 1.4 });
  const list = k.build(mat).children.map((m) => { const i = new THREE.InstancedMesh(m.geometry, m.material, n); i.castShadow = m.castShadow; i.frustumCulled = false; i.count = 0; scene.add(i); return i; });
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3();
  return (grunts, t) => {
    const c = Math.min(n, grunts.length);
    for (let i = 0; i < c; i++) {
      const g = grunts[i], w = g.wind > 0 ? 1 : 0, s = (g.big ? 2.7 : 1) * (g.hurtT > 0 ? 1.15 : 1);
      e.set(g.speed ? 0.18 : w * -0.3, g.yaw, g.speed ? Math.sin(t * 13 + g.id) * 0.14 : w * Math.sin(t * 50) * 0.08);
      p.set(g.x, g.speed ? Math.abs(Math.sin(t * 13 + g.id)) * 0.25 * s : 0, g.z); sc.set(s, s * (w ? 0.88 : 1), s); M.compose(p, q.setFromEuler(e), sc);
      for (const m of list) m.setMatrixAt(i, M);
    }
    for (const m of list) { m.count = c; m.instanceMatrix.needsUpdate = true; }
  };
}
export { BEASTS };
