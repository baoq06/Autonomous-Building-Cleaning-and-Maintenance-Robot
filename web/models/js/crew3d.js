// Robot, người và cột cờ của tòa Bitexco, đều tự thiết kế. Quy ước như town3d.js: gốc ở mặt sàn, mặt trước hướng +z.
// Robot nằm gọn trong vòng tròn bán kính 0,66 để không đè lên vòng quét lidar (0,68) mà mkRobot vẽ quanh nó.
// Người chia thành thân, tay và chân riêng để mkPersonIndoor trong furniture.js ghép lại và cho bước đi.
import * as THREE from 'three';
import { MAT } from '../../js/batch.js';
import { cyl, post, rod } from './office3d.js';
import { block, cushion, extrude, flat, outline, paint, pose, rect, side, sign, soft, span, within } from './shapes.js';
import { disc, loft } from './sky3d.js';
import { ball, band, lathe, lying, wheel } from './town3d.js';
import { shine } from './work3d.js';

const std = (color, roughness, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
Object.assign(MAT, { m3Shirt: std('#3b82f6', 0.85), m3Eye: std('#20242a', 0.3), m3Lip: std('#b5655a', 0.7), m3Granite: std('#8d9094', 0.55, 0.05) });
const deg = Math.PI / 180;
const scale = (x, y, z) => new THREE.Matrix4().makeScale(x, y, z);

// ------------------------------------------------------------ robot
// cụm lidar: đế, vòng kính tối, nắp
const lidar = (b, x, y, z, r, cap) => { cyl(b, 'm3MaintTrim', r * 1.08, r, 0.024, pose(x, y + 0.012, z), 28); cyl(b, 'm3Gloss', r * 0.92, r * 0.92, 0.04, pose(x, y + 0.044, z), 28); lathe(b, cap, [[r * 0.98, y + 0.062], [r, y + 0.07], [r * 0.9, y + 0.084], [0, y + 0.088]], pose(x, 0, z), 28); };

// Robot hút bụi êm: thân tròn thấp, chổi quét hai góc trước
const robot_quiet = (b, body, trim) => {
  const B = paint(body, 0.28, 0.15), L = shine(trim, 1.1), D = 'm3MaintTrim', FRONT = -90 * deg;
  lathe(b, D, [[0, 0.045], [0.54, 0.045], [0.6, 0.07], [0.6, 0.13]], pose(0, 0, 0), 56); lathe(b, B, [[0.6, 0.11], [0.62, 0.122], [0.625, 0.2], [0.605, 0.262], [0.56, 0.296], [0.5, 0.308], [0, 0.31]], pose(0, 0, 0), 64);
  soft(b, D, band(0, 0, 0.61, 0.645, FRONT - 68 * deg, FRONT + 68 * deg, 34), 0.075, flat(0.158), 0.01); soft(b, 'm3Gloss', band(0, 0, 0.58, 0.63, FRONT - 42 * deg, FRONT + 42 * deg, 24), 0.042, flat(0.232), 0.006); for (const a of [-30, -15, 0, 15, 30]) ball(b, a ? 'm3Lens' : L, a ? 0.012 : 0.009, pose(0.63 * Math.sin(a * deg), 0.232, 0.63 * Math.cos(a * deg)), 10); // cản trước và dải cảm biến
  b.add(L, new THREE.TorusGeometry(0.53, 0.011, 8, 64).rotateX(Math.PI / 2), pose(0, 0.304, 0)); extrude(b, D, disc(0.47, 0.463), 0.006, flat(0.31), 0, 48); soft(b, B, disc(0.46), 0.014, flat(0.314), 0.004, 48);
  lidar(b, 0, 0.32, 0.08, 0.125, B); b.add(L, new THREE.TorusGeometry(0.134, 0.005, 6, 32).rotateX(Math.PI / 2), pose(0, 0.324, 0.08)); block(b, D, 0.24, 0.012, 0.13, pose(0, 0.322, -0.2), 0.005, 1); block(b, 'm3Gloss', 0.22, 0.006, 0.11, pose(0, 0.329, -0.2), 0.002, 1); for (const [i, w] of [0.12, 0.08, 0.15].entries()) block(b, i ? 'm3White' : L, w, 0.001, 0.01, pose(-0.09 + w / 2, 0.3325, -0.235 + i * 0.03), 0.0004, 1); for (const x of [-0.05, 0.05]) { cyl(b, D, 0.026, 0.026, 0.008, pose(x, 0.324, -0.33), 20); cyl(b, x > 0 ? L : 'm3White', 0.017, 0.017, 0.01, pose(x, 0.325, -0.33), 18); }
  sign(b, 'R1', 0.17, 0.1, pose(0, 0.3225, 0.33, -Math.PI / 2), { bg: null, fg: '#24323f' }); soft(b, 'm3Gloss', band(0, 0, 0.6, 0.632, 58 * deg, 122 * deg, 18), 0.09, flat(0.185), 0.008); for (const s of [-1, 1]) { block(b, 'm3Brushed', 0.05, 0.016, 0.012, pose(s * 0.07, 0.115, -0.612), 0.004, 1); for (let i = 0; i < 5; i++) { const a = Math.PI + s * (42 + i * 5) * deg; block(b, D, 0.012, 0.07, 0.01, pose(0.625 * Math.sin(a), 0.19, 0.625 * Math.cos(a), 0, a), 0.004, 1); } } block(b, 'm3Brushed', 0.1, 0.014, 0.01, pose(0, 0.21, -0.633), 0.004, 1); // hộp bụi, chân sạc, khe gió
};
// chổi góc, gốc ở trục quay
const side_brush = (b, s) => { cyl(b, 'm3MaintTrim', 0.045, 0.035, 0.04, pose(0, 0.045, 0), 16); for (let k = 0; k < 3; k++) for (let j = -2; j <= 2; j++) { const a = (k * 120 + s * 20 + j * 7) * deg; rod(b, 'm3MopBlue', 0.0035, [0.03 * Math.cos(a), 0.035, 0.03 * Math.sin(a)], [0.15 * Math.cos(a), 0.01, 0.15 * Math.sin(a)], 4); } };

// Robot chà sàn: hai mâm chà phía trước, bình nước, thanh gạt nước phía sau
const robot_heavy = (b, body, trim) => {
  const B = paint(body, 0.3, 0.15), C = paint(trim, 0.35, 0.1), L = shine(trim, 1.1), D = 'm3MaintTrim';
  soft(b, D, outline(rect(-0.4, -0.47, 0.4, 0.47), 0.16), 0.13, flat(0.155), 0.015, 8); soft(b, B, outline(rect(-0.41, -0.47, 0.41, 0.47), 0.17), 0.32, flat(0.37), 0.03, 9); soft(b, D, outline(rect(-0.395, -0.455, 0.395, 0.455), 0.16), 0.03, flat(0.535), 0, 8); soft(b, L, outline(rect(-0.402, -0.462, 0.402, 0.462), 0.165), 0.012, flat(0.535), 0, 8);
  soft(b, B, outline([[-0.46, 0.545, 0.03], [0.45, 0.545, 0.03], [0.43, 0.78, 0.1], [0.27, 0.92, 0.1], [-0.34, 0.95, 0.09], [-0.46, 0.86, 0.09]]), 0.78, side(0), 0.05, 7);
  for (const s of [-1, 1]) { soft(b, C, outline([[-0.4, 0.6, 0.03], [0.36, 0.6, 0.03], [0.33, 0.74, 0.05], [0.24, 0.82, 0.05], [-0.3, 0.86, 0.05], [-0.4, 0.8, 0.05]]), 0.012, side(s * 0.39), 0.003, 6); sign(b, 'HeavyClean', 0.44, 0.1, pose(s * 0.3985, 0.715, -0.04, 0, s * 90 * deg), { bg: null }); // nước sạch, nhìn qua khe kính
    span(b, 'm3Gloss', [s * 0.411 - 0.004, s * 0.411 + 0.004], [0.28, 0.48], [-0.02, 0.05], 0.002); span(b, 'm3LedCyan', [s * 0.4165 - 0.002, s * 0.4165 + 0.002], [0.29, 0.42], [-0.005, 0.035]); wheel(b, s * 0.375, 0.13, -0.17, 0.13, 0.075, s, 6); block(b, D, 0.05, 0.1, 0.34, pose(s * 0.4, 0.26, -0.17), 0.03); }
  block(b, D, 0.7, 0.09, 0.1, pose(0, 0.2, 0.47), 0.04); block(b, 'm3Gloss', 0.58, 0.17, 0.06, pose(0, 0.7, 0.425, -7 * deg), 0.028); for (const s of [-1, 1]) { block(b, L, 0.07, 0.036, 0.012, pose(s * 0.14, 0.705, 0.457, -7 * deg), 0.005, 1); ball(b, 'm3Lens', 0.014, pose(s * 0.235, 0.705, 0.453), 10); block(b, 'm3Headlight', 0.11, 0.03, 0.02, pose(s * 0.23, 0.42, 0.472), 0.009, 1); } ball(b, 'm3Lens', 0.017, pose(0, 0.735, 0.455), 12); sign(b, 'R2', 0.2, 0.11, pose(0, 0.42, 0.4725), { bg: null, fg: '#24323f' });
  soft(b, 'm3Brushed', band(0, 0, 0.55, 0.575, 48 * deg, 132 * deg, 22), 0.035, flat(0.09), 0.004); soft(b, 'm3Rubber', band(0, 0, 0.558, 0.582, 47 * deg, 133 * deg, 22), 0.07, flat(0.04)); for (const s of [-1, 1]) rod(b, 'm3SteelDark', 0.013, [s * 0.2, 0.2, -0.44], [s * 0.2, 0.1, -0.52], 8);
  const hose = [[-0.26, 0.62, -0.47], [-0.29, 0.5, -0.525], [-0.27, 0.3, -0.535], [-0.14, 0.14, -0.55]]; for (let i = 0; i < 3; i++) { rod(b, 'm3Leather', 0.024, hose[i], hose[i + 1], 10); ball(b, 'm3Leather', 0.024, pose(...hose[i + 1]), 10); }
  for (const s of [-1, 1]) { rod(b, 'm3Brushed', 0.014, [s * 0.27, 0.9, -0.37], [s * 0.27, 1.02, -0.47], 10); ball(b, 'm3Brushed', 0.014, pose(s * 0.27, 1.02, -0.47), 8); } rod(b, 'm3Leather', 0.018, [-0.27, 1.02, -0.47], [0.27, 1.02, -0.47], 12); const pad = pose(0, 0.985, -0.29, 0, Math.PI).multiply(pose(0, 0, 0, -38 * deg)); block(b, D, 0.32, 0.2, 0.03, pad, 0.012); block(b, L, 0.28, 0.16, 0.004, pad.clone().multiply(pose(0, 0, 0.016)), 0.001, 1); for (const [i, w] of [0.18, 0.12, 0.2].entries()) block(b, 'm3White', w, 0.014, 0.001, pad.clone().multiply(pose(-0.12 + w / 2, 0.045 - i * 0.038, 0.0186)), 0.0004, 1); // bảng điều khiển phía sau
  lidar(b, 0, 0.918, 0.17, 0.095, B); cyl(b, C, 0.07, 0.07, 0.03, pose(0.2, 0.952, -0.08), 24); block(b, 'm3White', 0.09, 0.014, 0.02, pose(0.2, 0.972, -0.08), 0.005, 1); cyl(b, 'm3Yellow', 0.045, 0.045, 0.014, pose(-0.24, 0.95, -0.16), 20); cyl(b, 'm3Red', 0.026, 0.034, 0.035, pose(-0.24, 0.972, -0.16), 18); post(b, 'm3SteelDark', 0.02, -0.24, 0.06, 0.93, 0.965, 12); lathe(b, 'm3Orange', [[0.034, 0.965], [0.034, 1.005], [0.02, 1.03], [0, 1.034]], pose(-0.24, 0, 0.06), 16);
};
// mâm chà, gốc ở trục quay; các túm lông quanh mép cho thấy mâm đang quay
const scrub_pad = (b, trim) => { const C = paint(trim, 0.35, 0.1); cyl(b, 'm3SteelDark', 0.185, 0.17, 0.035, pose(0, 0.09, 0), 28); cyl(b, C, 0.195, 0.185, 0.05, pose(0, 0.048, 0), 30); cyl(b, 'm3White', 0.2, 0.195, 0.022, pose(0, 0.012, 0), 30); for (let k = 0; k < 8; k++) block(b, k % 2 ? C : 'm3White', 0.05, 0.03, 0.03, pose(0, 0.018, 0, 0, k * 45 * deg).multiply(pose(0.196, 0, 0)), 0.006, 1); };

// Robot bảo trì: khung bốn bánh, hộp dụng cụ, tay gắp và đầu camera trên cột
const robot_maint = (b, body, trim) => {
  const B = paint(body, 0.38, 0.25), A = paint(trim, 0.42, 0.1), L = shine(trim, 1.1), D = 'm3MaintTrim';
  soft(b, D, outline(rect(-0.28, -0.42, 0.28, 0.42), 0.06), 0.14, flat(0.21), 0.012, 5); soft(b, B, outline(rect(-0.3, -0.45, 0.3, 0.45), 0.08), 0.07, flat(0.31), 0.018, 6);
  for (const s of [-1, 1]) for (const z of [-0.29, 0.29]) { wheel(b, s * 0.36, 0.15, z, 0.15, 0.115, s, 6); for (let k = 0; k < 14; k++) block(b, 'm3Rubber', 0.118, 0.014, 0.03, pose(s * 0.36, 0.15, z, k / 14 * 2 * Math.PI).multiply(pose(0, 0.148, 0)), 0.004, 1); soft(b, B, band(z, 0.15, 0.172, 0.195, 22 * deg, 158 * deg, 16), 0.13, side(s * 0.36), 0.005); lying(b, 'm3SteelDark', 0.03, 0.1, pose(s * 0.29, 0.17, z), 'x', 12); }
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) block(b, i % 2 ? 'm3Rubber' : A, 0.066, 0.075, 0.03, pose(-0.231 + i * 0.066, 0.225, s * 0.45), 0.006, 1); // cản sọc cảnh báo
  soft(b, B, outline([[-0.34, 0.34, 0.03], [0.32, 0.34, 0.03], [0.3, 0.62, 0.08], [0.16, 0.76, 0.06], [-0.3, 0.78, 0.06], [-0.34, 0.7, 0.05]]), 0.52, side(0), 0.035, 6); soft(b, A, outline(rect(-0.23, -0.12, 0.23, 0.25), 0.05), 0.02, flat(0.785), 0.005, 5);
  for (const s of [-1, 1]) { for (const [i, y] of [0.43, 0.545, 0.66].entries()) { block(b, D, 0.02, 0.1, 0.4, pose(s * 0.26, y, -0.08), 0.008, 1); block(b, 'm3Brushed', 0.02, 0.012, 0.16, pose(s * 0.275, y + 0.02, -0.08), 0.005, 1); if (!i) block(b, L, 0.004, 0.012, 0.05, pose(s * 0.2715, y - 0.03, 0.07), 0.001, 1); } sign(b, 'MaintBot', 0.22, 0.06, pose(s * 0.2615, 0.52, 0.2, 0, s * 90 * deg), { bg: null, fg: '#f5b942', glow: 0.4 }); block(b, L, 0.01, 0.012, 0.6, pose(s * 0.261, 0.375, 0), 0.003, 1); }
  block(b, 'm3Gloss', 0.42, 0.13, 0.03, pose(0, 0.555, 0.305, -4 * deg), 0.014); block(b, L, 0.32, 0.024, 0.01, pose(0, 0.575, 0.322, -4 * deg), 0.004, 1); sign(b, 'R3', 0.12, 0.06, pose(0, 0.535, 0.3225, -4 * deg), { bg: null }); for (const s of [-1, 1]) { lying(b, 'm3Brushed', 0.036, 0.02, pose(s * 0.19, 0.42, 0.318), 'z', 18); lying(b, 'm3Headlight', 0.029, 0.026, pose(s * 0.19, 0.42, 0.32), 'z', 16); } for (let k = 0; k < 4; k++) block(b, 'm3SteelDark', 0.16, 0.01, 0.01, pose(0, 0.4 + k * 0.022, 0.32), 0.003, 1);
  // cột và đầu camera
  cyl(b, D, 0.06, 0.05, 0.05, pose(-0.08, 0.81, -0.12), 20); post(b, 'm3Brushed', 0.024, -0.08, -0.12, 0.8, 1.16, 16); cyl(b, D, 0.036, 0.036, 0.04, pose(-0.08, 1.02, -0.12), 16); within(b, pose(-0.08, 1.25, -0.1, 4 * deg), () => {
    block(b, B, 0.32, 0.16, 0.17, pose(0, 0, 0), 0.045, 3); block(b, 'm3Gloss', 0.28, 0.12, 0.02, pose(0, 0, 0.08), 0.009); for (const s of [-1, 1]) { lying(b, 'm3Brushed', 0.044, 0.03, pose(s * 0.075, 0, 0.095), 'z', 24); lying(b, 'm3Lens', 0.036, 0.034, pose(s * 0.075, 0, 0.0955), 'z', 22); ball(b, 'm3White', 0.006, pose(s * 0.075 + 0.012, 0.014, 0.113), 6); rod(b, D, 0.004, [s * 0.13, 0.07, -0.05], [s * 0.15, 0.2, -0.07], 6); ball(b, A, 0.008, pose(s * 0.15, 0.2, -0.07), 8); } lying(b, 'm3Red', 0.012, 0.02, pose(0, 0.028, 0.085), 'z', 12); block(b, L, 0.24, 0.008, 0.05, pose(0, 0.081, 0.02), 0.003, 1); lathe(b, 'm3Orange', [[0.03, 0.08], [0.03, 0.115], [0.018, 0.135], [0, 0.138]], pose(0, 0, -0.045), 14); });
  cyl(b, D, 0.075, 0.065, 0.06, pose(0.14, 0.81, 0.06), 22); // đế tay gắp
  lidar(b, -0.12, 0.795, 0.14, 0.07, A); block(b, 'm3SteelDark', 0.36, 0.2, 0.02, pose(0, 0.56, -0.345), 0.008, 1); for (let k = 0; k < 6; k++) block(b, D, 0.3, 0.012, 0.012, pose(0, 0.49 + k * 0.028, -0.357), 0.004, 1); for (const s of [-1, 1]) block(b, 'm3Taillight', 0.07, 0.024, 0.014, pose(s * 0.19, 0.41, -0.344), 0.005, 1);
};

// Tay gắp ba khớp: vai, khuỷu, cổ tay. Mỗi đoạn có gốc ở khớp của nó, vẽ ở tư thế nghỉ
const S = [0.14, 0.83, 0.06], E = [0.17, 1.08, -0.08], W = [0.17, 0.98, 0.24];
const joint = (b, p, r) => { lying(b, 'm3MaintTrim', r, r * 2.3, pose(...p), 'x', 20); lying(b, 'm3Brushed', r * 0.5, r * 2.5, pose(...p), 'x', 14); };
const from = (b, [x, y, z], draw) => within(b, pose(-x, -y, -z), draw);
const arm_upper = (b, trim) => from(b, S, () => { rod(b, paint(trim, 0.42, 0.1), 0.034, S, E, 16); joint(b, S, 0.05); rod(b, 'm3Leather', 0.008, [0.21, 0.86, 0.04], [0.222, 1.07, -0.12], 6); });
const arm_fore = (b, trim) => from(b, E, () => { rod(b, paint(trim, 0.42, 0.1), 0.028, E, W, 16); joint(b, E, 0.046); rod(b, 'm3Leather', 0.008, [0.222, 1.07, -0.12], [0.205, 1.0, 0.18], 6); });
const arm_hand = (b) => from(b, W, () => {
  joint(b, W, 0.036); rod(b, 'm3Brushed', 0.018, W, [0.17, 0.955, 0.34], 12); block(b, 'm3MaintTrim', 0.1, 0.045, 0.045, pose(0.17, 0.95, 0.355, 14 * deg), 0.01, 1);
  for (const s of [-1, 1]) { block(b, 'm3Brushed', 0.016, 0.034, 0.085, pose(0.17 + s * 0.04, 0.94, 0.41, 14 * deg, s * 10 * deg), 0.005, 1); block(b, 'm3Rubber', 0.012, 0.03, 0.04, pose(0.17 + s * 0.034, 0.931, 0.45, 14 * deg, -s * 8 * deg), 0.004, 1); }
});

export const ROBOTS = { quiet_clean: robot_quiet, heavy_clean: robot_heavy, maint_bot: robot_maint };
// Bộ phận chuyển động của robot: [tên, hàm vẽ, tham số, vị trí so với bộ phận chứa nó, tên bộ phận chứa nó]
const less = (a, b) => a.map((v, i) => v - b[i]);
export const ROBOT_PARTS = {
  quiet_clean: () => [['left', side_brush, [-1], [-0.42, 0, 0.43]], ['right', side_brush, [1], [0.42, 0, 0.43]]],
  heavy_clean: (trim) => [['left', scrub_pad, [trim], [-0.2, 0, 0.27]], ['right', scrub_pad, [trim], [0.2, 0, 0.27]]],
  maint_bot: (trim) => [['shoulder', arm_upper, [trim], S], ['elbow', arm_fore, [trim], less(E, S), 'shoulder'], ['wrist', arm_hand, [], less(W, E), 'elbow']],
};

// ------------------------------------------------------------ người
const UP = pose(0, 0, 0, -Math.PI / 2); // loft chạy dọc thân: [độ cao, nửa rộng, -mép trước, mép sau]
export const HIP = [0.088, 0.85], SHOULDER = [0.2, 1.375]; // khớp háng và khớp vai: [cách tâm, độ cao]
// bốn dáng người: tóc, da, quần, giày, đồ mang theo
const LOOKS = [
  { hair: 'short', tone: 0x231f20, skin: 0xe9c6a5, pants: 0x27344c, shoes: 0x2a211c, with: 'badge' },
  { hair: 'long', tone: 0x3a261b, skin: 0xf0d2b8, pants: 0x3b3b41, shoes: 0x7a3a44, with: 'badge', sleeve: 0.46 },
  { hair: 'short', tone: 0x4a3324, skin: 0xd8a982, pants: 0x3f5f86, shoes: 0xe8e6e0, with: 'backpack' },
  { hair: 'bun', tone: 0x1f1a1a, skin: 0xe3b995, pants: 0x6d5c48, shoes: 0x3a3230, with: 'glasses' },
];
export const PERSON_LOOKS = LOOKS.length;

export function person_body(b, look = 0) {
  const { hair, tone, skin, pants, with: extra } = LOOKS[look], K = paint(skin, 0.65), H = paint(tone, 0.7), P = paint(pants, 0.9);
  loft(b, 'm3Shirt', [[1.462, 0.058, -0.056, 0.06], [1.43, 0.11, -0.068, 0.075], [1.4, 0.168, -0.082, 0.086], [1.34, 0.19, -0.104, 0.098], [1.28, 0.193, -0.112, 0.1], [1.12, 0.17, -0.1, 0.086], [1, 0.163, -0.1, 0.09], [0.885, 0.18, -0.108, 0.1], [0.87, 0.172, -0.1, 0.094]], UP, { steps: 26, seg: 22, square: 0.86 });
  loft(b, P, [[0.9, 0.165, -0.096, 0.09], [0.84, 0.18, -0.105, 0.104], [0.78, 0.172, -0.098, 0.104], [0.735, 0.1, -0.06, 0.07], [0.725, 0.02, -0.02, 0.02]], UP, { steps: 12, seg: 20, square: 0.88 }); b.add('m3Shirt', new THREE.TorusGeometry(0.058, 0.013, 8, 22).rotateX(Math.PI / 2).scale(1, 1, 1.03), pose(0, 1.463, 0.002, 6 * deg)); cyl(b, K, 0.05, 0.046, 0.13, pose(0, 1.5, 0), 16); for (let i = 0; i < 4; i++) ball(b, 'm3Paper', 0.006, pose(0, 1.38 - i * 0.1, [0.095, 0.112, 0.107, 0.103][i]), 6);
  // đầu, tai, mắt, mũi, miệng cười
  const at = (x, y, z, sx, sy, sz) => pose(x, y, z).multiply(scale(sx, sy, sz)); loft(b, K, [[1.758, 0.01, -0.02, 0.012], [1.744, 0.044, -0.05, 0.046], [1.71, 0.072, -0.078, 0.078], [1.665, 0.09, -0.098, 0.098], [1.625, 0.092, -0.102, 0.098], [1.59, 0.082, -0.1, 0.08], [1.562, 0.063, -0.093, 0.055], [1.545, 0.04, -0.078, 0.03], [1.538, 0.015, -0.05, 0.01]], UP, { steps: 34, seg: 26 });
  for (const s of [-1, 1]) { ball(b, K, 0.02, at(s * 0.094, 1.63, -0.005, 0.5, 1.2, 0.8), 8); ball(b, 'm3White', 0.0135, at(s * 0.036, 1.645, 0.088, 1.15, 0.85, 0.7), 10); ball(b, 'm3Eye', 0.0085, pose(s * 0.036, 1.645, 0.0935), 8); block(b, H, 0.036, 0.007, 0.01, pose(s * 0.037, 1.668, 0.095, 0, s * 18 * deg, -s * 5 * deg), 0.003, 1); } ball(b, K, 0.013, at(0, 1.618, 0.103, 0.85, 1.4, 1), 8); b.add('m3Lip', new THREE.TorusGeometry(0.026, 0.0034, 6, 14, 100 * deg), pose(0, 1.61, 0.102, 4 * deg, 0, -140 * deg));
  const cap = (sx, sy, sz, tilt, end = 0.54) => b.add(H, new THREE.SphereGeometry(0.107, 24, 14, 0, Math.PI * 2, 0, Math.PI * end), pose(0, 1.655, -0.012, tilt * deg).multiply(scale(sx, sy, sz))); cap(1, 1.1, 1.1, -20);
  if (hair === 'short') { ball(b, H, 0.07, at(0.012, 1.735, 0.038, 1.12, 0.55, 0.85), 18); ball(b, H, 0.045, at(-0.045, 1.722, 0.05, 1, 0.6, 0.9), 14); } else { ball(b, H, 0.07, pose(0.018, 1.716, 0.042, 0, 0, -14 * deg).multiply(scale(1.2, 0.5, 0.86)), 18); ball(b, H, 0.05, pose(-0.055, 1.706, 0.046, 0, 0, 24 * deg).multiply(scale(0.9, 0.6, 0.9)), 14); } // mái tóc
  if (hair === 'long') for (const s of [-1, 1]) ball(b, H, 0.075, at(s * 0.09, 1.6, 0.036, 0.26, 1.4, 0.42), 14);
  if (hair === 'long') { loft(b, H, [[1.72, 0.07, 0.02, 0.095], [1.64, 0.103, -0.012, 0.115], [1.5, 0.1, 0.03, 0.122], [1.38, 0.088, 0.066, 0.128], [1.33, 0.05, 0.085, 0.118]], UP, { steps: 14, seg: 18, square: 0.9 }); } else if (hair === 'bun') { ball(b, H, 0.05, pose(0, 1.735, -0.095), 14); b.add('m3FeltWine', new THREE.TorusGeometry(0.034, 0.008, 6, 18), pose(0, 1.72, -0.07, 45 * deg)); loft(b, H, [[1.7, 0.08, 0.02, 0.1], [1.6, 0.085, 0.03, 0.1], [1.56, 0.05, 0.05, 0.085]], UP, { steps: 8, seg: 16 }); } else loft(b, H, [[1.7, 0.09, 0.0, 0.105], [1.62, 0.095, 0.02, 0.103], [1.555, 0.07, 0.045, 0.085]], UP, { steps: 8, seg: 16 });
  if (extra === 'badge') { for (const s of [-1, 1]) { rod(b, 'm3HullBlue', 0.0045, [s * 0.05, 1.462, 0.05], [s * 0.032, 1.36, 0.108], 5); rod(b, 'm3HullBlue', 0.0045, [s * 0.032, 1.36, 0.108], [0, 1.2, 0.119], 5); } block(b, 'm3White', 0.062, 0.088, 0.005, pose(0, 1.155, 0.114, 4 * deg), 0.002, 1); block(b, 'm3HullBlue', 0.062, 0.02, 0.002, pose(0, 1.186, 0.1195, 4 * deg), 0.0008, 1); block(b, K, 0.024, 0.028, 0.002, pose(-0.012, 1.15, 0.117, 4 * deg), 0.0008, 1); }
  if (extra === 'backpack') { cushion(b, 'm3Slate', 0.29, 0.13, 0.4, pose(0, 1.17, -0.165, 88 * deg), 0.055, 0.02); cushion(b, 'm3Slate', 0.21, 0.06, 0.17, pose(0, 1.08, -0.25, 88 * deg), 0.028, 0.01); block(b, 'm3Orange', 0.13, 0.008, 0.008, pose(0, 1.145, -0.282), 0.003, 1); for (const s of [-1, 1]) { const strap = [[s * 0.1, 1.33, -0.12], [s * 0.115, 1.432, -0.03], [s * 0.12, 1.38, 0.095], [s * 0.125, 1.2, 0.112], [s * 0.155, 1.05, -0.02]]; for (let i = 0; i < 4; i++) { rod(b, 'm3Slate', 0.013, strap[i], strap[i + 1], 6); ball(b, 'm3Slate', 0.013, pose(...strap[i + 1]), 6); } } }
  if (extra === 'glasses') { for (const s of [-1, 1]) { b.add('m3Eye', new THREE.TorusGeometry(0.021, 0.0028, 6, 20), pose(s * 0.036, 1.643, 0.103, 0, s * 12 * deg)); rod(b, 'm3Eye', 0.0025, [s * 0.057, 1.647, 0.098], [s * 0.095, 1.64, -0.005], 5); } rod(b, 'm3Eye', 0.0025, [-0.015, 1.646, 0.107], [0.015, 1.646, 0.107], 5); }
}
// gốc của chân ở khớp háng, của tay ở khớp vai
export function person_leg(b, look = 0) {
  const { pants, shoes } = LOOKS[look], P = paint(pants, 0.9), S = paint(shoes, 0.55); within(b, pose(0, -HIP[1], 0), () => {
    loft(b, P, [[0.87, 0.07, -0.075, 0.08], [0.82, 0.086, -0.092, 0.1], [0.68, 0.08, -0.086, 0.09], [0.47, 0.06, -0.066, 0.064], [0.3, 0.056, -0.055, 0.066], [0.1, 0.05, -0.05, 0.056], [0.075, 0.049, -0.049, 0.055]], UP, { steps: 22, seg: 16, square: 0.94 });
    loft(b, S, [[0.174, 0.018, 0.02, 0.036], [0.155, 0.038, 0.017, 0.054], [0.12, 0.046, 0.016, 0.068], [0.05, 0.047, 0.016, 0.088], [-0.02, 0.042, 0.016, 0.108], [-0.07, 0.036, 0.016, 0.1], [-0.085, 0.018, 0.022, 0.085]], pose(0, 0, 0), { steps: 12, seg: 14, square: 0.85 }); soft(b, 'm3Paper', outline([[-0.032, 0.088, 0.03], [-0.052, -0.05, 0.06], [-0.036, -0.178, 0.045], [0.036, -0.178, 0.045], [0.052, -0.05, 0.06], [0.032, 0.088, 0.03]]), 0.024, flat(0.012), 0.004, 6); });
}
export function person_arm(b, s, look = 0) {
  const { skin, sleeve = 0.24 } = LOOKS[look], K = paint(skin, 0.65), far = Math.min(sleeve, 0.47); within(b, pose(0, 0, 0, 0, 0, s * 7 * deg), () => {
    ball(b, 'm3Shirt', 0.054, pose(0, -0.012, 0), 16); loft(b, 'm3Shirt', [[-0.012, 0.0535, -0.054, 0.054], [-0.09, 0.051, -0.054, 0.053], [-far, 0.04, -0.044, 0.042], [-far - 0.008, 0.03, -0.034, 0.032]], UP, { steps: 14, seg: 14 }); if (far < 0.4) loft(b, K, [[-far + 0.02, 0.034, -0.037, 0.035], [-0.3, 0.035, -0.038, 0.035], [-0.42, 0.027, -0.032, 0.026], [-0.5, 0.022, -0.028, 0.02]], UP, { steps: 8, seg: 12 });
    loft(b, K, [[-0.47, 0.018, -0.026, 0.02], [-0.53, 0.02, -0.038, 0.03], [-0.6, 0.017, -0.034, 0.02], [-0.645, 0.008, -0.022, 0.006]], UP, { steps: 8, seg: 12 }); rod(b, K, 0.0095, [0, -0.51, 0.03], [-s * 0.012, -0.57, 0.055], 6); if (s < 0) { cyl(b, 'm3Leather', 0.029, 0.029, 0.018, pose(0, -0.462, 0.003), 14); lying(b, 'm3Brushed', 0.015, 0.012, pose(-0.03, -0.462, 0.003), 'x', 12); } });
}

// ------------------------------------------------------------ cột cờ
export const FLAG_AT = [0.075, 3.72]; // mép trong và tâm lá cờ trên cột
export function flag_pole(b) {
  soft(b, 'm3Granite', disc(0.36), 0.1, flat(0.05), 0.012, 40); soft(b, 'm3Granite', disc(0.26), 0.1, flat(0.15), 0.012, 36); lathe(b, 'm3Brass', [[0.15, 0.2], [0.145, 0.225], [0.09, 0.245], [0.085, 0.3], [0.07, 0.32]], pose(0, 0, 0), 28); cyl(b, 'm3Brushed', 0.062, 0.036, 4.5, pose(0, 2.45, 0), 24); for (let k = 0; k < 6; k++) cyl(b, 'm3Brushed', 0.012, 0.012, 0.03, pose(0.12 * Math.cos(k * 60 * deg), 0.235, 0.12 * Math.sin(k * 60 * deg)), 6);
  lathe(b, 'm3Brass', [[0.045, 4.69], [0.05, 4.71], [0.02, 4.73], [0.018, 4.75]], pose(0, 0, 0), 20); ball(b, 'm3Brass', 0.065, pose(0, 4.81, 0), 20); lying(b, 'm3SteelDark', 0.03, 0.02, pose(0.06, 4.66, 0), 'z', 16); // ròng rọc
  for (const x of [0.068, 0.082]) rod(b, 'm3Cloth', 0.004, [x, 4.66, 0], [x, 1.1, 0], 5); block(b, 'm3SteelDark', 0.03, 0.16, 0.02, pose(0.066, 1.1, 0), 0.008, 1); for (let i = 0; i < 4; i++) b.add('m3Brass', new THREE.TorusGeometry(0.05, 0.005, 6, 18).rotateX(Math.PI / 2), pose(0.012, 2.87 + i * 0.57, 0));
}
