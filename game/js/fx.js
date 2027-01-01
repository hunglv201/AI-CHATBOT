// Hiệu ứng: hạt và vệt kiếm dùng vfx-kit của 3AGameFactory; vòng sóng và vùng báo đòn tự dựng.
import * as THREE from 'three';
import { A3GameVfxDirector, A3GameVfxPreset as V, A3GameTrailRibbon } from '../vendor/3agamefactory/vfx-kit.js';
import { MOVES } from './logic.js';

const sphere = { emitterShape: 'sphere', startPositionAsDirection: true };
// Chỉnh các mẫu của 3AGameFactory về cỡ robot; bản có đuôi "S" dành cho linh thú.
const SET = {
  spark: { ...V.MELEE_IMPACT, ...sphere, emitterRadius: [0.2, 1.4], maxParticles: 160, lifetime: [0.14, 0.34], size: [0.8, 2.2], speed: [10, 30] },
  streak: { ...V.BULLET_IMPACT, ...sphere, emitterRadius: [0.1, 0.8], maxParticles: 320, lifetime: [0.25, 0.7], size: [0.22, 0.5], speed: [18, 52], gravity: [0, -38, 0], stretchBySpeed: { factor: 0.07, maxStretch: 9 } },
  ring: { ...V.SHOCK_RING, maxParticles: 16, lifetime: [0.18, 0.3], size: [4, 6] },
  block: { ...V.BLOCK_SPARK, ...sphere, emitterRadius: [0.5, 2.2], maxParticles: 160, size: [0.3, 0.6], speed: [14, 36], lifetime: [0.18, 0.42] },
  dust: { ...V.IMPACT_DUST, maxParticles: 260, lifetime: [0.6, 1.5], size: [2.2, 4.8], speed: [3, 10], direction: [[-1, 1], [0.1, 0.6], [-1, 1]], colorStart: ['#e6cda4', '#c9ab82'], colorEnd: ['#a68a68'], opacityOverLife: [0.6, 0] },
  boom: { ...V.EXPLOSION, maxParticles: 300, lifetime: [0.35, 0.95], size: [2, 5.5], speed: [10, 40], emitterRadius: [0.4, 3] },
  fire: { ...V.FIRE_PLUME, maxParticles: 520, emitterShape: 'point', lifetime: [0.3, 0.55], size: [1.4, 3.4], sizeOverLife: [0.5, 1.6], speed: [38, 54], gravity: [0, 5, 0], emissionOverTime: 0 },
  pick: { ...V.PICKUP_SPARKLE, maxParticles: 260, size: [0.4, 1], speed: [5, 14], emitterRadius: [1, 5], gravity: [0, -2, 0] },
  smoke: { ...V.SMOKE_PLUME, maxParticles: 160, size: [2, 4], speed: [3, 7], emissionOverTime: 0 },
  mote: { ...V.LIGHT_ARROW_MOTES, maxParticles: 320, size: [0.5, 1.1], speed: [0.5, 3], emissionOverTime: 0 },
  chunk: { maxParticles: 200, lifetime: [0.7, 1.4], size: [0.5, 1.5], sizeOverLife: [1, 0.5], opacityOverLife: [1, 1], colorStart: ['#d9bd8c', '#b5482c', '#a08a70'], speed: [8, 26], direction: [[-1, 1], [0.5, 1.6], [-1, 1]], gravity: [0, -42, 0], rotationSpeed: [-8, 8], renderMode: 'mesh', blending: 'normal' },
};
const small = (c) => { const m = (v, k) => (Array.isArray(v) ? v.map((x) => x * k) : v * k); return { ...c, size: m(c.size, 0.26), speed: m(c.speed, 0.36), ...(c.emitterRadius ? { emitterRadius: m(c.emitterRadius, 0.3) } : {}) }; };

export class FX {
  constructor(scene) {
    this.scene = scene; this.dir = new A3GameVfxDirector({ seed: 11 }); scene.add(this.dir.container);
    for (const [n, c] of Object.entries(SET)) {
      if (n === 'chunk') c.geometry = new THREE.BoxGeometry(1, 1, 1);
      this.dir.register(n, c); if (!['ring', 'smoke', 'chunk'].includes(n)) this.dir.register(n + 'S', { ...small(c) });
    }
    this.rings = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 56), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); return { m, t: 1, d: 1 }; });
    const tm = () => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const flat = (g) => { g.rotateX(-Math.PI / 2); return g; };
    const mk = (g) => { const m = new THREE.Mesh(g, tm()); m.visible = false; m.renderOrder = 2; scene.add(m); return m; };
    const arc = MOVES.sweep.arc; this.warn = {
      sweep: [mk(flat(new THREE.CircleGeometry(MOVES.sweep.range, 32, -Math.PI / 2 - arc, arc * 2))), mk(flat(new THREE.CircleGeometry(MOVES.sweep.range, 32, -Math.PI / 2 - arc, arc * 2)))],
      slam: [mk(flat(new THREE.CircleGeometry(MOVES.slam.range, 48))), mk(flat(new THREE.CircleGeometry(MOVES.slam.range, 48)))],
      charge: [mk(flat(new THREE.PlaneGeometry(11, 1).translate(0, -0.5, 0))), mk(flat(new THREE.PlaneGeometry(11, 1).translate(0, -0.5, 0)))],
    };
    this.shots = Array.from({ length: 30 }, () => { const o = { p: new THREE.Mesh(new THREE.ConeGeometry(0.35, 2.4, 4).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#7ffff0', toneMapped: false })), e: new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: '#ff7a1c', toneMapped: false })) }; o.p.visible = o.e.visible = false; scene.add(o.p, o.e); return o; });
    this.beacon = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.6, 46, 12, 1, true), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.position.y = 23; m.visible = false; scene.add(m); return m; });
    this.ribbon = new A3GameTrailRibbon({ segments: 22, width: 9, color: '#dffff8', endColor: '#2fc7b4', opacity: 0.95 }); this.ribbon.object3D.visible = false; scene.add(this.ribbon.object3D);
  }
  play(n, x, y, z, count, o = {}) { this.dir.play(n, { position: [x, y, z], count, ...o }); }
  ring(x, z, r, color, d = 0.5, y = 0.25) { const o = this.rings.reduce((a, b) => (b.t / b.d > a.t / a.d ? b : a)); o.t = 0; o.d = d; o.r = r; o.m.position.set(x, y, z); o.m.material.color.set(color); o.m.visible = true; }
  impact(x, y, z, heavy) { this.play('spark', x, y, z, heavy ? 26 : 12); this.play('streak', x, y, z, heavy ? 46 : 18); this.play('ring', x, y, z, heavy ? 2 : 1, { scale: heavy ? 1.7 : 1 }); if (heavy) this.play('chunk', x, y, z, 8, { scale: 0.6 }); }
  telegraph(b) {
    for (const k in this.warn) { const on = !!b && b.act === 'wind' && b.move === k; for (const m of this.warn[k]) m.visible = on; if (!on) continue;
      const q = 1 - b.t / b.wind, [A, F] = this.warn[k], c = MOVES[k].heavy ? '#ff3b1f' : '#25d6c0'; A.material.color.set(c); F.material.color.set(c); A.material.opacity = 0.24; F.material.opacity = 0.42;
      for (const m of [A, F]) { m.position.set(b.x, m === A ? 0.32 : 0.36, b.z); m.rotation.y = b.yaw; }
      if (k === 'charge') { const L = MOVES.charge.speed * MOVES.charge.dash; A.scale.set(1, 1, L); F.scale.set(1, 1, Math.max(0.01, L * q)); } else F.scale.setScalar(Math.max(0.01, q)); }
  }
  syncShots(list, big) {
    this.shots.forEach((o, i) => { const s = list[i]; o.p.visible = !!s && s.own === 'p'; o.e.visible = !!s && s.own === 'e'; if (!s) return; const m = s.own === 'p' ? o.p : o.e, y = s.y; m.position.set(s.x, y, s.z); m.rotation.set(0, s.yaw, 0); m.scale.setScalar(big ? (s.own === 'p' ? 1.8 : 1.7) : s.own === 'p' ? 0.7 : 0.4); this.play(s.own === 'p' ? (big ? 'mote' : 'moteS') : big ? 'sparkS' : 'streakS', s.x, y, s.z, 1); });
  }
  beacons(loose, t, color) { this.beacon.forEach((m, i) => { const p = loose[i]; m.visible = !!p && p.t > 0.7; if (!m.visible) return; m.position.x = p.x; m.position.z = p.z; m.material.color.set(color(p)); m.material.opacity = 0.26 + Math.sin(t * 5) * 0.08; }); }
  update(dt, cam) {
    for (const o of this.rings) { if (!o.m.visible) continue; o.t += dt; const q = o.t / o.d; if (q >= 1) { o.m.visible = false; continue; } o.m.scale.setScalar(o.r * (1 - (1 - q) ** 3)); o.m.material.opacity = (1 - q) * 0.9; }
    this.dir.update(dt, cam);
  }
}
