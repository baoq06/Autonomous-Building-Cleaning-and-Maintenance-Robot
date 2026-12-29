// District 1 around the tower: a grid of streets with traffic, the park with its fountain, shophouses, high-rises and
// the Saigon river. Everything that stands still is merged into one mesh per material; what moves is instanced
// (street.js). Right-hand traffic, +X is east, +Z is south. One storey is one unit.

import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { createGate, createGuests, DRIVEWAY, OPENING } from "./gate.js";
import { createStreetKit, painted, SIGNAL_LAMPS, STREET, updateWind, VEHICLES } from "./street.js";
import { BAYS, createCityFront, createGroundTexture, createWaterNormals, GROUND_TILE, seededRandom, STOREYS } from "./textures.js";
import { createVendors, hawkerLoad } from "./vendors.js";

const LINES = [-216, -152, -88, -24, 24, 88, 152, 216]; // middle of the streets, the same in both directions
const TRAFFIC = [-88, -24, 24, 88]; // the ones with cars
const HALF = 3.3;                 // half the width of a street
const KERB = 0.08;                // height of the pavements
const RIVER = [95, 147];
const WATER = -1.3;
const REACH = 205;                // cars live between -REACH and REACH
const CIRCLE = Math.PI * 2;

// ---- Geometry of everything that stands still ----
class Mesher {
  constructor(...attributes) {
    this.data = { position: [], normal: [] };
    for (const name of attributes) this.data[name] = [];
  }
  vertex(p, n, uv, color) {
    const { position, normal, uv: uvs, color: colors } = this.data;
    position.push(p[0], p[1], p[2]);
    normal.push(n[0], n[1], n[2]);
    if (uvs) uvs.push(uv[0], uv[1]);
    if (colors) colors.push(color.r, color.g, color.b);
  }
  // Corners counterclockwise seen from outside
  quad(corners, normal, uv, color) {
    for (const i of [0, 1, 2, 0, 2, 3]) this.vertex(corners[i], normal, uv?.[i], color);
  }
  build(material, cast = true) {
    const g = new THREE.BufferGeometry();
    for (const [name, list] of Object.entries(this.data)) g.setAttribute(name, new THREE.Float32BufferAttribute(list, name === "uv" ? 2 : 3));
    const mesh = new THREE.Mesh(g, material);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    return mesh;
  }
}

// Plans are lists of [x, z], counterclockwise seen from above (north up, east right), and always convex
const UP = [0, 1, 0];
const color = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k);
const rectangle = (x0, x1, z0, z1) => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
const rounded = (x0, x1, z0, z1, r, n = 6) => [[x0 + r, z1 - r, 1], [x1 - r, z1 - r, 0], [x1 - r, z0 + r, 3], [x0 + r, z0 + r, 2]].flatMap(([cx, cz, quarter]) =>
  Array.from({ length: n + 1 }, (_, i) => { const a = (quarter + 1 - i / n) * Math.PI / 2; return [cx + r * Math.cos(a), cz + r * Math.sin(a)]; }));
const ellipse = (x, z, rx, rz, n = 28) => Array.from({ length: n }, (_, i) => { const a = -i / n * CIRCLE; return [x + rx * Math.cos(a), z + rz * Math.sin(a)]; });
function grow(plan, d) {
  const xs = plan.map((p) => p[0]), zs = plan.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, kx = 1 + 2 * d / (x1 - x0), kz = 1 + 2 * d / (z1 - z0);
  return plan.map(([x, z]) => [cx + (x - cx) * kx, cz + (z - cz) * kz]);
}

// Walls over a plan. v: texture coordinate at y0 and y1. Windows are never cut: every side has a whole number of
// bays, a round building a whole number around its circumference.
function walls(mesher, plan, y0, y1, { tone, v = [0, 1], round = false, shift = 0, sides = null } = {}) {
  const n = plan.length, next = (i) => plan[(i + 1) % n], length = plan.map((p, i) => Math.hypot(next(i)[0] - p[0], next(i)[1] - p[1]));
  const total = length.reduce((a, b) => a + b, 0), fit = Math.max(1, Math.round(total)) / total;
  let u = shift;
  for (let i = 0; i < n; i++) {
    const [ax, az] = plan[i], [bx, bz] = next(i), L = length[i], bays = round ? L * fit : Math.max(1, Math.round(L));
    if (L > 1e-4 && (!sides || sides.includes(i))) {
      mesher.quad([[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], [(az - bz) / L, 0, (bx - ax) / L],
        [[u / BAYS, v[0]], [(u + bays) / BAYS, v[0]], [(u + bays) / BAYS, v[1]], [u / BAYS, v[1]]], tone);
    }
    u += bays;
  }
}

// Flat lid on a plan; tile: width of the ground texture in units
function lid(mesher, plan, y, { tone, tile = 1 } = {}) {
  const uv = ([x, z]) => [x / tile, -z / tile];
  for (let i = 1; i < plan.length - 1; i++) for (const p of [plan[0], plan[i], plan[i + 1]]) mesher.vertex([p[0], y, p[1]], UP, uv(p), tone);
}

function box(mesher, x0, x1, y0, y1, z0, z1, tone) {
  walls(mesher, rectangle(x0, x1, z0, z1), y0, y1, { tone });
  lid(mesher, rectangle(x0, x1, z0, z1), y1, { tone });
}

// The same with a rectangular hole [x0, x1, z0, z1] in it: the eight pieces around the hole
function lidAround(mesher, plan, [x0, x1, z0, z1], y, options) {
  const cut = (shape, axis, limit, keep) => shape.flatMap((p, i) => {
    const q = shape[(i + 1) % shape.length], a = (p[axis] - limit) * keep, b = (q[axis] - limit) * keep;
    const crossing = (a < 0) === (b < 0) ? [] : [[0, 1].map((k) => (k === axis ? limit : p[k] + (q[k] - p[k]) * a / (a - b)))];
    return a < 0 ? crossing : [p, ...crossing];
  });
  const columns = [[-Infinity, x0], [x0, x1], [x1, Infinity]], rows = [[-Infinity, z0], [z0, z1], [z1, Infinity]];
  columns.forEach(([a, b], i) => rows.forEach(([c, d], j) => {
    if (i === 1 && j === 1) return;
    let piece = plan;
    for (const [axis, limit, keep] of [[0, a, 1], [0, b, -1], [1, c, 1], [1, d, -1]]) if (Number.isFinite(limit)) piece = cut(piece, axis, limit, keep);
    if (piece.length > 2) lid(mesher, piece, y, options);
  }));
}

// Pavement, lawn or plaza with a kerb around it
function terrace(ground, solid, plan, y0, y1, tile, kerb = color(0xb9b6ae), hole = null) {
  const inner = grow(plan, -0.14), at = ([x, z]) => [x, y1, z];
  walls(solid, plan, y0, y1, { tone: kerb });
  for (let i = 0; i < plan.length; i++) {
    const j = (i + 1) % plan.length;
    solid.quad([at(plan[i]), at(plan[j]), at(inner[j]), at(inner[i])], UP, null, kerb);
  }
  if (hole) lidAround(ground, inner, hole, y1, { tile });
  else lid(ground, inner, y1, { tile });
}

// ---- Buildings ----
const ROOFS = [0x8d8f8f, 0x9d978c, 0x7f868c, 0xa69c8e].map((hex) => color(hex));
const STEEL = color(0xc3c9cd), DARK = color(0x4a5057), CONCRETE = color(0xaeaaa1);
const PASTELS = [0xf3e4c2, 0xeccfa6, 0xdfe7e4, 0xf6f2e8, 0xd3dfca, 0xebc4b0, 0xcfdce6, 0xf2dcae, 0xe4e2de, 0xf0d2c0].map((hex) => color(hex));
const SHEETS = [0x9c4a3a, 0x4d6f8c, 0x5e7f6c, 0x8a8f94, 0xa8604a].map((hex) => color(hex)); // roofs of corrugated steel

function createBuilders(fronts, solid, rand) {
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const level = (floors) => [0, floors / STOREYS];

  function roof(plan, y, busy) {
    const outer = grow(plan, 0.07), inner = grow(plan, -0.12), top = y + 0.3, tone = pick(ROOFS), edge = color(0xc9c7c0, 0.75 + rand() * 0.3);
    walls(solid, outer, y - 0.22, top, { tone: edge });
    walls(solid, [...inner].reverse(), y, top, { tone: edge });
    for (let i = 0; i < outer.length; i++) {
      const j = (i + 1) % outer.length, at = ([x, z]) => [x, top, z];
      solid.quad([at(outer[i]), at(outer[j]), at(inner[j]), at(inner[i])], UP, null, edge);
    }
    lid(solid, inner, y, { tone });
    if (!busy) return;
    const xs = inner.map((p) => p[0]), zs = inner.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), w = x1 - x0, d = z1 - z0;
    // Stairs and lift machinery, coolers, tanks
    const cx = x0 + w * (0.4 + rand() * 0.2), cz = z0 + d * (0.4 + rand() * 0.2);
    box(solid, cx - w * 0.14, cx + w * 0.14, y, y + 1.3 + rand() * 0.7, cz - d * 0.12, cz + d * 0.12, edge);
    for (const [ux, uz] of [[0.24, 0.24], [0.76, 0.24], [0.24, 0.76], [0.76, 0.76]]) {
      if (rand() < 0.25) continue;
      const x = x0 + w * ux, z = z0 + d * uz;
      if (rand() < 0.4) { const r = 0.4 + rand() * 0.2, plan2 = ellipse(x, z, r, r, 12); walls(solid, plan2, y, y + 1, { tone: STEEL }); lid(solid, plan2, y + 1, { tone: STEEL }); }
      else for (let k = 0; k < 2; k++) {
        const px = x + (k - 0.5) * 1.5, s = 0.5;
        box(solid, px - s, px + s, y, y + 0.62, z - s * 0.8, z + s * 0.8, STEEL);
        lid(solid, ellipse(px, z, 0.32, 0.32, 10), y + 0.625, { tone: DARK });
      }
    }
  }

  // Shops at the bottom, a podium and a tower on it, sometimes narrower towards the top
  function highRise(x0, x1, z0, z1, storeys) {
    const style = pick([0, 0, 1, 2, 3, 3]), shift = Math.floor(rand() * BAYS), tone = color(0xffffff, 0.86 + rand() * 0.2), w = x1 - x0, d = z1 - z0;
    const base = rectangle(x0, x1, z0, z1), podium = storeys > 9 && Math.min(w, d) > 9 ? 2 + Math.floor(rand() * 3) : 0;
    walls(fronts[5], base, KERB, 1 + KERB, { tone: color(0xffffff), shift: Math.floor(rand() * BAYS) });
    let y = 1 + KERB;
    if (podium) {
      walls(fronts[2], base, y, y + podium, { tone, v: level(podium), shift });
      roof(base, y += podium, false);
    }
    const s = podium ? 0.72 + rand() * 0.12 : 1, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, hx = w / 2 * s, hz = d / 2 * s, kind = rand();
    let plan = rectangle(mx - hx, mx + hx, mz - hz, mz + hz), curved = false;
    if (podium && kind < 0.18) { plan = ellipse(mx, mz, hx, hz); curved = true; }
    else if (podium && kind < 0.42) { plan = rounded(mx - hx, mx + hx, mz - hz, mz + hz, Math.min(hx, hz) * 0.5, 5); curved = true; }
    const steps = storeys > 18 && rand() < 0.5 ? [0.72, 1] : [1];
    let done = 0;
    for (const [i, k] of steps.entries()) {
      const top = Math.round((storeys - podium - 1) * k), h = top - done;
      walls(fronts[style], plan, y, y + h, { tone, v: level(h), shift, round: curved });
      y += h;
      done = top;
      roof(plan, y, i === steps.length - 1);
      plan = grow(plan, -Math.min(hx, hz) * 0.22);
    }
  }

  // One narrow house of a row, its front to the south (face 1) or to the north (face -1)
  function house(x0, x1, z0, z1, face, storeys, shop) {
    const tone = pick(PASTELS).clone().multiplyScalar(0.84 + rand() * 0.16), plan = rectangle(x0, x1, z0, z1), front = face > 0 ? 0 : 2;
    const top = KERB + storeys, shift = Math.floor(rand() * BAYS), first = shop ? 1 : 0;
    if (shop) walls(fronts[5], plan, KERB, KERB + 1, { tone: color(0xffffff), shift, sides: [front] });
    const v0 = rand() < 0.5 ? 0 : 0.5;
    walls(fronts[4], plan, KERB + first, top, { tone, v: [v0, v0 + (storeys - first) / STOREYS], shift, sides: [front] });
    walls(solid, plan, KERB, top, { tone: tone.clone().multiplyScalar(0.72), sides: [1, 3, 2 - front] }); // bare walls, weathered
    const kind = rand(), w = x1 - x0;
    if (kind < 0.42) { // corrugated steel, ridge from side to side
      const sheet = pick(SHEETS), mid = (z0 + z1) / 2, peak = top + 0.55, eave = top - 0.02, over = 0.16, slope = Math.hypot(mid - z0, 0.55);
      solid.quad([[x0, eave, z1 + over], [x1, eave, z1 + over], [x1, peak, mid], [x0, peak, mid]], [0, (z1 - mid) / slope, 0.55 / slope], null, sheet);
      solid.quad([[x1, eave, z0 - over], [x0, eave, z0 - over], [x0, peak, mid], [x1, peak, mid]], [0, (z1 - mid) / slope, -0.55 / slope], null, sheet);
      for (const [x, n, a, b] of [[x0, -1, z0, z1], [x1, 1, z1, z0]]) for (const p of [[x, top, a], [x, top, b], [x, peak - 0.02, mid]]) solid.vertex(p, [n, 0, 0], null, tone);
      return;
    }
    const edge = tone.clone().multiplyScalar(0.92);
    walls(solid, plan, top, top + 0.26, { tone: edge });
    walls(solid, [...grow(plan, -0.07)].reverse(), top, top + 0.26, { tone: edge });
    lid(solid, plan, top, { tone: pick(ROOFS) });
    const back = face > 0 ? z0 + 0.15 : z1 - 1.75;
    if (kind < 0.8) box(solid, x0 + 0.1, x0 + Math.min(w - 0.1, 1.1), top, top + 0.85, back, back + 1.6, edge); // top of the stairs
    if (kind > 0.55) {
      const x = x1 - 0.42, z = face > 0 ? z0 + 2.6 : z1 - 2.6, tank = ellipse(x, z, 0.26, 0.26, 10);
      walls(solid, tank, top, top + 0.72, { tone: STEEL });
      lid(solid, tank, top + 0.72, { tone: STEEL });
    }
  }

  // Rows of houses back to back with lanes between them
  function houses(x0, x1, z0, z1, most, onStreet = true) {
    for (let z = z0; z + 6.9 <= z1 + 0.01;) {
      const rest = z1 - z, depth = rest < 21 ? (rest > 13 ? (rest - 1.7) / 2 : rest) : 10.2; // so that the last row reaches the street
      for (const [a, b, face] of [[z, z + depth / 2 - 0.03, -1], [z + depth / 2 + 0.03, z + depth, 1]]) {
        const shop = onStreet && (face < 0 ? a === z0 : b > z1 - 0.1);
        for (let x = x0; x < x1 - 0.9;) {
          let w = 1.45 + rand() * 1.05;
          if (x1 - x - w < 1.4) w = x1 - x;
          const set = rand() * 0.35, floors = Math.min(most, 2 + Math.floor(rand() ** 1.6 * 4.6));
          house(x, x + w - 0.02, face < 0 ? a + (shop ? 0 : set) : a, face < 0 ? b : b - (shop ? 0 : set), face, floors, shop);
          x += w;
        }
      }
      z += depth + 1.7;
    }
  }

  // Cuts a piece of land into lots and builds on each of them
  function lots(x0, x1, z0, z1, size, storeys) {
    const w = x1 - x0, d = z1 - z0;
    if (Math.max(w, d) > size) {
      const k = 0.4 + rand() * 0.2, gap = 0.9 + rand() * 0.8;
      if (w > d) { lots(x0, x0 + w * k - gap, z0, z1, size, storeys); lots(x0 + w * k + gap, x1, z0, z1, size, storeys); }
      else { lots(x0, x1, z0, z0 + d * k - gap, size, storeys); lots(x0, x1, z0 + d * k + gap, z1, size, storeys); }
    } else highRise(x0, x1, z0, z1, Math.max(3, Math.round(storeys(rand, (x0 + x1) / 2, (z0 + z1) / 2))));
  }

  // Far away only the outline counts
  function mass(x0, x1, z0, z1, storeys) {
    const plan = rectangle(x0, x1, z0, z1), tone = color(0xffffff, 0.85 + rand() * 0.2);
    walls(fronts[pick([0, 1, 2, 2, 3])], plan, 0, storeys, { tone, v: level(storeys), shift: Math.floor(rand() * BAYS) });
    lid(solid, plan, storeys, { tone: pick(ROOFS) });
    if (rand() < 0.6) box(solid, x0 + 1.5, x1 - 1.5, storeys, storeys + 1.6, z0 + 1.5, z1 - 1.5, pick(ROOFS));
  }
  return { houses, lots, mass };
}

// ---- Ways for people: closed lines, looked up by distance ----
const STEP = 0.2;
function route(plan) {
  const points = [], n = plan.length;
  let left = 0;
  for (let i = 0; i < n; i++) {
    const [ax, az] = plan[i], [bx, bz] = plan[(i + 1) % n], L = Math.hypot(bx - ax, bz - az);
    for (; left < L; left += STEP) points.push(ax + (bx - ax) * left / L, az + (bz - az) * left / L);
    left -= L;
  }
  const count = points.length / 2;
  return {
    length: count * STEP,
    at(s, out) {
      const k = (((s / STEP) % count) + count) % count, i = Math.floor(k), j = (i + 1) % count, f = k - i;
      out[0] = points[i * 2] + (points[j * 2] - points[i * 2]) * f;
      out[1] = points[i * 2 + 1] + (points[j * 2 + 1] - points[i * 2 + 1]) * f;
      return out;
    },
  };
}

export function createCityEnvironment() {
  const group = new THREE.Group(), rand = seededRandom(2026), kit = createStreetKit();
  const fronts = Array.from({ length: 6 }, () => new Mesher("uv", "color")), solid = new Mesher("color");
  const ground = { asphalt: new Mesher("uv"), pavement: new Mesher("uv"), plaza: new Mesher("uv"), grass: new Mesher("uv") };
  const build = createBuilders(fronts, solid, rand);
  const shadeTrees = [], palms = [], hedges = [], benches = [], lamps = [];
  const LEAVES = [0xffffff, 0xeaf5d8, 0xd8e8c4, 0xf4f1cf, 0xc9dcc0];
  const tree = (list, x, z, size, y = KERB) => list.push([x, y, z, rand() * CIRCLE, size * STREET, LEAVES[Math.floor(rand() * LEAVES.length)]]);
  const inRiver = (x) => x > RIVER[0] && x < RIVER[1];

  // ---- 1. Ground, river, bridges ----
  const far = 470;
  lidAround(ground.asphalt, rectangle(-far, RIVER[0], -far, far), OPENING, 0, { tile: GROUND_TILE.asphalt }); // open where cars drive down to the car park
  lid(ground.asphalt, rectangle(RIVER[1], far, -far, far), 0, { tile: GROUND_TILE.asphalt });
  const quay = color(0x9a968c);
  solid.quad([[RIVER[0], -3, far], [RIVER[0], -3, -far], [RIVER[0], 0, -far], [RIVER[0], 0, far]], [1, 0, 0], null, quay);
  solid.quad([[RIVER[1], -3, -far], [RIVER[1], -3, far], [RIVER[1], 0, far], [RIVER[1], 0, -far]], [-1, 0, 0], null, quay);
  const wide = HALF + 1;
  for (const z of TRAFFIC) {
    const [x0, x1] = RIVER;
    lid(ground.asphalt, rectangle(x0, x1, z - wide, z + wide), 0, { tile: GROUND_TILE.asphalt });
    for (const s of [-1, 1]) {
      const a = z + s * HALF, b = z + s * wide;
      box(solid, x0 - 0.2, x1 + 0.2, 0, KERB, Math.min(a, b), Math.max(a, b), CONCRETE);
      box(solid, x0 - 0.3, x1 + 0.3, -0.62, 0.42, Math.min(b, b + s * 0.16), Math.max(b, b + s * 0.16), color(0xd6d3ca));
    }
    for (let x = x0 + 8.5; x < x1; x += 11.6) box(solid, x - 0.7, x + 0.7, -3, -0.2, z - wide + 0.4, z + wide - 0.4, CONCRETE);
  }
  for (const [x, s] of [[RIVER[0], -1], [RIVER[1], 1]]) { // parapet on the banks, open at the bridges
    let z0 = -far;
    for (const z of [...TRAFFIC, far + wide]) {
      box(solid, Math.min(x, x + s * 0.16), Math.max(x, x + s * 0.16), 0, 0.4, z0, z - wide, color(0xc9c5ba));
      z0 = z + wide;
    }
  }
  const ripples = createWaterNormals();
  ripples.repeat.set(52 / 13, 2 * far / 13);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(RIVER[1] - RIVER[0], 2 * far).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x4d6458, roughness: 0.14, metalness: 0.1, normalMap: ripples, normalScale: new THREE.Vector2(0.55, 0.55) }));
  water.position.set((RIVER[0] + RIVER[1]) / 2, WATER, 0);
  water.receiveShadow = true;
  group.add(water);

  // ---- 2. Blocks between the streets ----
  const loops = []; // where people walk
  const tall = (r, x, z) => { // taller towards the north and west, so that they stand behind the tower in the usual view
    const back = Math.max(0, -z - 20) * 0.16 + Math.max(0, -x - 30) * 0.1;
    return 9 + r() ** 1.7 * 21 + Math.min(12, back) * r();
  };
  for (let i = 0; i < LINES.length - 1; i++) for (let j = 0; j < LINES.length - 1; j++) {
    const x0 = LINES[i] + HALF, z0 = LINES[j] + HALF, z1 = LINES[j + 1] - HALF, promenade = LINES[i] === 88, x1 = promenade ? RIVER[0] - 0.16 : LINES[i + 1] - HALF;
    const mx = (LINES[i] + LINES[i + 1]) / 2, mz = (z0 + z1) / 2, near = Math.max(Math.abs(mx), Math.abs(mz)) < 130, centre = mx === 0 && mz === 0, park = mx === -56 && mz === 0;
    if (!centre) terrace(ground.pavement, solid, rounded(x0, x1, z0, z1, Math.min(1.7, (x1 - x0) / 2.1)), 0, KERB, GROUND_TILE.pavement);

    // Trees and lamps along the kerb, people behind them
    if (near) {
      const inset = 0.62;
      if (!centre) for (let k = z0 + 5; k < z1 - 4; k += 6.4) { if (!promenade) tree(shadeTrees, x1 - inset, k + rand(), 0.86 + rand() * 0.3); tree(promenade ? palms : shadeTrees, x0 + inset, k + rand() * 2, 0.86 + rand() * 0.3); }
      if (!promenade && !centre) for (let k = x0 + 5; k < x1 - 4; k += 6.4) { tree(shadeTrees, k + rand(), z0 + inset, 0.86 + rand() * 0.3); tree(shadeTrees, k + rand(), z1 - inset, 0.86 + rand() * 0.3); }
      if (promenade) {
        for (let k = z0 + 3; k < z1; k += 8) benches.push([x1 - 0.8, KERB, k, Math.PI / 2, STREET]);
        loops.push(route(rounded(x0 + 1.4, x1 - 1.2, z0 + 1, z1 - 1, 0.4)));
      } else if (Math.max(Math.abs(mx), Math.abs(mz)) < 70) for (const d of centre ? [0.72, 1] : [1.15, 1.65]) loops.push(route(rounded(x0 + d, x1 - d, z0 + d, z1 - d, 1.1)));
    }
    if (centre || park || promenade) continue;

    const e = 2.3, [a, b, c, d] = [x0 + e, x1 - e, z0 + e, z1 - e];
    if (mx > RIVER[1]) { // the other bank is still mostly green
      lid(ground.grass, rounded(a, b, c, d, 2), KERB + 0.01, { tile: GROUND_TILE.grass });
      for (let k = 0; k < 3; k++) if (rand() < 0.75) { const x = a + 9 + rand() * (b - a - 18), z = c + 8 + k * 17, s = 5 + rand() * 3; build.mass(x - s, x + s, z - 5, z + 5, 12 + Math.floor(rand() * 24)); }
    } else if (!near) build.lots(a, b, c, d, 27, (r) => 5 + r() ** 2 * 26);
    else if (mx > 24 && mz > 24) build.houses(a, b, c, d, 4);
    else if (mz > 24) { build.houses(a, b, c + 22, d, 5); build.lots(a, b, c, c + 20, 17, (r) => 3 + r() * 1.6); } // low, in front of the square
    else if (mx > 24) build.lots(a, b, c, d, 19, (r) => 7 + r() * 12);
    else if (mx < -88 || mz < -88) { if (rand() < 0.45) build.houses(a, b, c, d, 6); else build.lots(a, b, c, d, 22, tall); }
    else build.lots(a, b, c, d, 21, tall);
  }
  // Beyond the streets
  for (let x = -376; x <= 376; x += 32) for (let z = -376; z <= 376; z += 32) {
    if (Math.max(Math.abs(x), Math.abs(z)) < 224 || Math.hypot(x, z) > 400 || (x > RIVER[0] - 20 && x < RIVER[1] + 20) || rand() < 0.18) continue;
    const w = 7 + rand() * 6, d = 7 + rand() * 6;
    build.mass(x - w, x + w, z - d, z + d, 6 + Math.floor(rand() ** 2.2 * 38));
  }

  // ---- 3. Square in front of the tower ----
  const edge = 24 - HALF, border = color(0x8f9296);
  terrace(ground.plaza, solid, rounded(-edge, edge, -edge, edge, 2), 0, 0.1, GROUND_TILE.plaza, undefined, DRIVEWAY);
  const gate = createGate();
  group.add(gate.group, gate.hit);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const [x0, x1] = sx > 0 ? [8.2, 18] : [-18, -8.2], [z0, z1] = sz > 0 ? [10.4, 18] : [-18, -10.4];
    terrace(ground.grass, solid, rounded(x0, x1, z0, z1, 1.6), 0.1, 0.26, GROUND_TILE.grass, border);
    for (let k = 0; k < 12; k++) tree(hedges, x0 + 1.4 + k * (x1 - x0 - 2.8) / 11, sz > 0 ? z0 + 0.5 : z1 - 0.5, 0.95, 0.24);
    for (let k = 0; k < 7; k++) tree(hedges, sx > 0 ? x0 + 0.5 : x1 - 0.5, z0 + 1.5 + k * (z1 - z0 - 3) / 6, 0.95, 0.24);
    for (const [u, v] of [[0.24, 0.62], [0.52, 0.42], [0.8, 0.66]]) tree(shadeTrees, x0 + (x1 - x0) * u, z0 + (z1 - z0) * v, 0.95 + rand() * 0.25, 0.24);
    for (const x of [11.5, 14.6]) if (sz > 0 || sx < 0 || x < DRIVEWAY[0]) benches.push([sx * x, 0.1, sz * 9.7, sz > 0 ? Math.PI : 0, STREET]);
    lamps.push([sx * 7.2, 0.1, sz * 13.4, sx * Math.PI / 2, STREET], [sx * 18.9, 0.1, sz * 9.2, -sx * Math.PI / 2, STREET]);
    for (const x of [13, 15.4, 17.8]) {
      terrace(ground.grass, solid, ellipse(sx * x, sz * 5.6, 0.62, 0.62, 18), 0.1, 0.28, GROUND_TILE.grass, border);
      const size = 0.92 + rand() * 0.16;
      if (sx > 0 && sz < 0) tree(hedges, x, -5.6, size * 1.5, 0.26); // low, so that the way down to the car park can be seen
      else tree(palms, sx * x, sz * 5.6, size, 0.26);
    }
    for (const x of [-4.5, 0, 4.5]) if (sx > 0) {
      terrace(ground.grass, solid, ellipse(x, sz * 13.6, 0.62, 0.62, 18), 0.1, 0.28, GROUND_TILE.grass, border);
      tree(palms, x, sz * 13.6, 0.95 + rand() * 0.16, 0.26);
    }
  }
  loops.push(route(ellipse(0.3, 0, 14.2, 8.4, 60)), route(ellipse(0.3, 0, 14.8, 8.9, 60)));
  // Street food along the edge of the square, open towards the street, and between the palms in the west
  const S = 0, E = Math.PI / 2, N = Math.PI, W = -Math.PI / 2, rim = 18.5; // which way the front looks
  const stalls = { grill: [], fishBalls: [], salad: [], banhMi: [], sugarCane: [], noodles: [], coffee: [], cyclo: [] };
  for (const [name, x, z, turn] of [
    ["grill", -16.6, rim, S], ["fishBalls", -15, rim, S], ["salad", -13.4, rim, S], ["noodles", -11.6, rim, S], ["sugarCane", -9.7, rim, S],
    ["salad", 9.2, rim, S], ["banhMi", 10.8, rim, S], ["coffee", 12.6, rim, S], ["fishBalls", 14.6, rim, S], ["grill", 16.4, rim, S],
    ["coffee", -rim, 16.2, W], ["banhMi", -rim, 14.2, W], ["grill", -rim, 12.2, W],
    ["noodles", -17, 2.9, W], ["sugarCane", -17, 0.9, W], ["fishBalls", -17, -0.8, W], ["coffee", -17, -2.8, W],
    ["salad", -rim, -11.6, W], ["noodles", -rim, -13.6, W], ["grill", -rim, -15.8, W],
    ["coffee", -15.6, -rim, N], ["fishBalls", -13.4, -rim, N], ["banhMi", -11.6, -rim, N], ["sugarCane", 10, -rim, N], ["noodles", 12, -rim, N], ["grill", 14.2, -rim, N],
    ["banhMi", rim, 11.8, E], ["salad", rim, 13.6, E], ["coffee", rim, 15.6, E], ["sugarCane", 17, 1.2, E], ["grill", 17, -0.8, E],
    ["cyclo", -8.6, 19, 0.5], ["cyclo", 7.9, 19, -0.5], ["cyclo", -18.6, 7.4, -1.1], ["cyclo", -18.6, 8.2, -1.1],
  ]) stalls[name].push([x, 0.1, z, turn]);
  const vendors = createVendors(kit, stalls);
  group.add(vendors.group);

  // ---- 4. Park with the fountain ----
  const PARK = [-85 + 0.3, -27.3], FX = -56, side = 24 - HALF;
  terrace(ground.grass, solid, rounded(PARK[0] + 2.4, PARK[1] - 2.4, -side + 2.4, side - 2.4, 2.4), KERB, KERB + 0.07, GROUND_TILE.grass, border);
  const path = KERB + 0.085, lay = (plan, y = path) => lid(ground.plaza, plan, y, { tile: GROUND_TILE.plaza });
  lay(rectangle(PARK[0] + 2, PARK[1] - 2, -1, 1));
  lay(rectangle(FX - 1, FX + 1, -side + 2, side - 2), path + 0.006);
  lay(ellipse(FX, 0, 6.8, 6.8, 48), path + 0.012);
  for (const [a, b, vertical] of [[PARK[0] + 4, FX - 7.6], [FX + 7.6, PARK[1] - 4], [-side + 4, -7.6, true], [7.6, side - 4, true]]) {
    loops.push(route(vertical ? rounded(FX - 0.55, FX + 0.55, a, b, 0.5, 8) : rounded(a, b, -0.55, 0.55, 0.5, 8)));
  }
  loops.push(route(ellipse(FX, 0, 4.9, 4.9, 48)), route(ellipse(FX, 0, 5.6, 5.6, 48)));
  const planted = [];
  for (let k = 0; k < 900 && planted.length < 84; k++) {
    const x = PARK[0] + 4 + rand() * (PARK[1] - PARK[0] - 8), z = (rand() * 2 - 1) * (side - 4);
    if (Math.abs(z) < 2.1 || Math.abs(x - FX) < 2.1 || Math.hypot(x - FX, z) < 8.4 || planted.some(([a, b]) => Math.hypot(a - x, b - z) < 2.7)) continue;
    planted.push([x, z]);
    tree(rand() < 0.14 ? palms : shadeTrees, x, z, 0.85 + rand() * 0.6, KERB + 0.05);
  }
  for (let k = 0; k < 8; k++) {
    const a = (k + 0.5) / 8 * CIRCLE;
    benches.push([FX + Math.cos(a) * 6.4, path + 0.012, Math.sin(a) * 6.4, -a - Math.PI / 2, STREET]);
    if (k % 2) lamps.push([FX + Math.cos(a) * 7.1, KERB + 0.05, Math.sin(a) * 7.1, -a - Math.PI / 2, STREET]);
    for (let n = -3; n <= 3; n++) { const b = a + n * 0.055; tree(hedges, FX + Math.cos(b) * 7.4, Math.sin(b) * 7.4, 0.8, KERB + 0.04); }
  }
  for (const x of [-79, -71, -41, -34]) for (const s of [-1, 1]) { benches.push([x, path, s * 1.25, s > 0 ? Math.PI : 0, STREET]); if (s > 0) lamps.push([x + 2.4, KERB + 0.05, 1.5, Math.PI, STREET]); }
  const stone = 0xc2beb4;
  const fountain = painted((b) => {
    const turned = (hex, list) => b.add(hex, new THREE.LatheGeometry(list.map(([r, y]) => new THREE.Vector2(r, y)), 48), new THREE.Matrix4());
    turned(stone, [[3.1, 0], [3.1, 0.12], [2.85, 0.14], [2.8, 0.46], [2.92, 0.5], [2.92, 0.56], [2.62, 0.56], [2.6, 0.2], [0, 0.2]]);
    turned(stone, [[0.62, 0.2], [0.5, 0.4], [0.26, 0.55], [0.24, 1.0], [0.4, 1.12], [1.2, 1.36], [1.24, 1.44], [1.12, 1.44], [0.3, 1.24], [0.18, 1.3], [0.16, 1.72], [0.56, 1.92], [0.58, 1.98], [0.1, 1.86], [0.05, 2.1], [0, 2.12]]);
  });
  const fountainAt = new THREE.Group();
  fountainAt.position.set(FX, path + 0.012, 0);
  fountainAt.add(new THREE.Mesh(fountain, kit.plain));
  fountainAt.children[0].castShadow = fountainAt.children[0].receiveShadow = true;
  const pool = new THREE.MeshStandardMaterial({ color: 0x3f7f94, roughness: 0.08, metalness: 0.1, normalMap: ripples, normalScale: new THREE.Vector2(0.4, 0.4) });
  for (const [r, y] of [[2.62, 0.44], [1.15, 1.41], [0.54, 1.95]]) {
    const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 40).rotateX(-Math.PI / 2), pool);
    disc.position.y = y;
    disc.receiveShadow = true;
    fountainAt.add(disc);
  }
  // Drops: every jet is a row of them running along its curve, worked out in the vertex shader
  const JETS = 22, DROPS = 26, clock = { value: 0 };
  const drop = new THREE.IcosahedronGeometry(0.035, 1), spray = new THREE.MeshBasicMaterial({ color: 0xeaf7ff, transparent: true, opacity: 0.62, depthWrite: false });
  drop.setAttribute("jet", new THREE.InstancedBufferAttribute(Float32Array.from({ length: JETS * DROPS * 3 }, (_, i) => {
    const n = Math.floor(i / 3), jet = n % JETS;
    return [jet / JETS * CIRCLE, Math.floor(n / JETS) / DROPS + (jet % 5) * 0.013, jet % 2][i % 3];
  }), 3));
  spray.onBeforeCompile = (shader) => {
    shader.uniforms.uClock = clock;
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\n attribute vec3 jet; uniform float uClock;").replace("#include <begin_vertex>", `
      float k = fract(uClock * 0.62 + jet.y);
      vec2 way = jet.z > 0.5 ? vec2(mix(2.45, 0.75, k), 0.5 + 5.2 * k * (1.0 - k) + 0.9 * k) : vec2(mix(0.03, 0.95, k), 2.05 + 3.4 * k * (1.0 - k) - 0.62 * k);
      vec3 transformed = position * (0.7 + 0.8 * k) + vec3(cos(jet.x) * way.x, way.y, sin(jet.x) * way.x);`);
  };
  const jets = new THREE.InstancedMesh(drop, spray, JETS * DROPS);
  for (let i = 0; i < jets.count; i++) jets.setMatrixAt(i, new THREE.Matrix4());
  jets.frustumCulled = false;
  fountainAt.add(jets);
  group.add(fountainAt);

  // ---- 5. Paint on the streets, traffic lights ----
  const paint = new Mesher("color"), WHITE = color(0xd9dadb), YELLOW = color(0xd8a021), LINE = 0.014;
  const stripe = (vertical, a0, a1, b0, b1, tone) => lid(paint, vertical ? rectangle(b0, b1, a0, a1) : rectangle(a0, a1, b0, b1), LINE, { tone }); // a along the street
  const signals = [], signalAt = { south: [], east: [] }, stop = HALF + 1.35;
  for (const at of LINES) for (const vertical of [true, false]) {
    const busy = TRAFFIC.includes(at);
    const stretches = LINES.slice(0, -1).map((a, i) => [a + stop + 0.3, LINES[i + 1] - stop - 0.3]);
    for (const [a, b] of stretches) {
      if (!vertical && !busy && b > RIVER[0]) continue; // no bridge there
      for (const s of [-0.09, 0.09]) stripe(vertical, a, b, at + s - 0.03, at + s + 0.03, YELLOW);
      for (const s of [-1, 1]) {
        stripe(vertical, a, b, at + s * (HALF - 0.2) - 0.025, at + s * (HALF - 0.2) + 0.025, WHITE);
        for (let k = a; k < b - 1.1; k += 2.4) stripe(vertical, k, k + 1.1, at + s * 1.6 - 0.025, at + s * 1.6 + 0.025, WHITE);
      }
    }
    if (busy) for (const other of TRAFFIC) for (const dir of [-1, 1]) {
      // Zebra crossing, stop line and traffic light in front of a crossing
      for (let k = -HALF + 0.35; k < HALF - 0.2; k += 0.52) { const a = other - dir * (HALF + 0.12), b = other - dir * (HALF + 0.98); stripe(vertical, Math.min(a, b), Math.max(a, b), at + k, at + k + 0.27, WHITE); }
      const line = other - dir * (stop + 0.02), half = vertical ? [-dir * (HALF - 0.25), -dir * 0.18] : [dir * 0.18, dir * (HALF - 0.25)];
      stripe(vertical, line - 0.07, line + 0.07, at + Math.min(...half), at + Math.max(...half), WHITE);
      const kerb = at + (vertical ? -dir : dir) * (HALF + 0.24), turn = vertical ? (dir > 0 ? Math.PI : 0) : -dir * Math.PI / 2, spot = vertical ? [kerb, KERB, line, turn, STREET] : [line, KERB, kerb, turn, STREET];
      signals.push(spot);
      signalAt[vertical ? "east" : "south"].push(spot);
    }
    // Lamps between the crossings
    if (busy) for (let k = -140; k <= 140; k += 10.6) {
      if (LINES.some((l) => Math.abs(l - k) < HALF + 2.4)) continue;
      for (const s of [-1, 1]) if (!(vertical ? inRiver(at + s * 3.6) : false)) lamps.push(vertical ? [at + s * (HALF + 0.3), KERB, k, -s * Math.PI / 2, STREET] : [k + 3, KERB, at + s * (HALF + 0.3), s > 0 ? Math.PI : 0, STREET]);
    }
  }
  const lights = {};
  for (const [axis, spots] of Object.entries(signalAt)) for (const [name, y] of Object.entries(SIGNAL_LAMPS)) {
    const discs = spots.map(([x, y0, z, turn, size]) => new THREE.CircleGeometry(0.135, 14).translate(0, y, 0.31).scale(size, size, size).rotateY(turn).translate(x, y0, z));
    const mesh = new THREE.Mesh(mergeGeometries(discs), new THREE.MeshBasicMaterial());
    lights[`${axis} ${name}`] = mesh.material;
    group.add(mesh);
  }

  // ---- 6. Meshes ----
  const fronted = fronts.map((mesher, style) => {
    const { map, emissiveMap, surface } = createCityFront(style);
    const material = new THREE.MeshStandardMaterial({ map, emissiveMap, emissive: 0xffffff, roughnessMap: surface, metalnessMap: surface, roughness: 1, metalness: 1, vertexColors: true });
    group.add(mesher.build(material));
    return material;
  });
  group.add(solid.build(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0.02 })));
  for (const [kind, mesher] of Object.entries(ground)) {
    group.add(mesher.build(new THREE.MeshStandardMaterial({ map: createGroundTexture(kind), roughness: { asphalt: 0.92, pavement: 0.85, plaza: 0.6, grass: 0.95 }[kind] }), false));
  }
  group.add(paint.build(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), false));
  group.add(...kit.shadeTrees(shadeTrees), ...kit.palms(palms), ...kit.hedges(hedges), ...kit.benches(benches), ...kit.lamps(lamps), ...kit.signals(signals));

  // ---- 7. Traffic ----
  const CARS = [0xf2f3f4, 0xe4e6e8, 0x1b1e22, 0x2b3038, 0x9aa1a8, 0xb9bec3, 0x7a1f24, 0x24466e, 0xf2f3f4, 0x5b4a3e, 0xb3372f, 0x31564b];
  const COLORS = { sedan: CARS, suv: CARS, van: [0xf0f1f1, 0xd7dadc, 0x9fb4c4, 0xe9e2cf], taxi: [0xf4f5f5, 0x1f8a57, 0xf4f5f5, 0xe9b91c], bus: [0x2c8a5b, 0xd8b23a, 0x2f6fa8, 0x2c8a5b], motorbike: [0xc22f2f, 0x23272c, 0xe8e9ea, 0x2c5da8, 0x9b1c2e, 0x4f5a62, 0xe0b23a] };
  const members = Object.fromEntries(Object.keys(VEHICLES).map((kind) => [kind, []])), queues = [];
  for (const at of TRAFFIC) for (const vertical of [true, false]) for (const dir of [1, -1]) for (const offset of [0.85, 2.42]) {
    const outer = offset > 1, cars = [], line = at + (vertical ? -dir : dir) * offset;
    for (let s = -REACH + rand() * 12; s < REACH - 6;) {
      const r = rand(), kind = outer ? (r < 0.68 ? "motorbike" : r < 0.78 ? "bus" : r < 0.88 ? "van" : "taxi") : (r < 0.34 ? "sedan" : r < 0.6 ? "suv" : r < 0.78 ? "taxi" : r < 0.88 ? "van" : "motorbike");
      const palette = COLORS[kind], car = { kind, index: members[kind].length, s, v: 4, want: (kind === "bus" ? 4.3 : kind === "motorbike" ? 5.6 : 5.4) * (0.9 + rand() * 0.2), length: VEHICLES[kind].length * STREET, side: kind === "motorbike" ? (rand() - 0.5) * 0.95 : 0, metres: rand() * 40, size: STREET };
      members[kind].push(palette[Math.floor(rand() * palette.length)]);
      cars.push(car);
      s += (outer ? 7 : 11) + rand() * (outer ? 22 : 30);
    }
    queues.push({ vertical, dir, line, cars, axis: vertical ? "east" : "south", stops: TRAFFIC.map((x) => dir * x - stop - 0.15).sort((a, b) => a - b), turn: vertical ? (dir > 0 ? 0 : Math.PI) : dir * Math.PI / 2 });
  }
  // Cars that turn into the car park when they pass it: some that are down there now, and every third motorbike of that lane
  const beside = queues.find(({ vertical, dir, line }) => vertical && dir === 1 && line === 24 - 2.42);
  for (const car of beside.cars) car.guest = car.kind === "motorbike" && car.index % 3 === 0;
  const parked = [["sedan", 0x7a1f24], ["suv", 0xf2f3f4], ["taxi", 0xf4f5f5], ["sedan", 0x24466e], ["suv", 0x2b3038]].map(([kind, hex], i) => (
    { kind, index: members[kind].push(hex) - 1, s: 0, v: 0, want: 5.2, length: VEHICLES[kind].length * STREET, side: 0, metres: i * 5, size: STREET, guest: true }));
  const fleets = Object.fromEntries(Object.entries(members).map(([kind, colors]) => [kind, kit.fleet(kind, colors)]));
  for (const { meshes } of Object.values(fleets)) group.add(...meshes);

  const guests = createGuests(beside, parked, (car, x, y, z, turn, pitch) => fleets[car.kind].place(car.index, x, y, z, turn, STREET, car.metres, pitch));

  // Intelligent driver model: everybody keeps a distance that grows with the speed and brakes early and softly
  const PULL = 2.4, BRAKE = 3.2, HEADWAY = 0.75, GAP = 0.42;
  function drive(dt, state) {
    for (const queue of queues) {
      const { vertical, dir, line, cars, axis, stops, turn } = queue;
      const light = state[axis], n = cars.length;
      for (let i = 0; i < n; i++) {
        const car = cars[i], ahead = cars[(i + 1) % n], front = car.s + car.length / 2;
        let gap = ahead.s - car.s - (ahead.length + car.length) / 2, speed = ahead.v;
        if (i === n - 1) gap += 2 * REACH;
        if (light !== "green") for (const at of stops) {
          const d = at - front;
          if (d < -0.25) continue;
          if (d < gap && (light === "red" || d > car.v * car.v / (2 * BRAKE * 1.3))) { gap = Math.max(d, 0.02); speed = 0; }
          break;
        }
        const wish = GAP + Math.max(0, car.v * HEADWAY + car.v * (car.v - speed) / (2 * Math.sqrt(PULL * BRAKE)));
        const want = queue === beside ? Math.min(car.want, guests.limit(car)) : car.want;
        const push = PULL * (1 - (car.v / want) ** 4 - (wish / Math.max(gap, 0.02)) ** 2);
        car.v = Math.max(0, car.v + Math.max(push, -9) * dt);
      }
      for (const car of cars) {
        car.s += car.v * dt;
        car.metres += car.v * dt / STREET;
        if (car.s > REACH) { car.s -= 2 * REACH; cars.unshift(cars.pop()); }
        const along = car.s * dir, across = line + car.side, edge = Math.min(1, (REACH - Math.abs(car.s)) / 5); // grows out of the haze at the end of the street
        fleets[car.kind].place(car.index, vertical ? across : along, 0, vertical ? along : across, turn, STREET * Math.max(0.001, edge), car.metres);
      }
    }
    guests.update(dt);
    for (const fleet of Object.values(fleets)) fleet.upload();
  }

  // ---- 8. People and boats ----
  const SHIRTS = [0xf2f2ee, 0x3f6ea6, 0xc7554a, 0xe2b04a, 0x5e8f72, 0x8a6fae, 0x2f3a4a, 0xd98fa6, 0x9fb7c9, 0xf0e2c4];
  const people = Array.from({ length: 110 }, (_, i) => {
    const loop = loops[i % loops.length];
    return { loop, s: rand() * loop.length, dir: rand() < 0.5 ? -1 : 1, speed: (1.15 + rand() * 0.45) * STREET, size: STREET * (0.92 + rand() * 0.14), metres: rand() * 20, side: 0.1 + rand() * 0.16 };
  });
  const crowd = kit.fleet("person", people.map(() => SHIRTS[Math.floor(rand() * SHIRTS.length)]));
  people.forEach((p, i) => { p.fleet = crowd; p.index = i; });
  // Hawkers with a shoulder pole, around the square and in the park
  const HAWKERS = [0x8c5a7a, 0x4f7f6a, 0xb0664a, 0x5a6f9a, 0x9a8a4a, 0x7a4a4a], hawkers = kit.fleet("person", HAWKERS, hawkerLoad);
  const ways = [route(rounded(-edge + 0.86, edge - 0.86, -edge + 0.86, edge - 0.86, 1.1)), route(ellipse(0.3, 0, 14.5, 8.65, 60)), route(ellipse(FX, 0, 5.2, 5.2, 48))];
  HAWKERS.forEach((_, index) => {
    const loop = ways[index % ways.length];
    people.push({ loop, s: (index + 0.4) / HAWKERS.length * loop.length, dir: index % 2 ? -1 : 1, speed: 0.95 * STREET, size: STREET * 0.94, metres: index * 3, side: 0.2, fleet: hawkers, index });
  });
  group.add(...crowd.meshes, ...hawkers.meshes);
  const here = [0, 0], next = [0, 0];
  const heightAt = (x, z) => (Math.abs(x) < edge && Math.abs(z) < edge ? 0.1 : x < PARK[1] - 2.3 && x > PARK[0] + 2.3 && Math.abs(z) < side - 2.3 ? path + 0.013 : KERB);
  function stroll(dt) {
    for (const p of people) {
      const step = p.speed * dt;
      p.s += p.dir * step;
      p.loop.at(p.s, here);
      p.loop.at(p.s + p.dir * 0.3, next);
      const dx = next[0] - here[0], dz = next[1] - here[1], L = Math.hypot(dx, dz) || 1; // keeps to the right of the line
      const x = here[0] - dz / L * p.side, z = here[1] + dx / L * p.side;
      if (guests.mustWait(p, { x, z })) { p.s -= p.dir * step; continue; }
      p.metres += step / STREET;
      Object.assign(p, { x, z });
      p.fleet.place(p.index, x, heightAt(x, z), z, Math.atan2(dx, dz), p.size, p.metres);
    }
    guests.seePeople(people);
    crowd.upload();
    hawkers.upload();
  }

  const boats = kit.boats(4), afloat = [[106, 1, 0xf4f4f2], [116, -1, 0x2f6fa8], [127, 1, 0xa8372f], [137, -1, 0xf4f4f2]].map(([x, dir, hex], i) => ({ x, dir, z: -240 + i * 130, hex }));
  afloat.forEach(({ hex }, i) => boats.setColorAt(i, color(hex)));
  group.add(boats);
  const pose = new THREE.Object3D();
  pose.scale.setScalar(0.5);
  function sail(dt, time) {
    afloat.forEach((b, i) => {
      b.z += b.dir * dt * 2.2;
      if (Math.abs(b.z) > 300) b.z = -b.dir * 300;
      pose.position.set(b.x, WATER - 0.02 + 0.03 * Math.sin(time * 1.1 + i), b.z);
      pose.rotation.set(0.008 * Math.sin(time * 0.9 + i * 2), b.dir > 0 ? 0 : Math.PI, 0.014 * Math.sin(time * 1.3 + i));
      pose.updateMatrix();
      boats.setMatrixAt(i, pose.matrix);
    });
    boats.instanceMatrix.needsUpdate = true;
  }

  let timer = 0, shownState = "";
  const LIT = { red: 0xff4338, yellow: 0xffc01f, green: 0x35e07f }, OFF = { red: 0x32100f, yellow: 0x32280c, green: 0x0e2c1a };
  const city = {
    group,
    hitMeshes: [gate.hit],
    vehicleCount: Object.values(members).reduce((sum, list) => sum + list.length, 0),
    pedestrianCount: people.length,
    // south: streets running east-west, east: streets running north-south
    getTrafficState() {
      if (timer < 8.0) return { south: "green", east: "red" };
      if (timer < 10.5) return { south: "yellow", east: "red" };
      if (timer < 18.5) return { south: "red", east: "green" };
      return { south: "red", east: "yellow" };
    },
    setMood(mood) {
      fronted.forEach((material, style) => { material.emissiveIntensity = mood.cityEmissive * (style === 5 ? 1.1 : 0.8); });
      kit.setMood(mood);
      vendors.setMood(mood);
    },
    update(dt, time) {
      timer = (timer + dt) % 21.0;
      const state = this.getTrafficState(), key = `${state.south}${state.east}`;
      if (key !== shownState) {
        shownState = key;
        for (const [name, material] of Object.entries(lights)) { const [axis, lamp] = name.split(" "); material.color.setHex(state[axis] === lamp ? LIT[lamp] : OFF[lamp]).multiplyScalar(state[axis] === lamp ? 1.6 : 1); }
      }
      drive(dt, state);
      stroll(dt);
      sail(dt, time);
      updateWind(time);
      vendors.update(time);
      clock.value = time;
      ripples.offset.set(time * 0.006, time * 0.011);
    },
  };
  for (let i = 0; i < 160; i++) { timer = (timer + 0.1) % 21; drive(0.1, city.getTrafficState()); } // let the queues form
  city.update(0, 0);
  return city;
}
