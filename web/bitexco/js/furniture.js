// Furniture drawn here instead of taken from web/models: used by the layouts in layouts-grid.js, plus the
// robots and people of every floor. Every piece stands on y = 0, is centred on its own origin and faces +Z.
// A piece narrower than 2.7 (x) and shallower than 2.2 (z) blocks exactly one grid cell.
// Every piece also has an entry in web/models/danh-sach.json ("draw" is the name of its function), which
// gives it an ID in the model viewer.

import * as THREE from "three";
import { ROBOT_SPECS } from "./config.js";
import { CELL_D, CELL_W } from "./grid.js";
import { createVietnamFlagTexture } from "./textures.js";

// Same look = same material, so a floor can be merged into a few draw calls
const materials = new Map();
export function makeMat(color, roughness = 0.55, metalness = 0.08, extra = null) {
  if (extra) return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const key = `${color}|${roughness}|${metalness}`;
  if (!materials.has(key)) materials.set(key, new THREE.MeshStandardMaterial({ color, roughness, metalness }));
  return materials.get(key);
}

function glowMat(color, intensity = 0.55) {
  const key = `glow|${color}|${intensity}`;
  if (!materials.has(key)) {
    materials.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.2, emissive: color, emissiveIntensity: intensity }));
  }
  return materials.get(key);
}

const GLASS = new THREE.MeshPhysicalMaterial({ color: 0xbcdcf2, roughness: 0.1, transparent: true, opacity: 0.36 });
const TABLE_GLASS = new THREE.MeshPhysicalMaterial({ color: 0xcbe8f6, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.62 });

// ---- Shorthand for building pieces out of simple solids ----
function part(geometry, mat, x, y, z) {
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = !mat.transparent;
  mesh.receiveShadow = true;
  return mesh;
}
const box = (w, h, d, mat, x = 0, y = h / 2, z = 0) => part(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const cyl = (r, h, mat, x = 0, y = h / 2, z = 0, rTop = r) => part(new THREE.CylinderGeometry(rTop, r, h, 16), mat, x, y, z);
const lying = (mesh, axis = "z") => { mesh.rotation[axis] = Math.PI / 2; return mesh; };
const groupOf = (...parts) => { const g = new THREE.Group(); g.add(...parts.flat()); return g; };

// Text painted on a flat board
function mkSign(text, w, h, bg, fg = "#ffffff") {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = Math.round((512 * h) / w);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = fg;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  let size = canvas.height * 0.66;
  do { ctx.font = `700 ${size}px "Segoe UI", sans-serif`; size -= 4; } while (ctx.measureText(text).width > canvas.width * 0.88);
  ctx.fillText(text, canvas.width / 2, canvas.height * 0.53);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.28, roughness: 0.6 }));
}

// ---- Office, lounge, robots and people ----

export function mkPlant(scale = 1.0) {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.45 * scale, 0.34 * scale, 0.62 * scale, 12), makeMat(0xe2ddd4, 0.72));
  pot.position.y = 0.31 * scale; pot.castShadow = true;
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.40 * scale, 0.40 * scale, 0.08 * scale, 12), makeMat(0x3b2c20, 0.95));
  soil.position.y = 0.60 * scale;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * scale, 0.08 * scale, 0.7 * scale, 6), makeMat(0x5c4028, 0.9));
  stem.position.y = 0.92 * scale;
  g.add(pot, soil, stem);
  for (let i = 0; i < 4; i++) {
    const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry((0.46 - i * 0.05) * scale, 1), makeMat(i % 2 ? 0x2f7d46 : 0x3b9654, 0.78));
    leaf.position.set(Math.cos(i * 1.6) * 0.18 * scale, (1.28 + i * 0.14) * scale, Math.sin(i * 1.6) * 0.18 * scale);
    leaf.scale.set(1.1, 0.85, 1.1);
    leaf.castShadow = true;
    g.add(leaf);
  }
  return g;
}

export function mkSofa(colorHex = 0x334155, len = 2.8) {
  const g = new THREE.Group();
  const fab = makeMat(colorHex, 0.84, 0.04);
  const dark = makeMat(0x1e293b, 0.6, 0.25);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(len, 0.42, 1.0), fab);
  seat.position.y = 0.32; seat.castShadow = true;
  const back = new THREE.Mesh(new THREE.BoxGeometry(len, 0.68, 0.24), fab);
  back.position.set(0, 0.62, -0.38); back.castShadow = true;
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.54, 1.0), fab);
  armL.position.set(-len / 2 + 0.11, 0.44, 0);
  const armR = armL.clone(); armR.position.x = len / 2 - 0.11;
  for (const lx of [-len / 2 + 0.18, len / 2 - 0.18]) {
    for (const lz of [-0.36, 0.36]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.14, 6), dark);
      leg.position.set(lx, 0.07, lz);
      g.add(leg);
    }
  }
  const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.16), makeMat(0xe5d4be, 0.88));
  pillow.position.set(-len * 0.26, 0.68, -0.2);
  pillow.rotation.z = 0.18;
  g.add(seat, back, armL, armR, pillow);
  return g;
}

export function mkTable(w = 1.9, d = 1.0, h = 0.46, glassTop = false) {
  const g = new THREE.Group();
  const topMat = glassTop ? TABLE_GLASS : makeMat(0xc49c70, 0.45, 0.06);
  const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), topMat);
  top.position.y = h; top.castShadow = true; top.receiveShadow = true;
  const legMat = makeMat(0x2d3748, 0.38, 0.72);
  for (const lx of [-w / 2 + 0.14, w / 2 - 0.14]) {
    for (const lz of [-d / 2 + 0.14, d / 2 - 0.14]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, h, 8), legMat);
      leg.position.set(lx, h * 0.5, lz);
      g.add(leg);
    }
  }
  g.add(top);
  return g;
}

export function mkOfficeDesk(screenColor = 0x38bdf8) {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 1.05), makeMat(0xe5e0d6, 0.5, 0.04));
  top.position.y = 0.78; top.castShadow = true; top.receiveShadow = true;
  const legMat = makeMat(0x334155, 0.4, 0.65);
  for (const lx of [-0.95, 0.95]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.78, 0.9), legMat);
    side.position.set(lx, 0.39, 0);
    g.add(side);
  }
  // Dual monitors
  for (const mx of [-0.36, 0.36]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.42, 0.05), makeMat(0x111827, 0.3, 0.5));
    frame.position.set(mx, 1.12, -0.26);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.60, 0.36), glowMat(screenColor));
    scr.position.set(mx, 1.12, -0.232);
    g.add(frame, scr);
  }
  // Ergonomic swivel chair
  const chMat = makeMat(0x1f2937, 0.72, 0.12);
  const cBase = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.34, 0.46, 8), legMat);
  cBase.position.set(0, 0.23, 0.72);
  const cSeat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 0.58), chMat);
  cSeat.position.set(0, 0.48, 0.72); cSeat.castShadow = true;
  const cBack = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.64, 0.10), chMat);
  cBack.position.set(0, 0.84, 0.98);
  g.add(top, cBase, cSeat, cBack);
  return g;
}

const BOOKS = [0xdc2626, 0x2563eb, 0xf59e0b, 0x10b981, 0x7c3aed, 0xe2e8f0];

// `rows` shelves of books on top of each other, 0.51 each
export function mkBookshelf(w = 1.8, rows = 4) {
  const wood = makeMat(0x7c5332, 0.65, 0.06), h = rows * 0.51 + 0.06;
  const n = Math.floor((w - 0.2) / 0.27);
  return groupOf(
    box(w, h, 0.12, wood, 0, h / 2, -0.2),
    Array.from({ length: rows + 1 }, (_, i) => box(w, 0.06, 0.5, wood, 0, 0.04 + i * 0.51)),
    [-1, 1].map((s) => box(0.06, h, 0.5, wood, s * (w / 2 - 0.03))),
    Array.from({ length: rows }, (_, row) => row).flatMap((row) => Array.from({ length: n }, (_, i) =>
      box(0.22, 0.3 + ((i * 7 + row * 3) % 4) * 0.035, 0.32, makeMat(BOOKS[(row + i) % BOOKS.length], 0.72),
        (i - (n - 1) / 2) * 0.27, 0.07 + row * 0.51 + 0.17, 0.04))));
}

// Low shelves back to back, books on both sides; the camera can look over them
export function mkBookStack(w = 1.8) {
  const front = mkBookshelf(w, 2), back = mkBookshelf(w, 2);
  front.position.z = 0.26;
  back.position.z = -0.26;
  back.rotation.y = Math.PI;
  return groupOf(front, back);
}

// The lights are added to ledMats and blink there; every rack gets its own rhythm
export function mkServerRack(ledMats) {
  const g = new THREE.Group(), variant = ledMats.length / 6;
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.55, 1.05), makeMat(0x111827, 0.38, 0.72));
  cab.position.y = 1.275; cab.castShadow = true;
  g.add(cab);
  for (let i = 0; i < 6; i++) {
    const ledM = makeMat(0x22c55e, 0.2, 0.0, { emissive: 0x22c55e, emissiveIntensity: 1.4 });
    ledMats.push({ mat: ledM, offset: variant * 1.3 + i * 0.7 });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.04), ledM);
    bar.position.set(0, 0.45 + i * 0.36, 0.53);
    g.add(bar);
  }
  return g;
}

export function mkRobot(type) {
  const spec = ROBOT_SPECS[type];
  const g = new THREE.Group();
  const bodyM = new THREE.MeshPhysicalMaterial({ color: spec.body, roughness: 0.24, metalness: 0.35, clearcoat: 0.9 });
  const trimM = new THREE.MeshStandardMaterial({ color: spec.trim, emissive: spec.trim, emissiveIntensity: 0.85, roughness: 0.25 });
  const darkM = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.32, metalness: 0.55 });

  if (type === "maint_bot") {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.62, 0.34, 24), bodyM);
    base.position.y = 0.20; base.castShadow = true;
    const bumper = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.035, 8, 28), trimM);
    bumper.rotation.x = Math.PI / 2; bumper.position.y = 0.34;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.52, 0.44), darkM);
    torso.position.y = 0.64; torso.castShadow = true;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.06), trimM);
    visor.position.set(0, 0.72, 0.22);
    const lidar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.18, 16), darkM);
    lidar.position.y = 0.98;
    g.add(base, bumper, torso, visor, lidar);
  } else {
    const puck = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.64, 0.26, 28), bodyM);
    puck.position.y = 0.16; puck.castShadow = true;
    const ringTrim = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.03, 8, 32), trimM);
    ringTrim.rotation.x = Math.PI / 2; ringTrim.position.y = 0.29;
    const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.12, 20), darkM);
    dome.position.set(0, 0.34, 0.18);
    g.add(puck, ringTrim, dome);
  }
  const lidarRing = new THREE.Mesh(
    new THREE.RingGeometry(0.68, 0.78, 32),
    new THREE.MeshBasicMaterial({ color: spec.ring, transparent: true, opacity: 0.68, side: THREE.DoubleSide })
  );
  lidarRing.rotation.x = -Math.PI / 2;
  lidarRing.position.y = 0.045;
  g.add(lidarRing);
  return { group: g, lidarRing };
}

export function mkPersonIndoor(shirtHex) {
  const g = new THREE.Group();
  const sMat = makeMat(shirtHex, 0.75, 0.08, {}); // its own material, the colour changes from floor to floor
  const pMat = makeMat(0x1e293b, 0.82);
  const skinMat = makeMat(0xecd1b6, 0.7);
  const lLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.52, 4, 8), pMat);
  lLeg.position.set(-0.12, 0.42, 0);
  const rLeg = lLeg.clone(); rLeg.position.x = 0.12;
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.20, 0.42, 4, 8), sMat);
  torso.position.y = 1.06; torso.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), skinMat);
  head.position.y = 1.54; head.castShadow = true;
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), makeMat(0x231f20, 0.82));
  hair.position.y = 1.57;
  g.add(lLeg, rLeg, torso, head, hair);
  return { group: g, lLeg, rLeg, shirt: sMat };
}

const STEEL = [0x94a3b8, 0.3, 0.8];
const DARK = [0x1f2937, 0.6, 0.2];
const BRASS = [0xc9a24b, 0.3, 0.8];

function chairAt(x, z, rotY = 0, color = 0x334155) {
  const g = groupOf(
    box(0.5, 0.08, 0.5, makeMat(color, 0.75), 0, 0.46),
    box(0.5, 0.5, 0.07, makeMat(color, 0.75), 0, 0.76, 0.22),
    cyl(0.05, 0.44, makeMat(...STEEL)), cyl(0.24, 0.04, makeMat(...STEEL)));
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  return g;
}

function stoolAt(x, z, h = 0.46, color = 0xb45309) {
  const g = groupOf(cyl(0.19, 0.07, makeMat(color, 0.7), 0, h), cyl(0.04, h, makeMat(...STEEL)));
  g.position.set(x, 0, z);
  return g;
}

export function mkStudentDesk() {
  const leg = makeMat(...STEEL);
  return groupOf(
    box(1.5, 0.06, 0.62, makeMat(0xd9b98a, 0.55), 0, 0.72, -0.2),
    [-0.66, 0.66].map((x) => box(0.05, 0.7, 0.5, leg, x, 0.35, -0.2)),
    box(0.42, 0.03, 0.3, makeMat(0xf8fafc, 0.8), -0.3, 0.765, -0.2),
    chairAt(0, 0.42, 0, 0x2563eb));
}

// Table with chairs along both long sides
export function mkMeetingTable(w = 3.2, d = 1.3, chairColor = 0x1f2937) {
  const n = Math.floor(w / 1.0);
  const xs = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * 1.0);
  return groupOf(
    box(w, 0.09, d, makeMat(0x9a6b43, 0.4), 0, 0.76),
    [-1, 1].map((s) => box(0.14, 0.72, d * 0.6, makeMat(...DARK), s * (w / 2 - 0.4))),
    xs.map((x) => chairAt(x, d / 2 + 0.16, 0, chairColor)),
    xs.map((x) => chairAt(x, -d / 2 - 0.16, Math.PI, chairColor)));
}

// Library table: a meeting table with green reading lamps
export function mkReadingTable(w = 3.0) {
  const brass = makeMat(...BRASS);
  return groupOf(mkMeetingTable(w, 1.1, 0x0f766e), [-w / 4, w / 4].map((x) => [
    cyl(0.1, 0.03, brass, x, 0.82), cyl(0.02, 0.34, brass, x, 0.98), box(0.44, 0.09, 0.18, glowMat(0x15803d, 0.5), x, 1.18)]).flat());
}

export function mkExecDesk() {
  const wood = makeMat(0x5b3a24, 0.4, 0.06);
  return groupOf(
    box(2.4, 0.1, 1.0, wood, 0, 0.78), box(2.2, 0.7, 0.08, wood, 0, 0.38, 0.4),
    [-1.1, 1.1].map((x) => box(0.12, 0.74, 0.9, wood, x)),
    box(0.8, 0.46, 0.05, makeMat(...DARK), 0.3, 1.12, 0.1), cyl(0.05, 0.12, makeMat(...STEEL), 0.3, 0.88, 0.1),
    chairAt(0, -0.72, Math.PI, 0x111827));
}

export function mkArmchair(color = 0x8c5a3c) {
  const fab = makeMat(color, 0.85, 0.04);
  return groupOf(
    box(1.0, 0.4, 0.95, fab, 0, 0.3), box(1.0, 0.62, 0.22, fab, 0, 0.68, -0.36),
    [-0.42, 0.42].map((x) => box(0.18, 0.56, 0.9, fab, x, 0.38)));
}

export function mkCabinet() {
  const body = makeMat(0xcbd5e1, 0.5, 0.3);
  return groupOf(box(1.4, 1.2, 0.55, body),
    [0.25, 0.6, 0.95].map((y) => box(1.3, 0.3, 0.03, makeMat(0xe2e8f0, 0.5, 0.2), 0, y, 0.285)));
}

// ---- Shops ----

export function mkClothesRack(colors = [0xf472b6, 0xfde68a, 0x93c5fd, 0xffffff, 0x475569]) {
  const steel = makeMat(...STEEL);
  return groupOf(lying(cyl(0.03, 1.8, steel, 0, 1.45)), [-0.88, 0.88].map((x) => cyl(0.03, 1.45, steel, x)),
    [-0.88, 0.88].map((x) => box(0.06, 0.04, 0.7, steel, x)),
    Array.from({ length: 9 }, (_, i) => box(0.09, 0.78, 0.46, makeMat(colors[i % colors.length], 0.9), (i - 4) * 0.19, 1.02)));
}

export function mkDisplayTable(colors = [0xf87171, 0x60a5fa, 0xfbbf24, 0x34d399]) {
  return groupOf(box(1.7, 0.08, 1.0, makeMat(0xe7d3b5, 0.5), 0, 0.72), [-0.7, 0.7].map((x) => box(0.08, 0.7, 0.8, makeMat(...DARK), x)),
    colors.map((c, i) => box(0.32, 0.16 + (i % 2) * 0.1, 0.4, makeMat(c, 0.8), (i - 1.5) * 0.4, 0.84 + (i % 2) * 0.05)));
}

export function mkGadgetTable() {
  return groupOf(box(1.8, 0.08, 0.95, makeMat(0xf8fafc, 0.3), 0, 0.82), box(1.4, 0.8, 0.5, makeMat(0xe2e8f0, 0.4), 0, 0.4),
    [-0.6, 0, 0.6].map((x) => box(0.46, 0.3, 0.03, glowMat(x ? 0x38bdf8 : 0xa78bfa, 0.7), x, 1.04, 0)));
}

export function mkCheckout(w = 1.9) {
  return groupOf(box(w, 0.9, 0.7, makeMat(0x334155, 0.5, 0.2)), box(w + 0.08, 0.06, 0.8, makeMat(0xf1f5f9, 0.3), 0, 0.93),
    box(0.4, 0.3, 0.05, glowMat(0x38bdf8, 0.5), -0.3, 1.14), box(0.5, 0.08, 0.4, makeMat(...DARK), 0.45, 1.0));
}

export function mkKiosk() {
  return groupOf(box(1.7, 0.95, 1.3, makeMat(0x7c3aed, 0.5)), box(1.8, 0.07, 1.4, makeMat(0xf8fafc, 0.3), 0, 0.98),
    [[-0.75, -0.55], [0.75, -0.55], [-0.75, 0.55], [0.75, 0.55]].map(([x, z]) => cyl(0.04, 2.1, makeMat(...STEEL), x, 1.05, z)),
    box(2.0, 0.1, 1.6, makeMat(0xfacc15, 0.7), 0, 2.14));
}

// ---- Food ----

export function mkFoodStall(name, color, w = 3.2) {
  const sign = mkSign(name, w * 0.86, 0.5, `#${color.toString(16).padStart(6, "0")}`);
  sign.position.set(0, 2.2, 0.52);
  return groupOf(box(w, 1.0, 0.8, makeMat(0xf1ece3, 0.5)), box(w, 0.3, 0.03, makeMat(color, 0.6), 0, 0.72, 0.41),
    box(w + 0.1, 0.06, 0.95, makeMat(0x57534e, 0.35), 0, 1.03),
    [-1, 1].map((s) => cyl(0.05, 2.4, makeMat(...STEEL), s * (w / 2 - 0.08), 1.2, -0.3)),
    box(w + 0.1, 0.62, 0.9, makeMat(0x292524, 0.7), 0, 2.2, 0.05), sign,
    [-0.9, -0.3, 0.3, 0.9].map((x) => cyl(0.17, 0.16, makeMat(...STEEL), x, 1.14)));
}

export function mkDiningSet(top = 0xf5e9d6, stool = 0xd97706) {
  return groupOf(cyl(0.58, 0.06, makeMat(top, 0.4), 0, 0.74), cyl(0.06, 0.72, makeMat(...DARK)), cyl(0.3, 0.04, makeMat(...DARK)),
    [[0.6, 0.6], [-0.6, 0.6], [0.6, -0.6], [-0.6, -0.6]].map(([x, z]) => stoolAt(x, z, 0.46, stool)));
}

export function mkTrayStation() {
  return groupOf(box(1.3, 1.1, 0.7, makeMat(0x64748b, 0.5, 0.3)), [-0.3, 0.3].map((x) => box(0.4, 0.24, 0.03, makeMat(0x0f172a, 0.6), x, 0.8, 0.36)),
    box(0.9, 0.12, 0.5, makeMat(0xf97316, 0.6), 0, 1.16));
}

// ---- VIP restaurant: linen, velvet, brass ----
const LINEN = [0xf7f1e6, 0.85, 0.02];
const EBONY = [0x2b1c16, 0.32, 0.1];

function velvetChairAt(x, z, rotY, color) {
  const velvet = makeMat(color, 0.9, 0.02), brass = makeMat(...BRASS);
  const g = groupOf(
    box(0.52, 0.16, 0.5, velvet, 0, 0.44), box(0.52, 0.56, 0.1, velvet, 0, 0.8, 0.22), box(0.54, 0.03, 0.12, brass, 0, 1.09, 0.22),
    [[-0.21, -0.2], [0.21, -0.2], [-0.21, 0.2], [0.21, 0.2]].map(([lx, lz]) => cyl(0.022, 0.36, brass, lx, 0.18, lz)));
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  return g;
}

// Plate with a brass rim
const plateAt = (x, y, z) => [cyl(0.15, 0.012, makeMat(...BRASS), x, y, z), cyl(0.13, 0.02, makeMat(0xffffff, 0.25), x, y + 0.006, z)];
const candleAt = (x, y, z = 0) => [cyl(0.05, 0.04, makeMat(...BRASS), x, y + 0.02, z), cyl(0.025, 0.16, makeMat(...LINEN), x, y + 0.12, z), cyl(0.024, 0.07, glowMat(0xffb347, 2.2), x, y + 0.235, z, 0.004)];

// Round table under a white cloth, four velvet chairs
export function mkFineTable(color = 0x7f1d2d) {
  const places = [[0, 1, 0], [1, 0, Math.PI / 2], [0, -1, Math.PI], [-1, 0, -Math.PI / 2]];
  return groupOf(cyl(0.66, 0.74, makeMat(...LINEN), 0, 0.37, 0, 0.6), candleAt(0, 0.74),
    places.flatMap(([x, z]) => plateAt(x * 0.4, 0.75, z * 0.4)),
    places.map(([x, z, turn]) => velvetChairAt(x * 0.82, z * 0.82, turn, color)));
}

// Long table of a private room
export function mkBanquetTable(w = 3.0, color = 0x14503c) {
  const n = Math.floor(w), xs = Array.from({ length: n }, (_, i) => i - (n - 1) / 2), brass = makeMat(...BRASS);
  return groupOf(box(w, 0.09, 1.1, makeMat(...EBONY), 0, 0.76), box(w + 0.02, 0.1, 0.34, makeMat(...LINEN), 0, 0.762),
    [-1, 1].map((s) => box(0.1, 0.72, 0.7, brass, s * (w / 2 - 0.4))),
    [-0.5, 0.5].flatMap((x) => candleAt(x, 0.81)),
    [-1, 1].flatMap((side) => xs.flatMap((x) => [...plateAt(x, 0.815, side * 0.36), velvetChairAt(x, side * 0.76, side > 0 ? 0 : Math.PI, color)])));
}

// Curved velvet bench around a small table, open towards +Z
export function mkBooth(color = 0x14503c) {
  const velvet = makeMat(color, 0.9, 0.02), brass = makeMat(...BRASS), N = 9;
  const bench = Array.from({ length: N }, (_, i) => {
    const segment = groupOf(box(0.36, 0.44, 0.44, velvet, 0, 0.24, 0.74), box(0.4, 1.06, 0.13, velvet, 0, 0.55, 0.98), box(0.41, 0.03, 0.15, brass, 0, 1.09, 0.98));
    segment.rotation.y = Math.PI + (i / (N - 1) - 0.5) * Math.PI * 1.12;
    return segment;
  });
  return groupOf(bench, cyl(0.42, 0.05, makeMat(...EBONY), 0, 0.74, 0.1), cyl(0.04, 0.72, brass, 0, 0.36, 0.1), cyl(0.24, 0.03, brass, 0, 0.02, 0.1), candleAt(0, 0.76, 0.1));
}

// Grand piano: the pianist sits at -X, the lid opens towards +Z
export function mkGrandPiano() {
  const lacquer = makeMat(0x0c0c10, 0.12, 0.25), brass = makeMat(...BRASS);
  const outline = new THREE.Shape();
  outline.moveTo(-0.7, -0.72);
  outline.lineTo(-0.1, -0.72);
  outline.bezierCurveTo(0.4, -0.72, 0.35, -0.08, 0.75, -0.02);
  outline.bezierCurveTo(1.1, 0.05, 1.2, 0.3, 1.2, 0.72);
  outline.lineTo(-0.7, 0.72);
  const slab = (depth) => new THREE.ExtrudeGeometry(outline, { depth, bevelEnabled: false, curveSegments: 14 }).rotateX(-Math.PI / 2);
  const lid = part(slab(0.03).translate(0, 0, 0.72), lacquer, 0, 0.95, -0.72);
  lid.rotation.x = -0.72;
  const strings = part(slab(0.01).scale(0.9, 1, 0.88), brass, 0.04, 0.925, 0);
  return groupOf(part(slab(0.3), lacquer, 0, 0.62, 0), strings, lid, cyl(0.015, 0.7, brass, 0.2, 1.22, 0.3),
    box(0.26, 0.1, 1.42, lacquer, -0.8, 0.69), box(0.17, 0.02, 1.26, makeMat(0xfaf7ef, 0.3), -0.82, 0.75), box(0.07, 0.03, 1.22, lacquer, -0.77, 0.765),
    [[-0.55, -0.58], [-0.55, 0.58], [0.95, -0.4]].map(([x, z]) => cyl(0.05, 0.62, lacquer, x, 0.31, z, 0.08)),
    box(0.32, 0.12, 0.78, makeMat(0x7f1d2d, 0.9), -1.16, 0.46), [-0.3, 0.3].map((z) => box(0.26, 0.4, 0.06, lacquer, -1.16, 0.2, z)));
}

// Lit wine cabinet
export function mkWineWall(w = 1.8) {
  const ebony = makeMat(...EBONY), bottles = [0x3f0d16, 0x1f3d2b, 0x6b3a12], n = Math.floor((w - 0.2) / 0.22);
  return groupOf(box(w, 2.4, 0.08, ebony, 0, 1.2, -0.26), box(w - 0.12, 2.24, 0.02, glowMat(0xf2a93b, 0.55), 0, 1.2, -0.21),
    [-1, 1].map((s) => box(0.07, 2.4, 0.56, ebony, s * (w / 2 - 0.035))), box(w, 0.08, 0.56, makeMat(...BRASS), 0, 2.4),
    Array.from({ length: 6 }, (_, row) => [box(w - 0.1, 0.03, 0.48, ebony, 0, 0.1 + row * 0.39),
      Array.from({ length: row < 5 ? n : 0 }, (_, i) => [
        cyl(0.065, 0.22, makeMat(bottles[(i + row) % 3], 0.2, 0.1), (i - (n - 1) / 2) * 0.22, 0.225 + row * 0.39, 0.05),
        cyl(0.022, 0.09, makeMat(bottles[(i + row) % 3], 0.2, 0.1), (i - (n - 1) / 2) * 0.22, 0.375 + row * 0.39, 0.05)]).flat()]).flat(2));
}

export function mkHostDesk() {
  const brass = makeMat(...BRASS), sign = mkSign("VIP", 0.62, 0.26, "#2b1c16", "#f0cf83");
  sign.position.set(0, 0.68, 0.295);
  return groupOf(box(0.9, 1.05, 0.56, makeMat(...EBONY)), box(1.0, 0.05, 0.66, brass, 0, 1.07), box(0.94, 0.05, 0.6, brass, 0, 0.05), sign,
    cyl(0.02, 0.3, brass, 0.34, 1.24), cyl(0.12, 0.14, glowMat(0xffd08a, 1.2), 0.34, 1.44, 0, 0.07));
}

// ---- Car park ----

export function mkCar(color = 0xe2e8f0) {
  const paint = makeMat(color, 0.28, 0.45), rubber = makeMat(0x0b0f14, 0.9), glass = makeMat(0x16202e, 0.12, 0.5);
  return groupOf(box(1.42, 0.42, 2.9, paint, 0, 0.47), box(1.24, 0.4, 1.55, glass, 0, 0.86, -0.1), box(1.18, 0.05, 1.3, paint, 0, 1.08, -0.1),
    [[-0.66, 0.92], [0.66, 0.92], [-0.66, -0.92], [0.66, -0.92]].map(([x, z]) => lying(cyl(0.27, 0.18, rubber, x, 0.27, z))),
    [-0.5, 0.5].map((x) => box(0.28, 0.12, 0.03, glowMat(0xfef3c7, 0.8), x, 0.55, 1.46)),
    [-0.5, 0.5].map((x) => box(0.28, 0.1, 0.03, glowMat(0xdc2626, 0.5), x, 0.57, -1.46)));
}

// Three motorbikes side by side
export function mkMotorbikes(colors = [0xdc2626, 0x1d4ed8, 0xf8fafc]) {
  const rubber = makeMat(0x0b0f14, 0.9), seat = makeMat(0x1c1917, 0.8);
  return groupOf(colors.map((color, i) => {
    const x = (i - 1) * 0.56, paint = makeMat(color, 0.35, 0.3);
    return [lying(cyl(0.25, 0.09, rubber, x, 0.25, 0.55)), lying(cyl(0.25, 0.09, rubber, x, 0.25, -0.55)),
      box(0.2, 0.26, 0.8, paint, x, 0.46, -0.1), box(0.22, 0.1, 0.6, seat, x, 0.66, -0.26), box(0.18, 0.5, 0.12, paint, x, 0.66, 0.42),
      lying(cyl(0.025, 0.46, makeMat(...STEEL), x, 0.95, 0.36))];
  }).flat());
}

export function mkPillar() {
  const stripes = [0xfacc15, 0x18181b, 0xfacc15, 0x18181b];
  return groupOf(box(0.72, 2.7, 0.72, makeMat(0x9aa1a9, 0.85)), stripes.map((c, i) => box(0.76, 0.24, 0.76, makeMat(c, 0.7), 0, 0.14 + i * 0.24)));
}

export function mkGuardBooth() {
  return groupOf(box(1.4, 1.0, 1.2, makeMat(0x2563eb, 0.5)), box(1.34, 0.8, 1.14, GLASS, 0, 1.4), box(1.6, 0.12, 1.4, makeMat(0xf8fafc, 0.5), 0, 1.86));
}

// ---- Plant rooms ----

export function mkChiller() {
  const body = makeMat(0x7b93a8, 0.45, 0.4), dark = makeMat(...DARK);
  return groupOf(box(3.2, 1.35, 1.3, body), [-0.85, 0.85].map((x) => cyl(0.52, 0.16, dark, x, 1.43)),
    [-0.85, 0.85].map((x) => box(0.92, 0.03, 0.12, makeMat(...STEEL), x, 1.53)),
    [-1.0, -0.3, 0.4].map((x) => box(0.5, 0.7, 0.03, makeMat(0x475569, 0.6, 0.4), x, 0.75, 0.66)),
    box(0.4, 0.3, 0.03, glowMat(0x22c55e, 0.7), 1.2, 0.95, 0.66),
    lying(cyl(0.1, 3.2, makeMat(0x2563eb, 0.4, 0.3), 0, 0.2, 0.74)));
}

export function mkWaterTank() {
  return groupOf(cyl(0.82, 2.0, makeMat(0xcfd8e0, 0.28, 0.75)), cyl(0.82, 0.22, makeMat(0xcfd8e0, 0.28, 0.75), 0, 2.1, 0, 0.3),
    [0.5, 1.1, 1.7].map((y) => cyl(0.85, 0.06, makeMat(0x64748b, 0.4, 0.7), 0, y)), cyl(0.09, 2.6, makeMat(0x2563eb, 0.4, 0.3), 0.9, 1.3, 0.3));
}

export function mkPump() {
  const blue = makeMat(0x1d4ed8, 0.4, 0.4);
  return groupOf(box(1.7, 0.16, 0.9, makeMat(0x475569, 0.7, 0.3)), lying(cyl(0.34, 0.95, blue, -0.3, 0.55)), cyl(0.36, 0.7, makeMat(0xdc2626, 0.4, 0.3), 0.55, 0.5),
    cyl(0.1, 1.2, makeMat(...STEEL), 0.55, 1.0), cyl(0.2, 0.05, makeMat(0xfacc15, 0.5), 0.55, 1.3));
}

export function mkElectricCabinet() {
  return groupOf(box(1.4, 2.0, 0.6, makeMat(0x9ca3af, 0.45, 0.5)), box(0.03, 1.8, 0.02, makeMat(...DARK), 0, 1.0, 0.31),
    [-0.35, 0.35].map((x) => box(0.26, 0.26, 0.02, glowMat(0xfacc15, 0.25), x, 1.35, 0.31)),
    [-0.45, -0.3, 0.3, 0.45].map((x, i) => box(0.07, 0.07, 0.02, glowMat(i % 2 ? 0x22c55e : 0xef4444, 1.1), x, 1.7, 0.31)));
}

export function mkWetSign() {
  const yellow = makeMat(0xfacc15, 0.6);
  const front = box(0.4, 0.62, 0.03, yellow, 0, 0.3, 0.1), back = box(0.4, 0.62, 0.03, yellow, 0, 0.3, -0.1);
  front.rotation.x = -0.3;
  back.rotation.x = 0.3;
  return groupOf(front, back, box(0.24, 0.05, 0.02, makeMat(...DARK), 0, 0.36, 0.13));
}

// Vietnamese flag on a pole. wave(time) makes it move.
export function mkFlag() {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.4, 8), makeMat(0xe2e8f0, 0.25, 0.85));
  pole.position.y = 2.2;
  const cloth = new THREE.PlaneGeometry(2.8, 1.85, 16, 6).translate(1.4, 0, 0);
  const rest = cloth.attributes.position.array.slice();
  const flag = new THREE.Mesh(cloth, makeMat(0xffffff, 0.72, 0.05, { map: createVietnamFlagTexture(), side: THREE.DoubleSide }));
  flag.position.y = 3.55;
  return {
    group: groupOf(pole, flag),
    wave(time) {
      const attr = cloth.attributes.position;
      for (let i = 0; i < attr.count; i++) {
        const bx = rest[i * 3];
        attr.setZ(i, Math.sin(bx * 2.8 - time * 5.0) * (bx / 2.8) * 0.28);
      }
      attr.needsUpdate = true;
      cloth.computeVertexNormals();
    },
  };
}

// Classroom board, wider than one cell on purpose: it hangs behind the first row
export function mkBoard(message) {
  const text = mkSign(message, 4.2, 1.5, "#14532d", "#ecfdf5");
  text.position.set(0, 1.75, 0.08);
  return groupOf(box(4.5, 1.75, 0.1, makeMat(0x8a5f3c, 0.6), 0, 1.75), text);
}

// ---- Painted areas and plain blocks ----

function areaTexture(kind, w, d, color) {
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
    ctx.fillStyle = `#${color.toString(16).padStart(6, "0")}`;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(255, 240, 215, 0.55)";
    ctx.lineWidth = 5;
    ctx.strokeRect(14, 14, W - 28, H - 28);
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, W - 48, H - 48);
  } else if (kind === "ramp") {
    ctx.fillStyle = "#3b4048";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 9;
    for (let y = 26; y < H + 30; y += 52) { ctx.beginPath(); ctx.moveTo(W * 0.2, y); ctx.lineTo(W * 0.5, y - 30); ctx.lineTo(W * 0.8, y); ctx.stroke(); }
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

// Floor marking that covers whole cells: rows [from, to] x cols [from, to]
export function mkArea({ kind, rows, cols, color }) {
  const w = (cols[1] - cols[0] + 1) * CELL_W - 0.12, d = (rows[1] - rows[0] + 1) * CELL_D - 0.12;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(0, 0.018, 0), new THREE.MeshStandardMaterial({
    map: areaTexture(kind, w, d, color), roughness: kind === "rug" ? 0.95 : 0.6, transparent: kind === "hazard", depthWrite: kind !== "hazard",
  }));
  mesh.receiveShadow = true;
  return groupOf(mesh);
}

// Pipes and painted lines
export function mkBlock(w, h, d, y, color, roughness = 0.6, metalness = 0.06) {
  return groupOf(box(w, h, d, makeMat(color, roughness, metalness), 0, y));
}
