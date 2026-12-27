// Rác, vết bẩn cứng đầu và sự cố kỹ thuật mà robot phải xử lý, đều tự thiết kế. Quy ước như town3d.js: gốc ở mặt sàn,
// 1 đơn vị = 1 mét. Mỗi món nằm gọn trong bán kính 0,6 để vừa một ô của tòa Bitexco.
// Phần nào tự chuyển động hoặc biến mất riêng (mảnh rác, ngọn lửa, tia nước...) là một hàm vẽ riêng với gốc ở tâm của
// chính nó; web/bitexco/js/mess.js ghép chúng lại và cho chuyển động.
import * as THREE from 'three';
import { MAT } from '../../js/batch.js';
import { cyl, post, rod } from './office3d.js';
import { block, extrude, flat, outline, paint, pose, rect, ring, span, within } from './shapes.js';
import { disc } from './sky3d.js';
import { ball, dice, lathe, lying } from './town3d.js';
import './work3d.js'; // màu ống nước

const std = (color, roughness, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
// lớp loang trên sàn: trong suốt nên mờ dần được khi robot lau
const film = (color, opacity, roughness = 0.7) => std(color, roughness, 0, { transparent: true, opacity, depthWrite: false });
// lửa, tia điện: sáng hơn trắng để có quầng sáng (bloom)
const light = (r, g, b, opacity = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), transparent: true, opacity, depthWrite: false });
Object.assign(MAT, {
  m3FilmDust: film('#7d766b', 0.5, 0.95), m3FilmMud: film('#4b3018', 0.9), m3FilmMudWet: film('#6d4a28', 0.75, 0.35), m3FilmSauce: film('#b0401a', 0.88, 0.25),
  m3FilmSauceDark: film('#7a2712', 0.7, 0.3), m3FilmBeer: film('#a8731c', 0.5, 0.08), m3FilmSoot: film('#17130f', 0.82, 0.95), m3FilmSootSoft: film('#2b251f', 0.4, 0.95),
  m3Pool: new THREE.MeshPhysicalMaterial({ color: '#4aa3dd', roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.6, depthWrite: false }),
  m3PoolLight: new THREE.MeshPhysicalMaterial({ color: '#9fd8f7', roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.5, depthWrite: false }),
  m3Paper: std('#f4f2ec', 0.95, 0, { side: THREE.DoubleSide }), m3PaperLine: std('#7b93b8', 0.95, 0, { side: THREE.DoubleSide }),
  m3Pet: std('#a9d9ef', 0.12, 0, { transparent: true, opacity: 0.6, depthWrite: false }),
  m3Shard: std('#2f8a4d', 0.08, 0.1, { transparent: true, opacity: 0.82, side: THREE.DoubleSide }),
  m3Copper: std('#c9713a', 0.3, 0.8), m3Noodle: std('#f0cf7a', 0.55),
  m3FlameOuter: light(2.1, 0.4, 0.03, 0.85), m3FlameInner: light(2.5, 1.25, 0.14, 0.92), m3Spark: light(3, 1.5, 0.22), m3Bolt: light(1.5, 2.3, 4.2),
  m3Smoke: film('#4a4a4c', 0.34, 1), m3Drop: std('#bfe6fb', 0.08, 0, { transparent: true, opacity: 0.85, depthWrite: false }),
  m3Tube: std('#f3f8ff', 0.3, 0, { emissive: '#e6f2ff', emissiveIntensity: 1.6 }),
});
const deg = Math.PI / 180;

// ------------------------------------------------------------ hình dùng chung
// vết loang có mép lượn không đều; cùng hạt giống thì cùng hình
function blob(r, seed, rough = 0.28, squash = 1) {
  const rand = dice(seed), n = 13, pts = Array.from({ length: n }, (_, i) => {
    const a = i / n * 2 * Math.PI, k = r * (1 - rough + rand() * rough);
    return new THREE.Vector2(k * Math.cos(a), k * Math.sin(a) * squash);
  });
  return new THREE.Shape(new THREE.SplineCurve([...pts, pts[0]]).getPoints(52));
}
const spill = (b, mat, shape, y, x = 0, z = 0, turn = 0) => b.add(mat, new THREE.ShapeGeometry(shape), pose(x, y, z, 0, turn).multiply(pose(0, 0, 0, -Math.PI / 2)));
// các giọt bắn ra quanh vết loang
function splashes(b, mat, seed, count, r0, r1, y, size = 0.05) {
  const rand = dice(seed);
  for (let i = 0; i < count; i++) {
    const a = (i + rand() * 0.8) / count * 2 * Math.PI, r = r0 + (r1 - r0) * rand();
    spill(b, mat, blob(size * (0.5 + rand()), seed + i * 7, 0.25), y, r * Math.cos(a), r * Math.sin(a), rand() * 6);
  }
}
// khối đá, cục đất, giấy vò: hình cầu bị móp
function lump(b, mat, r, seed, m, rough = 0.32) {
  const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position, dent = new Map();
  const rand = dice(seed);
  for (let i = 0; i < p.count; i++) {
    const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(3)).join();
    if (!dent.has(key)) dent.set(key, 1 - rough + rand() * rough);
    const k = dent.get(key);
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
  }
  g.computeVertexNormals();
  return b.add(mat, g, m);
}
// tấm mỏng cong nhẹ: tờ giấy, lá khô. shape(u, v) trả về điểm [x, z], u và v chạy từ -1 tới 1
function sheet(b, mat, shape, lift, n = 6) {
  const pos = [], idx = [];
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const u = i / n * 2 - 1, v = j / n * 2 - 1, [x, z] = shape(u, v);
    pos.push(x, lift(u, v), z);
    if (i < n && j < n) { const k = j * (n + 1) + i; idx.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2); }
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return b.add(mat, g, pose(0, 0, 0));
}

// ------------------------------------------------------------ rác thông thường
const paper_ball = (b, i = 0) => { const r = [0.125, 0.1, 0.085][i % 3]; lump(b, 'm3Paper', r, 11 + i * 17, pose(0, r * 0.8, 0), 0.42); };
const paper_sheet = (b, i = 0) => {
  const bend = (u, v) => 0.014 + 0.075 * Math.max(0, i % 2 ? u * v : u) ** 2 + 0.02 * (v + 1) * (i % 2);
  sheet(b, 'm3Paper', (u, v) => [u * 0.15, v * 0.21], bend);
  for (let k = 0; k < 5; k++) sheet(b, 'm3PaperLine', (u, v) => [u * 0.11, -0.13 + k * 0.055 + v * 0.007], (u) => bend(u * 0.73, -0.62 + k * 0.26) + 0.004, 4);
};
const paper_scrap = (b, i = 0) => sheet(b, i % 3 ? 'm3Paper' : 'm3Yellow', (u, v) => [u * 0.055 + v * 0.02, v * (0.045 + 0.015 * u)], (u, v) => 0.012 + 0.02 * Math.abs(u) + 0.008 * v, 3);

const soda_can = (b, i = 0) => {
  const C = paint(i % 2 ? 0x1d4ed8 : 0xdc2626, 0.3, 0.5), at = pose(0, 0.075, 0, 0, 0, Math.PI / 2);
  lathe(b, 'm3Inox', [[0, -0.118], [0.05, -0.12], [0.06, -0.112], [0.073, -0.1]], at, 20); lathe(b, C, [[0.073, -0.1], [0.075, -0.05], [0.06, -0.015], [0.066, 0.02], [0.075, 0.05], [0.073, 0.09]], at, 20);
  lathe(b, 'm3Inox', [[0.073, 0.09], [0.058, 0.112], [0.06, 0.122], [0.052, 0.118], [0, 0.116]], at, 20); lathe(b, 'm3White', [[0.0755, -0.052], [0.0768, -0.046], [0.0625, -0.015]], at, 20);
};
const paper_cup = (b) => { // ly giấy nằm nghiêng, nắp văng ra
  const at = pose(0, 0.088, 0, 0, 0, 86 * deg); lathe(b, 'm3White', [[0, -0.12], [0.062, -0.12], [0.088, 0.12]], at, 24); lathe(b, 'm3Walnut', [[0.0695, -0.06], [0.085, 0.07]], at, 24); lathe(b, 'm3SlateDark', [[0.08, 0.118], [0, 0.11]], at, 24); b.add('m3White', new THREE.TorusGeometry(0.088, 0.006, 6, 24).rotateX(Math.PI / 2), at.clone().multiply(pose(0, 0.12, 0)));
  lathe(b, 'm3White', [[0.095, 0.006], [0.095, 0.02], [0.08, 0.036], [0, 0.036]], pose(-0.24, 0, 0.09), 22); rod(b, 'm3Red', 0.007, [-0.26, 0.036, 0.09], [-0.12, 0.012, 0.2], 6);
};
const water_bottle = (b) => { const at = pose(0, 0.068, 0, 0, 0, Math.PI / 2); lathe(b, 'm3Pet', [[0, -0.17], [0.05, -0.17], [0.066, -0.155], [0.06, -0.08], [0.066, -0.03], [0.06, 0.02], [0.064, 0.07], [0.025, 0.14], [0.024, 0.165]], at, 18); lathe(b, 'm3Blue', [[0.0675, -0.06], [0.0675, 0.03]], at, 18); lathe(b, 'm3Blue', [[0.029, 0.155], [0.029, 0.185], [0, 0.186]], at, 16); };
const snack_bag = (b) => { sheet(b, paint(0xf59e0b, 0.35, 0.35), (u, v) => [u * 0.13, v * 0.17], (u, v) => 0.05 + 0.04 * (1 - u * u) * (1 - v * v) + 0.012 * Math.sin(u * 7 + v * 4)); span(b, 'm3Red', [-0.1, 0.1], [0.098, 0.102], [-0.045, 0.045], 0.0015); };

const dust_film = (b) => { spill(b, 'm3FilmDust', blob(0.55, 5, 0.5), 0.022); spill(b, 'm3FilmDust', blob(0.33, 9, 0.5), 0.026, 0.12, -0.08); splashes(b, 'm3FilmDust', 21, 9, 0.42, 0.58, 0.024, 0.045); };
const dust_ball = (b, i = 0) => { const r = [0.075, 0.055, 0.065][i % 3]; lump(b, 'm3Under', r, 31 + i * 13, pose(0, r * 0.7, 0), 0.5); const rand = dice(i + 3); for (let k = 0; k < 7; k++) { const a = rand() * 6.3; rod(b, 'm3Felt', 0.003, [0, r * 0.7, 0], [Math.cos(a) * r * 1.5, r * (0.2 + rand() * 1.3), Math.sin(a) * r * 1.5], 4); } };
const dry_leaf = (b, i = 0) => {
  const C = paint([0xb45f1d, 0xc98a2b, 0x8f3f1a, 0xa9772e][i % 4], 0.85), L = 0.13, bend = (u, v) => 0.018 + 0.035 * u * u + 0.03 * v * v;
  MAT[C].side = THREE.DoubleSide; sheet(b, C, (u, v) => [u * 0.062 * Math.sqrt(Math.max(0, 1 - v * v)) * (1.15 - 0.3 * v), v * L], bend);
  rod(b, 'm3Bark', 0.004, [0, 0.022, -L * 0.7], [0, 0.05, L * 1.35], 5);
};

// ------------------------------------------------------------ vết bẩn cứng đầu
// dấu đế giày
const sole = () => new THREE.Shape(new THREE.SplineCurve([[0, 0.15], [0.05, 0.12], [0.055, 0.04], [0.035, -0.04], [0.042, -0.11], [0, -0.145], [-0.036, -0.11], [-0.03, -0.04], [-0.045, 0.04], [-0.045, 0.12], [0, 0.15]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(30));
const mud_film = (b) => {
  spill(b, 'm3FilmMud', blob(0.5, 3, 0.36, 0.86), 0.022); spill(b, 'm3FilmMudWet', blob(0.3, 8, 0.4), 0.027, -0.08, 0.03); splashes(b, 'm3FilmMud', 14, 11, 0.42, 0.58, 0.024, 0.055);
  for (const [x, z, a] of [[0.34, -0.36, -0.7], [0.5, -0.24, -0.7]]) spill(b, 'm3FilmMud', sole(), 0.03, x, z, a);
};
const mud_clod = (b, i = 0) => { const r = [0.075, 0.055, 0.045, 0.06][i % 4]; lump(b, paint(i % 2 ? 0x5a3a1e : 0x442a14, 0.9), r, 41 + i * 19, pose(0, r * 0.45, 0), 0.45); };

const food_film = (b) => { spill(b, 'm3FilmSauce', blob(0.44, 17, 0.36), 0.022); spill(b, 'm3FilmSauceDark', blob(0.25, 23, 0.4), 0.027, 0.06, 0.05); splashes(b, 'm3FilmSauce', 33, 12, 0.36, 0.57, 0.024, 0.045); };
const food_box = (b) => within(b, pose(0, 0.115, 0, 62 * deg), () => { // hộp cơm lật nghiêng
  const T = 'm3Cloth'; span(b, T, [-0.17, 0.17], [-0.012, 0], [-0.12, 0.12], 0.004); for (const s of [-1, 1]) { block(b, T, 0.012, 0.09, 0.25, pose(s * 0.176, 0.04, 0, 0, 0, -s * 12 * deg), 0.004, 1); block(b, T, 0.35, 0.09, 0.012, pose(0, 0.04, s * 0.128, s * 12 * deg), 0.004, 1); } span(b, 'm3Broth', [-0.155, 0.155], [0.002, 0.03], [-0.105, 0.105], 0.012);
  block(b, T, 0.36, 0.012, 0.26, pose(0, 0.17, -0.225, 68 * deg), 0.004, 1);
});
const noodles = (b, i = 0) => { const rand = dice(51 + i); for (let k = 0; k < 7; k++) b.add('m3Noodle', new THREE.TorusGeometry(0.035 + rand() * 0.045, 0.0085, 5, 18, 3.6 + rand() * 2.4), pose((rand() - 0.5) * 0.08, 0.016 + k * 0.006, (rand() - 0.5) * 0.08, Math.PI / 2 + (rand() - 0.5) * 0.35, 0, rand() * 6)); };
const food_bit = (b, i = 0) => { // cà rốt, rau, trứng, thịt viên
  if (i % 4 === 0) cyl(b, 'm3Orange', 0.05, 0.05, 0.02, pose(0, 0.018, 0, 6 * deg), 14); else if (i % 4 === 1) { const C = 'm3Herb'; for (const a of [0, 1.2, 2.6]) block(b, C, 0.12, 0.012, 0.035, pose(0, 0.02 + a * 0.008, 0, 0.15, a), 0.005, 1); }
  else if (i % 4 === 2) { extrude(b, 'm3White', blob(0.085, 61, 0.25), 0.014, flat(0.018)); ball(b, 'm3Yellow', 0.034, pose(0.01, 0.026, 0), 12); } else lump(b, 'm3Crust', 0.048, 71, pose(0, 0.036, 0), 0.2);
};

const water_film = (b) => { spill(b, 'm3Pool', blob(0.6, 27, 0.3, 0.84), 0.024); spill(b, 'm3PoolLight', blob(0.3, 35, 0.35, 0.7), 0.03, -0.13, -0.08, 0.4); splashes(b, 'm3Pool', 44, 7, 0.5, 0.6, 0.026, 0.05); };

const beer_film = (b) => { spill(b, 'm3FilmBeer', blob(0.48, 38, 0.42), 0.022); splashes(b, 'm3FilmBeer', 47, 8, 0.4, 0.56, 0.024, 0.045); };
const bottle_base = (b) => { // nửa dưới chai vỡ, mép lởm chởm
  const at = pose(0, 0.062, 0, 0, 0, Math.PI / 2 - 0.05), n = 14, pos = [], idx = [], rand = dice(83);
  for (let i = 0; i <= n; i++) { const a = i / n * 2 * Math.PI, edge = i === n ? pos[4] : 0.02 + rand() * 0.11, x = 0.06 * Math.cos(a), z = 0.06 * Math.sin(a); pos.push(x, -0.13, z, x, edge, z); if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); b.add('m3Shard', g, at); lathe(b, 'm3Shard', [[0, -0.12], [0.06, -0.13]], at, 14);
  lathe(b, 'm3Cloth', [[0.0615, -0.1], [0.0615, -0.01]], at, 14);
};
const bottle_neck = (b) => { const at = pose(0, 0.036, 0, 0, 0, Math.PI / 2 + 0.12); lathe(b, 'm3Shard', [[0.052, -0.09], [0.024, -0.02], [0.021, 0.07], [0.026, 0.074], [0.026, 0.092], [0.02, 0.094]], at, 14); lathe(b, 'm3Brass', [[0.0225, 0.02], [0.0225, 0.055]], at, 14); };
const glass_shard = (b, i = 0) => {
  const rand = dice(91 + i * 7), s = 0.05 + rand() * 0.05, tri = outline([[-s * 0.6, -s * 0.5], [s * (0.4 + rand() * 0.5), -s * (0.2 + rand() * 0.4)], [s * (rand() - 0.5), s * (0.8 + rand() * 0.6)]]);
  extrude(b, 'm3Shard', tri, 0.007, pose(0, 0.026, 0, -Math.PI / 2 + (rand() - 0.5) * 0.7, 0, rand() * 6));
};

// ------------------------------------------------------------ sự cố kỹ thuật
const fire_soot = (b) => { spill(b, 'm3FilmSootSoft', blob(0.58, 101, 0.4), 0.021); spill(b, 'm3FilmSoot', blob(0.4, 107, 0.42), 0.025); splashes(b, 'm3FilmSoot', 113, 9, 0.4, 0.57, 0.023, 0.04); };
const burning_bin = (b) => { // thùng rác lưới ám khói, giấy cháy dở
  const D = 'm3SlateDark'; lathe(b, D, [[0, 0.015], [0.17, 0.015], [0.18, 0.03], [0.225, 0.44], [0.236, 0.445], [0.236, 0.465], [0.212, 0.465], [0.17, 0.05], [0, 0.045]], pose(0, 0, 0), 26); for (const y of [0.14, 0.27]) b.add('m3SteelDark', new THREE.TorusGeometry(0.19 + y * 0.09, 0.008, 6, 28).rotateX(Math.PI / 2), pose(0, y, 0));
  for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * Math.PI; rod(b, 'm3SteelDark', 0.006, [0.186 * Math.cos(a), 0.05, 0.186 * Math.sin(a)], [0.229 * Math.cos(a), 0.43, 0.229 * Math.sin(a)], 5); }
  for (let i = 0; i < 6; i++) lump(b, i % 2 ? 'm3Hollow' : 'm3Paper', 0.085, 121 + i * 5, pose(0.1 * Math.cos(i * 1.05), 0.41 + (i % 3) * 0.02, 0.1 * Math.sin(i * 1.05)), 0.4); lump(b, 'm3Hollow', 0.07, 151, pose(0.36, 0.045, 0.16), 0.4); lump(b, 'm3Paper', 0.055, 157, pose(-0.33, 0.035, 0.24), 0.4);
};
const tongue = (b, mat, r, h, lean = 0) => { // ngọn lửa hình giọt nước, chân ở gốc tọa độ
  const g = new THREE.LatheGeometry([[0, 0], [0.62, 0.06], [0.95, 0.2], [1, 0.32], [0.8, 0.52], [0.46, 0.74], [0.16, 0.92], [0, 1]].map(([x, y]) => new THREE.Vector2(x * r, y * h)), 12), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = p.getY(i) / h; p.setX(i, p.getX(i) + lean * k * k); }
  g.computeVertexNormals(); b.add(mat, g, pose(0, 0, 0));
};
const flame = (b, i = 0) => { const [r, h, lean] = [[0.155, 0.72, 0.03], [0.115, 0.52, 0.07], [0.105, 0.46, -0.06], [0.09, 0.4, 0.05], [0.07, 0.26, 0.02]][i % 5]; tongue(b, 'm3FlameOuter', r, h, lean); within(b, pose(0, 0.01, 0), () => tongue(b, 'm3FlameInner', r * 0.56, h * 0.6, lean * 0.6)); };
const smoke_puff = (b, i = 0) => { ball(b, 'm3Smoke', 0.13, pose(0, 0, 0), 12); ball(b, 'm3Smoke', 0.09, pose(0.1, 0.04 * (i % 2 ? 1 : -1), 0.03), 10); ball(b, 'm3Smoke', 0.08, pose(-0.08, 0.05, -0.05), 10); };

const power_box = (b) => { // tủ điện nhỏ bung cửa, dây đứt lòi lõi đồng
  const G = 'm3SteelLight'; spill(b, 'm3FilmSootSoft', blob(0.42, 131, 0.4), 0.021, 0.08, 0.1); span(b, 'm3SlateDark', [-0.2, 0.2], [0, 0.05], [-0.16, 0.1], 0.008); ring(b, G, rect(-0.19, 0.05, 0.19, 0.62), rect(-0.165, 0.075, 0.165, 0.595), 0.2, pose(0, 0, -0.04)); span(b, G, [-0.18, 0.18], [0.06, 0.61], [-0.14, -0.125]); span(b, 'm3Hollow', [-0.165, 0.165], [0.075, 0.595], [-0.125, -0.118]);
  for (let i = 0; i < 4; i++) { const x = -0.105 + i * 0.07; span(b, 'm3White', [x - 0.028, x + 0.028], [0.4, 0.51], [-0.118, -0.04], 0.006); span(b, i === 2 ? 'm3Red' : 'm3SlateDark', [x - 0.01, x + 0.01], [0.44, i === 2 ? 0.455 : 0.485], [-0.045, -0.015], 0.003); rod(b, ['m3Red', 'm3Yellow', 'm3Blue', 'm3Red'][i], 0.009, [x, 0.4, -0.08], [x * 0.6, 0.2 - (i % 2) * 0.05, -0.06], 7); } span(b, 'm3Hollow', [0.0, 0.07], [0.37, 0.52], [-0.039, -0.036]);
  within(b, pose(-0.19, 0, 0.06, 0, -118 * deg), () => { span(b, G, [0, 0.37], [0.055, 0.615], [-0.012, 0.004], 0.004); extrude(b, 'm3Caution', outline([[0.1, 0.27], [0.27, 0.27], [0.185, 0.42]], 0.012), 0.006, pose(0, 0, -0.014)); extrude(b, 'm3SlateDark', outline([[0.19, 0.4], [0.158, 0.335], [0.183, 0.335], [0.172, 0.285], [0.213, 0.35], [0.188, 0.35]]), 0.008, pose(0, 0, -0.014)); });
  const cable = [[0.1, 0.16, -0.04], [0.17, 0.05, 0.12], [0.25, 0.02, 0.26], [0.2, 0.02, 0.37], [0.08, 0.035, 0.42]]; for (let i = 0; i < cable.length - 1; i++) { rod(b, 'm3Leather', 0.016, cable[i], cable[i + 1], 8); ball(b, 'm3Leather', 0.016, pose(...cable[i + 1]), 8); } for (const [y, z] of [[0.05, 0.4], [0.075, 0.44], [0.03, 0.47]]) rod(b, 'm3Copper', 0.005, cable[4], [-0.01, y, z], 5);
};
const spark = (b) => b.add('m3Spark', new THREE.OctahedronGeometry(0.026).scale(0.6, 0.6, 2.4), pose(0, 0, 0));
const bolt = (b, i = 0) => { const pts = [[0, 0], [0.05, 0.075], [0.005, 0.085], [0.07, 0.19], [0.02, 0.2], [0.075, 0.32]].map(([x, y]) => [i % 2 ? -x : x, y * (i % 2 ? 0.8 : 1), 0]); for (let k = 0; k < pts.length - 1; k++) rod(b, 'm3Bolt', 0.009 - k * 0.0012, pts[k], pts[k + 1], 5); };

const LEAK_AT = [0.115, 0.43, 0.06]; // khe nứt trên ống, nơi nước phun ra
const burst_pipe = (b) => { // ống đứng có van, mặt bích nứt
  const P = 'm3PipeBlue', S = 'm3SteelLight'; cyl(b, S, 0.13, 0.13, 0.03, pose(0, 0.015, 0), 24); for (let i = 0; i < 6; i++) cyl(b, 'm3SteelDark', 0.014, 0.014, 0.02, pose(0.1 * Math.cos(i * 1.047), 0.038, 0.1 * Math.sin(i * 1.047)), 6); post(b, P, 0.075, 0, 0, 0.03, 0.36, 22); for (const y of [0.37, 0.41]) cyl(b, S, 0.125, 0.125, 0.032, pose(0, y, 0), 24); for (let i = 0; i < 6; i++) post(b, 'm3SteelDark', 0.012, 0.1 * Math.cos(i * 1.047 + 0.5), 0.1 * Math.sin(i * 1.047 + 0.5), 0.34, 0.445, 6);
  post(b, P, 0.075, 0, 0, 0.426, 0.6, 22); ball(b, P, 0.077, pose(0, 0.6, 0), 18); lying(b, P, 0.075, 0.2, pose(-0.1, 0.6, 0), 'x', 22); cyl(b, S, 0.11, 0.11, 0.03, pose(-0.21, 0.6, 0, 0, 0, Math.PI / 2), 24); extrude(b, 'm3Hollow', outline([[-0.05, 0.004], [-0.015, 0.014], [0.012, -0.004], [0.052, 0.01], [0.01, -0.014], [-0.02, 0]]), 0.012, pose(0.098, 0.43, 0.062, 0, 58 * deg));
  cyl(b, S, 0.035, 0.035, 0.08, pose(0, 0.7, 0), 14); post(b, 'm3Brushed', 0.012, 0, 0, 0.72, 0.8, 10); b.add('m3Red', new THREE.TorusGeometry(0.095, 0.013, 8, 26).rotateX(Math.PI / 2), pose(0, 0.79, 0)); for (const a of [0, 60, 120]) rod(b, 'm3Red', 0.009, [-0.09 * Math.cos(a * deg), 0.79, -0.09 * Math.sin(a * deg)], [0.09 * Math.cos(a * deg), 0.79, 0.09 * Math.sin(a * deg)], 6);
};
const leak_film = (b) => { spill(b, 'm3Pool', blob(0.56, 137, 0.34), 0.023, 0.04, 0.03); spill(b, 'm3PoolLight', blob(0.26, 139, 0.4), 0.029, 0.16, 0.1); };
const water_drop = (b) => b.add('m3Drop', new THREE.SphereGeometry(0.024, 8, 6).scale(0.8, 0.8, 1.7), pose(0, 0, 0));

const lamp_rubble = (b) => { // mảnh trần thạch cao và bụi vữa
  spill(b, 'm3FilmDust', blob(0.5, 149, 0.45), 0.021); const rand = dice(163); for (let i = 0; i < 9; i++) { const a = i * 0.7 + rand(), r = 0.34 + rand() * 0.2, s = 0.05 + rand() * 0.06; extrude(b, i % 3 ? 'm3White' : 'm3Concrete', outline([[-s, -s * 0.7], [s * 0.8, -s], [s, s * 0.6], [-s * 0.3, s]]), 0.022, pose(r * Math.cos(a), 0.022, r * Math.sin(a), -Math.PI / 2 + (rand() - 0.5) * 0.3, 0, a)); }
};
const TILT = pose(0, 0.19, 0, 0, 0.35, -19 * deg); // đèn nằm nghiêng, một đầu chống lên mảnh trần
const lamp_frame = (b) => { within(b, TILT, () => { ring(b, 'm3White', rect(-0.42, -0.2, 0.42, 0.2), rect(-0.385, -0.165, 0.385, 0.165), 0.06, flat(0), 0.012, 0.004); span(b, 'm3SteelLight', [-0.385, 0.385], [-0.028, -0.018], [-0.165, 0.165]); for (const z of [-0.055, 0.055]) span(b, 'm3Brushed', [-0.385, 0.385], [-0.018, 0.012], [z - 0.004, z + 0.004]); });
  extrude(b, 'm3White', outline([[-0.16, -0.12], [0.13, -0.15], [0.17, 0.08], [0.02, 0.16], [-0.17, 0.1]]), 0.026, pose(-0.33, 0.16, 0.1, -Math.PI / 2, 0, 0).multiply(pose(0, 0, 0, 0.2))); post(b, 'm3Concrete', 0.05, -0.33, 0.1, 0, 0.15, 7);
  for (const [z, mat] of [[-0.06, 'm3Red'], [0, 'm3Yellow'], [0.06, 'm3Leather']]) { const pts = [[-0.3, 0.33, z - 0.1], [-0.36, 0.5, z * 1.6 - 0.1], [-0.27, 0.62 - Math.abs(z), z * 2.4 - 0.1], [-0.17, 0.56, z * 3 - 0.1]]; for (let i = 0; i < 3; i++) { rod(b, mat, 0.008, pts[i], pts[i + 1], 6); ball(b, mat, 0.008, pose(...pts[i + 1]), 6); } } };
const lamp_tubes = (b) => within(b, TILT, () => { for (const z of [-0.11, 0, 0.11]) lying(b, 'm3Tube', 0.024, 0.72, pose(0, 0.012, z), 'x', 12); });

export { LEAK_AT };
export const MESS = {
  paper_ball, paper_sheet, paper_scrap, soda_can, paper_cup, water_bottle, snack_bag, dust_film, dust_ball, dry_leaf,
  mud_film, mud_clod, food_film, food_box, noodles, food_bit, water_film, beer_film, bottle_base, bottle_neck, glass_shard,
  fire_soot, burning_bin, flame, smoke_puff, power_box, spark, bolt, burst_pipe, leak_film, water_drop, lamp_rubble, lamp_frame, lamp_tubes,
};
