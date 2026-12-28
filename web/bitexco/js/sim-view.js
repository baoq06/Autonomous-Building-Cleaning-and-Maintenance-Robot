// 3D side of the simulation: coloured and numbered cells, route ribbon, start ring and goal pin.

import * as THREE from "three";
import { CELL_D, CELL_W, cellShape, cellToPos, flatGeometry, GRID_H, GRID_W, keyOf, wallGap } from "./grid.js";

// Same hues as the legend (--sim-* in styles.css), deeper because the bright floor and tone mapping wash them out.
// The robots (ROBOT_SPECS) own green, blue and amber, the grid overlay cyan, amber and red.
const COLORS = { node: 0x05080f, frontier: 0xc4008a, explored: 0x7d2ae8 };
const GOAL_COLOR = 0xffb020;

const numberTextures = new Map();
function numberTexture(n) {
  if (!numberTextures.has(n)) {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "rgba(24, 8, 44, 0.85)";
    ctx.lineWidth = 8;
    ctx.lineJoin = "round";
    ctx.font = '700 54px "Segoe UI", sans-serif';
    ctx.textBaseline = "middle";
    ctx.strokeText(n, 6, 34);
    ctx.fillText(n, 6, 34);
    const texture = new THREE.CanvasTexture(canvas);
    texture.anisotropy = 8;
    numberTextures.set(n, texture);
  }
  return numberTextures.get(n);
}

// geometry lies on the floor already
const flat = (geometry, color, opacity = 1) =>
  new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false }));
const ring = (inner, outer) => new THREE.RingGeometry(inner, outer, 40).rotateX(-Math.PI / 2);

// White frame around a cell, along the outer wall where that cuts the cell
function frameGeometry(cell) {
  const points = (list) => list.map(([x, z]) => new THREE.Vector2(x, -z));
  const shape = new THREE.Shape(points(cellShape(cell, CELL_W - 0.06, CELL_D - 0.05)));
  shape.holes.push(new THREE.Path(points(cellShape(cell, CELL_W - 0.3, CELL_D - 0.29, 0.12))));
  return new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2);
}

// Middle of the number plane, seen from the middle of the cell: in a corner, so that stains and the costs of the grid
// overlay stay readable. The upper left one, or another one where that is on the wrong side of the outer wall.
const NUMBER_SPOTS = [[-0.16, -0.38], [-0.16, 0.38], [0.45, -0.38], [0.45, 0.38]];
function numberSpot([x, z]) {
  const isInside = ([dx, dz]) => [-0.6, 0.3].every((a) => [-0.22, 0.22].every((b) => wallGap(x + dx + a, z + dz + b) > 0));
  return NUMBER_SPOTS.find(isInside) ?? NUMBER_SPOTS.map((spot) => [wallGap(x + spot[0] - 0.25, z + spot[1]), spot]).sort((a, b) => b[0] - a[0])[0][1];
}

export function createSimView() {
  const group = new THREE.Group();

  const tiles = new Map(); // cell -> { mesh, color, opacity }, the look the mesh is fading to
  const numberGeometry = new THREE.PlaneGeometry(1.3, 0.65).rotateX(-Math.PI / 2);
  for (let r = 0; r < GRID_H; r++) {
    for (let c = 0; c < GRID_W; c++) {
      const outline = cellShape([r, c], CELL_W - 0.2, CELL_D - 0.2);
      if (outline.length < 3) continue; // all of it is outside the wall
      const tile = flat(flatGeometry(outline), 0xffffff);
      const [x, z] = cellToPos([r, c]), [dx, dz] = numberSpot([x, z]);
      tile.position.set(x, 0.075, z);
      tile.visible = false;
      const number = new THREE.Mesh(numberGeometry, new THREE.MeshBasicMaterial({ map: numberTexture(1), transparent: true, depthWrite: false }));
      number.position.set(x + dx, 0.08, z + dz);
      number.renderOrder = 2; // on top of the tile
      number.visible = false;
      tiles.set(keyOf([r, c]), { mesh: tile, number, color: new THREE.Color(), opacity: 0 });
      group.add(tile, number);
    }
  }

  // Keeps the dark cell of the node visible on dark floors
  const nodeFrame = flat(new THREE.BufferGeometry(), 0xffffff);
  nodeFrame.renderOrder = 1;
  nodeFrame.visible = false;

  const hover = new THREE.LineLoop(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffffff }));
  hover.visible = false;

  // Both of these depend on the cell they are in: cell key -> geometry
  const frames = new Map(), outlines = new Map();
  function fit(object, known, cell, make) {
    if (!cell) return;
    if (!known.has(keyOf(cell))) known.set(keyOf(cell), make(cell));
    object.geometry = known.get(keyOf(cell));
  }
  const outlineGeometry = (cell) => new THREE.BufferGeometry().setFromPoints(cellShape(cell, CELL_W - 0.1, CELL_D - 0.1).map(([x, z]) => new THREE.Vector3(x, 0, z)));

  const start = flat(ring(0.62, 0.76), 0xffffff);
  start.visible = false;

  const goal = new THREE.Group(), pin = new THREE.Group();
  const goalMat = new THREE.MeshStandardMaterial({ color: GOAL_COLOR, emissive: GOAL_COLOR, emissiveIntensity: 0.35, roughness: 0.4 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 14), goalMat);
  head.position.y = 1.55;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.27, 1.25, 20), goalMat);
  tip.rotation.x = Math.PI;
  tip.position.y = 0.72;
  const base = flat(ring(0.42, 0.62), GOAL_COLOR);
  base.position.y = 0.1;
  goal.add(pin.add(head, tip), base);
  goal.visible = false;

  const route = new THREE.Group();
  group.add(nodeFrame, hover, start, goal, route);

  let time = 0, pinLift = 0, grid = null;
  const put = (obj, position, y) => {
    obj.visible = !!position;
    if (position) obj.position.set(position[0], y, position[1]);
  };
  const middle = (cell) => cell && cellToPos(cell);

  function clearRoute() {
    for (const mesh of route.children) mesh.geometry.dispose();
    route.clear();
  }

  return {
    group,
    // The grid of the floor that is shown, which knows where things stand in a cell
    setFloor(floor) { grid = floor.grid; },
    // lift: how much higher the pin floats, above something that stands there
    setGoal(cell, lift = 0) {
      put(goal, cell && grid.posOf(cell), 0);
      pinLift = lift;
    },
    // Out of sight while the robot works there
    setGoalPin: (shown) => { pin.visible = base.visible = shown; },
    setStart(cell, color) {
      put(start, cell && grid.posOf(cell), 0.1);
      start.material.color.setHex(color);
    },
    setHover(cell, allowed = true) {
      fit(hover, outlines, cell, outlineGeometry);
      put(hover, middle(cell), 0.12);
      hover.material.color.setHex(allowed ? 0xffffff : 0xf87171);
    },
    // Colours the cells for one search step and writes on them when they were expanded (order: cell key -> number).
    // `quiet` fades the cells behind the route
    showStep(step, quiet = false, order = new Map()) {
      for (const [key, tile] of tiles) {
        tile.opacity = 0;
        if (!step) tile.mesh.visible = false;
        tile.number.visible = !!step && !quiet && order.has(key);
        if (tile.number.visible) tile.number.material.map = numberTexture(order.get(key));
      }
      const node = step && !quiet ? step.node : null;
      fit(nodeFrame, frames, node, frameGeometry);
      put(nodeFrame, middle(node), 0.078);
      if (!step) return;
      const paint = (cell, kind, opacity) => {
        const tile = tiles.get(keyOf(cell));
        tile.color.setHex(COLORS[kind]);
        tile.opacity = quiet ? opacity * 0.42 : opacity;
        if (tile.mesh.visible) return;
        tile.mesh.visible = true;
        tile.mesh.material.opacity = 0;
        tile.mesh.material.color.copy(tile.color);
      };
      for (const cell of step.explored) paint(cell, "explored", 0.62);
      for (const cell of step.frontier) paint(cell, "frontier", 0.78);
      if (!quiet) paint(step.node, "node", 0.95);
    },
    update(dt) {
      time += dt;
      const k = 1 - Math.exp(-dt * 15);
      for (const { mesh, color, opacity } of tiles.values()) {
        if (!mesh.visible) continue;
        mesh.material.color.lerp(color, k);
        mesh.material.opacity += (opacity - mesh.material.opacity) * k;
        if (!opacity && mesh.material.opacity < 0.01) mesh.visible = false;
      }
      pin.position.y = pinLift + 0.09 + 0.09 * Math.sin(time * 2.6);
      base.scale.setScalar(1 + 0.06 * Math.sin(time * 2.6));
    },
    // points: positions [x, z] along the route
    showRoute(points, color) {
      clearRoute();
      if (!points) return;
      const material = new THREE.MeshBasicMaterial({ color });
      for (let i = 0; i < points.length; i++) {
        const [x, z] = points[i];
        const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 16), material);
        dot.position.set(x, 0.12, z);
        route.add(dot);
        if (i === 0) continue;
        const [px, pz] = points[i - 1]; // not always straight ahead: beside the outer wall the robot is not in the middle of a cell
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, Math.hypot(x - px, z - pz)), material);
        bar.position.set((x + px) / 2, 0.12, (z + pz) / 2);
        bar.rotation.y = Math.atan2(x - px, z - pz);
        route.add(bar);
      }
    },
  };
}
