// Furniture plans built from web/models: the lobby (T1) and the open office (T7-T26).
// Everything is lined up with the 14 x 10 cell grid (grid.js) so that aisles are exactly one cell wide.
//
// A plan gets a furnisher and returns { labels, robots, people, isRestricted, sign }:
//   robots: home is the cell a robot waits on; people: routes that stay clear of the furniture;
//   sign: where the floor number goes.

import * as THREE from "three";
import { CELL_D, CELL_W, GRID_H, GRID_W } from "./grid.js";
import { createInteriorFloorTextures } from "./textures.js";

// Centre of row r / column c; .5 is the line between two cells
const X = (c) => (c - (GRID_W - 1) / 2) * CELL_W;
const Z = (r) => (r - (GRID_H - 1) / 2) * CELL_D;
const cell = (r, c) => [X(c), Z(r)];

// There and back again along the same points
const walk = (...points) => [...points, ...points.slice(1, -1).reverse()];

const finish = (color, roughness = 0.95, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });

// Lifts on the west side and stairs on the east side, in the same place on every floor
function buildCore(f) {
  f.place("elevator_bank", -12.35, 0, 90);
  f.box("m3Stone", [-14.2, -12.6], [0, 2.95], [-2.9, 2.9]); // lift shafts
  f.place("staircase", 10.65, -2.45);
  return { position: [-13.4, 1.75, 2.92], size: 1.3 }; // floor number, on the side of the shafts
}

// ------------------------------------------------------------------ T1: lobby and reception
export function buildLobby(f) {
  const sign = buildCore(f);

  // Reception in front of the feature wall, facing the entrance
  f.place("feature_wall", 0, -7.0);
  f.place("reception", 0, -4.4);
  for (const s of [-1, 1]) {
    f.place("office_chair", s * 0.95, -5.7, s * 12);
    f.place("monitor", s * 0.95, -4.72, 180, { y: 1.135 });
  }

  // Security line: the two middle lanes are open, the outer two are shut
  const gateX = X(2.5);
  for (const r of [2.5, 3.5, 4.5, 5.5, 6.5]) f.place("gate_cabinet", gateX, Z(r), 90);
  for (const r of [3, 6]) f.place("gate_wings", gateX, Z(r), 90);
  f.wall([gateX, -3.42], [gateX, -8.4], { glass: true });
  f.wall([gateX, 3.42], [gateX, 8.4], { glass: true });

  // Behind the gates: robot chargers, lift hall
  f.place("charging_dock", ...cell(1, 1));
  f.place("charging_dock", ...cell(1, 2));
  f.place("info_kiosk", X(1.5), 4.6);
  f.place("planter_tree", -11.75, 4.4);
  f.place("console_table", X(1.5), 6.6);

  // Hall: benches around the trees leave several ways round
  f.place("planter_bench", ...cell(5, 5));
  f.place("planter_bench", ...cell(5, 8));
  f.place("info_kiosk", X(10), 0);
  f.place("recycle_bin", X(9), -3.23);

  // West lounge: two sofas face to face
  f.place("sofa", X(4) - 1.6, Z(7.5), 90);
  f.place("sofa", X(4) + 1.6, Z(7.5), -90);
  f.place("coffee_table", X(4), Z(7.5), 90);
  // East lounge
  f.place("corner_sofa", X(10.5), 4.2);
  f.place("coffee_table", X(10.5), 6.15);
  f.place("armchair", 5.1, 5.95, 90);
  f.place("lounge_chair", 10.1, 5.95, -90);

  // Technical store, staff only, home of the maintenance robot. The door is one cell wide.
  f.place("charging_dock", ...cell(1, 9), 90);
  f.wall([3.8, -3.5], [3.8, -9.3]);
  f.wall([9.1, -3.5], [9.1, -7.9]);
  f.wall([3.8, -3.5], [X(9.5), -3.5]);
  f.wall([X(10.5), -3.5], [9.1, -3.5]);
  f.place("storage_shelf", 5.3, -8.25);
  f.place("storage_shelf", 7.45, -7.95);
  f.place("storage_shelf", 8.78, -5.2, -90);

  f.place("planter_box", 10.5, -6.0);
  f.place("planter_box", 13.7, 0.9, 90);
  f.place("planter_box", 13.1, 3.4, 60);
  f.place("planter_tree", 3.3, -8.6);
  f.place("planter_tree", -3.6, -8.6);
  f.place("entrance_door", 0, 9.0, 0, { solid: false });
  for (const s of [-1, 1]) f.place("planter_box", s * 3.3, 8.75, 0);

  // Floor finishes: entrance mat, lounge rugs, hazard floor, lotus inlay
  f.rug(0, 7.9, 3.4, 1.5, finish(0x6d747a));
  f.rug(X(4), Z(7.5), 5.0, 3.2, finish(0x8d9aa0));
  f.rug(X(10.5), 5.0, 6.6, 4.4, finish(0xa89a86));
  f.rug(6.45, -6.0, 5.2, 4.9, finish(0xffffff, 0.65, { map: createInteriorFloorTextures("hazard").map }));
  const brass = finish(0x9a7a45, 0.35, { metalness: 0.55 }), stone = finish(0x6f6a62, 0.4);
  for (let i = 0; i < 8; i++) {
    const petal = new THREE.Shape();
    petal.moveTo(0, 0.35);
    petal.quadraticCurveTo(0.62, 0.95, 0, 1.6);
    petal.quadraticCurveTo(-0.62, 0.95, 0, 0.35);
    f.rug(0, Z(4), 0, 0, i % 2 ? brass : stone, { shape: petal, y: 0.012 }).rotation.y = (i * Math.PI) / 4;
  }
  const rim = new THREE.Shape().absarc(0, 0, 1.82, 0, Math.PI * 2);
  rim.holes.push(new THREE.Path().absarc(0, 0, 1.74, 0, Math.PI * 2));
  f.rug(0, Z(4), 0, 0, brass, { shape: rim, y: 0.012 });

  return {
    sign,
    labels: [
      { text: "Lễ tân & An ninh", pos: [0, 2.0, -3.4] },
      { text: "Trạm sạc Robot", pos: [-9.5, 2.0, -5.6] },
      { text: "Sảnh thang máy", pos: [-10.2, 2.2, 1.2] },
      { text: "Khu chờ phía Tây", pos: [-4.75, 1.8, 4.9] },
      { text: "Khu chờ phía Đông", pos: [7.6, 1.8, 5.4] },
      { text: "Cửa chính", pos: [0, 3.1, 8.6] },
      { text: "Kho kỹ thuật (Hạn chế)", pos: [6.4, 2.4, -5.6], restricted: true },
    ],
    robots: [
      { type: "quiet_clean", home: cell(1, 1) },
      { type: "heavy_clean", home: cell(1, 2) },
      { type: "maint_bot", home: cell(1, 9) },
    ],
    people: [
      { shirt: 0x3b82f6, path: walk([0, 7.6], [0, -2.5], [-5.4, Z(4)], [-10.4, Z(4)]) },
      { shirt: 0xec4899, path: walk([-5.2, Z(6)], [5.2, Z(6)]) },
      { shirt: 0xf8fafc, path: walk([12.2, Z(6)], [8.55, Z(6)], [8.55, -1.7], [3.2, -1.7]) },
      { shirt: 0x10b981, path: walk([1.5, -2.9], [1.5, -1.3], [4.6, -1.3]) },
    ],
    isRestricted: (x, z) => x > 3.8 && x < 9.1 && z < -3.5,
  };
}

// ------------------------------------------------------------------ T7-T26: open office
const DESK_W = 1.42;

// Six desks back to back. Fills 2 x 2 cells and leaves the cells around it free.
function deskPod(f, x, z) {
  for (const side of [-1, 1]) {
    for (let i = -1; i <= 1; i++) {
      const dx = x + i * DESK_W, turn = side > 0 ? 0 : 180;
      f.place("office_desk", dx, z + side * 0.36, turn);
      f.place("computer", dx, z + side * 0.37, turn, { y: 0.74 });
      // chairs are never pushed in perfectly straight
      f.place("office_chair", dx + side * 0.1, z + side * 1.02, turn + 180 + ((i * 7 + side * 5) * 3) % 24);
    }
  }
}

export function buildOpenOffice(f) {
  const sign = buildCore(f);

  const carpets = [finish(0x7f909c), finish(0x8c9a8d), finish(0xa0958a)];
  const pods = [[1.5, 3.5, 0], [1.5, 6.5, 1], [4.5, 3.5, 1], [4.5, 6.5, 0], [4.5, 9.5, 2], [7.5, 3.5, 2], [7.5, 6.5, 0]];
  for (const [r, c, tone] of pods) {
    deskPod(f, X(c), Z(r));
    f.rug(X(c), Z(r), 4.6, 3.1, carpets[tone]);
  }

  // Meeting room, door on the aisle side
  f.wall([3.8, -3.3], [3.8, -9.3], { glass: true });
  f.wall([7.6, -3.3], [7.6, -8.4], { glass: true });
  f.wall([3.8, -3.3], [X(9.5), -3.3], { glass: true });
  f.place("meeting_table", 5.7, -5.95);
  for (const dx of [-0.85, 0, 0.85]) {
    f.place("office_chair", 5.7 + dx, -5.95 + 0.92, 180 + dx * 9);
    f.place("office_chair", 5.7 + dx, -5.95 - 0.92, dx * 11);
  }
  f.place("tv_stand", 5.7, -8.45);
  f.rug(5.7, -6.0, 3.6, 4.9, finish(0x5f6d78));

  // Print corner behind the stairs
  f.place("office_printer", 8.6, -6.2);
  f.place("recycle_bin", 10.0, -6.3);

  // Pantry
  f.rug(7.4, 4.95, 8.4, 3.9, finish(0xffffff, 0.6, { map: createInteriorFloorTextures("oak").map }));
  f.place("kitchen_counter", 11.92, 4.35, -90);
  f.place("fridge", 12.3, 2.4, -90);
  for (const x of [4.35, X(10.5)]) {
    f.place("high_table", x, Z(7.5));
    for (const dx of [-0.48, 0.48]) for (const s of [-1, 1]) f.place("bar_stool", x + dx, Z(7.5) + s * 0.68);
  }

  // Lounge by the lifts
  f.place("sofa", -11.3, Z(7.5), 90);
  f.place("coffee_table", -10.12, Z(7.5), 90);
  f.place("planter_tree", -10.9, 3.4);
  f.rug(-10.7, Z(7.5), 2.5, 3.0, finish(0x7f909c));

  // Along the glass
  f.place("phone_booth", 13.65, 0.2, -90);
  f.place("phone_booth", 13.65, 1.4, -90);
  f.place("locker", -0.95, -8.95);
  f.place("locker", 0.95, -8.95);
  f.place("whiteboard", X(8) + 0.05, -8.7);
  f.place("planter_box", -3.0, -8.95);
  for (const [x, z] of [[12.4, -5.0], [13.9, -1.6], [-12.9, -4.3], [-13.0, 4.3], [9.7, 6.75]]) f.place("planter_tree", x, z);

  for (const [r, c, turn] of [[1, 1], [1, 2], [0, 3], [9, 3, 180], [9, 10, 180]]) f.place("charging_dock", ...cell(r, c), turn);

  return {
    sign,
    labels: [
      { text: "Trạm sạc Robot", pos: [-8.6, 2.0, -6.4] },
      { text: "Sảnh thang máy", pos: [-10.2, 2.2, 0.6] },
      { text: "Khu làm việc A", pos: [-2.85, 1.9, -4.9] },
      { text: "Khu làm việc B", pos: [2.85, 1.9, 0] },
      { text: "Khu làm việc C", pos: [-2.85, 1.9, 5.2] },
      { text: "Phòng họp", pos: [6.0, 2.7, -4.6] },
      { text: "Khu in ấn", pos: [8.9, 1.9, -5.2] },
      { text: "Buồng gọi điện", pos: [13.0, 2.7, 0.8] },
      { text: "Pantry & Cà phê", pos: [9.6, 2.0, 4.6] },
      { text: "Góc thư giãn", pos: [-10.4, 1.7, 5.6] },
    ],
    robots: [
      { type: "quiet_clean", home: cell(1, 1) },
      { type: "heavy_clean", home: cell(1, 2) },
      { type: "maint_bot", home: cell(0, 3) },
      { type: "quiet_clean", name: "R4 QuietClean", home: cell(9, 3) },
      { type: "heavy_clean", name: "R5 HeavyClean", home: cell(9, 10) },
    ],
    people: [
      { shirt: 0x0ea5e9, path: [[-10.2, Z(3)], [X(8), Z(3)]] },
      { shirt: 0x10b981, path: [[-8.5, Z(6)], [X(11), Z(6)]] },
      { shirt: 0xf59e0b, path: [[X(5), Z(3)], [X(5), Z(9)]] },
      { shirt: 0xf8fafc, path: [[X(10), Z(3)], [X(10), Z(2) + 0.2]] },
      { shirt: 0xec4899, path: [[X(12), Z(5)], [X(12), Z(8)]] },
      { shirt: 0x8b5cf6, path: [[X(8), Z(0)], [X(8), Z(9)]] },
    ],
    isRestricted: () => false,
  };
}
