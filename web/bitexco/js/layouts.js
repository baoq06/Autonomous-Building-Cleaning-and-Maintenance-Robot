// Furniture plans, one per layout id of config.js (see PLANS at the end). The four here are built from
// web/models, the other nine come from layouts-grid.js.
// Everything is lined up with the 14 x 10 cells of a plan (grid.js) so that aisles are exactly one cell wide. Rows and columns
// are counted on the plan; on the screen they are one higher, because the grid starts at the outer wall.
//
// A plan gets a furnisher and returns { floor, zones, labels, robots, people, isRestricted, sign }:
//   floor: kind of floor texture (textures.js);
//   zones: rows [from, to] x cols [from, to] where a cell costs more than 1 to drive into (carpet 2, crowd 3), up to the
//     outer wall when they reach the first or last row or column;
//   robots: home is the cell a robot waits on; people: routes that stay clear of the furniture;
//   sign: where the floor number goes.
// Which model is used on which floor is worked out from these plans (usage.js), so there is no list to maintain.

import * as THREE from "three";
import { floorMaterial } from "./floors.js";
import { CELL_D, CELL_W, PLAN_H, PLAN_W, RX, RZ } from "./grid.js";
import { gridPlans } from "./layouts-grid.js";

// Centre of row r / column c; .5 is the line between two cells
const X = (c) => (c - (PLAN_W - 1) / 2) * CELL_W;
const Z = (r) => (r - (PLAN_H - 1) / 2) * CELL_D;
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
function buildLobby(f) {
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
  f.place("planter_tree", -13.55, 3.72);
  f.place("console_table", -7.92, 7.25, 90);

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
  f.place("planter_box", 14.96, 0.6, 90);
  f.place("planter_box", 13.88, 3.48, 60);
  f.place("planter_tree", 3.3, -7.7);
  f.place("planter_tree", -3.6, -7.7);
  f.place("entrance_door", 0, 9.0);
  for (const s of [-1, 1]) f.place("planter_box", s * 3.3, 8.75, 0);

  // Floor finishes: entrance mat, lounge rugs, hazard floor, lotus inlay
  f.rug(0, 7.9, 3.4, 1.5, floorMaterial("rug", 0x6d747a));
  f.rug(X(4), Z(7.5), 5.0, 3.2, floorMaterial("rug", 0x8d9aa0));
  f.rug(X(10.5), 5.0, 6.6, 4.4, floorMaterial("rug", 0xa89a86));
  f.rug(6.45, -6.0, 5.2, 4.9, finish(0xffffff, 0.65, { map: f.hazardTexture() }));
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
    floor: "marble",
    zones: [
      { rows: [7, 8], cols: [3, 5], cost: 2 },  // west lounge
      { rows: [7, 8], cols: [9, 12], cost: 2 }, // east lounge
      { rows: [8, 9], cols: [6, 7], cost: 3 },  // people coming in
    ],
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

// ------------------------------------------------------------------ T10-T26: open office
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

function buildOpenOffice(f) {
  const sign = buildCore(f);

  const carpets = [floorMaterial("rug", 0x7f909c), floorMaterial("rug", 0x8c9a8d), floorMaterial("rug", 0xa0958a)];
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
  f.rug(5.7, -6.0, 3.6, 4.9, floorMaterial("rug", 0x5f6d78));

  // Print corner behind the stairs
  f.place("office_printer", 8.2, -7.55);
  f.place("recycle_bin", 9.3, -7.2);

  // Pantry
  f.rug(7.4, 4.95, 8.4, 3.9, floorMaterial("oak"));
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
  f.rug(-10.7, Z(7.5), 2.5, 3.0, floorMaterial("rug", 0x7f909c));

  // Along the glass
  f.place("phone_booth", 13.7, -3.02, -90);
  f.place("phone_booth", 13.7, -1.9, -90);
  f.place("locker", -0.95, -8.95);
  f.place("locker", 0.95, -8.95);
  f.place("whiteboard", X(8) + 0.05, -8.7);
  f.place("planter_box", -3.0, -8.95);
  for (const [x, z] of [[12.3, -5.0], [13.5, 3.7], [-13.55, -3.75], [-13.55, 3.72], [9.7, 6.75]]) f.place("planter_tree", x, z);

  for (const [r, c, turn] of [[1, 1], [1, 2], [0, 3], [9, 3, 180], [9, 10, 180]]) f.place("charging_dock", ...cell(r, c), turn);

  return {
    sign,
    floor: "office_tile",
    zones: [
      { rows: [0, 2], cols: [9, 10], cost: 2 }, // meeting room
      { rows: [7, 8], cols: [1, 1], cost: 2 },  // lounge
      { rows: [7, 8], cols: [9, 12], cost: 3 }, // pantry
    ],
    labels: [
      { text: "Trạm sạc Robot", pos: [-8.6, 2.0, -6.4] },
      { text: "Sảnh thang máy", pos: [-10.2, 2.2, 0.6] },
      { text: "Khu làm việc A", pos: [-2.85, 1.9, -4.9] },
      { text: "Khu làm việc B", pos: [2.85, 1.9, 0] },
      { text: "Khu làm việc C", pos: [-2.85, 1.9, 5.2] },
      { text: "Phòng họp", pos: [6.0, 2.7, -4.6] },
      { text: "Khu in ấn", pos: [8.9, 1.9, -5.2] },
      { text: "Buồng gọi điện", pos: [13.2, 2.7, -2.4] },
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

// ------------------------------------------------------------------ T49: Skydeck
function buildSkydeck(f) {
  const sign = buildCore(f);

  // A ring of cells along the glass stays free; telescopes and panels stand between it and the window
  for (const s of [-1, 1]) {
    const turn = s < 0 ? 0 : 180; // the viewer looks outwards
    for (const [x, z] of [[-5.7, 8.5], [-1.9, 8.75], [1.9, 8.75], [5.7, 8.5]]) f.place("telescope", x, s * z, turn);
    for (const [x, z] of [[-3.8, 8.7], [0, 8.9], [3.8, 8.7]]) f.place("view_panel", x, s * z, turn);
  }
  f.place("telescope", -8.9, -7.45, 25);
  f.place("telescope", 10.9, -6.1, -45);
  f.place("telescope", 14.35, 2.4, -90);

  // Arrival: tickets, queue, information
  f.place("ticket_counter", -10.75, Z(7.5), 90);
  f.place("office_chair", -11.75, 4.4, 80);
  f.place("office_chair", -11.75, 5.5, 100);
  f.place("queue_barrier", X(1.5), 4.1, 90);
  f.place("queue_barrier", X(1.5), 5.75, 90);
  for (const s of [-1, 1]) f.place("info_kiosk", X(2.5), s * 1.65, -90);
  f.place("charging_dock", ...cell(1, 1));
  f.place("charging_dock", ...cell(1, 2));

  // Exhibition: city model in the middle, photo spot and history panels behind it
  f.place("city_model", 0, 0);
  f.place("photo_backdrop", -5.7, Z(1.5));
  f.place("exhibit_panel", -0.95, Z(1.5));
  f.place("exhibit_panel", 1.45, Z(1.5));
  f.place("exhibit_panel", X(4), 0, 90);
  f.place("exhibit_panel", X(9), 0, 90);
  f.place("island_sofa", ...cell(7, 4));
  f.place("island_sofa", ...cell(7, 6));

  // Souvenir shop
  f.place("souvenir_table", 5.7, Z(1.5));
  f.place("souvenir_shelf", 8.72, -5.0, -90);
  f.place("planter_tree", 12.2, -4.95);

  // Sky Cafe
  f.place("cafe_counter", 11.75, 4.2, -90);
  for (const [r, c] of [[7, 8], [7, 10], [8, 9], [8, 11]]) {
    const [x, z] = cell(r, c);
    f.place("cafe_table", x, z);
    for (const s of [-1, 1]) f.place("cafe_chair", x + s * 0.62, z + s * 0.05, -s * 90 + r * 4);
  }
  f.place("recycle_bin", 9.8, 6.75, 145);

  for (const [x, z] of [[13.1, -4.3], [-13.55, -3.75], [-13.55, 3.72], [13.5, 3.7], [-8.6, 7.5]]) f.place("planter_tree", x, z);

  f.rug(7.0, 5.0, 9.6, 4.3, floorMaterial("oak"));
  f.rug(5.9, Z(1.5) + 0.05, 5.0, 3.0, floorMaterial("terrazzo"));
  f.rug(0, 0, 5.0, 3.9, floorMaterial("rug", 0x8796a3));
  f.rug(-5.7, -3.75, 4.2, 1.9, floorMaterial("rug", 0x8796a3));
  f.rug(X(5), Z(7), 6.6, 2.9, floorMaterial("rug", 0x6f8a8c));

  return {
    sign,
    floor: "carpet",
    zones: [
      { rows: [2, 2], cols: [3, 4], cost: 2 },  // photo spot
      { rows: [7, 7], cols: [4, 6], cost: 2 },  // sofas
      { rows: [0, 0], cols: [3, 10], cost: 3 }, // visitors at the north window
      { rows: [7, 8], cols: [8, 11], cost: 3 }, // Sky Cafe
    ],
    labels: [
      { text: "Sa bàn thành phố", pos: [0, 2.2, -1.5] },
      { text: "Đài quan sát phía Bắc", pos: [0, 2.5, -8.0] },
      { text: "Đài quan sát phía Nam", pos: [0, 2.2, 8.0] },
      { text: "Góc chụp ảnh", pos: [-5.7, 3.0, -3.8] },
      { text: "Quầy lưu niệm", pos: [6.2, 2.4, -3.4] },
      { text: "Sky Cafe", pos: [6.65, 2.1, 5.6] },
      { text: "Quầy vé", pos: [-9.4, 2.0, 5.0] },
      { text: "Sảnh thang máy", pos: [-10.2, 2.2, 0.6] },
      { text: "Trạm sạc Robot", pos: [-9.5, 2.0, -5.6] },
    ],
    robots: [
      { type: "quiet_clean", home: cell(1, 1) },
      { type: "heavy_clean", home: cell(1, 2) },
      { type: "maint_bot", home: cell(2, 2) },
    ],
    people: [
      { shirt: 0xec4899, path: walk([-7.4, -7.4 + 0.3], [6.6, -7.4 + 0.3]) },
      { shirt: 0xf59e0b, path: walk([-6.4, 7.5], [6.4, 7.5]) },
      { shirt: 0x3b82f6, path: walk([-10.4, Z(3)], [X(8), Z(3)], [X(8), Z(6)], [-8.4, Z(6)]) },
      { shirt: 0x10b981, path: walk([-5.7, Z(2) + 0.4], [-5.7, Z(3)], [X(5), Z(3)]) },
      { shirt: 0xf8fafc, path: walk([10.4, 2.4], [10.4, 5.6]) },
      { shirt: 0x8b5cf6, path: walk([X(10), Z(3)], [X(10), Z(6)]) },
    ],
    isRestricted: () => false,
  };
}

// ------------------------------------------------------------------ T52: Sky Bar and helipad
const PAD_X = RX + 5.6; // centre of the landing pad, off the east side of the floor
const DECK_X = 7.6;     // glass line between the bar and the open deck

function buildHelipad(f) {
  const sign = buildCore(f);

  // Bar: shelf, staff aisle, counter, stools
  const barX = X(4.5);
  f.place("bar_shelf", barX, -6.6);
  f.place("bar_counter", barX, -4.9);
  for (let i = 0; i < 6; i++) f.place("bar_stool", barX - 1.85 + i * 0.74, -4.2, i * 9);
  // Music
  f.place("dj_booth", X(7.5), -6.0);
  f.place("dance_floor", X(7.5), -3.45);
  // Standing tables
  for (const [r, c] of [[1, 10], [3, 10], [5, 5], [5, 8], [4, 3]]) {
    const [x, z] = cell(r, c);
    f.place("cocktail_table", x, z);
    for (const s of [-1, 1]) f.place("bar_stool", x + s * 0.56, z + s * 0.08, s * 20);
  }

  // Lounges
  f.place("sofa", X(4) - 1.6, Z(7.5), 90);
  f.place("sofa", X(4) + 1.6, Z(7.5), -90);
  f.place("coffee_table", X(4), Z(7.5), 90);
  f.place("floor_lamp", X(4) - 1.2, 6.65, 20);
  f.place("corner_sofa", X(8.5), 4.2);
  f.place("coffee_table", X(8.5), 6.12);
  f.place("floor_lamp", X(9.5) + 0.35, 3.45, 180);
  f.place("lounge_chair", -11.9, 5.2, 115);
  f.place("lounge_chair", -13.36, 3.65, 70);

  // Arrival
  f.place("host_stand", X(2.5), -1.65, -90);
  f.place("planter_box", X(2.5), 3.4, 90);
  f.place("queue_barrier", X(2.5), -3.45, 90);
  f.place("charging_dock", ...cell(1, 1));
  f.place("charging_dock", ...cell(1, 2));
  f.place("high_table", 0, 8.75);
  for (const dx of [-0.48, 0.48]) f.place("bar_stool", dx, 8.2);
  for (const [x, z] of [[-13.55, -3.75], [-8.4, 7.6], [4.6, -8.5], [-5.2, 8.6], [5.6, 8.3]]) f.place("planter_tree", x, z);

  // Open deck, staff only. One gate in the glass line.
  f.wall([DECK_X, -8.35], [DECK_X, 0], { glass: true });
  f.wall([DECK_X, 1.65], [DECK_X, 8.35], { glass: true });
  f.place("safety_cabinet", 8.55, -7.35);
  f.place("planter_tree", 10.6, -5.9);
  f.place("ground_cart", ...cell(1, 11), 20);
  f.place("charging_dock", ...cell(7, 11), 90);
  f.place("planter_bench", 11.35, Z(7.5));
  for (const degrees of [17, 24.5, 32.5, 41.5, 51.5]) { // railing follows the curved edge
    const a = THREE.MathUtils.degToRad(degrees), x = Math.cos(a) * (RX - 0.35), z = Math.sin(a) * (RZ - 0.35);
    f.place("safety_rail", x, z, THREE.MathUtils.radToDeg(Math.atan2(-Math.cos(a) * RZ, -Math.sin(a) * RX)));
  }

  // Landing pad. Its deck is 0.7 above its own base, so it is sunk to floor level.
  f.box("m3Slate", [RX - 3, PAD_X - 5.5], [-0.72, 0.004], [-3.1, 3.1], { solid: false });
  f.place("helipad", PAD_X, 0, 90, { y: -0.69 });
  f.place("helicopter", PAD_X, 0, -70, { y: 0.02 });
  const turn = THREE.MathUtils.degToRad(-70);
  f.spin("helicopter_rotor", PAD_X + Math.sin(turn) * 1.35, 3.02, Math.cos(turn) * 1.35);
  f.place("windsock", PAD_X - 3.6, -5.0, 0, { y: 0.02 });

  f.rug((DECK_X + RX) / 2, 0, RX - DECK_X - 0.1, 19, floorMaterial("concrete"));
  f.rug(barX, -4.6, 6.0, 5.2, floorMaterial("rug", 0x3a3f4a));
  f.rug(X(4), Z(7.5), 5.0, 3.2, floorMaterial("rug", 0x5b4a5c));
  f.rug(X(8.5), 5.0, 4.4, 4.2, floorMaterial("rug", 0x51606b));
  f.rug(X(10.9), Z(5), 0.9, 1.6, finish(0xd9a92f, 0.7), { y: 0.02 });

  return {
    sign,
    floor: "oak",
    zones: [
      { rows: [1, 3], cols: [3, 6], cost: 2 }, // bar
      { rows: [7, 8], cols: [3, 5], cost: 2 }, // west VIP
      { rows: [7, 8], cols: [8, 9], cost: 2 }, // east VIP
      { rows: [2, 3], cols: [7, 8], cost: 3 }, // dance floor
    ],
    labels: [
      { text: "Sky Bar", pos: [barX, 2.9, -3.6] },
      { text: "Sàn nhạc", pos: [X(7.5), 2.2, -3.4] },
      { text: "Khu VIP phía Tây", pos: [X(4), 1.9, 5.0] },
      { text: "Khu VIP phía Đông", pos: [X(8.5), 1.9, 5.0] },
      { text: "Sảnh thang máy", pos: [-10.2, 2.2, 0.6] },
      { text: "Trạm sạc Robot", pos: [-9.5, 2.0, -5.6] },
      { text: "Sân chờ trực thăng (Hạn chế)", pos: [10.6, 2.0, 1.6], restricted: true },
      { text: "Helipad Bitexco (H)", pos: [PAD_X, 4.6, 0], restricted: true },
    ],
    robots: [
      { type: "maint_bot", home: cell(7, 11) },
      { type: "quiet_clean", home: cell(1, 1) },
      { type: "heavy_clean", home: cell(1, 2) },
    ],
    people: [
      { shirt: 0x3b82f6, path: walk([-10.4, Z(5)], [X(4), Z(5)], [X(4), Z(3)], [X(9), Z(3)]) },
      { shirt: 0xec4899, path: walk([X(7), Z(2)], [X(8), Z(3)]) },
      { shirt: 0x1f2937, path: walk([barX - 2, Z(1)], [barX + 2, Z(1)]) },
      { shirt: 0xf59e0b, path: walk([X(4), Z(6)], [X(10), Z(6)]) },
      { shirt: 0xf97316, path: walk([X(11), Z(5)], [PAD_X - 6, 1.2]) },
    ],
    isRestricted: (x) => x > DECK_X,
    flag: [PAD_X + 6.9, 0], // flagpole on the far side of the pad
  };
}

export const PLANS = {
  lobby: buildLobby, office_open: buildOpenOffice, skydeck: buildSkydeck, helipad: buildHelipad,
  ...gridPlans(buildCore),
};
