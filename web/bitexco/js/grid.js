// Cell grid shared by every floor: 16 x 12 cells laid over the elliptical slab.
// A cell is [r, c]: r grows towards the front (+Z), c grows to the right (+X).
//
// The outer wall runs right across the cells along it. To the algorithms such a cell is as good as any other. The robot
// stands where it has room beside the wall instead of in the middle (posOf), and nothing of the cell counts that is
// outside (insideWall).

import * as THREE from "three";

export const RX = 15.5;
export const RZ = 9.8;
export const SILL = 0.09; // the outer wall is this much thicker than the ellipse, on both sides
export const CELL_W = 1.9;
export const CELL_D = 1.65;

// The furniture plans are drawn on 14 x 10 cells. The grid has one more row or column on every side, up to the outer wall.
export const PLAN_W = 14;
export const PLAN_H = 10;
const EDGE = 1;
export const GRID_W = PLAN_W + 2 * EDGE;
export const GRID_H = PLAN_H + 2 * EDGE;

// Half size of the space a robot needs, standing still and while driving to the next cell
const STAND = 0.5;
const DRIVE = 0.4;
const ROBOT = 0.66; // radius of the largest robot, which has to stay clear of the outer wall all the way round

export const MOVES = { Up: [-1, 0], Down: [1, 0], Left: [0, -1], Right: [0, 1] };

export const keyOf = ([r, c]) => `${r},${c}`;
export const sameCell = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];

export function cellToPos([r, c]) {
  return [(c - (GRID_W - 1) * 0.5) * CELL_W, (r - (GRID_H - 1) * 0.5) * CELL_D];
}

export function posToCell(x, z) {
  return [Math.round(z / CELL_D + (GRID_H - 1) * 0.5), Math.round(x / CELL_W + (GRID_W - 1) * 0.5)];
}

// Position of a cell of a plan, and the other way round the cell of the plan that a cell of the grid goes with: along the
// outer wall that is the one next to it
export const planToPos = ([r, c]) => cellToPos([r + EDGE, c + EDGE]);
export const planCell = ([r, c]) => [Math.min(Math.max(r - EDGE, 0), PLAN_H - 1), Math.min(Math.max(c - EDGE, 0), PLAN_W - 1)];

// ---- Outer wall ----
const AX = RX - SILL, AZ = RZ - SILL; // the ellipse the inner side of the wall follows

// Where the wall is at x, seen from the middle of the floor towards the front
export const wallAt = (x) => AZ * Math.sqrt(Math.max(0, 1 - (x / AX) ** 2));

// Distance from (x, z) to the wall, below 0 on the wrong side of it. The nearest point of the ellipse is found in a few
// steps, each of which takes the wall for a circle that follows it closely there.
export function wallGap(x, z) {
  const px = Math.abs(x), pz = Math.abs(z), k = AX * AX - AZ * AZ;
  let tx = Math.SQRT1_2, tz = Math.SQRT1_2;
  for (let i = 0; i < 4; i++) {
    const ex = k * tx ** 3 / AX, ez = -k * tz ** 3 / AZ;
    const scale = Math.hypot(AX * tx - ex, AZ * tz - ez) / (Math.hypot(px - ex, pz - ez) || 1);
    tx = Math.max(0, ((px - ex) * scale + ex) / AX);
    tz = Math.max(0, ((pz - ez) * scale + ez) / AZ);
    const length = Math.hypot(tx, tz);
    tx /= length;
    tz /= length;
  }
  const gap = Math.hypot(AX * tx - px, AZ * tz - pz);
  return (px / AX) ** 2 + (pz / AZ) ** 2 <= 1 ? gap : -gap;
}

// What the wall leaves of a w x d rectangle around (x, z), as the points [x, z] around it. gap: extra distance to the wall
export function insideWall(x, z, w, d, gap = 0) {
  let shape = Array.from({ length: 240 }, (_, i) => {
    const a = (i / 240) * Math.PI * 2;
    return [(AX - gap) * Math.cos(a), (AZ - gap) * Math.sin(a)];
  });
  // Cut off what is beyond each of the four sides
  for (const [axis, limit, side] of [[0, x - w / 2, 1], [0, x + w / 2, -1], [1, z - d / 2, 1], [1, z + d / 2, -1]]) {
    shape = shape.flatMap((p, i) => {
      const q = shape[(i + 1) % shape.length], a = (p[axis] - limit) * side, b = (q[axis] - limit) * side;
      const crossing = (a < 0) === (b < 0) ? [] : [[p[0] + (q[0] - p[0]) * a / (a - b), p[1] + (q[1] - p[1]) * a / (a - b)]];
      return a < 0 ? crossing : [p, ...crossing];
    });
  }
  return shape;
}

// The part of a cell inside the wall, w x d around its middle, as points [x, z] seen from that middle
const shapes = new Map();
export function cellShape(cell, w, d, gap = 0) {
  const key = `${keyOf(cell)}|${w}|${d}|${gap}`;
  if (!shapes.has(key)) {
    const [x, z] = cellToPos(cell);
    shapes.set(key, insideWall(x, z, w, d, gap).map(([px, pz]) => [px - x, pz - z]));
  }
  return shapes.get(key);
}

// The middle of what the wall leaves of a cell, where a number is written
export function cellMiddle(cell) {
  const points = cellShape(cell, CELL_W, CELL_D), [x, z] = cellToPos(cell);
  let area = 0, sx = 0, sz = 0;
  points.forEach(([ax, az], i) => {
    const [bx, bz] = points[(i + 1) % points.length], cross = ax * bz - bx * az;
    area += cross;
    sx += (ax + bx) * cross;
    sz += (az + bz) * cross;
  });
  return [x + sx / area / 3, z + sz / area / 3];
}

// A flat piece of floor with the outline [x, z], ...
export const flatGeometry = (points) =>
  new THREE.ShapeGeometry(new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2);

// Places in a cell where a robot fits beside the wall, closest to the middle first. Just the middle where that is one.
function placesIn(cell) {
  const [x, z] = cellToPos(cell), places = [];
  if (wallGap(x, z) >= ROBOT) return [[x, z]];
  for (let i = -9; i <= 9; i++) {
    for (let j = -8; j <= 8; j++) if (wallGap(x + i / 10, z + j / 10) >= ROBOT) places.push([x + i / 10, z + j / 10]);
  }
  const away = ([px, pz]) => Math.hypot(px - x, pz - z);
  return places.sort((a, b) => away(a) - away(b));
}

// The cells of every floor: all those with a place for a robot
const CELLS = [];
for (let r = 0; r < GRID_H; r++) {
  for (let c = 0; c < GRID_W; c++) {
    const places = placesIn([r, c]);
    if (places.length) CELLS.push({ cell: [r, c], places });
  }
}

// ---- Floor ----

// Boxes of everything a robot would bump into. Rugs and floor markings are too flat to matter,
// objects flagged `walkable` (charging docks) are meant to be driven onto.
export function collectSolids(objects) {
  const boxes = [];
  for (const root of objects) {
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      if (!o.isMesh || root.userData.walkable) return;
      const box = new THREE.Box3().setFromObject(o, true);
      if (box.max.y > 0.12 && box.min.y < 1.3) boxes.push(box);
    });
  }
  return boxes;
}

export class FloorGrid {
  constructor(solids, isRestricted) {
    this.solids = solids;
    this.cells = [];
    this.inside = new Set();
    this.blocked = new Set();
    this.sealed = new Set(); // those of the blocked cells that are empty but have no way in, see seal
    this.restricted = new Set();
    this.costs = new Map(); // cells that cost more than 1 to enter, see setCost
    this.places = new Map(); // where a robot stands in each cell
    for (const { cell, places } of CELLS) {
      const key = keyOf(cell), free = places.find(([x, z]) => !this.hitsSolid(x - STAND, x + STAND, z - STAND, z + STAND));
      this.cells.push(cell);
      this.inside.add(key);
      this.places.set(key, free ?? places[0]);
      if (!free) this.blocked.add(key);
      if (isRestricted(...cellToPos(cell))) this.restricted.add(key);
    }
    // [[action, nextCell], ...] out of each cell. Thin partition walls sit between cells, so the way across is checked too.
    this.ways = new Map(this.cells.map((cell) => [keyOf(cell), Object.entries(MOVES)
      .map(([action, [dr, dc]]) => [action, [cell[0] + dr, cell[1] + dc]])
      .filter(([, next]) => this.inside.has(keyOf(next)) && this.isClear(this.posOf(cell), this.posOf(next)))]));
  }

  // Where a robot, a person or a task is when it is in this cell: in the middle, or beside the outer wall
  posOf(cell) {
    return this.places.get(keyOf(cell));
  }

  // Whether a robot can drive straight from one place to another. The floor bulges outwards, so the outer wall is never in between.
  isClear([x0, z0], [x1, z1]) {
    const STEPS = 6;
    for (let i = 0; i <= STEPS; i++) {
      const x = x0 + (x1 - x0) * i / STEPS, z = z0 + (z1 - z0) * i / STEPS;
      if (this.hitsSolid(x - DRIVE, x + DRIVE, z - DRIVE, z + DRIVE)) return false;
    }
    return true;
  }

  // step_cost of the problem: price of driving into this cell
  cost(cell) {
    return this.costs.get(keyOf(cell)) ?? 1;
  }

  // Overlapping areas do not add up, the more expensive one counts
  setCost(cell, cost) {
    if (cost > this.cost(cell)) this.costs.set(keyOf(cell), cost);
  }

  // Blocks every cell that cannot be reached from any of these, not even with access to the restricted areas
  seal(starts) {
    const open = new Set(starts.flatMap((start) => this.reachable(start, { access: true })).map(keyOf));
    for (const key of this.inside) {
      if (open.has(key) || this.blocked.has(key)) continue;
      this.blocked.add(key);
      this.sealed.add(key);
    }
  }

  hitsSolid(x0, x1, z0, z1) {
    return this.solids.some((b) => b.min.x < x1 && b.max.x > x0 && b.min.z < z1 && b.max.z > z0);
  }

  // access: the robot may enter restricted areas; occupied: cells taken by other robots
  passable(cell, { access = false, occupied = null } = {}) {
    const k = keyOf(cell);
    if (!this.inside.has(k) || this.blocked.has(k)) return false;
    if (occupied && occupied.has(k)) return false;
    return access || !this.restricted.has(k);
  }

  // [[action, nextCell], ...]
  neighbors(cell, options) {
    return this.ways.get(keyOf(cell)).filter(([, next]) => this.passable(next, options));
  }

  // Every cell a robot can drive to from `start`
  reachable(start, options) {
    const seen = new Map([[keyOf(start), start]]);
    const queue = [start];
    while (queue.length) {
      for (const [, next] of this.neighbors(queue.shift(), options)) {
        if (seen.has(keyOf(next))) continue;
        seen.set(keyOf(next), next);
        queue.push(next);
      }
    }
    return [...seen.values()];
  }
}

export function nearestCell(cells, x, z) {
  let best = null, bestD = Infinity;
  for (const cell of cells) {
    const [cx, cz] = cellToPos(cell);
    const d = Math.hypot(cx - x, cz - z);
    if (d < bestD) { best = cell; bestD = d; }
  }
  return best;
}
