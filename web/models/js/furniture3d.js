// Nội thất dựng lại theo bộ "modern furniture pack".
// Cùng quy ước với props.js: gốc (0, 0, 0) ở tâm chân đồ vật trên mặt sàn, mặt trước hướng +z,
// w và d là số ô được cấp. 1 đơn vị = 1 mét = 1 ô. Món nào to hơn chỗ được cấp thì tự thu nhỏ đều.
import * as THREE from 'three';
import { block, cushion, extrude, flat, outline, pose, rect, ring, side, span, taper } from './shapes.js';

const GAP = 0.03; // khe hở tới mép ô
const deg = Math.PI / 180;
// dựng nệm đứng dọc hông: dài theo z, cao theo y, dày theo x
const UPRIGHT = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0));

// vẽ theo kích thước thật W x D rồi thu nhỏ cho vừa w x d ô
export const fitted = (W, D, draw) => (b, w = Infinity, d = Infinity) => {
  const s = Math.min(1, (w - 2 * GAP) / W, (d - 2 * GAP) / D), frame = b.frame;
  b.frame = frame.clone().scale(new THREE.Vector3(s, s, s));
  draw(b);
  b.frame = frame;
};

const armchair = fitted(0.85, 0.78, (b) => {
  const arm = (g = 0) => [[-0.36 - g, 0.135 - g, 0.02], [0.38 + g, 0.135 - g, 0.02], [0.38 + g, 0.765 + g, 0.06], [-0.36 - g, 0.765 + g, 0.02]];
  for (const s of [-1, 1]) {
    extrude(b, 'm3Felt', outline(arm()), 0.09, side(s * 0.372), 0.006);
    for (const x of [0.332, 0.412]) ring(b, 'm3Piping', arm(0.006), arm(-0.006), 0.01, side(s * x)); // viền chỉ
    for (const z of [-0.33, 0.32]) taper(b, 'm3Steel', s * 0.365, z, 0, 0.13, 0.025, 0.033);
    span(b, 'm3Steel', [s * 0.375 - 0.02, s * 0.375 + 0.02], [0.105, 0.138], [-0.34, 0.33]);
  }
  for (const z of [-0.33, 0.32]) span(b, 'm3Steel', [-0.36, 0.36], [0.105, 0.138], [z - 0.02, z + 0.02]);
  span(b, 'm3Felt', [-0.412, 0.412], [0.137, 0.764], [-0.39, -0.3], 0.03);
  span(b, 'm3Piping', [-0.4, 0.4], [0.759, 0.771], [-0.386, -0.376]);
  span(b, 'm3Felt', [-0.33, 0.33], [0.137, 0.33], [-0.32, 0.359], 0.012);
  cushion(b, 'm3FeltSeat', 0.645, 0.125, 0.68, pose(0, 0.397, 0.03), 0.02, 0.012);
  for (const y of [0.342, 0.452]) span(b, 'm3Piping', [-0.31, 0.31], [y - 0.004, y + 0.004], [0.362, 0.373]);
  const back = pose(0, 0.742, -0.228, -14.5 * deg);
  cushion(b, 'm3Felt', 0.594, 0.15, 0.53, back.clone().multiply(pose(0, 0, 0, Math.PI / 2)), 0.05, 0.012);
  for (const x of [-0.13, 0.13]) for (const y of [-0.09, 0.09])
    b.add('m3Charcoal', new THREE.SphereGeometry(0.011, 8, 5), back.clone().multiply(pose(x, y, 0.077)));
});

const lounge_chair = fitted(0.66, 0.79, (b) => {
  const outer = [[-0.395, 0], [0.395, 0], [0.318, 0.797, 0.04], [-0.318, 0.797, 0.03], [-0.248, 0.417]];
  const inner = [[-0.352, 0.03], [0.35, 0.03], [0.281, 0.763, 0.02], [-0.278, 0.763, 0.015], [-0.206, 0.42]];
  for (const s of [-1, 1]) {
    ring(b, 'm3Steel', outer, inner, 0.04, side(s * 0.3));
    extrude(b, 'm3Steel', outline([[-0.24, 0.392], [0.345, 0.362], [0.337, 0.437], [-0.236, 0.452]]), 0.032, side(s * 0.299));
    span(b, 'm3Walnut', [s * 0.301 - 0.028, s * 0.301 + 0.028], [0.788, 0.806], [-0.023, 0.264], 0.004);
    block(b, 'm3Steel', 0.034, 0.36, 0.012, pose(s * 0.1, 0.6, -0.272, -10 * deg), 0.003, 1);
  }
  span(b, 'm3Steel', [-0.285, 0.285], [0.368, 0.437], [0.318, 0.338]);
  span(b, 'm3Steel', [-0.285, 0.285], [0.395, 0.45], [-0.245, -0.222]);
  span(b, 'm3Steel', [-0.285, 0.285], [0.755, 0.792], [-0.312, -0.284]);
  span(b, 'm3Steel', [-0.285, 0.285], [0.003, 0.028], [-0.285, -0.235]);
  span(b, 'm3Steel', [-0.285, 0.285], [0.398, 0.418], [-0.23, 0.325]);
  cushion(b, 'm3Charcoal', 0.572, 0.1, 0.565, pose(0, 0.465, 0.042, 2 * deg), 0.042, 0.012);
  cushion(b, 'm3Charcoal', 0.562, 0.095, 0.4, pose(0, 0.703, -0.212, 84 * deg), 0.042, 0.012);
});

const sofa = fitted(2.06, 0.87, (b) => {
  const body = 'm3Linen', soft = 'm3LinenSoft';
  for (const s of [-1, 1]) {
    span(b, body, s > 0 ? [0.905, 1.03] : [-1.03, -0.905], [0.03, 0.815], [-0.43, 0.434], 0.025);
    cushion(b, soft, 0.49, 0.1, 0.31, pose(s * 0.835, 0.742, 0.155, 0, 0, -s * 5 * deg).multiply(UPRIGHT), 0.035, 0.018);
    cushion(b, soft, 0.888, 0.13, 0.5, pose(s * 0.45, 0.83, -0.208, 76.6 * deg), 0.045, 0.02);
    for (const z of [-0.36, 0.36]) taper(b, 'm3SlateDark', s * 0.97, z, 0, 0.04, 0.02, 0.028);
  }
  span(b, body, [-1.03, 1.03], [0.03, 1.013], [-0.434, -0.31], 0.025);
  span(b, body, [-0.92, 0.92], [0.031, 0.44], [-0.35, 0.43], 0.02);
  for (const x of [-0.602, 0, 0.602]) cushion(b, soft, 0.594, 0.135, 0.7, pose(x, 0.505, 0.064), 0.04, 0.014);
});

const corner_sofa = fitted(3.07, 2.09, (b) => {
  const cuts = [-1.535, -0.602, 0.602, 1.535], g = 0.007;
  cuts.slice(0, 3).forEach((x0, i) => {
    const a = x0 + g, c = cuts[i + 1] - g, end = i - 1; // end: -1 đầu trái, 0 giữa, 1 đầu phải
    span(b, 'm3Ink', [a, c], [0.148, 1.007], [-1.044, -0.752], end ? 0.03 : 0.008);
    span(b, 'm3Ink', [a, c], [0.148, 0.46], [end ? -0.36 : -0.76, 1.04], 0.012);
    if (end) {
      const arm = end < 0 ? [a, a + 0.31] : [c - 0.31, c], seat = end < 0 ? [a + 0.31, c] : [a, c - 0.31];
      span(b, 'm3Ink', arm, [0.148, 1.007], [-1.04, -0.362], 0.012);
      span(b, 'm3Ink', seat, [0.148, 0.46], [-0.76, -0.34]);
      // mặt nệm hình chữ L ôm quanh tay ghế
      const L = [[a, -1.03], [c, -1.03], [c, 0.752], [a + 0.312, 0.752], [a + 0.312, 0.358], [a, 0.358]];
      extrude(b, 'm3InkSeat', outline(end < 0 ? L : L.map(([x, y]) => [a + c - x, y]).reverse(), 0.02), 0.18, flat(0.547), 0.022);
    } else extrude(b, 'm3InkSeat', outline(rect(a, -1.03, c, 0.752), 0.02), 0.18, flat(0.547), 0.022);
  });
  // lõi tối bên trong để không nhìn xuyên qua khe giữa các khối
  span(b, 'm3Ink', [-1.5, 1.5], [0.16, 0.45], [-1.03, 1.0]);
  span(b, 'm3Ink', [-1.2, 1.2], [0.45, 0.98], [-1.03, -0.77]);
  for (const x of [-1.47, 1.47]) for (const z of [-0.98, 0.98]) taper(b, 'm3Charcoal', x, z, 0, 0.15, 0.028, 0.042);
  const pillow = (w, h, x, y, z, lean, yaw = 0) => cushion(b, 'm3InkPillow', w, 0.09, h, pose(x, y, z, (90 - lean) * deg, yaw * deg), 0.03, 0.055);
  pillow(0.68, 0.46, -0.7, 0.875, -0.6, 14); pillow(0.45, 0.45, -0.68, 0.865, -0.27, 20, -22);
  pillow(0.63, 0.32, 0.655, 0.805, -0.62, 12); pillow(0.63, 0.32, 0.655, 0.805, -0.3, 14);
});

// Chữ khối cho bảng tên, cao từ 0 đến 1. w: bề rộng, lines và loops: nét hở và nét kín cho theo tim nét
// [x, y, bán kính bo góc vuông], areas: mảng đa giác cho các nét xiên.
const GLYPH = (() => {
  const t = 0.16, L = t / 2, B = L, T = 1 - L;
  const lean = (x0, y0, x1, y1) => { const k = t * Math.hypot(x1 - x0, y1 - y0) / Math.abs(y1 - y0); return [[x0, y0], [x0 + k, y0], [x1 + k, y1], [x1, y1]]; }; // x0, x1: mép trái ở hai đầu
  const vee = [[0, 1], [0.285, 0], [0.455, 0], [0.74, 1], [0.574, 1], [0.37, 0.284], [0.166, 1]];
  const bowl = (y, R, r) => [[L, y], [L, T], [R, T, r], [R, y, r], [L, y]];
  return {
    ' ': { w: 0.3 },
    A: { w: 0.74, areas: [vee.map(([x, y]) => [x, 1 - y])], lines: [[[0.16, 0.27], [0.58, 0.27]]] },
    B: { w: 0.66, lines: [bowl(0.5, 0.54, 0.2)], loops: [[[L, B], [0.58, B, 0.2], [0.58, 0.5, 0.2], [L, 0.5]]] },
    C: { w: 0.68, lines: [[[0.6, 0.64], [0.6, T, 0.26], [L, T, 0.26], [L, B, 0.26], [0.6, B, 0.26], [0.6, 0.36]]] },
    D: { w: 0.7, loops: [[[L, B], [0.62, B, 0.3], [0.62, T, 0.3], [L, T]]] },
    E: { w: 0.56, lines: [[[0.56, T], [L, T], [L, B], [0.56, B]], [[L, 0.5], [0.5, 0.5]]] },
    G: { w: 0.72, lines: [[[0.64, 0.64], [0.64, T, 0.26], [L, T, 0.26], [L, B, 0.26], [0.64, B, 0.26], [0.64, 0.46], [0.38, 0.46]]] },
    I: { w: t, lines: [[[L, 0], [L, 1]]] },
    K: { w: 0.68, lines: [[[L, 0], [L, 1]]], areas: [[[t, 0.3], [0.66, 1], [0.463, 1], [L, 0.464], [L, 0.3]], lean(0.19, 0.6, 0.5, 0)] },
    N: { w: 0.68, lines: [[[L, 0], [L, 1]], [[0.6, 0], [0.6, 1]]], areas: [lean(0, 1, 0.5, 0)] },
    O: { w: 0.74, loops: [[[L, B, 0.28], [0.66, B, 0.28], [0.66, T, 0.28], [L, T, 0.28]]] },
    P: { w: 0.64, lines: [[[L, 0], ...bowl(0.42, 0.56, 0.23).slice(1)]] },
    R: { w: 0.67, lines: [[[L, 0], ...bowl(0.42, 0.56, 0.23).slice(1)]], areas: [lean(0.27, 0.42, 0.49, 0)] },
    S: { w: 0.62, lines: [[[0.54, 0.7], [0.54, T, 0.2], [L, T, 0.2], [L, 0.5, 0.2], [0.54, 0.5, 0.2], [0.54, B, 0.2], [L, B, 0.2], [L, 0.3]]] },
    T: { w: 0.64, lines: [[[0, T], [0.64, T]], [[0.32, 0], [0.32, T]]] },
    V: { w: 0.74, areas: [vee] },
    X: { w: 0.68, areas: [lean(0, 0, 0.5, 1), lean(0, 1, 0.5, 0)] },
    Y: { w: 0.7, areas: [[[0, 1], [0.27, 0.4], [0.27, 0], [0.43, 0], [0.43, 0.4], [0.7, 1], [0.524, 1], [0.35, 0.612], [0.176, 1]]] },
  };
})();

// nét dày 0,16 chạy theo tim, góc có bán kính thì bo tròn
function stroke(points, closed) {
  const n = points.length, path = [], left = [], right = [];
  const put = (x, y) => { const p = path.at(-1); if (!p || Math.hypot(p[0] - x, p[1] - y) > 1e-4) path.push([x, y]); };
  points.forEach(([x, y, r = 0], i) => {
    const [ax, ay] = points[(i + n - 1) % n], [cx, cy] = points[(i + 1) % n];
    for (let k = 0; k <= (r ? 8 : 0); k++) {
      const a = k / 8 * Math.PI / 2, s = r * (1 - Math.sin(a)), q = r * (1 - Math.cos(a));
      put(x + Math.sign(ax - x) * s + Math.sign(cx - x) * q, y + Math.sign(ay - y) * s + Math.sign(cy - y) * q);
    }
  });
  if (closed && Math.hypot(path[0][0] - path.at(-1)[0], path[0][1] - path.at(-1)[1]) < 1e-4) path.pop();
  const m = path.length, toward = (i) => { const [x0, y0] = path[(i + m) % m], [x1, y1] = path[(i + 1) % m], d = Math.hypot(x1 - x0, y1 - y0); return [(x1 - x0) / d, (y1 - y0) / d]; };
  path.forEach(([x, y], i) => {
    const u = toward(closed || i ? i - 1 : 0), v = toward(closed || i < m - 1 ? i : m - 2), k = 0.08 / (1 + u[0] * v[0] + u[1] * v[1]);
    const dx = -(u[1] + v[1]) * k, dy = (u[0] + v[0]) * k;
    left.push([x + dx, y + dy]); right.push([x - dx, y - dy]);
  });
  return closed ? [right, left] : [[...left, ...right.reverse()]];
}

// dòng chữ nổi nằm trong khoảng 0,92 x size cho mỗi chữ, tính từ mép phải right. z: mặt sau của chữ
export function lettering(b, mat, text, right, y, z, size) {
  const chars = [...text].map((ch) => GLYPH[ch]), left = right - chars.length * size * 0.92, room = right - left - size * 0.3;
  const own = chars.reduce((sum, c) => sum + c.w * size, 0), gap = Math.min(size * 0.3, (room - own) / (chars.length - 1)), depth = Math.max(0.004, size * 0.04);
  const vectors = (pts) => pts.map(([px, py]) => new THREE.Vector2(px * size, py * size));
  let x = left + (room - own - gap * (chars.length - 1)) / 2;
  for (const { w, lines = [], loops = [], areas = [] } of chars) {
    for (const [outer, hole] of [...lines.map((p) => stroke(p, false)), ...loops.map((p) => stroke(p, true)), ...areas.map((p) => [p])]) {
      const shape = new THREE.Shape(vectors(outer));
      if (hole) shape.holes.push(new THREE.Path(vectors(hole)));
      extrude(b, mat, shape, depth, pose(x, y, z + depth / 2));
    }
    x += w * size + gap;
  }
}

// quầy lễ tân co giãn theo số ô; mặt trước cho khách, phía sau khoét chỗ cho nhân viên
function reception(b, w = 4.07, d = 1.36) {
  const X = Math.min(w / 2 - GAP, 2.2), Z = Math.min(d / 2 - GAP, 0.65), end = Math.min(0.515, X * 0.3), cut = Z * 0.49;
  const plan = (g) => outline([[-X + g, -Z + g, 0.02], [X - g, -Z + g, 0.02], [X - g, Z - g, 0.02], [X - end + g, Z - g, 0.01], [X - end + g, Z - cut - g], [-X + end - g, Z - cut - g], [-X + end - g, Z - g, 0.01], [-X + g, Z - g, 0.02]]);
  extrude(b, 'm3SlateDark', plan(0), 0.196, flat(0.098));
  extrude(b, 'm3Slate', plan(0.01), 0.044, flat(1.113));
  const B = X - 0.05, F = Z - 0.05, zc = -Z + cut + 0.05, x1 = X - end + 0.05; // zc: mặt sau của phần thân giữa
  span(b, 'm3Concrete', [-B, B], [0.19, 1.092], [F - 0.1, F]);
  for (const s of [-1, 1]) span(b, 'm3Concrete', s > 0 ? [x1, B] : [-B, -x1], [0.19, 1.092], [-F, F - 0.05], 0.015);
  span(b, 'm3Concrete', [-x1, x1], [0.19, 0.3], [zc, F - 0.05]); // gờ dưới và gờ trên của hốc kệ
  span(b, 'm3Concrete', [-x1, x1], [1.03, 1.092], [zc, F - 0.05]);
  span(b, 'm3Hollow', [-x1, x1], [0.3, 1.03], [F - 0.13, F - 0.09]);
  for (const s of [-1, 1]) span(b, 'm3Hollow', s > 0 ? [x1 - 0.01, x1 + 0.01] : [-x1 - 0.01, -x1 + 0.01], [0.3, 1.03], [zc + 0.01, F - 0.1]);
  for (const y of [0.42, 0.74]) span(b, 'm3Slate', [-x1, x1], [y - 0.02, y + 0.02], [zc + 0.02, F - 0.1]);
  lettering(b, 'm3SlateDark', 'RECEPTION', B - 0.05, 0.26, F, 0.085);
}

const console_table = fitted(1.38, 0.52, (b) => {
  const X = 0.6875, Z = 0.26, hoop = (y0, y1) => ring(b, 'm3SteelDark', rect(-X, -Z, X, Z), rect(-X + 0.045, -Z + 0.045, X - 0.045, Z - 0.045), y1 - y0, flat((y0 + y1) / 2), 0.03, 0.02);
  hoop(0, 0.035); hoop(0.597, 0.633);
  span(b, 'm3Walnut', [-0.678, 0.678], [0.6, 0.645], [-0.25, 0.25]);
  // bốn khung chữ nhật xếp đối xứng qua tâm bàn
  const frame = (c, m) => ring(b, 'm3SteelDark', rect(c - 0.073, 0.033, c + 0.073, 0.6), rect(c - 0.055, 0.047, c + 0.055, 0.586), 0.045, m);
  for (const s of [-1, 1]) { frame(s * 0.415, pose(0, 0, s * 0.236)); frame(s * 0.142, side(s * 0.664)); }
});

const coffee_table = fitted(1.25, 0.52, (b) => {
  const X = 0.6245, Z = 0.258, t = 0.02, m = 'm3Espresso';
  span(b, m, [-X, X], [0.414 - t, 0.414], [-Z, Z], 0.004); span(b, m, [-X, X], [0.257, 0.257 + t], [-Z, Z], 0.004);
  span(b, m, [-X, X], [0.26, 0.411], [Z - t, Z], 0.004); // mặt trước kín, phía sau là ngăn để đồ
  for (const s of [-1, 1]) {
    span(b, m, s > 0 ? [X - t, X] : [-X, -X + t], [0.26, 0.411], [-Z, Z], 0.004);
    ring(b, 'm3SteelLight', rect(-0.254, 0, 0.254, 0.262), rect(-0.217, 0.037, 0.217, 0.25), 0.02, side(s * 0.61));
    span(b, 'm3SteelLight', s > 0 ? [0.5, 0.615] : [-0.615, -0.5], [0.251, 0.258], [-0.25, 0.25]);
  }
});

// bỏ mặt hông nằm giữa hai thanh gỗ sát nhau để không bị nhấp nháy ở mép ghép
function dropInnerSides(g, first, last) {
  const p = g.attributes.position.array, n = g.attributes.normal.array, P = [], N = [];
  for (let i = 0; i < p.length; i += 9) {
    if ((n[i + 1] < -0.99 && !first) || (n[i + 1] > 0.99 && !last)) continue;
    P.push(...p.slice(i, i + 9)); N.push(...n.slice(i, i + 9));
  }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(P, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
}

const high_table = fitted(1.85, 0.78, (b) => {
  const X = 0.924, Z = 0.3915, r = 0.055, n = 14, tones = ['m3Oak1', 'm3Oak3', 'm3Oak2', 'm3Oak1', 'm3Oak2', 'm3Oak3', 'm3Oak1'];
  const reach = (z) => { const k = Math.max(0, Math.abs(z) - (Z - r)); return X - r + Math.sqrt(Math.max(0, r * r - k * k)); };
  for (let i = 0; i < n; i++) { // mặt bàn ghép từ các thanh gỗ khác màu
    const zs = [0, 1, 2, 3, 4].map((k) => -Z + 2 * Z * (i + k / 4) / n);
    const pts = [...zs.map((z) => [reach(z), z]), ...[...zs].reverse().map((z) => [-reach(z), z])];
    const plank = new THREE.ExtrudeGeometry(outline(pts), { depth: 0.065, bevelEnabled: false });
    b.add(tones[i % 7], dropInnerSides(plank, i === 0, i === n - 1), flat(0.913));
  }
  for (const s of [-1, 1]) {
    ring(b, 'm3Steel', [[-0.292, 0, 0.05], [0.292, 0, 0.05], [0.292, 0.914], [-0.292, 0.914]], [[-0.238, 0.052, 0.04], [0.238, 0.052, 0.04], [0.238, 0.9], [-0.238, 0.9]], 0.067, side(s * 0.854));
    for (const z of [-0.265, 0.265]) span(b, 'm3Steel', s > 0 ? [0.58, 0.86] : [-0.86, -0.58], [0.906, 0.914], [z - 0.05, z + 0.05]);
  }
});

export const FURNITURE = { armchair, lounge_chair, sofa, corner_sofa, reception, console_table, coffee_table, high_table };

// tên hiển thị, kích thước thật (m) và số ô nên cấp [ngang, sâu] để giữ đúng tỉ lệ gốc
export const FURNITURE_INFO = {
  armchair: { name: 'Ghế bành', size: [0.85, 0.78, 1.02], cells: [1, 1] },
  lounge_chair: { name: 'Ghế thư giãn khung thép', size: [0.66, 0.79, 0.91], cells: [1, 1] },
  sofa: { name: 'Sofa 3 chỗ', size: [2.06, 0.87, 1.1], cells: [3, 1] },
  corner_sofa: { name: 'Sofa lớn ghép 3 khối', size: [3.07, 2.09, 1.12], cells: [3, 2] },
  reception: { name: 'Quầy lễ tân', size: [4.01, 1.3, 1.14], cells: [4, 1] },
  console_table: { name: 'Bàn khung thép', size: [1.38, 0.52, 0.65], cells: [2, 1] },
  coffee_table: { name: 'Bàn trà', size: [1.25, 0.52, 0.41], cells: [2, 1] },
  high_table: { name: 'Bàn cao mặt gỗ', size: [1.85, 0.78, 0.98], cells: [2, 1] },
};
