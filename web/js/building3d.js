// Dựng từng tầng của tòa nhà từ dữ liệu /api/building.
import * as THREE from 'three';
import { Batch } from './batch.js';
import { PROPS, WALL_DEVICES } from './props.js';

export const WALL_H = 2.1;
const T = 0.26; // độ dày tường
const FACE = { s: 0, e: Math.PI / 2, n: Math.PI, w: -Math.PI / 2 };
const DIR = { s: [0, 1], e: [1, 0], n: [0, -1], w: [-1, 0] };

const FLOOR_COLOR = {
  corridor: '#e4e2dc', classroom: '#d6bd97', office: '#8fa3ad', station: '#c3ccc4', storage: '#b9bfc0',
  lobby: '#e9dcc6', meeting: '#7f97a6', library: '#a5705c', lab: '#d3e2e2', server: '#6d7a83',
  utility: '#8b959a', study: '#d9cda9',
};
const TILE_COLOR = { '#': '#c9cfd0', H: '#7d8a90', S: '#cfd3d3', '%': '#ecd3a4', '+': '#b7a487', C: '#6fc7a4', E: '#9fb0b8' };

// nhiễu cố định theo tọa độ để màu sàn không bị phẳng
const noise = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

function canvasTexture(size, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const tileTexture = canvasTexture(128, (g, s) => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, s, s);
  g.strokeStyle = 'rgba(40,60,70,.20)'; g.lineWidth = 3; g.strokeRect(0, 0, s, s);
});

// vết bẩn: một lớp màu mỏng để thấy rõ phạm vi, thêm hạt bụi hoặc vũng nước lên trên
const stainTexture = (rgb, spots, puddles) => canvasTexture(1024, (g, s) => {
  g.fillStyle = `rgba(${rgb},.20)`; g.fillRect(0, 0, s, s);
  for (let i = 0; i < puddles; i++) {
    const x = noise(i, 1) * s, y = noise(i, 2) * s, r = 24 + noise(i, 3) * 60;
    g.fillStyle = `rgba(${rgb},.42)`; g.beginPath();
    for (let k = 0; k < 5; k++) { // vài hình tròn chồng nhau thành viền không đều
      const a = noise(i, k + 5) * 6.28, d = r * 0.7 * noise(i, k + 11), q = r * (0.45 + noise(i, k + 17) * 0.45);
      g.moveTo(x + Math.cos(a) * d + q, y + Math.sin(a) * d); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, q, 0, 6.29);
    }
    g.fill();
  }
  for (let i = 0; i < spots; i++) {
    g.fillStyle = `rgba(${rgb},${0.35 + noise(i, 23) * 0.5})`; g.beginPath();
    g.ellipse(noise(i, 21) * s, noise(i, 22) * s, 2 + noise(i, 24) ** 3 * 11, 2 + noise(i, 25) ** 3 * 7, noise(i, 26) * 3, 0, 6.29); g.fill();
  }
});

const floorMaterial = new THREE.MeshStandardMaterial({ map: tileTexture, vertexColors: true, roughness: 0.75 });
const stainMaterial = {
  vacuum: new THREE.MeshStandardMaterial({ map: stainTexture('96,72,44', 1500, 0), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, roughness: 1 }),
  mop: new THREE.MeshStandardMaterial({ map: stainTexture('38,92,122', 160, 46), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, roughness: 0.15 }),
};

// ghép nhiều ô vuông thành một mặt phẳng; uvOf và colorOf cho tọa độ hoa văn và màu của từng ô
function cellPlane(cells, y0, uvOf, colorOf) {
  const pos = [], uv = [], col = [], nor = [], idx = [];
  cells.forEach(([x, y], i) => {
    pos.push(x, y0, y, x + 1, y0, y, x + 1, y0, y + 1, x, y0, y + 1);
    nor.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
    uv.push(...uvOf(x, y), ...uvOf(x + 1, y), ...uvOf(x + 1, y + 1), ...uvOf(x, y + 1));
    if (colorOf) { const c = colorOf(x, y); for (let k = 0; k < 4; k++) col.push(c.r, c.g, c.b); }
    idx.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (colorOf) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

export class Floor3D {
  constructor(data, f) {
    this.data = data;
    this.f = f;
    this.group = new THREE.Group();
    // bên trong dùng thẳng tọa độ lưới: ô (x, y) chiếm x..x+1 theo trục X và y..y+1 theo trục Z
    this.inner = new THREE.Group();
    this.inner.position.set(-data.width / 2, 0, -data.height / 2);
    this.group.add(this.inner);

    this.of = (list) => list.filter((i) => i.floor === f);
    this.walls = this.buildWalls();
    this.wallItems = this.buildWallItems();
    this.tasks = new THREE.Group();
    this.markers = [];
    this.inner.add(this.buildFloor(), this.buildSlab(), this.walls, this.wallItems, this.buildProps(), this.buildCore(), this.tasks);
    this.buildTasks();

    // mặt phẳng vô hình để biết chuột đang ở ô nào
    this.picker = new THREE.Mesh(new THREE.PlaneGeometry(data.width, data.height).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ visible: false }));
    this.picker.userData.floor = this;
    this.group.add(this.picker);
  }

  tile(x, y) { return this.data.grid[this.f][y]?.[x]; }

  isHole(x, y) { // ô thông tầng của cầu thang
    const s = this.data.stairs;
    return this.f > 0 && x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h;
  }

  buildFloor() {
    const { data, f } = this, kinds = Object.fromEntries(data.rooms.map((r) => [r.id, r.kind]));
    const cells = [];
    for (let y = 0; y < data.height; y++) for (let x = 0; x < data.width; x++) if (!this.isHole(x, y)) cells.push([x, y]);
    const color = (x, y) => {
      const kind = kinds[data.roomAt[`${f},${x},${y}`]];
      const c = new THREE.Color(TILE_COLOR[this.tile(x, y)] ?? FLOOR_COLOR[kind] ?? '#ccc');
      return c.offsetHSL(0, 0, (noise(x, y) - 0.5) * 0.025);
    };
    const mesh = new THREE.Mesh(cellPlane(cells, 0, (x, y) => [x, y], color), floorMaterial);
    tileTexture.wrapS = tileTexture.wrapT = THREE.RepeatWrapping;
    mesh.receiveShadow = true;
    return mesh;
  }

  buildSlab() {
    const { width: W, height: H, stairs: s } = this.data, b = new Batch(), t = 0.45, y = -t - 0.01;
    const slab = (x0, z0, x1, z1) => b.box('slab', x1 - x0, t, z1 - z0, (x0 + x1) / 2, y, (z0 + z1) / 2);
    if (this.f === 0) slab(0.2, 0.2, W - 0.2, H - 0.2);
    else { // chừa lỗ cầu thang
      slab(0.2, 0.2, W - 0.2, s.y); slab(0.2, s.y + s.h, W - 0.2, H - 0.2);
      slab(0.2, s.y, s.x, s.y + s.h); slab(s.x + s.w, s.y, W - 0.2, s.y + s.h);
    }
    return b.build();
  }

  buildWalls() {
    const { data, f } = this, b = new Batch();
    const glass = new Map();
    for (const w of this.of(data.windows)) for (let i = 0; i < w.len; i++)
      glass.set(w.dir === 'h' ? `${w.x + i},${w.y}` : `${w.x},${w.y + i}`, w);
    const open = new Set(this.of(data.doors).filter((d) => d.kind === 'open')
      .flatMap((d) => Array.from({ length: d.len }, (_, i) => `${d.x + i},${d.y}`)));
    const isWall = (x, y) => this.tile(x, y) === '#';

    const piece = (x0, z0, x1, z1, win) => {
      const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      if (!win) { b.box('wall', w, WALL_H, d, cx, 0, cz); b.box('wallCap', w, 0.05, d, cx, WALL_H, cz); return; }
      const sill = win.entrance ? 0.08 : 0.7, thin = (v) => (v <= T ? v * 0.25 : v);
      b.box(win.entrance ? 'frame' : 'wall', w, sill, d, cx, 0, cz);
      b.box('glass', thin(w), WALL_H - sill - 0.12, thin(d), cx, sill, cz);
      b.box('frame', w, 0.12, d, cx, WALL_H - 0.12, cz); b.box('wallCap', w, 0.05, d, cx, WALL_H, cz);
    };

    for (let y = 0; y < data.height; y++) for (let x = 0; x < data.width; x++) {
      if (!isWall(x, y)) continue;
      const cx = x + 0.5, cz = y + 0.5, h = T / 2, win = glass.get(`${x},${y}`);
      // ô cạnh cửa thì kéo tường tới mép ô để ô cửa vừa khít
      const link = (nx, ny) => { const t = this.tile(nx, ny); return t === '#' || t === '+' || open.has(`${nx},${ny}`) || (t === 'S' && ny === data.stairs.y - 1); };
      const W = link(x - 1, y), E = link(x + 1, y), N = link(x, y - 1), S = link(x, y + 1);
      const horizontal = win ? win.dir === 'h' : W || E;
      if (horizontal || !(N || S)) piece(W ? x : cx - h, cz - h, E ? x + 1 : cx + h, cz + h, win);
      if (win && win.dir === 'h') continue;
      if (N) piece(cx - h, y, cx + h, horizontal ? cz - h : cz, win);
      if (S) piece(cx - h, horizontal ? cz + h : cz, cx + h, y + 1, win);
    }

    // khung cửa và cánh cửa mở
    for (const d of this.of(data.doors)) {
      if (d.kind === 'open') continue;
      const horizontal = d.dir === 'h';
      b.at(d.x + (horizontal ? d.len / 2 : 0.5), 0, d.y + (horizontal ? 0.5 : d.len / 2), horizontal ? 0 : Math.PI / 2);
      const restricted = data.rooms.find((r) => r.id === d.room).restricted;
      for (const s of [-1, 1]) b.box('frame', 0.1, WALL_H, T + 0.08, s * (d.len / 2 - 0.02), 0, 0);
      b.box('frame', d.len, 0.14, T + 0.08, 0, WALL_H - 0.09, 0);
      b.box(restricted ? 'red' : 'woodLight', 0.07, WALL_H - 0.15, 0.9, d.len / 2 - 0.12, 0, horizontal ? (d.y < 14 ? -0.5 : 0.5) : 0.5);
      b.at(0, 0, 0);
    }
    return b.build();
  }

  // những thứ gắn trên tường: bảng, điều hòa, bình chữa cháy
  buildWallItems() {
    const { data } = this, b = new Batch();
    for (const r of this.of(data.rooms)) if (r.kind === 'classroom') {
      b.at(r.x + r.w / 2 - 0.5, 0, r.y - 0.5 + T / 2);
      b.box('woodLight', 4.4, 1.15, 0.06, 0, 0.75, 0.03); b.box('board', 4.2, 1, 0.04, 0, 0.82, 0.06);
    }
    for (const d of this.of(data.devices)) {
      const draw = WALL_DEVICES[d.kind];
      if (!draw) continue;
      const [dx, dy] = DIR[d.face];
      b.at(d.x + 0.5 + dx * T / 2, 0, d.y + 0.5 + dy * T / 2, FACE[d.face]);
      draw(b);
    }
    return b.build();
  }

  buildProps() {
    const b = new Batch();
    for (const p of this.of(this.data.props)) {
      const draw = PROPS[p.kind];
      if (!draw) { console.warn('Chưa có hình cho đồ vật', p.kind); continue; }
      const side = p.face === 'e' || p.face === 'w';
      b.at(p.x + p.w / 2, 0, p.y + p.h / 2, FACE[p.face]);
      draw(b, side ? p.h : p.w, side ? p.w : p.h);
    }
    // đế sạc: robot đỗ quay lưng vào tường
    for (const r of this.data.robots) {
      const [f, x, y] = r.home;
      if (f !== this.f) continue;
      b.at(x + 0.5, 0, y + 0.5);
      b.box('darkMetal', 0.9, 0.03, 0.9, 0, 0.005, 0);
      b.box('white', 0.14, 0.6, 0.7, -0.52, 0, 0); b.box('ledGreen', 0.02, 0.06, 0.4, -0.44, 0.48, 0);
    }
    return b.build();
  }

  // thang máy, cầu thang, hộp kỹ thuật
  buildCore() {
    const { elevators, stairs: s, shaft } = this.data, b = new Batch();
    for (const e of elevators) {
      b.at(e.x + e.w / 2, 0, e.y + e.h / 2);
      b.box('metal', e.w + 0.5, 0.04, e.h + 0.5, 0, 0.005, 0);
      const z = -e.h / 2 - 0.5; // cửa thang ở phía bắc
      for (const side of [-1, 1]) {
        b.box('frame', 0.12, WALL_H, 0.4, side * (e.w / 2), 0, z);
        b.box('metal', 0.55, WALL_H - 0.2, 0.06, side * (e.w / 2 - 0.3), 0, z + 0.06);
      }
      b.box('frame', e.w, 0.2, 0.4, 0, WALL_H - 0.15, z);
      b.box('ledBlue', 0.5, 0.08, 0.02, 0, WALL_H - 0.09, z - 0.21);
      for (const side of [-1, 1]) b.box('metal', 0.05, 0.06, e.h, side * (e.w / 2 + 0.2), 0.85, 0);
    }
    b.at(shaft.x + shaft.w / 2, 0, shaft.y + shaft.h / 2);
    b.box('wallCap', shaft.w + 0.8, WALL_H + 0.05, shaft.h + 0.8);

    const steps = 7, run = (s.h - 1.6) / steps, rise = WALL_H / 2 / steps, w = s.w / 2 - 0.15;
    b.at(s.x, 0, s.y);
    if (this.f === 0) { // hai vế thang, chiếu nghỉ ở phía nam
      for (let i = 0; i < steps; i++) {
        b.box('white', w, (i + 1) * rise, run, s.w * 0.25, 0, (i + 0.5) * run);
        b.box('metal', w, (steps + i + 1) * rise, run, s.w * 0.75, 0, (steps - i - 0.5) * run);
      }
      b.box('white', s.w - 0.2, steps * rise, 1.6, s.w / 2, 0, s.h - 0.8);
      b.box('frame', 0.08, WALL_H, s.h - 1.6, s.w / 2, 0, (s.h - 1.6) / 2);
    } else { // vế thang đi xuống và lan can
      for (let i = 0; i < steps; i++) b.box('metal', w, 0.12, run, s.w * 0.75, -(i + 1) * rise - 0.12, (i + 0.5) * run);
      b.box('metal', s.w - 0.1, 0.12, 1.6, s.w / 2, -steps * rise - 0.12, s.h - 0.8);
      b.box('frame', 0.06, 0.06, s.h - 1.6, s.w / 2, 0.9, (s.h - 1.6) / 2);
      b.box('frame', s.w / 2, 0.06, 0.06, s.w * 0.25, 0.9, 0);
      for (let i = 0; i <= 4; i++) b.box('frame', 0.05, 0.9, 0.05, s.w * 0.125 * i, 0, 0);
      for (let i = 1; i <= 4; i++) b.box('frame', 0.05, 0.9 + rise * i, 0.05, s.w / 2, -rise * i, i * (s.h - 1.6) / 4);
    }
    return b.build();
  }

  // vết bẩn trên sàn và dấu chỉ thiết bị cần kiểm tra
  buildTasks() {
    const { data } = this;
    for (const t of this.of(data.tasks)) {
      if (t.area) {
        const size = 9; // một lần lặp hoa văn phủ 9 ô
        const g = cellPlane(t.cells.map(([, x, y]) => [x, y]), 0.015, (x, y) => [x / size, y / size]);
        const mat = stainMaterial[t.skill];
        mat.map.wrapS = mat.map.wrapT = THREE.RepeatWrapping;
        const mesh = new THREE.Mesh(g, mat);
        mesh.receiveShadow = true;
        mesh.renderOrder = 1;
        this.tasks.add(mesh);
        continue;
      }
      const d = data.devices.find((i) => i.id === t.device);
      const marker = new THREE.Group();
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.34), new THREE.MeshStandardMaterial({ color: '#ff9d1e', emissive: '#ff7a00', emissiveIntensity: 0.7, roughness: 0.4 }));
      gem.scale.y = 1.35; gem.position.y = WALL_H + 0.9; gem.castShadow = true;
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.44, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff8a00' }));
      ring.position.y = 0.03;
      marker.add(gem, ring);
      marker.position.set(d.service[0] + 0.5, 0, d.service[1] + 0.5);
      marker.userData = { pick: { type: 'task', id: t.id }, gem };
      this.markers.push(marker);
      this.tasks.add(marker);
    }
  }

  setWallHeight(k) { // k = 1 tường đủ cao, nhỏ hơn 1 là hạ tường để nhìn rõ bên trong
    this.walls.scale.y = k;
    this.wallItems.visible = k > 0.8;
  }

  // tâm của ô (x, y) trong hệ tọa độ của tầng
  cellCenter(x, y, h = 0) { return new THREE.Vector3(x + 0.5 - this.data.width / 2, h, y + 0.5 - this.data.height / 2); }
}
