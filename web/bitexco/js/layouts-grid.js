// The nine layouts that are drawn as a character map: car park, mall, food court, VIP restaurant, classrooms,
// library, office with rooms, executive office and plant rooms. gridPlans() turns them into plans like the ones in layouts.js.
//
// map: 10 rows x 14 columns, seen from above. Row 0 is the back of the floor, row 9 is nearest the
//      camera. " " is where the outer wall cuts the cells, "." is free, "#" is the elevator or the stairs (same place on
//      every floor), and any other character is the piece named in `legend`. The grid of the robots has one more row or
//      column on every side, along the outer wall, so on the screen all numbers are one higher than here.
// legend: a string is a model of web/models, a function returns a piece of furniture.js as [F.mkName, ...arguments].
//      The function gets the number of the piece (0, 1, 2...) and the furnisher.
// build(k): what does not fit in one cell. Rows and columns may be fractions: 2.5 is the line between 2 and 3.
// zones: painted areas; `cost` is the price of driving into one of their cells (a normal cell costs 1). Like restricted
//      areas they go on to the outer wall when they reach the first or last row or column.
// rooms: [name, [row, col]]; the cell is where a robot stops when sent to that room.
// robots: [type, [row, col]] of the cell a robot waits on.

import * as F from "./furniture.js";
import { planCell, planToPos, posToCell, wallAt } from "./grid.js";

const OUTER = -1.5; // a wall that starts at this row is built against the outer wall
const plant = () => [F.mkPlant];
const inRect = ({ rows, cols }, [r, c]) => r >= rows[0] && r <= rows[1] && c >= cols[0] && c <= cols[1];
const SHIRTS = [0x3b82f6, 0xec4899, 0xf59e0b, 0x10b981, 0xf8fafc, 0x8b5cf6];

const LAYOUTS = {
  parking: {
    floor: "concrete",
    shell: "concrete",
    map: [
      "   ........   ",
      " EEE...P..... ",
      " ...........# ",
      "#...........##",
      "#...........##",
      "#..........K..",
      "#..MMM........",
      " ......P..... ",
      " .MMMM....... ",
      "   ........   ",
    ],
    legend: { E: "charging_dock", P: () => [F.mkPillar], K: () => [F.mkGuardBooth], M: () => [F.mkMotorbikes] },
    build(k) {
      const colors = [0xe2e8f0, 0x991b1b, 0x1e3a8a, 0x3f3f46, 0xf8fafc, 0x0f766e, 0xca8a04, 0x475569];
      const cars = [...[5, 6, 8, 9, 10].map((col) => [1.5, col, 0]), ...[8, 9, 10].map((col) => [7.5, col, 180])];
      cars.forEach(([row, col, facing], i) => {
        k.put([F.mkCar, colors[i]], row, col, facing);
        for (const side of [-0.5, 0.5]) k.paint([row - 1, col + side], [row + 1, col + side], 0xf8fafc);
      });
    },
    zones: [{ kind: "ramp", rows: [5, 7], cols: [12, 13], cost: 3 }], // where cars drive in and out
    ramps: true, // beside the floor, see garage.js
    rooms: [["Trạm sạc Robot", [1, 2]], ["Khu ô tô", [4, 7]], ["Khu xe máy", [7, 4]], ["Dốc ra vào", [7, 12]]],
    robots: [["quiet_clean", [1, 1]], ["heavy_clean", [1, 2]], ["maint_bot", [1, 3]]],
    people: 2,
  },

  mall: {
    floor: "terrazzo",
    map: [
      "   ........   ",
      " RR.SS.GG.... ",
      " ...........# ",
      "#.T..T..T...##",
      "#...........##",
      "#...P..K..P...",
      "#.............",
      " SS.RR.GG.TT. ",
      " ............ ",
      "   ........   ",
    ],
    legend: {
      R: () => [F.mkClothesRack], S: () => [F.mkBookshelf], G: () => [F.mkGadgetTable], T: () => [F.mkDisplayTable],
      K: () => [F.mkKiosk], P: plant,
    },
    build(k) {
      for (const line of [3.5, 6.5, 9.5]) {
        k.wall([OUTER, line], [2.6, line], { height: 1.9 });
        k.wall([6.6, line], [8.6, line], { height: 0.9 });
      }
      for (const col of [10, 11]) k.back([F.mkCheckout], col, 1.98, 0.8);
    },
    zones: [
      { kind: "rug", rows: [1, 2], cols: [1, 3], cost: 2, color: 0x9d5c78 },
      { kind: "crowd", rows: [4, 5], cols: [5, 8], cost: 3 },
    ],
    rooms: [["Thời trang", [2, 2]], ["Nhà sách", [2, 5]], ["Điện máy", [2, 8]], ["Thu ngân", [2, 10]], ["Giày dép", [8, 2]], ["Đồ gia dụng", [8, 8]]],
    robots: [["quiet_clean", [4, 2]], ["heavy_clean", [6, 2]], ["maint_bot", [6, 3]]],
    people: 6,
  },

  dining: {
    floor: "terrazzo",
    map: [
      "   ........   ",
      " ............ ",
      " ...........# ",
      "#..O.O.O.O..##",
      "#...........##",
      "#..O.O.O.O.O..",
      "#.............",
      " ..O.O.O.O.O. ",
      " .G.......... ",
      "   ........   ",
    ],
    legend: { O: () => [F.mkDiningSet], G: () => [F.mkTrayStation] },
    build(k) {
      k.put([F.mkFoodStall, "PHỞ BÒ", 0xb91c1c], 1, 2.5);
      k.put([F.mkFoodStall, "CƠM TẤM", 0x15803d], 1, 5.5);
      k.put([F.mkFoodStall, "CÀ PHÊ", 0x92400e], 1, 8.5);
    },
    zones: [{ kind: "crowd", rows: [2, 2], cols: [2, 9], cost: 3 }, { kind: "hazard", rows: [0, 0], cols: [3, 10] }],
    restricted: [{ rows: [0, 0], cols: [3, 10] }],
    rooms: [["Quầy gọi món", [2, 5]], ["Bếp", [0, 6]], ["Khu bàn ăn", [6, 7]], ["Nơi trả khay", [8, 3]]],
    robots: [["quiet_clean", [4, 2]], ["heavy_clean", [6, 2]], ["maint_bot", [6, 3]]],
    people: 6,
  },

  dining_vip: {
    floor: "marble_inlay",
    map: [
      "   ........   ",
      " EE........WW ",
      " ...........# ",
      "#...........##",
      "#.HO..O.O.O.##",
      "#.............",
      "#..O..G......P",
      " P........... ",
      " ..B.B....... ",
      "   ........   ",
    ],
    legend: {
      E: "charging_dock", P: "planter_tree", W: () => [F.mkWineWall], H: () => [F.mkHostDesk],
      O: (n) => [F.mkFineTable, n % 2 ? 0x14503c : 0x7f1d2d], G: () => [F.mkGrandPiano], B: () => [F.mkBooth],
    },
    build(k) {
      // Two private rooms behind glass, the wine cellar next to them
      for (const line of [2.5, 6.5, 10.5]) k.wall([OUTER, line], [2.5, line], { glass: true, height: 1.9 });
      for (const [from, to] of [[2.5, 3.5], [5.5, 7.5], [9.5, 10.5]]) k.wall([2.5, from], [2.5, to], { glass: true, height: 1.9 });
      k.put([F.mkBanquetTable, 3.0, 0x14503c], 1, 4.5);
      k.put([F.mkBanquetTable, 3.0, 0x7f1d2d], 1, 8.5);
      // Lounge
      k.model("corner_sofa", 7.05, 9.5);
      k.model("coffee_table", 8.2, 9.5);
      k.model("floor_lamp", 6.6, 10.95, 180);
      k.model("lounge_chair", 8, 11.2, -70);
    },
    zones: [
      { kind: "rug", rows: [0, 2], cols: [3, 6], cost: 2, color: 0x3a1a22 },   // private rooms
      { kind: "rug", rows: [0, 2], cols: [7, 10], cost: 2, color: 0x17352b },
      { kind: "rug", rows: [5, 5], cols: [1, 4], cost: 2, color: 0x7f1d2d },   // red carpet from the lifts to the piano
      { kind: "rug", rows: [5, 7], cols: [5, 7], cost: 2, color: 0x7f1d2d },
      { kind: "rug", rows: [7, 8], cols: [8, 11], cost: 2, color: 0x2f3b52 },  // lounge
      { kind: "crowd", rows: [3, 3], cols: [3, 10], cost: 3 },                 // waiters
    ],
    restricted: [{ rows: [0, 2], cols: [11, 13] }],
    rooms: [
      ["Quầy đón khách", [3, 2]], ["Phòng VIP 1", [2, 4]], ["Phòng VIP 2", [2, 9]], ["Hầm rượu", [2, 11]],
      ["Đàn piano", [5, 6]], ["Ghế bọc cong", [7, 4]], ["Khu lounge", [7, 11]],
    ],
    robots: [["quiet_clean", [1, 1]], ["heavy_clean", [1, 2]], ["maint_bot", [6, 2]]],
    people: 5,
  },

  classroom: {
    floor: "office_tile",
    map: [
      "   ........   ",
      " EE........L. ",
      " ...........# ",
      "#.dd.d.dd.d.##",
      "#...........##",
      "#.dd.d.dd.d...",
      "#.............",
      " .dd.d.dd.d.. ",
      " P..........P ",
      "   ........   ",
    ],
    legend: { E: "charging_dock", L: "locker", P: plant, d: () => [F.mkStudentDesk] },
    build(k) {
      k.put([F.mkBoard, "Tìm đường: BFS, DFS, UCS"], -0.4, 4);
      k.put([F.mkBoard, "A*: f(n) = g(n) + h(n)"], -0.4, 9);
      for (const col of [5, 10]) k.put([F.mkOfficeDesk], 1, col, 180); // the teacher faces the class
      k.wall([OUTER, 6.5], [7.5, 6.5], { glass: true, height: 1.65 });
      k.wall([2.5, 1.5], [7.5, 1.5], { glass: true, height: 1.65 });
      for (const [from, to] of [[1.5, 3.5], [4.5, 8.5], [9.5, 11.5]]) k.wall([7.5, from], [7.5, to], { height: 0.9 });
    },
    zones: [{ kind: "crowd", rows: [8, 8], cols: [3, 10], cost: 3 }], // corridor at break time
    rooms: [["Phòng học 1", [4, 4]], ["Phòng học 2", [4, 9]], ["Bục giảng 1", [2, 4]], ["Bục giảng 2", [2, 9]], ["Tủ đồ", [2, 11]], ["Hành lang", [8, 6]]],
    robots: [["quiet_clean", [1, 1]], ["heavy_clean", [1, 2]], ["maint_bot", [8, 2]]],
    people: 5,
  },

  library: {
    floor: "oak",
    map: [
      "   ........   ",
      " EE.......... ",
      " ..SSS.SSS..# ",
      "#...........##",
      "#..SSS.SSS..##",
      "#.............",
      "#.C..........P",
      " ..........AA ",
      " .DD......... ",
      "   ........   ",
    ],
    legend: {
      E: "charging_dock", S: () => [F.mkBookStack], C: () => [F.mkCheckout], D: () => [F.mkOfficeDesk],
      A: () => [F.mkArmchair, 0x0f766e], P: plant,
    },
    build(k) {
      for (let col = 3; col <= 10; col++) k.back([F.mkBookshelf], col, 1.84, 0.54);
      for (const row of [6, 8]) for (const col of [5.5, 8.5]) k.put([F.mkReadingTable], row, col);
      k.model("floor_lamp", 6.5, 11.5, 180);
    },
    zones: [{ kind: "rug", rows: [6, 8], cols: [5, 9], cost: 2, color: 0x7c5a44 }],
    rooms: [["Quầy thủ thư", [7, 2]], ["Máy tra cứu", [9, 3]], ["Kệ sách", [3, 6]], ["Bàn đọc", [7, 7]], ["Góc đọc yên tĩnh", [8, 11]]],
    robots: [["quiet_clean", [1, 1]], ["heavy_clean", [1, 2]], ["maint_bot", [3, 2]]],
    people: 4,
  },

  office_rooms: {
    floor: "office_tile",
    map: [
      "   .L...VVV   ",
      " ....X....... ",
      " .......VVV.# ",
      "#...........##",
      "#...........##",
      "#............P",
      "#.............",
      " .DD.D.DD.DD. ",
      " ............ ",
      "   ........   ",
    ],
    legend: {
      L: () => [F.mkCabinet], X: () => [F.mkExecDesk], V: (n, f) => [F.mkServerRack, f.leds], P: plant,
      D: (n) => (n % 2 ? [F.mkOfficeDesk] : [F.mkOfficeDesk, 0xfbbf24]),
    },
    build(k) {
      k.put([F.mkMeetingTable, 3.0, 1.2], 1, 2.5);
      for (const line of [3.5, 6.5, 10.5]) k.wall([OUTER, line], [3.5, line], { height: 1.7, glass: line !== 6.5 });
      k.wall([3.5, 1.5], [3.5, 3.5], { height: 1.7, glass: true });
      k.wall([3.5, 3.5], [3.5, 5.5], { height: 1.7, glass: true });
      k.wall([3.5, 7.5], [3.5, 10.5], { height: 1.7 });
      k.wall([5.5, 2.5], [5.5, 5.5], { height: 0.9 });
      k.wall([5.5, 6.5], [5.5, 9.5], { height: 0.9 });
      for (const line of [5.5, 6.5]) k.wall([5.5, line], [8.6, line], { height: 0.9 });
    },
    zones: [
      { kind: "rug", rows: [0, 3], cols: [4, 6], cost: 2, color: 0x5d5470 },
      { kind: "hazard", rows: [0, 3], cols: [7, 10] },
    ],
    restricted: [{ rows: [0, 3], cols: [7, 10] }],
    rooms: [["Phòng họp", [2, 2]], ["Phòng quản lý", [2, 5]], ["Phòng server", [3, 9]], ["Phòng kế toán", [6, 4]], ["Phòng kinh doanh", [6, 8]]],
    robots: [["quiet_clean", [4, 2]], ["heavy_clean", [5, 2]], ["maint_bot", [5, 3]]], // not in front of a door
    people: 3,
  },

  office_exec: {
    floor: "oak",
    map: [
      "   ..B.....   ",
      " ..X......... ",
      " ...........# ",
      "#.A.A.......##",
      "#...........##",
      "#.............",
      "#..D.D........",
      " ............ ",
      " ......A..... ",
      "   ........   ",
    ],
    legend: { B: () => [F.mkBookshelf], X: () => [F.mkExecDesk], A: () => [F.mkArmchair], D: () => [F.mkOfficeDesk, 0xf5b942] },
    build(k) {
      k.put([F.mkPlant], 1.1, 12.65);
      k.wall([OUTER, 5.5], [3.5, 5.5], { glass: true, height: 1.9 });
      k.wall([3.5, 1.5], [3.5, 4.5], { glass: true, height: 1.9 });
      k.wall([3.5, 6.5], [3.5, 9.5], { glass: true, height: 1.9 });
      k.put([F.mkMeetingTable, 6.0, 1.4, 0x5b3a24], 1, 8.5);
      k.put([F.mkSofa, 0x5b3a24, 3.0], 6, 9.5);
      k.put([F.mkTable, 2.0, 1.0, 0.46, true], 7, 9.5);
    },
    zones: [
      { kind: "rug", rows: [1, 3], cols: [2, 5], cost: 2, color: 0x7f1d1d },
      { kind: "rug", rows: [6, 8], cols: [7, 11], cost: 2, color: 0x3f4d63 },
    ],
    rooms: [["Phòng giám đốc", [2, 3]], ["Phòng họp cổ đông", [3, 8]], ["Thư ký", [5, 4]], ["Khu tiếp khách", [8, 9]]],
    robots: [["quiet_clean", [4, 2]], ["heavy_clean", [5, 2]], ["maint_bot", [5, 3]]],
    people: 2,
  },

  mechanical: {
    floor: "lab_epoxy",
    shell: "concrete",
    map: [
      "   ........   ",
      " ............ ",
      " ...........# ",
      "#..U.U.U....##",
      "#...........##",
      "#.............",
      "#..Y.Y..ZZZ...",
      " ............ ",
      " ............ ",
      "   ........   ",
    ],
    legend: { U: () => [F.mkWaterTank], Y: () => [F.mkPump], Z: () => [F.mkElectricCabinet] },
    build(k) {
      // Two mains under the ceiling, both leave through it at the far end. A piece that comes down to a machine is a
      // pipe of its own, so that only the piece itself is in the way of a robot and not everything below the main.
      const COLD = "m3PipeBlue", HOT = "m3PipeRed", low = 2.5, high = 2.75;
      const [left, coldZ] = planToPos([2, 2]), [coldEnd] = planToPos([2, 10]), [hotEnd, hotZ] = planToPos([5, 11]);
      k.pipe(COLD, 0.1, [left, low, coldZ], [coldEnd, low, coldZ], [coldEnd, 3.2, coldZ]);
      k.pipe(HOT, 0.1, [left, high, hotZ], [hotEnd, high, hotZ], [hotEnd, 3.2, hotZ]);
      for (const col of [3.5, 6.5, 9.5]) {
        k.put([F.mkChiller], 1, col);
        const [x, middle] = planToPos([1, col]), z = middle + 0.75; // where the chiller has its two flanges
        for (const [mat, from, y, main, down] of [[COLD, x - 1.84, low, coldZ, 0.27], [HOT, x - 1.68, high, hotZ, 0.5]]) {
          k.branch(mat, 0.06, [from, y, main], [from, y, z], [from, 1.4, z]);
          k.pipe(mat, 0.06, [from, 1.4, z], [from, down, z], [x - 1.53, down, z]);
        }
      }
      for (const col of [3, 5, 7]) { // the filling pipe of a water tank
        const [x, z] = planToPos([3, col]);
        k.branch(COLD, 0.05, [x + 0.88, low, coldZ], [x + 0.88, low, z + 0.3], [x + 0.88, 2.02, z + 0.3]);
      }
      for (const col of [3, 5]) { // the outlet of a pump
        const [x, z] = planToPos([6, col]);
        k.branch(HOT, 0.075, [x + 0.46, high, hotZ], [x + 0.46, high, z - 0.12], [x + 0.46, 1.68, z - 0.12]);
      }
    },
    zones: [{ kind: "grate", rows: [4, 5], cols: [4, 8], cost: 2 }],
    restricted: [{ rows: [0, 9], cols: [0, 13] }],
    staffOnly: true, // everything is restricted, so the room labels are not marked one by one
    rooms: [["Máy lạnh trung tâm", [2, 5]], ["Bồn nước", [4, 4]], ["Máy bơm", [7, 4]], ["Tủ điện chính", [7, 9]], ["Lối lên mái", [5, 12]]],
    robots: [["maint_bot", [4, 2]]],
    people: 0,
  },
};

function toPlan(layout, buildCore) {
  const isRestricted = (cell) => (layout.restricted ?? []).some((area) => inRect(area, cell));
  return (f) => {
    const sign = buildCore(f);
    for (const zone of layout.zones) {
      if (zone.kind === "crowd") continue; // people are not painted on the floor
      f.add([F.mkArea, zone], 0, 0);
    }

    const counts = {};
    layout.map.forEach((line, r) => [...line].forEach((char, c) => {
      if (" .#".includes(char)) return;
      const n = (counts[char] = (counts[char] ?? -1) + 1), piece = layout.legend[char], at = planToPos([r, c]);
      if (typeof piece === "string") f.place(piece, ...at);
      else f.add(piece(n, f), ...at);
    }));

    const line = (from, to, thickness, height, y, color) => {
      const [x0, z0] = planToPos(from), [x1, z1] = planToPos(to);
      f.add([F.mkBlock, Math.abs(x1 - x0) + thickness, height, Math.abs(z1 - z0) + thickness, y, color], (x0 + x1) / 2, (z0 + z1) / 2);
    };
    layout.build({
      put: (piece, row, col, degrees) => f.add(piece, ...planToPos([row, col]), degrees),
      // Against the outer wall at the back. w x d: size of the piece
      back(piece, col, w, d) {
        const [x] = planToPos([0, col]);
        f.add(piece, x, 0.03 + d / 2 - wallAt(Math.abs(x) + w / 2));
      },
      model: (kind, row, col, degrees) => f.place(kind, ...planToPos([row, col]), degrees),
      wall(from, to, options) {
        const [x, z] = planToPos(from);
        f.wall([x, Math.max(z, -wallAt(x))], planToPos(to), options);
      },
      paint: (from, to, color) => line(from, to, 0.07, 0.012, 0.014, color),
      pipe: (mat, radius, ...points) => f.add([F.mkPipe, mat, radius, points], 0, 0), // [x, y, z] in metres
      branch: (mat, radius, ...points) => f.add([F.mkPipe, mat, radius, points, 0.13], 0, 0), // starts inside a main
    });

    const { floor, shell, zones, staffOnly, ramps } = layout;
    return {
      sign, floor, shell, zones, staffOnly, ramps,
      labels: [
        { text: "Sảnh thang máy", pos: [-10.2, 2.2, 0.6] },
        ...layout.rooms.map(([text, cell]) => {
          const [x, z] = planToPos(cell);
          return { text, pos: [x, 2.4, z], restricted: !staffOnly && isRestricted(cell) };
        }),
      ],
      robots: layout.robots.map(([type, cell]) => ({ type, home: planToPos(cell) })),
      people: SHIRTS.slice(0, layout.people).map((shirt) => ({ shirt })), // no path: they wander from cell to cell
      isRestricted: (x, z) => isRestricted(planCell(posToCell(x, z))),
    };
  };
}

// buildCore(f) places the lifts and stairs and returns where the floor number goes
export const gridPlans = (buildCore) => Object.fromEntries(
  Object.entries(LAYOUTS).map(([id, layout]) => [id, toPlan(layout, buildCore)]));
