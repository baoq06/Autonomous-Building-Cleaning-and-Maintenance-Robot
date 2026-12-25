// Hình dạng các đồ vật. Mỗi hàm vẽ quanh gốc (0, 0), mặt trước hướng về +z,
// w là bề ngang và d là bề sâu tính bằng số ô.

const chair = (b, x, z, back, mat = 'fabric') => {
  // back = 1: lưng ghế ở phía +z, back = -1: phía -z
  b.box('darkMetal', 0.08, 0.36, 0.08, x, 0, z);
  b.box('darkMetal', 0.4, 0.05, 0.4, x, 0, z);
  b.round(mat, 0.52, 0.1, 0.5, x, 0.36, z, 0.04);
  b.round(mat, 0.5, 0.48, 0.08, x, 0.48, z + back * 0.23, 0.03);
};

const table = (b, top, w, d, x, z, h = 0.72) => {
  b.box(top, w, 0.07, d, x, h, z);
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    b.box('darkMetal', 0.06, h, 0.06, x + sx * (w / 2 - 0.08), 0, z + sz * (d / 2 - 0.08));
};

const monitor = (b, x, y, z, w = 0.62) => {
  // màn hình quay về -z
  b.box('black', 0.24, 0.03, 0.18, x, y, z);
  b.box('black', 0.05, 0.16, 0.05, x, y, z);
  b.box('black', w, 0.4, 0.05, x, y + 0.13, z);
  b.box('screen', w - 0.07, 0.33, 0.01, x, y + 0.165, z - 0.03);
};

const SPINES = ['red', 'blue', 'yellow', 'green', 'white', 'woodDark', 'fabric'];

export const PROPS = {
  // bàn học: học sinh ngồi phía sau, nhìn về mặt trước
  student_desk(b, w) {
    table(b, 'woodLight', w - 0.2, 0.75, 0, 0.45);
    for (const x of [-0.45, 0.45]) {
      chair(b, x, -0.4, -1);
      b.box('white', 0.24, 0.02, 0.32, x, 0.79, 0.45);
    }
  },
  teacher_desk(b, w) {
    b.box('wood', w - 0.3, 0.07, 0.8, 0, 0.76, 0);
    b.box('woodDark', w - 0.5, 0.6, 0.05, 0, 0.16, 0.3);
    for (const s of [-1, 1]) b.box('woodDark', 0.06, 0.76, 0.7, s * (w / 2 - 0.22), 0, 0);
    monitor(b, 0.7, 0.83, 0.1);
    b.box('blue', 0.3, 0.08, 0.22, -0.8, 0.83, 0);
  },
  // bàn làm việc: màn hình ở mặt trước, ghế phía sau
  workstation(b, w) {
    table(b, 'white', w - 0.15, 0.85, 0, 0.5);
    b.box('wood', 0.4, 0.6, 0.6, 0.62, 0.06, 0.5);
    monitor(b, -0.2, 0.79, 0.62, 0.8);
    b.box('darkMetal', 0.5, 0.03, 0.16, -0.2, 0.79, 0.25);
    b.box('white', 0.24, 0.05, 0.3, 0.55, 0.79, 0.45);
    chair(b, -0.1, -0.35, -1, 'fabricDark');
  },
  meeting_table(b, w, d) {
    b.round('wood', w - 1, 0.1, d - 1.6, 0, 0.7, 0, 0.05);
    b.box('woodDark', w - 2.4, 0.7, 0.3, 0, 0, 0);
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.95;
      chair(b, x, -1.1, -1);
      chair(b, x, 1.1, 1);
      b.box('white', 0.26, 0.02, 0.34, x, 0.8, 0.45);
    }
  },
  reading_table(b, w, d) {
    b.cyl('woodLight', 0.9, 0.08, 0, 0.7, 0, 0.9, 32);
    b.cyl('darkMetal', 0.09, 0.7);
    b.cyl('darkMetal', 0.45, 0.05);
    chair(b, 0, -1.12, -1, 'green'); chair(b, 0, 1.12, 1, 'green');
    b.box('red', 0.26, 0.06, 0.34, -0.3, 0.78, 0.1, 0.4);
    b.box('white', 0.44, 0.02, 0.3, 0.35, 0.78, -0.15, -0.2);
  },
  sofa(b, w) {
    b.round('fabric', w - 0.1, 0.36, 0.86, 0, 0.06, 0, 0.08);
    b.round('fabric', w - 0.1, 0.5, 0.24, 0, 0.36, -0.32, 0.08);
    for (const s of [-1, 1]) b.round('fabric', 0.2, 0.3, 0.8, s * (w / 2 - 0.16), 0.36, 0, 0.07);
  },
  coffee_table(b) { b.cyl('wood', 0.42, 0.06, 0, 0.36); b.cyl('darkMetal', 0.06, 0.36); b.cyl('darkMetal', 0.26, 0.04); },
  bench(b, w) {
    for (let i = 0; i < 3; i++) b.box('wood', w - 0.2, 0.06, 0.18, 0, 0.42, -0.22 + i * 0.22);
    for (const s of [-1, 1]) b.box('darkMetal', 0.08, 0.42, 0.6, s * (w / 2 - 0.4), 0, 0);
  },
  plant(b) {
    b.cyl('pot', 0.24, 0.42, 0, 0, 0, 0.32);
    b.cyl('woodDark', 0.04, 0.5, 0, 0.4);
    b.ball('leaf', 0.36, 0, 1.05, 0); b.ball('leaf', 0.26, 0.2, 0.82, 0.12);
    b.ball('leaf', 0.26, -0.18, 0.85, -0.12); b.ball('leaf', 0.22, 0.02, 1.4, 0.05);
  },
  cabinet(b, w) {
    b.box('white', w - 0.08, 1.15, 0.7, 0, 0, -0.1);
    for (let i = 0; i < w; i++) {
      const x = i - (w - 1) / 2;
      b.box('metal', 0.9, 1.03, 0.02, x, 0.06, 0.26);
      b.box('darkMetal', 0.04, 0.24, 0.04, x + 0.34, 0.5, 0.28);
    }
  },
  bookshelf(b, w) {
    b.box('woodDark', w, 0.08, 0.72, 0, 0, 0);
    b.box('woodDark', w, 0.06, 0.72, 0, 1.5, 0);
    b.box('woodDark', w, 1.5, 0.05, 0, 0, 0);
    for (let i = 0; i <= w; i++) b.box('woodDark', 0.06, 1.5, 0.72, Math.min(Math.max(i - w / 2, -w / 2 + 0.03), w / 2 - 0.03), 0, 0);
    for (let level = 0; level < 3; level++) {
      const y = 0.08 + level * 0.48;
      if (level) b.box('woodDark', w, 0.04, 0.72, 0, y - 0.04, 0);
      for (const side of [-1, 1]) for (let i = 0; i < w; i++) for (let k = 0; k < 3; k++) {
        const seed = (i * 7 + k * 5 + level * 3 + (side > 0 ? 2 : 0));
        b.box(SPINES[seed % 7], 0.27, 0.28 + (seed % 3) * 0.04, 0.24, i - w / 2 + 0.2 + k * 0.29, y, side * 0.18);
      }
    }
  },
  reception(b, w) {
    b.box('woodLight', w, 0.95, 0.5, 0, 0, 0.2);
    b.box('white', w + 0.04, 0.07, 0.62, 0, 0.95, 0.2);
    b.box('blue', w - 0.6, 0.1, 0.02, 0, 0.55, 0.46);
    monitor(b, 0.6, 1.02, 0.2, 0.55);
  },
  printer(b) {
    b.round('white', 0.75, 0.6, 0.65, 0, 0, 0); b.round('darkMetal', 0.72, 0.3, 0.62, 0, 0.6, 0);
    b.box('white', 0.45, 0.02, 0.3, 0, 0.72, 0.4); b.box('ledGreen', 0.1, 0.03, 0.02, 0.22, 0.82, 0.32);
  },
  bin(b) { b.cyl('metal', 0.24, 0.62, 0, 0, 0, 0.28); b.cyl('darkMetal', 0.29, 0.06, 0, 0.62); },
  vending(b) {
    b.box('red', 0.9, 1.7, 0.8); b.box('screen', 0.55, 1.1, 0.02, -0.12, 0.45, 0.41);
    b.box('black', 0.5, 0.16, 0.02, -0.12, 0.15, 0.41); b.box('ledGreen', 0.12, 0.08, 0.02, 0.32, 1.1, 0.41);
  },
  water_cooler(b) { b.box('white', 0.5, 0.95, 0.5); b.cyl('water', 0.2, 0.5, 0, 0.95); b.box('blue', 0.08, 0.08, 0.06, -0.1, 0.65, 0.26); b.box('red', 0.08, 0.08, 0.06, 0.1, 0.65, 0.26); },
  water_tank(b) { b.cyl('blue', 0.4, 1.1); b.cyl('darkMetal', 0.16, 0.1, 0, 1.1); b.box('metal', 0.1, 0.1, 0.24, 0, 0.2, 0.42); },
  boxes(b, w) {
    b.box('cardboard', 0.7, 0.55, 0.65, -(w - 1) / 2, 0, 0, 0.1);
    b.box('cardboard', 0.48, 0.4, 0.45, -(w - 1) / 2, 0.55, 0, -0.25);
    if (w > 1) b.box('cardboard', 0.6, 0.42, 0.6, 0.45, 0, 0, -0.12);
  },
  workbench(b, w) {
    table(b, 'wood', w - 0.1, 0.85, 0, 0, 0.8);
    b.box('red', 0.6, 0.26, 0.35, -1.1, 0.87, 0); b.cyl('yellow', 0.1, 0.24, 0.1, 0.87);
    b.box('darkMetal', 0.5, 0.1, 0.12, 0.9, 0.87, 0.1, 0.5); b.box('metal', w - 0.4, 0.05, 0.6, 0, 0.3, 0);
  },
  tool_shelf(b, w) {
    for (const y of [0.1, 0.6, 1.1]) b.box('metal', w - 0.1, 0.05, 0.7, 0, y, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box('darkMetal', 0.06, 1.45, 0.06, sx * (w / 2 - 0.08), 0, sz * 0.32);
    for (let i = 0; i < w; i++) {
      const x = i - (w - 1) / 2;
      b.box(['green', 'blue', 'yellow', 'red'][i % 4], 0.5, 0.3, 0.45, x, 0.65, 0);
      b.cyl(['white', 'yellow', 'white', 'blue'][i % 4], 0.13, 0.32, x - 0.18, 1.15, 0);
      b.cyl('blue', 0.13, 0.28, x + 0.2, 1.15, 0.05);
      b.box('cardboard', 0.65, 0.36, 0.5, x, 0.15, 0);
    }
  },
  lab_bench(b, w, d) {
    b.box('white', w - 0.3, 0.8, d - 0.5); b.box('darkMetal', w - 0.1, 0.07, d - 0.3, 0, 0.8, 0);
    b.box('metal', w - 0.6, 0.04, 0.3, 0, 1.25, 0);
    for (const s of [-1, 1]) b.box('metal', 0.05, 0.4, 0.05, s * (w / 2 - 0.35), 0.87, 0);
    for (let i = 0; i < 5; i++) b.cyl(['blue', 'green', 'red', 'yellow', 'water'][i], 0.07, 0.2, -w / 2 + 0.7 + i * (w - 1.4) / 4, 1.29, 0, 0.04, 10);
    for (const s of [-1, 1]) { // kính hiển vi và bình thí nghiệm
      b.box('black', 0.26, 0.05, 0.32, s * (w / 4), 0.87, s * 0.5);
      b.box('white', 0.08, 0.36, 0.1, s * (w / 4), 0.9, s * 0.5 - 0.08);
      b.cyl('black', 0.06, 0.24, s * (w / 4), 1.1, s * 0.5 + 0.05);
      b.cyl('water', 0.13, 0.22, -s * (w / 4), 0.87, s * 0.5, 0.05);
    }
  },
  fume_hood(b, w) {
    b.box('white', w - 0.1, 0.8, 0.85); b.box('white', w - 0.1, 0.35, 0.85, 0, 1.5, 0);
    b.box('white', w - 0.1, 0.7, 0.08, 0, 0.8, -0.38);
    for (const s of [-1, 1]) b.box('white', 0.1, 0.7, 0.85, s * (w / 2 - 0.1), 0.8, 0);
    b.box('glass', w - 0.3, 0.4, 0.03, 0, 1.1, 0.38); b.cyl('green', 0.1, 0.24, -0.5, 0.8, 0, 0.05); b.cyl('red', 0.1, 0.2, 0.4, 0.8, 0, 0.05);
    b.box('ledGreen', 0.2, 0.08, 0.02, w / 2 - 0.4, 1.62, 0.43);
  },
  fridge(b) { b.round('white', 0.85, 1.7, 0.8); b.box('darkMetal', 0.84, 0.02, 0.02, 0, 1.1, 0.4); b.box('metal', 0.05, 0.4, 0.06, 0.3, 1.2, 0.42); b.box('ledBlue', 0.14, 0.05, 0.02, -0.2, 1.5, 0.41); },
  server_rack(b, w) {
    for (let i = 0; i < w; i++) {
      const x = i - (w - 1) / 2;
      b.box('black', 0.94, 1.75, 0.85, x);
      for (let k = 0; k < 7; k++) {
        b.box('darkMetal', 0.8, 0.16, 0.02, x, 0.15 + k * 0.22, 0.43);
        b.box((i + k) % 3 ? 'ledGreen' : 'ledBlue', 0.06, 0.05, 0.02, x - 0.3, 0.2 + k * 0.22, 0.45);
        b.box((i * 2 + k) % 4 ? 'ledBlue' : 'ledGreen', 0.18, 0.03, 0.02, x + 0.2, 0.21 + k * 0.22, 0.45);
      }
    }
  },
  power_cabinet(b, w) {
    for (let i = 0; i < w; i++) {
      const x = i - (w - 1) / 2;
      b.box('metal', 0.95, 1.6, 0.7, x, 0, -0.1);
      b.box('yellow', 0.24, 0.2, 0.02, x, 1.15, 0.26);
      b.box('darkMetal', 0.05, 0.3, 0.05, x + 0.34, 0.6, 0.27);
      b.box(i % 2 ? 'ledGreen' : 'red', 0.07, 0.07, 0.03, x - 0.3, 1.4, 0.26);
    }
  },
};

// thiết bị treo tường, gốc tọa độ nằm ở mặt tường
export const WALL_DEVICES = {
  ac(b) { b.round('white', 1.5, 0.42, 0.34, 0, 1.55, 0.17, 0.05); b.box('darkMetal', 1.3, 0.05, 0.02, 0, 1.6, 0.35); b.box('ledGreen', 0.07, 0.04, 0.02, 0.6, 1.8, 0.35); },
  extinguisher(b) { b.cyl('red', 0.14, 0.55, 0, 0.45, 0.2); b.cyl('black', 0.06, 0.12, 0, 1, 0.2); b.box('red', 0.34, 0.34, 0.03, 0, 1.4, 0.03); },
};
