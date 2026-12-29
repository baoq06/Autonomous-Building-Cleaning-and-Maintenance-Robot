// Pieces the layouts in layouts-grid.js are furnished with, plus the robots, people and flag of every floor. They are
// drawn by town3d.js, work3d.js and crew3d.js in web/models/js; here each gets the name and arguments the layouts use.
// Every piece stands on y = 0, is centred on its own origin and faces +Z.
// A piece narrower than 2.7 (x) and shallower than 2.2 (z) blocks exactly one grid cell.
// Every piece also has an entry in web/models/danh-sach.json ("draw" is the name of its function), which
// gives it an ID in the model viewer.

import * as THREE from "three";
import { Batch, MAT } from "../../js/batch.js";
import { rod } from "../../models/js/office3d.js";
import { FLAG_AT, flag_pole, HIP, person_arm, person_body, person_leg, ROBOT_PARTS, ROBOTS, SHOULDER } from "../../models/js/crew3d.js";
import { TOWN } from "../../models/js/town3d.js";
import { WORK } from "../../models/js/work3d.js";
import { ROBOT_SPECS } from "./config.js";
import { layOnFloor } from "./floors.js";
import { flatGeometry, insideWall, PLAN_H, PLAN_W, planToPos } from "./grid.js";
import { mergeParts, partsOf } from "./merge.js";
import { createVietnamFlagTexture } from "./textures.js";

// Same look = same material, so a floor can be merged into a few draw calls
const materials = new Map();
export function makeMat(color, roughness = 0.55, metalness = 0.08, extra = null) {
  if (extra) return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const key = `${color}|${roughness}|${metalness}`;
  if (!materials.has(key)) materials.set(key, new THREE.MeshStandardMaterial({ color, roughness, metalness }));
  return materials.get(key);
}

// Draws a model once for each set of arguments; what is returned is a copy that shares its geometry
const drawings = new Map();
export function model(draw, ...args) {
  if (!drawings.has(draw)) drawings.set(draw, new Map());
  const known = drawings.get(draw), look = JSON.stringify(args);
  if (!known.has(look)) {
    const batch = new Batch();
    draw(batch, ...args);
    known.set(look, batch.build());
  }
  return known.get(look).clone();
}

// The same for a part that moves by itself, in as few meshes as possible. Its shirt keeps its own material.
const compact = new Map();
export function movingModel(draw, ...args) {
  const key = `${draw.name}|${JSON.stringify(args)}`;
  if (!compact.has(key)) compact.set(key, new THREE.Group().add(...mergeParts(partsOf(model(draw, ...args)), { keep: new Set([MAT.m3Shirt]) })));
  return compact.get(key).clone();
}

// ---- Car park ----
export const mkCar = (color = 0xe2e8f0) => model(TOWN.car, color);
export const mkMotorbikes = () => model(TOWN.motorbikes); // three side by side
export const mkPillar = () => model(TOWN.pillar);
export const mkGuardBooth = () => model(TOWN.guard_booth);

// ---- Shops ----
export const mkClothesRack = () => model(TOWN.clothes_rack);
export const mkDisplayTable = () => model(TOWN.display_table);
export const mkGadgetTable = () => model(TOWN.gadget_table);
export const mkCheckout = () => model(TOWN.checkout);
export const mkKiosk = () => model(TOWN.kiosk);

// ---- Food ----
export const mkFoodStall = (name, color) => model(TOWN.food_stall, name, color);
export const mkDiningSet = () => model(TOWN.dining_set);
export const mkTrayStation = () => model(TOWN.tray_station);

// ---- VIP restaurant: linen, velvet, brass ----
export const mkFineTable = (color = 0x7f1d2d) => model(TOWN.fine_table, color);
export const mkBanquetTable = (w = 3.0, color = 0x14503c) => model(TOWN.banquet_table, w, color);
export const mkBooth = (color = 0x14503c) => model(TOWN.booth, color); // open towards +Z
export const mkGrandPiano = () => model(TOWN.grand_piano); // the pianist sits at -X, the lid opens towards +Z
export const mkWineWall = () => model(TOWN.wine_wall);
export const mkHostDesk = () => model(TOWN.host_desk);

// ---- Classroom and library ----
export const mkStudentDesk = () => model(WORK.student_desk);
export const mkBoard = (message) => model(WORK.class_board, message); // wider than one cell on purpose: it hangs behind the first row
export const mkBookshelf = (w = 1.8, rows = 4) => model(WORK.library_shelf, w, rows);
export const mkBookStack = (w = 1.8) => model(WORK.double_shelf, w); // low, books on both sides; the camera can look over it
export const mkReadingTable = (w = 3.0) => model(WORK.reading_table, w);

// ---- Office and lounge ----
export const mkPlant = () => model(WORK.plant);
export const mkOfficeDesk = (screenColor = 0x38bdf8) => model(WORK.twin_desk, screenColor);
export const mkExecDesk = () => model(WORK.exec_desk);
export const mkMeetingTable = (w = 3.2, d = 1.3, chairColor = 0x1f2937) => model(WORK.conference_table, w, d, chairColor); // chairs along both long sides
export const mkArmchair = (color = 0x8c5a3c) => model(WORK.easy_chair, color);
export const mkSofa = (color = 0x5b3a24, length = 3.0) => model(WORK.long_sofa, color, length);
export const mkTable = (w = 1.9, d = 1.0, h = 0.46, glassTop = false) => model(WORK.low_table, w, d, h, glassTop);
export const mkCabinet = () => model(WORK.cabinet);

// ---- Plant rooms ----
export const mkChiller = () => model(WORK.chiller);
export const mkWaterTank = () => model(WORK.water_tank);
export const mkPump = () => model(WORK.pump);
export const mkElectricCabinet = () => model(WORK.electric_cabinet);

// The lights are added to ledMats and blink there; every rack gets its own rhythm
export function mkServerRack(ledMats) {
  const rack = model(WORK.server_rack), variant = ledMats.length / 6;
  for (let i = 0; i < 6; i++) {
    const mat = makeMat(0x22c55e, 0.2, 0.0, { emissive: 0x22c55e, emissiveIntensity: 1.4 });
    ledMats.push({ mat, offset: variant * 1.3 + i * 0.7 });
    const lights = model(WORK.server_lights, i);
    lights.children[0].material = mat;
    rack.add(lights);
  }
  return rack;
}

export const mkWetSign = () => model(TOWN.wet_sign);

// ---- Robots and people ----

// lidarRing lies around the robot on the floor, interiors.js makes it pulse.
// parts: the brushes, pads or arm joints that handling.js moves, by their names in ROBOT_PARTS
export function mkRobot(type) {
  const { body, trim, ring } = ROBOT_SPECS[type];
  const group = movingModel(ROBOTS[type], body, trim), parts = {};
  for (const [name, draw, args, at, parent] of ROBOT_PARTS[type](trim)) {
    parts[name] = movingModel(draw, ...args);
    parts[name].position.set(...at);
    (parts[parent] ?? group).add(parts[name]);
  }
  const lidarRing = new THREE.Mesh(
    new THREE.RingGeometry(0.68, 0.78, 48),
    new THREE.MeshBasicMaterial({ color: ring, transparent: true, opacity: 0.68, side: THREE.DoubleSide }),
  );
  lidarRing.rotation.x = -Math.PI / 2;
  lidarRing.position.y = 0.045;
  group.add(lidarRing);
  return { group, lidarRing, parts };
}

// look: which of the PERSON_LOOKS of crew3d.js. The limbs hang from hip and shoulder and swing about their own x axis.
export function mkPersonIndoor(shirtColor, look = 0) {
  const shirt = makeMat(shirtColor, 0.85, 0.02, {}); // its own material, the colour changes from floor to floor
  const limb = (draw, args, x, y) => {
    const object = movingModel(draw, ...args);
    object.position.set(x, y, 0);
    return object;
  };
  const lLeg = limb(person_leg, [look], -HIP[0], HIP[1]), rLeg = limb(person_leg, [look], HIP[0], HIP[1]);
  const lArm = limb(person_arm, [-1, look], -SHOULDER[0], SHOULDER[1]), rArm = limb(person_arm, [1, look], SHOULDER[0], SHOULDER[1]);
  const group = new THREE.Group().add(movingModel(person_body, look), lLeg, rLeg, lArm, rArm);
  group.traverse((o) => { if (o.material === MAT.m3Shirt) o.material = shirt; });
  return { group, lLeg, rLeg, lArm, rArm, shirt };
}

// Vietnamese flag on a pole. wave(time) makes it move.
export function mkFlag() {
  const [x, y] = FLAG_AT, WIDTH = 2.8;
  const cloth = new THREE.PlaneGeometry(WIDTH, 1.85, 32, 12).translate(WIDTH / 2, 0, 0);
  const rest = cloth.attributes.position.array.slice();
  const flag = new THREE.Mesh(cloth, makeMat(0xffffff, 0.72, 0.05, { map: createVietnamFlagTexture(), side: THREE.DoubleSide }));
  flag.position.set(x, y, 0);
  flag.castShadow = true;
  const wave = (time) => {
    const attr = cloth.attributes.position;
    for (let i = 0; i < attr.count; i++) {
      const bx = rest[i * 3], by = rest[i * 3 + 1], free = bx / WIDTH; // 0 at the pole, 1 at the loose end
      attr.setXYZ(i, bx * (1 - 0.05 * free), by - 0.16 * free * free,
        free * (0.26 * Math.sin(bx * 2.8 - time * 5.0 + by * 0.5) + 0.07 * Math.sin(bx * 6.1 - time * 7.3 - by * 1.4)));
    }
    attr.needsUpdate = true;
    cloth.computeVertexNormals();
  };
  wave(0);
  return { group: new THREE.Group().add(model(flag_pole), flag), wave };
}

// ---- Painted areas and plain blocks ----

const RUG_TONE = 0.604; // brightness of the plain part of a rug, which leaves room for its brighter border
function areaTexture(kind, w, d) {
  const canvas = document.createElement("canvas");
  const S = 40; // pixels per unit
  canvas.width = Math.round(w * S);
  canvas.height = Math.round(d * S);
  const ctx = canvas.getContext("2d"), W = canvas.width, H = canvas.height;
  const stripes = (step, width) => {
    ctx.lineWidth = width;
    for (let i = -H; i < W + H; i += step) { ctx.beginPath(); ctx.moveTo(i, H); ctx.lineTo(i + H, 0); ctx.stroke(); }
  };
  if (kind === "rug") {
    ctx.fillStyle = "#cccccc";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#fffaf0";
    ctx.lineWidth = 5;
    ctx.strokeRect(14, 14, W - 28, H - 28);
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, W - 48, H - 48);
  } else if (kind === "ramp") {
    // Two lanes that lead to the ramp on the right, cars keep to the right
    ctx.fillStyle = "#4d5259";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#f0bf2c";
    for (let x = 0; x < W; x += 1.5 * S) ctx.fillRect(x, H / 2 - 2, 0.9 * S, 4);
    ctx.fillStyle = "#eef0f1";
    for (let x = 1.1 * S; x < W - S; x += 2.4 * S) for (const [y, s] of [[H * 0.75, 1], [H * 0.25, -1]]) {
      ctx.beginPath();
      for (const [a, c] of [[-0.8, 0.09], [0.1, 0.09], [0.1, 0.34], [0.8, 0], [0.1, -0.34], [0.1, -0.09], [-0.8, -0.09]]) ctx.lineTo(x + a * s * S, y + c * S);
      ctx.fill();
    }
  } else if (kind === "grate") {
    ctx.fillStyle = "#4b5563";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#1f2630";
    for (let y = 4; y < H; y += 13) for (let x = 4; x < W; x += 13) ctx.fillRect(x, y, 8, 8);
  } else {
    // hazard: striped frame around a restricted area
    ctx.fillStyle = "#18181b";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#facc15";
    stripes(26, 9);
    ctx.clearRect(16, 16, W - 32, H - 32);
    ctx.fillStyle = "rgba(127, 29, 29, 0.35)";
    ctx.fillRect(16, 16, W - 32, H - 32);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// Floor marking that covers whole cells of the plan: rows [from, to] x cols [from, to]. From the first or last row or column
// it goes on to the outer wall, like the costs and restricted areas it stands for. Drawn in place, so it is put at 0, 0.
export function mkArea({ kind, rows, cols, color }) {
  const reach = ([from, to], last) => [from === 0 ? -1.5 : from - 0.5, to === last ? last + 1.5 : to + 0.5];
  const [top, bottom] = reach(rows, PLAN_H - 1), [left, right] = reach(cols, PLAN_W - 1);
  const [x0, z0] = planToPos([top, left]), [x1, z1] = planToPos([bottom, right]), w = x1 - x0 - 0.12, d = z1 - z0 - 0.12;
  const geometry = flatGeometry(insideWall((x0 + x1) / 2, (z0 + z1) / 2, w, d)).translate(0, 0.018, 0), { position, uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (position.getX(i) - x0 - 0.06) / w, (z1 - 0.06 - position.getZ(i)) / d);
  const material = new THREE.MeshStandardMaterial({ map: areaTexture(kind, w, d), roughness: 0.6, transparent: kind === "hazard", depthWrite: kind !== "hazard" });
  if (kind === "rug") layOnFloor(material, "rug", new THREE.Color(color).multiplyScalar(1 / RUG_TONE));
  const mesh = new THREE.Mesh(geometry, kind === "rug" ? material : layOnFloor(material));
  mesh.receiveShadow = true;
  return new THREE.Group().add(mesh);
}

// Painted lines
export function mkBlock(w, h, d, y, color, roughness = 0.6, metalness = 0.06) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), makeMat(color, roughness, metalness));
  mesh.position.y = y;
  mesh.castShadow = mesh.receiveShadow = true;
  return new THREE.Group().add(mesh);
}

// Pipe of radius r through the points [x, y, z]: rounded elbows, a flange at both ends and a joint every two metres.
// first: distance of the first flange from the start, more than the radius of the pipe this one branches off from
export function mkPipe(mat, r, points, first = 0.03) {
  const batch = new Batch(), at = points.map((p) => new THREE.Vector3(...p)), bend = r * 2;
  const collar = (p, along, wide, long) => rod(batch, "m3SteelLight", r * wide, p.clone().addScaledVector(along, -long / 2).toArray(), p.clone().addScaledVector(along, long / 2).toArray(), 20);
  for (let i = 0; i < at.length - 1; i++) {
    const along = at[i + 1].clone().sub(at[i]).normalize();
    const from = at[i].clone().addScaledVector(along, i ? bend : 0), to = at[i + 1].clone().addScaledVector(along, i < at.length - 2 ? -bend : 0);
    const length = from.distanceTo(to), joints = Math.round(length / 2);
    rod(batch, mat, r, from.toArray(), to.toArray(), 20);
    for (let k = 1; k < joints; k++) collar(from.clone().lerp(to, k / joints), along, 1.22, 0.07);
    if (!i) collar(from.clone().addScaledVector(along, first), along, 1.5, 0.05);
    if (i === at.length - 2) { collar(to.clone().addScaledVector(along, -0.03), along, 1.5, 0.05); continue; }
    const next = at[i + 2].clone().sub(at[i + 1]).normalize();
    const elbow = new THREE.QuadraticBezierCurve3(to, at[i + 1], at[i + 1].clone().addScaledVector(next, bend));
    batch.add(mat, new THREE.TubeGeometry(elbow, 8, r, 20), new THREE.Matrix4());
    collar(elbow.v0, along, 1.16, 0.03);
    collar(elbow.v2, next, 1.16, 0.03);
  }
  return batch.build();
}
