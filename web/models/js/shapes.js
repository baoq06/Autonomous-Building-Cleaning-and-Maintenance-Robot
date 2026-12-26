// Các khối dựng hình dùng chung cho nội thất và robot, vẽ vào Batch của tòa nhà.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { MAT } from '../../js/batch.js';

const std = (color, roughness, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

// vật liệu mới được thêm vào bảng MAT có sẵn, tiền tố m3 để không trùng tên
Object.assign(MAT, {
  m3Felt: std('#8a8a89', 0.95), m3Piping: std('#a9a9a7', 0.85), m3FeltSeat: std('#777776', 0.95),
  m3Linen: std('#b5b5b3', 0.95), m3LinenSoft: std('#9f9f9d', 0.95),
  m3Charcoal: std('#565656', 0.95), m3Ink: std('#2b2b2c', 0.95), m3InkSeat: std('#484849', 0.95), m3InkPillow: std('#1f1f20', 0.9),
  m3Steel: std('#6b7072', 0.45, 0.45), m3SteelDark: std('#4b5355', 0.5, 0.4), m3SteelLight: std('#9aa2a8', 0.35, 0.5),
  m3Concrete: std('#aeaca7', 0.9), m3Slate: std('#4b4b4e', 0.6), m3SlateDark: std('#333336', 0.7), m3Hollow: std('#1b1b1c', 0.9),
  m3Walnut: std('#6b4733', 0.6), m3Oak1: std('#7f573f', 0.6), m3Oak2: std('#6c4733', 0.6), m3Oak3: std('#8c674f', 0.6),
  m3Espresso: std('#4a4546', 0.55),
  m3Shell: std('#f6f7f7', 0.35), m3Seam: std('#8e9496', 0.6), m3Gloss: std('#0c0d0e', 0.15), m3Rubber: std('#17181a', 0.85),
  m3Under: std('#8b8d8f', 0.8),
  m3MaintBody: std('#e5e8ec', 0.38, 0.08),
  m3MaintTrim: std('#252930', 0.62, 0.15),
  m3Navy: std('#1a3668', 0.45, 0.05),
  m3Lens: std('#102845', 0.12, 0.65),
  m3Headlight: std('#f4f9ff', 0.2, 0, { emissive: '#d8ecff', emissiveIntensity: 0.9 }),
  m3Taillight: std('#b52018', 0.35, 0, { emissive: '#8f1812', emissiveIntensity: 0.5 }),
  m3MopBlue: std('#2968c8', 0.65, 0.05),
  m3LedCyan: std('#3eb8ff', 0.2, 0, { emissive: '#1e96ff', emissiveIntensity: 1.5 }),
  m3Display: std('#161b22', 0.22, 0.15),
});

const V = (x, y, z) => new THREE.Vector3(x, y, z);
// ma trận đặt khối: tâm (x, y, z), xoay theo radian
export const pose = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4()
  .compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(1, 1, 1));

// hộp bo cạnh, tọa độ là tâm khối
export const block = (b, mat, w, h, d, m, r = 0.02, seg = 2) =>
  b.add(mat, new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m);

// hộp cho theo khoảng [x0, x1], [y0, y1], [z0, z1]
export const span = (b, mat, [x0, x1], [y0, y1], [z0, z1], r = 0) => {
  const m = pose((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return r ? block(b, mat, x1 - x0, y1 - y0, z1 - z0, m, r) : b.add(mat, new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m);
};

// nệm: hộp bo tròn, hai mặt lớn phồng lên. Nằm ngang, dày theo trục y.
export function cushion(b, mat, w, h, d, m, r = 0.045, puff = 0.02) {
  const n = 8, g = new THREE.BoxGeometry(w, h, d, n, 4, n), p = g.attributes.position;
  r = Math.min(r, h / 2 - 0.001);
  // dồn các đường lưới về phía mép để góc bo đủ mịn
  const ease = (v, half) => { const t = v / half; return half * Math.sign(t) * (1 - Math.max(0, 1 - Math.abs(t)) ** 1.8); };
  for (let i = 0; i < p.count; i++) {
    const v = V(ease(p.getX(i), w / 2), p.getY(i), ease(p.getZ(i), d / 2));
    const core = V(THREE.MathUtils.clamp(v.x, r - w / 2, w / 2 - r), THREE.MathUtils.clamp(v.y, r - h / 2, h / 2 - r), THREE.MathUtils.clamp(v.z, r - d / 2, d / 2 - r));
    const off = v.clone().sub(core);
    if (off.lengthSq() > 1e-12) v.copy(core).add(off.setLength(r));
    v.y += Math.sign(p.getY(i)) * puff * (1 - (2 * v.x / w) ** 2) * (1 - (2 * v.z / d) ** 2);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.deleteAttribute('normal'); g.deleteAttribute('uv');
  const smooth = mergeVertices(g, 1e-5);
  smooth.computeVertexNormals();
  return b.add(mat, smooth, m);
}

// đa giác bo góc; pts = [[x, y, bán kính]]
export function outline(pts, r = 0, Kind = THREE.Shape) {
  const s = new Kind(), n = pts.length;
  pts.forEach(([x, y, own], i) => {
    const a = pts[(i + n - 1) % n], c = pts[(i + 1) % n], rad = own ?? r;
    const toward = (q) => { const L = Math.hypot(q[0] - x, q[1] - y), k = Math.min(rad, L / 2) / L; return [x + (q[0] - x) * k, y + (q[1] - y) * k]; };
    const p = toward(a), q = toward(c);
    if (i) s.lineTo(...p); else s.moveTo(...p);
    if (rad) s.quadraticCurveTo(x, y, ...q);
  });
  s.closePath();
  return s;
}
export const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

// đùn một hình phẳng (xy) dày t, tâm ở z = 0
export function extrude(b, mat, shape, t, m, bevel = 0, curve = 4) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: t - 2 * bevel, curveSegments: curve, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 2 });
  g.translate(0, 0, -t / 2 + bevel);
  return b.add(mat, g, m);
}

// khung rỗng: viền ngoài khoét lỗ
export function ring(b, mat, outer, inner, t, m, rOut = 0, rIn = 0, curve = 4) {
  const s = outline(outer, rOut);
  s.holes.push(outline(inner, rIn, THREE.Path));
  return extrude(b, mat, s, t, m, 0, curve);
}

// mặt cắt nhìn từ bên hông: trục x của hình thành +z của phòng, bề dày theo trục x
export const side = (x) => pose(x, 0, 0, 0, -Math.PI / 2);
// hình nhìn từ trên: trục y của hình thành -z của phòng, bề dày theo trục y
export const flat = (y) => pose(0, y, 0, -Math.PI / 2);

// chân thon: r0 ở đáy, r1 ở đỉnh (nửa cạnh), tiết diện vuông
export const taper = (b, mat, x, z, y0, y1, r0, r1) =>
  b.add(mat, new THREE.CylinderGeometry(r1 * Math.SQRT2, r0 * Math.SQRT2, y1 - y0, 4, 1).rotateY(Math.PI / 4), pose(x, (y0 + y1) / 2, z));
