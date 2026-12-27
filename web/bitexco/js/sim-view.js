// 3D side of the simulation: coloured and numbered cells, route ribbon, start ring and goal pin.

import * as THREE from "three";
import { cellToPos, GRID_H, GRID_W, keyOf } from "./grid.js";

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

function flat(geometry, color, opacity = 1) {
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false })
  );
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

export function createSimView() {
  const group = new THREE.Group();

  const tiles = new Map(); // cell -> { mesh, color, opacity }, the look the mesh is fading to
  const tileGeometry = new THREE.PlaneGeometry(1.7, 1.45), numberGeometry = new THREE.PlaneGeometry(1.3, 0.65);
  for (let r = 0; r < GRID_H; r++) {
    for (let c = 0; c < GRID_W; c++) {
      const tile = flat(tileGeometry, 0xffffff);
      const [x, z] = cellToPos([r, c]);
      tile.position.set(x, 0.075, z);
      tile.visible = false;
      // In the upper left corner, so that stains and the costs of the grid overlay stay readable
      const number = new THREE.Mesh(numberGeometry, new THREE.MeshBasicMaterial({ map: numberTexture(1), transparent: true, depthWrite: false }));
      number.rotation.x = -Math.PI / 2;
      number.position.set(x - 0.16, 0.08, z - 0.38);
      number.renderOrder = 2; // on top of the tile
      number.visible = false;
      tiles.set(keyOf([r, c]), { mesh: tile, number, color: new THREE.Color(), opacity: 0 });
      group.add(tile, number);
    }
  }

  // White frame of the node, which keeps the dark cell visible on dark floors
  const frameShape = new THREE.Shape([[-0.92, -0.8], [0.92, -0.8], [0.92, 0.8], [-0.92, 0.8]].map(([x, y]) => new THREE.Vector2(x, y)));
  frameShape.holes.push(new THREE.Path([[-0.8, -0.68], [-0.8, 0.68], [0.8, 0.68], [0.8, -0.68]].map(([x, y]) => new THREE.Vector2(x, y))));
  const nodeFrame = flat(new THREE.ShapeGeometry(frameShape), 0xffffff);
  nodeFrame.renderOrder = 1;
  nodeFrame.visible = false;

  const hover = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.PlaneGeometry(1.8, 1.55)),
    new THREE.LineBasicMaterial({ color: 0xffffff })
  );
  hover.rotation.x = -Math.PI / 2;
  hover.visible = false;

  const start = flat(new THREE.RingGeometry(0.62, 0.76, 40), 0xffffff);
  start.visible = false;

  const goal = new THREE.Group(), pin = new THREE.Group();
  const goalMat = new THREE.MeshStandardMaterial({ color: GOAL_COLOR, emissive: GOAL_COLOR, emissiveIntensity: 0.35, roughness: 0.4 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 14), goalMat);
  head.position.y = 1.55;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.27, 1.25, 20), goalMat);
  tip.rotation.x = Math.PI;
  tip.position.y = 0.72;
  const base = flat(new THREE.RingGeometry(0.42, 0.62, 40), GOAL_COLOR);
  base.position.y = 0.1;
  goal.add(pin.add(head, tip), base);
  goal.visible = false;

  const route = new THREE.Group();
  group.add(nodeFrame, hover, start, goal, route);

  let time = 0, pinLift = 0;
  const put = (obj, cell, y) => {
    obj.visible = !!cell;
    if (!cell) return;
    const [x, z] = cellToPos(cell);
    obj.position.set(x, y, z);
  };

  function clearRoute() {
    for (const mesh of route.children) mesh.geometry.dispose();
    route.clear();
  }

  return {
    group,
    // lift: how much higher the pin floats, above something that stands there
    setGoal(cell, lift = 0) {
      put(goal, cell, 0);
      pinLift = lift;
    },
    // Out of sight while the robot works there
    setGoalPin: (shown) => { pin.visible = base.visible = shown; },
    setStart(cell, color) {
      put(start, cell, 0.1);
      start.material.color.setHex(color);
    },
    setHover(cell, allowed = true) {
      put(hover, cell, 0.12);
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
      put(nodeFrame, step && !quiet ? step.node : null, 0.078);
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
        const [px, pz] = points[i - 1];
        const bar = new THREE.Mesh(new THREE.BoxGeometry(Math.max(Math.abs(x - px), 0.2), 0.05, Math.max(Math.abs(z - pz), 0.2)), material);
        bar.position.set((x + px) / 2, 0.12, (z + pz) / 2);
        route.add(bar);
      }
    },
  };
}
