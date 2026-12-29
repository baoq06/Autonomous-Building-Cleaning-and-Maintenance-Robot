// Street food on the pavement around the tower: grilled rice paper, fried fish balls, rice paper salad, bánh mì, sugar
// cane juice, noodle soup, coffee and iced tea, a cyclo, and hawkers who walk about with a shoulder pole.
// Models are in metres. Their front, where the customers are, faces +Z and the seller stands behind.

import * as THREE from "three";
import { cyl, post, rod } from "../../models/js/office3d.js";
import { block, extrude, outline, pose, span } from "../../models/js/shapes.js";
import { painted, paintedMaterial, STREET } from "./street.js";
import { finalizeTexture, makeCanvas, seededRandom } from "./textures.js";

const INOX = 0xc9d0d5, DARK = 0x2a2d31, WOOD = 0xa8743f, STRAW = 0xe6d3a0, CREAM = 0xf4ead2, SKIN = 0xd9a47c, HAIR = 0x1f1a18;
const RED = 0xd23a2e, YELLOW = 0xf1c232, GREEN = 0x3f9a55, BLUE = 0x2f74b8, WHITE = 0xf3f3ef;

// ---- Small things ----
const ball = (b, tone, r, x, y, z, seg = 8) => b.add(tone, new THREE.SphereGeometry(r, seg, Math.ceil(seg * 0.7)), pose(x, y, z));
const disc = (b, tone, r, h, x, y, z, seg = 14) => cyl(b, tone, r, r, h, pose(x, y, z), seg);

// Cloth on a frame, to be seen from above and below
function cone(b, tones, r, h, x, y, z, parts = 8) {
  for (let k = 0; k < parts; k++) for (const inside of [false, true]) {
    const g = new THREE.ConeGeometry(r, h, Math.max(1, Math.round(16 / parts)), 1, true, k / parts * Math.PI * 2, Math.PI * 2 / parts);
    const corners = g.index.array;
    if (inside) for (let i = 0; i < corners.length; i += 3) [corners[i], corners[i + 1]] = [corners[i + 1], corners[i]];
    b.add(tones[k % tones.length], g, pose(x, y - (inside ? 0.012 : 0), z));
  }
}
const nonLa = (b, x, y, z) => cone(b, [STRAW], 0.24, 0.17, x, y, z, 1);
function parasol(b, tones, x, z, height = 2.3, r = 1.2) {
  post(b, 0xd8dcdf, 0.022, x, z, 0, height + 0.18, 8);
  disc(b, 0x5a5f64, 0.2, 0.08, x, 0.04, z);
  cone(b, tones, r, 0.42, x, height, z);
}
function stool(b, tone, x, z) {
  b.add(tone, new THREE.CylinderGeometry(0.17, 0.215, 0.25, 4).rotateY(Math.PI / 4), pose(x, 0.125, z));
  block(b, tone, 0.27, 0.035, 0.27, pose(x, 0.262, z), 0.012, 1);
}
function lowTable(b, tone, x, z, top = 0.42) {
  block(b, tone, 0.56, 0.035, 0.56, pose(x, top, z), 0.015, 1);
  for (const s of [-1, 1]) for (const t of [-1, 1]) rod(b, tone, 0.018, [x + s * 0.23, top, z + t * 0.23], [x + s * 0.26, 0, z + t * 0.26], 5);
}
const bottle = (b, tone, cap, x, y, z, h = 0.2) => { cyl(b, tone, 0.032, 0.032, h * 0.72, pose(x, y + h * 0.36, z), 8); cyl(b, cap, 0.022, 0.01, h * 0.3, pose(x, y + h * 0.87, z), 8); };
const glass = (b, drink, x, y, z) => { cyl(b, drink, 0.026, 0.033, 0.1, pose(x, y + 0.05, z), 8); disc(b, 0xe9f3f5, 0.033, 0.012, x, y + 0.106, z, 8); };

// Glass is left out, a frame with a pale top is what one sees of a small glass case from here
function glassCase(b, [x0, x1], [y0, y1], [z0, z1], frame = INOX) {
  const t = 0.012;
  for (const x of [x0, x1]) for (const z of [z0, z1]) span(b, frame, [x - t, x + t], [y0, y1], [z - t, z + t]);
  for (const y of [y0, y1]) { for (const z of [z0, z1]) span(b, frame, [x0, x1], [y - t, y + t], [z - t, z + t]); for (const x of [x0, x1]) span(b, frame, [x - t, x + t], [y - t, y + t], [z0, z1]); }
  span(b, 0xdfeaee, [x0, x1], [y1, y1 + 0.012], [z0, z1]);
}
function wheel(b, r, x, z, spokes = 8) {
  b.add(DARK, new THREE.TorusGeometry(r - 0.02, 0.022, 6, 22).rotateY(Math.PI / 2), pose(x, r, z));
  for (let k = 0; k < spokes; k++) { const a = k / spokes * Math.PI; rod(b, 0xb6bec6, 0.006, [x, r + Math.sin(a) * (r - 0.03), z + Math.cos(a) * (r - 0.03)], [x, r - Math.sin(a) * (r - 0.03), z - Math.cos(a) * (r - 0.03)], 4); }
  b.add(0x7c848b, new THREE.CylinderGeometry(0.035, 0.035, 0.09, 8).rotateZ(Math.PI / 2), pose(x, r, z));
}

// ---- People. seat, foot: height of the seat and of the feet, no seat for somebody who stands ----
function figure(b, { x = 0, z = 0, turn = 0, shirt = BLUE, legs = 0x343c48, seat = null, foot = 0.07, hat = false, reach = 0.32, hold = 1.05 }) {
  const frame = b.frame;
  b.frame = frame.clone().multiply(pose(x, 0, z, 0, turn));
  const hip = seat === null ? 0.86 : seat + 0.08, up = hip - 0.86; // everything above the hip moves up or down with it
  const body = [[0.14, 0.8], [0.16, 0.95], [0.145, 1.1], [0.18, 1.3], [0.16, 1.4], [0.06, 1.46]].map(([r, y]) => new THREE.Vector2(r, y + up));
  b.add(shirt, new THREE.LatheGeometry(body, 10).scale(1.12, 1, 0.7), pose(0, 0, 0));
  cyl(b, SKIN, 0.05, 0.05, 0.1, pose(0, 1.48 + up, 0), 8);
  b.add(SKIN, new THREE.SphereGeometry(0.105, 9, 7).scale(0.92, 1.14, 1), pose(0, 1.62 + up, 0.01));
  b.add(HAIR, new THREE.SphereGeometry(0.115, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.56).scale(0.96, 1.16, 1.04), pose(0, 1.635 + up, -0.012, -0.28));
  if (hat) nonLa(b, 0, 1.76 + up, 0);
  for (const s of [-1, 1]) {
    if (seat === null) {
      cyl(b, legs, 0.052, 0.082, 0.8, pose(s * 0.085, 0.47, 0), 8);
      block(b, 0x2a2a2c, 0.09, 0.07, 0.24, pose(s * 0.085, 0.04, 0.04), 0.03, 1);
    } else {
      rod(b, legs, 0.07, [s * 0.1, hip, 0], [s * 0.17, seat + 0.13, 0.36], 7);
      rod(b, legs, 0.05, [s * 0.17, seat + 0.13, 0.36], [s * 0.16, foot, 0.4], 7);
      block(b, 0x2a2a2c, 0.09, 0.06, 0.23, pose(s * 0.16, foot - 0.035, 0.46), 0.03, 1);
    }
    const elbow = [s * 0.27, 1.1 + up, 0.08], hand = [s * 0.17, hold + (seat === null ? 0 : up), reach];
    rod(b, shirt, 0.048, [s * 0.2, 1.36 + up, 0], elbow, 7);
    rod(b, SKIN, 0.034, elbow, hand, 7);
    ball(b, SKIN, 0.042, ...hand, 6);
  }
  b.frame = frame;
}

// Cart of steel on bicycle wheels with a striped roof: counter 1.5 x 0.7 m at a height of 0.86 m
function cart(b, tones, { body = INOX, roof = 2.12 } = {}) {
  span(b, body, [-0.75, 0.75], [0.36, 0.84], [-0.33, 0.33], 0.02);
  span(b, 0xe4e8ea, [-0.79, 0.79], [0.84, 0.87], [-0.37, 0.37]);
  span(b, tones[0], [-0.752, 0.752], [0.4, 0.46], [-0.334, 0.334]);
  for (const s of [-1, 1]) wheel(b, 0.3, s * 0.8, -0.12);
  for (const s of [-1, 1]) rod(b, 0x6a7177, 0.02, [s * 0.6, 0.36, 0.28], [s * 0.6, 0, 0.28], 6);
  for (const s of [-1, 1]) rod(b, 0x8a9298, 0.018, [s * 0.4, 0.8, -0.34], [s * 0.4, 0.86, -0.72], 6);
  rod(b, 0x8a9298, 0.02, [-0.42, 0.86, -0.72], [0.42, 0.86, -0.72], 6);
  for (const x of [-0.74, 0.74]) for (const z of [-0.32, 0.32]) span(b, 0xb9c0c5, [x - 0.014, x + 0.014], [0.86, roof], [z - 0.014, z + 0.014]);
  // The roof slopes to the front, with a scalloped edge
  const n = 10, w = 1.76 / n;
  for (let k = 0; k < n; k++) {
    const x = -0.88 + (k + 0.5) * w, tone = tones[k % tones.length];
    block(b, tone, w, 0.02, 1.2, pose(x, roof + 0.05, 0.08, 0.13), 0);
    span(b, tone, [x - w / 2, x + w / 2], [roof - 0.15, roof - 0.02], [0.66, 0.675]);
    b.add(tone, new THREE.CylinderGeometry(w / 2, w / 2, 0.015, 8, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2), pose(x, roof - 0.15, 0.6675));
  }
}

// ---- The stalls ----
// Rice paper on a wire rack over glowing coal, with egg, spring onion and sausage
function ricePaper(b, x, y, z, r = 0.15) {
  disc(b, 0xf0d08c, r, 0.012, x, y, z, 16);
  disc(b, 0xf0b13a, r * 0.7, 0.014, x, y + 0.002, z, 12);
  for (let k = 0; k < 9; k++) { const a = k * 2.4, d = r * 0.8 * Math.sqrt((k + 0.5) / 9); block(b, [GREEN, RED, 0xf7efd9][k % 3], 0.036, 0.012, 0.022, pose(x + Math.cos(a) * d, y + 0.013, z + Math.sin(a) * d, 0, a), 0); }
}
function grill(b) {
  parasol(b, [RED, WHITE], -0.15, -0.5);
  for (const [x, z] of [[-0.28, 0.12], [0.24, 0.12]]) {
    cyl(b, 0xb5623e, 0.15, 0.215, 0.27, pose(x, 0.135, z), 16);
    disc(b, 0xff5a1c, 0.185, 0.02, x, 0.268, z);
    for (let k = -2; k <= 2; k++) { rod(b, 0x4a4d50, 0.005, [x + k * 0.075, 0.305, z - 0.2], [x + k * 0.075, 0.305, z + 0.2], 4); rod(b, 0x4a4d50, 0.005, [x - 0.2, 0.305, z + k * 0.075], [x + 0.2, 0.305, z + k * 0.075], 4); }
    ricePaper(b, x, 0.32, z);
  }
  figure(b, { x: -0.02, z: -0.46, shirt: 0x9b4f86, seat: 0.27, hat: true, reach: 0.46, hold: 1.0 });
  stool(b, BLUE, -0.02, -0.46);
  // Tray with everything that goes on it
  lowTable(b, WOOD, 0.82, -0.1, 0.4);
  for (let k = 0; k < 9; k++) disc(b, k % 2 ? 0xf6e7c4 : 0xefdcb2, 0.13, 0.008, 0.68, 0.425 + k * 0.009, -0.2);
  span(b, 0xa9a294, [0.8, 1.06], [0.42, 0.445], [-0.34, -0.1]);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) ball(b, 0xe8b98c, 0.026, 0.838 + i * 0.062, 0.462, -0.312 + k * 0.062, 6);
  for (const [i, [tone, cap]] of [[RED, WHITE], [WHITE, RED], [0x3b2417, GREEN], [YELLOW, RED]].entries()) bottle(b, tone, cap, 0.62 + i * 0.09, 0.42, 0.1);
  cyl(b, 0xdfe5e8, 0.07, 0.1, 0.07, pose(1.0, 0.455, 0.08), 12);
  disc(b, GREEN, 0.09, 0.02, 1.0, 0.49, 0.08);
  board(b, -1.3, 0.85);
  // Customers
  lowTable(b, RED, 0.05, 1.12);
  for (const [x, z, turn, shirt] of [[-0.52, 1.12, Math.PI / 2, 0xf2f2ee], [0.62, 1.12, -Math.PI / 2, 0x4c8a6a]]) { stool(b, RED, x, z); figure(b, { x, z, turn, shirt, seat: 0.27, reach: 0.4 }); }
  ricePaper(b, 0.0, 0.445, 1.12, 0.12);
  stool(b, BLUE, 0.06, 1.72);
}
// Sandwich board; its text is a picture, see SIGNS
function board(b, x, z) {
  for (const s of [-1, 1]) block(b, 0xf6c445, 0.62, 0.92, 0.02, pose(x, 0.47, z + s * 0.13, -s * 0.24), 0.01, 1);
}

function fishBalls(b) {
  cart(b, [RED, YELLOW]);
  figure(b, { x: 0.05, z: -0.62, shirt: 0xe07b39, reach: 0.4, hold: 1.0 });
  // Pan with hot oil on a gas ring, the bottle of gas below
  cyl(b, DARK, 0.17, 0.25, 0.1, pose(-0.46, 0.95, 0), 18);
  disc(b, 0xd79a2b, 0.225, 0.012, -0.46, 0.99, 0, 18);
  for (let k = 0; k < 12; k++) { const a = k * 2.4, d = 0.18 * Math.sqrt((k + 0.5) / 12); ball(b, k % 3 ? 0xc98a3e : 0xb35a2c, 0.03, -0.46 + Math.cos(a) * d, 1.0, Math.sin(a) * d, 6); }
  cyl(b, 0x3b78a8, 0.13, 0.13, 0.34, pose(-0.98, 0.2, -0.2), 14);
  cyl(b, 0x3b78a8, 0.05, 0.04, 0.09, pose(-0.98, 0.41, -0.2), 10);
  // Case full of skewers
  glassCase(b, [-0.12, 0.7], [0.87, 1.34], [-0.2, 0.24]);
  span(b, INOX, [-0.12, 0.7], [1.08, 1.09], [-0.2, 0.24]);
  const KINDS = [[0xe3b873, 0xe3b873], [0xc8452f, 0xc8452f], [0xf0dcb4, 0xe08a3c], [0x8fae62, 0xe9d7a8]];
  for (let row = 0; row < 2; row++) for (let i = 0; i < 8; i++) {
    const x = -0.06 + i * 0.1, y = (row ? 1.1 : 0.88) + 0.03, tones = KINDS[(i + row) % 4];
    rod(b, 0xd9bd86, 0.005, [x, y, -0.16], [x, y + 0.05, 0.22], 4);
    for (let k = 0; k < 4; k++) ball(b, tones[k % 2], 0.029, x, y + 0.006 + k * 0.009, -0.1 + k * 0.062, 6);
  }
  for (const [i, tone] of [RED, 0x3b2417, 0xe8912d].entries()) bottle(b, tone, WHITE, -0.7 + i * 0.075, 0.87, 0.28);
  // Somebody eats standing up, another one waits
  figure(b, { x: 0.35, z: 0.95, turn: Math.PI + 0.2, shirt: 0xf5f5f2, legs: 0x20304f, reach: 0.3, hold: 1.2 });
  figure(b, { x: -0.3, z: 1.02, turn: Math.PI - 0.3, shirt: 0x6b8fc4, legs: 0x20304f, reach: 0.24, hold: 1.1 });
}

function ricePaperSalad(b) {
  parasol(b, [GREEN, WHITE], 0.1, -0.42, 2.35);
  // Case on a stand, bags of rice paper strips hang all around
  for (const x of [-0.55, 0.55]) for (const z of [-0.26, 0.26]) rod(b, 0x7c848b, 0.014, [x, 0.72, z], [x * 1.08, 0, z * 1.1], 6);
  span(b, WOOD, [-0.62, 0.62], [0.7, 0.74], [-0.32, 0.32]);
  glassCase(b, [-0.58, 0.3], [0.74, 1.24], [-0.28, 0.28], 0xb9853f);
  const JARS = [0xb23a22, 0xe6c27a, 0x5e8f3f, 0xf0e3c4, 0x7a4a26, 0xd9822b];
  JARS.forEach((tone, i) => { const x = -0.46 + (i % 3) * 0.3, z = i < 3 ? -0.12 : 0.13; cyl(b, tone, 0.1, 0.11, 0.13, pose(x, 0.81, z), 12); });
  for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) ball(b, k % 2 ? 0x6fa04a : 0x86b356, 0.05, -0.5 + i * 0.17, 1.29 + (k === 2 ? 0.05 : 0), -0.12 + k * 0.1, 7); // green mango
  rod(b, 0x7c848b, 0.012, [-0.66, 1.62, 0.3], [0.66, 1.62, 0.3], 6);
  for (const x of [-0.64, 0.64]) rod(b, 0x7c848b, 0.012, [x, 0.72, 0.3], [x, 1.62, 0.3], 6);
  for (let i = 0; i < 9; i++) {
    const x = -0.56 + i * 0.14, tone = [0xe8a45c, 0xf3e6cd, 0xd97b3f][i % 3];
    rod(b, 0xe9e9e4, 0.004, [x, 1.62, 0.3], [x, 1.52, 0.3], 4);
    block(b, tone, 0.105, 0.17, 0.06, pose(x, 1.43, 0.3), 0.025, 1);
    b.add(0xf6f4ee, new THREE.ConeGeometry(0.035, 0.06, 6), pose(x, 1.535, 0.3));
  }
  // She mixes it in a bowl
  b.add(INOX, new THREE.SphereGeometry(0.17, 14, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), pose(0.46, 0.91, -0.05));
  disc(b, 0xe0913f, 0.16, 0.02, 0.46, 0.9, -0.05);
  for (let k = 0; k < 8; k++) { const a = k * 2.4; block(b, [GREEN, 0xf5e9cf, 0xa53a22][k % 3], 0.07, 0.01, 0.018, pose(0.46 + Math.cos(a) * 0.08, 0.915, -0.05 + Math.sin(a) * 0.08, 0, a), 0); }
  figure(b, { x: 0.36, z: -0.56, shirt: 0xc75b7a, hat: true, reach: 0.4, hold: 0.98 });
  // Two students
  figure(b, { x: -0.35, z: 0.95, turn: Math.PI - 0.15, shirt: WHITE, legs: 0x20304f, reach: 0.3, hold: 1.12 });
  stool(b, GREEN, 0.75, 0.85);
  figure(b, { x: 0.75, z: 0.85, turn: Math.PI + 0.5, shirt: 0xe9c0cb, seat: 0.27, reach: 0.34 });
}

const baguette = (b, x, y, z, turn = 0) => b.add(0xd08c3f, new THREE.CapsuleGeometry(0.036, 0.17, 3, 8).rotateX(Math.PI / 2), pose(x, y, z, 0, turn));
function banhMi(b) {
  cart(b, [BLUE, WHITE], { body: 0x2f74b8 });
  figure(b, { x: 0.1, z: -0.62, shirt: 0xe4d6b4, reach: 0.38, hold: 0.98 });
  glassCase(b, [-0.72, 0.16], [0.87, 1.42], [-0.26, 0.26]);
  span(b, INOX, [-0.72, 0.16], [1.13, 1.14], [-0.26, 0.26]);
  for (let layer = 0; layer < 2; layer++) for (let i = 0; i < 9 - layer; i++) { baguette(b, -0.66 + layer * 0.045 + i * 0.09, 1.18 + layer * 0.06, -0.1); baguette(b, -0.66 + layer * 0.045 + i * 0.09, 1.18 + layer * 0.06, 0.13); }
  for (const [i, tone] of [0xb0533a, 0xf0c9b0, 0x7a3a26, GREEN, 0xf08a35, 0xf5f0e2].entries()) { span(b, INOX, [-0.7 + i * 0.143, -0.58 + i * 0.143], [0.87, 0.92], [-0.2, 0.2]); span(b, tone, [-0.69 + i * 0.143, -0.59 + i * 0.143], [0.92, 0.95], [-0.19, 0.19], 0.012); }
  span(b, WOOD, [0.26, 0.68], [0.87, 0.895], [-0.2, 0.16]);
  for (const x of [0.36, 0.48]) baguette(b, x, 0.93, -0.02, 0.2);
  for (const [i, tone] of [RED, 0x3b2417].entries()) bottle(b, tone, YELLOW, 0.6 + i * 0.08, 0.87, 0.26);
  figure(b, { x: -0.15, z: 0.98, turn: Math.PI, shirt: 0xf0b429, legs: 0x4a5260, reach: 0.3, hold: 1.05 });
}

function sugarCane(b) {
  cart(b, [GREEN, YELLOW], { body: 0x4f9a5a });
  figure(b, { x: -0.1, z: -0.62, shirt: 0x5a7d9a, hat: true, reach: 0.36, hold: 1.05 });
  // Press with its big wheel
  span(b, INOX, [-0.62, -0.1], [0.87, 1.36], [-0.2, 0.14], 0.03);
  for (const y of [1.0, 1.16]) b.add(0x8f979d, new THREE.CylinderGeometry(0.06, 0.06, 0.4, 12).rotateZ(Math.PI / 2), pose(-0.36, y, 0.17));
  b.add(RED, new THREE.TorusGeometry(0.25, 0.02, 6, 22).rotateY(Math.PI / 2), pose(-0.68, 1.16, -0.02));
  for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; rod(b, RED, 0.012, [-0.68, 1.16 + Math.sin(a) * 0.25, -0.02 + Math.cos(a) * 0.25], [-0.68, 1.16 - Math.sin(a) * 0.25, -0.02 - Math.cos(a) * 0.25], 5); }
  rod(b, 0x9aa04a, 0.022, [-0.36, 1.08, 0.12], [-0.3, 1.2, 0.62], 7);
  // Cane, limes, cups
  const rand = seededRandom(77);
  for (let i = 0; i < 14; i++) { const x = 0.86 + (i % 5) * 0.05, z = -0.2 + Math.floor(i / 5) * 0.06, lean = 0.05 + rand() * 0.06; rod(b, i % 3 ? 0x8f9a4b : 0x74503f, 0.022, [x + 0.12, 0, z + 0.05], [x - lean, 1.85 + rand() * 0.2, z - 0.05], 6); }
  for (let k = 0; k < 8; k++) ball(b, 0x79a63c, 0.03, 0.1 + (k % 4) * 0.055, 0.9 + (k > 3 ? 0.04 : 0), -0.12 + (k > 3 ? 0.03 : 0), 6);
  for (let i = 0; i < 4; i++) { cyl(b, 0xcfd77a, 0.032, 0.044, 0.13, pose(0.12 + i * 0.13, 0.935, 0.2), 9); rod(b, [RED, GREEN][i % 2], 0.005, [0.12 + i * 0.13, 0.98, 0.2], [0.14 + i * 0.13, 1.08, 0.21], 4); }
  lowTable(b, BLUE, 0.05, 1.15);
  for (const x of [-0.5, 0.6]) stool(b, BLUE, x, 1.15);
  figure(b, { x: -0.5, z: 1.15, turn: Math.PI / 2, shirt: 0x7c5aa6, seat: 0.27, reach: 0.38 });
  for (const x of [-0.04, 0.16]) cyl(b, 0xcfd77a, 0.03, 0.04, 0.12, pose(x, 0.5, 1.15), 9);
}

function noodleSoup(b) {
  cart(b, [RED, CREAM], { body: 0x9a6236 });
  figure(b, { x: -0.1, z: -0.62, shirt: 0xf2f2ee, reach: 0.4, hold: 1.05 });
  cyl(b, INOX, 0.23, 0.23, 0.36, pose(-0.42, 1.05, 0), 20);
  disc(b, 0xb98644, 0.21, 0.01, -0.42, 1.232, 0, 18);
  rod(b, 0xb6bec6, 0.01, [-0.36, 1.2, 0.02], [-0.2, 1.5, -0.12], 5);
  glassCase(b, [-0.08, 0.7], [0.87, 1.36], [-0.24, 0.24], 0x9a6236);
  for (let i = 0; i < 4; i++) { block(b, 0xf2e6c6, 0.13, 0.07, 0.2, pose(0.02 + i * 0.18, 0.92, -0.08), 0.03, 1); disc(b, [GREEN, 0xb0533a, 0xf0c9b0, 0x86b356][i], 0.065, 0.05, 0.02 + i * 0.18, 0.9, 0.13, 10); }
  for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) cyl(b, k % 2 ? WHITE : 0xdfe7ee, 0.05, 0.095, 0.05, pose(0.08 + i * 0.22, 1.4 + k * 0.022, 0), 12);
  for (const [tx, shirts] of [[-0.62, [0x35608f, null]], [0.62, [0xd8c49a, 0x9a3d3d]]]) {
    lowTable(b, RED, tx, 1.25, 0.46);
    for (const [i, s] of [-1, 1].entries()) {
      stool(b, BLUE, tx, 1.25 + s * 0.52);
      if (shirts[i]) figure(b, { x: tx, z: 1.25 + s * 0.52, turn: s > 0 ? Math.PI : 0, shirt: shirts[i], seat: 0.27, reach: 0.36 });
      cyl(b, WHITE, 0.05, 0.1, 0.06, pose(tx, 0.51, 1.25 + s * 0.14), 12);
      disc(b, 0xc98a3a, 0.088, 0.01, tx, 0.538, 1.25 + s * 0.14, 12);
    }
    for (const x of [-0.18, 0.2]) bottle(b, x > 0 ? RED : 0x3b2417, WHITE, tx + x, 0.478, 1.25, 0.15);
  }
}

function coffee(b) {
  parasol(b, [0x7a4a2a, CREAM], -0.55, -0.35, 2.3, 1.25);
  // Table of the seller: filter coffee, kettle, jars; a box with ice beside it
  span(b, WOOD, [-0.5, 0.5], [0.6, 0.64], [-0.5, 0]);
  for (const x of [-0.46, 0.46]) for (const z of [-0.46, -0.04]) span(b, WOOD, [x - 0.02, x + 0.02], [0, 0.6], [z - 0.02, z + 0.02]);
  for (let i = 0; i < 4; i++) { glass(b, 0x3a2112, -0.38 + i * 0.13, 0.64, -0.1); cyl(b, INOX, 0.034, 0.04, 0.07, pose(-0.38 + i * 0.13, 0.785, -0.1), 10); }
  b.add(0x9aa3a9, new THREE.SphereGeometry(0.11, 12, 8), pose(0.3, 0.75, -0.3));
  rod(b, 0x9aa3a9, 0.014, [0.38, 0.76, -0.24], [0.48, 0.84, -0.17], 6);
  for (const [i, tone] of [0x4a2a16, 0xe9d9b0, 0x86b356].entries()) { cyl(b, tone, 0.06, 0.06, 0.15, pose(-0.36 + i * 0.16, 0.715, -0.36), 10); disc(b, RED, 0.062, 0.02, -0.36 + i * 0.16, 0.8, -0.36, 10); }
  span(b, RED, [0.62, 1.12], [0, 0.32], [-0.48, -0.12], 0.03);
  span(b, WHITE, [0.61, 1.13], [0.32, 0.39], [-0.49, -0.11], 0.02);
  figure(b, { x: 0, z: -0.82, shirt: 0x5c8f7a, seat: 0.4, reach: 0.4 });
  stool(b, 0x7a4a2a, 0, -0.82);
  for (const [tx, tz, guests] of [[-0.55, 0.85, [[-1, 0, 0x3f6ea6], [0, 1, 0xf2f2ee]]], [0.72, 0.8, [[1, 0, 0xc7554a], [0, 1, null], [-1, 0, 0x2f3a4a]]]]) {
    lowTable(b, 0x2f74b8, tx, tz, 0.36);
    for (const [sx, sz, shirt] of guests) {
      const x = tx + sx * 0.5, z = tz + sz * 0.5;
      stool(b, RED, x, z);
      if (shirt !== null) figure(b, { x, z, turn: Math.atan2(-sx, -sz), shirt, seat: 0.27, reach: 0.34 });
    }
    glass(b, 0x3a2112, tx - 0.1, 0.378, tz + 0.05);
    glass(b, 0xd9b65a, tx + 0.12, 0.378, tz - 0.08);
  }
  board(b, -1.6, 0.8);
}

// Three wheels, the passenger sits in front
function cyclo(b) {
  for (const s of [-1, 1]) wheel(b, 0.34, s * 0.48, 0.5, 10);
  wheel(b, 0.34, 0, -1.0, 10);
  const frame = 0x2b6a4b;
  rod(b, frame, 0.022, [0, 0.34, -1.0], [0, 0.55, 0.05], 7);
  rod(b, frame, 0.022, [0, 0.34, -1.0], [0, 0.95, -0.82], 7);
  rod(b, frame, 0.022, [0, 0.95, -0.82], [0, 0.6, 0.0], 7);
  block(b, DARK, 0.2, 0.06, 0.28, pose(0, 0.99, -0.82), 0.025, 1);
  rod(b, INOX, 0.018, [-0.42, 1.02, -0.16], [0.42, 1.02, -0.16], 7);
  span(b, frame, [-0.38, 0.38], [0.36, 0.42], [0.05, 0.98], 0.02);
  block(b, 0xb8322b, 0.7, 0.12, 0.5, pose(0, 0.5, 0.3), 0.05, 2);
  block(b, 0xb8322b, 0.7, 0.58, 0.1, pose(0, 0.84, 0.04, -0.14), 0.05, 2);
  for (const s of [-1, 1]) { block(b, frame, 0.05, 0.3, 0.6, pose(s * 0.38, 0.62, 0.3), 0.02, 1); rod(b, INOX, 0.012, [s * 0.38, 0.75, 0.0], [s * 0.38, 1.5, 0.0], 6); }
  rod(b, INOX, 0.014, [-0.2, 0.44, -0.4], [0.2, 0.44, -0.4], 6); // pedals
  // Folding hood
  extrude(b, 0xb8322b, outline([[-0.1, 1.05], [0.02, 1.42], [0.3, 1.6], [0.72, 1.56], [0.72, 1.53], [0.31, 1.56], [0.06, 1.39], [-0.06, 1.05]]), 0.8, pose(0, 0, 0, 0, -Math.PI / 2));
  span(b, 0x9aa3a9, [-0.3, 0.3], [0.2, 0.23], [0.98, 1.2]);
  figure(b, { x: 0, z: -0.82, shirt: 0x8d9aa6, seat: 0.98, foot: 0.5, hat: true, reach: 0.62, hold: 0.94 });
}

// ---- Signs ----
// Text on boards and carts, all on one picture. place: [x, y, z, width, height, tilt] of each side it is shown on
const FRONT = [0, 2.36, 0.62, 1.5, 0.34, -0.06];
const BOARD = (x, z) => [[x, 0.47, z + 0.143, 0.56, 0.84, -0.24, 0], [x, 0.47, z - 0.143, 0.56, 0.84, 0.24, Math.PI]];
const KINDS = {
  grill:     { draw: grill, sign: ["BÁNH|TRÁNG|NƯỚNG", "#f6c445", "#a81f17"], at: BOARD(-1.3, 0.85), bulb: [-0.15, 1.95, -0.5], smoke: [[-0.28, 0.36, 0.12], [0.24, 0.36, 0.12]] },
  fishBalls: { draw: fishBalls, sign: ["CÁ VIÊN CHIÊN", "#c8281e", "#ffe27a"], at: [FRONT], bulb: [0, 1.98, 0.1], smoke: [[-0.46, 1.05, 0]] },
  salad:     { draw: ricePaperSalad, sign: ["BÁNH TRÁNG TRỘN", "#2f8a4a", "#fff6d8"], at: [[0, 1.78, 0.32, 1.36, 0.26, 0]], bulb: [0.1, 2.0, -0.42] },
  banhMi:    { draw: banhMi, sign: ["BÁNH MÌ SÀI GÒN", "#fff4d6", "#b3261e"], at: [FRONT], bulb: [0, 1.98, 0.1] },
  sugarCane: { draw: sugarCane, sign: ["NƯỚC MÍA", "#f2d23c", "#1f7a3d"], at: [FRONT], bulb: [0, 1.98, 0.1] },
  noodles:   { draw: noodleSoup, sign: ["HỦ TIẾU GÕ", "#8e1f1a", "#ffe9b0"], at: [FRONT], bulb: [0, 1.98, 0.1], smoke: [[-0.42, 1.26, 0]] },
  coffee:    { draw: coffee, sign: ["CÀ PHÊ|TRÀ ĐÁ", "#4a2c1a", "#ffe3ae"], at: BOARD(-1.6, 0.8), bulb: [-0.55, 1.95, -0.35] },
  cyclo:     { draw: cyclo },
};

function createSigns() {
  const S = 1024, [canvas, ctx] = makeCanvas(S, S), named = Object.entries(KINDS).filter(([, { sign }]) => sign), areas = {};
  const write = (text, bx, by, w, h, back, front) => {
    ctx.fillStyle = back;
    ctx.fillRect(bx, by, w, h);
    ctx.strokeStyle = ctx.fillStyle = front;
    ctx.lineWidth = 7;
    ctx.strokeRect(bx + 9, by + 9, w - 18, h - 18);
    const lines = text.split("|"), each = (h - 40) / lines.length;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    lines.forEach((line, i) => {
      ctx.font = `800 ${Math.min(each * 0.72, 150)}px "Segoe UI", Roboto, sans-serif`;
      ctx.fillText(line, bx + w / 2, by + 20 + each * (i + 0.54), w - 50);
    });
  };
  let wide = 0, tall = 0;
  for (const [name, { sign: [text, back, front], at: [[, , , w, h]] }] of named) { // tall boards side by side at the bottom, the others in two columns
    const upright = h > w, pw = upright ? 320 : 508, ph = Math.round(pw * h / w);
    const px = upright ? tall++ * 332 : (wide % 2) * 516, py = upright ? S - ph : Math.floor(wide++ / 2) * 124;
    write(text, px, py, pw, ph, back, front);
    areas[name] = [px / S, 1 - (py + ph) / S, pw / S, ph / S];
  }
  const map = finalizeTexture(canvas, { wrap: THREE.ClampToEdgeWrapping });
  const material = new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0, roughness: 0.6 });
  const geometry = (name) => {
    const [u, v, w, h] = areas[name], position = [], normal = [], uv = [];
    for (const [x, y, z, width, height, tilt, turn = 0] of KINDS[name].at) {
      const g = new THREE.PlaneGeometry(width, height).applyMatrix4(pose(x, y, z, turn ? -tilt : tilt, turn)).toNonIndexed(), t = g.attributes.uv;
      position.push(...g.attributes.position.array);
      normal.push(...g.attributes.normal.array);
      for (let i = 0; i < t.count; i++) uv.push(u + t.getX(i) * w, v + t.getY(i) * h);
    }
    return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(position, 3))
      .setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3)).setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  };
  return { material, geometry };
}

// ---- Smoke of coal, hot oil and soup ----
const PUFFS = 14;
function createSmoke(sources, clock) {
  const material = new THREE.MeshBasicMaterial({ color: 0xe6e6e4, transparent: true, opacity: 0.08, depthWrite: false }), drop = new THREE.IcosahedronGeometry(0.05, 1);
  drop.setAttribute("puff", new THREE.InstancedBufferAttribute(Float32Array.from({ length: sources.length * PUFFS }, (_, i) => (i % PUFFS) / PUFFS + Math.floor(i / PUFFS) * 0.37), 1));
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uClock = clock;
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\n attribute float puff; uniform float uClock;").replace("#include <begin_vertex>", `
      float k = fract(uClock * 0.3 + puff), wide = sin(k * 3.14159);
      vec3 transformed = position * (0.5 + 3.4 * k) * smoothstep(0.0, 0.12, k) * (1.0 - smoothstep(0.65, 1.0, k))
        + vec3(0.16 * sin(k * 5.0 + puff * 9.0) * k + 0.2 * k * k, 1.15 * k, 0.1 * cos(k * 4.0 + puff * 7.0) * k);`);
  };
  const mesh = new THREE.InstancedMesh(drop, material, sources.length * PUFFS), at = new THREE.Matrix4();
  sources.forEach(([x, y, z], i) => { for (let k = 0; k < PUFFS; k++) mesh.setMatrixAt(i * PUFFS + k, at.makeScale(STREET, STREET, STREET).setPosition(x, y, z)); });
  mesh.frustumCulled = false;
  return mesh;
}

// spots: { grill: [[x, y, z, turn], ...], ... } with the front turned towards sin(turn), cos(turn).
// kit: createStreetKit(), which knows how to draw many of one kind and how to light a lamp
export function createVendors(kit, spots) {
  const group = new THREE.Group(), signs = createSigns(), clock = { value: 0 }, smoking = [];
  const material = paintedMaterial({ roughness: 0.62, metalness: 0.12, emissive: 0xffc080 }); // glows a little in the light of the bulb
  for (const [name, places] of Object.entries(spots)) {
    const { draw, sign, bulb, smoke = [] } = KINDS[name], all = places.map((place) => [...place, STREET]);
    const stalls = kit.many(painted(draw), all, material);
    group.add(stalls);
    if (sign) group.add(kit.follow(stalls, signs.geometry(name), signs.material));
    if (bulb) group.add(...kit.light(stalls, painted((b) => ball(b, 0xffffff, 0.055, ...bulb, 8)), 7, bulb[2] + 0.4));
    for (const [x, y, z, turn] of places) for (const [sx, sy, sz] of smoke) {
      const c = Math.cos(turn) * STREET, s = Math.sin(turn) * STREET;
      smoking.push([x + sx * c + sz * s, y + sy * STREET, z - sx * s + sz * c]);
    }
  }
  const smoke = createSmoke(smoking, clock);
  group.add(smoke);
  return {
    group,
    setMood(mood) {
      signs.material.emissiveIntensity = Math.min(0.75, mood.lampIntensity * 0.34);
      material.emissiveIntensity = Math.min(0.3, mood.lampIntensity * 0.13);
      smoke.material.color.setScalar(mood.lampIntensity ? 0.4 : 0.85);
    },
    update(time) { clock.value = time; },
  };
}

// What a hawker carries on top of a person of street.js: the hat, and a pole over the shoulder with two baskets
export function hawkerLoad(b) {
  nonLa(b, 0, 1.79, 0);
  const n = 8, dip = (t) => 1.47 - 0.12 * (2 * t - 1) ** 2;
  for (let k = 0; k < n; k++) rod(b, 0xb98a4a, 0.018, [0.17, dip(k / n), -0.95 + 1.9 * k / n], [0.17, dip((k + 1) / n), -0.95 + 1.9 * (k + 1) / n], 6);
  for (const s of [-1, 1]) {
    const z = s * 0.9;
    for (let k = 0; k < 4; k++) { const a = (k + 0.5) * Math.PI / 2; rod(b, 0xd9bd86, 0.006, [0.17, 1.36, z], [0.17 + Math.cos(a) * 0.24, 0.52, z + Math.sin(a) * 0.24], 4); }
    cyl(b, 0xc79a56, 0.19, 0.28, 0.16, pose(0.17, 0.46, z), 14);
    const fruit = s > 0 ? [0xe8912d, 0xf1c232] : [0x86b356, 0xd23a2e];
    for (let k = 0; k < 12; k++) { const a = k * 2.4, d = 0.21 * Math.sqrt((k + 0.5) / 12); ball(b, fruit[k % 2], 0.055, 0.17 + Math.cos(a) * d, 0.57 + 0.05 * (1 - d / 0.21), z + Math.sin(a) * d, 7); }
  }
}
