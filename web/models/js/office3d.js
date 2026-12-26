// Đồ văn phòng và sảnh. Ghế xoay và bộ máy tính dựng lại theo "Office Chair Modern" và "PSX Modern Computer",
// các món còn lại tự thiết kế cho cùng phong cách. Quy ước như furniture3d.js: gốc ở tâm chân đồ vật
// trên mặt sàn, mặt trước hướng +z, 1 đơn vị = 1 mét.
import * as THREE from 'three';
import { MAT } from '../../js/batch.js';
import { fitted, lettering } from './furniture3d.js';
import { block, cushion, extrude, flat, outline, pose, rect, ring, side, span } from './shapes.js';

const std = (color, roughness, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
const glow = (color, power) => std(color, 0.3, 0, { emissive: color, emissiveIntensity: power });
Object.assign(MAT, {
  m3White: std('#eceeee', 0.4, 0.1), m3Leather: std('#1c1c1e', 0.5), m3Plastic: std('#232427', 0.55, 0.1),
  m3Laminate: std('#e4e2dc', 0.5), m3OakLight: std('#bd9a72', 0.6), m3FeltBlue: std('#51687a', 0.95), m3FeltSage: std('#7d8c7c', 0.95),
  m3Leaf: std('#4d7f4a', 0.75), m3LeafDark: std('#35633c', 0.8), m3Soil: std('#3a2e25', 0.95), m3Bark: std('#6d5138', 0.9),
  m3Brushed: std('#b9bec2', 0.28, 0.85), m3Stone: std('#3b3e43', 0.35, 0.15), m3Pane: std('#bfe0ea', 0.06, 0.1, { transparent: true, opacity: 0.26, depthWrite: false }),
  m3Screen: glow('#d5eef1', 0.55), m3ScreenWave: glow('#3f9fa8', 0.5), m3ScreenDeep: glow('#17616c', 0.45),
  m3LightWarm: glow('#ffe2b0', 1.1), m3Green: std('#3f8f5b', 0.6), m3Yellow: std('#d9a92f', 0.6), m3Blue: std('#3c78a8', 0.6), m3Red: std('#c0483a', 0.6),
});

const deg = Math.PI / 180;
export const cyl = (b, mat, r0, r1, h, m, seg = 16) => b.add(mat, new THREE.CylinderGeometry(r1, r0, h, seg), m);
export const post = (b, mat, r, x, z, y0, y1, seg = 12) => cyl(b, mat, r, r, y1 - y0, pose(x, (y0 + y1) / 2, z), seg);
// thanh tròn nối hai điểm
export function rod(b, mat, r, from, to, seg = 8) {
  const a = new THREE.Vector3(...from), c = new THREE.Vector3(...to), d = c.clone().sub(a);
  const m = new THREE.Matrix4().compose(a.add(c).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), new THREE.Vector3(1, 1, 1));
  cyl(b, mat, r, r, d.length(), m, seg);
}
// dải dày 2t chạy dọc một đường gấp khúc, trả về đa giác khép kín
export function strap(pts, t) {
  const up = [], down = [];
  pts.forEach(([x, y], i) => {
    const [ax, ay] = pts[Math.max(i - 1, 0)], [cx, cy] = pts[Math.min(i + 1, pts.length - 1)];
    const L = Math.hypot(cx - ax, cy - ay), nx = -(cy - ay) / L * t, ny = (cx - ax) / L * t;
    up.push([x + nx, y + ny]); down.unshift([x - nx, y - ny]);
  });
  return outline([...up, ...down]);
}

// ------------------------------------------------------------ dựng theo mẫu
const office_chair = fitted(0.75, 0.76, (b) => {
  // tựa lưng và mặt ngồi là một tấm da liền, nhìn từ bên hông: [z, y]
  const pad = [[0.278, 0.412], [0.278, 0.478, 0.025], [0.09, 0.495], [-0.2, 0.487, 0.05], [-0.236, 0.53], [-0.22, 0.706], [-0.25, 0.966, 0.02], [-0.314, 0.966, 0.02], [-0.282, 0.71], [-0.3, 0.53], [-0.27, 0.425, 0.05]];
  const rail = [[0.268, 0.422], [0.268, 0.466, 0.02], [0.09, 0.483], [-0.205, 0.475, 0.06], [-0.247, 0.53], [-0.232, 0.706], [-0.26, 0.956, 0.012], [-0.304, 0.956, 0.012], [-0.271, 0.71], [-0.289, 0.532], [-0.262, 0.435, 0.045]];
  extrude(b, 'm3Leather', outline(pad, 0.01), 0.494, side(0), 0.008, 3);
  for (const s of [-1, 1]) {
    extrude(b, 'm3White', outline(rail, 0.006), 0.018, side(s * 0.255), 0, 3);
    // tay ghế: dải phẳng phía trên, thanh chống mảnh chéo xuống
    extrude(b, 'm3White', strap([[-0.25, 0.704], [0.17, 0.71], [0.212, 0.703], [0.236, 0.682], [0.238, 0.655], [0.222, 0.632]], 0.007), 0.066, side(s * 0.296));
    extrude(b, 'm3White', strap([[0.228, 0.64], [0.085, 0.462]], 0.007), 0.022, side(s * 0.274));
  }
  span(b, 'm3Plastic', [-0.07, 0.07], [0.362, 0.418], [-0.1, 0.11], 0.012);
  cyl(b, 'm3Plastic', 0.03, 0.05, 0.05, pose(0, 0.345, 0));
  rod(b, 'm3Plastic', 0.008, [0.05, 0.385, 0.02], [0.25, 0.372, 0.02], 6);
  post(b, 'm3Brushed', 0.014, 0, 0, 0.24, 0.35); post(b, 'm3Plastic', 0.025, 0, 0, 0.075, 0.25); post(b, 'm3White', 0.04, 0, 0, 0.125, 0.165);
  for (let k = 0; k < 5; k++) { // chân sao năm cánh
    const turn = pose(0, 0, 0, 0, (-19 - 72 * k) * deg);
    extrude(b, 'm3White', strap([[0.02, 0.146], [0.13, 0.15], [0.24, 0.132], [0.335, 0.104]], 0.011), 0.034, turn.clone().multiply(side(0)));
    block(b, 'm3White', 0.05, 0.04, 0.055, turn.clone().multiply(pose(0, 0.078, 0.33)), 0.012, 1);
    b.add('m3Plastic', new THREE.CylinderGeometry(0.043, 0.043, 0.046, 12).rotateZ(Math.PI / 2), turn.clone().multiply(pose(0, 0.043, 0.332)));
  }
});

// hình nền gợn sóng: các cung tròn quanh góc trên bên phải, cắt gọn trong khung màn hình
function wallpaper(b, w, h, m) {
  span2(b, 'm3Screen', w, h, m, 0);
  for (let i = 0; i < 6; i++) {
    const r0 = w * (0.16 + i * 0.155), r1 = r0 + w * (0.05 + i * 0.004), pos = [], n = 18;
    const at = (r, k) => { const a = Math.PI + (k / n) * Math.PI / 2; return [Math.max(-w / 2, w / 2 + r * Math.cos(a)), Math.max(-h / 2, h / 2 + r * Math.sin(a)), 0.0012]; };
    for (let k = 0; k < n; k++) { const A = at(r0, k), B = at(r1, k), C = at(r1, k + 1), D = at(r0, k + 1); pos.push(...A, ...B, ...C, ...A, ...C, ...D); }
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, k) => (k % 3 === 2 ? 1 : 0)), 3));
    b.add(i % 2 ? 'm3ScreenDeep' : 'm3ScreenWave', g, m);
  }
}
const span2 = (b, mat, w, h, m, z) => b.add(mat, new THREE.PlaneGeometry(w, h), m.clone().multiply(pose(0, 0, z)));

function monitorAt(b, x, y, z) {
  span(b, 'm3Plastic', [x - 0.308, x + 0.308], [y + 0.1, y + 0.455], [z - 0.014, z + 0.012], 0.008);
  span(b, 'm3Plastic', [x - 0.15, x + 0.15], [y + 0.17, y + 0.37], [z - 0.032, z - 0.01], 0.01);
  wallpaper(b, 0.596, 0.325, pose(x, y + 0.284, z + 0.0135));
  span(b, 'm3Plastic', [x - 0.026, x + 0.026], [y + 0.008, y + 0.26], [z - 0.055, z - 0.03], 0.004);
  span(b, 'm3Plastic', [x - 0.092, x + 0.092], [y, y + 0.01], [z - 0.085, z + 0.045], 0.004);
}
export function keyboardAt(b, x, z) {
  span(b, 'm3Plastic', [x - 0.184, x + 0.184], [0, 0.014], [z - 0.07, z + 0.07], 0.005);
  for (let r = 0; r < 5; r++) for (let k = 0; k < 14; k++) {
    if (r === 4 && k > 3 && k < 8) continue;
    const kx = x - 0.166 + k * 0.0243 + (k > 10 ? 0.009 : 0), kz = z - 0.052 + r * 0.0235;
    span(b, 'm3Leather', [kx - 0.0105, kx + 0.0105], [0.012, 0.0185], [kz - 0.01, kz + 0.01]);
  }
  span(b, 'm3Leather', [x - 0.079, x + 0.014], [0.012, 0.0185], [z + 0.032, z + 0.052]);
}
export function mouseAt(b, x, z) {
  b.add('m3Plastic', new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.03, 0.034, 0.055), pose(x, 0, z));
  span(b, 'm3SteelLight', [x - 0.004, x + 0.004], [0.026, 0.035], [z - 0.035, z - 0.014], 0.003);
}
function towerAt(b, x, z, turn) { // thùng máy: mặt trước lưới có 3 quạt, hông phải là kính
  const m = pose(x, 0, z, 0, turn), at = (px, py, pz, rx = 0) => m.clone().multiply(pose(px, py, pz, rx));
  const box = (mat, w, h, d, px, py, pz, r = 0.004) => block(b, mat, w, h, d, at(px, py, pz), r, 1);
  box('m3Plastic', 0.232, 0.53, 0.5, 0, 0.29, 0, 0.012);
  for (const sx of [-0.08, 0.08]) for (const sz of [-0.18, 0.18]) box('m3Leather', 0.05, 0.03, 0.07, sx, 0.015, sz);
  box('m3Gloss', 0.006, 0.47, 0.42, 0.116, 0.295, -0.01, 0.002); // kính hông
  box('m3SteelDark', 0.003, 0.09, 0.22, 0.12, 0.26, -0.03, 0.001); box('m3SteelLight', 0.003, 0.13, 0.05, 0.12, 0.4, 0.02, 0.001);
  box('m3Leather', 0.206, 0.49, 0.012, 0, 0.29, 0.254);
  for (const y of [0.135, 0.29, 0.445]) {
    b.add('m3SteelDark', new THREE.TorusGeometry(0.066, 0.005, 5, 22), at(0, y, 0.261));
    for (let k = 0; k < 3; k++) b.add('m3SteelDark', new THREE.BoxGeometry(0.118, 0.012, 0.003), at(0, y, 0.261).multiply(pose(0, 0, 0, 0, 0, k * 60 * deg)));
  }
  box('m3Leather', 0.17, 0.004, 0.32, 0, 0.556, -0.05, 0.001);
  b.add('m3LedCyan', new THREE.CylinderGeometry(0.008, 0.008, 0.004, 10), at(0.07, 0.556, 0.2));
}
const computer = fitted(1.06, 0.62, (b) => {
  towerAt(b, -0.36, 0, 15 * deg); monitorAt(b, 0.163, 0, -0.15); keyboardAt(b, 0.163, 0.09); mouseAt(b, 0.44, 0.09);
});
// màn hình rời để đặt trên quầy
const monitor = fitted(0.62, 0.15, (b) => monitorAt(b, 0, 0, 0.02));

// ------------------------------------------------------------ bàn làm việc, phòng họp
const office_desk = fitted(1.4, 0.72, (b) => {
  span(b, 'm3OakLight', [-0.7, 0.7], [0.712, 0.74], [-0.35, 0.35], 0.006);
  for (const s of [-1, 1]) ring(b, 'm3SteelDark', rect(-0.32, 0, 0.32, 0.712), rect(-0.285, 0.035, 0.285, 0.677), 0.04, side(s * 0.655));
  span(b, 'm3SteelDark', [-0.64, 0.64], [0.66, 0.7], [-0.3, -0.26]);
  span(b, 'm3FeltBlue', [-0.68, 0.68], [0.7, 1.12], [-0.352, -0.33], 0.008); // vách nỉ chắn phía trước
  span(b, 'm3Laminate', [0.2, 0.6], [0.06, 0.6], [-0.2, 0.3], 0.01); // hộc tủ di động
  for (const y of [0.24, 0.42]) span(b, 'm3SlateDark', [0.21, 0.59], [y - 0.003, y + 0.003], [0.298, 0.303]);
  for (const y of [0.21, 0.39, 0.57]) span(b, 'm3SteelDark', [0.35, 0.45], [y - 0.006, y + 0.006], [0.3, 0.312]);
  for (const x of [0.25, 0.55]) for (const z of [-0.15, 0.25]) post(b, 'm3Leather', 0.022, x, z, 0, 0.06, 10);
});

const meeting_table = fitted(2.6, 1.15, (b) => {
  extrude(b, 'm3Walnut', outline(rect(-1.3, -0.575, 1.3, 0.575), 0.22), 0.045, flat(0.7175), 0.008, 8);
  for (const s of [-1, 1]) ring(b, 'm3SteelDark', [[-0.42, 0], [0.42, 0], [0.32, 0.695], [-0.32, 0.695]], [[-0.365, 0.045], [0.365, 0.045], [0.28, 0.65], [-0.28, 0.65]], 0.07, side(s * 0.85));
  span(b, 'm3SteelDark', [-0.85, 0.85], [0.62, 0.68], [-0.03, 0.03]);
  span(b, 'm3SlateDark', [-0.22, 0.22], [0.74, 0.746], [-0.07, 0.07], 0.002);
  for (const x of [-0.12, 0, 0.12]) span(b, 'm3Leather', [x - 0.025, x + 0.025], [0.746, 0.749], [-0.025, 0.025]);
});

const tv_stand = fitted(1.5, 0.5, (b) => {
  span(b, 'm3Plastic', [-0.75, 0.75], [0.95, 1.82], [-0.02, 0.025], 0.01);
  wallpaper(b, 1.46, 0.82, pose(0, 1.387, 0.0265));
  for (const s of [-1, 1]) { span(b, 'm3SteelDark', [s * 0.3 - 0.025, s * 0.3 + 0.025], [0.05, 1.5], [-0.07, -0.02], 0.005); span(b, 'm3SteelDark', [s * 0.3 - 0.03, s * 0.3 + 0.03], [0.04, 0.08], [-0.25, 0.25], 0.008); }
  span(b, 'm3Slate', [-0.36, 0.36], [0.6, 0.625], [-0.06, 0.2], 0.005);
  for (const x of [-0.3, 0.3]) for (const z of [-0.21, 0.21]) post(b, 'm3Leather', 0.022, x, z, 0, 0.044, 10);
});

const whiteboard = fitted(1.6, 0.55, (b) => {
  span(b, 'm3White', [-0.78, 0.78], [0.8, 1.78], [-0.012, 0.012]);
  ring(b, 'm3SteelLight', rect(-0.8, 0.78, 0.8, 1.8), rect(-0.775, 0.805, 0.775, 1.775), 0.034, pose(0, 0, 0));
  span(b, 'm3SteelLight', [-0.4, 0.4], [0.765, 0.78], [0.0, 0.07]);
  for (const [i, mat] of ['m3Red', 'm3Blue', 'm3Green'].entries()) span(b, mat, [-0.2 + i * 0.15, -0.08 + i * 0.15], [0.78, 0.796], [0.03, 0.046]);
  // vài nét vẽ: sơ đồ khối và biểu đồ cột
  const stroke = (mat, x0, y0, x1, y1) => b.add(mat, new THREE.BoxGeometry(Math.hypot(x1 - x0, y1 - y0) + 0.01, 0.01, 0.002), pose((x0 + x1) / 2, (y0 + y1) / 2, 0.0135, 0, 0, Math.atan2(y1 - y0, x1 - x0)));
  for (const [x, y] of [[-0.6, 1.5], [-0.2, 1.5], [-0.4, 1.12]]) { stroke('m3Blue', x - 0.12, y - 0.07, x + 0.12, y - 0.07); stroke('m3Blue', x - 0.12, y + 0.07, x + 0.12, y + 0.07); stroke('m3Blue', x - 0.12, y - 0.07, x - 0.12, y + 0.07); stroke('m3Blue', x + 0.12, y - 0.07, x + 0.12, y + 0.07); }
  stroke('m3Red', -0.48, 1.5, -0.32, 1.5); stroke('m3Red', -0.58, 1.43, -0.45, 1.19); stroke('m3Red', -0.22, 1.43, -0.35, 1.19);
  for (const [i, h] of [0.16, 0.3, 0.24, 0.42].entries()) span(b, i % 2 ? 'm3Green' : 'm3Blue', [0.2 + i * 0.12, 0.28 + i * 0.12], [1.05, 1.05 + h], [0.012, 0.0145]);
  stroke('m3SlateDark', 0.14, 1.05, 0.7, 1.05);
  for (const s of [-1, 1]) {
    span(b, 'm3SteelLight', [s * 0.72 - 0.02, s * 0.72 + 0.02], [0.08, 0.8], [-0.02, 0.02], 0.004); span(b, 'm3SteelLight', [s * 0.72 - 0.02, s * 0.72 + 0.02], [0.05, 0.085], [-0.26, 0.26], 0.006);
    for (const z of [-0.23, 0.23]) post(b, 'm3Leather', 0.025, s * 0.72, z, 0, 0.055, 10);
  }
});

const phone_booth = fitted(1.1, 1.1, (b) => {
  const X = 0.55, H = 2.25, t = 0.07;
  span(b, 'm3Slate', [-X, X], [0, 0.06], [-X, X], 0.01); span(b, 'm3Slate', [-X, X], [H - 0.1, H], [-X, X], 0.02);
  span(b, 'm3Slate', [-X, X], [0.05, H - 0.08], [-X, -X + t], 0.01);
  for (const s of [-1, 1]) { span(b, 'm3Slate', s > 0 ? [X - t, X] : [-X, -X + t], [0.05, H - 0.08], [-X, X], 0.01); span(b, 'm3FeltSage', s > 0 ? [X - t - 0.012, X - t] : [-X + t, -X + t + 0.012], [0.1, H - 0.14], [-X + t, X - 0.06]); }
  span(b, 'm3FeltSage', [-X + t, X - t], [0.1, H - 0.14], [-X + t, -X + t + 0.012]);
  span(b, 'm3LightWarm', [-0.3, 0.3], [H - 0.112, H - 0.1], [-0.12, 0.12]);
  span(b, 'm3OakLight', [-X + t, X - t], [0.98, 1.01], [-X + t, -0.12], 0.006);
  post(b, 'm3SteelDark', 0.02, 0, 0.12, 0.06, 0.6); cyl(b, 'm3SteelDark', 0.18, 0.17, 0.02, pose(0, 0.07, 0.12)); cushion(b, 'm3FeltBlue', 0.34, 0.07, 0.34, pose(0, 0.63, 0.12), 0.03, 0.008);
  span(b, 'm3Pane', [-X + t, X - t], [0.08, H - 0.12], [X - 0.035, X - 0.025]);
  ring(b, 'm3SteelDark', rect(-X + t, 0.06, X - t, H - 0.1), rect(-X + t + 0.035, 0.1, X - t - 0.035, H - 0.14), 0.03, pose(0, 0, X - 0.03));
  span(b, 'm3Brushed', [0.35, 0.365], [0.95, 1.25], [X - 0.015, X + 0.0], 0.004);
});

const office_printer = fitted(0.62, 0.62, (b) => {
  span(b, 'm3Laminate', [-0.3, 0.3], [0.04, 0.72], [-0.3, 0.28], 0.015); span(b, 'm3Plastic', [-0.3, 0.3], [0.72, 0.8], [-0.3, 0.26], 0.008);
  span(b, 'm3Laminate', [-0.3, 0.3], [0.86, 1.02], [-0.3, 0.26], 0.02); span(b, 'm3Laminate', [-0.3, -0.2], [0.78, 0.9], [-0.3, 0.26], 0.01);
  span(b, 'm3Plastic', [-0.29, 0.29], [1.02, 1.06], [-0.3, 0.2], 0.012); span(b, 'm3White', [-0.12, 0.2], [0.802, 0.812], [-0.05, 0.24]);
  block(b, 'm3Plastic', 0.22, 0.02, 0.13, pose(0.16, 1.04, 0.27, 35 * deg), 0.006, 1); block(b, 'm3LedCyan', 0.18, 0.004, 0.09, pose(0.16, 1.051, 0.275, 35 * deg), 0.001, 1);
  for (const y of [0.2, 0.36, 0.52]) { span(b, 'm3SlateDark', [-0.29, 0.29], [y - 0.003, y + 0.003], [0.278, 0.283]); span(b, 'm3SteelDark', [-0.09, 0.09], [y + 0.1, y + 0.118], [0.278, 0.288]); }
  for (const x of [-0.24, 0.24]) for (const z of [-0.24, 0.22]) post(b, 'm3Leather', 0.025, x, z, 0, 0.045, 10);
});

const locker = fitted(1.84, 0.46, (b) => {
  span(b, 'm3OakLight', [-0.92, 0.92], [0.06, 1.36], [-0.23, 0.2], 0.008); span(b, 'm3SlateDark', [-0.88, 0.88], [0, 0.07], [-0.2, 0.17]);
  const tones = ['m3Laminate', 'm3FeltSage', 'm3Laminate', 'm3FeltBlue'];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
    const x = -0.675 + i * 0.45, y = 0.3 + j * 0.42;
    span(b, tones[(i + j * 3) % 4], [x - 0.215, x + 0.215], [y - 0.2, y + 0.2], [0.195, 0.218], 0.006); span(b, 'm3SteelDark', [x + 0.15, x + 0.175], [y - 0.05, y + 0.05], [0.216, 0.23], 0.004);
  }
});

// ------------------------------------------------------------ pantry
const kitchen_counter = fitted(3, 0.68, (b) => {
  span(b, 'm3SlateDark', [-1.46, 1.46], [0, 0.1], [-0.3, 0.26]); span(b, 'm3Laminate', [-1.5, 1.5], [0.1, 0.88], [-0.33, 0.3], 0.006);
  for (let i = 0; i < 5; i++) { const x = -1.2 + i * 0.6; span(b, i === 1 || i === 2 ? 'm3OakLight' : 'm3Laminate', [x - 0.29, x + 0.29], [0.12, 0.86], [0.298, 0.32], 0.005); span(b, 'm3SteelDark', [x - 0.12, x + 0.12], [0.8, 0.812], [0.318, 0.334], 0.003); }
  span(b, 'm3Stone', [-1.5, 1.5], [0.88, 0.92], [-0.34, 0.34], 0.006); span(b, 'm3Stone', [-1.5, 1.5], [0.92, 1.0], [-0.34, -0.32]);
  span(b, 'm3Brushed', [0.55, 1.15], [0.92, 0.926], [-0.2, 0.2], 0.003); span(b, 'm3SteelDark', [0.59, 1.11], [0.926, 0.929], [-0.16, 0.16]);
  rod(b, 'm3Brushed', 0.014, [0.85, 0.92, -0.25], [0.85, 1.22, -0.25]); rod(b, 'm3Brushed', 0.014, [0.85, 1.22, -0.25], [0.85, 1.22, -0.05]); rod(b, 'm3Brushed', 0.012, [0.85, 1.22, -0.05], [0.85, 1.15, -0.05]);
  // máy pha cà phê
  span(b, 'm3Plastic', [-1.3, -0.82], [0.92, 1.32], [-0.28, 0.0], 0.02); span(b, 'm3Plastic', [-1.3, -0.82], [1.2, 1.36], [-0.28, 0.16], 0.02); span(b, 'm3Brushed', [-1.28, -0.84], [0.92, 0.95], [-0.05, 0.2], 0.006);
  for (const x of [-1.17, -0.95]) { post(b, 'm3Brushed', 0.025, x, 0.08, 1.15, 1.21); post(b, 'm3White', 0.032, x, 0.08, 0.95, 1.02); }
  span(b, 'm3LedCyan', [-1.13, -0.99], [1.26, 1.3], [0.158, 0.163]);
  for (const [i, mat] of ['m3White', 'm3FeltBlue', 'm3White', 'm3FeltSage'].entries()) post(b, mat, 0.038, -0.6 + i * 0.11, -0.12, 0.92, 1.01, 14);
  span(b, 'm3OakLight', [-0.1, 0.32], [0.92, 0.945], [-0.18, 0.12], 0.008); b.add('m3Red', new THREE.SphereGeometry(0.045, 10, 8), pose(0.02, 0.985, -0.04)); b.add('m3Green', new THREE.SphereGeometry(0.045, 10, 8), pose(0.12, 0.985, 0.03)); b.add('m3Yellow', new THREE.SphereGeometry(0.045, 10, 8), pose(0.2, 0.985, -0.06));
});

const fridge = fitted(0.78, 0.74, (b) => {
  span(b, 'm3SteelDark', [-0.38, 0.38], [0.04, 1.86], [-0.36, 0.3], 0.012); span(b, 'm3Leather', [-0.35, 0.35], [0, 0.05], [-0.32, 0.27]);
  for (const s of [-1, 1]) { span(b, 'm3SteelLight', s > 0 ? [0.004, 0.378] : [-0.378, -0.004], [0.72, 1.85], [0.3, 0.345], 0.01); span(b, 'm3SteelDark', [s * 0.045 - 0.01, s * 0.045 + 0.01], [0.95, 1.5], [0.345, 0.37], 0.006); }
  span(b, 'm3SteelLight', [-0.378, 0.378], [0.06, 0.712], [0.3, 0.345], 0.01); span(b, 'm3SteelDark', [-0.25, 0.25], [0.62, 0.64], [0.345, 0.37], 0.006);
  span(b, 'm3LedCyan', [-0.24, -0.14], [1.42, 1.5], [0.345, 0.348]);
});

const bar_stool = fitted(0.44, 0.44, (b) => {
  cushion(b, 'm3Leather', 0.36, 0.06, 0.36, pose(0, 0.71, 0), 0.028, 0.008); cyl(b, 'm3OakLight', 0.15, 0.17, 0.02, pose(0, 0.672, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) rod(b, 'm3SteelDark', 0.012, [sx * 0.19, 0, sz * 0.19], [sx * 0.11, 0.67, sz * 0.11]);
  for (const [x, z, X, Z] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) rod(b, 'm3SteelDark', 0.009, [x * 0.162, 0.24, z * 0.162], [X * 0.162, 0.24, Z * 0.162], 6);
});

const recycle_bin = fitted(1.06, 0.4, (b) => {
  span(b, 'm3SlateDark', [-0.49, 0.49], [0, 0.05], [-0.16, 0.15]); span(b, 'm3Slate', [-0.52, 0.52], [0.03, 0.92], [-0.19, 0.18], 0.02); span(b, 'm3OakLight', [-0.53, 0.53], [0.92, 0.95], [-0.2, 0.19], 0.008);
  for (const [i, mat] of ['m3Green', 'm3Blue', 'm3Yellow'].entries()) { const x = (i - 1) * 0.34; span(b, mat, [x - 0.15, x + 0.15], [0.62, 0.86], [0.176, 0.188], 0.005); span(b, 'm3Leather', [x - 0.1, x + 0.1], [0.72, 0.78], [0.186, 0.192]); span(b, 'm3SlateDark', [x + 0.168, x + 0.172], [0.05, 0.9], [0.178, 0.183]); }
});

// ------------------------------------------------------------ cây xanh
const blade = new THREE.OctahedronGeometry(1, 0);
export function leaf(b, mat, x, y, z, len, wide, yaw, lift) { // lá mỏng mọc ra từ (x, y, z)
  const m = pose(x, y, z, 0, yaw).multiply(pose(0, 0, 0, -lift)).multiply(pose(0, 0, len));
  b.add(mat, blade, m.multiply(new THREE.Matrix4().makeScale(wide, 0.012, len)));
}
const planter_tree = fitted(0.95, 0.95, (b) => {
  cyl(b, 'm3Concrete', 0.24, 0.31, 0.52, pose(0, 0.26, 0), 28); cyl(b, 'm3Soil', 0.28, 0.28, 0.01, pose(0, 0.522, 0), 20);
  rod(b, 'm3Bark', 0.024, [0, 0.5, 0], [0.03, 1.25, 0.02]); rod(b, 'm3Bark', 0.018, [0.03, 1.2, 0.02], [-0.04, 1.8, -0.02]);
  for (let i = 0; i < 46; i++) { const k = i / 45, a = i * 2.4; leaf(b, i % 3 ? 'm3Leaf' : 'm3LeafDark', 0.02 - k * 0.05, 0.95 + k * 0.9, 0, 0.15 + 0.07 * Math.sin(k * Math.PI), 0.09, a, (10 + 55 * k) * deg); }
});
const planter_box = fitted(1.6, 0.4, (b) => {
  ring(b, 'm3Concrete', rect(-0.8, -0.2, 0.8, 0.2), rect(-0.76, -0.16, 0.76, 0.16), 0.46, flat(0.23), 0.02); span(b, 'm3Soil', [-0.77, 0.77], [0.38, 0.42], [-0.17, 0.17]);
  for (let i = 0; i < 54; i++) { const x = -0.7 + (i * 0.618 % 1) * 1.4, z = -0.11 + (i * 0.414 % 1) * 0.22; leaf(b, i % 3 ? 'm3Leaf' : 'm3LeafDark', x, 0.4, z, 0.17 + 0.09 * (i * 0.733 % 1), 0.032, i * 2.1, (68 + 18 * (i * 0.27 % 1)) * deg); }
});
const planter_bench = fitted(1.9, 1.9, (b) => {
  const disc = (r, hole) => { const s = new THREE.Shape().absarc(0, 0, r, 0, Math.PI * 2); s.holes.push(new THREE.Path().absarc(0, 0, hole, 0, Math.PI * 2)); return s; };
  extrude(b, 'm3Concrete', disc(0.56, 0.48), 0.62, flat(0.31), 0.01, 24); cyl(b, 'm3Soil', 0.5, 0.5, 0.02, pose(0, 0.55, 0), 24);
  extrude(b, 'm3OakLight', disc(0.95, 0.58), 0.05, flat(0.425), 0.01, 28); extrude(b, 'm3SlateDark', disc(0.82, 0.6), 0.36, flat(0.2), 0, 24);
  extrude(b, 'm3LightWarm', disc(0.835, 0.8), 0.015, flat(0.035), 0, 24);
  rod(b, 'm3Bark', 0.05, [0, 0.5, 0], [0.05, 1.5, 0]); for (const a of [0.3, 2.4, 4.5]) rod(b, 'm3Bark', 0.024, [0.045, 1.35, 0], [0.05 + 0.36 * Math.cos(a), 2.0, 0.36 * Math.sin(a)]);
  b.add('m3LeafDark', new THREE.IcosahedronGeometry(1, 1), pose(0.05, 2.05, 0).multiply(new THREE.Matrix4().makeScale(0.46, 0.34, 0.46)));
  for (let i = 0; i < 120; i++) { // tán lá trải đều trên một khối cầu dẹt
    const y = 1 - 2 * (i + 0.5) / 120, r = Math.sqrt(1 - y * y), a = i * 2.39996;
    leaf(b, i % 3 ? 'm3Leaf' : 'm3LeafDark', 0.05 + 0.5 * r * Math.sin(a), 2.05 + 0.36 * y, 0.5 * r * Math.cos(a), 0.15, 0.085, a, (y * 60 - 5) * deg);
  }
});

// ------------------------------------------------------------ sảnh
const gateCabinet = (b, x = 0) => {
  span(b, 'm3Slate', [x - 0.11, x + 0.11], [0, 0.94], [-0.5, 0.5], 0.03); span(b, 'm3Brushed', [x - 0.115, x + 0.115], [0.94, 0.965], [-0.51, 0.51], 0.01);
  for (const s of [-1, 1]) { span(b, 'ledGreen', [x - 0.05, x + 0.05], [0.966, 0.969], [s * 0.38 - 0.05, s * 0.38 + 0.05]); span(b, 'ledGreen', [x - 0.012, x + 0.012], [0.2, 0.8], [s * 0.502 - 0.002, s * 0.502 + 0.002]); }
};
const gateWings = (b, half = 0.7) => { for (const s of [-1, 1]) { span(b, 'm3Pane', s > 0 ? [0.02, half] : [-half, -0.02], [0.22, 0.9], [-0.008, 0.008]); span(b, 'm3Red', s > 0 ? [0.02, 0.035] : [-0.035, -0.02], [0.22, 0.9], [-0.01, 0.01]); } };
const gate_cabinet = fitted(0.24, 1.02, (b) => gateCabinet(b));
const gate_wings = fitted(1.44, 0.1, (b) => gateWings(b, 0.71));
const speed_gate = fitted(1.9, 1.02, (b) => { gateCabinet(b, -0.825); gateCabinet(b, 0.825); gateWings(b, 0.71); });

const info_kiosk = fitted(0.72, 0.46, (b) => {
  span(b, 'm3SteelDark', [-0.36, 0.36], [0, 0.03], [-0.22, 0.22], 0.012); span(b, 'm3Slate', [-0.32, 0.32], [0.02, 1.9], [-0.06, 0.05], 0.025);
  span(b, 'm3Gloss', [-0.29, 0.29], [0.72, 1.84], [0.048, 0.056], 0.004);
  span(b, 'm3ScreenDeep', [-0.27, 0.27], [1.42, 1.81], [0.056, 0.058]); span(b, 'm3Screen', [-0.27, 0.27], [0.76, 1.39], [0.056, 0.058]);
  for (let i = 0; i < 5; i++) { const y = 1.3 - i * 0.11; span(b, 'm3ScreenWave', [-0.24, -0.16], [y - 0.03, y + 0.03], [0.058, 0.06]); span(b, 'm3ScreenDeep', [-0.13, 0.2 - (i % 3) * 0.06], [y - 0.008, y + 0.008], [0.058, 0.06]); }
  for (const [i, h] of [0.1, 0.17, 0.25, 0.3, 0.22, 0.12].entries()) span(b, 'm3Screen', [-0.17 + i * 0.06, -0.125 + i * 0.06], [1.46, 1.46 + h], [0.058, 0.06]);
});

const charging_dock = fitted(1.4, 1.5, (b) => { // robot đỗ ở gốc tọa độ, trụ sạc ở phía sau
  extrude(b, 'm3SlateDark', outline(rect(-0.68, -0.62, 0.68, 0.78), 0.12), 0.03, flat(0.015), 0.006, 6);
  b.add('ledGreen', new THREE.RingGeometry(0.5, 0.54, 40).rotateX(-Math.PI / 2), pose(0, 0.032, 0.02));
  span(b, 'm3White', [-0.42, 0.42], [0.02, 0.82], [-0.75, -0.68], 0.03); span(b, 'm3Slate', [-0.42, 0.42], [0.02, 0.2], [-0.76, -0.66], 0.015);
  span(b, 'ledGreen', [-0.2, 0.2], [0.66, 0.685], [-0.681, -0.677]); for (const s of [-1, 1]) span(b, 'm3Brushed', [s * 0.1 - 0.035, s * 0.1 + 0.035], [0.09, 0.125], [-0.662, -0.645], 0.004);
});

const storage_shelf = fitted(1.84, 0.52, (b) => {
  for (const x of [-0.9, 0.9]) for (const z of [-0.23, 0.23]) span(b, 'm3SteelDark', [x - 0.02, x + 0.02], [0, 2], [z - 0.02, z + 0.02]);
  const levels = [0.12, 0.62, 1.12, 1.62];
  for (const y of levels) span(b, 'm3SteelLight', [-0.9, 0.9], [y - 0.03, y], [-0.25, 0.25]);
  for (const [j, y] of levels.entries()) for (let i = 0; i < 3; i++) {
    const x = -0.58 + i * 0.58, k = (i + j) % 3;
    if (k === 0) { span(b, 'cardboard', [x - 0.23, x + 0.23], [y, y + 0.32], [-0.19, 0.19], 0.004); span(b, 'm3Laminate', [x - 0.03, x + 0.03], [y + 0.05, y + 0.322], [-0.191, 0.192]); }
    else if (k === 1) { span(b, j % 2 ? 'm3Blue' : 'm3FeltSage', [x - 0.22, x + 0.22], [y, y + 0.24], [-0.2, 0.2], 0.015); span(b, 'm3White', [x - 0.07, x + 0.07], [y + 0.1, y + 0.17], [0.2, 0.203]); }
    else for (let n = 0; n < 4; n++) { post(b, ['m3Blue', 'm3White', 'm3Green', 'm3Yellow'][n], 0.045, x - 0.18 + n * 0.12, 0.05, y, y + 0.22, 12); post(b, 'm3Leather', 0.018, x - 0.18 + n * 0.12, 0.05, y + 0.22, y + 0.27, 8); }
  }
});

const feature_wall = fitted(6.4, 0.3, (b) => {
  span(b, 'm3Stone', [-3.2, 3.2], [0, 2.75], [-0.14, 0.02], 0.01);
  for (const s of [-1, 1]) for (let i = 0; i < 11; i++) { const x = s * (1.98 + i * 0.115); span(b, 'm3Walnut', [x - 0.03, x + 0.03], [0.02, 2.73], [0.01, 0.09]); }
  span(b, 'm3LightWarm', [-1.86, 1.86], [0.03, 0.05], [0.02, 0.05]); span(b, 'm3LightWarm', [-1.86, 1.86], [2.68, 2.7], [0.02, 0.05]);
  lettering(b, 'm3LightWarm', 'BITEXCO', 1.44, 1.72, 0.03, 0.44);
});

const entrance_door = fitted(4.2, 0.4, (b) => {
  for (const x of [-2.05, -1.02, 1.02, 2.05]) span(b, 'm3Brushed', [x - 0.04, x + 0.04], [0, 2.6], [-0.07, 0.07], 0.01);
  span(b, 'm3Brushed', [-2.09, 2.09], [2.5, 2.68], [-0.12, 0.12], 0.015);
  for (const s of [-1, 1]) { // hai cánh giữa trượt mở, nằm sau hai cánh cố định
    span(b, 'm3Pane', [s * 1.53 - 0.48, s * 1.53 + 0.48], [0.03, 2.5], [-0.01, 0.01]); span(b, 'm3Pane', [s * 1.45 - 0.48, s * 1.45 + 0.48], [0.03, 2.48], [-0.05, -0.04]);
    span(b, 'm3Brushed', [s * 0.99 - 0.02, s * 0.99 + 0.02], [0.03, 2.48], [-0.06, -0.03]); span(b, 'm3SteelDark', [s * 1.53 - 0.48, s * 1.53 + 0.48], [1.02, 1.08], [0.01, 0.013]);
  }
  span(b, 'ledGreen', [-0.12, 0.12], [2.56, 2.6], [0.12, 0.123]);
});

// ------------------------------------------------------------ lõi thang
const elevator_bank = fitted(6.2, 0.55, (b) => {
  span(b, 'm3Stone', [-3.1, 3.1], [0, 2.95], [-0.27, 0.06], 0.01);
  for (const x of [-2, 0, 2]) {
    ring(b, 'm3SteelDark', rect(x - 0.72, 0, x + 0.72, 2.36), rect(x - 0.64, 0.001, x + 0.64, 2.28), 0.1, pose(0, 0, 0.08));
    for (const s of [-1, 1]) span(b, 'm3Brushed', s > 0 ? [x + 0.004, x + 0.64] : [x - 0.64, x - 0.004], [0.01, 2.28], [0.06, 0.085]);
    span(b, 'm3Leather', [x - 0.2, x + 0.2], [2.46, 2.6], [0.06, 0.075], 0.004); span(b, 'm3LedCyan', [x - 0.06, x + 0.06], [2.505, 2.555], [0.075, 0.078]);
  }
  for (const x of [-1, 1]) { span(b, 'm3Brushed', [x - 0.05, x + 0.05], [0.98, 1.2], [0.06, 0.07], 0.003); for (const y of [1.05, 1.13]) b.add('m3LightWarm', new THREE.CylinderGeometry(0.015, 0.015, 0.006, 12).rotateX(Math.PI / 2), pose(x, y, 0.072)); }
});

const staircase = fitted(3.1, 4.1, (b) => { // hai vế, chiếu nghỉ phía sau; vế trái đi lên từ phía trước
  const N = 9, half = 1.6, landing = 1.15, run = (4.1 - landing) / N, rise = half / (N + 1), front = 2.05;
  for (let i = 0; i < N; i++) {
    span(b, 'm3OakLight', [-1.5, -0.08], [(i + 1) * rise - 0.05, (i + 1) * rise], [front - (i + 1) * run - 0.02, front - i * run], 0.006);
    span(b, 'm3OakLight', [0.08, 1.5], [half + (i + 1) * rise - 0.05, half + (i + 1) * rise], [front - (N - i) * run, front - (N - i - 1) * run + 0.02], 0.006);
  }
  const back = front - N * run;
  span(b, 'm3Slate', [-1.55, 1.55], [half - 0.12, half], [-front, back + 0.02], 0.008);
  for (const x of [-1.5, 1.5]) for (const z of [-1.95, back - 0.1]) span(b, 'm3SteelDark', [x - 0.04, x + 0.04], [0, half - 0.1], [z - 0.04, z + 0.04]);
  for (const x of [-1.52, -0.06]) { // dầm và lan can kính vế dưới
    extrude(b, 'm3SteelDark', outline([[front, 0], [front, rise], [back, half], [back, half - 0.24], [front - 0.32, 0]]), 0.03, side(x));
    extrude(b, 'm3Pane', outline([[front - 0.05, rise + 0.02], [back, half + 0.02], [back, half + 0.95], [front - 0.05, rise + 0.95]]), 0.012, side(x)); rod(b, 'm3Brushed', 0.02, [x, rise + 0.97, front - 0.05], [x, half + 0.97, back]);
  }
  for (const x of [0.06, 1.52]) {
    extrude(b, 'm3SteelDark', outline([[back, half - 0.24], [back, half], [front, 2 * half - rise * 0.2], [front, 2 * half - rise * 0.2 - 0.26]]), 0.03, side(x));
    extrude(b, 'm3Pane', outline([[back, half + 0.02], [front, 2 * half], [front, 2 * half + 0.93], [back, half + 0.95]]), 0.012, side(x)); rod(b, 'm3Brushed', 0.02, [x, half + 0.97, back], [x, 2 * half + 0.95, front]);
  }
  span(b, 'm3Pane', [-1.5, 1.5], [half, half + 0.95], [-2.03, -2.015]); rod(b, 'm3Brushed', 0.02, [-1.52, half + 0.97, -2.02], [1.52, half + 0.97, -2.02]);
});

export const OFFICE = {
  office_chair, computer, monitor, office_desk, meeting_table, tv_stand, whiteboard, phone_booth, office_printer, locker,
  kitchen_counter, fridge, bar_stool, recycle_bin, planter_tree, planter_box, planter_bench,
  gate_cabinet, gate_wings, speed_gate, info_kiosk, charging_dock, storage_shelf, feature_wall, entrance_door, elevator_bank, staircase,
};
