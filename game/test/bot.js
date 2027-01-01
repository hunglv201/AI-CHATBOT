// Bot chơi cả trận; skill 0..1 là xác suất phản ứng đúng với đòn của trùm.
import { createGame, step, BEASTS, SLOTS, BEAT } from '../js/logic.js';
export function play({ seed = 1, easy = false, skill = 0.7, max = 900, mash = false } = {}) {
  const st = createGame({ seed, easy }); let h = seed * 97, react = false, lastAct = '';
  const rnd = () => ((h = (h * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const marks = {}; const dt = 1 / 60; let t = 0;
  for (; t < max && st.phase !== 'win' && st.phase !== 'lose'; t += dt) {
    const i = {}; const go = (a, b, s = 1) => { const d = Math.hypot(b.x - a.x, b.z - a.z) || 1; i.mx = s * (b.x - a.x) / d; i.mz = s * (b.z - a.z) / d; };
    if (!marks[st.phase]) marks[st.phase] = t;
    if (st.phase === 'beasts') {
      const b = st.beasts[st.active], g = [...st.grunts].sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z))[0];
      if (g) { const d = Math.hypot(g.x - b.x, g.z - b.z); if (d > BEASTS[b.id].range * 0.8) go(b, g); i.attack = d < 6; i.skillPressed = d < 9 && rnd() < 0.05; }
      if (b.hp < b.max * 0.3) i.nextPressed = true;
    } else if (st.phase === 'merge') i.skipPressed = true;
    else if (st.phase === 'boss') {
      const r = st.robot, b = st.boss, d = Math.hypot(r.x - b.x, r.z - b.z);
      if (b.act !== lastAct) { lastAct = b.act; if (b.act === 'wind') react = rnd() < skill; }
      if (!mash && b.act === 'wind' && react) { if (b.move === 'slam' || b.move === 'charge') { if (b.t < 0.15) { i.dodgePressed = true; i.mx = Math.cos(b.yaw); i.mz = -Math.sin(b.yaw); } } else i.guard = true; }
      else if (!mash && st.loose.length && b.act !== 'stun') { go(r, st.loose[0]); }
      else { if (d > 12) go(r, b); i.attack = d < 14; i.attackPressed = b.ready; if (rnd() < 0.04) i.slot = Math.floor(rnd() * 5); if (rnd() < 0.01) i.fitPressed = true; }
    } else if (st.phase === 'finisher') i.attackPressed = Math.abs(st.finisher.t - BEAT) < 0.02;
    step(st, i, dt); st.events = [];
  }
  return { st, t, marks };
}
if (process.argv[2] === 'run') for (const [n, o] of Object.entries({ gioi: { skill: .9 }, vua: { skill: .65 }, de: { skill: .4, easy: true }, bamloan: { mash: true } }))
  for (let s = 1; s <= 6; s++) { const { st, t, marks } = play({ seed: s, ...o }); console.log(n, s, st.phase, 'tổng', t | 0, 'linh thú', marks.boss | 0, 'hp', st.robot?.hp | 0, 'trùm', st.boss?.hp | 0, 'mất', st.partsLost); }
