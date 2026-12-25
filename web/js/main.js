// Khởi tạo cảnh 3D, điều khiển góc nhìn và bảng thông tin.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Floor3D, WALL_H } from './building3d.js';
import { Robot3D } from './robot3d.js';

const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const stage = $('#stage'), statusBar = $('#status'), detail = $('#detail');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const BG = '#c9d6db';

// ------------------------------------------------------------ cảnh, đèn, máy quay
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 0.92;
stage.prepend(renderer.domElement);

const labels = new CSS2DRenderer();
labels.domElement.className = 'labels';
renderer.domElement.after(labels.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(BG);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.45;
scene.add(new THREE.HemisphereLight('#ffffff', '#93a4ab', 0.9));
const sun = new THREE.DirectionalLight('#fff3de', 2.6);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.04;
scene.add(sun, sun.target);

const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.16 }));
ground.position.y = -0.5;
ground.receiveShadow = true;
scene.add(ground);

const camera = new THREE.PerspectiveCamera(32, 1, 1, 400);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.47;
controls.minDistance = 6;
controls.maxDistance = 160;

// ------------------------------------------------------------ dữ liệu
const response = await fetch('api/building').catch(() => null);
if (!response?.ok) {
  statusBar.textContent = 'Không lấy được dữ liệu tòa nhà. Kiểm tra server.py có đang chạy không rồi tải lại trang.';
  throw new Error('Không tải được /api/building');
}
const data = await response.json();
const floors = Array.from({ length: data.floors }, (_, f) => new Floor3D(data, f));
floors.forEach((f) => scene.add(f.group));
const robots = data.robots.map((info) => {
  const r = new Robot3D(info);
  r.place(floors[info.home[0]], info.home[1], info.home[2]);
  return r;
});
const roomById = Object.fromEntries(data.rooms.map((r) => [r.id, r]));
const deviceById = Object.fromEntries(data.devices.map((d) => [d.id, d]));
const floorName = (f) => `Tầng ${f + 1}`;

// ------------------------------------------------------------ nhãn tên phòng
const roomLabels = [];
function addLabel(f, x, y, h, node) {
  const o = new CSS2DObject(node);
  o.position.copy(floors[f].cellCenter(x - 0.5, y - 0.5, h));
  floors[f].group.add(o);
  o.userData.floor = f;
  roomLabels.push(o);
}
for (const r of data.rooms) {
  const b = el('button', { className: `room${r.restricted ? ' locked' : ''}`, textContent: r.name, onclick: () => select({ type: 'room', id: r.id }) });
  addLabel(r.floor, r.x + r.w / 2, r.y + r.h / 2, WALL_H, b);
}
floors.forEach((_, f) => {
  for (const e of data.elevators) addLabel(f, e.x + 1, e.y + 1, WALL_H, el('span', { className: 'room small', textContent: e.id }));
  const tag = new CSS2DObject(el('span', { className: 'floor-name', textContent: floorName(f) }));
  tag.position.copy(floors[f].cellCenter(1.5, data.height + 0.8, 0));
  floors[f].group.add(tag);
});

// nét đứt nối thang máy giữa hai tầng khi hai tầng được tách ra
const links = data.elevators.map((e) => {
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
    new THREE.LineDashedMaterial({ color: '#235c75', dashSize: 0.7, gapSize: 0.45 }));
  line.frustumCulled = false;
  scene.add(line);
  return { line, at: floors[0].cellCenter(e.x + 0.5, e.y + 0.5, WALL_H) };
});
function updateLinks() {
  const both = floors.every((f) => f.group.visible);
  for (const { line, at } of links) {
    line.visible = both;
    const p = line.geometry.attributes.position;
    const a = at.clone().add(floors[0].group.position), b = at.clone().setY(0).add(floors[1].group.position);
    p.setXYZ(0, a.x, a.y, a.z); p.setXYZ(1, b.x, b.y, b.z);
    p.needsUpdate = true;
    line.computeLineDistances();
  }
}

// ------------------------------------------------------------ chuyển góc nhìn mượt
const tweens = new Set();
function tween(ms, step) {
  const t = { start: performance.now(), ms: calm ? 0 : ms, step };
  tweens.add(t);
  return t;
}
function runTweens(now) {
  for (const t of tweens) {
    const k = t.ms ? Math.min(Math.max((now - t.start) / t.ms, 0), 1) : 1;
    t.step(1 - (1 - k) ** 3);
    if (k === 1) tweens.delete(t);
  }
}
let flight = null;
function flyTo(target, distance, polar = 0.82, azimuth = 0) {
  tweens.delete(flight);
  const p0 = camera.position.clone(), t0 = controls.target.clone();
  const p1 = new THREE.Vector3().setFromSphericalCoords(distance, polar, azimuth).add(target);
  flight = tween(900, (k) => { camera.position.lerpVectors(p0, p1, k); controls.target.lerpVectors(t0, target, k); });
}
// người dùng cầm chuột thì dừng chuyển cảnh ngay
controls.addEventListener('start', () => tweens.delete(flight));

const VIEWS = { // vị trí từng tầng và hướng nhìn
  all: { show: [0, 1], pos: [[0, 0, 15], [0, 8, -17]], polar: 0.82, azimuth: 0 },
  stack: { show: [0, 1], pos: [[0, 0, 0], [0, 12, 0]], polar: 1.12, azimuth: 0.5 },
  f0: { show: [0], pos: [[0, 0, 0], [0, 12, 0]], polar: 0.7, azimuth: 0 },
  f1: { show: [1], pos: [[0, 0, 0], [0, 0, 0]], polar: 0.7, azimuth: 0 },
};
let view = null;

// tìm điểm nhìn và khoảng cách để mọi tầng đang hiện nằm gọn trong màn hình
function frame(v) {
  const W = data.width / 2, H = data.height / 2, pts = [];
  for (const i of v.show) for (const x of [-W, W]) for (const z of [-H, H + 1.5]) for (const y of [0, WALL_H])
    pts.push(new THREE.Vector3(...v.pos[i]).add(new THREE.Vector3(x, y, z)));
  const cam = camera.clone(), target = new THREE.Box3().setFromPoints(pts).getCenter(new THREE.Vector3());
  let distance = 80;
  for (let n = 0; n < 12; n++) {
    cam.position.setFromSphericalCoords(distance, v.polar, v.azimuth).add(target);
    cam.lookAt(target); cam.updateMatrixWorld();
    const box = new THREE.Box2();
    for (const p of pts) { const q = p.clone().project(cam); box.expandByPoint(new THREE.Vector2(q.x, q.y)); }
    const c = box.getCenter(new THREE.Vector2()), s = box.getSize(new THREE.Vector2());
    const half = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * distance;
    // chừa chỗ cho dòng trạng thái ở đáy
    target.addScaledVector(new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), c.x * half * cam.aspect)
      .addScaledVector(new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1), (c.y - 0.05) * half);
    distance *= 1 + (Math.max(s.x / 1.9, s.y / 1.74) - 1) * 0.8;
  }
  return { target, distance };
}
let layout = null;
function setView(name, fly = true) {
  const v = VIEWS[name], first = !view;
  view = name;
  document.querySelectorAll('#views button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.view === name));
  const from = floors.map((f) => f.group.position.clone());
  floors.forEach((f, i) => { f.group.visible = v.show.includes(i); });
  tweens.delete(layout);
  const place = (k) => {
    floors.forEach((f, i) => f.group.position.lerpVectors(from[i], new THREE.Vector3(...v.pos[i]), k));
    updateLinks();
  };
  if (first) place(1); else layout = tween(900, place);
  const target = new THREE.Vector3(0, 3, 0);
  sun.position.set(-26, 60, 30).add(target);
  sun.target.position.copy(target);
  const c = sun.shadow.camera, size = name === 'all' ? 46 : 32;
  c.left = c.bottom = -size; c.right = c.top = size; c.near = 1; c.far = 160;
  c.updateProjectionMatrix();
  if (fly) { const f = frame(v); flyTo(f.target, f.distance, v.polar, v.azimuth); }
}

// ------------------------------------------------------------ chọn robot, phòng, nhiệm vụ
const SKILL = data.skills;
const rows = (pairs) => el('dl', {}, ...pairs.flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', { textContent: v })]));
const taskPlace = (t) => t.device ? deviceById[t.device].name : roomById[t.room].name;

const INFO = {
  robot(id) {
    const r = data.robots.find((i) => i.id === id), [f, x, y] = r.home;
    return { title: r.name, floor: f, x, y, near: 18, rows: [
      ['Chức năng', r.skills.map((s) => SKILL[s]).join(', ')], ['Pin', `${r.battery}%`],
      ['Khu vực hạn chế', r.access ? 'Được vào' : 'Không được vào'], ['Vị trí', `${floorName(f)}, ô (${x}, ${y})`], ['Trạng thái', 'Đang sạc']] };
  },
  room(id) {
    const r = roomById[id], n = data.tasks.filter((t) => t.room === id).length;
    return { title: r.name, floor: r.floor, x: r.x + r.w / 2 - 0.5, y: r.y + r.h / 2 - 0.5, near: Math.max(r.w * 1.5, r.h * 2.2) + 8, rows: [
      ['Tầng', r.floor + 1], ['Diện tích', `${r.w * r.h} ô`], ['Vào cửa', r.restricted ? 'Cần quyền' : 'Tự do'], ['Nhiệm vụ', n || 'Không có']] };
  },
  task(id) {
    const t = data.tasks.find((i) => i.id === id), xs = t.cells.map((c) => c[1]), ys = t.cells.map((c) => c[2]);
    const mid = (a) => (Math.min(...a) + Math.max(...a)) / 2;
    return { title: `${id}: ${SKILL[t.skill]}`, floor: t.floor, x: mid(xs), y: mid(ys), near: 20, rows: [
      ['Nơi làm', taskPlace(t)], ['Phòng', roomById[t.room].name], ['Ưu tiên', `${t.priority}/5`], ['Thời lượng', `${t.duration} phút`],
      ['Khung giờ', `phút ${t.window[0]}–${t.window[1]}`], ...(t.device ? [] : [['Số ô', t.cells.length]])] };
  },
};

function select(pick, fly = true) {
  document.querySelectorAll('.list button').forEach((b) => b.setAttribute('aria-pressed', !!pick && b.dataset.id === pick.id));
  robots.forEach((r) => { r.ring.visible = pick?.type === 'robot' && pick.id === r.info.id; });
  detail.hidden = !pick;
  if (!pick) return;
  const info = INFO[pick.type](pick.id);
  detail.replaceChildren(
    el('h3', { textContent: info.title }),
    el('button', { className: 'close', textContent: '×', ariaLabel: 'Đóng', onclick: () => select(null) }),
    rows(info.rows));
  if (!fly) return;
  // đang xem một tầng mà mục được chọn ở tầng kia thì đổi tầng
  if (!VIEWS[view].show.includes(info.floor)) setView(`f${info.floor}`, false);
  else if (view === 'stack' && info.floor === 0) setView('f0', false);
  const target = floors[info.floor].cellCenter(info.x, info.y).add(new THREE.Vector3(...VIEWS[view].pos[info.floor]));
  flyTo(target, info.near, 0.75);
}

for (const r of data.robots) {
  const dot = el('span', { className: 'dot' });
  dot.style.background = r.color;
  const b = el('button', { onclick: () => select({ type: 'robot', id: r.id }) }, dot, el('b', { textContent: r.name }),
    el('span', { className: 'num', textContent: `Pin ${r.battery}%` }), el('small', { textContent: r.skills.map((s) => SKILL[s]).join(', ') }));
  b.dataset.id = r.id;
  $('#robots').append(el('li', {}, b));
}
$('#task-count').textContent = `(${data.tasks.length})`;
for (const t of [...data.tasks].sort((a, b) => b.priority - a.priority)) {
  const b = el('button', { onclick: () => select({ type: 'task', id: t.id }) }, el('span', { className: `dot ${t.skill}` }),
    el('b', { textContent: taskPlace(t) }), el('span', { className: 'num', textContent: `Ưu tiên ${t.priority}` }),
    el('small', { textContent: `${SKILL[t.skill]}, ${floorName(t.floor).toLowerCase()}` }));
  b.dataset.id = t.id;
  $('#tasks').append(el('li', {}, b));
}

// ------------------------------------------------------------ các nút điều khiển
$('#views').onclick = (e) => { const v = e.target.dataset.view; if (v) { select(null); setView(v); } };
$('#opt-walls').onchange = (e) => floors.forEach((f) => f.setWallHeight(e.target.checked ? 0.3 : 1));

$('#opt-tasks').onchange = (e) => floors.forEach((f) => { f.tasks.visible = e.target.checked; });
addEventListener('keydown', (e) => { if (e.key === 'Escape') select(null); });

// ------------------------------------------------------------ chuột trên bản đồ
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
const cursor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#235c75', transparent: true, opacity: 0.45, depthWrite: false }));
cursor.visible = false;
scene.add(cursor);
const HINT = 'Kéo để xoay, lăn chuột để phóng to, kéo chuột phải để dời. Bấm vào robot hoặc tên phòng để xem chi tiết.';
const blocked = new Set(data.blocked.map(String)), restricted = new Set(data.restricted.map(String));

function aim(e) {
  const r = renderer.domElement.getBoundingClientRect();
  mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
  ray.setFromCamera(mouse, camera);
}
function cellUnderMouse() {
  const hit = ray.intersectObjects(floors.filter((f) => f.group.visible).map((f) => f.picker))[0];
  if (!hit) return null;
  const floor = hit.object.userData.floor, p = floor.inner.worldToLocal(hit.point.clone());
  const x = Math.floor(p.x), y = Math.floor(p.z);
  return floor.tile(x, y) ? { floor, x, y } : null;
}
function objectUnderMouse() {
  const targets = [...robots.map((r) => r.group), ...floors.filter((f) => f.tasks.visible).flatMap((f) => f.markers)];
  const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  let o = ray.intersectObjects(targets.filter(shown), true)[0]?.object;
  while (o && !o.userData.pick) o = o.parent;
  return o?.userData.pick ?? null;
}

renderer.domElement.addEventListener('pointermove', (e) => {
  if (e.buttons) return;
  aim(e);
  renderer.domElement.style.cursor = objectUnderMouse() ? 'pointer' : 'grab';
  const c = cellUnderMouse();
  cursor.visible = !!c;
  if (!c) { statusBar.textContent = HINT; return; }
  c.floor.group.add(cursor);
  cursor.position.copy(c.floor.cellCenter(c.x, c.y, 0.05));
  const key = `${c.floor.f},${c.x},${c.y}`, tile = data.tiles[c.floor.tile(c.x, c.y)];
  const where = [floorName(c.floor.f), roomById[data.roomAt[key]]?.name, `ô (${c.x}, ${c.y})`].filter(Boolean).join(', ');
  const cost = tile.cost === null ? 'không đi được' : blocked.has(key) ? 'có đồ vật, không đi được' : `chi phí ${tile.cost}${restricted.has(key) ? ', cần quyền vào' : ''}`;
  statusBar.textContent = `${where}: ${tile.name.toLowerCase()}, ${cost}`;
});
renderer.domElement.addEventListener('pointerleave', () => { cursor.visible = false; statusBar.textContent = HINT; });
let down = null;
renderer.domElement.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!down || e.button || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return; // vừa kéo chứ không phải bấm
  aim(e);
  const pick = objectUnderMouse();
  if (pick) select(pick);
});

// ẩn nhãn của tầng dưới khi bị tầng trên che
const probe = new THREE.Raycaster(), spot = new THREE.Vector3();
function updateLabels() {
  const on = $('#opt-labels').checked;
  for (const l of roomLabels) {
    const above = floors.slice(l.userData.floor + 1).filter((f) => f.group.visible).map((f) => f.picker);
    l.getWorldPosition(spot);
    probe.set(camera.position, spot.clone().sub(camera.position).normalize());
    probe.far = camera.position.distanceTo(spot);
    l.visible = on && !probe.intersectObjects(above).length;
  }
}

// ------------------------------------------------------------ vòng lặp vẽ
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h);
  labels.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
resize();
new ResizeObserver(() => { // đổi cỡ cửa sổ thì canh lại khung, trừ khi đang xem chi tiết một mục
  const before = camera.aspect;
  resize();
  if (view && detail.hidden && Math.abs(camera.aspect - before) > 0.01) setView(view);
}).observe(stage);
statusBar.textContent = HINT;
camera.position.set(0, 70, 80);
setView('all');

let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  runTweens(now);
  controls.update();
  if (!calm) {
    robots.forEach((r) => r.update(dt));
    floors.forEach((f) => f.markers.forEach((m) => { m.userData.gem.rotation.y += dt * 1.2; }));
  }
  renderer.render(scene, camera);
  updateLabels();
  labels.render(scene, camera);
});
window.app = { data, floors, robots, scene, camera, controls, renderer }; // tiện kiểm tra trong console
