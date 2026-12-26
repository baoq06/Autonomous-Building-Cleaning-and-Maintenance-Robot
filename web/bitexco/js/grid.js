// Cell grid shared by every floor: 14 x 10 cells clipped to the elliptical slab.
// A cell is [r, c]: r grows towards the front (+Z), c grows to the right (+X).

import * as THREE from "three";

export const RX = 15.5;
export const RZ = 9.8;
export const GRID_W = 14;
export const GRID_H = 10;
export const CELL_W = 1.9;
export const CELL_D = 1.65;

// Half size of the space a robot needs, standing still and while driving to the next cell
const STAND = 0.5;
const DRIVE = 0.4;

export const MOVES = { Up: [-1, 0], Down: [1, 0], Left: [0, -1], Right: [0, 1] };

export const keyOf = ([r, c]) => `${r},${c}`;
export const sameCell = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];

export function cellToPos([r, c]) {
  return [(c - (GRID_W - 1) * 0.5) * CELL_W, (r - (GRID_H - 1) * 0.5) * CELL_D];
}

export function posToCell(x, z) {
  return [Math.round(z / CELL_D + (GRID_H - 1) * 0.5), Math.round(x / CELL_W + (GRID_W - 1) * 0.5)];
}

function insideEllipse(x, z, scale = 0.90) {
  const nx = x / (RX * scale);
  const nz = z / (RZ * scale);
  return nx * nx + nz * nz <= 1.0;
}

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
    this.restricted = new Set();
    this.costs = new Map(); // cells that cost more than 1 to enter, see setCost
    for (let r = 0; r < GRID_H; r++) {
      for (let c = 0; c < GRID_W; c++) {
        const cell = [r, c], [x, z] = cellToPos(cell);
        if (!insideEllipse(x, z)) continue;
        this.cells.push(cell);
        this.inside.add(keyOf(cell));
        if (isRestricted(x, z)) this.restricted.add(keyOf(cell));
        if (this.hitsSolid(x - STAND, x + STAND, z - STAND, z + STAND)) this.blocked.add(keyOf(cell));
      }
    }
  }

  // step_cost of the problem: price of driving into this cell
  cost(cell) {
    return this.costs.get(keyOf(cell)) ?? 1;
  }

  // Overlapping areas do not add up, the more expensive one counts
  setCost(cell, cost) {
    if (cost > this.cost(cell)) this.costs.set(keyOf(cell), cost);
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

  // [[action, nextCell], ...]. Thin partition walls sit between cells, so the way across is checked too.
  neighbors(cell, options) {
    const out = [];
    const [x, z] = cellToPos(cell);
    for (const [action, [dr, dc]] of Object.entries(MOVES)) {
      const next = [cell[0] + dr, cell[1] + dc];
      if (!this.passable(next, options)) continue;
      const [nx, nz] = cellToPos(next);
      const padX = dc ? 0 : DRIVE, padZ = dr ? 0 : DRIVE;
      if (this.hitsSolid(Math.min(x, nx) - padX, Math.max(x, nx) + padX, Math.min(z, nz) - padZ, Math.max(z, nz) + padZ)) continue;
      out.push([action, next]);
    }
    return out;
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
