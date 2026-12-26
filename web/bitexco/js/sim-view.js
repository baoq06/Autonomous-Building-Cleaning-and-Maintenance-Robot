// 3D side of the simulation: coloured cells, route ribbon, start ring and goal pin.

import * as THREE from "three";
import { cellToPos, GRID_H, GRID_W, keyOf } from "./grid.js";

// Same hues as the legend (--sim-* in styles.css), deeper because the bright floor and tone mapping wash them out
const COLORS = { node: 0xf03a00, frontier: 0x0050e0, explored: 0x00845a };
const GOAL_COLOR = 0xffb020;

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
  const tileGeometry = new THREE.PlaneGeometry(1.7, 1.45);
  for (let r = 0; r < GRID_H; r++) {
    for (let c = 0; c < GRID_W; c++) {
      const tile = flat(tileGeometry, 0xffffff);
      const [x, z] = cellToPos([r, c]);
      tile.position.set(x, 0.075, z);
      tile.visible = false;
      tiles.set(keyOf([r, c]), { mesh: tile, color: new THREE.Color(), opacity: 0 });
      group.add(tile);
    }
  }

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
  group.add(hover, start, goal, route);

  let time = 0;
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
    setGoal: (cell) => put(goal, cell, 0),
    setStart(cell, color) {
      put(start, cell, 0.1);
      start.material.color.setHex(color);
    },
    setHover(cell, allowed = true) {
      put(hover, cell, 0.12);
      hover.material.color.setHex(allowed ? 0xffffff : 0xf87171);
    },
    // Colours the cells for one search step; `quiet` fades them behind the route
    showStep(step, quiet = false) {
      for (const tile of tiles.values()) {
        tile.opacity = 0;
        if (!step) tile.mesh.visible = false;
      }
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
      for (const cell of step.explored) paint(cell, "explored", 0.68);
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
      pin.position.y = 0.09 + 0.09 * Math.sin(time * 2.6);
      base.scale.setScalar(1 + 0.06 * Math.sin(time * 2.6));
    },
    showRoute(path, color) {
      clearRoute();
      if (!path) return;
      const material = new THREE.MeshBasicMaterial({ color });
      for (let i = 0; i < path.length; i++) {
        const [x, z] = cellToPos(path[i]);
        const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 16), material);
        dot.position.set(x, 0.12, z);
        route.add(dot);
        if (i === 0) continue;
        const [px, pz] = cellToPos(path[i - 1]);
        const bar = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x - px) || 0.2, 0.05, Math.abs(z - pz) || 0.2), material);
        bar.position.set((x + px) / 2, 0.12, (z + pz) / 2);
        route.add(bar);
      }
    },
  };
}
