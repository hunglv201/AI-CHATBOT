import * as THREE from 'three';
import * as L from './logic.js';
import { makeBeast, poseBeast, makeRobot, poseRobot, setSlots, makeBoss, poseBoss, makeGrunts } from './models.js';
import { makeWorld, City } from './world.js';
import { FX } from './fx.js';
import { Sound } from './audio.js';
import { A3GameFeedback } from '../vendor/3agamefactory/game-feel.js';

const $ = (id) => document.getElementById(id), V3 = THREE.Vector3, touch = matchMedia('(pointer: coarse)').matches;
document.body.classList.toggle('touch', touch);
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;
let dpr = Math.min(devicePixelRatio || 1, touch ? 1.5 : 1.75);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, 0.5, 900);
const world = makeWorld(scene, renderer), city = new City(scene), fx = new FX(scene), snd = new Sound(), feel = new A3GameFeedback();
const beasts = Object.fromEntries(L.ORDER.map((id) => [id, makeBeast(id)])), robot = makeRobot(), boss = makeBoss(), drawGrunts = makeGrunts(scene);
for (const b of Object.values(beasts)) scene.add(b.root); scene.add(robot.root, boss.root);
const mark = new THREE.Mesh(new THREE.RingGeometry(1.7, 2.05, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.95, toneMapped: false })); scene.add(mark);

let st, view = 'title', easy = false, paused = false, T = 0, shakeScale = 1, camYaw = Math.PI, docked = new Set(), slow = 0;
const base = new V3(0, 10, 60), focus = new V3(0, 10, 0); let fov = 50, cut = true;
function newGame() { st = L.createGame({ seed: (Math.random() * 1e6) | 0, easy }); city.reset(st.buildings); }
function toTitle() { newGame(); L.startMerge(st); st.events = []; view = 'title'; snd.mode = 'title'; cut = true; ui(); }
function play() { snd.start(); newGame(); view = 'game'; snd.mode = 'beasts'; cut = true; paused = false; lastTime = 0; hint('Diệt lính gỉ để nạp năng lượng hợp thể', 5); ui(); }

// ---------- Điều khiển ----------
const keys = new Set(), edge = {}; let stick = { x: 0, y: 0 };
const MAP = { KeyJ: 'attack', KeyK: 'second', Space: 'dodge', KeyQ: 'next', Tab: 'next', KeyE: 'fit', KeyF: 'finish' };
const hold = { attack: false, second: false };
function press(a) { edge[a] = true; if (a in hold) hold[a] = true; if (view === 'game' && st.phase === 'merge') edge.skip = true; }
addEventListener('keydown', (e) => {
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && view === 'game') e.preventDefault();
  if (e.repeat) return;
  if (e.code === 'KeyM') return mute(); if ((e.code === 'KeyP' || e.code === 'Escape') && view === 'game') return pause(!paused);
  if (view === 'title' && e.code === 'Enter' && document.activeElement?.tagName !== 'BUTTON') return play();
  keys.add(e.code); if (MAP[e.code]) press(MAP[e.code]); const n = /^(Digit|Numpad)([1-5])$/.exec(e.code); if (n) edge.slot = +n[2] - 1;
});
addEventListener('keyup', (e) => { keys.delete(e.code); if (MAP[e.code] in hold) hold[MAP[e.code]] = false; });
addEventListener('blur', () => { keys.clear(); hold.attack = hold.second = false; stick = { x: 0, y: 0 }; if (view === 'game' && !/win|lose/.test(st.phase) && !window.__noPause) pause(true); });
$('c').addEventListener('pointerdown', (e) => { if (view === 'game' && st.phase === 'merge') edge.skip = true; if (e.pointerType === 'mouse') press(e.button === 2 ? 'second' : 'attack'); });
addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse') hold.attack = hold.second = false; }); addEventListener('contextmenu', (e) => e.preventDefault());
for (const b of document.querySelectorAll('[data-act]')) { const a = b.dataset.act; b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); press(a); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { if (a in hold) hold[a] = false; }); b.addEventListener('click', (e) => { if (e.detail === 0) { press(a); setTimeout(() => { if (a in hold) hold[a] = false; }, 90); } }); }
{ const s = $('stick'), k = $('knob'); let id = null; const mv = (e) => { if (e.pointerId !== id) return; const r = s.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / (R * 0.75), y = (e.clientY - r.top - R) / (R * 0.75); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick = { x, y }; k.style.transform = `translate(${x * R * 0.55}px,${y * R * 0.55}px)`; }, end = (e) => { if (e.pointerId !== id) return; id = null; stick = { x: 0, y: 0 }; k.style.transform = ''; };
  s.addEventListener('pointerdown', (e) => { id = e.pointerId; s.setPointerCapture(id); mv(e); if (view === 'game' && st.phase === 'merge') edge.skip = true; }); s.addEventListener('pointermove', mv); s.addEventListener('pointerup', end); s.addEventListener('pointercancel', end); }
function readInput() {
  const k = (...c) => c.some((x) => keys.has(x)); let x = (k('KeyD', 'ArrowRight') ? 1 : 0) - (k('KeyA', 'ArrowLeft') ? 1 : 0) + stick.x, y = (k('KeyW', 'ArrowUp') ? 1 : 0) - (k('KeyS', 'ArrowDown') ? 1 : 0) - stick.y;
  const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
  const yaw = st.phase === 'beasts' ? Math.PI : camYaw, s = Math.sin(yaw), c = Math.cos(yaw);
  return { mx: s * y - c * x, mz: c * y + s * x, attack: hold.attack, attackPressed: !!edge.attack, guard: hold.second, skillPressed: !!edge.second, dodgePressed: !!edge.dodge, nextPressed: !!edge.next, slot: edge.slot ?? -1, fitPressed: !!edge.fit, finishPressed: !!edge.finish, skipPressed: !!edge.skip };
}
const clearEdge = () => { for (const k in edge) delete edge[k]; };

// ---------- Sự kiện ----------
const col = (id) => L.partInfo(id).color, kick = (s, d = 0.25, f = 0) => feel.trigger({ strength: s, duration: d, fovKick: f });
const ON = {
  select: (e) => { snd.play('select'); const b = st.beasts[st.active]; fx.ring(b.x, b.z, 3, col(e.id), 0.35); }, hit: (e) => { snd.play('hit'); fx.play('sparkS', e.x, e.y, e.z, 7); fx.play('streakS', e.x, e.y, e.z, 9); }, kill: (e) => { snd.play('kill'); fx.play('boomS', e.x, 1.4, e.z, e.big ? 50 : 18); fx.play('moteS', e.x, 1.4, e.z, 10, { colorStart: ['#ffe9a3'] }); if (e.big) { fx.ring(e.x, e.z, 8, '#ffcf4a'); kick(0.2); } },
  spawn: (e) => { fx.play('dustS', e.x, 0.4, e.z, 8); if (e.big) snd.play('roar'); }, elite: () => hint('Lính gỉ khổng lồ! Né khi nó giơ người', 4), beastHurt: (e) => { if (e.active) { snd.play('hurt'); kick(0.1); flash(); } }, beastDown: (e) => { hint(`${L.BEASTS[e.id].name} kiệt sức, sẽ hồi sau 8 giây`, 2.5); snd.play('detach'); }, revive: (e) => { fx.play('pickS', e.x, 1, e.z, 20); },
  swing: (e) => snd.play('swing'), dodge: (e) => { snd.play('dodge'); fx.play(e.big ? 'dust' : 'dustS', e.x, e.big ? 1.5 : 0.4, e.z, e.big ? 12 : 6); }, shock: (e) => { fx.ring(e.x, e.z, e.r, e.color, 0.55); fx.ring(e.x, e.z, e.r * 0.7, '#fff0cf', 0.4); const big = e.r > 12; snd.play('boom'); kick(big ? 0.3 : 0.14, 0.35); const n = big ? 26 : 10; for (let i = 0; i < n; i++) { const a = i / n * 6.283; fx.play(big ? 'dust' : 'dustS', e.x + Math.sin(a) * e.r * 0.5, 0.6, e.z + Math.cos(a) * e.r * 0.5, 2, { direction: [Math.sin(a), 0.2, Math.cos(a)] }); } if (big) fx.play('chunk', e.x, 1, e.z, 18); },
  skill: (e) => { snd.play(e.id === 'rong' ? 'fire' : 'skill'); if (e.big) callout(L.partInfo(e.id).skill, col(e.id)); }, merge: () => { docked.clear(); snd.play('roar'); snd.mode = 'merge'; cut = true; hint(touch ? 'Chạm để bỏ qua' : 'Nhấn J để bỏ qua', 9); }, fight: () => { snd.mode = 'boss'; cut = true; hint('Vòng xanh: đỡ. Vòng đỏ: né.', 6); banner('XƯƠNG CUỒNG', 'Cây ma bọc sắt gỉ'); },
  telegraph: (e) => { snd.play('warn'); warn(L.MOVES[e.move].heavy); }, sweep: (e) => { snd.play('swing'); kick(0.1); }, bolt: () => snd.play('fire'), charge: (e) => { snd.play('roar'); fx.play('dust', e.x, 1, e.z, 16); }, collapse: (e) => { snd.play('boom'); fx.play('dust', e.x, e.h * 0.4, e.z, 5, { scale: 0.8 }); fx.play('chunk', e.x, e.h * 0.6, e.z, 5, { scale: 0.8 }); },
  bossHit: (e) => { const r = st.robot, a = Math.atan2(r.x - e.x, r.z - e.z); fx.impact(e.x + Math.sin(a) * 3.6, e.y, e.z + Math.cos(a) * 3.6, e.heavy); snd.play(e.heavy ? 'heavy' : 'punch'); kick(e.heavy ? 0.3 : 0.14, e.heavy ? 0.32 : 0.18, e.heavy ? 2.5 : 0.6); }, burn: (e) => { fx.play('boomS', e.x, 9 + Math.random() * 5, e.z, 10, { scale: 2 }); },
  robotHit: (e) => { fx.impact(e.x, 11, e.z, e.heavy); snd.play('heavy'); snd.play('hurt'); kick(0.3, 0.4, 2); flash(); }, block: (e) => { const a = robot.root.rotation.y; fx.play('block', e.x + Math.sin(a) * 4, 12, e.z + Math.cos(a) * 4, 40); fx.play('ring', e.x + Math.sin(a) * 4, 12, e.z + Math.cos(a) * 4, 1, { scale: 1.6 }); snd.play('block'); kick(0.12); }, shielded: () => snd.play('block'), guardBreak: () => { hint('Vỡ thế đỡ!', 2); snd.play('detach'); }, evade: () => {},
  detach: (e) => { banner(`MẤT ${L.SLOT_NAME[e.slot].toUpperCase()}`, `${L.BEASTS[e.id].name} văng ra! Nhặt lại hoặc ${touch ? 'chạm Lắp trống' : 'nhấn E lắp Trống Đồng'}`); snd.play('detach'); fx.play('boom', e.x, 12, e.z, 30); fx.play('chunk', e.x, 12, e.z, 16); }, drumLost: () => { hint('Trống Đồng bị đánh rơi, lắp lại được', 3); snd.play('detach'); }, fit: (e) => { callout('Lắp Trống Đồng', L.DRUM.color); snd.play('dock'); fx.play('pick', st.robot.x, 9, st.robot.z, 40); }, attach: (e) => { callout(`${L.BEASTS[e.id].name} trở lại`, col(e.id)); snd.play('dock'); fx.play('pick', e.x, 8, e.z, 50); fx.ring(e.x, e.z, 12, col(e.id)); }, noPart: (e) => { snd.play('no'); hint(`Thiếu ${L.SLOT_NAME[e.slot].toLowerCase()}, chưa dùng được chiêu này`, 1.6); },
  rage: () => { snd.play('roar'); hint('Xương Cuồng nổi điên, ra đòn nhanh hơn!', 3); fx.play('boom', st.boss.x, 12, st.boss.z, 40); }, armorBreak: (e) => { banner('VỠ GIÁP', 'Đánh dồn dập ngay!'); snd.play('heavy'); fx.play('chunk', e.x, 12, e.z, 40, { scale: 1.3 }); fx.play('boom', e.x, 11, e.z, 40); kick(0.3, 0.5, 4); }, armorBack: () => { snd.play('roar'); hint('Xương Cuồng bọc giáp trở lại', 2.5); }, interrupt: () => hint('Ngắt đòn thành công!', 2),
  ready: (e) => { snd.play('fanfare'); fx.play('chunk', e.x, 12, e.z, 40); kick(0.3, 0.5, 4); }, finisher: () => { snd.play('skill'); banner('THUẬN THIÊN KIẾM', 'Bấm khi hai vòng trùng nhau'); fx.play('mote', L.LAKE.x, 2, L.LAKE.z, 80); cut = false; }, beat: (e) => { snd.play(e.score ? 'beat' : 'no'); const r = st.robot; if (e.score) { fx.play('pick', r.x, 18, r.z, 40); fx.ring(r.x, r.z, 8 + e.n * 4, e.score === 2 ? '#ffcf4a' : '#8dfff0'); } callout(['Trượt', 'Tốt', 'Hoàn hảo'][e.score], ['#d9c3a0', '#8dfff0', '#ffcf4a'][e.score]); }, finisherFail: () => { hint('Trượt nhịp! Phá giáp lần nữa để thử lại', 4); snd.play('roar'); },
  slash: (e) => { snd.play('slash'); slow = 1; }, lose: () => { snd.play('boom'); snd.mode = 'title'; },
};

// ---------- Đoạn ghép ----------
const DOCK = { than: 3.9, chanTrai: 4.9, chanPhai: 5.7, tayTrai: 6.5, tayPhai: 7.3, dau: 8.1 }, OFF = { chanTrai: [14, -3, 4], chanPhai: [-14, -3, 4], tayTrai: [15, 3, 0], tayPhai: [-15, 3, 0] };
const smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, tmp = new V3();
function slotPos(slot, out) { if (slot === 'than') return robot.chest.getWorldPosition(out).add(tmp.set(0, 4, 0)); return robot.limb[slot].a.getWorldPosition(out); }
function mergeScene(t, dt) {
  const r = st.robot; robot.root.visible = t > DOCK.than - 0.35; robot.head.visible = t > DOCK.dau; robot.pelvis.visible = robot.chest.visible = true;
  for (const b of st.beasts) {
    const rig = beasts[b.id], slot = L.BEASTS[b.id].slot, d = DOCK[slot], i = L.ORDER.indexOf(b.id), a = t * 1.5 + i * 1.257, up = smooth((t - 2.2) / 1.3);
    const hx = r.x + Math.sin(a) * 13, hz = r.z + Math.cos(a) * 13; rig.root.visible = t < d; poseBeast(rig, { ...b, speed: 9, atkT: 0, hurtT: 0, shieldT: 0, down: 0, dash: null }, T, dt);
    const px = THREE.MathUtils.lerp(b.x, hx, up), pz = THREE.MathUtils.lerp(b.z, hz, up), py = up * (13 + Math.sin(t * 2 + i) * 2), go = smooth((t - d + 0.75) / 0.6); slotPos(slot, V);
    rig.root.position.set(THREE.MathUtils.lerp(px, V.x, go), THREE.MathUtils.lerp(py, V.y - 1, go), THREE.MathUtils.lerp(pz, V.z, go)); rig.root.rotation.y = a + Math.PI / 2; rig.root.scale.setScalar((1 + up * 0.9) * (1 - smooth((t - d + 0.25) / 0.25)) + 0.001);
    if (t > 2.2 && t < d) fx.play('moteS', rig.root.position.x, rig.root.position.y + 1, rig.root.position.z, 1, { colorStart: [col(b.id)] });
  }
  for (const s in OFF) { const M = robot.limb[s], q = smooth((t - DOCK[s] + 0.4) / 0.4), on = t > DOCK[s] - 0.4; M.a.visible = on; M.a.position.copy(M.base).add(tmp.set(...OFF[s]).multiplyScalar(1 - q)); }
  for (const s in DOCK) if (t >= DOCK[s] && !docked.has(s)) { docked.add(s); snd.play('dock'); kick(0.24, 0.3, 2); const p = s === 'dau' ? robot.head.getWorldPosition(V) : slotPos(s, V); fx.impact(p.x, p.y, p.z - 1.5, true); fx.ring(r.x, r.z, 16, s === 'dau' ? '#ffcf4a' : col(r.slots[s]), 0.5); if (s === 'dau') { snd.play('fanfare'); banner('NGŨ LINH ĐẠI TƯỚNG', 'Hợp thể hoàn tất'); } }
  poseRobot(robot, { ...r, vx: 0, vz: 0 }, t > 8.3 ? 'pose' : 'idle', T, dt); robot.root.position.set(r.x, 0, r.z); robot.root.rotation.y = r.yaw;
  const g = smooth((t - 0.3) / 1.7); boss.root.visible = true; boss.root.position.set(st.boss.x, -24 * (1 - g), st.boss.z); boss.root.rotation.y = 0; if (t < 2.2) { fx.play('dust', L.LAKE.x + Math.sin(T * 9) * 6, 1, L.LAKE.z + Math.cos(T * 7) * 6, 2); fx.play('chunk', L.LAKE.x, 1, L.LAKE.z, 1); if (Math.random() < 0.2) kick(0.16, 0.2); } poseBoss(boss, st.boss, T, dt);
}
const V = new V3();

// ---------- Camera: một nơi duy nhất ghi vị trí, rung là phần cộng thêm ----------
const wantP = new V3(), wantF = new V3(), narrow = () => cam.aspect < 0.9;
function camera(dt) {
  let k = 5, wf = 50; shakeScale = 3.2;
  if (view === 'title') { const a = Math.sin(T * 0.16) * 0.14, n = narrow(); wantP.set(Math.sin(a) * 30 + (n ? 0 : 3), 5.5, PLAZA4 + (n ? 60 : 31)); wantF.set(n ? 0 : -8.5, n ? -4 : 11.5, PLAZA4); wf = 46; }
  else if (st.phase === 'merge') { const t = st.phaseT, r = st.robot; if (t < 2.2) { wantP.set(13 - t * 2, 3.5, L.LAKE.z + 31); wantF.set(0, 4 + t * 4.5, L.LAKE.z); cut ||= t < 0.05; } else { if (t - dt < 2.2) cut = true; const q = (t - 2.2) / 8.3, a = -0.95 + q * 1.35, R = (q > 0.72 ? 27 : 33) * (narrow() ? 1.35 : 1); wantP.set(r.x + Math.sin(a) * R, q > 0.72 ? 5 : 14 - q * 8, r.z - Math.cos(a) * R); wantF.set(r.x, q > 0.72 ? 12 : 11, r.z); } k = 4; }
  else if (st.phase === 'beasts' || (st.phase === 'lose' && st.loseAt === 'beasts')) { const b = st.beasts[st.active], n = narrow(); wantP.set(b.x, n ? 30 : 21, b.z + (n ? 15 : 17)); wantF.set(b.x, 1, b.z - 2.5); shakeScale = 2; k = 7; }
  else {
    const r = st.robot, b = st.boss, d = Math.hypot(b.x - r.x, b.z - r.z); if (d > 6) { const want = Math.atan2(b.x - r.x, b.z - r.z); camYaw = cut ? want : camYaw + Math.atan2(Math.sin(want - camYaw), Math.cos(want - camYaw)) * (1 - Math.exp(-dt * 3.2)); }
    const s = Math.sin(camYaw), c = Math.cos(camYaw), n = narrow() ? 1.35 : 1, side = narrow() ? 9 : 17; let R = (narrow() ? 30 : 25) * n, h = 23 * n, f = Math.min(d * 0.55, 17);
    if (st.phase === 'finisher') { const q = st.phaseT; wantP.set(r.x - c * 40 * n - s * 3, 7, r.z + s * 40 * n - c * 3); wantF.set(r.x + s * 3, 15 + Math.min(q, 3), r.z + c * 3); k = 3.5; }
    else if (st.phase === 'win') { wantP.set(r.x + s * d * 0.5 - c * 38 * n, 12, r.z + c * d * 0.5 + s * 38 * n); wantF.set(r.x + s * d * 0.5, 10, r.z + c * d * 0.5); k = 2.6; }
    else { wantP.set(r.x - s * R - c * side, h, r.z - c * R + s * side); wantF.set(r.x + s * f, 9.5, r.z + c * f); }
  }
  const q = cut ? 1 : 1 - Math.exp(-dt * k); base.lerp(wantP, q); focus.lerp(wantF, q); fov += (wf - fov) * q; cut = false;
  const o = feel.update(dt); cam.position.copy(base); cam.lookAt(focus); cam.position.add(o.offset.multiplyScalar(shakeScale).applyQuaternion(cam.quaternion)); cam.fov = fov + o.fovKick; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
const PLAZA4 = L.PLAZA.z + 4;

// ---------- Vẽ ----------
function resetLimbs() { robot.head.visible = true; for (const s in robot.limb) { robot.limb[s].a.visible = true; robot.limb[s].a.position.copy(robot.limb[s].base); } }
const tip = new V3();
function draw(dt) {
  const ph = view === 'title' ? 'title' : st.phase, field = ph === 'beasts' || (ph === 'lose' && st.loseAt === 'beasts'), giants = /boss|finisher|win/.test(ph) || (ph === 'lose' && st.loseAt === 'boss');
  drawGrunts(field ? st.grunts : [], T); mark.visible = ph === 'beasts'; fx.telegraph(ph === 'boss' ? st.boss : null); fx.syncShots(field || giants ? st.shots : [], giants); fx.beacons(ph === 'boss' ? st.loose : [], T, (p) => col(p.id));
  if (ph !== 'finisher' && ph !== 'win') { robot.sword.visible = false; fx.ribbon.object3D.visible = false; }
  if (field) {
    robot.root.visible = boss.root.visible = false;
    for (const b of st.beasts) { const r = beasts[b.id]; r.root.visible = true; r.root.position.set(b.x, 0, b.z); r.root.rotation.y = b.yaw; r.root.scale.setScalar(1); poseBeast(r, b, T, dt); if (b.fireT > 0) fx.play('fireS', b.x + Math.sin(b.yaw) * 2.6, 2, b.z + Math.cos(b.yaw) * 2.6, 6, { direction: [Math.sin(b.yaw), 0, Math.cos(b.yaw)], spread: 0.28 }); if (b.dash) fx.play('dustS', b.x, 0.5, b.z, 1); }
    const a = st.beasts[st.active]; mark.position.set(a.x, 0.2, a.z); mark.material.color.set(col(a.id)); mark.scale.setScalar(1 + Math.sin(T * 5) * 0.05);
  } else if (ph === 'merge') mergeScene(st.phaseT, dt);
  else if (ph === 'title') {
    for (const b of Object.values(beasts)) b.root.visible = false; resetLimbs(); setSlots(robot, st.robot.slots); robot.root.visible = boss.root.visible = true; const sx = narrow() ? 0 : 3;
    robot.root.position.set(sx, 0, PLAZA4); robot.root.rotation.y = -0.22; poseRobot(robot, { ...st.robot, vx: 0, vz: 0 }, 'hero', T, dt); boss.root.position.set(narrow() ? -14 : 24, 0, -24); boss.root.rotation.y = narrow() ? 0.3 : -0.5; poseBoss(boss, { ...st.boss, act: 'idle' }, T, dt);
  } else {
    const r = st.robot, b = st.boss; resetLimbs(); setSlots(robot, r.slots); robot.root.visible = boss.root.visible = true; robot.root.position.set(r.x, 0, r.z); robot.root.rotation.y = r.yaw; boss.root.position.set(b.x, 0, b.z); boss.root.rotation.y = b.yaw;
    for (const id of L.ORDER) { const p = ph === 'boss' && st.loose.find((o) => o.id === id), g = beasts[id]; g.root.visible = !!p; if (!p) continue; const q = Math.min(1, p.t / 0.8), y = Math.sin(q * Math.PI) * 12 + (1 - q) * 9; g.root.position.set(p.fx + (p.x - p.fx) * q, y, p.fz + (p.z - p.fz) * q); g.root.rotation.y = T * 1.6 + q * 8; g.root.scale.setScalar(1.7); poseBeast(g, { speed: 0, atkT: 0, hurtT: 0, shieldT: 0, down: 0, dash: null }, T, dt); }
    let mode = 'fight';
    if (ph === 'finisher') { mode = 'raise'; robot.sword.visible = true; robot.sword.scale.setScalar(0.3 + 0.7 * smooth(st.phaseT / 1)); robot.sword.getWorldPosition(tip); fx.play('mote', tip.x, tip.y + 6, tip.z, 1); }
    if (ph === 'lose') mode = 'fall';
    if (ph === 'win') {
      const t = st.phaseT; robot.sword.visible = true; mode = t < 0.35 ? 'raise' : t < 2.6 ? 'slash' : 'hero'; if (t > 0.3 && t < 1.1) { fx.ribbon.object3D.visible = true; tip.set(0, -4.6, 0).add(tmp.set(0, -9, 0)); robot.limb.tayPhai.b.localToWorld(tip); if (t < 0.36) fx.ribbon.reset(tip); fx.ribbon.push(tip, cam); } else if (t > 1.3) fx.ribbon.object3D.visible = false;
      if (!st.fx1 && t > 0.5) { st.fx1 = 1; fx.impact(b.x, 11, b.z, true); kick(0.3, 0.5, 4); snd.play('heavy'); } if (t > 1 && t < 2.5 && Math.random() < 0.25) { fx.play('boom', b.x + (Math.random() - 0.5) * 9, 4 + Math.random() * 14, b.z + (Math.random() - 0.5) * 6, 14); snd.play('boom'); kick(0.2); }
      if (!st.fx2 && t > 2.5) { st.fx2 = 1; fx.play('boom', b.x, 10, b.z, 220); fx.play('chunk', b.x, 9, b.z, 90, { scale: 1.5 }); fx.play('dust', b.x, 3, b.z, 60); fx.ring(b.x, b.z, 40, '#ffcf4a', 1); snd.play('heavy'); snd.play('fanfare'); kick(0.3, 0.5, 4); } boss.root.visible = t < 2.55;
    }
    const slowMul = ph === 'win' ? 1 : st.hitstop > 0 ? 0.08 : 1;
    poseRobot(robot, r, mode, T, dt * slowMul, () => { snd.play('step'); kick(0.07, 0.16); fx.play('dust', r.x, 0.6, r.z, 4, { scale: 0.6 }); }); poseBoss(boss, b, T, dt * slowMul, ph === 'win' ? 1 : 0, ph !== 'boss');
    if (r.fireT > 0) { const y = r.yaw; fx.play('fire', r.x + Math.sin(y) * 5, 13.2, r.z + Math.cos(y) * 5, 9, { direction: [Math.sin(y), -0.1, Math.cos(y)], spread: 0.22 }); } if (r.dashT > 0) fx.play('fireS', r.x, 6, r.z, 6, { scale: 2 });
    if (b.act === 'stun' && Math.random() < 0.3) fx.play('smoke', b.x, 12, b.z, 1);
  }
  camera(dt);
  const tg = field ? [{ x: st.beasts[st.active].x, z: st.beasts[st.active].z, y: 1.5, r: 5.5 }] : giants ? [{ x: st.robot.x, z: st.robot.z, y: 5, r: 7 }, { x: st.boss.x, z: st.boss.z, y: 6, r: 5 }] : [{ x: ph === 'title' ? 0 : st.phaseT < 2.2 ? 0 : st.robot.x, z: ph === 'merge' && st.phaseT < 2.2 ? L.LAKE.z : PLAZA4, y: 5, r: 9 }]; city.update(dt, cam.position, tg, field ? 1.1 : 2);
  world.follow(field ? st.beasts[st.active] : giants ? { x: (st.robot.x + st.boss.x) / 2, z: (st.robot.z + st.boss.z) / 2 } : { x: 0, z: ph === 'title' ? 5 : st.phaseT < 2.2 ? L.LAKE.z : 10 });
  fx.update(dt, cam); renderer.render(scene, cam);
}

// ---------- Giao diện ----------
let hintT = 0, warnT = 0, banT = 0, callT = 0, lastTime = 0;
const hint = (s, d = 3) => { $('hint').textContent = s; hintT = d; }, flash = () => { const e = $('flash'); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); };
const banner = (a, b) => { $('ban').firstElementChild.textContent = a; $('ban').lastElementChild.textContent = b; $('ban').className = /boss|finisher/.test(st.phase) ? 'on sm' : 'on'; banT = st.phase === 'boss' ? 1.7 : 2.4; };
const callout = (s, c) => { const e = $('call'); e.textContent = s; e.style.setProperty('--c', c); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); callT = 1; };
const warn = (heavy) => { const e = $('warn'); e.textContent = heavy ? (touch ? 'NÉ!' : 'NÉ! [Cách]') : touch ? 'ĐỠ!' : 'ĐỠ! [K]'; e.className = heavy ? 'on red' : 'on'; warnT = 1; };
function pause(v) { if (/win|lose/.test(st.phase)) return; paused = v; feel.setSuspended(v); snd.pause(v); keys.clear(); hold.attack = hold.second = false; clearEdge(); ui(); if (v) $('resume').focus({ preventScroll: true }); }
function mute() { const on = snd.toggle(); for (const b of document.querySelectorAll('.mute')) b.textContent = on ? 'Tắt tiếng' : 'Bật tiếng'; }
const chips = [...document.querySelectorAll('.chip')], limbs = Object.fromEntries(L.SLOTS.map((s) => [s, $('p-' + s)]));
const set = (e, k, v) => { if (e['_' + k] !== v) { e['_' + k] = v; if (k === 'text') e.textContent = v; else if (k === 'hidden') e.toggleAttribute('hidden', !!v); else e.style.setProperty(k, v); } };
function ui() {
  const g = view === 'game', ph = st.phase, end = g && ((ph === 'win' && st.phaseT > 4.4) || (ph === 'lose' && endT > 1.6)), fight = g && /boss|finisher/.test(ph), field = g && ph === 'beasts';
  set($('title'), 'hidden', g); set($('hud'), 'hidden', !(field || (g && ph === 'boss'))); set($('pause'), 'hidden', !paused); set($('end'), 'hidden', !end); set($('bossbar'), 'hidden', !fight); set($('fig'), 'hidden', !fight); set($('energy'), 'hidden', !field); set($('guard'), 'hidden', !fight); set($('pad'), 'hidden', !(touch && (fight || field) && !paused)); set($('bars'), 'hidden', g && ph !== 'merge' && ph !== 'finisher' && ph !== 'win' ? true : !g);
  if (end && !$('end').dataset.k) { $('end').dataset.k = 1; fillEnd(ph === 'win'); } if (!end) delete $('end').dataset.k;
  if (!(fight || field)) { set($('fin'), 'hidden', true); set($('ready'), 'hidden', true); set($('fit'), 'hidden', true); set($('loose'), 'hidden', true); return; }
  const r = st.robot, b = st.boss, me = st.beasts[st.active];
  set($('name'), 'text', field ? L.BEASTS[me.id].name : 'Ngũ Linh Đại Tướng'); const hp = field ? me.hp / me.max : r.hp / L.ROBOT.hp; set($('hp'), '--v', hp.toFixed(3)); $('hp').classList.toggle('low', hp < 0.3);
  if (field) { set($('en'), '--v', (st.energy / 100).toFixed(2)); set($('ent'), 'text', `Năng lượng hợp thể ${st.energy}%`); }
  else { set($('gd'), '--v', (r.guard / 100).toFixed(2)); set($('bhp'), '--v', (b.hp / L.BOSS.hp).toFixed(3)); set($('bar'), '--v', (b.armor / L.BOSS.armor).toFixed(3)); set($('bst'), 'text', b.armor > 0 ? 'Còn giáp: sát thương giảm' : 'Vỡ giáp: sát thương tăng'); }
  L.SLOTS.forEach((s, i) => {
    const e = chips[i], id = field ? L.ORDER[i] : r.slots[s], [n, sk, cd] = e._p ||= [e.querySelector('b'), e.querySelector('span'), e.querySelector('i')]; const P = id && L.partInfo(id);
    set(n, 'text', P ? P.name : 'Trống chỗ'); set(sk, 'text', field ? (st.beasts[i].down > 0 ? `Hồi ${Math.ceil(st.beasts[i].down)}s` : P.skill) : P ? P.skill : L.SLOT_NAME[s]); set(e, '--c', P ? P.color : '#6b5a4e'); set(cd, '--v', field ? (1 - st.beasts[i].hp / st.beasts[i].max).toFixed(2) : P ? ((r.cds[s] || 0) / P.bcd).toFixed(2) : '1');
    e.classList.toggle('sel', field && i === st.active); e.classList.toggle('off', !P || (field && st.beasts[i].down > 0)); if (!field) { limbs[s].style.fill = P ? P.color : 'transparent'; limbs[s].classList.toggle('gone', !P); }
  });
  set($('a2'), 'text', field ? 'Chiêu' : 'Đỡ'); $('a2').style.setProperty('--cd', field ? me.cd / L.BEASTS[me.id].cd : 0);
  const miss = fight && ph === 'boss' ? L.missing(r) : []; set($('fit'), 'hidden', !(miss.length && !st.drumUsed)); set($('ready'), 'hidden', !(fight && b.ready && b.act === 'stun' && ph === 'boss'));
  const p = fight && ph === 'boss' && st.loose[0], lm = $('loose'); set(lm, 'hidden', !p); if (p) { V.set(p.x, 6, p.z).project(cam); let x = V.x, y = -V.y; const back = V.z > 1; if (back) { x = -x; y = 1; } const m = Math.max(Math.abs(x) / (narrow() ? 0.68 : 0.86), Math.abs(y) / 0.62, 1); x /= m; y /= m; lm.style.transform = `translate(${(x * 0.5 + 0.5) * innerWidth}px,${(y * 0.5 + 0.5) * innerHeight}px) translate(-50%,-50%)`; set(lm, 'text', `${L.BEASTS[p.id].name} ${Math.round(Math.hypot(p.x - r.x, p.z - r.z))} m`); set(lm, '--c', col(p.id)); }
  const f = st.finisher, on = ph === 'finisher' && f; set($('fin'), 'hidden', !on); if (on) { const t = f.beat < 3 ? f.t : -1; set($('ringo'), '--s', (t < 0 ? 2.8 : Math.max(0.3, 1 + (L.BEAT - t) * 1.65)).toFixed(3)); [...$('dots').children].forEach((d, i) => (d.className = ['miss', 'good', 'perf'][f.marks[i]] ?? '')); }
}
let endT = 0;
function fillEnd(win) { const m = Math.floor(st.time / 60), s = String(Math.floor(st.time % 60)).padStart(2, '0'); $('et').textContent = win ? 'Đại thắng!' : 'Thất thủ'; const near = st.boss ? Math.ceil((st.boss.hp / L.BOSS.hp) * 100) : 0; $('ed').textContent = win ? 'Xương Cuồng đã tan thành tro. Thành phố bình yên trở lại.' : st.loseAt === 'boss' ? `Xương Cuồng còn ${near}% máu. Đỡ khi vòng xanh, né khi vòng đỏ.` : 'Năm linh thú đều kiệt sức. Hãy đổi linh thú trước khi cạn máu.'; $('es').innerHTML = [['Thời gian', `${m}:${s}`], ['Lần mất bộ phận', st.partsLost], ['Nhà bị sập', st.wrecked], ['Lính bị diệt', st.kills]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(''); $('again').textContent = win ? 'Chơi lại từ đầu' : st.loseAt === 'boss' ? 'Đánh lại trùm' : 'Chơi lại'; $('again').focus({ preventScroll: true }); }
$('go').onclick = play; $('resume').onclick = () => pause(false); $('pb').onclick = () => pause(true); for (const b of document.querySelectorAll('.mute')) b.onclick = mute; for (const b of document.querySelectorAll('.home')) b.onclick = () => { paused = false; feel.setSuspended(false); snd.pause(false); toTitle(); };
$('again').onclick = () => { if (st.phase === 'win') return play(); const o = st; st = L.retry(st); endT = 0; if (o !== st) { city.reset(st.buildings); snd.mode = 'beasts'; cut = true; } ui(); };
for (const r of document.querySelectorAll('[name=dif]')) r.onchange = () => { easy = r.value === 'de'; }; chips.forEach((c, i) => c.addEventListener('pointerdown', (e) => { e.preventDefault(); edge.slot = i; }));

// ---------- Vòng lặp ----------
function size() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); cut = true; }
addEventListener('resize', size); let last = performance.now(), acc = 0, avg = 16, n = 0;
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000; last = now; const dt = Math.min(0.1, Math.max(0, raw));
  avg += (raw * 1000 - avg) * 0.03; if (++n > 150 && avg > 27 && dpr > 0.8 && !paused) { dpr = Math.max(0.8, dpr * 0.85); n = 0; renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false); }
  if (paused) return; tick(dt);
}
function tick(dt) {
  T += dt; if (view === 'game') {
    const sp = st.phase === 'win' && st.phaseT < 1 ? 0.45 : 1; acc += dt * sp; let first = true;
    while (acc >= 1 / 60) { const i = readInput(); if (!first) for (const k in i) if (/Pressed$/.test(k)) i[k] = false; if (!first) i.slot = -1; L.step(st, window.__bot ? window.__bot(st) : i, 1 / 60); acc -= 1 / 60; if (first) clearEdge(); first = false; }
    for (const e of st.events.splice(0)) ON[e.t]?.(e); endT = st.phase === 'lose' ? endT + dt : 0;
  }
  draw(dt); hintT -= dt; warnT -= dt; banT -= dt; $('hint').classList.toggle('on', hintT > 0 && view === 'game'); if (warnT < 0) $('warn').classList.remove('on'); if (banT < 0) $('ban').classList.remove('on'); ui();
}
window.__game = { get st() { return st; }, set st(v) { st = v; }, play, tick, L, cam, renderer, city }; size(); toTitle(); requestAnimationFrame(frame); $('load').remove();
