// Luật chơi. Không phụ thuộc Three.js; mặt đất là mặt phẳng x/z, hướng = atan2(x, z).
export const ARENA = 68;
export const LAKE = { x: 0, z: -32, r: 13 };
export const PLAZA = { x: 0, z: 14, r: 15 };
export const ENERGY_MAX = 100;

export const SLOTS = ['than', 'tayPhai', 'tayTrai', 'chanPhai', 'chanTrai'];
export const SLOT_NAME = { than: 'Thân', tayPhai: 'Tay phải', tayTrai: 'Tay trái', chanPhai: 'Chân phải', chanTrai: 'Chân trái' };

export const BEASTS = {
  rong: { name: 'Rồng', slot: 'than', color: '#d8321f', hp: 130, speed: 11, dmg: 11, range: 5, cd: 4.5, skill: 'Phun lửa', bcd: 10 },
  trau: { name: 'Trâu', slot: 'tayPhai', color: '#3d4a63', hp: 170, speed: 9.5, dmg: 15, range: 4.2, cd: 4, skill: 'Húc phá giáp', bcd: 8 },
  lac: { name: 'Chim Lạc', slot: 'tayTrai', color: '#1fa39a', hp: 100, speed: 12.5, dmg: 9, range: 6, cd: 4, skill: 'Mưa lông vũ', bcd: 7 },
  ho: { name: 'Hổ', slot: 'chanPhai', color: '#f08a1d', hp: 120, speed: 13.5, dmg: 12, range: 4, cd: 2.2, skill: 'Vồ mồi', bcd: 6 },
  rua: { name: 'Rùa', slot: 'chanTrai', color: '#4f8a3a', hp: 210, speed: 8.5, dmg: 13, range: 4, cd: 5, skill: 'Mai thần', bcd: 12 },
};
export const ORDER = ['rong', 'trau', 'lac', 'ho', 'rua'];
export const DRUM = { name: 'Trống Đồng', color: '#b98a3c', skill: 'Sóng trống', bcd: 9 };
export const partInfo = (id) => (id === 'trong' ? DRUM : BEASTS[id]);

export const BOSS = { hp: 6400, armor: 420 };
export const ROBOT = { hp: 1000, speed: 14 };
export const MOVES = {
  sweep: { wind: 0.8, recover: 0.8, range: 14, arc: 1.25, dmg: 105, heavy: false },
  slam: { wind: 1.2, recover: 1.4, range: 18, dmg: 160, heavy: true },
  charge: { wind: 1.05, recover: 1.1, range: 8, dmg: 165, heavy: true, dash: 0.85, speed: 44 },
  bolt: { wind: 0.9, recover: 0.7, dmg: 60, heavy: false },
};
export const MERGE_TIME = 10.5;
export const BEAT = 1.1;
const BEAT_GAP = 0.4;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const ang = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const turn = (a, b, k) => a + wrap(b - a) * clamp(k, 0, 1);
const ev = (st, t, o = {}) => st.events.push({ t, ...o });

export function random(st) {
  st.rng = (st.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(st.rng ^ (st.rng >>> 15), 1 | st.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function makeCity(st) {
  const out = [];
  const clear = (x, z, pad) => [LAKE, PLAZA].every((c) => Math.hypot(x - c.x, z - c.z) > c.r + pad);
  for (let bx = -60; bx <= 60; bx += 20) for (let bz = -60; bz <= 60; bz += 20) {
    if (random(st) < 0.13 && clear(bx, bz, 8)) {
      out.push({ x: bx, z: bz, w: 8, d: 8, h: 15 + random(st) * 8, kind: 1, tint: random(st), alive: true });
      continue;
    }
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
      const x = bx - 4.5 + i * 3, z = bz + s * 2.95;
      if (!clear(x, z, 3.5) || random(st) < 0.07) continue;
      out.push({ x, z, w: 2.9, d: 5.7, h: 4.5 + random(st) * 5, kind: 0, face: s, tint: random(st), alive: true });
    }
  }
  return out;
}

export function createGame({ seed = 7, easy = false } = {}) {
  const st = {
    rng: seed, easy, phase: 'beasts', time: 0, phaseT: 0, hitstop: 0, events: [], uid: 1,
    energy: 0, kills: 0, active: 0, beasts: [], grunts: [], shots: [], spawnT: 1, elite: false,
    robot: null, boss: null, loose: [], drumUsed: false, lastDetach: -99, partsLost: 0, blows: 0,
    finisher: null, buildings: [], wrecked: 0, retries: 0,
  };
  st.buildings = makeCity(st);
  st.beasts = ORDER.map((id, i) => ({
    id, x: PLAZA.x + Math.sin(i * 1.257) * 5, z: PLAZA.z + Math.cos(i * 1.257) * 5, yaw: Math.PI, speed: 0,
    hp: BEASTS[id].hp, max: BEASTS[id].hp, atkT: 0, hitDone: true, cd: 0, down: 0, dash: null, fireT: 0, tick: 0, shieldT: 0, iT: 0, dodgeCd: 0, hurtT: 0,
  }));
  return st;
}

// ---------- Chung ----------
function collide(st, o, r) {
  for (const b of st.buildings) {
    if (!b.alive) continue;
    const dx = o.x - b.x, dz = o.z - b.z, px = b.w / 2 + r - Math.abs(dx), pz = b.d / 2 + r - Math.abs(dz);
    if (px <= 0 || pz <= 0) continue;
    if (px < pz) o.x += dx < 0 ? -px : px; else o.z += dz < 0 ? -pz : pz;
  }
  o.x = clamp(o.x, -ARENA, ARENA); o.z = clamp(o.z, -ARENA, ARENA);
}
export function wreck(st, x, z, r) {
  for (let i = 0; i < st.buildings.length; i++) {
    const b = st.buildings[i];
    if (!b.alive) continue;
    const dx = Math.max(0, Math.abs(x - b.x) - b.w / 2), dz = Math.max(0, Math.abs(z - b.z) - b.d / 2);
    if (dx * dx + dz * dz < r * r) { b.alive = false; st.wrecked++; ev(st, 'collapse', { i, x: b.x, z: b.z, h: b.h }); }
  }
}
function keepInside(o, m = 4) { const a = ARENA - m; o.x = clamp(o.x, -a, a); o.z = clamp(o.z, -a, a); }

// ---------- Màn linh thú ----------
function nearest(list, o, max = 1e9) {
  let best = null, d = max;
  for (const e of list) { const k = dist(e, o); if (k < d) { d = k; best = e; } }
  return best;
}
function hurtGrunt(st, g, dmg, from) {
  if (g.hp <= 0) return;
  g.hp -= dmg; g.hurtT = 0.18;
  const a = ang(from, g), k = g.big ? 0.3 : 1.1;
  g.x += Math.sin(a) * k; g.z += Math.cos(a) * k;
  ev(st, 'hit', { x: g.x, z: g.z, y: 1.6, big: false });
  if (g.hp <= 0) {
    st.kills++; st.energy = Math.min(ENERGY_MAX, st.energy + (g.big ? 12 : 2));
    const lead = st.beasts[st.active]; if (lead.down <= 0) lead.hp = Math.min(lead.max, lead.hp + 5);
    ev(st, 'kill', { x: g.x, z: g.z, big: g.big });
  }
}
function hurtBeast(st, b, dmg) {
  if (b.down > 0 || b.iT > 0 || b.shieldT > 0) return;
  b.hp -= dmg * (st.easy ? 0.55 : 1); b.hurtT = 0.25;
  ev(st, 'beastHurt', { x: b.x, z: b.z, active: st.beasts[st.active] === b });
  if (b.hp <= 0) {
    b.hp = 0; b.down = 8; b.dash = null; b.fireT = 0;
    ev(st, 'beastDown', { id: b.id, x: b.x, z: b.z });
    if (st.beasts[st.active] === b) {
      const i = st.beasts.findIndex((o) => o.down <= 0);
      if (i >= 0) select(st, i);
    }
    if (st.beasts.every((o) => o.down > 0)) { st.phase = 'lose'; st.phaseT = 0; st.loseAt = 'beasts'; ev(st, 'lose'); }
  }
}
function select(st, i) {
  if (i === st.active || !st.beasts[i] || st.beasts[i].down > 0) return;
  st.active = i; ev(st, 'select', { id: st.beasts[i].id });
}
function shoot(st, o) { st.shots.push({ id: st.uid++, y: 2, life: 2.4, ...o }); }

function beastSkill(st, b) {
  const B = BEASTS[b.id];
  if (b.cd > 0 || b.dash) return;
  b.cd = B.cd;
  const t = nearest(st.grunts, b, 16);
  if (t) b.yaw = ang(b, t);
  ev(st, 'skill', { id: b.id, x: b.x, z: b.z, yaw: b.yaw, big: false });
  if (b.id === 'rong') { b.fireT = 1; b.tick = 0; }
  if (b.id === 'trau') b.dash = { t: 0.55, v: 32, dmg: 42, r: 2.6, hit: [] };
  if (b.id === 'ho') b.dash = { t: 0.28, v: 42, dmg: 32, r: 3.2, hit: [] };
  if (b.id === 'lac') for (let i = -2; i <= 2; i++) shoot(st, { x: b.x, z: b.z, yaw: b.yaw + i * 0.28, v: 26, dmg: 20, own: 'p', kind: 'feather', homing: 5 });
  if (b.id === 'rua') {
    b.shieldT = 2.5;
    for (const g of st.grunts) if (dist(g, b) < 9) hurtGrunt(st, g, 28, b);
    ev(st, 'shock', { x: b.x, z: b.z, r: 9, color: B.color });
  }
}
function swing(st, b, scale) {
  const B = BEASTS[b.id];
  for (const g of st.grunts) {
    const d = dist(g, b);
    if (d < B.range + (g.big ? 1.5 : 0) && Math.abs(wrap(ang(b, g) - b.yaw)) < 1.15) hurtGrunt(st, g, B.dmg * scale, b);
  }
}
function updateBeast(st, b, i, inp, dt) {
  const B = BEASTS[b.id], mine = i === st.active;
  for (const k of ['cd', 'shieldT', 'iT', 'dodgeCd', 'hurtT']) b[k] = Math.max(0, b[k] - dt);
  if (b.down > 0) {
    b.down -= dt; b.speed = 0;
    if (b.down <= 0) { b.down = 0; b.hp = b.max * 0.5; b.iT = 1; ev(st, 'revive', { id: b.id, x: b.x, z: b.z }); }
    return;
  }
  let mx = 0, mz = 0, atk = false, near = null;
  if (mine) {
    mx = inp.mx; mz = inp.mz; atk = inp.attack; near = nearest(st.grunts, b, B.range + 3);
    if (inp.skillPressed) beastSkill(st, b);
    if (inp.dodgePressed && b.dodgeCd <= 0 && !b.dash) {
      if (mx || mz) b.yaw = Math.atan2(mx, mz);
      b.dash = { t: 0.2, v: 36, dmg: 0, r: 0, hit: [] }; b.iT = 0.35; b.dodgeCd = 0.9; ev(st, 'dodge', { x: b.x, z: b.z });
    }
  } else {
    const lead = st.beasts[st.active];
    near = nearest(st.grunts, b, 13);
    if (dist(b, lead) > 34) { b.x = lead.x + 3; b.z = lead.z + 3; }
    let tx, tz, stop;
    if (near) { tx = near.x; tz = near.z; stop = B.range * 0.75; }
    else { const a = lead.yaw + Math.PI + (i - 2) * 0.85; tx = lead.x + Math.sin(a) * 6.5; tz = lead.z + Math.cos(a) * 6.5; stop = 1.2; }
    const d = Math.hypot(tx - b.x, tz - b.z);
    if (d > stop) { mx = (tx - b.x) / d; mz = (tz - b.z) / d; }
    atk = near && dist(near, b) < B.range;
  }
  if (b.dash) {
    const d = b.dash; d.t -= dt;
    b.x += Math.sin(b.yaw) * d.v * dt; b.z += Math.cos(b.yaw) * d.v * dt; b.speed = d.v;
    if (d.dmg) for (const g of st.grunts) if (!d.hit.includes(g.id) && dist(g, b) < d.r + 0.8) { d.hit.push(g.id); hurtGrunt(st, g, d.dmg, b); }
    if (d.t <= 0) b.dash = null;
  } else {
    const l = Math.min(1, Math.hypot(mx, mz)), v = B.speed * (mine ? 1 : 0.85) * (b.fireT > 0 || b.atkT > 0 ? 0.45 : 1);
    b.x += mx * v * dt; b.z += mz * v * dt; b.speed = l * v;
    if (l > 0.1 && b.fireT <= 0) b.yaw = turn(b.yaw, Math.atan2(mx, mz), dt * 12);
  }
  if (b.fireT > 0) {
    b.fireT -= dt; b.tick -= dt;
    if (b.tick <= 0) {
      b.tick = 0.14;
      for (const g of st.grunts) if (dist(g, b) < 12 && Math.abs(wrap(ang(b, g) - b.yaw)) < 0.5) hurtGrunt(st, g, 9, b);
    }
  } else if (b.atkT > 0) {
    b.atkT -= dt;
    if (!b.hitDone && b.atkT < (mine ? 0.18 : 0.6)) { b.hitDone = true; swing(st, b, mine ? 1 : 0.5); if (mine) ev(st, 'swing', { x: b.x, z: b.z }); }
  } else if (atk && !b.dash) {
    b.atkT = mine ? 0.34 : 1.1; b.hitDone = false;
    if (near) b.yaw = ang(b, near);
  }
  collide(st, b, 1.1);
}
function spawnGrunt(st, big) {
  const L = st.beasts[st.active];
  for (let k = 0; k < 20; k++) {
    const a = random(st) * 6.283, r = 20 + random(st) * 8, o = { x: L.x + Math.sin(a) * r, z: L.z + Math.cos(a) * r };
    if (Math.abs(o.x) > ARENA - 2 || Math.abs(o.z) > ARENA - 2) continue;
    if (st.buildings.some((b) => b.alive && Math.abs(o.x - b.x) < b.w / 2 + 1.5 && Math.abs(o.z - b.z) < b.d / 2 + 1.5)) continue;
    st.grunts.push({ id: st.uid++, ...o, yaw: a + Math.PI, hp: big ? 240 : 32, max: big ? 240 : 32, big, shooter: !big && random(st) < 0.3, wind: 0, cd: 0.6 + random(st), hurtT: 0, speed: 0 });
    ev(st, 'spawn', { ...o, big });
    return;
  }
}
function updateGrunt(st, g, dt) {
  g.hurtT = Math.max(0, g.hurtT - dt); g.cd -= dt;
  const t = nearest(st.beasts.filter((b) => b.down <= 0), g);
  if (!t) return;
  const d = dist(g, t), reach = g.big ? 5 : g.shooter ? 13 : 2.8;
  g.speed = 0;
  if (g.wind > 0) {
    g.wind -= dt;
    if (g.wind <= 0) {
      g.cd = g.big ? 2 : 1.5 + random(st);
      if (g.shooter) shoot(st, { x: g.x, z: g.z, yaw: g.yaw, v: 15, dmg: 8, own: 'e', kind: 'rust', y: 1.5 });
      else {
        const r = g.big ? 6.5 : 3.4;
        for (const b of st.beasts) if (dist(b, g) < r) hurtBeast(st, b, g.big ? 24 : 9);
        if (g.big) ev(st, 'shock', { x: g.x, z: g.z, r, color: '#c2451e' });
      }
    }
    return;
  }
  g.yaw = turn(g.yaw, ang(g, t), dt * 7);
  if (d < reach) { if (g.cd <= 0) g.wind = g.big ? 0.95 : 0.5; }
  else if (g.hurtT <= 0) { const v = g.big ? 4.8 : 6.4; g.x += Math.sin(g.yaw) * v * dt; g.z += Math.cos(g.yaw) * v * dt; g.speed = v; }
  for (const o of st.grunts) if (o !== g) { const k = dist(o, g); if (k < 1.9 && k > 0.01) { g.x += ((g.x - o.x) / k) * dt * 5; g.z += ((g.z - o.z) / k) * dt * 5; } }
  if (d > 40) { const L = st.beasts[st.active], a = random(st) * 6.283; g.x = L.x + Math.sin(a) * 22; g.z = L.z + Math.cos(a) * 22; }
  collide(st, g, g.big ? 1.6 : 0.8);
}
function stepBeasts(st, inp, dt) {
  if (inp.slot >= 0) select(st, inp.slot);
  if (inp.nextPressed) for (let k = 1; k < 5; k++) { const i = (st.active + k) % 5; if (st.beasts[i].down <= 0) { select(st, i); break; } }
  st.spawnT -= dt;
  const cap = 6 + Math.floor(st.energy / 14);
  if (st.spawnT <= 0 && st.grunts.length < cap) { st.spawnT = Math.max(0.55, 1.35 - st.energy / 130); spawnGrunt(st, false); }
  if (st.energy >= 50 && !st.elite) { st.elite = true; spawnGrunt(st, true); ev(st, 'elite'); }
  st.beasts.forEach((b, i) => { if (st.phase === 'beasts') updateBeast(st, b, i, inp, dt); });
  for (const g of st.grunts) if (g.hp > 0 && st.phase === 'beasts') updateGrunt(st, g, dt);
  st.grunts = st.grunts.filter((g) => g.hp > 0);
  for (const s of st.shots) {
    if (s.own === 'p') {
      const t = nearest(st.grunts, s, 14);
      if (t) s.yaw = turn(s.yaw, ang(s, t), dt * s.homing);
      if (t && dist(t, s) < (t.big ? 2.2 : 1.4)) { hurtGrunt(st, t, s.dmg, s); s.life = 0; }
    } else {
      const t = nearest(st.beasts.filter((b) => b.down <= 0), s, 1.5);
      if (t) { hurtBeast(st, t, s.dmg); s.life = 0; }
    }
  }
  moveShots(st, dt);
  st.grunts = st.grunts.filter((g) => g.hp > 0);
  if (st.phase === 'beasts' && st.energy >= ENERGY_MAX) startMerge(st);
}
function moveShots(st, dt) {
  for (const s of st.shots) { s.life -= dt; s.x += Math.sin(s.yaw) * s.v * dt; s.z += Math.cos(s.yaw) * s.v * dt; }
  st.shots = st.shots.filter((s) => s.life > 0);
}

// ---------- Hợp thể ----------
export function startMerge(st) {
  st.phase = 'merge'; st.phaseT = 0; st.grunts = []; st.shots = [];
  for (const b of st.beasts) { b.down = 0; b.hp = b.max; b.dash = null; b.fireT = 0; }
  spawnGiants(st); ev(st, 'merge');
}
function spawnGiants(st) {
  st.robot = {
    x: PLAZA.x, z: PLAZA.z + 4, vx: 0, vz: 0, yaw: Math.PI, hp: ROBOT.hp, guard: 100, guarding: false, dodgeT: 0, dodgeCd: 0, iT: 0,
    atkT: 0, combo: 0, hitDone: true, comboT: 0, fireT: 0, tick: 0, shieldT: 0, heavyT: 0, heavyDone: true, dashT: 0, dashHit: false, hurtT: 0, castT: 0, cast: '',
    slots: Object.fromEntries(ORDER.map((id) => [BEASTS[id].slot, id])), cds: {},
  };
  st.boss = { x: LAKE.x, z: LAKE.z, yaw: 0, hp: BOSS.hp, armor: BOSS.armor, act: 'idle', move: '', t: 1.6, dir: 0, hit: false, hurtT: 0, ready: false, rage: false, speed: 0, last: '' };
  st.loose = []; st.shots = []; st.drumUsed = false; st.lastDetach = -99; st.finisher = null;
}
export function startBoss(st) { st.phase = 'boss'; st.phaseT = 0; wreck(st, st.boss.x, st.boss.z, 7); ev(st, 'fight'); }
export function retry(st) {
  st.retries++; st.events = [];
  if (st.loseAt === 'boss') { spawnGiants(st); startBoss(st); return st; }
  return Object.assign(createGame({ seed: st.rng, easy: st.easy }), { retries: st.retries });
}

// ---------- Trận robot ----------
export const has = (r, slot) => !!r.slots[slot];
export const missing = (r) => SLOTS.filter((s) => !r.slots[s]);

export function damageBoss(st, dmg, armorDmg = dmg * 0.5) {
  const b = st.boss;
  if (st.phase !== 'boss') return;
  const k = b.armor > 0 ? 0.4 : 1.25;
  b.hp = Math.max(1, b.hp - dmg * k); b.hurtT = 0.16;
  if (!b.rage && b.hp < BOSS.hp * 0.5) { b.rage = true; ev(st, 'rage'); }
  if (b.armor > 0) {
    b.armor = Math.max(0, b.armor - armorDmg);
    if (b.armor === 0 || b.hp <= 1) { b.armor = 0; breakArmor(st); }
  } else if (b.hp <= BOSS.hp * 0.15 && !b.ready) breakArmor(st);
}
function breakArmor(st) {
  const b = st.boss;
  b.act = 'stun'; b.move = ''; b.t = 6; b.ready = b.hp <= BOSS.hp * 0.15;
  if (b.ready) b.t = 9;
  st.hitstop = 0.16; ev(st, b.ready ? 'ready' : 'armorBreak', { x: b.x, z: b.z });
}
export function detach(st, slot) {
  const r = st.robot;
  if (slot === 'than' || !r.slots[slot] || missing(r).length >= 2 || st.loose.length >= 2) return false;
  let id = r.slots[slot];
  r.slots[slot] = null; st.lastDetach = st.time;
  if (id === 'trong') { st.drumUsed = false; ev(st, 'drumLost', { slot }); return true; }
  const away = ang(st.boss, r) + (random(st) - 0.5) * 2.2, d = 17 + random(st) * 6;
  const p = { x: r.x + Math.sin(away) * d, z: r.z + Math.cos(away) * d };
  keepInside(p, 8);
  if (dist(p, r) < 9) { p.x = r.x - Math.sin(away) * d; p.z = r.z - Math.cos(away) * d; keepInside(p, 8); }
  st.loose.push({ id, slot, x: p.x, z: p.z, fx: r.x, fz: r.z, t: 0 });
  st.partsLost++; ev(st, 'detach', { id, slot, x: r.x, z: r.z });
  return true;
}
function fitDrum(st) {
  const r = st.robot, slot = missing(r)[0];
  if (!slot || st.drumUsed) return;
  r.slots[slot] = 'trong'; st.drumUsed = true; r.cds[slot] = 0; ev(st, 'fit', { slot, id: 'trong' });
}
export function hitRobot(st, dmg, heavy) {
  const r = st.robot;
  if (r.iT > 0 || r.shieldT > 0 || st.phase !== 'boss') { ev(st, r.shieldT > 0 ? 'shielded' : 'evade', { x: r.x, z: r.z }); return false; }
  if (st.easy) dmg *= 0.55;
  const facing = Math.abs(wrap(ang(r, st.boss) - r.yaw)) < 1.3;
  if (r.guarding && r.guard > 0 && facing) {
    const cut = has(r, 'tayTrai') ? 0.82 : 0.55;
    r.guard = Math.max(0, r.guard - (heavy ? 48 : 24)); r.hp -= dmg * (1 - cut) * (heavy ? 1.5 : 1);
    if (r.guard === 0) { r.guarding = false; ev(st, 'guardBreak', { x: r.x, z: r.z }); }
    ev(st, 'block', { x: r.x, z: r.z }); st.hitstop = 0.05;
  } else {
    r.hp -= dmg; r.hurtT = 0.45; r.atkT = 0; r.heavyT = 0; r.fireT = 0; st.hitstop = 0.09;
    const a = ang(st.boss, r); r.vx += Math.sin(a) * (heavy ? 34 : 16); r.vz += Math.cos(a) * (heavy ? 34 : 16);
    ev(st, 'robotHit', { x: r.x, z: r.z, heavy });
    if (heavy && st.time - st.lastDetach > 13) {
      const c = SLOTS.filter((s) => s !== 'than' && r.slots[s]);
      detach(st, c[Math.floor(random(st) * c.length)]);
    }
    r.iT = 0.5;
  }
  if (r.hp <= 0) { r.hp = 0; st.phase = 'lose'; st.phaseT = 0; st.loseAt = 'boss'; ev(st, 'lose'); }
  return true;
}
function robotSkill(st, i) {
  const r = st.robot, b = st.boss, slot = SLOTS[i], id = r.slots[slot];
  if (!id) { ev(st, 'noPart', { slot }); return; }
  if ((r.cds[slot] || 0) > 0 || r.hurtT > 0 || r.heavyT > 0 || r.dashT > 0 || r.fireT > 0) return;
  r.cds[slot] = partInfo(id).bcd; r.yaw = ang(r, b); r.atkT = 0; r.castT = 0.6; r.cast = id;
  ev(st, 'skill', { id, x: r.x, z: r.z, yaw: r.yaw, big: true });
  const d = dist(r, b);
  if (id === 'rong') { r.fireT = 1.5; r.tick = 0; }
  if (id === 'trau') { r.heavyT = 0.75; r.heavyDone = false; }
  if (id === 'lac') for (let k = -2; k <= 2; k++) shoot(st, { x: r.x + Math.cos(r.yaw) * 4, z: r.z - Math.sin(r.yaw) * 4, y: 12, yaw: r.yaw + k * 0.3, v: 42, dmg: 24, own: 'p', kind: 'feather', homing: 5 });
  if (id === 'ho') { r.dashT = 0.42; r.dashHit = false; r.iT = Math.max(r.iT, 0.5); }
  if (id === 'rua') { r.shieldT = 3.5; ev(st, 'shock', { x: r.x, z: r.z, r: 17, color: BEASTS.rua.color }); wreck(st, r.x, r.z, 11); if (d < 18) damageBoss(st, 45); }
  if (id === 'trong') {
    ev(st, 'shock', { x: r.x, z: r.z, r: 20, color: DRUM.color });
    if (d < 20) { damageBoss(st, 30); if (b.act === 'wind') { b.act = 'recover'; b.t = 1.6; ev(st, 'interrupt', { x: b.x, z: b.z }); } }
  }
}
function updateRobot(st, inp, dt) {
  const r = st.robot, b = st.boss;
  for (const k of ['dodgeCd', 'iT', 'hurtT', 'shieldT', 'castT', 'comboT']) r[k] = Math.max(0, r[k] - dt);
  for (const s of SLOTS) if (r.cds[s] > 0) r.cds[s] = Math.max(0, r.cds[s] - dt);
  if (inp.fitPressed) fitDrum(st);
  if (inp.slot >= 0) robotSkill(st, inp.slot);
  if (st.phase !== 'boss') return;
  const legs = (has(r, 'chanPhai') ? 1 : 0.72) * (has(r, 'chanTrai') ? 1 : 0.72);
  const busy = r.heavyT > 0 || r.hurtT > 0 || r.dashT > 0;
  r.guarding = inp.guard && !busy && r.atkT <= 0 && r.fireT <= 0 && r.dodgeT <= 0 && r.guard > 0;
  if (!r.guarding) r.guard = Math.min(100, r.guard + dt * 16);
  if (inp.dodgePressed && r.dodgeCd <= 0 && !busy) {
    const l = Math.hypot(inp.mx, inp.mz), back = ang(b, r);
    const dx = l > 0.1 ? inp.mx / l : Math.sin(back), dz = l > 0.1 ? inp.mz / l : Math.cos(back);
    r.vx = dx * 46 * legs; r.vz = dz * 46 * legs; r.dodgeT = 0.38; r.iT = Math.max(r.iT, 0.46); r.dodgeCd = 1; r.atkT = 0; r.fireT = 0;
    ev(st, 'dodge', { x: r.x, z: r.z, big: true });
  }
  r.dodgeT = Math.max(0, r.dodgeT - dt);
  if (r.dashT > 0) {
    r.dashT -= dt; const a = ang(r, b); r.yaw = a;
    if (dist(r, b) > 9.5) { r.vx = Math.sin(a) * 62; r.vz = Math.cos(a) * 62; }
    else { r.vx *= 0.5; r.vz *= 0.5; if (!r.dashHit) { r.dashHit = true; damageBoss(st, 70); ev(st, 'bossHit', { x: b.x, z: b.z, y: 9, heavy: true }); st.hitstop = 0.08; } }
  } else if (r.dodgeT <= 0) {
    const v = ROBOT.speed * legs * (r.guarding ? 0.4 : r.atkT > 0 || r.fireT > 0 ? 0.35 : 1) * (busy ? 0 : 1), k = 1 - Math.exp(-dt * (busy ? 5 : 7));
    r.vx += (inp.mx * v - r.vx) * k; r.vz += (inp.mz * v - r.vz) * k;
  }
  r.x += r.vx * dt; r.z += r.vz * dt;
  const face = dist(r, b) < 34 || r.guarding ? ang(r, b) : Math.hypot(r.vx, r.vz) > 2 ? Math.atan2(r.vx, r.vz) : r.yaw;
  r.yaw = turn(r.yaw, face, dt * 7);
  if (r.heavyT > 0) {
    r.heavyT -= dt;
    if (!r.heavyDone && r.heavyT < 0.3) {
      r.heavyDone = true;
      if (dist(r, b) < 17) { damageBoss(st, 75, 135); ev(st, 'bossHit', { x: b.x, z: b.z, y: 11, heavy: true }); st.hitstop = Math.max(st.hitstop, 0.12); }
    }
  }
  if (r.fireT > 0) {
    r.fireT -= dt; r.tick -= dt;
    if (r.tick <= 0) { r.tick = 0.18; if (dist(r, b) < 24 && Math.abs(wrap(ang(r, b) - r.yaw)) < 0.6) { damageBoss(st, 15); ev(st, 'burn', { x: b.x, z: b.z }); } }
  }
  if (r.atkT > 0) {
    r.atkT -= dt;
    if (!r.hitDone && r.atkT < 0.24) {
      r.hitDone = true;
      const last = r.combo === 2, ok = last ? (has(r, 'tayPhai') + has(r, 'tayTrai')) / 2 : has(r, r.combo === 0 ? 'tayPhai' : 'tayTrai') ? 1 : 0;
      const dmg = (last ? 46 : 24) * (0.35 + 0.65 * ok);
      if (dist(r, b) < 14.5) { damageBoss(st, dmg); ev(st, 'bossHit', { x: b.x, z: b.z, y: 11, heavy: last }); st.hitstop = Math.max(st.hitstop, last ? 0.08 : 0.04); }
      else ev(st, 'swing', { x: r.x, z: r.z, big: true });
    }
  } else if (inp.attack && !busy && !r.guarding && r.fireT <= 0 && r.dodgeT <= 0) {
    r.combo = r.comboT > 0 ? (r.combo + 1) % 3 : 0; r.atkT = r.combo === 2 ? 0.62 : 0.46; r.comboT = 1; r.hitDone = false;
    if (dist(r, b) > 9) { const a = ang(r, b); r.vx += Math.sin(a) * 9; r.vz += Math.cos(a) * 9; }
  }
  const d = dist(r, b);
  if (d < 8.5) { const a = ang(b, r); r.x = b.x + Math.sin(a) * 8.5; r.z = b.z + Math.cos(a) * 8.5; }
  keepInside(r);
  wreck(st, r.x, r.z, 3);
  for (const p of st.loose) p.t += dt;
  st.loose = st.loose.filter((p) => {
    if (p.t < 0.8 || dist(p, r) > 7) return true;
    if (r.slots[p.slot] === 'trong') st.drumUsed = false;
    r.slots[p.slot] = p.id; r.cds[p.slot] = 0; ev(st, 'attach', { id: p.id, slot: p.slot, x: r.x, z: r.z });
    return false;
  });
}
function chooseMove(st) {
  const b = st.boss, d = dist(b, st.robot), q = random(st);
  let m = d < 15 ? (q < 0.5 ? 'sweep' : q < 0.85 ? 'slam' : 'bolt') : d < 34 ? (q < 0.45 ? 'charge' : q < 0.8 ? 'bolt' : '') : q < 0.6 ? 'bolt' : 'charge';
  if (m === b.last && m !== 'sweep') m = d < 15 ? 'sweep' : 'bolt';
  return m;
}
function updateBoss(st, dt) {
  const b = st.boss, r = st.robot, fast = b.rage ? 0.8 : 1;
  b.hurtT = Math.max(0, b.hurtT - dt); b.t -= dt; b.speed = 0;
  const M = MOVES[b.move];
  if (b.act === 'stun') {
    if (b.t <= 0) {
      if (b.ready) { b.hp = Math.max(b.hp, BOSS.hp * 0.25); b.ready = false; }
      b.armor = BOSS.armor * 0.65; b.act = 'idle'; b.t = 0.8; ev(st, 'armorBack', { x: b.x, z: b.z });
    }
  } else if (b.act === 'idle') {
    b.yaw = turn(b.yaw, ang(b, r), dt * 3.2);
    const d = dist(b, r);
    if (d > 11) { const v = b.rage ? 9 : 7; b.x += Math.sin(b.yaw) * v * dt; b.z += Math.cos(b.yaw) * v * dt; b.speed = v; }
    if (b.t <= 0) {
      const m = chooseMove(st);
      if (!m) b.t = 0.6;
      else { b.move = b.last = m; b.act = 'wind'; b.t = b.wind = MOVES[m].wind * fast; b.hit = false; b.yaw = ang(b, r); ev(st, 'telegraph', { move: m }); }
    }
  } else if (b.act === 'wind') {
    if (b.t > b.wind * 0.35) b.yaw = turn(b.yaw, ang(b, r), dt * 4);
    b.dir = b.yaw;
    if (b.t <= 0) {
      if (b.move === 'sweep') { if (dist(b, r) < M.range && Math.abs(wrap(ang(b, r) - b.yaw)) < M.arc) hitRobot(st, M.dmg, false); ev(st, 'sweep', { x: b.x, z: b.z, yaw: b.yaw }); }
      if (b.move === 'slam') { ev(st, 'shock', { x: b.x, z: b.z, r: M.range, color: '#d23a1c', heavy: true }); wreck(st, b.x, b.z, 13); if (dist(b, r) < M.range) hitRobot(st, M.dmg, true); }
      if (b.move === 'bolt') {
        const n = b.rage ? 2 : 1;
        for (let i = -n; i <= n; i++) shoot(st, { x: b.x + Math.sin(b.yaw) * 5, z: b.z + Math.cos(b.yaw) * 5, y: 11, yaw: ang(b, r) + i * 0.2, v: 34, dmg: M.dmg, own: 'e', kind: 'rust' });
        ev(st, 'bolt', { x: b.x, z: b.z });
      }
      if (b.move === 'charge') { b.act = 'dash'; b.t = M.dash; ev(st, 'charge', { x: b.x, z: b.z }); }
      else if (st.phase === 'boss' && b.act === 'wind') { b.act = 'recover'; b.t = M.recover * fast; }
    }
  } else if (b.act === 'dash') {
    b.x += Math.sin(b.dir) * M.speed * dt; b.z += Math.cos(b.dir) * M.speed * dt; b.speed = M.speed;
    wreck(st, b.x, b.z, 5);
    if (!b.hit && dist(b, r) < 9.5) { b.hit = true; hitRobot(st, M.dmg, true); b.t = Math.min(b.t, 0.1); }
    if (b.t <= 0) { b.act = 'recover'; b.t = M.recover * fast; }
  } else if (b.act === 'recover' && b.t <= 0) { b.act = 'idle'; b.t = (b.rage ? 0.25 : 0.6) + random(st) * 0.5; b.move = ''; }
  keepInside(b); wreck(st, b.x, b.z, 3);
}
function stepBoss(st, inp, dt) {
  const b = st.boss, r = st.robot;
  if (b.ready && b.act === 'stun' && (inp.finishPressed || inp.attackPressed)) {
    st.phase = 'finisher'; st.phaseT = 0; st.shots = []; r.fireT = r.atkT = 0; r.guarding = false; r.vx = r.vz = 0;
    st.finisher = { beat: 0, t: 0, marks: [] }; ev(st, 'finisher'); return;
  }
  updateRobot(st, inp, dt);
  if (st.phase === 'boss') updateBoss(st, dt);
  for (const s of st.shots) {
    if (s.own === 'p') { s.yaw = turn(s.yaw, ang(s, b), dt * s.homing); if (dist(s, b) < 5) { s.life = 0; damageBoss(st, s.dmg); ev(st, 'bossHit', { x: b.x, z: b.z, y: 12, heavy: false }); } }
    else if (dist(s, r) < 4 && st.phase === 'boss') { s.life = 0; hitRobot(st, s.dmg, false); }
  }
  moveShots(st, dt);
}
export function judge(offset) { const o = Math.abs(offset); return o <= 0.1 ? 2 : o <= 0.22 ? 1 : 0; }
function stepFinisher(st, inp, dt) {
  const f = st.finisher; f.t += dt;
  const mark = (score) => { f.marks.push(score); f.beat++; f.t = -BEAT_GAP; ev(st, 'beat', { score, n: f.beat }); };
  if (f.beat < 3) {
    if ((inp.attackPressed || inp.finishPressed) && f.t > 0.25) mark(judge(f.t - BEAT));
    else if (f.t > BEAT + 0.25) mark(0);
  } else if (f.t > 0) {
    if (f.marks.reduce((a, c) => a + c, 0) >= 3) { st.phase = 'win'; st.phaseT = 0; st.boss.hp = 0; ev(st, 'slash', { x: st.boss.x, z: st.boss.z }); }
    else {
      const b = st.boss; st.phase = 'boss'; st.finisher = null;
      b.hp = BOSS.hp * 0.22; b.armor = BOSS.armor * 0.4; b.ready = false; b.act = 'idle'; b.t = 1.2; ev(st, 'finisherFail');
    }
  }
}

export const NO_INPUT = { mx: 0, mz: 0, attack: false, attackPressed: false, guard: false, dodgePressed: false, skillPressed: false, nextPressed: false, slot: -1, fitPressed: false, finishPressed: false, skipPressed: false };
export function step(st, input, dt) {
  const inp = { ...NO_INPUT, ...input };
  dt = Math.min(dt, 1 / 30);
  if (st.hitstop > 0) { st.hitstop -= dt; return st; }
  st.phaseT += dt;
  if (st.phase === 'beasts' || st.phase === 'boss') st.time += dt;
  if (st.phase === 'beasts') stepBeasts(st, inp, dt);
  else if (st.phase === 'merge') { if (inp.skipPressed || st.phaseT >= MERGE_TIME) startBoss(st); }
  else if (st.phase === 'boss') stepBoss(st, inp, dt);
  else if (st.phase === 'finisher') stepFinisher(st, inp, dt);
  return st;
}
