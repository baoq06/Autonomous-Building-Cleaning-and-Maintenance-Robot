// The ramps beside B1-B3 on which cars get from one basement to the next. gate.js uses the same ramp at street level.
// A ramp is drawn in metres. It starts at z = 0, runs towards -Z and ends in a tunnel, and cars keep to the right.

import * as THREE from "three";
import { Batch } from "../../js/batch.js";
import { post, rod } from "../../models/js/office3d.js";
import { block, extrude, flat, outline, pose, side, sign, span, within } from "../../models/js/shapes.js";
import { TOWN } from "../../models/js/town3d.js";
import { floorCode } from "./config.js";
import { movingModel } from "./furniture.js";
import { RX, RZ } from "./grid.js";
import { mergeParts, partsOf } from "./merge.js";

const SLOPE = 0.2, EASE = 1.6; // how steep, and how long the bend at the foot is
const CLEAR = 2.5; // height of the tunnel
export const WALL = 0.3; // thickness of the walls

// Height gained or lost after d metres
export const rise = (d) => (d <= 0 ? 0 : d < EASE ? SLOPE * d * d / (2 * EASE) : SLOPE * (d - EASE / 2));

// ---- Drawing ----
// Bar from x0 to x1 that follows the ramp from d0 to d1, between the heights low(d) and high(d)
function strip(b, mat, [x0, x1], [d0, d1], low, high) {
  const n = Math.max(1, Math.ceil((d1 - d0) / 0.5)), top = [], bottom = [];
  for (let i = 0; i <= n; i++) {
    const d = d0 + (d1 - d0) * i / n;
    top.push([-d, high(d)]);
    bottom.unshift([-d, low(d)]);
  }
  extrude(b, mat, outline([...top, ...bottom]), x1 - x0, side((x0 + x1) / 2));
}

// Asphalt with its markings. paint(ctx, arrow) draws in metres, seen from above with x to the right and z down.
const PIXELS = 56;
export function asphalt([x0, x1], [z0, z1], height, paint, shape = null) {
  const w = x1 - x0, d = z1 - z0, canvas = document.createElement("canvas");
  canvas.width = Math.round(w * PIXELS);
  canvas.height = Math.round(d * PIXELS);
  const ctx = canvas.getContext("2d");
  ctx.scale(canvas.width / w, canvas.height / d);
  ctx.translate(-x0, -z0);
  ctx.fillStyle = "#4d5259";
  ctx.fillRect(x0, z0, w, d);
  paint(ctx, (x, z, dx, dz) => { // white arrow around (x, z), pointing to (dx, dz)
    ctx.fillStyle = "#eef0f1";
    ctx.beginPath();
    [[-0.9, 0.09], [0.1, 0.09], [0.1, 0.34], [0.9, 0], [0.1, -0.34], [0.1, -0.09], [-0.9, -0.09]].forEach(([a, c]) => ctx.lineTo(x + a * dx - c * dz, z + a * dz + c * dx));
    ctx.fill();
  });
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const geometry = shape ? new THREE.ShapeGeometry(shape) : new THREE.PlaneGeometry(w, d, 1, Math.ceil(d / 0.5)).translate((x0 + x1) / 2, -(z0 + z1) / 2, 0);
  geometry.rotateX(-Math.PI / 2);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), z = position.getZ(i);
    position.setY(i, height(z));
    uv.setXY(i, (x - x0) / w, (z1 - z) / d);
  }
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map, roughness: 0.88, metalness: 0.02 }));
  mesh.receiveShadow = true;
  return mesh;
}

export function line(ctx, color, width, dash, ...points) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  for (const [x, z] of points) ctx.lineTo(x, z);
  ctx.stroke();
}
const YELLOW = "#f0bf2c", WHITE = "#e6e8ea";

// A ramp of two lanes, `width` between its walls and `length` up to the tunnel. way: 1 goes up, -1 goes down.
// parapet: height of the walls above the ground and the ramp. hood: how far the tunnel can be seen from above, the rest
// is under the ground. head: height of the beam over the tunnel, the place for a sign.
// Returns the asphalt and the position of the middle of that beam.
export function drawRamp(b, { way, width, length, tunnel, hood = tunnel, parapet = 0.55, head = 0.85 }) {
  const w = width / 2, end = length + tunnel, y = (d) => way * rise(d), foot = (d) => Math.min(-0.5, y(d) - 0.4);
  const mouth = y(length) + CLEAR, top = mouth + head;
  strip(b, "m3Concrete", [-w, w], [0, end], foot, (d) => y(d) - 0.01);
  for (const s of [-1, 1]) {
    const xs = s < 0 ? [-w - WALL, -w] : [w, w + WALL], cap = [xs[0] - 0.03, xs[1] + 0.03], edge = (d) => Math.max(0, y(d)) + parapet;
    strip(b, "m3Concrete", xs, [0, length], foot, edge);
    strip(b, "m3SteelLight", cap, [0, length], edge, (d) => edge(d) + 0.06);
    span(b, "m3Concrete", xs, [foot(length) - 0.4, top], [-length - hood, -length]);
    if (hood < tunnel) span(b, "m3Hollow", xs, [foot(end) - 0.4, -0.1], [-end, -length - hood]);
    // Kerb in black and yellow
    for (let k = 0; k * 0.6 < length - 0.1; k++) {
      strip(b, k % 2 ? "m3Rubber" : "m3Caution", s < 0 ? [-w, -w + 0.14] : [w - 0.14, w], [k * 0.6, Math.min(length, k * 0.6 + 0.6)], (d) => y(d) - 0.02, (d) => y(d) + 0.17);
    }
  }
  // Beam over the mouth with the bar that stops high cars, light under it, darkness at the end
  span(b, "m3Concrete", [-w, w], [mouth, top], [-length - hood, -length]);
  span(b, "m3SteelLight", [-w - WALL - 0.04, w + WALL + 0.04], [top, top + 0.07], [-length - hood - 0.04, -length + 0.04]);
  for (let k = 0, n = Math.round(width / 0.4); k < n; k++) {
    span(b, k % 2 ? "m3Rubber" : "m3Caution", [-w + k * width / n, -w + (k + 1) * width / n], [mouth - 0.02, mouth + 0.16], [-length, -length + 0.05]);
  }
  for (const x of [-w * 0.5, w * 0.5]) span(b, "m3LightWarm", [x - 0.45, x + 0.45], [mouth - 0.06, mouth], [-length - 0.7, -length - 0.5]);
  span(b, "m3Hollow", [-w, w], [y(end) - 0.4, mouth], [-end - 0.05, -end]);

  const road = asphalt([-w, w], [-end, 0], (z) => y(-z), (ctx, arrow) => {
    for (let z = -end; z < 0.8; z += 0.24) line(ctx, "rgba(0, 0, 0, 0.24)", 0.045, [], [-w, z], [0, z - 0.8], [w, z]); // grooves for grip
    line(ctx, YELLOW, 0.1, [0.9, 0.6], [0, 0], [0, -end]);
    for (let z = -2.6; z > -length + 1; z -= 4.2) { arrow(w / 2, z, 0, -1); arrow(-w / 2, z, 0, 1); }
  });
  return { road, beam: [0, mouth + 0.16 + (head - 0.16) / 2, -length + 0.02] };
}

// ---- Beside the car park ----
// A landing at the east side of the floor. The inner ramp goes up from it, the outer one down to the next basement.
const BACK = 0.35, FRONT = 4.75; // of the landing
const UP = 18.1, DOWN = 22, WIDTH = 3.6, LENGTH = 8.2, TUNNEL = 3.2; // middle of the ramps
const EAST = DOWN + WIDTH / 2, SHARED = UP + WIDTH / 2; // inner side of the walls at the end of the landing with both ramps, with one

// What a car does that is on its way further down: out of the upper tunnel, round on the landing, into the lower one
const LANE = 0.9, TURN = (DOWN - UP) / 2 + LANE, BEND = 0.6, HIDDEN = LENGTH + 1.65, STRAIGHT = HIDDEN + BEND - BACK;
const TRIP = 2 * STRAIGHT + Math.PI * TURN, PACE = 2.7, PAUSE = 5;
function onTheWay(s) {
  const angle = Math.min(Math.max((s - STRAIGHT) / TURN, 0), Math.PI), rest = s < STRAIGHT ? STRAIGHT - s : Math.max(0, s - STRAIGHT - Math.PI * TURN);
  const z = BEND - rest + Math.sin(angle) * TURN;
  return [(UP + DOWN) / 2 - Math.cos(angle) * TURN, (s < TRIP / 2 ? 1 : -1) * rise(BACK - z), z];
}

function createBoard(width, height) {
  const canvas = document.createElement("canvas"), H = 128, W = Math.round(H * width / height);
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d"), map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return {
    mesh: new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map })),
    write(text, up) {
      ctx.fillStyle = "#15508f";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 6;
      ctx.strokeRect(9, 9, W - 18, H - 18);
      ctx.save(); // arrow
      ctx.translate(72, H / 2);
      if (!up) ctx.rotate(Math.PI);
      ctx.beginPath();
      for (const [x, y] of [[0, -38], [34, 0], [12, 0], [12, 38], [-12, 38], [-12, 0], [-34, 0]]) ctx.lineTo(x, y);
      ctx.fill();
      ctx.restore();
      ctx.font = '800 66px "Segoe UI", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, (W + 100) / 2, H * 0.53, W - 150);
      map.needsUpdate = true;
    },
  };
}

export function createCarRamps() {
  const group = new THREE.Group(), below = new THREE.Group(), bottom = new THREE.Group(); // below: only with a basement under it
  group.add(below, bottom);
  const finish = (to, draw, ...others) => {
    const b = new Batch();
    draw(b);
    to.add(...mergeParts(partsOf(b.build()), { photos: true }), ...others);
  };
  const edgeOfFloor = (z) => RX * Math.sqrt(1 - (z / RZ) ** 2);

  // The landing starts where the floor ends
  const landing = (x0, x1) => {
    const near = Array.from({ length: 13 }, (_, i) => { const z = FRONT + (BACK - FRONT) * i / 12; return [x0 ?? edgeOfFloor(z), -z]; });
    return outline([...near, [x1, -BACK], [x1, -FRONT]]);
  };
  const parapet = (b, x0, x1) => {
    span(b, "m3Concrete", [x0, x1], [-0.5, 0.55], [FRONT, FRONT + WALL]);
    span(b, "m3SteelLight", [x0, x1], [0.55, 0.61], [FRONT - 0.03, FRONT + WALL + 0.03]);
  };
  const boards = {};
  const ramp = (b, to, name, x, way) => within(b, pose(x, 0, BACK), () => {
    const { road, beam } = drawRamp(b, { way, width: WIDTH, length: LENGTH, tunnel: TUNNEL });
    const board = boards[name] = createBoard(WIDTH, 0.66);
    board.mesh.position.set(...beam);
    for (const mesh of [road, board.mesh]) to.add(mesh.translateX(x).translateZ(BACK));
  });

  finish(group, (b) => {
    extrude(b, "m3Concrete", landing(null, SHARED), 0.5, flat(-0.252));
    parapet(b, edgeOfFloor(FRONT) + 0.1, SHARED + WALL);
    ramp(b, group, "up", UP, 1);
    // Barrier between the floor and the ramps
    const x = 16.05;
    span(b, "m3Caution", [x - 0.17, x + 0.17], [0, 1.05], [FRONT - 0.42, FRONT - 0.08], 0.03);
    span(b, "m3SlateDark", [x - 0.19, x + 0.19], [1.05, 1.1], [FRONT - 0.44, FRONT - 0.06], 0.01);
    for (let k = 0; k < 8; k++) span(b, k % 2 ? "m3Red" : "m3White", [x - 0.03, x + 0.03], [0.86, 0.96], [FRONT - 0.42 - (k + 1) * 0.46, FRONT - 0.42 - k * 0.46]);
    post(b, "m3SteelDark", 0.04, x, FRONT - 0.42 - 3.62, 0, 0.86);
  }, asphalt([13, SHARED], [BACK, FRONT], () => 0.003, (ctx, arrow) => {
    const mid = (BACK + FRONT) / 2;
    line(ctx, YELLOW, 0.1, [0.9, 0.6], [13, mid], [16.6, mid]);
    line(ctx, WHITE, 0.16, [], [16.45, mid], [16.45, FRONT]);
    arrow(17.7, (mid + FRONT) / 2, 1, 0);
    arrow(17.7, (mid + BACK) / 2, -1, 0);
  }, landing(null, SHARED)));

  finish(below, (b) => {
    extrude(b, "m3Concrete", landing(SHARED, EAST), 0.5, flat(-0.252));
    parapet(b, SHARED + WALL, EAST + WALL);
    span(b, "m3Concrete", [EAST, EAST + WALL], [-0.5, 0.55], [BACK, FRONT]);
    span(b, "m3SteelLight", [EAST - 0.03, EAST + WALL + 0.03], [0.55, 0.61], [BACK, FRONT + WALL + 0.03]);
    ramp(b, below, "down", DOWN, -1);
    // Mirror for the bend
    const at = [EAST - 0.1, FRONT - 0.1];
    post(b, "m3SteelLight", 0.035, ...at, 0, 2.3);
    within(b, pose(at[0] - 0.05, 2.2, at[1] - 0.05, 0.15, -2.4), () => {
      b.add("m3Orange", new THREE.CylinderGeometry(0.4, 0.4, 0.06, 32).rotateX(Math.PI / 2), pose(0, 0, 0));
      b.add("m3Inox", new THREE.SphereGeometry(0.62, 24, 8, 0, Math.PI * 2, 0, 0.6).rotateX(Math.PI / 2), pose(0, 0, -0.47));
    });
  }, asphalt([SHARED, EAST], [BACK, FRONT], () => 0.003, (ctx, arrow) => arrow(21.4, (BACK + 3 * FRONT) / 4, 1, 0)));

  finish(bottom, (b) => {
    span(b, "m3Concrete", [SHARED, SHARED + WALL], [-0.5, 0.55], [BACK, FRONT]);
    span(b, "m3SteelLight", [SHARED - 0.03, SHARED + WALL + 0.03], [0.55, 0.61], [BACK, FRONT + WALL + 0.03]);
  });

  const cars = [0xb3372f, 0xe2e8f0, 0x24466e, 0x5b6470].map((color) => {
    const car = movingModel(TOWN.car, color);
    car.rotation.order = "YXZ";
    car.visible = false;
    below.add(car);
    return car;
  });
  let trip = 0, way = STRAIGHT * 0.45; // the first one is already in sight

  return {
    group,
    labels(id) {
      const up = { text: id === -1 ? "Dốc lên mặt đất" : `Dốc lên ${floorCode(id + 1)}`, pos: [UP, 5.6, -9.6] };
      return id === -3 ? [up] : [up, { text: `Dốc xuống ${floorCode(id - 1)}`, pos: [DOWN, 2.8, -9.6] }];
    },
    setFloor(id) {
      boards.up.write(id === -1 ? "LÊN MẶT ĐẤT" : `LÊN ${floorCode(id + 1)}`, true);
      boards.down.write(`XUỐNG ${floorCode(id - 1)}`, false);
      below.visible = id > -3;
      bottom.visible = !below.visible;
    },
    update(dt) {
      way += dt * PACE;
      if (way > TRIP + PACE * PAUSE) { way = 0; trip = (trip + 1) % cars.length; }
      cars.forEach((car, i) => { car.visible = i === trip && way < TRIP; });
      if (way >= TRIP) return;
      const [x, y, z] = onTheWay(way), a = onTheWay(way - 0.9), c = onTheWay(way + 0.9), dx = c[0] - a[0], dz = c[2] - a[2];
      cars[trip].position.set(x, y + 0.01, z);
      cars[trip].rotation.set(-Math.atan2(c[1] - a[1], Math.hypot(dx, dz)), Math.atan2(dx, dz), 0);
    },
  };
}
