import * as THREE from 'three';
import { LAKE, PLAZA } from './logic.js';

function canvas(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const facade = () => canvas(128, 256, (g, w, h) => {
  g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h);
  for (let f = 0; f < 3; f++) {
    const y = f * 72 + 10;
    for (const x of [16, 72]) { g.fillStyle = '#3f6f63'; g.fillRect(x, y, 40, 42); g.fillStyle = '#26383f'; g.fillRect(x + 5, y + 4, 13, 34); g.fillRect(x + 22, y + 4, 13, 34); g.fillStyle = f === 1 && x < 20 ? '#ffd27a' : '#54767c'; g.fillRect(x + 5, y + 4, 13, 12); }
    g.fillStyle = '#c9b797'; g.fillRect(6, y + 46, w - 12, 5); g.fillStyle = '#6b5a4a'; for (let x = 8; x < w - 8; x += 8) g.fillRect(x, y + 50, 2, 12); g.fillRect(6, y + 60, w - 12, 3);
  }
  g.fillStyle = '#7d2b1e'; g.fillRect(6, 222, w - 12, 10); g.fillStyle = '#4b5a5c'; g.fillRect(12, 232, w - 24, 24);
});
const glass = () => canvas(128, 256, (g, w, h) => { g.fillStyle = '#e8f0ea'; g.fillRect(0, 0, w, h); for (let y = 6; y < h; y += 16) for (let x = 6; x < w; x += 20) { g.fillStyle = ['#47707c', '#5c8a90', '#ffdc92', '#3a5d69'][(x * 7 + y * 3) % 11 % 4]; g.fillRect(x, y, 15, 10); } });
const ground = () => canvas(2048, 2048, (g, S) => {
  const k = S / 180, X = (v) => (v + 90) * k; g.fillStyle = '#8d8a72'; g.fillRect(0, 0, S, S); g.fillStyle = '#6a625c'; g.fillRect(X(-74), X(-74), 148 * k, 148 * k);
  g.strokeStyle = '#efe0b8'; g.lineWidth = 0.18 * k; g.setLineDash([1.6 * k, 1.6 * k]);
  for (let v = -70; v <= 70; v += 20) { g.beginPath(); g.moveTo(X(v), X(-74)); g.lineTo(X(v), X(74)); g.moveTo(X(-74), X(v)); g.lineTo(X(74), X(v)); g.stroke(); } g.setLineDash([]);
  for (let x = -60; x <= 60; x += 20) for (let z = -60; z <= 60; z += 20) { g.fillStyle = '#c9b99a'; g.fillRect(X(x - 6.8), X(z - 6.8), 13.6 * k, 13.6 * k); g.fillStyle = '#b5a383'; g.fillRect(X(x - 6.2), X(z - 6.2), 12.4 * k, 12.4 * k); g.fillStyle = '#efe6cf'; for (let i = 0; i < 5; i++) g.fillRect(X(x - 2.4 + i * 1.1), X(z + 7.2), 0.55 * k, 1.7 * k); }
  const disc = (c, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(X(c.x), X(c.z), r * k, 0, 7); g.fill(); };
  disc(PLAZA, 16, '#d9c7a0'); disc(PLAZA, 15, '#b9814a'); disc(PLAZA, 14.3, '#d8ab63');
  g.strokeStyle = '#8a5a26'; g.lineWidth = 0.22 * k; for (const r of [13.4, 11, 8.2, 7.6]) { g.beginPath(); g.arc(X(PLAZA.x), X(PLAZA.z), r * k, 0, 7); g.stroke(); }
  g.fillStyle = '#8a5a26'; for (let i = 0; i < 48; i++) { const a = i * Math.PI / 24; g.save(); g.translate(X(PLAZA.x) + Math.cos(a) * 12.2 * k, X(PLAZA.z) + Math.sin(a) * 12.2 * k); g.rotate(a); g.fillRect(-0.7 * k, -0.25 * k, 1.4 * k, 0.5 * k); g.restore(); }
  g.beginPath(); for (let i = 0; i < 28; i++) { const a = i * Math.PI / 14, r = (i % 2 ? 2.2 : 7) * k; g.lineTo(X(PLAZA.x) + Math.cos(a) * r, X(PLAZA.z) + Math.sin(a) * r); } g.fill();
  disc(LAKE, LAKE.r + 2.4, '#cdbb96'); disc(LAKE, LAKE.r + 1.2, '#6f8f4c');
});
const TINT = ['#f3c65c', '#e9a24e', '#f4e3bd', '#9cc7b4', '#e58b6d', '#f0d48a', '#b9d3c9', '#f6b98a'];

export function makeWorld(scene, renderer) {
  const SKY = ['#3f8fa8', '#f6c98a', '#f08f5f'];
  scene.fog = new THREE.Fog('#f2b98a', 110, 330);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color(SKY[0]) }, b: { value: new THREE.Color(SKY[1]) }, c: { value: new THREE.Color(SKY[2]) }, s: { value: new THREE.Vector3(-0.55, 0.26, -0.8).normalize() } },
    vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 v;uniform vec3 a,b,c,s;void main(){float h=v.y;vec3 k=mix(c,b,smoothstep(-.02,.16,h));k=mix(k,a,smoothstep(.12,.62,h));float d=dot(normalize(v),s);k+=vec3(1.,.75,.4)*(smoothstep(.9965,.9975,d)*.9+pow(max(d,0.),24.)*.28);float n=sin(v.x*9.+v.z*5.)*sin(v.y*60.+v.x*4.);k=mix(k,vec3(1.,.86,.72),smoothstep(.55,1.,n)*smoothstep(.06,.2,h)*(1.-smoothstep(.3,.5,h))*.45);gl_FragColor=vec4(k,1.);\n#include <colorspace_fragment>\n}' }));
  const env = new THREE.Scene(); env.add(sky.clone()); const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, 0.03, 1, 1000).texture; scene.environmentIntensity = 0.75;
  scene.add(sky);
  scene.add(new THREE.HemisphereLight('#bfe0e6', '#a8744c', 0.9));
  const sun = new THREE.DirectionalLight('#ffd6a0', 3.1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06;
  Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 10, far: 220 }); scene.add(sun, sun.target);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), new THREE.MeshStandardMaterial({ map: ground(), roughness: 0.95, metalness: 0, envMapIntensity: 0.4 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl);
  const far = new THREE.Mesh(new THREE.CircleGeometry(420, 40), new THREE.MeshStandardMaterial({ color: '#7f8f5c', roughness: 1 })); far.rotation.x = -Math.PI / 2; far.position.y = -0.3; scene.add(far);
  const water = new THREE.Mesh(new THREE.CircleGeometry(LAKE.r, 40), new THREE.MeshStandardMaterial({ color: '#2f7f78', roughness: 0.12, metalness: 0.3 })); water.rotation.x = -Math.PI / 2; water.position.set(LAKE.x, 0.06, LAKE.z); scene.add(water);
  // Núi đá vôi ở chân trời
  const hills = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 9, 6), new THREE.MeshStandardMaterial({ color: '#5d8a80', roughness: 1, flatShading: true }), 46), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  for (let i = 0; i < 46; i++) { const a = i * 0.1366 * 1.0 + (i % 3) * 0.05, r = 170 + (i * 37) % 70, h = 24 + (i * 53) % 46; M.compose(new THREE.Vector3(Math.sin(a) * r, -3, Math.cos(a) * r), Q, new THREE.Vector3(13 + (i * 17) % 12, h, 13)); hills.setMatrixAt(i, M); } hills.frustumCulled = false; scene.add(hills);
  return { sun, water, follow(p) { sun.target.position.set(p.x, 0, p.z); sun.position.set(p.x - 44, 58, p.z - 46 + 20); } };
}

// Nhà cửa: InstancedMesh, mỗi tòa có thể hạ thấp khi che camera hoặc sụp đổ.
export class City {
  constructor(scene) {
    this.scene = scene; this.box = new THREE.BoxGeometry(1, 1, 1); this.box.translate(0, 0.5, 0);
    const roof = new THREE.CylinderGeometry(0.577, 0.577, 1, 3, 1); roof.rotateX(Math.PI / 2); roof.rotateZ(Math.PI); roof.scale(1, 0.55, 1); roof.computeBoundingBox(); roof.translate(0, -roof.boundingBox.min.y, 0); this.roof = roof;
    const side = (map) => { const m = new THREE.MeshStandardMaterial({ map, roughness: 0.85 }), top = new THREE.MeshStandardMaterial({ color: '#b9a88c', roughness: 1 }); return [m, m, top, top, m, m]; };
    this.mats = [side(facade()), side(glass())]; this.roofMat = new THREE.MeshStandardMaterial({ color: '#b5482c', roughness: 0.8, flatShading: true });
    this.trunk = new THREE.CylinderGeometry(0.16, 0.24, 1.6, 5); this.trunk.translate(0, 0.8, 0); this.leaf = new THREE.IcosahedronGeometry(1.15, 0);
  }
  reset(buildings) {
    for (const m of this.meshes || []) { this.scene.remove(m); m.dispose(); }
    this.b = buildings.map((b) => ({ b, k: 1, dead: 0, tilt: (b.tint - 0.5) * 0.9 }));
    const n = [0, 0]; this.b.forEach((o) => { o.i = n[o.b.kind]++; });
    const mk = (g, m, c) => { const i = new THREE.InstancedMesh(g, m, Math.max(1, c)); i.castShadow = i.receiveShadow = true; i.frustumCulled = false; this.scene.add(i); return i; };
    this.walls = n.map((c, k) => mk(this.box, this.mats[k], c)); this.roofs = mk(this.roof, this.roofMat, n[0]);
    const T = []; for (let x = -70; x <= 70; x += 20) for (let z = -65; z <= 70; z += 10) if (Math.hypot(x - PLAZA.x, z - PLAZA.z) > 18 && Math.hypot(x - LAKE.x, z - LAKE.z) > 17) T.push([x + 2.6, z]); for (let i = 0; i < 12; i++) { const a = i * 0.5236; T.push([LAKE.x + Math.sin(a) * 15, LAKE.z + Math.cos(a) * 15]); }
    const tr = mk(this.trunk, new THREE.MeshStandardMaterial({ color: '#6b4a33', roughness: 1 }), T.length), lf = mk(this.leaf, new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), T.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), c = new THREE.Color();
    T.forEach(([x, z], i) => { const s = 0.85 + ((i * 31) % 10) / 20; M.compose(new THREE.Vector3(x, 0, z), Q, new THREE.Vector3(s, s, s)); tr.setMatrixAt(i, M); M.compose(new THREE.Vector3(x, 2.1 * s, z), Q, new THREE.Vector3(s, s * 1.1, s)); lf.setMatrixAt(i, M); lf.setColorAt(i, c.set(i % 7 === 0 ? '#d9492c' : i % 2 ? '#5f8f3f' : '#7ba548')); });
    this.meshes = [...this.walls, this.roofs, tr, lf];
    this.b.forEach((o) => { c.set(o.b.kind ? '#dfeee6' : TINT[Math.floor(o.b.tint * 7.99)]); this.walls[o.b.kind].setColorAt(o.i, c); this.place(o); });
  }
  place(o) {
    const { b } = o, M = City.M, d = o.dead, h = Math.max(0.05, b.h * o.k * (1 - d * 0.86)); City.Q.setFromEuler(City.E.set(d * o.tilt * 0.5, 0, d * o.tilt * 0.35));
    M.compose(City.P.set(b.x, d * -0.2, b.z), City.Q, City.S.set(b.w, h, b.d)); this.walls[b.kind].setMatrixAt(o.i, M); this.walls[b.kind].instanceMatrix.needsUpdate = true;
    if (!b.kind) { const r = o.k > 0.9 && !d && b.tint < 0.62 ? 1 : 0.001; M.compose(City.P.set(b.x, h, b.z), City.Q, City.S.set(b.w * 1.1 * r, 1.9 * r, b.d * 1.05 * r)); this.roofs.setMatrixAt(o.i, M); this.roofs.instanceMatrix.needsUpdate = true; }
  }
  // Hạ thấp nhà nằm giữa camera và các mục tiêu để không che nhân vật
  update(dt, cam, targets, low) {
    for (const o of this.b) {
      const { b } = o; if (!b.alive) { if (o.dead < 1) { o.dead = Math.min(1, o.dead + dt * 1.5); this.place(o); } continue; }
      let hide = false;
      for (const t of targets) { const dx = t.x - cam.x, dz = t.z - cam.z, L = dx * dx + dz * dz || 1, k = ((b.x - cam.x) * dx + (b.z - cam.z) * dz) / L; if (k < -0.15 || k > 1) continue; const px = cam.x + dx * k - b.x, pz = cam.z + dz * k - b.z, line = cam.y + (t.y - cam.y) * Math.max(0, k); if (Math.hypot(px, pz) < t.r + b.w * 0.6 && b.h + 1.5 > line - t.r * 0.6) { hide = true; break; } }
      const want = hide ? Math.min(1, low / b.h) : 1; if (Math.abs(want - o.k) > 0.004) { o.k += (want - o.k) * Math.min(1, dt * 9); if (Math.abs(want - o.k) <= 0.004) o.k = want; this.place(o); }
    }
  }
}
City.M = new THREE.Matrix4(); City.Q = new THREE.Quaternion(); City.E = new THREE.Euler(); City.P = new THREE.Vector3(); City.S = new THREE.Vector3();
