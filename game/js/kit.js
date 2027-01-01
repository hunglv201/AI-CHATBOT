// Gộp nhiều khối hình học thành một lưới có màu theo đỉnh: mỗi bộ phận cứng chỉ tốn một lần vẽ.
import * as THREE from 'three';
const cache = new Map();
const geo = (k, f) => { if (!cache.has(k)) { const g = f(); cache.set(k, g.index ? g.toNonIndexed() : g); } return cache.get(k); };
function chamfer(w, h, d, b) {
  b = Math.min(b, w * 0.3, h * 0.3, d * 0.3);
  const s = new THREE.Shape(), x = w / 2 - b, y = h / 2 - b;
  s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 1 });
  g.translate(0, 0, -(d / 2 - b)); return g;
}
export const makeSolid = () => new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.38, roughness: 0.4 });
export const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
export class Kit {
  constructor() { this.parts = [[], []]; this.stack = [new THREE.Matrix4()]; }
  at(o, fn) { this.stack.push(this.stack.at(-1).clone().multiply(mat(o))); fn(this); this.stack.pop(); return this; }
  add(g, color, o = {}) { this.parts[o.glow ? 1 : 0].push([g, new THREE.Color(color), this.stack.at(-1).clone().multiply(mat(o))]); return this; }
  box(c, w, h, d, o = {}) { const b = o.b ?? 0.12 * Math.min(w, h, d) + 0.03; return this.add(geo(`b${w},${h},${d},${b}`, () => chamfer(w, h, d, b)), c, o); }
  cyl(c, a, b, h, n = 8, o = {}) { return this.add(geo(`c${a},${b},${h},${n}`, () => new THREE.CylinderGeometry(a, b, h, n)), c, o); }
  taper(c, a, b, h, o = {}) { return this.add(geo(`t${a},${b},${h}`, () => { const g = new THREE.CylinderGeometry(a * 0.707, b * 0.707, h, 4); g.rotateY(Math.PI / 4); return g; }), c, o); }
  cone(c, r, h, n = 6, o = {}) { return this.add(geo(`k${r},${h},${n}`, () => new THREE.ConeGeometry(r, h, n)), c, o); }
  sph(c, r, o = {}, n = 10) { return this.add(geo(`s${r},${n}`, () => new THREE.SphereGeometry(r, n, Math.max(5, n * 0.7 | 0))), c, o); }
  tor(c, r, t, arc = Math.PI * 2, o = {}) { return this.add(geo(`o${r},${t},${arc}`, () => new THREE.TorusGeometry(r, t, 6, 14, arc)), c, o); }
  build(material) {
    const out = new THREE.Group();
    this.parts.forEach((list, glow) => {
      if (!list.length) return;
      let n = 0; for (const [g] of list) n += g.attributes.position.count;
      const P = new Float32Array(n * 3), C = new Float32Array(n * 3); let k = 0; const v = new THREE.Vector3();
      for (const [g, c, m] of list) { const p = g.attributes.position; for (let i = 0; i < p.count; i++, k += 3) { v.fromBufferAttribute(p, i).applyMatrix4(m); P[k] = v.x; P[k + 1] = v.y; P[k + 2] = v.z; C[k] = c.r; C[k + 1] = c.g; C[k + 2] = c.b; } }
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('color', new THREE.BufferAttribute(C, 3)); G.computeVertexNormals();
      const mesh = new THREE.Mesh(G, glow ? glowMat : material); mesh.castShadow = !glow; mesh.receiveShadow = !glow; out.add(mesh);
    });
    return out;
  }
}
function mat(o) {
  const s = o.s ?? 1;
  return new THREE.Matrix4().compose(new THREE.Vector3(o.x || 0, o.y || 0, o.z || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0)), new THREE.Vector3((o.sx ?? 1) * s, (o.sy ?? 1) * s, (o.sz ?? 1) * s));
}
