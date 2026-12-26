// Đồ cho Đài quan sát Skydeck (T49) và Sky Bar, sân trực thăng (T52), đều tự thiết kế.
// Quy ước như furniture3d.js: gốc ở tâm chân đồ vật trên mặt sàn, mặt trước hướng +z, 1 đơn vị = 1 mét.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { MAT } from '../../js/batch.js';
import { fitted, lettering } from './furniture3d.js';
import { cyl, leaf, post, rod, strap } from './office3d.js';
import { block, cushion, extrude, flat, outline, pose, rect, ring, side, span } from './shapes.js';

const std = (color, roughness, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
const glow = (color, power) => std(color, 0.3, 0, { emissive: color, emissiveIntensity: power });
Object.assign(MAT, {
  m3Brass: std('#b08a48', 0.32, 0.75), m3FeltTeal: std('#2f6f73', 0.95), m3FeltWine: std('#7a3a44', 0.95), m3River: std('#4a86a5', 0.15, 0.1), m3Park: std('#7f9c76', 0.95),
  m3Bottle1: std('#2f6b46', 0.15, 0.1), m3Bottle2: std('#8a4a22', 0.15, 0.1), m3Bottle3: std('#c9d6da', 0.12, 0.1), m3Bottle4: std('#6c2030', 0.15, 0.1),
  m3Hull: std('#f1f3f5', 0.25, 0.25), m3HullBlue: std('#1d5f9e', 0.3, 0.2), m3Deck: std('#aeb5bc', 0.85), m3Marking: std('#e3b21c', 0.7), m3Orange: std('#e0672a', 0.7),
  m3Neon: glow('#c65bd6', 0.9), m3NeonBlue: glow('#4b8df0', 0.8), m3TileA: glow('#5a3f9c', 0.35), m3TileB: glow('#25507f', 0.35),
});
const deg = Math.PI / 180;
export const disc = (r, hole = 0) => { const s = new THREE.Shape().absarc(0, 0, r, 0, Math.PI * 2); if (hole) s.holes.push(new THREE.Path().absarc(0, 0, hole, 0, Math.PI * 2)); return s; };
// chai lọ: thân, cổ
export const bottle = (b, mat, x, y, z, h = 0.3) => { post(b, mat, 0.036, x, z, y, y + h * 0.62, 10); cyl(b, mat, 0.036, 0.013, h * 0.12, pose(x, y + h * 0.68, z), 10); post(b, mat, 0.013, x, z, y + h * 0.74, y + h, 8); };

// ------------------------------------------------------------ Skydeck
const telescope = fitted(0.6, 0.7, (b) => { // người xem đứng phía +z, ống nhòm hướng ra -z
  cyl(b, 'm3SteelDark', 0.24, 0.22, 0.03, pose(0, 0.015, 0), 28); cyl(b, 'm3Slate', 0.09, 0.055, 1.08, pose(0, 0.57, 0), 20); cyl(b, 'm3Brass', 0.06, 0.06, 0.03, pose(0, 1.12, 0), 20);
  ring(b, 'm3SteelLight', strapArc(0.16), strapArc(0.13), 0.05, pose(0, 1.13, 0));
  const tilt = pose(0, 1.3, 0, 6 * deg);
  block(b, 'm3Brushed', 0.25, 0.2, 0.3, tilt, 0.06, 3);
  for (const s of [-1, 1]) {
    b.add('m3Brushed', new THREE.CylinderGeometry(0.052, 0.062, 0.24, 18).rotateX(Math.PI / 2), tilt.clone().multiply(pose(s * 0.063, 0.01, -0.24)));
    b.add('m3Gloss', new THREE.CylinderGeometry(0.046, 0.046, 0.006, 18).rotateX(Math.PI / 2), tilt.clone().multiply(pose(s * 0.063, 0.01, -0.361)));
    b.add('m3Leather', new THREE.CylinderGeometry(0.036, 0.03, 0.1, 14).rotateX(Math.PI / 2), tilt.clone().multiply(pose(s * 0.04, 0.02, 0.19)));
    rod(b, 'm3Leather', 0.013, [s * 0.13, 1.29, 0.05], [s * 0.21, 1.24, 0.2]);
  }
  block(b, 'm3Slate', 0.09, 0.13, 0.05, pose(0, 0.93, 0.085), 0.01); span(b, 'm3Brass', [-0.012, 0.012], [0.95, 0.955], [0.11, 0.113]);
});
function strapArc(r) { const pts = []; for (let i = 0; i <= 12; i++) { const a = Math.PI + i / 12 * Math.PI; pts.push([r * Math.cos(a), 0.17 + r * Math.sin(a)]); } return [...pts, [r, 0.2], [-r, 0.2]]; }

const SKYLINE = [0.3, 0.45, 0.25, 0.6, 0.38, 0.95, 0.5, 0.33, 0.7, 0.42, 0.28, 0.55, 0.36, 0.48, 0.3, 0.62, 0.4, 0.26];
const view_panel = fitted(2, 0.5, (b) => { // bảng chỉ dẫn nghiêng, in đường chân trời thành phố
  for (const s of [-1, 1]) { span(b, 'm3SteelDark', [s * 0.75 - 0.03, s * 0.75 + 0.03], [0, 0.9], [-0.1, -0.04], 0.008); span(b, 'm3SteelDark', [s * 0.75 - 0.05, s * 0.75 + 0.05], [0, 0.02], [-0.2, 0.15], 0.006); }
  const board = pose(0, 0.95, 0, 32 * deg), at = (x, y, z) => board.clone().multiply(pose(x, z, y)); // y đi xuống mép gần người xem
  block(b, 'm3Slate', 2, 0.04, 0.46, board, 0.012); block(b, 'm3Screen', 1.9, 0.004, 0.38, at(0, 0, 0.021), 0.001, 1);
  SKYLINE.forEach((h, i) => block(b, i === 5 ? 'm3ScreenDeep' : 'm3ScreenWave', 0.075, 0.003, h * 0.24, at(-0.86 + i * 0.101, 0.08 - h * 0.12, 0.0245), 0.001, 1));
  block(b, 'm3ScreenDeep', 1.84, 0.003, 0.008, at(0, 0.085, 0.0245), 0.001, 1);
  for (let i = 0; i < 6; i++) block(b, 'm3ScreenDeep', 0.2, 0.003, 0.012, at(-0.78 + i * 0.31, 0.125, 0.0245), 0.001, 1);
});

// thân vỏ mềm: nối các mặt cắt bầu dục [z, nửa rộng, y dưới, y trên]; có thể chỉ lấy một mảng theo góc và theo z
export function loft(b, mat, stations, m = pose(0, 0, 0), { from = stations[0][0], to = stations.at(-1)[0], a0 = 0, a1 = 2 * Math.PI, grow = 0, steps = 30, seg = 24, square = 1 } = {}) {
  const at = (z) => { let i = 0; while (i < stations.length - 2 && z < stations[i + 1][0]) i++; const p = stations[i], q = stations[i + 1], k = (p[0] - z) / (p[0] - q[0]), s = k * k * (3 - 2 * k) * 0.6 + k * 0.4; return [1, 2, 3].map((n) => p[n] + (q[n] - p[n]) * s); };
  const bend = (v) => Math.sign(v) * Math.abs(v) ** square, pos = [], idx = [];
  for (let i = 0; i <= steps; i++) {
    const z = from + (to - from) * i / steps, [w, y0, y1] = at(z), h = (y1 - y0) / 2;
    for (let k = 0; k <= seg; k++) { const a = a0 + (a1 - a0) * k / seg; pos.push((w + grow) * bend(Math.cos(a)), (y0 + y1) / 2 + (h + grow) * bend(Math.sin(a)), z); }
  }
  for (let i = 0; i < steps; i++) for (let k = 0; k < seg; k++) { const p = i * (seg + 1) + k, q = p + seg + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); }
  let g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  g = mergeVertices(g, 1e-5); g.computeVertexNormals();
  b.add(mat, g, m);
}

const city_model = fitted(2.6, 1.8, (b) => {
  extrude(b, 'm3Slate', outline(rect(-1.2, -0.8, 1.2, 0.8), 0.2), 0.66, flat(0.33), 0.01, 6); extrude(b, 'm3OakLight', outline(rect(-1.3, -0.9, 1.3, 0.9), 0.25), 0.08, flat(0.7), 0.01, 6);
  extrude(b, 'm3Park', outline(rect(-1.22, -0.82, 1.22, 0.82), 0.2), 0.012, flat(0.744), 0, 6);
  const bank = (z) => 0.42 + 0.3 * Math.sin(z * 2.6 + 0.4); // sông Sài Gòn uốn khúc phía đông
  extrude(b, 'm3River', strap(Array.from({ length: 21 }, (_, i) => { const y = -0.8 + i * 0.08; return [bank(-y), y]; }), 0.1), 0.006, flat(0.753));
  for (const z of [-0.5, -0.1, 0.32]) span(b, 'm3Laminate', [-1.18, 0.3], [0.75, 0.753], [z - 0.012, z + 0.012]); for (const x of [-0.85, -0.42, 0.02]) span(b, 'm3Laminate', [x - 0.012, x + 0.012], [0.75, 0.753], [-0.78, 0.78]);
  let n = 0; const rand = () => { n = (n * 16807 + 12345) % 2147483647; return n / 2147483647; }; n = 4711;
  for (let i = 0; i < 15; i++) for (let j = 0; j < 11; j++) {
    const x = -1.1 + i * 0.155 + rand() * 0.03, z = -0.72 + j * 0.142 + rand() * 0.02;
    if (Math.abs(x - bank(z)) < 0.19 || Math.hypot(x + 0.12, z - 0.1) < 0.17 || rand() < 0.18) continue;
    const h = 0.03 + rand() ** 3 * 0.24 + Math.max(0, 0.14 - 0.16 * Math.hypot(x + 0.1, z)), s = 0.035 + rand() * 0.022;
    span(b, ['m3White', 'm3Laminate', 'm3SteelLight', 'm3Concrete'][Math.floor(rand() * 4)], [x - s, x + s], [0.75, 0.75 + h], [z - s, z + s]);
  }
  const tower = [[0.62, 0.05, -0.03, 0.03], [0.4, 0.066, -0.045, 0.045], [0.12, 0.078, -0.055, 0.055], [0, 0.07, -0.05, 0.05]]; // tháp Bitexco, dựng nằm rồi xoay đứng
  loft(b, 'm3HullBlue', tower, pose(-0.12, 0.75, 0.1, -Math.PI / 2), { steps: 12, seg: 16 }); cyl(b, 'm3Brass', 0.05, 0.055, 0.012, pose(-0.055, 1.2, 0.1), 18); cyl(b, 'm3LightWarm', 0.09, 0.09, 0.004, pose(-0.12, 0.755, 0.1), 24);
  span(b, 'm3Pane', [-1.24, 1.24], [0.74, 1.46], [-0.845, -0.838]); span(b, 'm3Pane', [-1.24, 1.24], [0.74, 1.46], [0.838, 0.845]);
  for (const s of [-1, 1]) span(b, 'm3Pane', s > 0 ? [1.236, 1.243] : [-1.243, -1.236], [0.74, 1.46], [-0.84, 0.84]);
  span(b, 'm3Pane', [-1.243, 1.243], [1.46, 1.467], [-0.845, 0.845]);
});

const exhibit_panel = fitted(1.6, 0.4, (b) => {
  span(b, 'm3SteelDark', [-0.8, 0.8], [0, 0.03], [-0.2, 0.2], 0.01); span(b, 'm3Laminate', [-0.78, 0.78], [0.02, 2.05], [-0.045, 0.045], 0.012); span(b, 'm3OakLight', [-0.8, 0.8], [2.05, 2.09], [-0.055, 0.055], 0.006);
  for (const s of [-1, 1]) { // hai mặt đều có ảnh và chữ
    const z = s * 0.046, on = (mat, x0, x1, y0, y1, d = 0.004) => span(b, mat, [x0 * s < x1 * s ? x0 * s : x1 * s, x0 * s < x1 * s ? x1 * s : x0 * s], [y0, y1], s > 0 ? [z, z + d] : [z - d, z]);
    on('m3River', -0.7, 0.7, 1.12, 1.92); on('m3Park', -0.7, 0.7, 1.12, 1.28, 0.006);
    SKYLINE.slice(0, 12).forEach((h, i) => on(i === 5 ? 'm3White' : 'm3SteelLight', -0.62 + i * 0.105, -0.54 + i * 0.105, 1.28, 1.28 + h * 0.55, 0.007));
    on('m3SlateDark', -0.7, 0.1, 0.96, 1.02); for (let i = 0; i < 5; i++) on('m3SteelLight', -0.7, 0.62 - (i % 3) * 0.14, 0.86 - i * 0.075, 0.875 - i * 0.075); on('m3Orange', -0.7, -0.55, 0.36, 0.4);
  }
});

const photo_backdrop = fitted(3.4, 0.5, (b) => {
  span(b, 'm3SteelDark', [-1.7, 1.7], [0, 0.05], [-0.24, 0.24], 0.01); span(b, 'm3HullBlue', [-1.65, 1.65], [0.05, 2.5], [-0.08, 0.0], 0.01);
  extrude(b, 'm3Orange', disc(0.62), 0.02, pose(0.98, 1.4, 0.005), 0, 28); // mặt trời lặn sau thành phố
  SKYLINE.forEach((h, i) => span(b, i % 2 ? 'm3SlateDark' : 'm3Slate', [-1.62 + i * 0.18, -1.45 + i * 0.18], [0.05, 0.35 + h * 0.85], [0.0, 0.035 + (i % 3) * 0.015]));
  lettering(b, 'm3LightWarm', 'SAIGON', 0.2, 1.98, 0.02, 0.3); lettering(b, 'm3LightWarm', 'SKYDECK', 0.42, 1.52, 0.02, 0.3);
  span(b, 'm3LightWarm', [-1.6, 1.6], [2.46, 2.475], [0.0, 0.03]); for (const s of [-1, 1]) extrude(b, 'm3Brass', disc(0.13), 0.02, pose(s * 0.42, 0.061, 0.14, -Math.PI / 2), 0, 18);
});

const GOODS = ['m3Red', 'm3Blue', 'm3Yellow', 'm3Green', 'm3FeltTeal', 'm3White', 'm3Orange'];
const towerToy = (b, x, y, z, h) => { loft(b, 'm3HullBlue', [[h, h * 0.09, -h * 0.05, h * 0.05], [h * 0.3, h * 0.14, -h * 0.09, h * 0.09], [0, h * 0.12, -h * 0.08, h * 0.08]], pose(x, y, z, -Math.PI / 2), { steps: 6, seg: 10 }); };
const souvenir_table = fitted(2.2, 0.9, (b) => {
  span(b, 'm3SlateDark', [-1, 1], [0, 0.08], [-0.36, 0.36]); span(b, 'm3OakLight', [-1.1, 1.1], [0.08, 0.78], [-0.45, 0.45], 0.01); span(b, 'm3Laminate', [-0.85, 0.85], [0.78, 1.06], [-0.2, 0.2], 0.008); span(b, 'm3Laminate', [-0.5, 0.5], [1.06, 1.28], [-0.12, 0.12], 0.008);
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) {
    const x = -0.99 + i * 0.18, z = s * 0.33, c = GOODS[(i * 3 + (s > 0 ? 2 : 0)) % 7];
    if (i % 3 === 0) towerToy(b, x, 0.78, z, 0.2); else if (i % 3 === 1) span(b, c, [x - 0.06, x + 0.06], [0.78, 0.9], [z - 0.05, z + 0.05], 0.006); else post(b, c, 0.042, x, z, 0.78, 0.88, 12);
  }
  for (let i = 0; i < 7; i++) i % 2 ? towerToy(b, -0.72 + i * 0.24, 1.06, 0.0, 0.18) : span(b, GOODS[i], [-0.78 + i * 0.24, -0.66 + i * 0.24], [1.06, 1.19], [-0.06, 0.06], 0.006);
  towerToy(b, 0, 1.28, 0, 0.5); for (const x of [-0.3, 0.3]) cyl(b, 'm3Brass', 0.07, 0.07, 0.015, pose(x, 1.288, 0), 18);
});
const souvenir_shelf = fitted(2, 0.45, (b) => {
  span(b, 'm3OakLight', [-1, 1], [0, 2.05], [-0.22, -0.19]); for (const x of [-0.985, 0, 0.985]) span(b, 'm3OakLight', [x - 0.015, x + 0.015], [0, 2.05], [-0.2, 0.22]);
  const rows = [0.1, 0.5, 0.88, 1.26, 1.64]; for (const y of [...rows, 2.05]) span(b, 'm3OakLight', [-1, 1], [y - 0.025, y], [-0.2, 0.22]); span(b, 'm3SlateDark', [-0.98, 0.98], [0, 0.08], [-0.18, 0.18]);
  rows.forEach((y, j) => { span(b, 'm3LightWarm', [-0.95, 0.95], [y + 0.34, y + 0.345], [0.17, 0.19]); for (let i = 0; i < 10; i++) { const x = -0.88 + i * 0.195, c = GOODS[(i * 2 + j * 3) % 7], k = (i + j) % 4; if (k === 0) towerToy(b, x, y, 0.02, 0.26); else if (k === 1) span(b, c, [x - 0.06, x + 0.06], [y, y + 0.18], [-0.08, 0.1], 0.006); else if (k === 2) post(b, c, 0.045, x, 0.02, y, y + 0.11, 12); else { span(b, 'm3White', [x - 0.07, x + 0.07], [y, y + 0.2], [-0.02, 0.0]); span(b, c, [x - 0.055, x + 0.055], [y + 0.02, y + 0.18], [0.0, 0.004]); } } });
});

const ticket_counter = fitted(2.4, 0.8, (b) => {
  span(b, 'm3SlateDark', [-1.15, 1.15], [0, 0.1], [-0.3, 0.32]); span(b, 'm3HullBlue', [-1.2, 1.2], [0.1, 1.02], [0.26, 0.36], 0.01); for (const s of [-1, 1]) span(b, 'm3Laminate', s > 0 ? [1.12, 1.2] : [-1.2, -1.12], [0.1, 1.02], [-0.36, 0.3], 0.008);
  span(b, 'm3OakLight', [-1.2, 1.2], [1.02, 1.07], [0.02, 0.4], 0.01); span(b, 'm3OakLight', [-1.14, 1.14], [0.7, 0.74], [-0.38, 0.27], 0.006); span(b, 'm3LightWarm', [-1.15, 1.15], [0.105, 0.12], [0.36, 0.366]);
  lettering(b, 'm3LightWarm', 'SKYDECK', 0.6, 0.5, 0.364, 0.17);
  for (const x of [-0.6, 0.6]) { block(b, 'm3Plastic', 0.42, 0.28, 0.02, pose(x, 1.0, -0.02, 0, Math.PI), 0.006); span(b, 'm3Plastic', [x - 0.02, x + 0.02], [0.74, 0.9], [-0.01, 0.01]); span(b, 'm3Plastic', [x - 0.15, x + 0.15], [0.74, 0.755], [-0.28, -0.16], 0.004); span(b, 'm3Screen', [x - 0.19, x + 0.19], [0.88, 1.12], [-0.033, -0.031]); }
  span(b, 'm3Plastic', [-0.1, 0.1], [1.07, 1.2], [0.1, 0.24], 0.012); span(b, 'm3White', [-0.04, 0.04], [1.19, 1.24], [0.17, 0.172]);
});
const queue_barrier = fitted(1.76, 0.32, (b) => {
  for (const x of [-0.72, 0.72]) { cyl(b, 'm3SteelDark', 0.16, 0.15, 0.025, pose(x, 0.0125, 0), 24); post(b, 'm3Brushed', 0.024, x, 0, 0.02, 0.96, 14); post(b, 'm3SlateDark', 0.032, x, 0, 0.86, 0.98, 14); }
  span(b, 'm3HullBlue', [-0.69, 0.69], [0.885, 0.935], [-0.002, 0.002]);
});

const coffeeMachine = (b, x, y, z) => { span(b, 'm3Brushed', [x - 0.32, x + 0.32], [y + 0.05, y + 0.42], [z - 0.24, z + 0.05], 0.02); span(b, 'm3Plastic', [x - 0.32, x + 0.32], [y + 0.28, y + 0.42], [z - 0.24, z + 0.2], 0.02); span(b, 'm3Plastic', [x - 0.32, x + 0.32], [y, y + 0.06], [z - 0.24, z + 0.2], 0.01); for (const s of [-1, 1]) { post(b, 'm3SteelDark', 0.03, x + s * 0.15, z + 0.12, y + 0.22, y + 0.28); post(b, 'm3White', 0.034, x + s * 0.15, z + 0.12, y + 0.06, y + 0.13); } for (let i = 0; i < 5; i++) post(b, 'm3White', 0.034, x - 0.24 + i * 0.12, z - 0.1, y + 0.42, y + 0.49, 10); };
const cafe_counter = fitted(3.2, 0.82, (b) => {
  span(b, 'm3SlateDark', [-1.55, 1.55], [0, 0.1], [-0.34, 0.34]); span(b, 'm3Slate', [-1.6, 1.6], [0.1, 1.0], [-0.38, 0.36], 0.01);
  for (let i = 0; i < 22; i++) span(b, 'm3OakLight', [-1.57 + i * 0.09, -1.52 + i * 0.09], [0.12, 0.99], [0.355, 0.385]);
  span(b, 'm3Laminate', [-1.6, 1.6], [1.0, 1.05], [-0.4, 0.41], 0.008); coffeeMachine(b, -1.1, 1.05, -0.05);
  span(b, 'm3Pane', [0.42, 1.56], [0.36, 1.42], [0.372, 0.38]); span(b, 'm3Pane', [0.42, 1.56], [1.41, 1.42], [-0.2, 0.38]); for (const x of [0.42, 1.55]) span(b, 'm3Pane', [x, x + 0.008], [1.05, 1.42], [-0.2, 0.38]); span(b, 'm3LightWarm', [0.46, 1.52], [1.395, 1.405], [0.3, 0.33]);
  for (const y of [1.05, 1.22]) { if (y > 1.1) span(b, 'm3Pane', [0.44, 1.54], [y - 0.01, y], [-0.16, 0.3]); for (let i = 0; i < 7; i++) { const x = 0.55 + i * 0.145, z = 0.1; i % 3 === 0 ? cyl(b, 'm3OakLight', 0.05, 0.045, 0.05, pose(x, y + 0.025, z), 14) : i % 3 === 1 ? block(b, 'm3Walnut', 0.09, 0.06, 0.12, pose(x, y + 0.03, z), 0.02) : cyl(b, ['m3Red', 'm3Yellow'][i % 2], 0.045, 0.045, 0.06, pose(x, y + 0.03, z), 14); } }
  for (const x of [-0.45, -0.33, -0.21]) { post(b, 'm3Laminate', 0.045, x, 0.1, 1.05, 1.17, 12); post(b, 'm3Bark', 0.047, x, 0.1, 1.15, 1.175, 12); } span(b, 'm3Plastic', [-0.02, 0.24], [1.05, 1.32], [0.08, 0.11], 0.008); span(b, 'm3Screen', [0.0, 0.22], [1.08, 1.3], [0.078, 0.08]);
});
const cafe_table = fitted(0.72, 0.72, (b) => {
  extrude(b, 'm3Laminate', disc(0.35), 0.028, flat(0.73), 0.006, 28); post(b, 'm3SteelDark', 0.028, 0, 0, 0.02, 0.716); cyl(b, 'm3SteelDark', 0.23, 0.2, 0.025, pose(0, 0.0125, 0), 28);
  for (const s of [-1, 1]) { cyl(b, 'm3White', 0.05, 0.065, 0.01, pose(s * 0.16, 0.749, s * 0.06), 16); cyl(b, 'm3White', 0.028, 0.036, 0.055, pose(s * 0.16, 0.78, s * 0.06), 14); } cyl(b, 'm3Concrete', 0.03, 0.035, 0.07, pose(0, 0.779, 0), 12); for (let i = 0; i < 7; i++) leaf(b, 'm3Leaf', 0, 0.8, 0, 0.05, 0.016, i * 0.9, 50 * deg);
});
const cafe_chair = fitted(0.5, 0.54, (b) => {
  cushion(b, 'm3FeltTeal', 0.44, 0.05, 0.43, pose(0, 0.455, 0.02), 0.022, 0.008);
  const n = 12, pts = Array.from({ length: n + 1 }, (_, i) => { const a = (200 + 140 * i / n) * deg; return [0.225 * Math.cos(a), -0.225 * Math.sin(a) - 0.0]; }); // lưng ghế ôm cong
  extrude(b, 'm3FeltTeal', strap(pts, 0.014), 0.24, flat(0.7), 0.004); for (const i of [2, 10]) rod(b, 'm3SteelDark', 0.01, [pts[i][0], 0.45, -pts[i][1]], [pts[i][0], 0.62, -pts[i][1]]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) rod(b, 'm3SteelDark', 0.011, [sx * 0.21, 0, 0.02 + sz * 0.21], [sx * 0.15, 0.44, 0.02 + sz * 0.15]);
});
const island_sofa = fitted(2, 2, (b) => { // sofa tròn, ngồi được bốn phía, giữa là bồn cây
  extrude(b, 'm3SlateDark', disc(0.9), 0.1, flat(0.05), 0, 32); extrude(b, 'm3FeltTeal', disc(1, 0.4), 0.32, flat(0.26), 0.035, 40); extrude(b, 'm3FeltBlue', disc(0.52, 0.3), 0.42, flat(0.62), 0.03, 32); cyl(b, 'm3Soil', 0.31, 0.31, 0.02, pose(0, 0.78, 0), 20);
  for (let k = 0; k < 6; k++) block(b, 'm3SlateDark', 0.008, 0.006, 0.42, pose(0, 0.421, 0, 0, k * 60 * deg).multiply(pose(0, 0, 0.74)), 0.002, 1);
  for (let i = 0; i < 40; i++) leaf(b, i % 3 ? 'm3Leaf' : 'm3LeafDark', 0.1 * Math.sin(i * 2.4), 0.78, 0.1 * Math.cos(i * 2.4), 0.16 + 0.08 * (i * 0.37 % 1), 0.045, i * 2.4, (35 + 45 * (i * 0.618 % 1)) * deg);
});

// ------------------------------------------------------------ Sky Bar
const bar_counter = fitted(4.6, 0.66, (b) => {
  span(b, 'm3SlateDark', [-2.2, 2.2], [0, 0.12], [-0.22, 0.12]); span(b, 'm3Slate', [-2.26, 2.26], [0.12, 1.06], [-0.28, 0.16], 0.01);
  for (let i = 0; i < 30; i++) span(b, 'm3Walnut', [-2.24 + i * 0.151, -2.13 + i * 0.151], [0.16, 1.02], [0.155, 0.185], 0.006);
  span(b, 'm3Stone', [-2.3, 2.3], [1.06, 1.11], [-0.33, 0.33], 0.01); span(b, 'm3LightWarm', [-2.25, 2.25], [1.045, 1.058], [0.24, 0.27]); span(b, 'm3LightWarm', [-2.15, 2.15], [0.125, 0.135], [0.13, 0.15]); rod(b, 'm3Brass', 0.02, [-2.2, 0.24, 0.27], [2.2, 0.24, 0.27], 12); for (const x of [-2, -1, 0, 1, 2]) rod(b, 'm3Brass', 0.013, [x, 0.24, 0.27], [x, 0.24, 0.17]);
  for (const [i, m] of ['m3Bottle1', 'm3Bottle3', 'm3Bottle2'].entries()) bottle(b, m, -1.75 + i * 0.12, 1.11, -0.18); post(b, 'm3Brushed', 0.045, -1.2, -0.12, 1.11, 1.3, 14); cyl(b, 'm3Brushed', 0.045, 0.02, 0.05, pose(-1.2, 1.325, -0.12), 14);
  for (const x of [-0.6, 0.35, 1.3]) { cyl(b, 'm3Pane', 0.012, 0.055, 0.09, pose(x, 1.245, 0.12), 14); post(b, 'm3Pane', 0.006, x, 0.12, 1.12, 1.2, 8); cyl(b, 'm3Pane', 0.035, 0.03, 0.008, pose(x, 1.115, 0.12), 14); cyl(b, 'm3Orange', 0.014, 0.045, 0.05, pose(x, 1.235, 0.12), 14); }
  span(b, 'm3Brushed', [0.7, 1.05], [1.105, 1.114], [-0.25, -0.02], 0.004); for (let i = 0; i < 4; i++) post(b, 'm3Brass', 0.016, 1.85 + i * 0.09, -0.1, 1.11, 1.42, 10); span(b, 'm3Brass', [1.8, 2.17], [1.4, 1.45], [-0.13, -0.07], 0.01);
});
const bar_shelf = fitted(4.4, 0.42, (b) => {
  span(b, 'm3Slate', [-2.2, 2.2], [0, 0.95], [-0.2, 0.2], 0.01); span(b, 'm3Stone', [-2.2, 2.2], [0.95, 0.99], [-0.21, 0.21], 0.006); span(b, 'm3SlateDark', [-2.2, 2.2], [0.99, 2.4], [-0.2, -0.16]); for (const x of [-2.18, -0.73, 0.73, 2.18]) span(b, 'm3Walnut', [x - 0.02, x + 0.02], [0.99, 2.4], [-0.2, 0.12]); span(b, 'm3Walnut', [-2.2, 2.2], [2.38, 2.44], [-0.21, 0.14], 0.006);
  for (let i = 0; i < 6; i++) { const x = -1.83 + i * 0.733; span(b, i % 2 ? 'm3Gloss' : 'm3Walnut', [x - 0.35, x + 0.35], [0.06, 0.92], [0.196, 0.215], 0.006); span(b, 'm3Brass', [x + 0.27, x + 0.285], [0.6, 0.8], [0.213, 0.23]); }
  const mats = ['m3Bottle1', 'm3Bottle2', 'm3Bottle3', 'm3Bottle4'];
  for (const [j, y] of [0.99, 1.45, 1.9].entries()) { if (j) { span(b, 'm3Pane', [-2.16, 2.16], [y - 0.015, y], [-0.16, 0.1]); } span(b, 'm3LightWarm', [-2.14, 2.14], [y + 0.002, y + 0.012], [-0.158, -0.145]); for (let i = 0; i < 36; i++) { if (i % 12 === 0) continue; bottle(b, mats[(i * 5 + j * 3 + (i >> 2)) % 4], -2.18 + i * 0.121, y, -0.03, 0.25 + 0.08 * ((i * 7 + j) % 5) / 4); } }
});
const cocktail_table = fitted(0.64, 0.64, (b) => {
  extrude(b, 'm3Stone', disc(0.31), 0.03, flat(1.04), 0.006, 28); post(b, 'm3Brass', 0.026, 0, 0, 0.02, 1.025); cyl(b, 'm3Stone', 0.24, 0.21, 0.03, pose(0, 0.015, 0), 28);
  cyl(b, 'm3Pane', 0.04, 0.045, 0.08, pose(0, 1.095, 0), 14); cyl(b, 'm3LightWarm', 0.024, 0.024, 0.05, pose(0, 1.082, 0), 10);
  for (const s of [-1, 1]) { cyl(b, 'm3Orange', 0.03, 0.033, 0.07, pose(s * 0.15, 1.092, 0.08 * s), 12); cyl(b, 'm3Pane', 0.034, 0.038, 0.11, pose(s * 0.15, 1.11, 0.08 * s), 12); }
});
const dj_booth = fitted(3.1, 0.8, (b) => {
  span(b, 'm3Slate', [-0.95, 0.95], [0, 1.02], [-0.02, 0.32], 0.02); span(b, 'm3Stone', [-0.98, 0.98], [1.02, 1.06], [-0.38, 0.34], 0.01); for (const s of [-1, 1]) span(b, 'm3Slate', [s * 0.9 - 0.04, s * 0.9 + 0.04], [0, 1.02], [-0.36, 0.0], 0.01);
  for (let i = 0; i < 9; i++) { const h = [0.25, 0.5, 0.36, 0.7, 0.58, 0.78, 0.44, 0.6, 0.3][i]; span(b, i % 2 ? 'm3NeonBlue' : 'm3Neon', [-0.8 + i * 0.185, -0.68 + i * 0.185], [0.12, 0.12 + h], [0.318, 0.326]); }
  for (const s of [-1, 1]) { span(b, 'm3Plastic', [s * 0.55 - 0.22, s * 0.55 + 0.22], [1.06, 1.1], [-0.28, 0.16], 0.01); cyl(b, 'm3Leather', 0.15, 0.15, 0.015, pose(s * 0.55 - 0.03, 1.108, -0.06), 28); cyl(b, 'm3Neon', 0.05, 0.05, 0.004, pose(s * 0.55 - 0.03, 1.118, -0.06), 18); rod(b, 'm3Brushed', 0.007, [s * 0.55 + 0.17, 1.125, 0.08], [s * 0.55 + 0.07, 1.125, -0.12], 6); }
  span(b, 'm3Plastic', [-0.2, 0.2], [1.06, 1.12], [-0.24, 0.14], 0.01); for (let i = 0; i < 12; i++) cyl(b, i % 3 ? 'm3SteelLight' : 'm3NeonBlue', 0.014, 0.012, 0.02, pose(-0.13 + (i % 4) * 0.087, 1.13, -0.17 + Math.floor(i / 4) * 0.11), 10);
  for (const s of [-1, 1]) { span(b, 'm3Plastic', [s * 1.3 - 0.24, s * 1.3 + 0.24], [0, 1.7], [-0.25, 0.2], 0.02); for (const [y, r] of [[0.42, 0.18], [0.92, 0.18], [1.4, 0.09]]) { b.add('m3SteelDark', new THREE.TorusGeometry(r, 0.014, 8, 26), pose(s * 1.3, y, 0.203)); b.add('m3Leather', new THREE.SphereGeometry(r * 0.92, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.18), pose(s * 1.3, y, 0.198)); } }
});
const dance_floor = fitted(3.72, 3.1, (b) => {
  span(b, 'm3SlateDark', [-1.86, 1.86], [0, 0.025], [-1.55, 1.55], 0.006); for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) span(b, (i + j) % 2 ? 'm3TileA' : 'm3TileB', [-1.8 + i * 0.6 + 0.012, -1.2 + i * 0.6 - 0.012], [0.02, 0.034], [-1.5 + j * 0.6 + 0.012, -0.9 + j * 0.6 - 0.012]);
});
const floor_lamp = fitted(1.3, 0.4, (b) => { // đèn cây cần cong, chao đèn vươn về +x
  cyl(b, 'm3Stone', 0.18, 0.17, 0.05, pose(-0.45, 0.025, 0), 28); const pts = Array.from({ length: 13 }, (_, i) => { const a = (180 - i * 13) * deg; return [0.1 + 0.55 * Math.cos(a), 1.42 + 0.55 * Math.sin(a), 0]; }); rod(b, 'm3Brass', 0.014, [-0.45, 0.04, 0], pts[0]);
  for (let i = 0; i < 12; i++) rod(b, 'm3Brass', 0.013, pts[i], pts[i + 1]); const [ex, ey] = pts[12]; cyl(b, 'm3SlateDark', 0.19, 0.07, 0.16, pose(ex, ey - 0.08, 0), 24); cyl(b, 'm3LightWarm', 0.17, 0.17, 0.01, pose(ex, ey - 0.158, 0), 24);
});
const host_stand = fitted(0.62, 0.48, (b) => {
  span(b, 'm3SteelDark', [-0.28, 0.28], [0, 0.03], [-0.2, 0.2], 0.008); span(b, 'm3Walnut', [-0.24, 0.24], [0.03, 1.0], [-0.12, 0.14], 0.012); block(b, 'm3Stone', 0.6, 0.035, 0.44, pose(0, 1.06, 0, 0 - 14 * deg), 0.01); // mặt nghiêng về phía nhân viên (-z)
  block(b, 'm3Screen', 0.22, 0.006, 0.16, pose(0.12, 1.075, -0.04, -14 * deg), 0.002, 1); block(b, 'm3White', 0.16, 0.012, 0.22, pose(-0.14, 1.082, -0.02, -14 * deg), 0.003, 1); lettering(b, 'm3LightWarm', 'SKY', 0.135, 0.62, 0.142, 0.1); lettering(b, 'm3LightWarm', 'BAR', 0.135, 0.46, 0.142, 0.1);
});

// ------------------------------------------------------------ sân trực thăng
const DZ = 1.35; // dời để tâm hình chiếu nằm đúng gốc tọa độ
const HULL = [[3.05, 0.06, 1.05, 1.17], [2.9, 0.4, 0.82, 1.42], [2.5, 0.72, 0.62, 1.8], [1.9, 0.92, 0.5, 2.15], [1.2, 1, 0.46, 2.34], [0, 1, 0.46, 2.38], [-0.9, 0.9, 0.56, 2.34], [-1.6, 0.58, 0.95, 2.18], [-2.3, 0.33, 1.32, 1.98], [-5, 0.15, 1.62, 1.9], [-5.3, 0.05, 1.72, 1.82]];
export const ROTOR_AT = [0, 3.0, DZ];
const helicopter = fitted(8.3, 8.9, (b) => {
  const m = pose(0, 0, DZ), at = (x, y, z, ...r) => pose(x, y, z + DZ, ...r);
  loft(b, 'm3Hull', HULL, m, { steps: 60, seg: 32, square: 0.8 });
  const patch = (mat, from, to, a0, a1, grow = 0.012, steps = 12) => { for (const flip of [0, 1]) loft(b, mat, HULL, m, { from, to, a0: flip ? Math.PI - a1 : a0, a1: flip ? Math.PI - a0 : a1, grow, steps, seg: 8, square: 0.8 }); };
  patch('m3Gloss', 2.82, 1.62, 12 * deg, 82 * deg); patch('m3Gloss', 1.42, 0.72, 6 * deg, 40 * deg); patch('m3Gloss', 0.58, -0.02, 6 * deg, 40 * deg); patch('m3Gloss', -0.16, -0.72, 8 * deg, 38 * deg);
  patch('m3HullBlue', 2.7, -5.1, -20 * deg, -4 * deg, 0.016, 60); patch('m3SteelLight', 1.5, 1.485, -50 * deg, 42 * deg, 0.01); patch('m3SteelLight', 0.65, 0.635, -50 * deg, 42 * deg, 0.01);
  loft(b, 'm3HullBlue', [[1.25, 0.2, 2.2, 2.42], [0.7, 0.46, 2.1, 2.74], [-0.8, 0.46, 2.1, 2.72], [-1.7, 0.16, 2.0, 2.2]], m, { steps: 24, seg: 20, square: 0.75 });
  for (const s of [-1, 1]) { b.add('m3SlateDark', new THREE.CylinderGeometry(0.13, 0.13, 0.5, 16).rotateX(Math.PI / 2), at(s * 0.36, 2.5, -1.05)); b.add('m3SlateDark', new THREE.CylinderGeometry(0.17, 0.15, 0.06, 16).rotateX(Math.PI / 2), at(s * 0.25, 2.5, 0.86)); }
  cyl(b, 'm3SteelDark', 0.13, 0.09, 0.34, at(0, 2.84, 0), 16);
  extrude(b, 'm3HullBlue', outline([[-4.55, 1.86], [-5.25, 3.0, 0.08], [-5.75, 3.02, 0.08], [-5.35, 1.7]]), 0.09, at(0, 0, 0, 0, -Math.PI / 2), 0.02); block(b, 'm3Hull', 2.1, 0.05, 0.42, at(0, 1.82, -4.4), 0.02); for (const s of [-1, 1]) block(b, 'm3HullBlue', 0.04, 0.42, 0.42, at(s * 1.05, 1.86, -4.42), 0.015);
  cyl(b, 'm3SteelDark', 0.05, 0.05, 0.16, at(0.1, 2.62, -5.42, 0, 0, Math.PI / 2), 12); for (let k = 0; k < 4; k++) block(b, 'm3SlateDark', 0.02, 0.62, 0.09, at(0.18, 2.62, -5.42, (k * 90 + 20) * deg).multiply(pose(0, 0.34, 0)), 0.006, 1);
  for (const s of [-1, 1]) { rod(b, 'm3SteelDark', 0.045, [s * 1.1, 0.045, 1.55 + DZ], [s * 1.1, 0.045, -1.55 + DZ], 12); rod(b, 'm3SteelDark', 0.045, [s * 1.1, 0.045, 1.55 + DZ], [s * 1.1, 0.24, 1.95 + DZ], 12); for (const z of [0.95, -0.75]) rod(b, 'm3SteelDark', 0.035, [s * 1.1, 0.05, z + DZ], [s * 0.55, 0.66, z + DZ], 10); }
  b.add('m3Red', new THREE.SphereGeometry(0.05, 10, 8), at(0, 3.05, -5.5)); b.add('m3LightWarm', new THREE.SphereGeometry(0.1, 14, 10), at(0, 0.72, 2.45));
});
// cánh quạt chính, tách riêng để quay được; gốc ở trục
const helicopter_rotor = (b) => { cyl(b, 'm3SteelDark', 0.17, 0.13, 0.14, pose(0, 0, 0), 18); for (let k = 0; k < 5; k++) { const m = pose(0, 0.02, 0, 0, k * 72 * deg); block(b, 'm3SteelDark', 0.09, 0.04, 0.5, m.clone().multiply(pose(0, 0, 0.3)), 0.012, 1); block(b, 'm3SlateDark', 0.24, 0.025, 3.4, m.clone().multiply(pose(0, 0, 2.2)), 0.01, 1); block(b, 'm3Marking', 0.242, 0.027, 0.22, m.clone().multiply(pose(0, 0, 3.86)), 0.01, 1); } };

const helipad = fitted(14.4, 14.4, (b) => { // mặt sàn đáp ở y = 0,7
  cyl(b, 'm3Slate', 6.1, 6.5, 0.66, pose(0, 0.33, 0), 64); extrude(b, 'm3Deck', disc(6.6), 0.05, flat(0.675), 0, 64);
  const paint = (mat, shape, y = 0.703) => extrude(b, mat, shape, 0.006, flat(y), 0, 64); paint('m3White', disc(6.3, 6.08)); paint('m3Marking', disc(4.3, 3.96));
  paint('m3White', outline([[-1.5, -2.1], [-0.72, -2.1], [-0.72, -0.4], [0.72, -0.4], [0.72, -2.1], [1.5, -2.1], [1.5, 2.1], [0.72, 2.1], [0.72, 0.4], [-0.72, 0.4], [-0.72, 2.1], [-1.5, 2.1]]));
  for (const r of [6.95, 7.2]) b.add('m3SteelDark', new THREE.TorusGeometry(r, 0.035, 8, 72).rotateX(Math.PI / 2), pose(0, 0.55 + (r - 6.6) * 0.45, 0)); const net = new THREE.CylinderGeometry(7.18, 6.55, 0.28, 72, 1, true); b.add('m3Pane', net, pose(0, 0.68, 0));
  for (let k = 0; k < 36; k++) { const a = k * 10 * deg; rod(b, 'm3SteelDark', 0.022, [6.5 * Math.cos(a), 0.52, 6.5 * Math.sin(a)], [7.2 * Math.cos(a), 0.82, 7.2 * Math.sin(a)], 6); }
  for (let k = 0; k < 16; k++) { const a = (k + 0.5) * 22.5 * deg, x = 6.45 * Math.cos(a), z = 6.45 * Math.sin(a); cyl(b, 'm3SlateDark', 0.1, 0.09, 0.05, pose(x, 0.72, z), 14); b.add('ledGreen', new THREE.SphereGeometry(0.075, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), pose(x, 0.745, z)); }
});
const windsock = fitted(1.9, 0.5, (b) => { // ống gió bay về +x
  cyl(b, 'm3SlateDark', 0.2, 0.17, 0.08, pose(-0.7, 0.04, 0), 20); cyl(b, 'm3White', 0.05, 0.03, 3.5, pose(-0.7, 1.8, 0), 14); b.add('m3SteelDark', new THREE.TorusGeometry(0.2, 0.014, 8, 24).rotateY(Math.PI / 2), pose(-0.62, 3.4, 0)); b.add('m3Red', new THREE.SphereGeometry(0.06, 12, 8), pose(-0.7, 3.6, 0));
  for (let i = 0; i < 5; i++) b.add(i % 2 ? 'm3White' : 'm3Orange', new THREE.CylinderGeometry(0.2 - i * 0.022, 0.2 - (i + 1) * 0.022, 0.3, 20, 1, false).rotateZ(Math.PI / 2), pose(-0.47 + i * 0.295, 3.4 - i * i * 0.012, 0, 0, 0, -i * 4 * deg));
});
const safety_rail = fitted(1.9, 0.12, (b) => {
  for (const x of [-0.93, 0, 0.93]) { span(b, 'm3SteelDark', [x - 0.02, x + 0.02], [0, 1.12], [-0.02, 0.02], 0.004); span(b, 'm3SteelDark', [x - 0.05, x + 0.05], [0, 0.012], [-0.05, 0.05]); } rod(b, 'm3Brushed', 0.024, [-0.95, 1.13, 0], [0.95, 1.13, 0], 12); for (const y of [0.2, 0.36, 0.52, 0.68, 0.84, 0.98]) rod(b, 'm3SteelLight', 0.006, [-0.93, y, 0], [0.93, y, 0], 6); span(b, 'm3Marking', [-0.93, 0.93], [0.01, 0.12], [-0.008, 0.008]);
});
const safety_cabinet = fitted(1.3, 0.4, (b) => {
  span(b, 'm3SlateDark', [-0.62, 0.62], [0, 0.08], [-0.17, 0.15]); span(b, 'm3Red', [-0.65, 0.65], [0.08, 1.6], [-0.2, 0.17], 0.015); for (const s of [-1, 1]) { span(b, 'm3Pane', s > 0 ? [0.05, 0.58] : [-0.58, -0.05], [0.5, 1.5], [0.185, 0.192]); ring(b, 'm3White', s > 0 ? rect(0.03, 0.46, 0.6, 1.54) : rect(-0.6, 0.46, -0.03, 1.54), s > 0 ? rect(0.06, 0.49, 0.57, 1.51) : rect(-0.57, 0.49, -0.06, 1.51), 0.02, pose(0, 0, 0.182)); span(b, 'm3SlateDark', s > 0 ? [0.06, 0.57] : [-0.57, -0.06], [0.49, 1.51], [0.168, 0.174]); }
  for (const x of [-0.45, -0.2]) { post(b, 'm3Orange', 0.075, x, 0.19, 0.6, 1.1, 16); cyl(b, 'm3Leather', 0.05, 0.03, 0.1, pose(x, 1.15, 0.19), 12); } b.add('m3Yellow', new THREE.TorusGeometry(0.17, 0.035, 8, 26), pose(0.31, 1.15, 0.19)); b.add('m3Yellow', new THREE.TorusGeometry(0.1, 0.03, 8, 22), pose(0.31, 1.15, 0.19)); span(b, 'm3White', [-0.2, 0.2], [0.24, 0.3], [0.168, 0.176]);
});
const ground_cart = fitted(1.1, 1.8, (b) => { // xe kéo hành lý
  span(b, 'm3Marking', [-0.48, 0.48], [0.3, 0.4], [-0.75, 0.6], 0.015); span(b, 'm3SlateDark', [-0.44, 0.44], [0.4, 0.42], [-0.71, 0.56]); for (const sx of [-1, 1]) for (const z of [-0.52, 0.38]) { b.add('m3Rubber', new THREE.CylinderGeometry(0.16, 0.16, 0.1, 20).rotateZ(Math.PI / 2), pose(sx * 0.44, 0.16, z)); b.add('m3SteelLight', new THREE.CylinderGeometry(0.07, 0.07, 0.105, 14).rotateZ(Math.PI / 2), pose(sx * 0.44, 0.16, z)); span(b, 'm3SteelDark', [sx * 0.38 - 0.03, sx * 0.38 + 0.03], [0.14, 0.32], [z - 0.03, z + 0.03]); }
  for (const sx of [-1, 1]) rod(b, 'm3SteelDark', 0.02, [sx * 0.42, 0.4, -0.72], [sx * 0.42, 1.0, -0.76]); rod(b, 'm3SteelDark', 0.02, [-0.42, 1.0, -0.76], [0.42, 1.0, -0.76]); rod(b, 'm3SteelDark', 0.02, [0, 0.34, 0.58], [0, 0.5, 0.86]); rod(b, 'm3SteelDark', 0.02, [-0.13, 0.5, 0.86], [0.13, 0.5, 0.86]);
  for (const [mat, x, z, w, h, d] of [['m3Blue', -0.2, -0.42, 0.42, 0.56, 0.26], ['m3FeltWine', 0.22, -0.4, 0.36, 0.46, 0.28], ['m3Slate', -0.14, 0.0, 0.56, 0.3, 0.38], ['m3Orange', 0.2, 0.32, 0.34, 0.38, 0.24]]) { block(b, mat, w, h, d, pose(x, 0.42 + h / 2, z), 0.035); span(b, 'm3Leather', [x - 0.06, x + 0.06], [0.42 + h, 0.45 + h], [z - 0.012, z + 0.012], 0.006); }
});

export const SKY = {
  telescope, view_panel, city_model, exhibit_panel, photo_backdrop, souvenir_table, souvenir_shelf, ticket_counter, queue_barrier,
  cafe_counter, cafe_table, cafe_chair, island_sofa, bar_counter, bar_shelf, cocktail_table, dj_booth, dance_floor, floor_lamp, host_stand,
  helicopter, helipad, windsock, safety_rail, safety_cabinet, ground_cart,
};
export const PARTS = { helicopter_rotor }; // bộ phận chuyển động, không phải model riêng
