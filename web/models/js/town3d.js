// Đồ cho hầm xe (B1–B3), trung tâm thương mại (T2–T4), khu ăn uống (T5–T6) và nhà hàng VIP (T50–T51), đều tự thiết kế.
// Quy ước như furniture3d.js: gốc ở tâm chân đồ vật trên mặt sàn, mặt trước hướng +z, 1 đơn vị = 1 mét.
// Khác các file kia ở chỗ hàm vẽ nhận thêm màu, cỡ hoặc chữ, ví dụ ['car', 0x991b1b] trong layouts-grid.js.
// Món hẹp hơn 2,7 (x) và nông hơn 2,2 (z) thì chỉ chắn đúng một ô của robot.
import * as THREE from 'three';
import { MAT } from '../../js/batch.js';
import { lettering } from './furniture3d.js';
import { cyl, leaf, OFFICE, post, rod, strap } from './office3d.js';
import { block, cushion, extrude, flat, outline, paint, picture, pose, rect, ring, side, sign, soft, span, within } from './shapes.js';
import { bottle, disc, loft } from './sky3d.js';

const std = (color, roughness, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
Object.assign(MAT, {
  m3Cloth: std('#f3eee4', 0.92), m3Ebony: std('#2d1e18', 0.35, 0.08), m3Lacquer: std('#0c0c10', 0.12, 0.25), m3Ivory: std('#faf6ec', 0.3),
  m3Caution: std('#f7c81e', 0.45), m3Inox: std('#cdd4d9', 0.24, 0.8), m3Broth: std('#8a4b1f', 0.25), m3Rice: std('#f5f1e6', 0.9), m3Herb: std('#5b9a45', 0.85), m3Crust: std('#b9702f', 0.7),
  m3Teak: std('#a5713f', 0.55), m3Terracotta: std('#b5623e', 0.8),
});
const deg = Math.PI / 180;

// ------------------------------------------------------------ khối dùng chung
// số giả ngẫu nhiên, cùng hạt giống thì ra cùng kết quả nên model lúc nào cũng như nhau
export const dice = (seed) => { let n = seed; return () => { n = (n * 16807 + 12345) % 2147483647; return n / 2147483647; }; };
// khối tròn xoay quanh trục đứng, pts = [[bán kính, y], ...] đi từ dưới lên
export const lathe = (b, mat, pts, m, seg = 24) => b.add(mat, new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), m);
export const ball = (b, mat, r, m, seg = 14) => b.add(mat, new THREE.SphereGeometry(r, seg, Math.ceil(seg * 0.7)), m);
// hình trụ nằm ngang, trục dọc theo x hoặc z
export const lying = (b, mat, r, len, m, axis = 'x', seg = 20) => { const g = new THREE.CylinderGeometry(r, r, len, seg); return b.add(mat, axis === 'x' ? g.rotateZ(Math.PI / 2) : g.rotateX(Math.PI / 2), m); };
// các điểm trên một cung tròn, góc tính bằng radian
export const arc = (x, y, r, from, to, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const a = from + (to - from) * i / n; return [x + r * Math.cos(a), y + r * Math.sin(a), 0]; });
export const band = (x, y, r0, r1, from, to, n = 12) => outline([...arc(x, y, r1, from, to, n), ...arc(x, y, r0, to, from, n)]);

// bánh xe trục x, mặt mâm quay về phía out (-1 hoặc 1)
export function wheel(b, x, y, z, r, w, out = 1, spokes = 5) {
  const at = pose(x, y, z), k = r * 0.64;
  b.add('m3Rubber', new THREE.LatheGeometry([[k, -w / 2], [r * 0.93, -w / 2], [r, -w * 0.32], [r, w * 0.32], [r * 0.93, w / 2], [k, w / 2]].map(([a, c]) => new THREE.Vector2(a, c)), 30).rotateZ(Math.PI / 2), at);
  lying(b, 'm3SteelDark', k, w * 0.7, at, 'x', 24);
  b.add('m3Brushed', new THREE.TorusGeometry(k * 0.95, r * 0.045, 6, 28).rotateY(Math.PI / 2), pose(x + out * w * 0.42, y, z));
  for (let i = 0; i < spokes; i++) block(b, 'm3Brushed', w * 0.12, k * 0.9, r * 0.17, pose(x + out * w * 0.4, y, z, i * 2 * Math.PI / spokes).multiply(pose(0, k * 0.45, 0)), 0.008, 1);
  lying(b, 'm3SteelLight', r * 0.15, 0.02, pose(x + out * w * 0.47, y, z), 'x', 14);
}
// đĩa, bát, ly
const plate = (b, x, y, z, r = 0.13, mat = 'm3White') => lathe(b, mat, [[0, y], [r * 0.62, y], [r, y + 0.018], [r * 0.97, y + 0.022], [r * 0.6, y + 0.007], [0, y + 0.007]], pose(x, 0, z), 22);
const bowl = (b, mat, x, y, z, r = 0.09, food = null) => { lathe(b, mat, [[r * 0.45, y], [r * 0.5, y + 0.012], [r * 0.85, y + r * 0.45], [r, y + r * 0.8], [r * 0.94, y + r * 0.8], [r * 0.75, y + r * 0.42]], pose(x, 0, z), 20); if (food) cyl(b, food, r * 0.88, r * 0.88, 0.006, pose(x, y + r * 0.66, z), 18); };
const wineGlass = (b, x, y, z, wine = 'm3Bottle4') => { cyl(b, 'm3Pane', 0.032, 0.03, 0.005, pose(x, y + 0.003, z), 14); post(b, 'm3Pane', 0.004, x, z, y, y + 0.09, 6); lathe(b, 'm3Pane', [[0.005, y + 0.085], [0.034, y + 0.115], [0.036, y + 0.15], [0.028, y + 0.19]], pose(x, 0, z), 14); if (wine) lathe(b, wine, [[0, y + 0.092], [0.03, y + 0.116], [0.032, y + 0.135], [0, y + 0.135]], pose(x, 0, z), 12); };
const candle = (b, x, y, z, h = 0.14) => { lathe(b, 'm3Brass', [[0.045, y], [0.045, y + 0.008], [0.012, y + 0.02], [0.012, y + 0.05], [0.026, y + 0.062], [0.026, y + 0.07]], pose(x, 0, z), 14); post(b, 'm3Cloth', 0.013, x, z, y + 0.06, y + 0.06 + h, 10); ball(b, 'm3LightWarm', 0.013, pose(x, y + 0.078 + h, z).multiply(new THREE.Matrix4().makeScale(0.8, 1.9, 0.8)), 8); };
const flowers = (b, x, y, z, mats, n = 14, r = 0.09) => { for (let i = 0; i < n; i++) { const a = i * 2.4, k = Math.sqrt((i + 0.5) / n) * r; ball(b, mats[i % mats.length], 0.026, pose(x + k * Math.cos(a), y + 0.05 - k * 0.35, z + k * Math.sin(a)), 7); if (i % 2) leaf(b, 'm3LeafDark', x + k * Math.cos(a), y, z + k * Math.sin(a), 0.055, 0.022, a, 25 * deg); } };

// ------------------------------------------------------------ hầm xe
const car = (b, color = 0xe2e8f0) => { // ô tô điện cỡ nhỏ
  const P = paint(color, 0.28, 0.3), trim = 'm3MaintTrim', X = 0.735, W = 0.95;
  const over = (z, r) => arc(z, 0.3, r, Math.PI, 0);
  extrude(b, P, outline([[-1.46, 0.42, 0.03], [-1.4, 0.3], ...over(-W, 0.36), [-0.55, 0.24], [0.55, 0.24], ...over(W, 0.36), [1.4, 0.3], [1.47, 0.42, 0.03], [1.49, 0.8, 0.08], [1.38, 0.97, 0.1], [0.8, 1.05, 0.12], [-1.4, 1.06, 0.05], [-1.47, 0.9, 0.05]]), X * 2, side(0), 0.045);
  span(b, 'm3Rubber', [-0.6, 0.6], [0.17, 0.36], [-1.36, 1.36]);
  for (const z of [-W, W]) { // hốc bánh, viền vòm và bánh
    lying(b, 'm3Rubber', 0.345, 1.04, pose(0, 0.3, z), 'x', 20);
    for (const s of [-1, 1]) { extrude(b, trim, band(z, 0.3, 0.35, 0.415, 0, Math.PI), 0.05, side(s * 0.728), 0.008); wheel(b, s * 0.635, 0.29, z, 0.29, 0.2, s); }
  }
  // khoang kính, nóc và các trụ
  extrude(b, 'm3Gloss', outline([[0.8, 1.02], [0.4, 1.47, 0.08], [-1.27, 1.51, 0.08], [-1.42, 1.02]]), 1.3, side(0), 0.04);
  extrude(b, P, outline([[0.46, 1.44, 0.02], [0.32, 1.515, 0.06], [-1.28, 1.56, 0.05], [-1.36, 1.5], [-1.32, 1.47]]), 1.34, side(0), 0.03);
  for (const s of [-1, 1]) {
    extrude(b, P, strap([[0.84, 1.0], [0.43, 1.47]], 0.026), 0.03, side(s * 0.65)); extrude(b, P, strap([[-0.24, 1.03], [-0.27, 1.48]], 0.034), 0.03, side(s * 0.65));
    extrude(b, P, outline([[-0.98, 1.03], [-1.08, 1.49], [-1.3, 1.5], [-1.45, 1.03]]), 0.03, side(s * 0.652));
    rod(b, 'm3SteelDark', 0.014, [s * 0.56, 1.59, 0.15], [s * 0.56, 1.615, -1.15]); for (const z of [0.05, -1.05]) rod(b, 'm3SteelDark', 0.012, [s * 0.56, 1.54, z], [s * 0.56, 1.6, z], 6);
    span(b, trim, s > 0 ? [0.69, 0.765] : [-0.765, -0.69], [0.2, 0.33], [-0.56, 0.56], 0.02);
    for (const z of [0.56, -0.27]) span(b, 'm3Seam', [s * X - 0.002, s * X + 0.002], [0.36, 1.0], [z - 0.004, z + 0.004]);
    block(b, 'm3Brushed', 0.02, 0.026, 0.14, pose(s * (X + 0.006), 0.87, -0.13), 0.008, 1);
    block(b, P, 0.12, 0.1, 0.08, pose(s * 0.81, 1.11, 0.6, 0, s * 12 * deg), 0.03); block(b, 'm3Brushed', 0.095, 0.075, 0.006, pose(s * 0.805, 1.11, 0.557, 0, s * 12 * deg), 0.002, 1);
    // đèn trước, đèn sau
    block(b, 'm3Gloss', 0.27, 0.14, 0.05, pose(s * 0.54, 0.79, 1.468), 0.03); for (const x of [0.48, 0.6]) lying(b, 'm3Headlight', 0.043, 0.02, pose(s * x, 0.79, 1.49), 'z', 16);
    block(b, 'm3Headlight', 0.16, 0.018, 0.02, pose(s * 0.55, 0.5, 1.51), 0.006, 1); block(b, 'm3Gloss', 0.15, 0.27, 0.04, pose(s * 0.6, 0.8, -1.452), 0.03); block(b, 'm3Taillight', 0.1, 0.2, 0.03, pose(s * 0.6, 0.8, -1.468), 0.02);
  }
  block(b, 'm3Gloss', 0.8, 0.12, 0.04, pose(0, 0.79, 1.472), 0.03); block(b, 'm3Brushed', 0.12, 0.05, 0.02, pose(0, 0.79, 1.492), 0.01, 1);
  for (const s of [-1, 1]) { block(b, trim, 1.42, 0.24, 0.13, pose(0, 0.42, s * 1.44), 0.05); block(b, 'm3White', 0.34, 0.11, 0.008, pose(0, 0.46, s * 1.508), 0.003, 1); block(b, 'm3Slate', 0.24, 0.045, 0.004, pose(0, 0.46, s * 1.513), 0.001, 1); block(b, 'm3SteelLight', 0.7, 0.05, 0.05, pose(0, 0.31, s * 1.46), 0.015); }
  span(b, 'm3Seam', [-0.62, 0.62], [0.985, 0.989], [-1.476, -1.468]); block(b, 'm3Brushed', 0.2, 0.03, 0.02, pose(0, 0.92, -1.478), 0.008, 1);
  for (const x of [-0.3, 0.12]) rod(b, 'm3Leather', 0.008, [x, 1.06, 0.8], [x + 0.36, 1.16, 0.72], 6); // gạt mưa
};

const scooter = (b, x, color) => within(b, pose(x, 0, 0), () => { // xe tay ga
  const P = paint(color, 0.28, 0.2), R = 0.23, F = 0.55, K = -0.5;
  for (const z of [F, K]) {
    b.add('m3Rubber', new THREE.TorusGeometry(R - 0.042, 0.042, 9, 30).rotateY(Math.PI / 2), pose(0, R, z)); b.add('m3SteelLight', new THREE.TorusGeometry(R - 0.09, 0.014, 6, 26).rotateY(Math.PI / 2), pose(0, R, z));
    for (let i = 0; i < 5; i++) block(b, 'm3Brushed', 0.022, R - 0.09, 0.022, pose(0, R, z, i * 72 * deg).multiply(pose(0, (R - 0.09) / 2, 0)), 0.005, 1); lying(b, 'm3SteelDark', 0.045, 0.09, pose(0, R, z), 'x', 14);
  }
  extrude(b, P, band(F, R, 0.248, 0.272, 25 * deg, 160 * deg), 0.11, side(0), 0.008); extrude(b, 'm3MaintTrim', band(K, R, 0.25, 0.268, 30 * deg, 200 * deg), 0.11, side(0), 0.006);
  for (const s of [-1, 1]) rod(b, 'm3Brushed', 0.014, [s * 0.066, R, F], [s * 0.05, 0.68, 0.37]);
  // yếm, mặt nạ, đầu xe
  extrude(b, P, outline([[-0.14, 0.3, 0.03], [0.14, 0.3, 0.03], [0.19, 0.58, 0.08], [0.13, 0.9, 0.06], [-0.13, 0.9, 0.06], [-0.19, 0.58, 0.08]]), 0.05, pose(0, 0, 0.285, -4 * deg), 0.015); extrude(b, 'm3MaintTrim', outline([[-0.12, 0.34, 0.03], [0.12, 0.34, 0.03], [0.16, 0.58, 0.08], [0.11, 0.86, 0.05], [-0.11, 0.86, 0.05], [-0.16, 0.58, 0.08]]), 0.03, pose(0, 0, 0.255, -4 * deg), 0.008);
  loft(b, P, [[0.42, 0.02, 0.62, 0.7], [0.38, 0.09, 0.56, 0.8], [0.28, 0.15, 0.5, 0.9], [0.2, 0.15, 0.5, 0.9]], pose(0, 0, 0), { steps: 10, seg: 18, square: 0.85 });
  block(b, P, 0.25, 0.12, 0.15, pose(0, 0.95, 0.24), 0.045, 3); block(b, 'm3Gloss', 0.15, 0.075, 0.03, pose(0, 0.95, 0.31), 0.02); block(b, 'm3Headlight', 0.12, 0.05, 0.02, pose(0, 0.95, 0.322), 0.015); block(b, 'm3Gloss', 0.15, 0.01, 0.07, pose(0, 1.012, 0.22, 12 * deg), 0.004, 1);
  for (const s of [-1, 1]) block(b, 'm3Orange', 0.05, 0.025, 0.02, pose(s * 0.1, 0.8, 0.335, 0, s * 30 * deg), 0.008, 1);
  rod(b, 'm3SteelDark', 0.012, [-0.24, 0.985, 0.17], [0.24, 0.985, 0.17]);
  for (const s of [-1, 1]) { lying(b, 'm3Leather', 0.019, 0.1, pose(s * 0.2, 0.985, 0.17), 'x', 12); rod(b, 'm3SteelDark', 0.006, [s * 0.14, 1.0, 0.18], [s * 0.21, 1.13, 0.2], 6); block(b, 'm3Slate', 0.095, 0.06, 0.016, pose(s * 0.215, 1.15, 0.2, 0, s * 8 * deg), 0.012); rod(b, 'm3Brushed', 0.005, [s * 0.15, 0.985, 0.2], [s * 0.24, 0.98, 0.215], 6); }
  // sàn để chân, thân sau, yên
  block(b, 'm3MaintTrim', 0.27, 0.06, 0.36, pose(0, 0.3, 0.1), 0.02); for (const x2 of [-0.07, 0, 0.07]) span(b, 'm3Rubber', [x2 - 0.012, x2 + 0.012], [0.328, 0.334], [-0.03, 0.23]);
  loft(b, P, [[-0.03, 0.1, 0.32, 0.6], [-0.07, 0.125, 0.31, 0.65], [-0.45, 0.135, 0.42, 0.69], [-0.7, 0.085, 0.56, 0.71], [-0.8, 0.02, 0.62, 0.68]], pose(0, 0, 0), { steps: 18, seg: 20, square: 0.8 }); block(b, P, 0.2, 0.28, 0.03, pose(0, 0.46, -0.035), 0.012);
  cushion(b, 'm3Leather', 0.26, 0.1, 0.36, pose(0, 0.715, -0.21, 2 * deg), 0.04, 0.01); cushion(b, 'm3Leather', 0.23, 0.09, 0.3, pose(0, 0.745, -0.5, 4 * deg), 0.04, 0.008);
  rod(b, 'm3Brushed', 0.011, [-0.1, 0.71, -0.62], [-0.08, 0.76, -0.8]); rod(b, 'm3Brushed', 0.011, [0.1, 0.71, -0.62], [0.08, 0.76, -0.8]); rod(b, 'm3Brushed', 0.011, [-0.08, 0.76, -0.8], [0.08, 0.76, -0.8]);
  block(b, 'm3Taillight', 0.15, 0.055, 0.03, pose(0, 0.655, -0.775), 0.014); block(b, 'm3White', 0.15, 0.11, 0.006, pose(0, 0.5, -0.775, 12 * deg), 0.003, 1); block(b, 'm3Slate', 0.1, 0.045, 0.003, pose(0, 0.5, -0.78, 12 * deg), 0.001, 1);
  // máy, ống xả, chân chống
  block(b, 'm3SteelDark', 0.13, 0.15, 0.36, pose(-0.075, 0.25, -0.36), 0.03); lying(b, 'm3Slate', 0.065, 0.05, pose(-0.13, 0.25, -0.27), 'x', 18); lying(b, 'm3SteelDark', 0.046, 0.34, pose(0.125, 0.26, -0.5, 8 * deg), 'z', 16); lying(b, 'm3Brushed', 0.05, 0.16, pose(0.127, 0.263, -0.49, 8 * deg), 'z', 16); rod(b, 'm3SteelDark', 0.016, [0.12, 0.24, -0.33], [0.05, 0.22, -0.12]);
  for (const s of [-1, 1]) rod(b, 'm3SteelDark', 0.012, [s * 0.07, 0.27, -0.14], [s * 0.12, 0.01, -0.2]);
});
const motorbikes = (b) => { scooter(b, -0.56, 0xb3261e); scooter(b, 0, 0x1f4fa8); scooter(b, 0.56, 0xf1f3f4); };

const pillar = (b) => {
  block(b, 'm3Concrete', 0.7, 2.7, 0.7, pose(0, 1.35, 0), 0.035); span(b, 'm3Slate', [-0.38, 0.38], [0, 0.07], [-0.38, 0.38], 0.012);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < 6; i++) block(b, i % 2 ? 'm3Rubber' : 'm3Caution', 0.09, 0.17, 0.09, pose(sx * 0.322, 0.165 + i * 0.17, sz * 0.322), 0.02); // ốp góc chống va
  block(b, 'm3HullBlue', 0.708, 0.4, 0.708, pose(0, 1.95, 0), 0.036); for (const y of [1.735, 2.165]) block(b, 'm3White', 0.706, 0.03, 0.706, pose(0, y, 0), 0.014, 1);
  for (let k = 0; k < 4; k++) sign(b, 'P', 0.32, 0.32, pose(0, 1.95, 0, 0, k * 90 * deg).multiply(pose(0, 0, 0.358)), { bg: null });
  // bình chữa cháy treo bên hông, ống điện và hộp nối phía sau
  span(b, 'm3SteelDark', [0.348, 0.37], [0.62, 1.2], [-0.05, 0.05], 0.006); lathe(b, 'm3Red', [[0, 0.62], [0.066, 0.62], [0.075, 0.64], [0.075, 1.0], [0.05, 1.06], [0.026, 1.08], [0, 1.08]], pose(0.45, 0, 0), 20); post(b, 'm3SteelDark', 0.02, 0.45, 0, 1.08, 1.13);
  block(b, 'm3Leather', 0.03, 0.02, 0.13, pose(0.45, 1.145, 0.03, -10 * deg), 0.006, 1); span(b, 'm3White', [0.4, 0.5], [0.76, 0.92], [0.071, 0.077]); const hose = [[0.45, 1.1, 0.03], [0.5, 1.07, 0.08], [0.53, 0.95, 0.08], [0.53, 0.8, 0.07]]; for (let i = 0; i < 3; i++) rod(b, 'm3Leather', 0.011, hose[i], hose[i + 1]);
  sign(b, 'PCCC', 0.2, 0.09, pose(0.352, 1.38, 0, 0, 90 * deg), { bg: '#b3261e' }); for (const x of [-0.2, -0.15]) rod(b, 'm3SteelLight', 0.013, [x, 0.3, -0.363], [x, 2.7, -0.363]); block(b, 'm3SteelLight', 0.16, 0.2, 0.06, pose(-0.175, 1.3, -0.375), 0.01, 1);
};

const guard_booth = (b) => {
  const X = 0.7, Z = 0.6, blue = 'm3HullBlue';
  span(b, 'm3Slate', [-X - 0.03, X + 0.03], [0, 0.09], [-Z - 0.03, Z + 0.03], 0.012); span(b, 'm3Laminate', [-X + 0.03, X - 0.03], [0.09, 0.1], [-Z + 0.03, Z - 0.03]);
  for (const s of [-1, 1]) { // vách dưới, sọc trắng, khung kính bốn phía; cửa ra vào ở bên phải
    span(b, blue, [-X, X], [0.09, 0.98], s > 0 ? [Z - 0.05, Z] : [-Z, -Z + 0.05], 0.012); span(b, blue, s > 0 ? [X - 0.05, X] : [-X, -X + 0.05], [0.09, 0.98], [-Z, Z], 0.012);
    span(b, 'm3White', [-X + 0.04, X - 0.04], [0.68, 0.78], [s * Z - 0.004, s * Z + 0.004]); span(b, 'm3White', [s * X - 0.004, s * X + 0.004], [0.68, 0.78], [-Z + 0.04, Z - 0.04]);
    ring(b, 'm3White', rect(-X, 0.98, X, 2.12), rect(-X + 0.05, 1.03, X - 0.05, 2.06), 0.05, pose(0, 0, s * (Z - 0.025))); ring(b, 'm3White', rect(-Z, 0.98, Z, 2.12), rect(-Z + 0.05, 1.03, Z - 0.05, 2.06), 0.05, side(s * (X - 0.025)));
    span(b, 'm3Pane', [-X + 0.05, X - 0.05], [1.03, 2.06], [s * (Z - 0.025) - 0.004, s * (Z - 0.025) + 0.004]); span(b, 'm3Pane', [s * (X - 0.025) - 0.004, s * (X - 0.025) + 0.004], [1.03, 2.06], [-Z + 0.05, Z - 0.05]);
  }
  span(b, 'm3White', [-0.02, 0.02], [1.03, 2.06], [Z - 0.045, Z - 0.005]); for (const z of [-0.42, 0.36]) span(b, 'm3Seam', [X - 0.001, X + 0.004], [0.12, 2.06], [z - 0.005, z + 0.005]); block(b, 'm3Brushed', 0.04, 0.16, 0.025, pose(X + 0.025, 1.02, 0.27), 0.01, 1);
  span(b, 'm3OakLight', [-X + 0.06, X - 0.06], [0.95, 0.985], [0.12, Z + 0.1], 0.008); within(b, pose(-0.25, 0.985, 0.32, 0, 172 * deg), OFFICE.monitor); block(b, 'm3Plastic', 0.09, 0.05, 0.16, pose(0.28, 1.01, 0.34, 0, 15 * deg), 0.012); block(b, 'm3White', 0.2, 0.012, 0.15, pose(0.42, 0.992, 0.5), 0.003, 1);
  within(b, pose(0, 0.09, -0.12), OFFICE.bar_stool);
  block(b, blue, 1.62, 0.24, 1.42, pose(0, 2.24, 0), 0.04); block(b, 'm3White', 1.54, 0.05, 1.34, pose(0, 2.375, 0), 0.02); sign(b, 'BẢO VỆ', 1.0, 0.18, pose(0, 2.24, 0.714), { bg: null, glow: 0.5 }); span(b, 'm3LightWarm', [-0.45, 0.45], [2.112, 2.12], [0.62, 0.68]);
  cyl(b, 'm3SteelDark', 0.07, 0.07, 0.03, pose(-0.5, 2.415, 0.35), 16); lathe(b, 'm3Orange', [[0.055, 2.43], [0.055, 2.49], [0.035, 2.53], [0, 2.54]], pose(-0.5, 0, 0.35), 16);
  rod(b, 'm3SteelLight', 0.012, [0.62, 2.4, 0.6], [0.62, 2.5, 0.68]); block(b, 'm3White', 0.09, 0.09, 0.22, pose(0.62, 2.52, 0.74, 14 * deg, 20 * deg), 0.02); lying(b, 'm3Gloss', 0.032, 0.02, pose(0.657, 2.493, 0.842, 14 * deg, 20 * deg), 'z', 14);
};

const wet_sign = (b) => { // hai mặt giống nhau, chụm ở đỉnh
  for (const k of [0, 1]) within(b, pose(0, 0.67, 0, 0, k * Math.PI).multiply(pose(0, 0, 0.012, -15 * deg)), () => {
    const body = outline([[-0.1, 0, 0.03], [0.1, 0, 0.03], [0.15, -0.2, 0.05], [0.19, -0.68, 0.01], [0.13, -0.68, 0.01], [0.11, -0.62, 0.02], [-0.11, -0.62, 0.02], [-0.13, -0.68, 0.01], [-0.19, -0.68, 0.01], [-0.15, -0.2, 0.05]]);
    body.holes.push(outline(rect(-0.05, -0.065, 0.05, -0.03), 0.015, THREE.Path)); extrude(b, 'm3Caution', body, 0.02, pose(0, 0, 0), 0.004);
    ring(b, 'm3SlateDark', [[-0.115, -0.345], [0.115, -0.345], [0, -0.13]], [[-0.085, -0.327], [0.085, -0.327], [0, -0.167]], 0.004, pose(0, 0, 0.011), 0.012, 0.006); const d = 0.013; // người trượt ngã
    ball(b, 'm3SlateDark', 0.014, pose(0.018, -0.215, d), 8); for (const [p, q] of [[[0.012, -0.235], [-0.012, -0.28]], [[-0.012, -0.28], [0.035, -0.292]], [[-0.012, -0.28], [0.02, -0.312]], [[0.006, -0.245], [-0.035, -0.25]]]) rod(b, 'm3SlateDark', 0.007, [...p, d], [...q, d], 6);
    sign(b, 'SÀN ƯỚT', 0.25, 0.075, pose(0, -0.42, 0.0125), { bg: null, fg: '#1b1d21' }); sign(b, 'WET FLOOR', 0.2, 0.045, pose(0, -0.49, 0.0125), { bg: null, fg: '#1b1d21' });
  });
  lying(b, 'm3SlateDark', 0.011, 0.17, pose(0, 0.668, 0), 'x', 10);
};

// ------------------------------------------------------------ trung tâm thương mại
const TEXTILE = [0xd98aa5, 0xe8d5a3, 0x8fb0cf, 0xf0ede6, 0x4e5a68, 0xa9b89a, 0xc4674f, 0x2f4a6d];
const textile = (i) => paint(TEXTILE[i % TEXTILE.length], 0.95);
const folded = (b, x, y, z, n, first = 0, w = 0.26) => { for (let i = 0; i < n; i++) block(b, textile(first + i * 3), w - (i % 2) * 0.01, 0.036, 0.3 - (i % 3) * 0.008, pose(x, y + 0.018 + i * 0.037, z), 0.014); };
const shoe = (b, mat, x, y, z, turn = 0) => within(b, pose(x, y, z, 0, turn), () => { extrude(b, 'm3White', outline([[-0.038, -0.13, 0.03], [0.034, -0.13, 0.03], [0.044, 0.05, 0.05], [0.03, 0.135, 0.03], [-0.02, 0.135, 0.03], [-0.04, 0.05, 0.05]].map(([a, c, r]) => [a, -c, r]).reverse()), 0.022, flat(0.011), 0.005); loft(b, mat, [[0.125, 0.018, 0.02, 0.042], [0.08, 0.038, 0.02, 0.068], [0, 0.04, 0.02, 0.092], [-0.05, 0.036, 0.02, 0.115], [-0.118, 0.034, 0.02, 0.112], [-0.127, 0.02, 0.022, 0.09]], pose(0, 0, 0), { steps: 10, seg: 12 }); });
const shoes = (b, mat, x, y, z, turn = 0) => { for (const s of [-1, 1]) shoe(b, mat, x + s * 0.052 * Math.cos(turn), y, z - s * 0.052 * Math.sin(turn), turn); };
const handbag = (b, mat, x, y, z, s = 1, turn = 0) => within(b, pose(x, y, z, 0, turn), () => { extrude(b, mat, outline([[-0.15 * s, 0, 0.02], [0.15 * s, 0, 0.02], [0.12 * s, 0.2 * s, 0.02], [-0.12 * s, 0.2 * s, 0.02]]), 0.1 * s, pose(0, 0, 0), 0.014); for (const d of [-1, 1]) b.add('m3Leather', new THREE.TorusGeometry(0.065 * s, 0.007, 6, 16, Math.PI), pose(0, 0.195 * s, d * 0.034 * s)); block(b, 'm3Brass', 0.045 * s, 0.026 * s, 0.01, pose(0, 0.14 * s, 0.054 * s), 0.004, 1); });

const clothes_rack = (b) => {
  const TOP = [[-0.06, 0], [0.06, 0], [0.12, -0.02], [0.24, -0.2], [0.17, -0.25], [0.13, -0.17], [0.135, -0.62], [-0.135, -0.62], [-0.13, -0.17], [-0.17, -0.25], [-0.24, -0.2], [-0.12, -0.02]];
  const DRESS = [[-0.05, 0], [0.05, 0], [0.1, -0.03], [0.115, -0.2], [0.09, -0.36], [0.2, -0.88], [-0.2, -0.88], [-0.09, -0.36], [-0.115, -0.2], [-0.1, -0.03]];
  for (const s of [-1, 1]) { for (const z of [-0.27, 0.27]) { rod(b, 'm3Brushed', 0.016, [s * 0.87, 0.09, z], [s * 0.87, 1.55, z * 0.28], 10); cyl(b, 'm3Rubber', 0.03, 0.03, 0.024, pose(s * 0.87, 0.03, z, 0, 0, Math.PI / 2), 14); } rod(b, 'm3Brushed', 0.014, [s * 0.87, 0.1, -0.29], [s * 0.87, 0.1, 0.29], 10); rod(b, 'm3Brushed', 0.014, [s * 0.87, 1.55, -0.09], [s * 0.87, 1.55, 0.09], 10); }
  rod(b, 'm3Brushed', 0.016, [-0.9, 1.46, 0], [0.9, 1.46, 0], 12); span(b, 'm3OakLight', [-0.86, 0.86], [0.17, 0.2], [-0.24, 0.24], 0.006); span(b, 'm3OakLight', [-0.88, 0.88], [1.565, 1.595], [-0.16, 0.16], 0.006);
  for (let i = 0; i < 14; i++) { // quần áo treo, xoay nhẹ mỗi cái một kiểu
    const x = -0.72 + i * 0.111, m = pose(x, 1.4, 0, 0, ((i * 37) % 13 - 6) * deg), long = i % 3 === 1;
    extrude(b, textile(i * 3 + (i >> 2)), outline(long ? DRESS : TOP, 0.012), 0.05, m.clone().multiply(side(0)), 0.014, 3); b.add('m3Brushed', new THREE.TorusGeometry(0.021, 0.004, 5, 12).rotateY(Math.PI / 2), pose(x, 1.46, 0)); rod(b, 'm3OakLight', 0.007, [x, 1.4, -0.14], [x, 1.44, 0], 6); rod(b, 'm3OakLight', 0.007, [x, 1.44, 0], [x, 1.4, 0.14], 6);
  }
  shoes(b, textile(6), -0.62, 0.2, 0.05); shoes(b, textile(7), -0.3, 0.2, 0.05); for (const [x, c] of [[0.12, 1], [0.46, 5]]) { span(b, textile(c), [x - 0.15, x + 0.15], [0.2, 0.31], [-0.1, 0.12], 0.006); span(b, 'm3White', [x - 0.155, x + 0.155], [0.28, 0.32], [-0.105, 0.125], 0.004); }
  folded(b, -0.6, 1.595, 0, 3, 1); folded(b, -0.26, 1.595, 0, 4, 4); handbag(b, 'm3Walnut', 0.2, 1.595, 0, 0.85, 10 * deg); cyl(b, 'm3Teak', 0.15, 0.15, 0.008, pose(0.62, 1.6, 0), 24); cyl(b, 'm3Teak', 0.085, 0.07, 0.09, pose(0.62, 1.645, 0), 20); cyl(b, 'm3Slate', 0.088, 0.086, 0.022, pose(0.62, 1.62, 0), 20);
};

const display_table = (b) => {
  const table = (x0, x1, y, z0, z1, leg) => { span(b, 'm3OakLight', [x0, x1], [y - 0.045, y], [z0, z1], 0.01); for (const x of [x0 + leg, x1 - leg]) for (const z of [z0 + leg, z1 - leg]) span(b, 'm3SteelDark', [x - 0.02, x + 0.02], [0, y - 0.04], [z - 0.02, z + 0.02], 0.004); };
  table(-0.85, 0.85, 0.72, -0.5, 0.5, 0.05); span(b, 'm3OakLight', [-0.78, 0.78], [0.2, 0.23], [-0.43, 0.43], 0.006); span(b, 'm3Laminate', [-0.48, 0.48], [0.72, 0.9], [-0.42, -0.04], 0.012);
  [-0.68, -0.4, -0.12].forEach((x, i) => folded(b, x, 0.72, 0.24, 3 + (i * 2) % 3, i * 2)); shoes(b, textile(0), 0.2, 0.72, 0.27, -12 * deg); shoes(b, 'm3Leather', 0.46, 0.72, 0.27, -12 * deg); shoes(b, textile(2), 0.72, 0.72, 0.27, -12 * deg);
  handbag(b, 'm3FeltWine', -0.27, 0.9, -0.22, 1, 8 * deg); handbag(b, 'm3FeltTeal', 0.05, 0.9, -0.24, 0.85, -10 * deg); handbag(b, 'm3Teak', 0.32, 0.9, -0.2, 0.75, 14 * deg);
  for (const [s, c] of [[-1, 3], [1, 5]]) { cyl(b, 'm3White', 0.07, 0.06, 0.02, pose(s * 0.68, 0.73, -0.24), 18); lathe(b, textile(c), [[0.05, 0.74], [0.09, 0.79], [0.1, 0.88], [0.055, 0.96], [0.05, 1.02], [0.044, 1.02]], pose(s * 0.68, 0, -0.24), 20); for (let i = 0; i < 9; i++) leaf(b, i % 3 ? 'm3Leaf' : 'm3LeafDark', s * 0.68, 1.0, -0.24, 0.12, 0.022, i * 0.72, (45 + (i % 3) * 14) * deg); }
  for (const [x, c, h] of [[-0.55, 1, 0.24], [-0.15, 4, 0.18], [0.22, 2, 0.26], [0.57, 6, 0.2]]) { span(b, textile(c), [x - 0.15, x + 0.15], [0.23, 0.23 + h], [-0.28, 0.28], 0.008); span(b, 'm3White', [x - 0.155, x + 0.155], [0.2 + h, 0.24 + h], [-0.285, 0.285], 0.005); }
  for (const x of [-0.4, 0.46]) { block(b, 'm3White', 0.09, 0.06, 0.004, pose(x, 0.755, 0.455, -18 * deg), 0.001, 1); block(b, 'm3Red', 0.05, 0.016, 0.003, pose(x, 0.755, 0.458, -18 * deg), 0.001, 1); }
};

const SCREENS = ['m3Screen', 'm3ScreenWave', 'm3ScreenDeep'];
export const laptop = (b, x, y, z, turn = 0, screen = 'm3ScreenWave') => within(b, pose(x, y, z, 0, turn), () => {
  block(b, 'm3SteelLight', 0.33, 0.014, 0.23, pose(0, 0.009, 0), 0.006); block(b, 'm3Leather', 0.28, 0.003, 0.1, pose(0, 0.0165, -0.035), 0.001, 1); block(b, 'm3Slate', 0.1, 0.002, 0.065, pose(0, 0.0165, 0.066), 0.001, 1);
  const lid = pose(0, 0.016, -0.112, -16 * deg); block(b, 'm3SteelLight', 0.33, 0.22, 0.008, lid.clone().multiply(pose(0, 0.11, 0)), 0.004, 1); block(b, 'm3Gloss', 0.32, 0.208, 0.002, lid.clone().multiply(pose(0, 0.111, 0.0045)), 0.001, 1);
  block(b, screen, 0.3, 0.185, 0.002, lid.clone().multiply(pose(0, 0.113, 0.0056)), 0.001, 1); for (const [i, w] of [0.16, 0.2, 0.11].entries()) block(b, 'm3White', w, 0.008, 0.001, lid.clone().multiply(pose(-0.13 + w / 2, 0.16 - i * 0.03, 0.007)), 0.0004, 1);
});
const gadget_table = (b) => {
  span(b, 'm3OakLight', [-0.9, 0.9], [0.8, 0.86], [-0.475, 0.475], 0.012); for (const s of [-1, 1]) span(b, 'm3OakLight', s > 0 ? [0.78, 0.88] : [-0.88, -0.78], [0, 0.8], [-0.44, 0.44], 0.012); span(b, 'm3OakLight', [-0.8, 0.8], [0.62, 0.68], [-0.03, 0.03]);
  laptop(b, -0.6, 0.86, 0.12, 10 * deg, 'm3ScreenWave'); laptop(b, 0.6, 0.86, 0.12, -10 * deg, 'm3ScreenDeep');
  for (const [i, x] of [-0.18, 0.18].entries()) { cyl(b, 'm3Brushed', 0.05, 0.045, 0.01, pose(x, 0.865, 0.03), 18); rod(b, 'm3Brushed', 0.007, [x, 0.87, 0.03], [x, 0.96, 0.0]); block(b, 'm3Gloss', 0.26, 0.19, 0.009, pose(x, 1.0, 0.012, -18 * deg), 0.004); block(b, SCREENS[i * 2], 0.24, 0.17, 0.002, pose(x, 1.0, 0.012, -18 * deg).multiply(pose(0, 0, 0.0055)), 0.001, 1); }
  for (let i = 0; i < 4; i++) { const x = -0.24 + i * 0.16; block(b, 'm3White', 0.1, 0.014, 0.1, pose(x, 0.867, 0.33), 0.005, 1); block(b, ['m3Gloss', 'm3Blue', 'm3Laminate', 'm3FeltSage'][i], 0.074, 0.15, 0.009, pose(x, 0.944, 0.32, -14 * deg), 0.006); block(b, SCREENS[i % 3], 0.066, 0.138, 0.002, pose(x, 0.944, 0.32, -14 * deg).multiply(pose(0, 0, 0.0055)), 0.001, 1); }
  for (const x of [-0.7, 0.7]) { cyl(b, 'm3Slate', 0.055, 0.05, 0.012, pose(x, 0.866, -0.3), 18); post(b, 'm3Slate', 0.009, x, -0.3, 0.86, 1.13); b.add(x > 0 ? 'm3White' : 'm3Leather', new THREE.TorusGeometry(0.075, 0.011, 8, 20, Math.PI), pose(x, 1.075, -0.3)); for (const s of [-1, 1]) lying(b, x > 0 ? 'm3White' : 'm3Leather', 0.036, 0.035, pose(x + s * 0.072, 1.06, -0.3), 'x', 16); }
  for (const x of [-0.35, 0, 0.35]) { post(b, 'm3Plastic', 0.05, x, -0.3, 0.86, 1.03, 20); post(b, 'm3LedCyan', 0.051, x, -0.3, 1.015, 1.022, 20); } // loa
  sign(b, 'DÙNG THỬ MIỄN PHÍ', 0.8, 0.09, pose(0, 0.65, 0.0315), { bg: '#1d2a36', glow: 0.5 }); for (const x of [-0.5, 0, 0.5]) for (let i = 0; i < 3; i++) block(b, i % 2 ? 'm3SteelLight' : 'm3White', 0.34 - i * 0.05, 0.1, 0.26, pose(x, 0.05 + i * 0.101, -0.05), 0.006, 1);
};

const checkout = (b) => {
  span(b, 'm3SlateDark', [-0.92, 0.92], [0, 0.09], [-0.3, 0.3]); span(b, 'm3Laminate', [-0.95, 0.95], [0.09, 0.9], [-0.33, 0.33], 0.01); for (let i = 0; i < 21; i++) span(b, 'm3OakLight', [-0.94 + i * 0.09, -0.885 + i * 0.09], [0.11, 0.88], [0.325, 0.352]);
  for (const s of [-1, 1]) span(b, 'm3SlateDark', s > 0 ? [0.945, 0.965] : [-0.965, -0.945], [0.09, 0.9], [-0.34, 0.36], 0.004); span(b, 'm3LightWarm', [-0.93, 0.93], [0.885, 0.897], [0.345, 0.36]); span(b, 'm3Stone', [-0.99, 0.99], [0.9, 0.945], [-0.39, 0.4], 0.01);
  // màn hình tính tiền quay về nhân viên (-z), màn phụ quay ra khách
  cyl(b, 'm3Plastic', 0.1, 0.09, 0.014, pose(-0.4, 0.952, -0.04), 22); rod(b, 'm3Plastic', 0.016, [-0.4, 0.95, -0.04], [-0.4, 1.12, 0.0]); block(b, 'm3Plastic', 0.4, 0.27, 0.025, pose(-0.4, 1.2, -0.01, 14 * deg), 0.01); block(b, 'm3Screen', 0.37, 0.24, 0.003, pose(-0.4, 1.2, -0.01, 14 * deg).multiply(pose(0, 0, -0.0135)), 0.001, 1);
  for (let i = 0; i < 6; i++) block(b, ['m3ScreenWave', 'm3Green', 'm3Orange'][i % 3], 0.09, 0.06, 0.002, pose(-0.4, 1.2, -0.01, 14 * deg).multiply(pose(-0.11 + (i % 3) * 0.11, 0.045 - Math.floor(i / 3) * 0.085, -0.0155)), 0.001, 1); block(b, 'm3Plastic', 0.2, 0.1, 0.02, pose(-0.4, 1.15, 0.05, -12 * deg), 0.008); block(b, 'm3LedCyan', 0.17, 0.05, 0.003, pose(-0.4, 1.15, 0.05, -12 * deg).multiply(pose(0, 0, 0.0105)), 0.001, 1);
  block(b, 'm3Plastic', 0.15, 0.13, 0.19, pose(-0.06, 1.01, -0.06), 0.015); block(b, 'm3White', 0.08, 0.09, 0.002, pose(-0.06, 1.1, 0.0, -25 * deg), 0.0008, 1); // máy in hóa đơn
  block(b, 'm3SlateDark', 0.085, 0.03, 0.17, pose(0.17, 0.975, 0.2, 18 * deg), 0.01); block(b, 'm3Screen', 0.065, 0.003, 0.05, pose(0.17, 0.975, 0.2, 18 * deg).multiply(pose(0, 0.0155, -0.04)), 0.001, 1); for (let i = 0; i < 9; i++) block(b, 'm3SteelLight', 0.014, 0.004, 0.012, pose(0.17, 0.975, 0.2, 18 * deg).multiply(pose(-0.02 + (i % 3) * 0.02, 0.016, 0.01 + Math.floor(i / 3) * 0.02)), 0.001, 1);
  post(b, 'm3Plastic', 0.035, 0.42, -0.12, 0.945, 0.96, 16); rod(b, 'm3Plastic', 0.008, [0.42, 0.95, -0.12], [0.42, 1.06, -0.1]); block(b, 'm3Plastic', 0.07, 0.05, 0.12, pose(0.42, 1.08, -0.06, 20 * deg), 0.014); block(b, 'm3Red', 0.05, 0.02, 0.003, pose(0.42, 1.08, -0.06, 20 * deg).multiply(pose(0, 0, 0.061)), 0.001, 1); // máy quét mã
  lathe(b, 'm3Concrete', [[0.04, 0.945], [0.055, 1.0], [0.05, 1.04], [0.044, 1.04]], pose(0.82, 0, 0.22), 18); for (let i = 0; i < 12; i++) leaf(b, i % 3 ? 'm3Leaf' : 'm3LeafDark', 0.82, 1.03, 0.22, 0.09, 0.02, i * 0.8, (40 + (i % 4) * 12) * deg); block(b, 'm3Pane', 0.16, 0.2, 0.006, pose(0.62, 1.04, 0.28, -10 * deg), 0.002, 1); block(b, 'm3HullBlue', 0.13, 0.17, 0.003, pose(0.62, 1.04, 0.276, -10 * deg), 0.001, 1);
};

const kiosk = (b) => { // quầy đảo bán trà và kem, mái che có diềm sọc
  const X = 0.84, Z = 0.64; span(b, 'm3SlateDark', [-X + 0.05, X - 0.05], [0, 0.09], [-Z + 0.05, Z - 0.05]); span(b, 'm3Laminate', [-X + 0.02, X - 0.02], [0.09, 0.92], [-Z + 0.02, Z - 0.02], 0.01); const slat = paint(0x5f4b8b, 0.55);
  for (let i = 0; i < 20; i++) { const x = -X + 0.045 + i * (2 * X - 0.09) / 19; for (const s of [-1, 1]) span(b, slat, [x - 0.03, x + 0.03], [0.1, 0.91], [s * (Z - 0.012) - 0.014, s * (Z - 0.012) + 0.014], 0.004); } for (let i = 0; i < 15; i++) { const z = -Z + 0.045 + i * (2 * Z - 0.09) / 14; for (const s of [-1, 1]) span(b, slat, [s * (X - 0.012) - 0.014, s * (X - 0.012) + 0.014], [0.1, 0.91], [z - 0.03, z + 0.03], 0.004); }
  span(b, 'm3Stone', [-X - 0.05, X + 0.05], [0.92, 0.965], [-Z - 0.05, Z + 0.05], 0.012); for (const sx of [-1, 1]) for (const sz of [-1, 1]) post(b, 'm3Brass', 0.022, sx * 0.76, sz * 0.56, 0.96, 2.1, 14);
  extrude(b, 'm3White', outline(rect(-0.98, -0.78, 0.98, 0.78), 0.06), 0.09, flat(2.13), 0.01); b.add(slat, new THREE.CylinderGeometry(0.52, 1, 0.2, 4, 1).rotateY(Math.PI / 4).scale(1.36, 1, 1.08), pose(0, 2.27, 0));
  const tab = outline([[-0.066, 0], [0.066, 0], [0.066, -0.13, 0.05], [-0.066, -0.13, 0.05]]); for (let i = 0; i < 15; i++) for (const s of [-1, 1]) extrude(b, i % 2 ? 'm3White' : slat, tab, 0.012, pose(-0.93 + i * 0.1328, 2.115, s * 0.785)); for (let i = 0; i < 11; i++) for (const s of [-1, 1]) extrude(b, i % 2 ? 'm3White' : slat, tab, 0.012, pose(s * 0.985, 2.115, -0.664 + i * 0.1328, 0, 90 * deg));
  for (const x of [-0.42, 0, 0.42]) { rod(b, 'm3Leather', 0.005, [x, 2.08, 0.2], [x, 1.86, 0.2], 6); lathe(b, 'm3Brass', [[0.075, 1.76], [0.06, 1.81], [0.02, 1.86]], pose(x, 0, 0.2), 18); ball(b, 'm3LightWarm', 0.035, pose(x, 1.78, 0.2), 10); }
  // tủ kem kính phía trước, máy pha và ly phía sau
  span(b, 'm3Pane', [-0.6, 0.2], [0.965, 1.24], [0.44, 0.448]); span(b, 'm3Pane', [-0.6, 0.2], [1.236, 1.244], [0.1, 0.448]); for (const x of [-0.6, 0.192]) span(b, 'm3Pane', [x, x + 0.008], [0.965, 1.24], [0.1, 0.448]); [0xf3c9d6, 0xf6ecc9, 0x7a4a2c, 0xb9d8a8, 0xf0a65c].forEach((c, i) => { const x = -0.52 + i * 0.155; span(b, 'm3Inox', [x - 0.07, x + 0.07], [0.965, 1.03], [0.14, 0.4], 0.006); block(b, paint(c, 0.8), 0.125, 0.05, 0.24, pose(x, 1.045, 0.27), 0.024); });
  for (const [i, c] of [0xc98f4e, 0xe6b7a9, 0x8fae62].entries()) { const x = 0.38 + i * 0.13; cyl(b, 'm3Pane', 0.036, 0.046, 0.14, pose(x, 1.036, 0.32), 16); cyl(b, paint(c, 0.3), 0.033, 0.041, 0.105, pose(x, 1.02, 0.32), 14); rod(b, slat, 0.005, [x, 1.0, 0.32], [x + 0.02, 1.17, 0.33], 6); } for (let i = 0; i < 3; i++) { post(b, 'm3White', 0.04, -0.62 + i * 0.1, -0.4, 0.965, 1.2 - i * 0.05, 14); post(b, 'm3Pane', 0.06, 0.05 + i * 0.16, -0.42, 0.965, 1.16, 16); post(b, ['m3Broth', 'm3Orange', 'm3Herb'][i], 0.054, 0.05 + i * 0.16, -0.42, 0.97, 1.1, 14); post(b, 'm3Brushed', 0.062, 0.05 + i * 0.16, -0.42, 1.16, 1.18, 16); } block(b, 'm3Inox', 0.22, 0.32, 0.24, pose(0.62, 1.125, -0.36), 0.03);
  for (const s of [1, -1]) sign(b, 'TRÀ & KEM', 0.96, 0.2, pose(0, 2.27, s * 0.695, 0, s > 0 ? 0 : Math.PI).multiply(pose(0, 0, 0, -8 * deg)), { bg: null, fg: '#ffe9b8', glow: 0.55 });
};

// ------------------------------------------------------------ khu ăn uống
const DISHES = { 'PHỞ BÒ': [['Phở bò tái', '55.000'], ['Phở đặc biệt', '70.000'], ['Bún bò Huế', '60.000'], ['Trà đá', '5.000']], 'CƠM TẤM': [['Cơm sườn', '50.000'], ['Sườn bì chả', '65.000'], ['Cơm gà', '55.000'], ['Canh chua', '20.000']], 'CÀ PHÊ': [['Cà phê sữa đá', '29.000'], ['Bạc xỉu', '32.000'], ['Trà đào', '39.000'], ['Bánh mì', '25.000']] };
const food_stall = (b, name = 'PHỞ BÒ', color = 0xb91c1c) => {
  const A = paint(color, 0.55), css = `#${color.toString(16).padStart(6, '0')}`, dishes = DISHES[name] ?? DISHES['PHỞ BÒ'];
  span(b, 'm3SlateDark', [-1.52, 1.52], [0, 0.1], [-0.34, 0.33]); span(b, 'm3Laminate', [-1.58, 1.58], [0.1, 1.0], [-0.38, 0.36], 0.01); span(b, A, [-1.58, 1.58], [0.1, 0.3], [0.355, 0.375]); span(b, A, [-1.58, 1.58], [0.9, 0.98], [0.355, 0.38]);
  for (let i = 0; i < 35; i++) span(b, 'm3OakLight', [-1.56 + i * 0.09, -1.51 + i * 0.09], [0.31, 0.89], [0.355, 0.378]); span(b, 'm3Stone', [-1.63, 1.63], [1.0, 1.05], [-0.42, 0.46], 0.01); rod(b, 'm3Brushed', 0.018, [-1.5, 0.92, 0.53], [1.5, 0.92, 0.53], 12); for (const x of [-1.4, 0, 1.4]) rod(b, 'm3Brushed', 0.011, [x, 0.92, 0.53], [x, 0.95, 0.38]);
  // kính chắn, nồi lớn, khay thức ăn
  for (const x of [-0.42, 0.55, 1.52]) post(b, 'm3Brushed', 0.013, x, 0.3, 1.05, 1.44); span(b, 'm3Pane', [-0.42, 1.52], [1.1, 1.43], [0.296, 0.304]); span(b, 'm3Pane', [-0.42, 1.52], [1.432, 1.44], [0.06, 0.32]);
  for (const [i, x] of [-1.25, -0.78].entries()) { lathe(b, 'm3Inox', [[0, 1.05], [0.185, 1.05], [0.2, 1.07], [0.2, 1.33], [0.212, 1.34], [0.205, 1.35], [0.185, 1.345], [0.185, 1.29]], pose(x, 0, -0.02), 26); cyl(b, i ? 'm3Broth' : 'm3Crust', 0.186, 0.186, 0.01, pose(x, 1.3, -0.02), 24); for (const s of [-1, 1]) b.add('m3Brushed', new THREE.TorusGeometry(0.035, 0.007, 6, 14, Math.PI).rotateZ(-Math.PI / 2).scale(s, 1, 1), pose(x + s * 0.2, 1.25, -0.02)); rod(b, 'm3Brushed', 0.007, [x + 0.06, 1.28, 0.03], [x + 0.2, 1.58, 0.1]); for (let k = 0; k < 6; k++) ball(b, k % 2 ? 'm3Herb' : 'm3Yellow', 0.017, pose(x + 0.12 * Math.cos(k * 1.9), 1.307, -0.02 + 0.12 * Math.sin(k * 1.9)), 6); }
  ['m3Crust', 'm3Rice', 'm3Herb', 'm3Orange', 'm3Red', 'm3Crust'].forEach((food, i) => { const x = -0.22 + i * 0.31; ring(b, 'm3Inox', rect(x - 0.145, -0.24, x + 0.145, 0.16), rect(x - 0.13, -0.225, x + 0.13, 0.145), 0.05, flat(1.075)); span(b, 'm3Inox', [x - 0.13, x + 0.13], [1.05, 1.056], [-0.145, 0.225]); for (let k = 0; k < 9; k++) ball(b, food, 0.048, pose(x - 0.08 + (k % 3) * 0.08, 1.068, -0.07 + Math.floor(k / 3) * 0.11).multiply(new THREE.Matrix4().makeScale(1, 0.6, 1.1)), 7); });
  for (let i = 0; i < 5; i++) bowl(b, 'm3White', -1.05 + 0.02 * (i % 2), 1.05 + i * 0.028, 0.32, 0.085);
  // khung sau, bảng thực đơn, mái hiên và biển hiệu
  for (const s of [-1, 1]) post(b, 'm3SteelDark', 0.028, s * 1.52, -0.32, 0.98, 2.5, 14); span(b, 'm3SlateDark', [-1.52, 1.52], [1.5, 1.96], [-0.35, -0.325], 0.006);
  for (const [k, x] of [-0.77, 0.77].entries()) picture(b, `menu_${name}_${k}`, 1.42, 0.4, pose(x, 1.73, -0.323), (c, W, H) => {
    c.fillStyle = '#23262b'; c.fillRect(0, 0, W, H); c.fillStyle = css; c.fillRect(0, 0, W * 0.02, H); c.textBaseline = 'middle'; dishes.slice(k * 2, k * 2 + 2).forEach(([dish, price], i) => { const y = H * (0.28 + i * 0.44); c.font = `600 ${H * 0.24}px "Segoe UI", sans-serif`; c.fillStyle = '#f6efe2'; c.textAlign = 'left'; c.fillText(dish, W * 0.06, y); c.fillStyle = '#f2b84b'; c.textAlign = 'right'; c.fillText(price, W * 0.95, y); });
  }, 0.6);
  block(b, 'm3Slate', 3.34, 0.56, 0.62, pose(0, 2.27, -0.03), 0.03); sign(b, name, 2.6, 0.42, pose(0, 2.29, 0.2825), { bg: css, glow: 0.6 }); ring(b, 'm3Brass', rect(-1.33, 2.065, 1.33, 2.515), rect(-1.3, 2.095, 1.3, 2.485), 0.02, pose(0, 0, 0.286)); for (const y of [2.0, 2.545]) span(b, 'm3LightWarm', [-1.6, 1.6], [y, y + 0.012], [0.24, 0.27]);
  const slope = pose(0, 1.99, 0.29, 24 * deg); for (let i = 0; i < 22; i++) { const x = -1.575 + i * 0.15, m = i % 2 ? 'm3White' : A; block(b, m, 0.15, 0.012, 0.36, slope.clone().multiply(pose(x, 0, 0.17)), 0.002, 1); extrude(b, m, outline([[-0.075, 0], [0.075, 0], [0.075, -0.1, 0.05], [-0.075, -0.1, 0.05]]), 0.01, pose(x, 1.85, 0.606)); }
  for (const x of [-1.0, 0, 1.0]) { rod(b, 'm3Leather', 0.005, [x, 2.0, 0.08], [x, 1.76, 0.08], 6); lathe(b, A, [[0.11, 1.64], [0.1, 1.68], [0.03, 1.75], [0.015, 1.78]], pose(x, 0, 0.08), 20); ball(b, 'm3LightWarm', 0.04, pose(x, 1.655, 0.08), 10); }
};

const dining_set = (b) => {
  extrude(b, 'm3OakLight', disc(0.58), 0.03, flat(0.745), 0.008, 30); extrude(b, 'm3Laminate', disc(0.55), 0.006, flat(0.761), 0, 30); post(b, 'm3SteelDark', 0.04, 0, 0, 0.03, 0.73, 16); lathe(b, 'm3SteelDark', [[0.3, 0], [0.3, 0.015], [0.08, 0.04], [0.04, 0.08]], pose(0, 0, 0), 26);
  // hộp đũa, giấy ăn, chai gia vị, hai tô
  span(b, 'm3Teak', [-0.07, 0.07], [0.764, 0.86], [-0.04, 0.04], 0.008); for (let i = 0; i < 8; i++) rod(b, 'm3Oak1', 0.004, [-0.05 + i * 0.014, 0.85, -0.01 + (i % 3) * 0.012], [-0.056 + i * 0.016, 0.95, -0.014 + (i % 3) * 0.014], 5); span(b, 'm3White', [0.1, 0.22], [0.764, 0.81], [-0.05, 0.05], 0.006); block(b, 'm3Cloth', 0.05, 0.05, 0.04, pose(0.16, 0.825, 0, 0, 0.4), 0.01, 1); for (const [x, m] of [[-0.12, 'm3Red'], [-0.17, 'm3Broth']]) { post(b, m, 0.02, x, 0.02, 0.764, 0.85, 12); cyl(b, 'm3White', 0.016, 0.006, 0.03, pose(x, 0.865, 0.02), 10); }
  bowl(b, 'm3White', 0.12, 0.764, 0.34, 0.1, 'm3Broth'); bowl(b, 'm3White', -0.1, 0.764, -0.33, 0.1, 'm3Rice'); for (const [x, z] of [[0.12, 0.34], [-0.1, -0.33]]) { for (let k = 0; k < 4; k++) leaf(b, 'm3Herb', x, 0.832, z, 0.028, 0.013, k * 1.7, 10 * deg); for (const d of [0, 0.014]) rod(b, 'm3Oak1', 0.003, [x + 0.07 + d, 0.85, z - 0.08], [x - 0.02 + d, 0.853, z + 0.13], 5); }
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) within(b, pose(sx * 0.6, 0, sz * 0.6, 0, Math.atan2(sx, sz)), () => { lathe(b, 'm3Teak', [[0.15, 0.425], [0.19, 0.435], [0.195, 0.455], [0.18, 0.468], [0, 0.462]], pose(0, 0, 0), 22); for (const x of [-1, 1]) for (const z of [-1, 1]) rod(b, 'm3SteelDark', 0.011, [x * 0.15, 0, z * 0.15], [x * 0.1, 0.43, z * 0.1]); b.add('m3SteelDark', new THREE.TorusGeometry(0.183, 0.007, 6, 24).rotateX(Math.PI / 2), pose(0, 0.16, 0)); });
};

const tray_station = (b) => {
  span(b, 'm3SlateDark', [-0.6, 0.6], [0, 0.08], [-0.3, 0.3]); span(b, 'm3Slate', [-0.65, 0.65], [0.08, 1.08], [-0.34, 0.32], 0.02); span(b, 'm3OakLight', [-0.67, 0.67], [1.08, 1.12], [-0.36, 0.35], 0.01);
  for (const [i, [x, mat, text]] of [[-0.32, 'm3Green', 'THỨC ĂN THỪA'], [0.32, 'm3Blue', 'RÁC TÁI CHẾ']].entries()) { span(b, 'm3Laminate', [x - 0.3, x + 0.3], [0.1, 0.62], [0.31, 0.335], 0.008); block(b, 'm3Brushed', 0.18, 0.018, 0.025, pose(x, 0.55, 0.345), 0.006, 1); ring(b, mat, rect(x - 0.24, 0.66, x + 0.24, 0.92), rect(x - 0.19, 0.7, x + 0.19, 0.88), 0.03, pose(0, 0, 0.325), 0.03, 0.02); block(b, 'm3Leather', 0.38, 0.18, 0.012, pose(x, 0.79, 0.305, 10 * deg), 0.008); sign(b, text, 0.46, 0.075, pose(x, 0.99, 0.3215), { bg: i ? '#2f5f88' : '#317048' }); }
  for (let i = 0; i < 9; i++) extrude(b, 'm3Orange', outline(rect(-0.2, -0.14, 0.2, 0.14), 0.04), 0.012, pose(-0.34 + (i % 2) * 0.006, 1.128 + i * 0.016, -0.05).multiply(pose(0, 0, 0, -Math.PI / 2)), 0.003); // chồng khay
  span(b, 'm3Inox', [0.02, 0.58], [1.12, 1.2], [-0.24, 0.1], 0.012); for (let k = 0; k < 3; k++) for (let i = 0; i < 5; i++) bowl(b, 'm3White', 0.12 + k * 0.18, 1.2 + i * 0.022, -0.07, 0.075); sign(b, 'TRẢ KHAY', 0.7, 0.16, pose(0, 1.48, -0.293), { bg: '#c2561d', glow: 0.4 }); block(b, 'm3SlateDark', 0.76, 0.22, 0.02, pose(0, 1.48, -0.305), 0.01); for (const x of [-0.3, 0.3]) post(b, 'm3SteelDark', 0.012, x, -0.305, 1.1, 1.4);
};

// ------------------------------------------------------------ nhà hàng VIP
// ghế nhung lưng cong, chân đồng
const velvet_chair = (b, V) => {
  cushion(b, V, 0.48, 0.1, 0.46, pose(0, 0.445, 0.01), 0.04, 0.014); extrude(b, 'm3Brass', outline(rect(-0.215, -0.215, 0.215, 0.205), 0.06), 0.016, flat(0.385), 0.003);
  const back = arc(0, 0.0, 0.25, 22 * deg, 158 * deg, 14); soft(b, V, strap(back, 0.026), 0.46, flat(0.72), 0.012); for (let i = 1; i < 14; i += 2) rod(b, V, 0.012, [back[i][0] * 0.905, 0.52, -back[i][1] * 0.905], [back[i][0] * 0.905, 0.93, -back[i][1] * 0.905], 6); for (let i = 0; i < 14; i++) rod(b, 'm3Brass', 0.008, [back[i][0], 0.955, -back[i][1]], [back[i + 1][0], 0.955, -back[i + 1][1]], 6);
  for (const x of [-1, 1]) for (const z of [-1, 1]) cyl(b, 'm3Brass', 0.009, 0.015, 0.39, pose(x * 0.2, 0.19, z * 0.19, z * 3 * deg, 0, -x * 3 * deg), 10);
};
// chỗ ngồi: đĩa viền đồng, khăn, dao nĩa, ly
const setting = (b, x, y, z, turn) => within(b, pose(x, y, z, 0, turn), () => { plate(b, 0, 0, 0, 0.135, 'm3Brass'); plate(b, 0, 0.004, 0, 0.12); lathe(b, 'm3Cloth', [[0.045, 0.012], [0.03, 0.05], [0.004, 0.11]], pose(0, 0, 0), 6); for (const s of [-1, 1]) block(b, 'm3Brushed', 0.012, 0.004, 0.17, pose(s * 0.165, 0.003, 0), 0.0015, 1); block(b, 'm3Brushed', 0.022, 0.004, 0.05, pose(-0.165, 0.003, -0.07), 0.0015, 1); wineGlass(b, 0.13, 0, -0.14); });
// khăn trải bàn tròn rủ thành nếp
const drape = (b, mat, r, y0, y1, folds) => {
  const n = 96, rows = 7, pos = [0, y1, 0], idx = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, t = j ? (j - 1) / (rows - 1) : 0, R = j ? r + 0.012 + 0.05 * t + 0.032 * t * Math.cos(folds * a) + 0.012 * t * Math.cos(folds * 2.5 * a + 1) : r - 0.01; pos.push(R * Math.sin(a), j ? y1 - 0.012 - (y1 - 0.012 - y0) * t : y1, R * Math.cos(a)); }
  for (let i = 0; i < n; i++) idx.push(0, 1 + i, 1 + (i + 1) % n); for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const p = 1 + j * n + i, q = 1 + j * n + (i + 1) % n; idx.push(p, p + n, q, q, p + n, q + n); }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); b.add(mat, g, pose(0, 0, 0));
};
const fine_table = (b, color = 0x7f1d2d) => {
  const V = paint(color, 0.9, 0.02); drape(b, 'm3Cloth', 0.6, 0.04, 0.755, 16); extrude(b, V, disc(0.3), 0.004, flat(0.7575), 0, 30);
  for (let k = 0; k < 4; k++) { const a = k * 90 * deg; setting(b, 0.43 * Math.sin(a), 0.757, 0.43 * Math.cos(a), a); within(b, pose(0.82 * Math.sin(a), 0, 0.82 * Math.cos(a), 0, a + Math.PI), () => velvet_chair(b, V)); }
  lathe(b, 'm3Brass', [[0.05, 0.76], [0.035, 0.775], [0.06, 0.82], [0.052, 0.85], [0.046, 0.85]], pose(0, 0, 0), 18); flowers(b, 0, 0.87, 0, [V, 'm3Cloth', 'm3Red'], 18); for (const s of [-1, 1]) candle(b, s * 0.17, 0.76, s * 0.06);
};
const banquet_table = (b, w = 3, color = 0x14503c) => {
  const V = paint(color, 0.9, 0.02), X = w / 2, n = Math.floor(w); extrude(b, 'm3Ebony', outline(rect(-X, -0.55, X, 0.55), 0.12), 0.05, flat(0.74), 0.012, 6); extrude(b, 'm3Brass', outline(rect(-X + 0.02, -0.53, X - 0.02, 0.53), 0.11), 0.012, flat(0.71), 0, 6);
  for (const s of [-1, 1]) { const x = s * (X - 0.5); for (const d of [-1, 1]) { rod(b, 'm3Brass', 0.022, [x, 0.02, d * 0.4], [x, 0.7, -d * 0.24], 12); } rod(b, 'm3Brass', 0.022, [x, 0.022, -0.44], [x, 0.022, 0.44], 12); } rod(b, 'm3Brass', 0.016, [-X + 0.5, 0.375, 0], [X - 0.5, 0.375, 0], 10);
  span(b, 'm3Cloth', [-X + 0.05, X - 0.05], [0.7655, 0.769], [-0.16, 0.16]); for (let i = 0; i < n; i++) { const x = i - (n - 1) / 2; for (const s of [-1, 1]) { setting(b, x, 0.768, s * 0.36, s > 0 ? 0 : Math.PI); within(b, pose(x, 0, s * 0.8, 0, s > 0 ? Math.PI : 0), () => velvet_chair(b, V)); } }
  for (const x of [-0.5, 0.5]) { lathe(b, 'm3Brass', [[0.08, 0.769], [0.07, 0.78], [0.018, 0.8], [0.018, 0.93], [0.03, 0.94]], pose(x, 0, 0), 18); for (const d of [-1, 0, 1]) { if (d) rod(b, 'm3Brass', 0.008, [x, 0.89, 0], [x + d * 0.1, 0.9, 0], 8); candle(b, x + d * 0.1, d ? 0.89 : 0.94, 0, 0.12); } } lathe(b, 'm3Brass', [[0.08, 0.769], [0.13, 0.81], [0.12, 0.83]], pose(0, 0, 0), 20); flowers(b, 0, 0.84, 0, ['m3Cloth', V, 'm3Orange'], 22, 0.14);
};

const booth = (b, color = 0x14503c) => { // ghế vòng cung may múi, mở về phía +z
  const V = paint(color, 0.9, 0.02), half = 100 * deg, A0 = Math.PI / 2 - half, A1 = Math.PI / 2 + half, bow = (r0, r1, y, t, mat, bevel = 0) => soft(b, mat, band(0, 0, r0, r1, A0, A1, 30), t, flat(y), bevel);
  bow(0.62, 0.98, 0.06, 0.12, 'm3Ebony'); bow(0.55, 1.0, 0.25, 0.26, V, 0.02); bow(0.545, 0.555, 0.14, 0.02, 'm3Brass'); bow(0.52, 0.9, 0.43, 0.13, V, 0.035); bow(0.985, 1.05, 0.56, 1.04, 'm3Ebony', 0.01); bow(0.975, 1.06, 1.09, 0.022, 'm3Brass', 0.004);
  const N = 21; for (let i = 0; i < N; i++) { const a = Math.PI + (i / (N - 1) - 0.5) * 2 * (half - 5 * deg); within(b, pose(0, 0, 0, 0, a), () => cushion(b, V, 0.166, 0.13, 0.6, pose(0, 0.775, 0.92, 86 * deg), 0.05, 0.012)); }
  extrude(b, 'm3Stone', disc(0.41), 0.03, flat(0.745), 0.008, 32); extrude(b, 'm3Brass', disc(0.415, 0.4), 0.02, flat(0.735), 0, 32); lathe(b, 'm3Brass', [[0.24, 0], [0.24, 0.012], [0.05, 0.04], [0.03, 0.1], [0.03, 0.66], [0.1, 0.73]], pose(0, 0, 0), 26); candle(b, 0, 0.76, 0, 0.1); wineGlass(b, 0.17, 0.76, -0.12); wineGlass(b, -0.17, 0.76, -0.12); plate(b, 0.02, 0.76, -0.24, 0.1); flowers(b, -0.02, 0.775, 0.18, ['m3Red', 'm3Cloth'], 10, 0.06);
};

const grand_piano = (b) => { // người đàn ngồi ở phía -x, nắp mở về +z
  const L = 'm3Lacquer', path = (k, Kind = THREE.Shape) => { const s = new Kind(), g = k; s.moveTo(-0.72 + g, -0.74 + g); s.lineTo(-0.1, -0.74 + g); s.bezierCurveTo(0.42 - g, -0.74 + g, 0.36 - g, -0.1 + g, 0.76, -0.04 + g); s.bezierCurveTo(1.12 - g, 0.03 + g, 1.22 - g, 0.3, 1.22 - g, 0.74 - g); s.lineTo(-0.72 + g, 0.74 - g); s.closePath(); return s; };
  const rim = path(0); rim.holes.push(path(0.035, THREE.Path)); soft(b, L, path(0), 0.24, flat(0.75), 0.012, 18); soft(b, L, rim, 0.13, flat(0.935), 0, 18); extrude(b, 'm3Teak', path(0.034), 0.008, flat(0.876), 0, 18); extrude(b, 'm3Brass', path(0.09), 0.01, flat(0.89), 0, 18);
  for (let i = 0; i < 26; i++) { const z = -0.62 + i * 0.05, far = z > 0.05 ? 0.2 + Math.max(0, 0.66 - z) * 0.2 : 1.1 - Math.max(0, z + 0.3) * 1.9; rod(b, 'm3Inox', 0.0022, [-0.45, 0.9, z], [Math.min(far, 1.08), 0.9, z + 0.02], 4); } span(b, 'm3Red', [-0.42, -0.36], [0.9, 0.92], [-0.64, 0.64]); span(b, L, [-0.62, -0.46], [0.88, 0.94], [-0.7, 0.7], 0.008);
  within(b, pose(0, 1.0, -0.74, -40 * deg), () => { b.add(L, new THREE.ExtrudeGeometry(path(-0.01), { depth: 0.022, bevelEnabled: false, curveSegments: 18 }).rotateX(-Math.PI / 2), pose(0, 0, 0.74)); }); rod(b, 'm3Brass', 0.011, [0.18, 0.95, 0.5], [0.24, 1.86, 0.18], 10);
  // bàn phím: 52 phím trắng, 36 phím đen
  span(b, L, [-0.98, -0.7], [0.62, 0.7], [-0.74, 0.74], 0.015); for (const s of [-1, 1]) block(b, L, 0.27, 0.13, 0.07, pose(-0.835, 0.755, s * 0.705), 0.02); for (let i = 0; i < 52; i++) { const z = -0.655 + (i + 0.5) * 1.31 / 52; span(b, 'm3Ivory', [-0.95, -0.76], [0.7, 0.728], [z - 0.0117, z + 0.0117]); if (![2, 6].includes(i % 7) && i < 51) span(b, L, [-0.88, -0.76], [0.728, 0.742], [z + 0.0126 - 0.007, z + 0.0126 + 0.007]); } span(b, 'm3Red', [-0.765, -0.755], [0.72, 0.735], [-0.66, 0.66]); span(b, L, [-0.76, -0.72], [0.7, 0.96], [-0.67, 0.67], 0.008);
  block(b, L, 0.02, 0.24, 0.62, pose(-0.54, 1.07, 0, 0, 0, 18 * deg), 0.006); for (const s of [-1, 1]) block(b, 'm3Cloth', 0.004, 0.2, 0.15, pose(-0.556, 1.085, s * 0.08, 0, 0, 18 * deg), 0.001, 1);
  for (const [x, z] of [[-0.58, -0.6], [-0.58, 0.6], [0.92, -0.42]]) { lathe(b, L, [[0.032, 0.1], [0.045, 0.14], [0.05, 0.3], [0.075, 0.55], [0.09, 0.64]], pose(x, 0, z), 18); lying(b, 'm3Brass', 0.045, 0.04, pose(x, 0.045, z), 'x', 16); post(b, 'm3Brass', 0.03, x, z, 0.06, 0.12); } for (const z of [-0.09, 0.09]) rod(b, L, 0.013, [-0.5, 0.12, z * 0.7], [-0.5, 0.64, z]); block(b, L, 0.12, 0.05, 0.26, pose(-0.5, 0.11, 0), 0.012); for (const z of [-0.07, 0, 0.07]) block(b, 'm3Brass', 0.12, 0.012, 0.03, pose(-0.6, 0.08, z), 0.005, 1);
  cushion(b, 'm3FeltWine', 0.34, 0.1, 0.8, pose(-1.17, 0.47, 0), 0.04, 0.014); block(b, L, 0.32, 0.06, 0.78, pose(-1.17, 0.4, 0), 0.01); for (const z of [-0.34, 0.34]) for (const x of [-0.12, 0.12]) cyl(b, L, 0.014, 0.024, 0.38, pose(-1.17 + x, 0.19, z), 10); for (let i = 0; i < 8; i++) ball(b, 'm3FeltWine', 0.012, pose(-1.17 + (i % 2 ? 0.07 : -0.07), 0.53, -0.27 + Math.floor(i / 2) * 0.18), 6);
};

const wine_wall = (b) => {
  const E = 'm3Ebony'; span(b, E, [-0.9, 0.9], [0, 2.4], [-0.28, -0.25]); for (const s of [-1, 1]) span(b, E, s > 0 ? [0.855, 0.9] : [-0.9, -0.855], [0, 2.4], [-0.28, 0.24], 0.006); span(b, E, [-0.9, 0.9], [2.33, 2.4], [-0.28, 0.24], 0.006); span(b, 'm3Brass', [-0.92, 0.92], [2.4, 2.425], [-0.29, 0.27], 0.004); span(b, 'm3SlateDark', [-0.87, 0.87], [0, 0.08], [-0.25, 0.2]); span(b, 'm3LightWarm', [-0.85, 0.85], [0.6, 2.32], [-0.249, -0.244]);
  span(b, E, [-0.86, 0.86], [0.08, 0.56], [-0.25, 0.2]); for (let i = 0; i < 24; i++) span(b, 'm3Walnut', [-0.845 + i * 0.0715, -0.8 + i * 0.0715], [0.1, 0.54], [0.195, 0.222], 0.005); span(b, 'm3Stone', [-0.88, 0.88], [0.56, 0.6], [-0.26, 0.25], 0.006);
  const wines = ['m3Bottle4', 'm3Bottle1', 'm3Bottle4', 'm3Bottle2']; for (let row = 0; row < 4; row++) { const y = 0.64 + row * 0.225; for (const z of [-0.12, 0.12]) { span(b, 'm3Walnut', [-0.855, 0.855], [y - 0.02, y + 0.012], [z - 0.012, z + 0.012]); } for (let i = 0; i < 13; i++) { // chai nằm, cổ quay ra ngoài
    const x = -0.78 + i * 0.13, m = wines[(i * 3 + row) % 4]; lying(b, m, 0.042, 0.22, pose(x, y + 0.054, -0.07), 'z', 14); b.add(m, new THREE.CylinderGeometry(0.014, 0.042, 0.05, 14).rotateX(Math.PI / 2), pose(x, y + 0.054, 0.065)); lying(b, m, 0.014, 0.08, pose(x, y + 0.054, 0.13), 'z', 10); lying(b, (i + row) % 3 ? 'm3Brass' : 'm3Red', 0.0155, 0.045, pose(x, y + 0.054, 0.152), 'z', 10); } }
  for (const [j, y] of [1.56, 1.95].entries()) { span(b, 'm3Walnut', [-0.855, 0.855], [y - 0.022, y], [-0.25, 0.2], 0.003); span(b, 'm3LightWarm', [-0.85, 0.85], [y - 0.026, y - 0.022], [0.15, 0.18]); for (let i = 0; i < 13; i++) { const x = -0.78 + i * 0.13; bottle(b, wines[(i + j) % 4], x, y, -0.02, 0.31); post(b, 'm3Ivory', 0.0372, x, -0.02, y + 0.06, y + 0.14, 12); } }
  for (const s of [-1, 1]) { ring(b, 'm3Brass', s > 0 ? rect(0.004, 0.61, 0.86, 2.325) : rect(-0.86, 0.61, -0.004, 2.325), s > 0 ? rect(0.026, 0.632, 0.838, 2.303) : rect(-0.838, 0.632, -0.026, 2.303), 0.02, pose(0, 0, 0.226)); span(b, 'm3Pane', s > 0 ? [0.026, 0.838] : [-0.838, -0.026], [0.632, 2.303], [0.222, 0.228]); rod(b, 'm3Brass', 0.009, [s * 0.05, 1.25, 0.262], [s * 0.05, 1.7, 0.262], 10); for (const y of [1.29, 1.66]) rod(b, 'm3Brass', 0.006, [s * 0.05, y, 0.23], [s * 0.05, y, 0.262], 6); }
};

const host_desk = (b) => {
  const E = 'm3Ebony'; span(b, 'm3Brass', [-0.45, 0.45], [0, 0.05], [-0.26, 0.27], 0.008); span(b, E, [-0.43, 0.43], [0.05, 1.02], [-0.24, 0.24], 0.015); for (let i = 0; i < 13; i++) if (Math.abs(i - 6) > 2) lying(b, 'm3Walnut', 0.028, 0.92, pose(-0.39 + i * 0.065, 0.53, 0.235, 0, 0, Math.PI / 2), 'x', 12);
  span(b, E, [-0.17, 0.17], [0.07, 1.0], [0.23, 0.268], 0.01); ring(b, 'm3Brass', rect(-0.15, 0.36, 0.15, 0.74), rect(-0.14, 0.37, 0.14, 0.73), 0.01, pose(0, 0, 0.27)); lettering(b, 'm3LightWarm', 'VIP', 0.142, 0.5, 0.268, 0.1); span(b, 'm3Brass', [-0.06, 0.06], [0.44, 0.448], [0.268, 0.274]);
  span(b, 'm3Stone', [-0.5, 0.5], [1.02, 1.06], [-0.32, 0.32], 0.01); span(b, 'm3Brass', [-0.495, 0.495], [1.005, 1.02], [-0.3, 0.3], 0.004); const top = pose(-0.08, 1.11, -0.06, -14 * deg); block(b, E, 0.52, 0.02, 0.36, top, 0.006); // sổ đặt bàn mở về phía nhân viên
  for (const s of [-1, 1]) { block(b, 'm3Cloth', 0.2, 0.014, 0.27, top.clone().multiply(pose(s * 0.103, 0.017, 0, 0, 0, -s * 2 * deg)), 0.004, 1); for (let i = 0; i < 6; i++) block(b, 'm3SteelLight', 0.15, 0.001, 0.004, top.clone().multiply(pose(s * 0.105, 0.0252, -0.09 + i * 0.035, 0, 0, -s * 2 * deg)), 0.0004, 1); } rod(b, 'm3Brass', 0.005, [0.02, 1.15, 0.05], [0.1, 1.15, -0.06], 8);
  lathe(b, 'm3Brass', [[0.07, 1.06], [0.065, 1.075], [0.014, 1.09], [0.012, 1.34]], pose(0.35, 0, 0.08), 20); lathe(b, 'm3LightWarm', [[0.115, 1.32], [0.075, 1.47]], pose(0.35, 0, 0.08), 22); lathe(b, 'm3Cloth', [[0.074, 1.471], [0.0, 1.472]], pose(0.35, 0, 0.08), 22); lathe(b, 'm3Brass', [[0.05, 1.06], [0.045, 1.075], [0.02, 1.095], [0, 1.1]], pose(-0.41, 0, 0.2), 16);
};

export const TOWN = {
  car, motorbikes, pillar, guard_booth, wet_sign, clothes_rack, display_table, gadget_table, checkout, kiosk,
  food_stall, dining_set, tray_station, fine_table, banquet_table, booth, grand_piano, wine_wall, host_desk,
};
