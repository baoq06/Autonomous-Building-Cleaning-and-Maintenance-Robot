// The Bitexco tower from outside: curved glass body, slabs and mullions as real geometry, slanted crown, entrance,
// and the landing pad of T52 with the same pad, helicopter, windsock and flag as on that floor.
// One storey is one unit, floor n spans y = n - 1 .. n.

import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { Batch } from "../../js/batch.js";
import { cyl, post, rod } from "../../models/js/office3d.js";
import { block, extrude, outline, pose, sign, span } from "../../models/js/shapes.js";
import { PARTS, ROTOR_AT, SKY } from "../../models/js/sky3d.js";
import { FLOORS, HELIPAD_Y, TOWER_HEIGHT } from "./config.js";
import { mkFlag } from "./furniture.js";
import { createBitexcoFacadeTextures, createLedTexture, FACADE_COLUMNS } from "./textures.js";

const AROUND = FACADE_COLUMNS * 2; // steps around the body
const PAD_SCALE = 0.6;             // of the models of T52, which are in metres

// ---- Shape of the body ----
function profile(t) {
  const env = t < 0.24
    ? 0.88 + 0.14 * Math.sin(t / 0.24 * Math.PI * 0.5)
    : 1.02 * (1.0 - 0.62 * Math.pow((t - 0.24) / 0.76, 1.38));
  return {
    rx: 8.4 * env,
    rz: 4.55 * (0.94 + 0.08 * Math.sin(t * Math.PI)) * Math.pow(env, 0.96),
    cx: -2.8 * Math.pow(t, 1.65),
  };
}

// The top is cut at a slant: height (0..1) of the edge of the crown, lowest on the side of the landing pad
const crownAt = (theta) => 1 - 6.4 / TOWER_HEIGHT * Math.pow((Math.cos(theta) + 1) / 2, 1.25);

function surface(t, theta) {
  const { rx, rz, cx } = profile(t), ct = Math.cos(theta), st = Math.sin(theta);
  let x = cx + ct * rx * (1.0 + 0.10 * ct ** 4);
  if (ct > 0.35 && t > 0.56 && t < 0.75) { // hollow around the landing pad
    const k = Math.min(1, (ct - 0.35) / 0.45);
    x -= 0.75 * Math.sin((t - 0.56) / 0.19 * Math.PI) ** 2 * k * k * (3 - 2 * k);
  }
  return new THREE.Vector3(x, t * TOWER_HEIGHT, st * rz * (1.0 - 0.05 * ct * ct));
}

// Unit vector pointing away from the body, horizontal
function outward(t, theta) {
  const d = surface(t, theta + 0.004).sub(surface(t, theta - 0.004));
  return new THREE.Vector3(d.z, 0, -d.x).normalize();
}

// Closed line around the body at height t, `grow` in front of the glass, never above the crown
function contour(t, grow, steps = AROUND) {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const theta = i / steps * Math.PI * 2, at = Math.min(t, crownAt(theta));
    return surface(at, theta).addScaledVector(outward(at, theta), grow);
  });
}

function createBody() {
  const rows = TOWER_HEIGHT * 2, position = [], uv = [], index = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= AROUND; i++) {
    const theta = i / AROUND * Math.PI * 2, t = j / rows * crownAt(theta), p = surface(t, theta);
    position.push(p.x, p.y, p.z);
    uv.push(i / AROUND, t);
    if (j < rows && i < AROUND) {
      const a = j * (AROUND + 1) + i, c = a + AROUND + 1;
      index.push(a, c, a + 1, a + 1, c, c + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const normal = geometry.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let j = 0; j <= rows; j++) { // the first and the last column are the same line
    const i = j * (AROUND + 1), k = i + AROUND;
    a.fromBufferAttribute(normal, i).add(b.fromBufferAttribute(normal, k)).normalize();
    normal.setXYZ(i, a.x, a.y, a.z);
    normal.setXYZ(k, a.x, a.y, a.z);
  }
  return geometry;
}

// Collects quads with their own normals and colour into one mesh
class Strips {
  constructor() { this.position = []; this.normal = []; this.color = []; }
  quad(a, b, c, d, na, nb, color) { // a-b below, d-c above; na at a and d, nb at b and c
    for (const [p, n] of [[a, na], [b, nb], [c, nb], [a, na], [c, nb], [d, na]]) {
      this.position.push(p.x, p.y, p.z);
      this.normal.push(n.x, n.y, n.z);
      this.color.push(color.r, color.g, color.b);
    }
  }
  build(material) {
    const g = new THREE.BufferGeometry();
    for (const name of ["position", "normal", "color"]) g.setAttribute(name, new THREE.Float32BufferAttribute(this[name], 3));
    return new THREE.Mesh(g, material);
  }
}

const UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0);

// Band around the body from y0 to y1, standing `out` in front of the glass
function addBand(strips, y0, y1, out, color) {
  const t = (y0 + y1) / 2 / TOWER_HEIGHT, inner = contour(t, -0.04), outer = contour(t, out);
  const at = (p, y) => new THREE.Vector3(p.x, y, p.z);
  for (let i = 0; i < AROUND; i++) {
    const theta0 = i / AROUND * Math.PI * 2, theta1 = (i + 1) / AROUND * Math.PI * 2;
    if (y1 > Math.min(crownAt(theta0), crownAt(theta1)) * TOWER_HEIGHT) continue;
    const n0 = outward(t, theta0), n1 = outward(t, theta1);
    strips.quad(at(outer[i + 1], y0), at(outer[i], y0), at(outer[i], y1), at(outer[i + 1], y1), n1, n0, color);
    strips.quad(at(outer[i + 1], y1), at(outer[i], y1), at(inner[i], y1), at(inner[i + 1], y1), UP, UP, color);
    strips.quad(at(inner[i + 1], y0), at(inner[i], y0), at(outer[i], y0), at(outer[i + 1], y0), DOWN, DOWN, color);
  }
}

// Fin running up the body at the joint between two columns of panes
function addMullion(strips, column, width, out, color) {
  const theta = column / FACADE_COLUMNS * Math.PI * 2, top = crownAt(theta), steps = 48, rows = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps * top, p = surface(t, theta), n = outward(t, theta), side = new THREE.Vector3(-n.z, 0, n.x);
    const corner = (s, d) => p.clone().addScaledVector(side, s * width / 2).addScaledVector(n, d);
    rows.push({ n, side, back: side.clone().negate(), li: corner(-1, -0.04), lo: corner(-1, out), ro: corner(1, out), ri: corner(1, -0.04) });
  }
  for (let i = 0; i < steps; i++) {
    const a = rows[i], b = rows[i + 1];
    strips.quad(a.ro, a.lo, b.lo, b.ro, a.n, a.n, color);
    strips.quad(a.lo, a.li, b.li, b.lo, a.back, a.back, color);
    strips.quad(a.ri, a.ro, b.ro, b.ri, a.side, a.side, color);
  }
}

function createFrame(material) {
  const strips = new Strips(), slab = new THREE.Color(0x8996a3), fin = new THREE.Color(0xaab6c1), ridge = new THREE.Color(0xd3dbe2);
  for (let floor = 1; floor < TOWER_HEIGHT; floor++) addBand(strips, floor - 0.12, floor + 0.1, 0.07, slab);
  const ridges = [0, 7, 25, 32, 39, 57];
  for (let c = 0; c < FACADE_COLUMNS; c++) {
    if (ridges.includes(c)) addMullion(strips, c, 0.2, 0.2, ridge);
    else addMullion(strips, c, 0.055, 0.1, fin);
  }
  // Skydeck, T49
  for (const y of [48, 49]) addBand(strips, y - 0.13, y + 0.11, 0.2, ridge);

  // Crown: rim, inner wall
  const rimTop = [], rimIn = [], low = [];
  for (let i = 0; i <= AROUND; i++) {
    const theta = i / AROUND * Math.PI * 2, t = crownAt(theta), p = surface(t, theta), n = outward(t, theta);
    rimTop.push(p.clone().addScaledVector(n, 0.12));
    rimIn.push(p.clone().addScaledVector(n, -0.24));
    low.push(rimIn[i].clone().setY(p.y - 1.5));
  }
  const drop = new THREE.Vector3(0, -0.3, 0);
  for (let i = 0; i < AROUND; i++) {
    const theta = (i + 0.5) / AROUND * Math.PI * 2, n = outward(0.95, theta), back = n.clone().negate();
    strips.quad(rimTop[i + 1], rimTop[i], rimIn[i], rimIn[i + 1], UP, UP, ridge);
    strips.quad(rimTop[i + 1].clone().add(drop), rimTop[i].clone().add(drop), rimTop[i], rimTop[i + 1], n, n, ridge);
    strips.quad(low[i], low[i + 1], rimIn[i + 1], rimIn[i], back, back, slab);
  }
  const mesh = strips.build(material);
  mesh.receiveShadow = true;
  return { mesh, rim: rimTop, low };
}

// ---- LED board around the body, HCM-UTE runs over it ----
const BOARD = { y0: 28.1, y1: 33, out: 0.42, rows: 32, copies: 2, speed: 18 }; // copies of the text around the tower, lamps per second
function createBoard(metal) {
  const { y0, y1, out, rows, copies, speed } = BOARD, low = contour(y0 / TOWER_HEIGHT, out), high = contour(y1 / TOWER_HEIGHT, out);
  const along = [0]; // way around the tower, so that all letters are equally wide
  for (let i = 0; i < AROUND; i++) along.push(along[i] + (low[i].distanceTo(low[i + 1]) + high[i].distanceTo(high[i + 1])) / 2);
  const columns = Math.round(along[AROUND] / copies / (y1 - y0) * rows), position = [], uv = [], index = [];
  for (let i = 0; i <= AROUND; i++) {
    const u = -along[i] / along[AROUND] * copies; // theta runs from right to left for somebody who looks at the tower
    position.push(...low[i].toArray(), ...high[i].toArray());
    uv.push(u, 0, u, 1);
    if (i < AROUND) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const geometry = new THREE.BufferGeometry().setIndex(index);
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const map = createLedTexture("HCM-UTE", columns, rows), lamps = new THREE.MeshBasicMaterial({ map });

  const strips = new Strips(), housing = new THREE.Color(0x30363d);
  for (const y of [y0, y1]) addBand(strips, y - 0.16, y + 0.16, out + 0.12, housing);
  return {
    group: new THREE.Group().add(new THREE.Mesh(geometry, lamps), strips.build(metal)),
    setMood(mood) { lamps.color.setScalar(mood.led); },
    update(time) { map.offset.x = Math.floor(time * speed) % columns / columns; }, // from lamp to lamp
  };
}

// ---- The parts around the body ----
const material = (color, roughness, metalness, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

// Draws with a Batch as usual, then puts the meshes at a place in the scene
function drawn(draw, matrix = null) {
  const batch = new Batch();
  draw(batch);
  const group = batch.build();
  if (matrix) group.applyMatrix4(matrix);
  return group;
}

function createRoof(low) {
  const middle = low.slice(0, -1).reduce((sum, p) => sum.add(p), new THREE.Vector3()).divideScalar(low.length - 1);
  const position = [], group = new THREE.Group();
  for (let i = 0; i < low.length - 1; i++) position.push(middle.x, middle.y, middle.z, ...low[i + 1].toArray(), ...low[i].toArray());
  const deck = mergeVertices(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(position, 3)));
  deck.computeVertexNormals();
  const roof = new THREE.Mesh(deck, material(0x9a9c9c, 0.95, 0));
  roof.receiveShadow = true;
  const height = (x) => { // of the slanted deck
    const [a, b] = [low[AROUND / 2], low[0]], k = (x - a.x) / (b.x - a.x);
    return a.y + (b.y - a.y) * k ** 1.6;
  };
  group.add(roof, drawn((b) => {
    for (const [x, z, w, h, d] of [[-4.6, 0, 1.5, 0.9, 1.3], [-3.0, 0.75, 1.0, 0.7, 0.8], [-3.0, -0.7, 1.0, 0.7, 0.8], [-1.4, 0, 1.4, 0.8, 1.5]]) {
      const y = height(x + w / 2) - 0.25;
      block(b, "m3SteelLight", w, h + 0.4, d, pose(x, y + h / 2, z), 0.04, 1);
      cyl(b, "m3SlateDark", Math.min(w, d) * 0.32, Math.min(w, d) * 0.32, 0.06, pose(x, y + h + 0.22, z), 18);
    }
    // Lightning rod at the tip
    const tip = low[AROUND / 2];
    rod(b, "m3Brushed", 0.05, [tip.x + 0.1, tip.y, 0], [tip.x + 0.1, tip.y + 3.6, 0], 8);
  }));
  return group;
}

function createEntrance(glow) {
  const lit = new THREE.Group(), front = surface(0, 0).x;
  const parts = drawn((b) => {
    // Steps following the glass
    for (const [grow, top] of [[1.15, 0.2], [0.75, 0.3], [0.35, 0.4]]) {
      const ring = contour(0, grow, 64).map((p) => new THREE.Vector2(p.x, -p.z));
      extrude(b, grow > 1 ? "m3Concrete" : "m3SteelLight", new THREE.Shape(ring.slice(0, -1)), top, pose(0, top / 2, 0, -Math.PI / 2));
    }
    span(b, "m3Concrete", [front, front + 3.9], [0, 0.2], [-2.9, 2.9]);
    span(b, "m3SteelLight", [front, front + 3.5], [0.2, 0.3], [-2.6, 2.6]);
    // Portal with a revolving door between two sliding doors
    for (const z of [-2, 2]) span(b, "m3SlateDark", [front - 0.7, front + 0.32], [0.3, 1.72], [z - 0.09, z + 0.09]);
    span(b, "m3SlateDark", [front - 0.7, front + 0.32], [1.6, 1.76], [-2.09, 2.09]);
    for (const z of [-1.32, -0.62, 0.62, 1.32]) span(b, "m3Brushed", [front + 0.18, front + 0.24], [0.3, 1.6], [z - 0.022, z + 0.022]);
    span(b, "m3Brushed", [front + 0.17, front + 0.25], [1.16, 1.22], [-1.95, 1.95]);
    cyl(b, "m3SlateDark", 0.6, 0.6, 0.12, pose(front + 0.3, 1.24, 0), 32);
    cyl(b, "m3Pane", 0.56, 0.56, 0.88, pose(front + 0.3, 0.74, 0), 32);
    span(b, "m3Brushed", [front + 0.27, front + 0.33], [0.3, 1.18], [-0.03, 0.03]);
    for (const a of [0.4, 0.4 + Math.PI / 2]) block(b, "m3Pane", 1.06, 0.86, 0.012, pose(front + 0.3, 0.74, 0, 0, a), 0);
    // Canopy on two columns
    const roof = outline([[-0.4, -3.1], [3.4, -3.1, 0.5], [3.9, 0, 6], [3.4, 3.1, 0.5], [-0.4, 3.1]]);
    extrude(b, "m3SteelDark", roof, 0.16, pose(front, 1.96, 0, -Math.PI / 2), 0.03, 10);
    extrude(b, "m3White", roof, 0.04, pose(front - 0.12, 1.86, 0, -Math.PI / 2), 0, 10);
    for (const z of [-2.35, 2.35]) {
      post(b, "m3Brushed", 0.075, front + 2.9, z, 0.3, 1.86, 18);
      cyl(b, "m3SteelDark", 0.14, 0.12, 0.08, pose(front + 2.9, 0.34, z), 18);
      rod(b, "m3Brushed", 0.025, [front + 2.6, 2.02, z * 0.7], [front - 0.3, 3.3, z * 0.6], 8);
    }
    for (const x of [0.9, 1.8, 2.7]) for (const z of [-1.6, 0, 1.6]) cyl(b, "m3LightWarm", 0.075, 0.075, 0.012, pose(front + x, 1.834, z), 14);
    sign(b, "BITEXCO FINANCIAL TOWER", 3.6, 0.3, pose(front + 3.62, 2.24, 0, 0, Math.PI / 2), { bg: null, fg: "#f6f1e4", glow: 0.9 });
    span(b, "m3Brushed", [front + 3.54, front + 3.58], [2.02, 2.08], [-1.8, 1.8]);
  });
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.32, 3.9).translate(front + 0.12, 0.95, 0), glow);
  return lit.add(parts, glass);
}

function createLandingPad() {
  const group = new THREE.Group(), deckY = HELIPAD_Y + 0.25, wall = surface(HELIPAD_Y / TOWER_HEIGHT, 0).x, x = wall + 7.2 * PAD_SCALE - 0.1;
  const scaled = (dy, turn = 0, dx = 0, dz = 0) => new THREE.Matrix4().compose(
    new THREE.Vector3(x + dx, deckY + dy, dz), new THREE.Quaternion().setFromAxisAngle(UP, turn), new THREE.Vector3().setScalar(PAD_SCALE));
  group.add(drawn(SKY.helipad, scaled(-0.7 * PAD_SCALE, Math.PI / 2)));
  const heading = THREE.MathUtils.degToRad(-70);
  group.add(drawn(SKY.helicopter, scaled(0.01, heading)), drawn(SKY.windsock, scaled(0.01, 0, -2.2, -2.75)));
  const rotor = drawn(PARTS.helicopter_rotor);
  rotor.scale.setScalar(PAD_SCALE);
  rotor.position.set(x + Math.sin(heading) * ROTOR_AT[2] * PAD_SCALE, deckY + ROTOR_AT[1] * PAD_SCALE, Math.cos(heading) * ROTOR_AT[2] * PAD_SCALE);
  group.add(rotor);
  const flag = mkFlag();
  flag.group.scale.setScalar(PAD_SCALE);
  flag.group.position.set(x + 7.05 * PAD_SCALE, deckY - 0.12, 0);
  group.add(flag.group);

  group.add(drawn((b) => {
    // Deck between the tower and the pad
    span(b, "m3Slate", [wall - 1.6, x - 2], [deckY - 0.42, deckY - 0.012], [-1.9, 1.9]);
    // Underside, and two arms that grow out of the facade
    cyl(b, "m3SteelLight", 1.5, 3.72, 0.62, pose(x, deckY - 0.7, 0), 56);
    const low = surface((HELIPAD_Y - 6.4) / TOWER_HEIGHT, 0).x;
    const arm = new THREE.Shape();
    arm.moveTo(low - 0.9, HELIPAD_Y - 6.6);
    arm.quadraticCurveTo(wall + 0.35, HELIPAD_Y - 2.1, x + 2.3, deckY - 0.62);
    arm.lineTo(x + 2.3, deckY - 0.42);
    arm.lineTo(wall - 1.2, deckY - 0.42);
    arm.lineTo(low - 1.2, HELIPAD_Y - 5.2);
    for (const z of [-1.55, 1.55]) extrude(b, "m3SteelLight", arm, 0.26, pose(0, 0, z), 0.04, 24);
    for (const [k, y] of [[0.35, 2.15], [1.4, 1.35], [2.5, 0.92]]) rod(b, "m3SteelDark", 0.07, [wall + k, deckY - y, -1.55], [wall + k, deckY - y, 1.55], 10);
    // Railing where the deck leaves the building
    for (const z of [-1.86, 1.86]) {
      for (const y of [0.22, 0.42]) rod(b, "m3SteelDark", 0.016, [wall - 0.1, deckY + y, z], [x - 3.2, deckY + y, z], 6);
      for (let k = 0; k <= 2; k++) rod(b, "m3SteelDark", 0.02, [wall + k * 0.5, deckY - 0.02, z], [wall + k * 0.5, deckY + 0.42, z], 6);
    }
  }));
  return { group, flag, rotor, x, radius: 7.2 * PAD_SCALE };
}

export function createBitexcoTower() {
  const group = new THREE.Group();

  const facade = material(0xffffff, 0.12, 0.86, { ...createBitexcoFacadeTextures(TOWER_HEIGHT), emissive: 0xffffff, emissiveIntensity: 0.05 });
  const body = new THREE.Mesh(createBody(), facade);
  body.castShadow = body.receiveShadow = true;
  const metal = material(0xffffff, 0.34, 0.72, { vertexColors: true });
  const frame = createFrame(metal);
  group.add(body, frame.mesh, createRoof(frame.low));

  const rimLight = material(0xdcecff, 0.3, 0.2, { emissive: 0x6fb2ff });
  group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(frame.rim.slice(0, -1), true), 160, 0.055, 6, true), rimLight));
  const lobbyLight = material(0xffe2b4, 0.12, 0.2, { emissive: 0xffc67a });
  group.add(createEntrance(lobbyLight));
  const board = createBoard(metal);
  group.add(board.group);
  const pad = createLandingPad();
  group.add(pad.group);

  // Warning light on the lightning rod
  const beaconLight = material(0xff5a5a, 0.2, 0, { emissive: 0xff1f1f });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), beaconLight), tip = frame.low[AROUND / 2];
  beacon.position.set(tip.x + 0.1, tip.y + 3.65, 0);
  group.add(beacon);

  // Invisible bands that catch the mouse, one per floor
  const hitMeshes = [], hitMaterial = new THREE.MeshBasicMaterial({ visible: false });
  const addHit = (id, rx, h, rz, x, y) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, h, 24), hitMaterial);
    mesh.scale.set(rx, 1, rz);
    mesh.position.set(x, y, 0);
    mesh.userData.floorId = id;
    hitMeshes.push(mesh);
    group.add(mesh);
  };
  for (const { id, band } of FLOORS) {
    if (!band) continue; // basements are under the street
    const y = (band[0] + band[1]) / 2, { rx, rz, cx } = profile(y / TOWER_HEIGHT);
    addHit(id, rx + 0.65, band[1] - band[0], rz + 0.65, cx, y);
  }
  addHit(52, pad.radius, 1.6, pad.radius, pad.x, HELIPAD_Y);

  // ---- Outline of the floors under the mouse, drawn once per layout ----
  const highlights = new Map();
  let shown = null;
  function highlightOf({ key, accent, bands }) {
    if (!highlights.has(key)) {
      const lines = [], sheets = [];
      for (const [y0, y1] of bands) {
        const t0 = Math.max(0.005, y0 / TOWER_HEIGHT), t1 = Math.min(0.995, y1 / TOWER_HEIGHT), low = contour(t0, 0.3), high = contour(t1, 0.3);
        for (const ring of [low, high]) lines.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ring.slice(0, -1), true), AROUND, 0.1, 8, true));
        const position = low.flatMap((p, i) => [p.x, p.y, p.z, high[i].x, high[i].y, high[i].z]), index = [];
        for (let i = 0; i < AROUND; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
        sheets.push(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(position, 3)).setIndex(index));
      }
      const glow = { color: accent, transparent: true, fog: false };
      const look = new THREE.Group().add(
        new THREE.Mesh(mergeGeometries(lines), new THREE.MeshBasicMaterial({ ...glow, opacity: 0.95 })),
        new THREE.Mesh(mergeGeometries(sheets), new THREE.MeshBasicMaterial({ ...glow, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false })));
      highlights.set(key, look);
      group.add(look);
    }
    return highlights.get(key);
  }

  return {
    group,
    hitMeshes,
    // target: { key, accent, bands: [[yMin, yMax], ...] } or null to clear
    setHighlight(target) {
      if ((target?.key ?? null) === (shown?.key ?? null)) return;
      if (shown) highlightOf(shown).visible = false;
      shown = target;
      if (shown) highlightOf(shown).visible = true;
    },
    setReflections(texture) {
      if (!facade.envMap) facade.needsUpdate = true;
      facade.envMap = texture;
    },
    setMood(mood) {
      facade.emissiveIntensity = mood.windowEmissive;
      facade.envMapIntensity = mood.glass;
      rimLight.emissiveIntensity = 0.1 + mood.windowEmissive * 1.5;
      lobbyLight.emissiveIntensity = 0.25 + mood.windowEmissive * 1.1;
      board.setMood(mood);
    },
    update(time, mood, dt) {
      board.update(time);
      pad.flag.wave(time);
      pad.rotor.rotation.y += dt * 6.2;
      // Swells and fades instead of switching on and off
      const beat = Math.max(0, Math.sin(time * 2.6)) ** 3;
      beaconLight.emissiveIntensity = (0.15 + beat * 3.2) * mood.beaconBoost;
    },
  };
}
