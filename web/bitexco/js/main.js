// The page: scene, light, camera, the panels around the picture and the frame loop.
// sky.js draws the sky and makes the reflections, pipeline.js turns the scene into the picture on the screen.

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

import { FLOORS, FLOOR_MAP, LAYOUTS, layoutCode, MOODS } from "./config.js";
import { createBitexcoTower } from "./bitexco.js";
import { createCityEnvironment } from "./city.js";
import { createInteriorManager } from "./interiors.js";
import { loadPhotos } from "./photos.js";
import { createPipeline } from "./pipeline.js";
import { createSimulation } from "./simulation.js";
import { createSky, sunDirection } from "./sky.js";
import { TASK_GROUPS, TASK_KINDS } from "./tasks.js";

// ---- Renderer ----
const canvas = document.getElementById("viewport");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" }); // smoothing happens in pipeline.js
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xffffff, 1, 2);
const sky = createSky(renderer);
scene.add(sky.dome);

// ---- Camera ----
const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 1, 700);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.488;
controls.minDistance = 12;
controls.maxDistance = 195;

// From the south-west: the park lies in front of the tower and the river behind it, so nothing tall stands in the way
const EXT_PRESETS = {
  "3D":  { pos: [-100, 46, 118], target: [3, 29, 0] },
  "low": { pos: [-88, 13, 87], target: [3, 32, 0] },
  "top": { pos: [-52, 142, 68], target: [3, 8, 0] },
};
// Interiors are framed between the side panels: `span` is the width that must stay visible, `depth` the height on the
// screen above the bar, for the view from above
const INT_PRESETS = {
  "3D":  { pos: [4.5, 25, 34], target: [0, 0, 1.6], span: 36 },
  "low": { pos: [11, 10, 29], target: [0, 0, 1.2], span: 38 },
  "top": { pos: [0, 40, 4.6], target: [0, 0, 0], span: 34, depth: 21.5 },
};
// Floors with something beside them on the right: the helipad of T52, the ramps of the basements
const BASEMENT_PRESETS = {
  "3D":  { pos: [9.5, 25, 35.5], target: [4.4, 0, 1.2], span: 45 },
  "low": { pos: [15.4, 11, 29], target: [4.4, 0, 1], span: 46 },
  "top": { pos: [4.4, 46, 5.2], target: [4.4, 0, -0.4], span: 42.5, depth: 22.5 },
};
const INT52_PRESETS = {
  "3D":  { pos: [10, 25, 38], target: [6.6, 0, 1.6], span: 50 },
  "low": { pos: [16, 12, 34], target: [6.6, 0, 1.2], span: 52 },
  "top": { pos: [6.6, 50, 7.6], target: [6.6, 0, 0], span: 48, depth: 21.5 },
};

// ---- Light ----
const hemiLight = new THREE.HemisphereLight();
scene.add(hemiLight);
const sunLight = new THREE.DirectionalLight();
sunLight.castShadow = true;
scene.add(sunLight, sunLight.target);
const pipeline = createPipeline(renderer, scene, camera, sunLight);

// Points the sun light and stretches its shadow map over exactly this box, so no part of the map is wasted
const lightSpace = new THREE.Matrix4(), corner = new THREE.Vector3();
function aimSun(direction, box) {
  const { position, target, shadow } = sunLight;
  box.getCenter(target.position);
  position.copy(target.position).addScaledVector(direction, 200);
  lightSpace.lookAt(position, target.position, sunLight.up).setPosition(position).invert();
  const bounds = new THREE.Box3();
  for (let i = 0; i < 8; i++) {
    corner.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z);
    bounds.expandByPoint(corner.applyMatrix4(lightSpace));
  }
  const { min, max } = bounds;
  Object.assign(shadow.camera, { left: min.x, right: max.x, bottom: min.y, top: max.y, near: Math.max(1, -max.z - 5), far: -min.z + 5 });
  shadow.camera.updateProjectionMatrix();
  const texel = Math.max(max.x - min.x, max.y - min.y) / shadow.mapSize.x;
  shadow.bias = -0.00015;
  shadow.normalBias = texel * 1.6;
}
const box3 = (x0, y0, z0, x1, y1, z1) => new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
const SHADOW_CITY = box3(-88, 0, -66, 86, 58, 90);
const SHADOW_FLOOR = box3(-15.5, -0.5, -10.5, 15.5, 3.2, 10.5);
const SHADOW_FLOOR_52 = box3(-15.5, -0.5, -10.5, 28.5, 4.5, 10.5);
const SHADOW_BASEMENT = box3(-15.5, -2.2, -11.5, 24.5, 5.2, 10.5);
const ROOM_LIGHT = sunDirection({ elevation: 54, azimuth: 38 }); // from the front right, over the shoulder of the viewer

// ---- Scene Groups ----
const exteriorGroup = new THREE.Group();
const bitexco = createBitexcoTower();
const city = createCityEnvironment();
exteriorGroup.add(bitexco.group, city.group);
scene.add(exteriorGroup);

const interiors = createInteriorManager();
scene.add(interiors.root);
const simulation = createSimulation({ canvas, camera, onRun: showFromAbove, onTasks: showTaskCounts });

// ---- State ----
const state = {
  viewMode: "exterior",
  currentFloor: 1,
  mood: "day",
  paused: false,
  showLabels: true,
  showGrid: false,
  autoOrbit: false,
  viewChosen: false, // the user picked a view for this floor, so a search does not change it
  camLerp: null, // { pos, target } the camera is gliding to
};

function getPresets(viewMode, floorId) {
  if (viewMode === "exterior") return EXT_PRESETS;
  return floorId === 52 ? INT52_PRESETS : floorId < 0 ? BASEMENT_PRESETS : INT_PRESETS;
}

// Moves an interior preset back until `span` fits in the gap between the two side panels
function fitPreset({ pos, target, span, depth }) {
  if (!span) return { pos, target };
  const w = window.innerWidth, h = window.innerHeight;
  const gap = document.querySelector(".right-rail").getBoundingClientRect().left
    - document.querySelector(".sim-panel").getBoundingClientRect().right;
  const perHeight = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); // visible height at distance 1
  let distance = span / (perHeight * Math.max(gap, w * 0.35) / h);
  const at = new THREE.Vector3(...target), offset = new THREE.Vector3(...pos).sub(at);
  if (depth) {
    const top = 16;
    const bottom = document.querySelector(".bottom-dock").getBoundingClientRect().top;
    distance = Math.max(distance, depth / (perHeight * Math.max(bottom - top, h * 0.35) / h));
    at.z += (h - top - bottom) / 2 / h * perHeight * distance; // to the middle of what the bar leaves
  }
  offset.setLength(Math.min(distance, controls.maxDistance));
  return { pos: offset.add(at).toArray(), target: at.toArray() };
}

// Outside, the tower stands in the middle of the space beside the floor list. The picture is shifted, not the camera, so
// that turning still goes around the tower.
function frameView() {
  const w = window.innerWidth, h = window.innerHeight;
  if (state.viewMode === "exterior") camera.setViewOffset(w, h, (w - document.querySelector(".right-rail").getBoundingClientRect().left) / 2, 0, w, h);
  else {
    camera.aspect = w / h;
    camera.clearViewOffset();
  }
}

function moveCameraTo(presetName = "3D", instant = false) {
  const preset = getPresets(state.viewMode, state.currentFloor)[presetName];
  if (!preset) return;
  const p = fitPreset(preset);
  if (instant) {
    camera.position.set(...p.pos);
    controls.target.set(...p.target);
    controls.update();
    state.camLerp = null;
  } else {
    state.camLerp = {
      pos: new THREE.Vector3(...p.pos),
      target: new THREE.Vector3(...p.target),
    };
  }
}

// moveCameraTo plus the button of that view
function useView(presetName, instant = false) {
  moveCameraTo(presetName, instant);
  document.querySelectorAll(".ctrl-btn[data-preset]").forEach((b) => b.classList.toggle("active", b.dataset.preset === presetName));
}

// The cells of a search are only easy to read from above. Once per floor, and not after the user picked another view
function showFromAbove() {
  if (state.viewChosen) return;
  state.viewChosen = true;
  state.autoOrbit = false;
  btnOrbit.classList.remove("active");
  useView("top");
}

function applyMood(moodKey) {
  state.mood = moodKey;
  const m = MOODS[moodKey], inside = state.viewMode === "interior", room = m.interior;
  const { bloom } = pipeline;

  const reflections = sky.outdoor(moodKey, m); // before sky.show, because baking uses the same dome
  scene.environment = inside ? sky.indoor() : reflections;
  scene.environmentIntensity = inside ? room.reflections : m.reflections;
  bitexco.setReflections(reflections);

  const colors = inside ? { ...room.room, fall: [0, -0.55] } : m.sky;
  sky.show(colors, sunDirection(m));
  scene.fog.color.setHex(colors.horizon);
  [scene.fog.near, scene.fog.far] = inside ? [900, 1000] : m.fog;

  if (inside) aimSun(ROOM_LIGHT, state.currentFloor === 52 ? SHADOW_FLOOR_52 : state.currentFloor < 0 ? SHADOW_BASEMENT : SHADOW_FLOOR);
  else aimSun(sunDirection({ ...m, elevation: Math.max(m.elevation, 14) }), SHADOW_CITY);
  sunLight.shadow.radius = inside ? 2.2 : 1.4;
  sunLight.color.setHex(inside ? room.sunColor : m.sunColor);
  sunLight.intensity = inside ? room.sun : m.sunIntensity;
  hemiLight.color.setHex(inside ? 0xffffff : m.hemiSky);
  hemiLight.groundColor.setHex(inside ? 0x9a938a : m.hemiGround);
  hemiLight.intensity = inside ? room.fill : m.hemiIntensity;

  renderer.toneMappingExposure = inside ? room.exposure : m.exposure;
  bloom.strength = inside ? 0.1 : m.bloomStrength;
  bloom.threshold = inside ? 1.25 : m.bloomThreshold;
  bloom.radius = m.bloomRadius;
  pipeline.setOcclusion(inside ? 0.75 : 2.6, inside ? 1.5 : 1.25);

  interiors.setLamp(room.lamp, room.ceilingColor, room.ceiling, room.signs);
  bitexco.setMood(m);
  city.setMood(m);

  document.querySelectorAll(".mood-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.mood === moodKey);
    b.setAttribute("aria-pressed", b.dataset.mood === moodKey);
  });
}

// ---- HUD Elements & Dynamic Floor List ----
const floorListEl = document.getElementById("floor-list");
const btnExterior = document.getElementById("btn-exterior");
const btnLabels = document.getElementById("btn-labels");
const btnGrid = document.getElementById("btn-grid");
const btnOrbit = document.getElementById("btn-orbit");
const btnPause = document.getElementById("btn-pause");
const viewSubtitle = document.getElementById("view-subtitle");
const viewDot = document.getElementById("view-dot");
const infoTitle = document.getElementById("info-title");
const infoContent = document.getElementById("info-content");
const cityInfo = document.getElementById("city-info");
const help = document.getElementById("help");
const tooltip = document.getElementById("hover-tooltip");
const roomLabelsLayer = document.getElementById("room-labels");

// One row per layout. The row of the current layout also lists its floors.
const floorsOf = (layout) => FLOORS.filter((fl) => fl.layout === layout);
const highlightOf = (layout) => {
  const bands = layout.ranges.filter(([from]) => from > 0).map(([from, to]) => [from - 1, to]);
  return bands.length ? { key: layout.id, accent: layout.accent, bands } : null;
};
const lastFloor = new Map(); // layout id -> floor shown last

function enterLayout(layout) {
  const floors = floorsOf(layout);
  enterFloor(lastFloor.get(layout.id) ?? (floors.find((fl) => fl.id > 0) ?? floors.at(-1)).id); // B1 for the basements
}

// Next floor up (1) or down (-1)
function stepFloor(direction) {
  if (state.viewMode !== "interior") return;
  const next = FLOORS[FLOORS.findIndex((fl) => fl.id === state.currentFloor) + direction];
  if (next) enterFloor(next.id);
}

// Typing 2 then 7 goes to floor 27; a single digit goes after a short pause
let typed = "", typedTimer = 0;
function typeFloor(digit) {
  clearTimeout(typedTimer);
  typed += digit;
  viewSubtitle.textContent = `Đến tầng ${typed}…`;
  typedTimer = setTimeout(() => {
    const id = Number(typed);
    typed = "";
    if (FLOOR_MAP[id]) enterFloor(id);
    else updateHUD();
  }, typed.length > 1 ? 0 : 700);
}

for (const layout of LAYOUTS) {
  const floors = floorsOf(layout);
  const row = document.createElement("div");
  row.className = "layout-row";
  row.dataset.layout = layout.id;
  row.style.setProperty("--floor-accent", layout.accent);
  row.innerHTML = `
    <button class="floor-btn" title="${layout.name}, ${floors.length} tầng">
      <span class="floor-num">${layoutCode(layout)}</span>
      <span class="floor-name">${layout.name}</span>
    </button>
    <div class="floor-chips" role="group" aria-label="Chọn tầng">${floors.length > 1 ? floors.map((fl) => `<button data-floor="${fl.id}">${fl.id > 0 ? fl.id : fl.code}</button>`).join("") : ""}</div>
  `;
  row.querySelector(".floor-btn").addEventListener("click", () => enterLayout(layout));
  row.querySelectorAll("[data-floor]").forEach((b) => b.addEventListener("click", () => enterFloor(Number(b.dataset.floor))));
  row.addEventListener("mouseenter", () => {
    if (state.viewMode === "exterior") bitexco.setHighlight(highlightOf(layout));
  });
  row.addEventListener("mouseleave", () => {
    if (state.viewMode === "exterior") bitexco.setHighlight(null);
  });
  floorListEl.appendChild(row);
}

function updateHUD() {
  const isExt = state.viewMode === "exterior";
  document.body.dataset.view = state.viewMode;
  document.querySelectorAll(".layout-row").forEach((row) => {
    row.classList.toggle("active", !isExt && row.dataset.layout === FLOOR_MAP[state.currentFloor].layout.id);
    row.classList.remove("hovered");
  });
  document.querySelectorAll(".floor-chips [data-floor]").forEach((b) => {
    b.setAttribute("aria-pressed", !isExt && Number(b.dataset.floor) === state.currentFloor);
  });
  btnLabels.classList.toggle("active", state.showLabels);
  btnGrid.classList.toggle("active", state.showGrid);
  btnOrbit.classList.toggle("active", state.autoOrbit);
  btnPause.classList.toggle("active", state.paused);
  btnPause.dataset.tip = btnPause.ariaLabel = state.paused ? "Chạy cảnh" : "Dừng cảnh";

  applyMood(state.mood);

  if (isExt) {
    viewSubtitle.textContent = "68 tầng nổi, 3 tầng hầm";
    tooltip.classList.add("hidden");
    roomLabelsLayer.innerHTML = "";
    refreshExteriorInfo();
  } else {
    const fMeta = FLOOR_MAP[state.currentFloor];
    const fObj = interiors.active;
    viewSubtitle.textContent = `${fMeta.code}: ${fMeta.name}`;
    viewDot.style.background = fMeta.accent;
    tooltip.classList.add("hidden");
    infoTitle.textContent = `Chi tiết ${fMeta.code}`;
    const s = fObj.stats;
    infoContent.innerHTML = `
      <div class="info-rooms">
        ${s.rooms.map((r) => `<div class="room-item ${r.restricted ? "restricted" : ""}">${r.name}</div>`).join("")}
      </div>
      <div class="info-divider"></div>
      <div class="info-row"><span class="info-lbl">Robot</span><span class="info-val">${s.robotCount} robot</span></div>
      <div class="info-row"><span class="info-lbl">Nhân sự / khách</span><span class="info-val">${s.peopleCount} người</span></div>
      ${Object.entries(TASK_GROUPS).map(([key, { short }]) => `<div class="info-row"><span class="info-lbl">${short} cần xử lý</span><span class="info-val" data-group="${key}"></span></div>`).join("")}
      <div class="info-row"><span class="info-lbl">Ô đi được</span><span class="info-val">${s.passableCells}/${s.totalCells} ô</span></div>
      <div class="info-tip">${s.staffOnly ? "Cả tầng là khu hạn chế, chỉ robot bảo trì được vào. " : ""}Bật <b>Lưới AI (G)</b>: xám là đồ vật, đỏ là khu hạn chế, vàng là ô đi tốn hơn (số là chi phí). Ô sát tường được cắt theo tường, robot chỉ đi và dọn phần bên trong.</div>
    `;
    simulation.reportTasks();
    rebuildRoomLabelDOM(fObj);
    // Last, because the info card has just changed the height left for the list
    document.querySelector(".layout-row.active").scrollIntoView({ block: "nearest" });
  }
}

// Called by the simulation whenever something was added, cleaned up or repaired
function showTaskCounts(tasks) {
  for (const cell of infoContent.querySelectorAll("[data-group]")) {
    cell.textContent = tasks.filter(({ kind }) => TASK_KINDS[kind].group === cell.dataset.group).length;
  }
}

function refreshExteriorInfo() {
  if (state.viewMode !== "exterior") return;
  const st = city.getTrafficState();
  if (st.south === shownTraffic) return;
  shownTraffic = st.south;
  const tlText = st.south === "green" ? "Đèn xanh" : st.south === "yellow" ? "Đèn vàng" : "Đèn đỏ";
  cityInfo.innerHTML = `
    <div class="info-row"><span class="info-lbl">Phương tiện</span><span class="info-val">${city.vehicleCount} xe</span></div>
    <div class="info-row"><span class="info-lbl">Người đi bộ</span><span class="info-val">${city.pedestrianCount} người</span></div>
    <div class="info-row"><span class="info-lbl">Giao lộ chính</span><span class="info-val ${st.south}">${tlText}</span></div>
  `;
}

let shownTraffic = ""; // the text is only touched when the traffic light changes
let roomLabelEls = [];
function rebuildRoomLabelDOM(fObj) {
  roomLabelsLayer.innerHTML = "";
  roomLabelEls = fObj.labels.map((lbl) => {
    const el = document.createElement("div");
    el.className = `room-label${lbl.restricted ? " restricted" : ""}`;
    el.textContent = lbl.text;
    roomLabelsLayer.appendChild(el);
    return { el, pos: new THREE.Vector3(...lbl.pos), shown: true, goal: false, w: 0, h: 0, side: 0, shift: null };
  });
}

function enterExterior(instant = false) {
  state.viewMode = "exterior";
  bitexco.setHighlight(null);
  exteriorGroup.visible = true;
  simulation.leaveFloor();
  interiors.close();
  pipeline.settle();
  controls.minDistance = 14;
  controls.maxDistance = 195;
  frameView();
  useView("3D", instant);
  updateHUD();
}

function enterFloor(floorId) {
  const layout = FLOOR_MAP[floorId]?.layout;
  if (!layout) return;
  if (state.viewMode === "interior" && state.currentFloor === floorId) return updateHUD();
  // Moving between floors of one layout keeps the camera where it is
  const sameLayout = state.viewMode === "interior" && FLOOR_MAP[state.currentFloor].layout === layout;
  simulation.leaveFloor();
  state.viewMode = "interior";
  state.currentFloor = floorId;
  lastFloor.set(layout.id, floorId);
  bitexco.setHighlight(null);
  exteriorGroup.visible = false;
  pipeline.settle();
  const floor = interiors.open(floorId);
  floor.setGridVisible(state.showGrid);
  simulation.enterFloor(floor);
  controls.minDistance = 10;
  controls.maxDistance = 140; // the helipad needs it on a narrow window
  document.body.dataset.view = state.viewMode;
  frameView();
  if (!sameLayout) {
    state.viewChosen = false;
    useView("3D");
  }
  updateHUD();
}

// ---- Events ----
btnExterior.addEventListener("click", () => enterExterior());
document.getElementById("sim-enter").addEventListener("click", () => enterFloor(1));
// After a mouse click, give the keyboard back to the shortcuts below
document.addEventListener("click", (e) => { if (e.detail) e.target.closest("button")?.blur(); });
document.querySelectorAll(".mood-btn").forEach((b) => b.addEventListener("click", () => applyMood(b.dataset.mood)));
document.querySelectorAll(".ctrl-btn[data-preset]").forEach((b) => {
  b.addEventListener("click", () => {
    state.autoOrbit = false;
    state.viewChosen = b.dataset.preset !== "top"; // the view from above is fitted again once the player bar is there
    useView(b.dataset.preset);
    btnOrbit.classList.remove("active");
  });
});
btnOrbit.addEventListener("click", () => {
  state.autoOrbit = !state.autoOrbit;
  btnOrbit.classList.toggle("active", state.autoOrbit);
});
btnPause.addEventListener("click", () => { state.paused = !state.paused; updateHUD(); });
btnLabels.addEventListener("click", () => {
  if (state.viewMode !== "interior") return;
  state.showLabels = !state.showLabels;
  roomLabelsLayer.style.display = state.showLabels ? "block" : "none";
  updateHUD();
});
btnGrid.addEventListener("click", () => {
  if (state.viewMode !== "interior") return;
  state.showGrid = !state.showGrid;
  interiors.active.setGridVisible(state.showGrid);
  updateHUD();
});

window.addEventListener("keydown", (e) => {
  if (e.target.closest?.("select, input:not([type=range])") || e.ctrlKey || e.metaKey || e.altKey) return;
  if (document.querySelector("dialog[open]")) return; // the comparison has the keyboard for itself
  if (e.code === "Space" && e.target.closest?.("button")) return;
  const onSlider = e.target.closest?.("input"); // there the arrow keys move the slider
  if (e.key === "Escape" && help.matches(":popover-open")) return; // the browser closes it
  if (e.key === "Escape" && simulation.cancelPlacing()) return;
  if (e.key === "Escape" || (e.key === "0" && !typed)) enterExterior();
  else if (/^[0-9]$/.test(e.key)) typeFloor(e.key);
  else if (e.key === "PageUp" || e.key === "PageDown" || (!onSlider && (e.key === "ArrowUp" || e.key === "ArrowDown"))) {
    e.preventDefault();
    stepFloor(e.key.endsWith("Up") ? 1 : -1);
  } else if (e.key.toLowerCase() === "r") {
    useView("3D");
  } else if (e.key.toLowerCase() === "l" && state.viewMode === "interior") btnLabels.click();
  else if (e.key.toLowerCase() === "g" && state.viewMode === "interior") btnGrid.click();
  else if (e.code === "Space") { e.preventDefault(); if (!simulation.togglePlay()) btnPause.click(); }
});

const raycaster = new THREE.Raycaster();
const hitMeshes = [...bitexco.hitMeshes, ...city.hitMeshes]; // the floors of the tower, and B1 at the way down to the car park
const pointer = new THREE.Vector2();
let downPos = { x: 0, y: 0 };

canvas.addEventListener("pointermove", (e) => {
  if (state.viewMode !== "exterior") return;
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(hitMeshes, false);
  if (hits.length > 0) {
    const fl = FLOOR_MAP[hits[0].object.userData.floorId];
    if (fl) {
      bitexco.setHighlight(highlightOf(fl.layout));
      canvas.style.cursor = "pointer";
      tooltip.style.setProperty("--tip-accent", fl.accent);
      document.getElementById("tooltip-floor").textContent = fl.code;
      document.getElementById("tooltip-title").textContent = fl.name;
      document.getElementById("tooltip-sub").textContent = "Nhấn để xem nội thất bên trong";
      tooltip.style.left = `${e.clientX}px`;
      tooltip.style.top = `${e.clientY}px`;
      tooltip.classList.remove("hidden");
      document.querySelectorAll(".layout-row").forEach((row) => row.classList.toggle("hovered", row.dataset.layout === fl.layout.id));
      return;
    }
  }
  bitexco.setHighlight(null);
  canvas.style.cursor = "grab";
  tooltip.classList.add("hidden");
  document.querySelectorAll(".layout-row").forEach((row) => row.classList.remove("hovered"));
});

canvas.addEventListener("wheel", () => { state.camLerp = null; }, { passive: true });
canvas.addEventListener("pointerdown", (e) => {
  state.camLerp = null;
  downPos = { x: e.clientX, y: e.clientY };
});

canvas.addEventListener("pointerup", (e) => {
  if (state.viewMode !== "exterior" || e.button !== 0) return;
  if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(hitMeshes, false);
  if (hits.length > 0) enterFloor(hits[0].object.userData.floorId);
});

window.addEventListener("resize", () => {
  frameView();
  pipeline.resize();
});

// ---- Camera flight ----
// Critically damped springs on direction, distance and target: the camera speeds up and slows down gently, and a new
// destination on the way does not make it jerk
const flight = { speed: new Float64Array(6), here: new THREE.Spherical(), there: new THREE.Spherical(), offset: new THREE.Vector3() };
function spring(i, value, goal, dt, time = 0.27) {
  const w = 2 / time, x = w * dt, k = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const gap = value - goal, step = (flight.speed[i] + w * gap) * dt;
  flight.speed[i] = (flight.speed[i] - w * step) * k;
  return goal + (gap + step) * k;
}
function fly(dt) {
  if (!state.camLerp) { flight.speed.fill(0); return; }
  const { pos, target } = state.camLerp, { here, there, offset } = flight, at = controls.target;
  here.setFromVector3(offset.subVectors(camera.position, at));
  there.setFromVector3(offset.subVectors(pos, target));
  const turn = Math.atan2(Math.sin(there.theta - here.theta), Math.cos(there.theta - here.theta));
  const left = Math.abs(turn) + Math.abs(there.phi - here.phi) + Math.abs(Math.log(there.radius / here.radius)) + at.distanceTo(target) * 0.02;
  here.theta = spring(0, here.theta, here.theta + turn, dt);
  here.phi = spring(1, here.phi, there.phi, dt);
  here.radius = Math.exp(spring(2, Math.log(here.radius), Math.log(there.radius), dt));
  at.set(spring(3, at.x, target.x, dt), spring(4, at.y, target.y, dt), spring(5, at.z, target.z, dt));
  camera.position.setFromSpherical(here.makeSafe()).add(at);
  if (left < 0.0008) state.camLerp = null;
}

// ---- Frame loop ----
let lastTime = performance.now();
let simTime = 0;
let infoTick = 0;
const tmpProj = new THREE.Vector3();

// Screen rectangle around something standing at (x, z), `height` tall and `reach` to each side
function screenBox(x, z, height, reach) {
  const w = window.innerWidth / 2, h = window.innerHeight / 2;
  tmpProj.set(x, 0, z).applyMatrix4(camera.matrixWorldInverse);
  const r = reach * h / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * -tmpProj.z);
  tmpProj.set(x, 0, z).project(camera);
  const x0 = w + tmpProj.x * w, y0 = h - tmpProj.y * h;
  tmpProj.set(x, height, z).project(camera);
  const x1 = w + tmpProj.x * w, y1 = h - tmpProj.y * h;
  return { left: Math.min(x0, x1) - r, right: Math.max(x0, x1) + r, top: Math.min(y0, y1) - r, bottom: Math.max(y0, y1) + r };
}

// Where the panels are. They are half transparent, so a label below one would shine through
const PANELS = document.querySelectorAll(".header-card, .sim-panel, .elevator-card, .info-card, .sim-transport, .ctrl-bar");
let panelBoxes = [], panelAge = Infinity;
function findPanels(dt) {
  if ((panelAge += dt) < 0.25) return; // they rarely change, and asking makes the browser lay out the page
  panelAge = 0;
  panelBoxes = [...PANELS].map((panel) => panel.getBoundingClientRect()).filter((box) => box.width);
}

// Labels make way, up or down, for the robots, the goal pin and the labels before them
const LABEL_GAP = 3;
function placeLabels(dt) {
  findPanels(dt);
  roomLabelsLayer.classList.toggle("faint", simulation.showsSearch());
  const goal = simulation.goalPosition(), w = window.innerWidth / 2, h = window.innerHeight / 2;
  const taken = interiors.active.robots.map(({ group: { position } }) => screenBox(position.x, position.z, 0.5, 0.6));
  if (goal) taken.push(screenBox(...goal, 1.6, 0.4));
  for (const item of roomLabelEls) {
    const isGoal = !!goal && Math.hypot(goal[0] - item.pos.x, goal[1] - item.pos.z) < 2.4;
    if (isGoal !== item.goal) item.el.classList.toggle("goal", (item.goal = isGoal));
    tmpProj.copy(item.pos).project(camera);
    if (!item.w) { item.w = item.el.offsetWidth / 2; item.h = item.el.offsetHeight / 2; }
    const x = w + tmpProj.x * w, y = h - tmpProj.y * h;
    const shown = tmpProj.z <= 1 && !panelBoxes.some((b) => x - item.w < b.right && x + item.w > b.left && y - item.h < b.bottom && y + item.h > b.top);
    if (shown !== item.shown) item.el.classList.toggle("covered", !(item.shown = shown));
    if (!shown) continue;
    let shift = 0;
    for (let i = 0; i < 5; i++) {
      const hit = taken.find((b) => x - item.w < b.right && x + item.w > b.left && y + shift - item.h < b.bottom && y + shift + item.h > b.top);
      if (!hit) break;
      item.side ||= y <= (hit.top + hit.bottom) / 2 ? -1 : 1;
      shift = item.side < 0 ? hit.top - LABEL_GAP - item.h - y : hit.bottom + LABEL_GAP + item.h - y;
    }
    if (!shift) item.side = 0;
    item.shift = item.shift === null ? shift : item.shift + (shift - item.shift) * (1 - Math.exp(-dt * 10)); // glides instead of jumping
    taken.push({ left: x - item.w, right: x + item.w, top: y + shift - item.h, bottom: y + shift + item.h });
    item.el.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, ${(y + item.shift).toFixed(1)}px, 0)`;
  }
}

function animate(now) {
  requestAnimationFrame(animate);
  const passed = now - lastTime, dt = Math.min(0.05, Math.max(0, passed / 1000));
  lastTime = now;
  pipeline.watch(passed);

  if (!state.paused) {
    simTime += dt;
    sky.update(dt);
    if (state.viewMode === "exterior") {
      bitexco.update(simTime, MOODS[state.mood], dt);
      city.update(dt, simTime);
      infoTick += dt;
      if (infoTick > 0.5) { infoTick = 0; refreshExteriorInfo(); }
    } else {
      interiors.active.update(dt, simTime);
    }
  }
  if (state.viewMode === "interior") simulation.update(dt);

  fly(dt);
  controls.dampingFactor = 1 - Math.exp(-dt * 5.5); // the same glide at 60 and at 165 frames a second
  controls.autoRotate = state.autoOrbit;
  controls.autoRotateSpeed = 0.85;
  controls.update(dt);
  camera.updateMatrixWorld();
  if (state.viewMode === "interior" && state.showLabels) placeLabels(dt);

  pipeline.render();
}

// ---- Launch ----
// Everything is built, sent to the graphics card and drawn once behind the loading screen. Later on no floor has to
// be built while the user is watching, which used to stop the animation for up to 0.7 seconds.
const pause = () => new Promise((resolve) => { const { port1, port2 } = new MessageChannel(); port1.onmessage = resolve; port2.postMessage(0); });
async function launch() {
  const text = document.querySelector(".loading-sub"), bar = document.getElementById("loading-bar");
  const small = new THREE.WebGLRenderTarget(32, 32, { type: THREE.HalfFloatType, samples: 4 });
  const drawOnce = () => { renderer.setRenderTarget(small); renderer.render(scene, camera); renderer.setRenderTarget(null); };
  const progress = async (k, message) => { bar.style.transform = `scaleX(${k})`; text.textContent = message; await pause(); };

  pipeline.resize();
  const photos = loadPhotos();
  await progress(0.04, "Đang dựng tòa tháp và thành phố");
  for (const key of Object.keys(MOODS)) sky.outdoor(key, MOODS[key]);
  moveCameraTo("3D", true);
  applyMood("day");
  drawOnce();
  await progress(0.08, "Đang tải ảnh vật liệu");
  await photos;
  exteriorGroup.visible = false;
  state.viewMode = "interior";
  for (const [i, layout] of LAYOUTS.entries()) {
    await progress(0.1 + 0.88 * i / LAYOUTS.length, `Đang dựng nội thất: ${layout.name}`);
    const floor = floorsOf(layout)[0];
    state.currentFloor = floor.id;
    interiors.open(floor.id);
    interiors.active.bake(renderer);
    if (!i) applyMood("day");
    interiors.active.group.traverse((o) => { o.userData.culled = o.frustumCulled; o.frustumCulled = false; });
    drawOnce();
    interiors.active.group.traverse((o) => { o.frustumCulled = o.userData.culled; });
  }
  small.dispose();
  await progress(1, "Xong");
  state.currentFloor = 1;
  enterExterior(true);
  lastTime = performance.now();
  requestAnimationFrame(animate);
  document.getElementById("loading").classList.add("done");
}

window.__bitexcoApp = { enterExterior, enterFloor, applyMood, state, moveCameraTo, pipeline, ready: launch() };
