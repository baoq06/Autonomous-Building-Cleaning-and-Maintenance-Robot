// Main Three.js ArchViz Application:
// Physical Preetham Sky, Sky-baked PMREM Reflections, FogExp2, EffectComposer + UnrealBloomPass + OutputPass.

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { Sky } from "three/addons/objects/Sky.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

import { FLOORS, FLOOR_MAP, LAYOUTS, layoutCode, MOODS } from "./config.js";
import { createBitexcoTower } from "./bitexco.js";
import { createCityEnvironment } from "./city.js";
import { createInteriorManager } from "./interiors.js";
import { createSimulation } from "./simulation.js";

// ---- Renderer ----
const canvas = document.getElementById("viewport");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = MOODS.day.exposure;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(MOODS.day.fogColor, MOODS.day.fogDensity);

// ---- Physical Atmospheric Sky (Preetham Scattering) + Night Twilight Sky ----
const sky = new Sky();
sky.scale.setScalar(460);
scene.add(sky);

const nightSkyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  uniforms: {
    topColor: { value: new THREE.Color(MOODS.night.skyTop) },
    bottomColor: { value: new THREE.Color(MOODS.night.skyHorizon) },
  },
  vertexShader: `
    varying vec3 vWorldPos;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: `
    uniform vec3 topColor;
    uniform vec3 bottomColor;
    varying vec3 vWorldPos;
    void main() {
      float h = clamp(normalize(vWorldPos).y * 1.4, 0.0, 1.0);
      gl_FragColor = vec4(mix(bottomColor, topColor, pow(h, 0.62)), 1.0);
    }
  `,
});
const nightSkyMesh = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 20), nightSkyMat);
nightSkyMesh.visible = false;
scene.add(nightSkyMesh);

// Subtle night starfield
const starCount = 480;
const starPos = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  const th = Math.random() * Math.PI * 2;
  const ph = Math.acos(0.18 + Math.random() * 0.82);
  const r = 360;
  starPos[i * 3] = Math.sin(ph) * Math.cos(th) * r;
  starPos[i * 3 + 1] = Math.cos(ph) * r;
  starPos[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * r;
}
const starGeom = new THREE.BufferGeometry();
starGeom.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
const stars = new THREE.Points(starGeom, new THREE.PointsMaterial({ color: 0xdbeafe, size: 1.2, sizeAttenuation: false, transparent: true, opacity: 0.72 }));
stars.visible = false;
scene.add(stars);

// PMREM Environment Baker (reflects the REAL Sky & horizon on Bitexco's curved glass!)
const pmrem = new THREE.PMREMGenerator(renderer);
let currentEnvRT = null;
const envScene = new THREE.Scene();
const envSky = new Sky();
envSky.scale.setScalar(100);
envScene.add(envSky);

function bakeEnvironment(mood) {
  const sunVec = new THREE.Vector3();
  const phi = THREE.MathUtils.degToRad(90 - mood.elevation);
  const theta = THREE.MathUtils.degToRad(mood.azimuth);
  sunVec.setFromSphericalCoords(1, phi, theta);

  if (mood.skyMode === "physical") {
    sky.visible = true;
    nightSkyMesh.visible = false;
    stars.visible = false;
    const u = sky.material.uniforms;
    u.turbidity.value = mood.turbidity;
    u.rayleigh.value = mood.rayleigh;
    u.mieCoefficient.value = mood.mieCoefficient;
    u.mieDirectionalG.value = mood.mieDirectionalG;
    u.sunPosition.value.copy(sunVec);

    const eu = envSky.material.uniforms;
    eu.turbidity.value = mood.turbidity;
    eu.rayleigh.value = mood.rayleigh;
    eu.mieCoefficient.value = mood.mieCoefficient;
    eu.mieDirectionalG.value = mood.mieDirectionalG;
    eu.sunPosition.value.copy(sunVec);
    if (currentEnvRT) currentEnvRT.dispose();
    currentEnvRT = pmrem.fromScene(envScene, 0.02);
    scene.environment = currentEnvRT.texture;
  } else {
    sky.visible = false;
    nightSkyMesh.visible = true;
    stars.visible = true;
    const eu = envSky.material.uniforms;
    eu.turbidity.value = 10;
    eu.rayleigh.value = 0.25;
    eu.mieCoefficient.value = 0.002;
    eu.sunPosition.value.set(0, -0.08, -1).normalize();
    if (currentEnvRT) currentEnvRT.dispose();
    currentEnvRT = pmrem.fromScene(envScene, 0.04);
    scene.environment = currentEnvRT.texture;
  }
  return sunVec;
}

// Camera & OrbitControls
const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.5, 650);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.maxPolarAngle = Math.PI * 0.488;
controls.minDistance = 12;
controls.maxDistance = 195;

// Post-Processing Pipeline (Subtle ArchViz HDR Bloom + ACES Output)
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  MOODS.day.bloomStrength,
  MOODS.day.bloomRadius,
  MOODS.day.bloomThreshold
);
const outputPass = new OutputPass();
composer.addPass(renderPass);
composer.addPass(bloomPass);
composer.addPass(outputPass);

const EXT_PRESETS = {
  "3D":  { pos: [74, 48, 108], target: [8, 30, 0] },
  "low": { pos: [60, 14, 88],  target: [6, 30, 0] },
  "top": { pos: [16, 146, 62], target: [6, 8, 0] },
};
// Interiors are framed between the side panels: `span` is the width that must stay visible
const INT_PRESETS = {
  "3D":  { pos: [4.5, 25, 34], target: [0, 0, 1.6], span: 36 },
  "low": { pos: [11, 10, 29], target: [0, 0, 1.2], span: 38 },
  "top": { pos: [0, 40, 6], target: [0, 0, 1.4], span: 34 },
};
const INT52_PRESETS = {
  "3D":  { pos: [10, 25, 38], target: [6.6, 0, 1.6], span: 50 },
  "low": { pos: [16, 12, 34], target: [6.6, 0, 1.2], span: 52 },
  "top": { pos: [6.6, 50, 9], target: [6.6, 0, 1.4], span: 48 },
};

// Lights
const hemiLight = new THREE.HemisphereLight(MOODS.day.hemiSky, MOODS.day.hemiGround, MOODS.day.hemiIntensity);
scene.add(hemiLight);
const ambientLight = new THREE.AmbientLight(0xffffff, MOODS.day.ambientIntensity);
scene.add(ambientLight);
const sunLight = new THREE.DirectionalLight(MOODS.day.sunColor, MOODS.day.sunIntensity);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 10;
sunLight.shadow.camera.far = 280;
const sd = 86;
sunLight.shadow.camera.left = -sd;
sunLight.shadow.camera.right = sd;
sunLight.shadow.camera.top = sd;
sunLight.shadow.camera.bottom = -sd;
sunLight.shadow.bias = -0.0005;
sunLight.shadow.normalBias = 0.04;
scene.add(sunLight);

// ---- Scene Groups ----
const exteriorGroup = new THREE.Group();
const bitexco = createBitexcoTower();
const city = createCityEnvironment();
exteriorGroup.add(bitexco.group, city.group);
scene.add(exteriorGroup);

const interiors = createInteriorManager();
scene.add(interiors.root);
const simulation = createSimulation({ canvas, camera });

// ---- State ----
const state = {
  viewMode: "exterior",
  currentFloor: 1,
  mood: "day",
  paused: false,
  showLabels: true,
  showGrid: false,
  autoOrbit: false,
  camLerp: null,
};

function getPresets(viewMode, floorId) {
  if (viewMode === "exterior") return EXT_PRESETS;
  return floorId === 52 ? INT52_PRESETS : INT_PRESETS;
}

// Moves an interior preset back until `span` fits in the gap between the two side panels
function fitPreset({ pos, target, span }) {
  if (!span) return { pos, target };
  const w = window.innerWidth, h = window.innerHeight;
  const gap = document.querySelector(".right-rail").getBoundingClientRect().left
    - document.querySelector(".sim-panel").getBoundingClientRect().right;
  const visible = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * (Math.max(gap, w * 0.35) / h);
  const at = new THREE.Vector3(...target);
  const offset = new THREE.Vector3(...pos).sub(at).setLength(Math.min(span / visible, controls.maxDistance));
  return { pos: offset.add(at).toArray(), target };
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

function applyMood(moodKey) {
  state.mood = moodKey;
  const m = MOODS[moodKey];
  const sunVec = bakeEnvironment(m);

  sunLight.position.copy(sunVec).multiplyScalar(140);
  if (sunLight.position.y < 18) sunLight.position.y = Math.max(24, sunLight.position.y);
  sunLight.color.setHex(m.sunColor);
  sunLight.intensity = state.viewMode === "interior" ? m.interiorSunIntensity : m.sunIntensity;

  hemiLight.color.setHex(m.hemiSky);
  hemiLight.groundColor.setHex(m.hemiGround);
  hemiLight.intensity = state.viewMode === "interior" ? m.interiorFillIntensity : m.hemiIntensity;
  ambientLight.intensity = m.ambientIntensity;

  scene.fog.color.setHex(m.fogColor);
  bloomPass.radius = m.bloomRadius;
  if (state.viewMode === "interior") {
    sky.visible = false;
    nightSkyMesh.visible = false;
    stars.visible = false;
    scene.background = new THREE.Color(m.interiorBg);
    scene.fog.density = 0.0;
    renderer.toneMappingExposure = m.interiorExposure;
    bloomPass.strength = 0.14;
    bloomPass.threshold = 1.15;
  } else {
    scene.background = null;
    scene.fog.density = m.fogDensity;
    renderer.toneMappingExposure = m.exposure;
    bloomPass.strength = m.bloomStrength;
    bloomPass.threshold = m.bloomThreshold;
  }

  bitexco.setMood(m);
  city.setMood(m);

  document.querySelectorAll(".mood-btn").forEach((b) => b.classList.toggle("active", b.dataset.mood === moodKey));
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
    <button class="floor-btn" title="${layout.name}">
      <span class="floor-num">${layoutCode(layout)}</span>
      <span class="floor-meta">
        <span class="floor-name">${layout.name}</span>
        <span class="floor-desc">${floors.length} tầng</span>
      </span>
    </button>
    <div class="floor-chips" role="group" aria-label="Chọn tầng">
      ${floors.length > 1 ? floors.map((fl) => `<button data-floor="${fl.id}">${fl.id > 0 ? fl.id : fl.code}</button>`).join("") : ""}
    </div>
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
  btnExterior.classList.toggle("active", isExt);
  document.querySelectorAll(".layout-row").forEach((row) => {
    row.classList.toggle("active", !isExt && row.dataset.layout === FLOOR_MAP[state.currentFloor].layout.id);
    row.classList.remove("hovered");
  });
  document.querySelectorAll(".floor-chips [data-floor]").forEach((b) => {
    b.setAttribute("aria-pressed", !isExt && Number(b.dataset.floor) === state.currentFloor);
  });
  btnLabels.disabled = isExt;
  btnGrid.disabled = isExt;
  btnLabels.classList.toggle("active", !isExt && state.showLabels);
  btnGrid.classList.toggle("active", !isExt && state.showGrid);
  btnOrbit.classList.toggle("active", state.autoOrbit);
  btnPause.classList.toggle("active", state.paused);
  btnPause.textContent = state.paused ? "Chạy cảnh" : "Dừng cảnh";

  // Keep sky visible behind interiors (no pitch-black empty void!)
  applyMood(state.mood);

  if (isExt) {
    viewSubtitle.textContent = "Toàn cảnh Quận 1 • Công viên & Đại lộ";
    viewDot.style.background = "#38bdf8";
    viewDot.style.boxShadow = "0 0 8px #38bdf8";
    tooltip.classList.add("hidden");
    roomLabelsLayer.innerHTML = "";
    infoTitle.textContent = "THÔNG TIN THÀNH PHỐ";
    refreshExteriorInfo();
  } else {
    const fMeta = FLOOR_MAP[state.currentFloor];
    const fObj = interiors.active;
    viewSubtitle.textContent = `${fMeta.code} — ${fMeta.name}`;
    viewDot.style.background = fMeta.accent;
    viewDot.style.boxShadow = `0 0 8px ${fMeta.accent}`;
    tooltip.classList.add("hidden");
    infoTitle.textContent = `CHI TIẾT ${fMeta.code}`;
    const s = fObj.stats;
    infoContent.innerHTML = `
      <div class="info-rooms">
        ${s.rooms.map((r) => `<div class="room-item ${r.restricted ? "restricted" : ""}">${r.name}</div>`).join("")}
      </div>
      <div class="info-divider"></div>
      <div class="info-row"><span class="info-lbl">Robot</span><span class="info-val">${s.robotCount} robot</span></div>
      <div class="info-row"><span class="info-lbl">Nhân sự / khách</span><span class="info-val">${s.peopleCount} người</span></div>
      <div class="info-row"><span class="info-lbl">Vết bẩn cần dọn</span><span class="info-val">${s.dirtCount}</span></div>
      <div class="info-row"><span class="info-lbl">Ô đi được</span><span class="info-val">${s.passableCells}/${s.totalCells} ô</span></div>
      <div class="info-tip">${s.staffOnly ? "Cả tầng là khu hạn chế, chỉ robot bảo trì được vào. " : ""}Bật <b>Lưới AI (G)</b>: xám là đồ vật, đỏ là khu hạn chế, vàng là ô đi tốn hơn (số là chi phí).</div>
    `;
    rebuildRoomLabelDOM(fObj);
    // Last, because the info card has just changed the height left for the list
    document.querySelector(".layout-row.active").scrollIntoView({ block: "nearest" });
  }
}

function refreshExteriorInfo() {
  if (state.viewMode !== "exterior") return;
  const st = city.getTrafficState();
  const tlText = st.south === "green" ? "Đèn Xanh" : st.south === "yellow" ? "Đèn Vàng" : "Đèn Đỏ";
  infoContent.innerHTML = `
    <div class="info-row"><span class="info-lbl">Quy mô tháp</span><span class="info-val">68 tầng nổi, 3 tầng hầm</span></div>
    <div class="info-row"><span class="info-lbl">Sân đỗ trực thăng</span><span class="info-val">Tầng 52 (Helipad)</span></div>
    <div class="info-row"><span class="info-lbl">Phương tiện</span><span class="info-val">${city.vehicleCount} xe lưu thông</span></div>
    <div class="info-row"><span class="info-lbl">Người đi bộ</span><span class="info-val">${city.pedestrianCount} người</span></div>
    <div class="info-row"><span class="info-lbl">Giao lộ chính</span><span class="info-val ${st.south}">${tlText}</span></div>
    <div class="info-divider"></div>
    <div class="info-tip">Rê chuột và nhấn trực tiếp lên tầng của tháp Bitexco hoặc nút bên trên để vào xem nội thất.</div>
  `;
}

let roomLabelEls = [];
function rebuildRoomLabelDOM(fObj) {
  roomLabelsLayer.innerHTML = "";
  roomLabelEls = fObj.labels.map((lbl) => {
    const el = document.createElement("div");
    el.className = `room-label${lbl.restricted ? " restricted" : ""}`;
    el.textContent = lbl.text;
    roomLabelsLayer.appendChild(el);
    return { el, pos: new THREE.Vector3(...lbl.pos) };
  });
}

function enterExterior(instant = false) {
  state.viewMode = "exterior";
  bitexco.setHighlight(null);
  exteriorGroup.visible = true;
  simulation.leaveFloor();
  interiors.close();
  controls.minDistance = 14;
  controls.maxDistance = 195;
  moveCameraTo("3D", instant);
  document.querySelectorAll(".ctrl-btn[data-preset]").forEach((x) => x.classList.toggle("active", x.dataset.preset === "3D"));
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
  const floor = interiors.open(floorId);
  floor.setGridVisible(state.showGrid);
  simulation.enterFloor(floor);
  controls.minDistance = 10;
  controls.maxDistance = 140; // the helipad needs it on a narrow window
  document.body.dataset.view = state.viewMode;
  if (!sameLayout) {
    moveCameraTo("3D", false);
    document.querySelectorAll(".ctrl-btn[data-preset]").forEach((x) => x.classList.toggle("active", x.dataset.preset === "3D"));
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
    moveCameraTo(b.dataset.preset, false);
    document.querySelectorAll(".ctrl-btn[data-preset]").forEach((x) => x.classList.toggle("active", x === b));
    btnOrbit.classList.remove("active");
  });
});
btnOrbit.addEventListener("click", () => {
  state.autoOrbit = !state.autoOrbit;
  btnOrbit.classList.toggle("active", state.autoOrbit);
});
document.getElementById("btn-reset").addEventListener("click", () => {
  state.autoOrbit = false;
  moveCameraTo("3D", false);
  document.querySelectorAll(".ctrl-btn[data-preset]").forEach((x) => x.classList.toggle("active", x.dataset.preset === "3D"));
  updateHUD();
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
  if (e.code === "Space" && e.target.closest?.("button")) return;
  const onSlider = e.target.closest?.("input"); // there the arrow keys move the slider
  if (e.key === "Escape" || (e.key === "0" && !typed)) enterExterior();
  else if (/^[0-9]$/.test(e.key)) typeFloor(e.key);
  else if (e.key === "PageUp" || e.key === "PageDown" || (!onSlider && (e.key === "ArrowUp" || e.key === "ArrowDown"))) {
    e.preventDefault();
    stepFloor(e.key.endsWith("Up") ? 1 : -1);
  } else if (e.key.toLowerCase() === "r") {
    moveCameraTo("3D", false);
    document.querySelectorAll(".ctrl-btn[data-preset]").forEach((x) => x.classList.toggle("active", x.dataset.preset === "3D"));
  } else if (e.key.toLowerCase() === "l" && state.viewMode === "interior") btnLabels.click();
  else if (e.key.toLowerCase() === "g" && state.viewMode === "interior") btnGrid.click();
  else if (e.code === "Space") { e.preventDefault(); if (!simulation.togglePlay()) btnPause.click(); }
});

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = { x: 0, y: 0 };

canvas.addEventListener("pointermove", (e) => {
  if (state.viewMode !== "exterior") return;
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(bitexco.hitMeshes, false);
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
  const hits = raycaster.intersectObjects(bitexco.hitMeshes, false);
  if (hits.length > 0) enterFloor(hits[0].object.userData.floorId);
});

window.addEventListener("resize", () => {
  const w = window.innerWidth, h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloomPass.setSize(w, h);
});

// ---- Launch ----
moveCameraTo("3D", true);
updateHUD();
setTimeout(() => document.getElementById("loading").classList.add("done"), 350);

// ---- Render Loop ----
let lastTime = performance.now();
let simTime = 0;
let infoTick = 0;
const tmpProj = new THREE.Vector3();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (!state.paused) {
    simTime += dt;
    if (state.viewMode === "exterior") {
      bitexco.update(simTime, MOODS[state.mood]);
      city.update(dt, simTime);
      infoTick += dt;
      if (infoTick > 0.5) { infoTick = 0; refreshExteriorInfo(); }
    } else {
      interiors.active.update(dt, simTime);
    }
  }

  if (state.viewMode === "interior") simulation.update(dt);

  if (state.camLerp) {
    const k = 1 - Math.exp(-dt * 6.5);
    camera.position.lerp(state.camLerp.pos, k);
    controls.target.lerp(state.camLerp.target, k);
    if (camera.position.distanceTo(state.camLerp.pos) < 0.08) state.camLerp = null;
  }

  controls.autoRotate = state.autoOrbit;
  controls.autoRotateSpeed = 0.85;
  controls.update();

  if (state.viewMode === "interior" && state.showLabels) {
    const goal = simulation.goalPosition();
    for (const item of roomLabelEls) {
      tmpProj.copy(item.pos);
      // Lift the label of the goal room clear of the goal pin
      const isGoal = !!goal && Math.hypot(goal[0] - item.pos.x, goal[1] - item.pos.z) < 2.4;
      if (isGoal) tmpProj.y = Math.max(tmpProj.y, 3.4);
      item.el.classList.toggle("goal", isGoal);
      tmpProj.project(camera);
      if (tmpProj.z > 1) {
        item.el.style.display = "none";
      } else {
        item.el.style.display = "block";
        item.el.style.left = `${(tmpProj.x * 0.5 + 0.5) * window.innerWidth}px`;
        item.el.style.top = `${(-tmpProj.y * 0.5 + 0.5) * window.innerHeight}px`;
      }
    }
  }

  composer.render();
}

window.__bitexcoApp = { enterExterior, enterFloor, applyMood, state, moveCameraTo };
requestAnimationFrame(animate);
