// Realistic cutaway 3D interiors for 6 Bitexco floors (1, 12, 24, 36, 49, 52)
// Shaped inside Bitexco's curved elliptical floorplate with PBR floors, glass walls, robots & people.

import * as THREE from "three";
import { FLOOR_MAP, ROBOT_SPECS } from "./config.js";
import {
  createHelipadTexture,
  createInteriorFloorTextures,
  createLeafClusterTexture,
  createRadialGlowTexture,
  createVietnamFlagTexture,
} from "./textures.js";

// Elliptical floorplate dimensions (in interior scene units)
const RX = 15.5;
const RZ = 9.8;
const GRID_W = 14;
const GRID_H = 10;

function cellToPos(r, c) {
  return [(c - (GRID_W - 1) * 0.5) * 1.9, (r - (GRID_H - 1) * 0.5) * 1.65];
}

function insideEllipse(x, z, scale = 0.90) {
  const nx = x / (RX * scale);
  const nz = z / (RZ * scale);
  return nx * nx + nz * nz <= 1.0;
}

function buildEllipseShape(rx, rz, segs = 64) {
  const s = new THREE.Shape();
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const x = Math.cos(a) * rx;
    const y = Math.sin(a) * rz;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  return s;
}

function makeMat(color, roughness = 0.55, metalness = 0.08, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}

// ---- Reusable Realistic 3D Furniture Builders ----

function mkPlant(scale = 1.0) {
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

function mkSofa(colorHex = 0x334155, len = 2.8) {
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

function mkTable(w = 1.9, d = 1.0, h = 0.46, glassTop = false) {
  const g = new THREE.Group();
  const topMat = glassTop
    ? new THREE.MeshPhysicalMaterial({ color: 0xcbe8f6, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.62 })
    : makeMat(0xc49c70, 0.45, 0.06);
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

function mkOfficeDesk(screenColor = 0x38bdf8) {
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
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.60, 0.36), makeMat(screenColor, 0.15, 0.0, { emissive: screenColor, emissiveIntensity: 0.55 }));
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

function mkBookshelf() {
  const g = new THREE.Group();
  const wood = makeMat(0x7c5332, 0.65, 0.06);
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.3, 0.48), wood);
  back.position.y = 1.15; back.castShadow = true;
  g.add(back);
  const cols = [0xdc2626, 0x2563eb, 0xf59e0b, 0x10b981, 0x7c3aed, 0xe2e8f0];
  for (let row = 0; row < 4; row++) {
    const sy = 0.26 + row * 0.52;
    for (let b = 0; b < 8; b++) {
      const book = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.36, 0.34), makeMat(cols[(row + b) % cols.length], 0.72));
      book.position.set(-1.02 + b * 0.29, sy + 0.18, 0.12);
      g.add(book);
    }
  }
  return g;
}

function mkServerRack(ledMats, variant = 0) {
  const g = new THREE.Group();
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

function mkChargingDock(pulseMats, idx = 0) {
  const g = new THREE.Group();
  const pad = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.10, 1.3), makeMat(0x1e293b, 0.42, 0.55));
  pad.position.y = 0.05;
  const glowM = makeMat(0x10b981, 0.2, 0.0, { emissive: 0x10b981, emissiveIntensity: 1.2 });
  pulseMats.push({ mat: glowM, offset: idx * 1.4 });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.48, 24), glowM);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.11;
  const tower = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.15, 0.30), makeMat(0xf1f5f9, 0.35, 0.2));
  tower.position.set(0, 0.62, -0.45); tower.castShadow = true;
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.10, 0.05), glowM);
  led.position.set(0, 0.92, -0.29);
  g.add(pad, ring, tower, led);
  return g;
}

function mkElevatorBank() {
  const g = new THREE.Group();
  const steel = makeMat(0x94a3b8, 0.26, 0.88);
  const dark = makeMat(0x1e293b, 0.45, 0.6);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.5, 6.2), dark);
  back.position.set(-0.25, 1.25, 0);
  g.add(back);
  for (const dz of [-1.8, 0, 1.8]) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.2, 1.4), steel);
    door.position.set(0.02, 1.1, dz);
    g.add(door);
  }
  return g;
}

function mkStaircase() {
  const g = new THREE.Group();
  const stepMat = makeMat(0xd6d1c7, 0.6);
  const railMat = makeMat(0x334155, 0.35, 0.78);
  for (let i = 0; i < 9; i++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.45, (i + 1) * 0.24, 3.2), stepMat);
    st.position.set(i * 0.44 - 1.6, (i + 1) * 0.12, 0);
    st.castShadow = true; st.receiveShadow = true;
    g.add(st);
  }
  for (const rz of [-1.58, 1.58]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.08, 0.08), railMat);
    rail.position.set(0.2, 1.7, rz);
    rail.rotation.z = 0.46;
    g.add(rail);
  }
  return g;
}

function mkHelicopter() {
  const g = new THREE.Group();
  const hullMat = new THREE.MeshPhysicalMaterial({ color: 0xf1f5f9, metalness: 0.45, roughness: 0.22, clearcoat: 0.9 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.35, roughness: 0.3 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.06, metalness: 0.4, clearcoat: 1.0 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.3 });

  // Fuselage
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(1.05, 2.6, 8, 16), hullMat);
  body.rotation.z = Math.PI / 2;
  body.position.set(0, 1.55, 0);
  body.scale.set(0.88, 1.0, 0.85);
  body.castShadow = true;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.24, 1.82), stripeMat);
  stripe.position.set(0.1, 1.48, 0);
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.92, 14, 10), glassMat);
  canopy.position.set(-1.35, 1.62, 0);
  canopy.scale.set(1.15, 0.75, 0.86);
  // Tail boom + fin
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.36, 3.8, 10), hullMat);
  boom.rotation.z = Math.PI / 2;
  boom.position.set(3.2, 1.82, 0);
  boom.castShadow = true;
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.25, 0.12), stripeMat);
  fin.position.set(4.95, 2.2, 0);
  fin.rotation.z = -0.25;
  // Skids
  for (const sz of [-0.78, 0.78]) {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.4, 8), metalMat);
    skid.rotation.z = Math.PI / 2;
    skid.position.set(-0.2, 0.25, sz);
    g.add(skid);
    for (const sx of [-1.1, 0.7]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 6), metalMat);
      strut.position.set(sx, 0.65, sz * 0.85);
      strut.rotation.x = sz > 0 ? -0.25 : 0.25;
      g.add(strut);
    }
  }
  // Main spinning rotor assembly
  const rotor = new THREE.Group();
  rotor.position.set(0.1, 2.68, 0);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.4, 10), metalMat);
  rotor.add(hub);
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.04, 0.26), metalMat);
    blade.position.y = 0.22;
    blade.rotation.y = (i * Math.PI) / 2;
    rotor.add(blade);
  }
  g.add(body, stripe, canopy, boom, fin, rotor);
  return { group: g, rotor };
}

function mkRobot(type) {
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

function mkPersonIndoor(shirtHex) {
  const g = new THREE.Group();
  const sMat = makeMat(shirtHex, 0.75);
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
  return { group: g, lLeg, rLeg };
}

function buildInteriorFloor(floorId) {
  const meta = FLOOR_MAP[floorId];
  const group = new THREE.Group();
  const ledMats = [];
  const pulseMats = [];
  let rotor = null;
  let flagMesh = null;
  let flagBasePos = null;

  // Floor texture per floor function
  const texKind = floorId === 1 ? "marble"
    : floorId === 12 ? "oak"
    : floorId === 24 ? "office_tile"
    : floorId === 36 ? "lab_epoxy"
    : floorId === 49 ? "carpet"
    : "marble";

  const floorTex = createInteriorFloorTextures(texKind);
  const slabShape = buildEllipseShape(RX, RZ, 64);
  const slabGeom = new THREE.ExtrudeGeometry(slabShape, { depth: 0.72, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2 });
  slabGeom.rotateX(Math.PI / 2);
  const slabMat = new THREE.MeshStandardMaterial({
    map: floorTex.map,
    roughnessMap: floorTex.roughnessMap,
    bumpMap: floorTex.bumpMap,
    bumpScale: 0.03,
    roughness: texKind === "marble" ? 0.34 : texKind === "carpet" ? 0.90 : 0.52,
    metalness: texKind === "marble" ? 0.12 : 0.06,
  });
  const sideMat = makeMat(0x212936, 0.52, 0.55);
  const slab = new THREE.Mesh(slabGeom, [sideMat, sideMat]);
  slab.position.y = -0.08;
  slab.receiveShadow = true;
  slab.castShadow = true;
  group.add(slab);

  // Crisp flat PBR floor finish surface sitting exactly at y = 0.006 with clean normalized UVs
  const floorCapGeom = new THREE.ShapeGeometry(slabShape, 64);
  floorCapGeom.rotateX(-Math.PI / 2);
  const uvAttr = floorCapGeom.attributes.uv;
  const posAttr = floorCapGeom.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    uvAttr.setXY(i, posAttr.getX(i) / (RX * 2) + 0.5, posAttr.getZ(i) / (RZ * 2) + 0.5);
  }
  uvAttr.needsUpdate = true;
  const floorCap = new THREE.Mesh(floorCapGeom, slabMat);
  floorCap.position.y = 0.006;
  floorCap.receiveShadow = true;
  group.add(floorCap);

  // Subtle curved back-half translucent glass curtain wall (front half stays open cutaway!)
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x9bd2f2,
    roughness: 0.08,
    metalness: 0.12,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const wallHeight = 3.2;
  const arcSegs = 40;
  const arcPos = [];
  const arcIdx = [];
  for (let i = 0; i <= arcSegs; i++) {
    const a = Math.PI + (i / arcSegs) * Math.PI; // back half (-Z)
    const x = Math.cos(a) * RX;
    const z = Math.sin(a) * RZ;
    arcPos.push(x, 0, z, x, wallHeight, z);
  }
  for (let i = 0; i < arcSegs; i++) {
    const p = i * 2;
    arcIdx.push(p, p + 1, p + 2, p + 1, p + 3, p + 2);
  }
  const arcGeom = new THREE.BufferGeometry();
  arcGeom.setAttribute("position", new THREE.Float32BufferAttribute(arcPos, 3));
  arcGeom.setIndex(arcIdx);
  arcGeom.computeVertexNormals();
  group.add(new THREE.Mesh(arcGeom, glassMat));

  // Aluminum mullions along back curve
  const mulMat = makeMat(0x475569, 0.35, 0.78);
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI + (i / 10) * Math.PI;
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.14, wallHeight + 0.12, 0.14), mulMat);
    m.position.set(Math.cos(a) * RX, wallHeight * 0.5, Math.sin(a) * RZ);
    group.add(m);
  }

  // Balanced warm architectural fill light (no blown-out white glare!)
  const fillLight = new THREE.PointLight(0xffe9c7, 6.5, 42, 1.8);
  fillLight.position.set(0, 7.2, 2.0);
  group.add(fillLight);

  // Common vertical core (Elevators on West, Staircase on East)
  const elev = mkElevatorBank();
  elev.position.set(-12.2, 0, 0);
  group.add(elev);
  const stairs = mkStaircase();
  stairs.position.set(10.6, 0, -2.5);
  stairs.rotation.y = Math.PI / 2;
  group.add(stairs);

  const partMat = new THREE.MeshPhysicalMaterial({ color: 0xbcdcf2, roughness: 0.1, transparent: true, opacity: 0.36 });
  const solidPartMat = makeMat(0xdfe5ee, 0.6, 0.06);
  const mkWall = (x, z, w, d, h = 1.65, glass = false) => {
    const wm = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glass ? partMat : solidPartMat);
    wm.position.set(x, h * 0.5, z);
    wm.castShadow = !glass;
    group.add(wm);
  };

  // Floor-specific realistic furnishings & room labels
  const labels = [];
  const blockedCells = new Set();
  const restrictedCells = new Set();
  const robots = [];
  const people = [];

  const place = (obj, x, z, rotY = 0) => {
    obj.position.set(x, 0, z);
    obj.rotation.y = rotY;
    group.add(obj);
  };

  if (floorId === 1) {
    // T1: Grand Lobby, Reception, Turnstiles, Lounge & Robot Charging Hub
    mkWall(-5.2, -3.6, 0.25, 4.6, 1.5);
    mkWall(4.5, -3.8, 0.25, 4.2, 1.5, true);
    // Curved reception counter
    const desk = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 1.05, 24, 1, true, -0.7, 1.4), makeMat(0xe5ddd0, 0.35, 0.1));
    desk.position.set(-0.2, 0.52, -4.4); desk.castShadow = true;
    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 1.05), makeMat(0x334155, 0.3, 0.45));
    deskTop.position.set(-0.2, 1.08, -2.1);
    group.add(desk, deskTop);
    // Security turnstiles
    for (let i = -2; i <= 2; i++) {
      const gate = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.92, 1.2), makeMat(0x94a3b8, 0.25, 0.85));
      gate.position.set(i * 1.3, 0.46, 1.2);
      group.add(gate);
    }
    // Lounge sofas & glass coffee tables
    place(mkSofa(0x1e3a5f, 3.0), -6.5, 4.1, 0);
    place(mkTable(2.0, 1.1, 0.46, true), -6.5, 5.7, 0);
    place(mkSofa(0x8c5a3c, 2.8), 1.8, 4.5, Math.PI);
    // 3 Robot Charging Docks in NW zone
    for (let i = 0; i < 3; i++) {
      place(mkChargingDock(pulseMats, i), -8.8 + i * 2.1, -5.8, 0);
    }
    // Plants
    place(mkPlant(1.15), -10.8, 3.2);
    place(mkPlant(1.2), 7.8, 3.8);
    place(mkPlant(1.0), 6.2, -5.4);
    // Utility corner (restricted)
    const hazFloor = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.8), makeMat(0xffffff, 0.65, 0.05, { map: createInteriorFloorTextures("hazard").map }));
    hazFloor.rotation.x = -Math.PI / 2; hazFloor.position.set(6.8, 0.02, -4.6);
    group.add(hazFloor);
    labels.push(
      { text: "Trạm sạc Robot", pos: [-6.8, 2.4, -5.8], restricted: false },
      { text: "Lễ tân & An ninh", pos: [-0.2, 2.4, -2.5], restricted: false },
      { text: "Đại sảnh Bitexco", pos: [-2.5, 2.2, 4.2], restricted: false },
      { text: "Kho kỹ thuật (Hạn chế)", pos: [6.8, 2.2, -4.6], restricted: true }
    );
    robots.push({ type: "quiet_clean", path: [[-5, 2.2], [4, 2.2], [4, 5.8], [-3, 5.8]] });
    robots.push({ type: "heavy_clean", path: [[-8.5, 0], [6.5, 0], [6.5, 1.5], [-8.5, 1.5]] });
    robots.push({ type: "maint_bot", path: [[-7, -3.5], [-2, -3.5], [-2, -0.8], [-7, -0.8]] });
    people.push({ shirt: 0x3b82f6, path: [[-10, 0.6], [8, 0.6]] });
    people.push({ shirt: 0xec4899, path: [[5, 4.5], [-1, 3.2], [-4, 0.5]] });
  } else if (floorId === 12) {
    // T12: Seminar Classroom & Quiet Library
    mkWall(0, -3.8, 0.22, 6.2, 1.65, true);
    // Classroom (left) — wall display + teacher desk + 6 student desks
    const screen = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.1, 0.14), makeMat(0x0f172a, 0.25, 0.4, { emissive: 0x1d4ed8, emissiveIntensity: 0.35 }));
    screen.position.set(-5.8, 1.85, -7.2);
    group.add(screen);
    place(mkOfficeDesk(0x38bdf8), -5.8, -5.0, 0);
    for (const rowZ of [-1.8, 1.2, 4.0]) {
      for (const colX of [-7.6, -4.2]) {
        place(mkOfficeDesk(0x60a5fa), colX, rowZ, 0);
      }
    }
    // Library (right) — bookshelves + reading tables + warm rug
    const rug = new THREE.Mesh(new THREE.CircleGeometry(4.2, 32), makeMat(0x7c5a44, 0.92));
    rug.rotation.x = -Math.PI / 2; rug.position.set(5.4, 0.02, 2.0);
    group.add(rug);
    place(mkBookshelf(), 3.2, -5.8, 0);
    place(mkBookshelf(), 6.4, -5.8, 0);
    place(mkBookshelf(), 8.8, -2.5, -Math.PI / 2);
    place(mkTable(3.2, 1.3, 0.78, false), 4.8, 0.6, 0);
    place(mkTable(3.2, 1.3, 0.78, false), 4.8, 3.8, 0);
    place(mkPlant(1.0), 8.2, 4.2);
    labels.push(
      { text: "Phòng Hội thảo / Học", pos: [-5.8, 2.8, -2.2], restricted: false },
      { text: "Thư viện yên tĩnh", pos: [5.4, 2.8, 0.6], restricted: false }
    );
    robots.push({ type: "quiet_clean", path: [[1.6, 0.8], [1.6, 5.2], [7.8, 5.2], [7.8, 0.8]] });
    robots.push({ type: "heavy_clean", path: [[-10.2, 0], [-1.5, 0], [-1.5, 6.2], [-10.2, 6.2]] });
    people.push({ shirt: 0xf59e0b, path: [[2.2, -3.2], [7.2, -3.2], [7.2, 2.4]] });
  } else if (floorId === 24) {
    // T24: Grade-A Corporate Offices, Executive Boardroom & Coffee Pantry
    mkWall(0.5, -3.6, 0.2, 5.8, 1.65, true);
    for (const [ox, oz] of [[-7.2, -4.2], [-3.8, -4.2], [-7.2, -0.5], [-3.8, -0.5], [-6.8, 3.4], [-3.2, 3.4]]) {
      place(mkOfficeDesk(ox % 2 === 0 ? 0x38bdf8 : 0x34d399), ox, oz, 0);
    }
    // Executive meeting room (top-right)
    place(mkTable(5.2, 2.1, 0.78, false), 5.0, -3.2, 0);
    for (const cx of [3.2, 5.0, 6.8]) {
      for (const cz of [-4.6, -1.8]) {
        const ch = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.9, 0.6), makeMat(0x1f2937, 0.6));
        ch.position.set(cx, 0.45, cz); ch.castShadow = true;
        group.add(ch);
      }
    }
    // Pantry / coffee bar (bottom-right)
    const bar = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.05, 1.0), makeMat(0x6b4c35, 0.52));
    bar.position.set(5.4, 0.52, 4.4); bar.castShadow = true;
    const esp = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.55, 0.5), makeMat(0x1e293b, 0.3, 0.7));
    esp.position.set(4.5, 1.32, 4.4);
    group.add(bar, esp);
    place(mkPlant(1.05), 8.2, 2.0);
    labels.push(
      { text: "Văn phòng Hạng A", pos: [-5.5, 2.6, -1.2], restricted: false },
      { text: "Phòng họp điều hành", pos: [5.0, 2.6, -3.2], restricted: false },
      { text: "Pantry & Cà phê", pos: [5.4, 2.4, 4.4], restricted: false }
    );
    robots.push({ type: "quiet_clean", path: [[-9.5, 1.5], [1.8, 1.5], [1.8, 5.4], [-9.5, 5.4]] });
    robots.push({ type: "maint_bot", path: [[1.6, -0.5], [8.5, -0.5], [8.5, 2.5], [1.6, 2.5]] });
    people.push({ shirt: 0x0ea5e9, path: [[-8.5, 1.4], [4.5, 1.4]] });
    people.push({ shirt: 0x10b981, path: [[3.2, 2.6], [7.2, 2.6]] });
  } else if (floorId === 36) {
    // T36: AI & Robotics Lab + Restricted Data Center
    mkWall(1.4, -2.5, 0.24, 9.2, 1.85, true);
    // Hazard floor in Data Center (right)
    const srvFloor = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 7.6), makeMat(0xffffff, 0.65, 0.1, { map: createInteriorFloorTextures("hazard").map }));
    srvFloor.rotation.x = -Math.PI / 2; srvFloor.position.set(5.6, 0.02, -1.6);
    group.add(srvFloor);
    // 4 Server Racks with blinking LEDs
    for (let i = 0; i < 4; i++) {
      place(mkServerRack(ledMats, i), 3.2 + i * 1.55, -3.8, 0);
    }
    // AI Lab workbenches (left)
    for (const [lx, lz] of [[-7.2, -3.6], [-3.2, -3.6], [-7.2, 1.4], [-3.2, 1.4]]) {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.96, 1.3), makeMat(0x1f2937, 0.35, 0.35));
      bench.position.set(lx, 0.48, lz); bench.castShadow = true;
      const scope = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.45, 0.5), makeMat(0x0ea5e9, 0.2, 0.2, { emissive: 0x0ea5e9, emissiveIntensity: 0.45 }));
      scope.position.set(lx - 0.6, 1.18, lz);
      group.add(bench, scope);
    }
    place(mkChargingDock(pulseMats, 0), -5.0, 5.6, Math.PI);
    labels.push(
      { text: "Phòng Thí nghiệm AI", pos: [-5.2, 2.7, -1.2], restricted: false },
      { text: "Phòng Server (Hạn chế)", pos: [5.6, 3.2, -2.5], restricted: true },
      { text: "Trạm sạc phụ", pos: [-5.0, 2.2, 5.6], restricted: false }
    );
    robots.push({ type: "maint_bot", path: [[-9.2, -1.1], [0.2, -1.1], [0.2, 4.2], [-9.2, 4.2]] });
    robots.push({ type: "quiet_clean", path: [[-8.6, 3.8], [0.5, 3.8]] });
    people.push({ shirt: 0xf8fafc, path: [[-5.2, -1.2], [-1.2, -1.2], [-1.2, 3.6]] });
  } else if (floorId === 49) {
    // T49: Saigon Skydeck Panoramic Observatory + Sky Cafe
    // Sightseeing brass binoculars lining perimeter glass
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * 1.12 + (i / 5) * Math.PI * 0.76;
      const bino = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.25, 8), makeMat(0xc9a24b, 0.28, 0.85));
      post.position.y = 0.62;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.56), makeMat(0x1f2937, 0.35, 0.7));
      head.position.y = 1.28;
      bino.add(post, head);
      bino.position.set(Math.cos(a) * (RX - 1.5), 0, Math.sin(a) * (RZ - 1.5));
      bino.lookAt(Math.cos(a) * (RX + 10), 1.28, Math.sin(a) * (RZ + 10));
      group.add(bino);
    }
    // Digital info totems
    for (const tx of [-5.2, 0, 5.2]) {
      const totem = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.9, 0.18), makeMat(0x0f172a, 0.2, 0.5, { emissive: 0x38bdf8, emissiveIntensity: 0.4 }));
      totem.position.set(tx, 0.95, -2.5);
      group.add(totem);
    }
    // Sky Cafe lounge
    place(mkSofa(0x1e40af, 3.0), -4.5, 4.0, 0);
    place(mkTable(2.0, 1.0, 0.48, true), -4.5, 5.5, 0);
    place(mkSofa(0x0f766e, 3.0), 3.6, 4.0, 0);
    place(mkPlant(1.1), 8.2, 1.5);
    place(mkPlant(1.1), -8.8, 1.5);
    labels.push(
      { text: "Đài quan sát 360°", pos: [0, 2.7, -4.6], restricted: false },
      { text: "Sky Cafe Lounge", pos: [-0.5, 2.3, 4.4], restricted: false }
    );
    robots.push({ type: "quiet_clean", path: [[-8.2, 0.5], [8.2, 0.5], [8.2, 2.4], [-8.2, 2.4]] });
    people.push({ shirt: 0xec4899, path: [[-7, -4.2], [0, -5.2], [7, -4.2]] });
    people.push({ shirt: 0xf59e0b, path: [[4, 1.5], [-4, 1.5]] });
  } else {
    // T52: CANTILEVERED HELIPAD + EXECUTIVE HELICOPTER + VIP LOUNGE!
    // Actual extending circular helipad attached to right side (+X)
    const padX = RX + 5.6;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.72, 6.2), makeMat(0x374151, 0.5, 0.55));
    bridge.position.set(RX + 0.8, -0.36, 0);
    const padDisc = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 6.5, 0.75, 48), makeMat(0x374151, 0.5, 0.6));
    padDisc.position.set(padX, -0.38, 0); padDisc.receiveShadow = true;
    const padDeck = new THREE.Mesh(
      new THREE.CircleGeometry(6.6, 48),
      makeMat(0xffffff, 0.7, 0.08, { map: createHelipadTexture() })
    );
    padDeck.rotation.x = -Math.PI / 2;
    padDeck.rotation.z = -Math.PI / 2;
    padDeck.position.set(padX, 0.02, 0);
    padDeck.receiveShadow = true;
    group.add(bridge, padDisc, padDeck);

    // Flared safety ring + aviation lights
    const rim = new THREE.Mesh(new THREE.TorusGeometry(7.1, 0.12, 8, 56), makeMat(0x4b5563, 0.4, 0.75));
    rim.rotation.x = Math.PI / 2; rim.position.set(padX, 0.25, 0);
    group.add(rim);
    const lMat = makeMat(0x4ade80, 0.2, 0.0, { emissive: 0x22c55e, emissiveIntensity: 1.5 });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), lMat);
      bulb.position.set(padX + Math.cos(a) * 6.5, 0.16, Math.sin(a) * 6.5);
      group.add(bulb);
    }

    // Detailed 3D Executive Helicopter sitting right on the helipad!
    const heli = mkHelicopter();
    heli.group.position.set(padX, 0.03, 0);
    heli.group.rotation.y = -0.35;
    rotor = heli.rotor;
    group.add(heli.group);

    // Vietnamese Flag waving at tip of Helipad
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.4, 8), makeMat(0xe2e8f0, 0.25, 0.85));
    pole.position.set(padX + 6.9, 2.2, 0);
    group.add(pole);
    const fGeom = new THREE.PlaneGeometry(2.8, 1.85, 16, 6);
    fGeom.translate(1.4, 0, 0);
    flagMesh = new THREE.Mesh(fGeom, makeMat(0xffffff, 0.72, 0.05, { map: createVietnamFlagTexture(), side: THREE.DoubleSide }));
    flagMesh.position.set(padX + 6.9, 3.55, 0);
    flagBasePos = fGeom.attributes.position.array.slice();
    group.add(flagMesh);

    // VIP Lounge inside curved floorplate
    place(mkSofa(0x312e81, 3.6), -4.8, 3.2, 0);
    place(mkTable(2.4, 1.2, 0.48, true), -4.8, 4.9, 0);
    place(mkSofa(0x8c5a3c, 3.0), -4.8, -3.6, Math.PI);
    place(mkChargingDock(pulseMats, 0), 3.6, -4.6, 0);
    place(mkPlant(1.15), 2.5, 4.5);
    place(mkPlant(1.15), -9.2, -2.5);
    labels.push(
      { text: "VIP Sky Lounge", pos: [-4.8, 2.6, 0.0], restricted: false },
      { text: "Helipad Bitexco (H)", pos: [padX, 4.2, 0.0], restricted: true },
      { text: "Trạm sạc Robot T52", pos: [3.6, 2.2, -4.6], restricted: false }
    );
    robots.push({ type: "maint_bot", path: [[-1.5, 0], [8.5, 0], [8.5, 2.2], [-1.5, 2.2]] });
    robots.push({ type: "quiet_clean", path: [[-8.2, 0.2], [0.5, 0.2], [0.5, 4.8], [-8.2, 4.8]] });
    people.push({ shirt: 0x3b82f6, path: [[1, 0.6], [10.5, 0.6]] });
  }

  // Instantiate robots & indoor people
  const robotObjs = robots.map((cfg) => {
    const r = mkRobot(cfg.type);
    const [sx, sz] = cfg.path[0];
    r.group.position.set(sx, 0, sz);
    group.add(r.group);
    return { ...r, path: cfg.path, idx: 0, x: sx, z: sz, speed: 2.2, phase: Math.random() * 6 };
  });
  const peopleObjs = people.map((cfg) => {
    const p = mkPersonIndoor(cfg.shirt);
    const [sx, sz] = cfg.path[0];
    p.group.position.set(sx, 0, sz);
    group.add(p.group);
    return { ...p, path: cfg.path, idx: 0, x: sx, z: sz, speed: 1.45, phase: Math.random() * 6, yaw: 0 };
  });

  // Toggleable AI Grid overlay (14 x 10 grid clipped inside elliptical floorplate)
  const gridGroup = new THREE.Group();
  gridGroup.visible = false;
  let walkableCount = 0;
  let totalCount = 0;
  for (let r = 0; r < GRID_H; r++) {
    for (let c = 0; c < GRID_W; c++) {
      const [gx, gz] = cellToPos(r, c);
      if (!insideEllipse(gx, gz, 0.90)) continue;
      totalCount++;
      const isRes = (floorId === 36 && gx > 1.8 && gz < 2.2) || (floorId === 1 && gx > 4.6 && gz < -2.4);
      if (!isRes) walkableCount++;
      const color = isRes ? 0xef4444 : 0x06b6d4;
      const tile = new THREE.Mesh(
        new THREE.PlaneGeometry(1.72, 1.48),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: isRes ? 0.36 : 0.20, side: THREE.DoubleSide, depthWrite: false })
      );
      tile.rotation.x = -Math.PI / 2;
      tile.position.set(gx, 0.06, gz);
      const border = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.PlaneGeometry(1.76, 1.52)),
        new THREE.LineBasicMaterial({ color: isRes ? 0xf87171 : 0x22d3ee, transparent: true, opacity: 0.78 })
      );
      border.rotation.x = -Math.PI / 2;
      border.position.set(gx, 0.065, gz);
      gridGroup.add(tile, border);
    }
  }
  group.add(gridGroup);

  return {
    id: floorId,
    meta,
    group,
    labels,
    gridGroup,
    stats: {
      rooms: labels.map((l) => ({ name: l.text, restricted: l.restricted })),
      robotCount: robotObjs.length,
      peopleCount: peopleObjs.length,
      walkableCells: walkableCount,
      totalCells: totalCount,
    },
    setGridVisible(v) {
      gridGroup.visible = v;
    },
    update(dt, time) {
      // Robots patrol smoothly
      for (const bot of robotObjs) {
        bot.phase += dt * 3.0;
        const ni = (bot.idx + 1) % bot.path.length;
        const [tx, tz] = bot.path[ni];
        const dx = tx - bot.x, dz = tz - bot.z;
        const d = Math.hypot(dx, dz);
        if (d <= bot.speed * dt + 0.04) {
          bot.x = tx; bot.z = tz; bot.idx = ni;
        } else {
          bot.x += (dx / d) * bot.speed * dt;
          bot.z += (dz / d) * bot.speed * dt;
          bot.group.rotation.y = Math.atan2(dx, dz);
        }
        bot.group.position.set(bot.x, 0, bot.z);
        const pulse = 0.92 + 0.28 * Math.sin(bot.phase);
        bot.lidarRing.scale.setScalar(pulse);
        bot.lidarRing.material.opacity = 0.85 - (pulse - 0.92) * 1.4;
      }

      // Indoor people walk
      for (const p of peopleObjs) {
        const ni = (p.idx + 1) % p.path.length;
        const [tx, tz] = p.path[ni];
        const dx = tx - p.x, dz = tz - p.z;
        const d = Math.hypot(dx, dz);
        if (d <= p.speed * dt + 0.04) {
          p.x = tx; p.z = tz; p.idx = ni;
        } else {
          p.x += (dx / d) * p.speed * dt;
          p.z += (dz / d) * p.speed * dt;
          p.phase += dt * 6.5;
          p.group.rotation.y = Math.atan2(dx, dz);
        }
        p.group.position.set(p.x, 0, p.z);
        const sw = Math.sin(p.phase) * 0.36;
        p.lLeg.rotation.x = sw; p.rLeg.rotation.x = -sw;
      }

      // Server blinking LEDs
      for (const l of ledMats) {
        const on = Math.sin(time * 5.0 + l.offset) > 0;
        l.mat.emissive.setHex(on ? 0x22c55e : 0x38bdf8);
        l.mat.emissiveIntensity = on ? 1.6 : 0.7;
      }
      // Charging dock pulse
      for (const pm of pulseMats) {
        pm.mat.emissiveIntensity = 0.7 + 0.7 * (0.5 + 0.5 * Math.sin(time * 3.0 + pm.offset));
      }
      // Helicopter idling rotor
      if (rotor) rotor.rotation.y += dt * 6.2;
      // Waving flag on Floor 52 helipad
      if (flagMesh && flagBasePos) {
        const attr = flagMesh.geometry.attributes.position;
        for (let i = 0; i < attr.count; i++) {
          const bx = flagBasePos[i * 3];
          attr.setZ(i, Math.sin(bx * 2.8 - time * 5.0) * (bx / 2.8) * 0.28);
        }
        attr.needsUpdate = true;
        flagMesh.geometry.computeVertexNormals();
      }
    },
  };
}

export function createInteriorManager() {
  const floors = {};
  for (const id of [1, 12, 24, 36, 49, 52]) {
    floors[id] = buildInteriorFloor(id);
    floors[id].group.visible = false;
  }
  return {
    floors,
    get(id) {
      return floors[id];
    },
    setActive(id) {
      for (const [fid, obj] of Object.entries(floors)) {
        obj.group.visible = Number(fid) === id;
      }
    },
    hideAll() {
      for (const obj of Object.values(floors)) obj.group.visible = false;
    },
  };
}
