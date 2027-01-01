import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/logic.js';
import { play } from './bot.js';
const run = (st, inp, s, dt = 1 / 60) => { for (let t = 0; t < s; t += dt) L.step(st, inp, dt); };
const boss = (o) => { const st = L.createGame(o); L.startMerge(st); L.step(st, { skipPressed: true }, 1 / 60); return st; };

test('đủ năng lượng thì hợp thể với đủ năm bộ phận', () => {
  const st = L.createGame(); st.energy = 100; L.step(st, {}, 1 / 60);
  assert.equal(st.phase, 'merge');
  assert.deepEqual(st.robot.slots, { than: 'rong', tayPhai: 'trau', tayTrai: 'lac', chanPhai: 'ho', chanTrai: 'rua' });
});
test('bỏ qua đoạn ghép vào trận ngay; không bỏ qua cũng tự vào', () => {
  assert.equal(boss().phase, 'boss');
  const st = L.createGame(); L.startMerge(st); run(st, {}, L.MERGE_TIME + 0.1); assert.equal(st.phase, 'boss');
});
test('giáp giảm sát thương, vỡ giáp thì trùm choáng rồi hồi', () => {
  const st = boss(); L.damageBoss(st, 100, 10); assert.equal(st.boss.hp, L.BOSS.hp - 40);
  L.damageBoss(st, 0, 999); assert.equal(st.boss.act, 'stun'); assert.equal(st.boss.ready, false);
  run(st, {}, 6.4); assert.ok(st.boss.armor > 0);
});
test('không mất thân, không thiếu quá hai bộ phận', () => {
  const st = boss(); assert.equal(L.detach(st, 'than'), false);
  for (let i = 0; i < 3; i++) for (const s of L.SLOTS) L.detach(st, s);
  assert.equal(L.missing(st.robot).length, 2); assert.equal(st.robot.slots.than, 'rong');
});
test('mất bộ phận là mất chiêu; lắp trống; nhặt lại thì trả trống', () => {
  const st = boss(); st.boss.act = 'stun'; st.boss.t = 99; L.detach(st, 'tayPhai');
  L.step(st, { slot: 1 }, 1 / 60); assert.ok(st.events.some((e) => e.t === 'noPart'));
  L.step(st, { fitPressed: true }, 1 / 60); assert.equal(st.robot.slots.tayPhai, 'trong');
  run(st, {}, 1); Object.assign(st.robot, { x: st.loose[0].x, z: st.loose[0].z }); L.step(st, {}, 1 / 60);
  assert.equal(st.robot.slots.tayPhai, 'trau'); assert.equal(st.drumUsed, false);
});
test('bộ phận rơi ở góc bản đồ vẫn nhặt được', () => {
  for (let seed = 1; seed < 80; seed++) for (const [x, z] of [[64, 64], [-64, 64], [64, -64], [-64, -64]]) {
    const st = boss({ seed }); Object.assign(st.robot, { x, z }); L.detach(st, 'chanTrai');
    const p = st.loose[0]; assert.ok(Math.abs(p.x) <= 60 && Math.abs(p.z) <= 60);
  }
});
test('né và khiên chặn sát thương, đỡ giảm sát thương', () => {
  const st = boss(); st.robot.iT = 1; L.hitRobot(st, 100, true); assert.equal(st.robot.hp, 1000);
  st.robot.iT = 0; st.robot.shieldT = 1; L.hitRobot(st, 100, true); assert.equal(st.robot.hp, 1000);
  st.robot.shieldT = 0; st.robot.guarding = true; L.hitRobot(st, 100, false); assert.ok(st.robot.hp > 970 && st.robot.hp < 1000);
});
function ready() { const st = boss(); st.boss.hp = 100; L.damageBoss(st, 0, 999); st.hitstop = 0; L.step(st, { finishPressed: true }, 1 / 60); assert.equal(st.phase, 'finisher'); return st; }
test('đúng nhịp thì thắng', () => {
  const st = ready(); for (let i = 0; i < 400; i++) L.step(st, { attackPressed: Math.abs(st.finisher?.t - L.BEAT) < 0.01 }, 1 / 60);
  assert.equal(st.phase, 'win');
});
test('trượt nhịp hoặc bấm loạn thì trận tiếp tục', () => {
  for (const attackPressed of [false, true]) { const st = ready(); run(st, { attackPressed }, 0.1); for (let i = 0; i < 400 && st.phase === 'finisher'; i++) L.step(st, { attackPressed }, 1 / 60); assert.equal(st.phase, 'boss'); assert.ok(st.boss.hp > 1); }
});
test('bỏ lỡ cơ hội kết liễu không làm kẹt trận', () => {
  const st = boss(); st.boss.hp = 100; L.damageBoss(st, 0, 999); run(st, {}, 9.5); assert.equal(st.boss.ready, false); assert.ok(st.boss.hp > 500);
});
test('khung hình giật không sinh NaN, không xuyên nhà', () => {
  const st = L.createGame(); run(st, { mx: 1, mz: 0.3, attack: true }, 40, 0.5); for (let i = 0; i < 600; i++) L.step(st, { mx: 1 }, 0.5);
  for (const b of st.beasts) { assert.ok(Number.isFinite(b.x + b.z + b.hp)); assert.ok(!st.buildings.some((h) => h.alive && Math.abs(b.x - h.x) < h.w / 2 && Math.abs(b.z - h.z) < h.d / 2)); }
});
test('thua ở trận trùm thì chơi lại từ trận trùm', () => {
  const st = boss(); st.robot.hp = 1; L.hitRobot(st, 50, false); assert.equal(st.phase, 'lose');
  const n = L.retry(st); assert.equal(n.phase, 'boss'); assert.equal(n.robot.hp, 1000);
});
test('bot chơi tốt thắng được cả trận; đứng bấm loạn thì thua', () => {
  for (let seed = 1; seed < 5; seed++) assert.equal(play({ seed, skill: 0.95 }).st.phase, 'win');
  assert.equal(play({ seed: 2, mash: true }).st.phase, 'lose');
});
