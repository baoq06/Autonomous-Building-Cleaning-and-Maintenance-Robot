// Photorealistic Saigon District 1 City Context (ArchViz quality):
// Botanical alpha-cutout tropical trees, Royal Palms, contoured metallic vehicles with contact shadows & headlights,
// granite plaza, weathered PBR asphalt, streetlamp ground light pools, multi-tier skyline + distant silhouette ring.

import * as THREE from "three";
import {
  createAsphaltTextures,
  createBotanicalGrassTexture,
  createCityTowerTextures,
  createGranitePlazaTextures,
  createLeafClusterTexture,
  createRadialGlowTexture,
} from "./textures.js";

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Realistic Saigon Tropical Shade Tree:
 * Tapered bark trunk + branching limbs + alpha-cutout botanical leaf cluster cards (zero toy spheres/cones!).
 */
function buildBotanicalTree(scale, rand, leafMat, barkMat) {
  const g = new THREE.Group();
  const trunkH = 2.6 * scale;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14 * scale, 0.28 * scale, trunkH, 7),
    barkMat
  );
  trunk.position.y = trunkH * 0.5;
  trunk.rotation.z = (rand() - 0.5) * 0.08;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // 3 short diverging branches
  for (let b = 0; b < 3; b++) {
    const ba = (b / 3) * Math.PI * 2 + rand() * 0.6;
    const br = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06 * scale, 0.11 * scale, 1.3 * scale, 5),
      barkMat
    );
    br.position.set(Math.cos(ba) * 0.35 * scale, trunkH * 0.92, Math.sin(ba) * 0.35 * scale);
    br.rotation.set(Math.sin(ba) * 0.55, 0, -Math.cos(ba) * 0.55);
    g.add(br);
  }

  // Layered crossed alpha-cutout botanical foliage cards
  const cardGeom = new THREE.PlaneGeometry(2.6 * scale, 2.2 * scale);
  const count = 9;
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + rand() * 0.4;
    const rad = i < 2 ? 0.15 * scale : (0.55 + rand() * 0.72) * scale;
    const py = trunkH + (i < 2 ? 1.1 : 0.25 + rand() * 0.85) * scale;
    const card = new THREE.Mesh(cardGeom, leafMat);
    card.position.set(Math.cos(ang) * rad, py, Math.sin(ang) * rad);
    card.rotation.set((rand() - 0.5) * 0.75, ang + rand() * 0.6, (rand() - 0.5) * 0.55);
    const sc = 0.78 + rand() * 0.45;
    card.scale.set(sc, sc * 0.88, sc);
    card.castShadow = true;
    card.receiveShadow = true;
    g.add(card);
  }
  return g;
}

/**
 * Tall Saigon Royal Palm Tree (lining Bitexco plaza & avenues)
 */
function buildRoyalPalm(scale, rand, frondMat, trunkMat) {
  const g = new THREE.Group();
  const h = (6.2 + rand() * 1.4) * scale;
  const segs = 5;
  const leanX = (rand() - 0.5) * 0.65;
  const leanZ = (rand() - 0.5) * 0.65;
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs, t1 = (i + 1) / segs;
    const r0 = (0.28 - t0 * 0.10) * scale;
    const r1 = (0.28 - t1 * 0.10) * scale;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h / segs + 0.08, 7), trunkMat);
    seg.position.set(leanX * (t0 + t1) * 0.5, (t0 + t1) * 0.5 * h, leanZ * (t0 + t1) * 0.5);
    seg.castShadow = true;
    g.add(seg);
  }

  // Crownshaft
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * scale, 0.20 * scale, 0.9 * scale, 7), frondMat);
  crown.position.set(leanX, h + 0.35 * scale, leanZ);
  g.add(crown);

  // 8 arching tropical palm fronds
  const frondGeom = new THREE.PlaneGeometry(0.72 * scale, 2.75 * scale, 1, 5);
  frondGeom.translate(0, 1.37 * scale, 0);
  const fPos = frondGeom.attributes.position;
  for (let i = 0; i < fPos.count; i++) {
    const fy = fPos.getY(i) / (2.75 * scale);
    fPos.setZ(i, Math.sin(fy * Math.PI) * 0.55 * scale - fy * fy * 0.9 * scale);
    fPos.setX(i, fPos.getX(i) * Math.sin(fy * Math.PI));
  }
  frondGeom.computeVertexNormals();

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + rand() * 0.25;
    const frond = new THREE.Mesh(frondGeom, frondMat);
    frond.position.set(leanX, h + 0.6 * scale, leanZ);
    frond.rotation.order = "YXZ";
    frond.rotation.y = ang;
    frond.rotation.x = 0.85 + (i % 2) * 0.25;
    frond.castShadow = true;
    g.add(frond);
  }
  return g;
}

/**
 * Contoured Metallic Vehicle with tinted sloped cabin, contact shadow, headlights & brake lights
 */
function buildVehicle(kind, colorHex, headlightMats, brakelightMats, beamMats, shadowTex, beamTex) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    metalness: 0.72,
    roughness: 0.20,
    clearcoat: 1.0,
    clearcoatRoughness: 0.12,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.55, metalness: 0.45 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x111a24,
    metalness: 0.45,
    roughness: 0.05,
    clearcoat: 1.0,
  });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x9aa4b0, metalness: 0.85, roughness: 0.24 });
  const hlMat = new THREE.MeshStandardMaterial({ color: 0xfff8e4, emissive: 0xffe8b0, emissiveIntensity: 0.0 });
  const blMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, emissive: 0xef4444, emissiveIntensity: 0.12 });
  headlightMats.push(hlMat);
  brakelightMats.push(blMat);

  let L = 4.35, W = 1.92;
  if (kind === "bus") {
    L = 8.8; W = 2.45;
    const lower = new THREE.Mesh(new THREE.BoxGeometry(W, 1.35, L), bodyMat);
    lower.position.y = 1.08; lower.castShadow = true;
    const upper = new THREE.Mesh(new THREE.BoxGeometry(W - 0.04, 1.25, L - 0.06), new THREE.MeshStandardMaterial({ color: 0xdbe3ea, roughness: 0.35, metalness: 0.2 }));
    upper.position.y = 2.32; upper.castShadow = true;
    const win = new THREE.Mesh(new THREE.BoxGeometry(W + 0.03, 0.92, L - 0.38), glassMat);
    win.position.y = 2.26;
    const hvac = new THREE.Mesh(new THREE.BoxGeometry(W * 0.58, 0.26, L * 0.48), trimMat);
    hvac.position.y = 3.04;
    g.add(lower, upper, win, hvac);
  } else {
    // Sleek contoured sedan / SUV profile via extruded side silhouette
    const isSuv = kind === "suv";
    L = isSuv ? 4.65 : 4.35;
    const shape = new THREE.Shape();
    const hl = L * 0.5;
    shape.moveTo(-hl, 0.30);
    shape.lineTo(hl, 0.30);
    shape.lineTo(hl, 0.72);
    shape.lineTo(hl * 0.88, isSuv ? 0.92 : 0.82);
    shape.lineTo(hl * 0.42, isSuv ? 0.98 : 0.86);
    shape.lineTo(hl * 0.14, isSuv ? 1.62 : 1.42);
    shape.lineTo(-hl * (isSuv ? 0.82 : 0.52), isSuv ? 1.62 : 1.42);
    shape.lineTo(-hl * (isSuv ? 0.95 : 0.82), isSuv ? 1.04 : 0.88);
    shape.lineTo(-hl, 0.78);
    shape.closePath();

    const extrude = new THREE.ExtrudeGeometry(shape, { depth: W - 0.14, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 2 });
    extrude.center();
    extrude.rotateY(-Math.PI / 2);
    const chassis = new THREE.Mesh(extrude, bodyMat);
    chassis.position.y = isSuv ? 0.96 : 0.86;
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    g.add(chassis);

    // Side & front/rear tinted glazing inset
    const winW = W + 0.01;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(winW, isSuv ? 0.50 : 0.44, isSuv ? 2.5 : 1.85), glassMat);
    glass.position.set(0, isSuv ? 1.32 : 1.18, isSuv ? -0.26 : -0.18);
    g.add(glass);

    // Front grille accent
    const grille = new THREE.Mesh(new THREE.BoxGeometry(W * 0.56, 0.24, 0.06), trimMat);
    grille.position.set(0, 0.56, L * 0.5 + 0.04);
    g.add(grille);
  }

  // Wheels with dark arches & brushed rims
  const wr = kind === "bus" ? 0.44 : 0.34;
  const wPos = [
    [-W * 0.49, wr, -L * 0.31], [W * 0.49, wr, -L * 0.31],
    [-W * 0.49, wr,  L * 0.31], [W * 0.49, wr,  L * 0.31],
  ];
  for (const [wx, wy, wz] of wPos) {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(wr, wr, 0.26, 14), wheelMat);
    tire.rotation.z = Math.PI / 2; tire.position.set(wx, wy, wz);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(wr * 0.58, wr * 0.58, 0.28, 10), rimMat);
    rim.rotation.z = Math.PI / 2; rim.position.set(wx, wy, wz);
    g.add(tire, rim);
  }

  // Headlights & brake lights
  const ly = kind === "bus" ? 0.85 : 0.66;
  for (const lx of [-W * 0.34, W * 0.34]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.06), hlMat);
    hl.position.set(lx, ly, L * 0.5 + 0.05);
    const bl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.06), blMat);
    bl.position.set(lx, ly, -L * 0.5 - 0.05);
    g.add(hl, bl);
  }

  // Soft contact shadow directly under vehicle
  const sh = new THREE.Mesh(
    new THREE.PlaneGeometry(W * 1.38, L * 1.24),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.72, depthWrite: false })
  );
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.025;
  g.add(sh);

  // Subtle forward headlight light-cone decal (bright at sunset/night)
  const beamMat = new THREE.MeshBasicMaterial({
    map: beamTex,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  beamMats.push(beamMat);
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 7.2), beamMat);
  beam.rotation.x = -Math.PI / 2;
  beam.position.set(0, 0.05, L * 0.5 + 3.4);
  g.add(beam);

  return g;
}

function buildPedestrian(shirt, pants, hair, scale, shadowTex) {
  const g = new THREE.Group();
  const sMat = new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.82 });
  const pMat = new THREE.MeshStandardMaterial({ color: pants, roughness: 0.85 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xdfbda0, roughness: 0.74 });
  const hMat = new THREE.MeshStandardMaterial({ color: hair, roughness: 0.86 });

  const leftLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.56, 4, 8), pMat);
  leftLeg.position.set(-0.11, 0.42, 0); leftLeg.castShadow = true;
  const rightLeg = leftLeg.clone(); rightLeg.position.x = 0.11;

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.44, 4, 8), sMat);
  torso.position.y = 1.07; torso.castShadow = true;

  const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.42, 4, 6), sMat);
  leftArm.position.set(-0.24, 1.06, 0);
  const rightArm = leftArm.clone(); rightArm.position.x = 0.24;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 10, 8), skinMat);
  head.position.y = 1.54; head.castShadow = true;
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.165, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), hMat);
  hairCap.position.y = 1.56;

  // Grounded contact shadow disc
  const sh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.95),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.48, depthWrite: false })
  );
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02;

  g.add(sh, leftLeg, rightLeg, torso, leftArm, rightArm, head, hairCap);
  g.scale.setScalar(scale);
  return { group: g, leftLeg, rightLeg, leftArm, rightArm };
}

export function createCityEnvironment() {
  const group = new THREE.Group();
  group.name = "SaigonCity";
  const rand = seededRandom(2026);

  const cityTowerMats = [];
  const crownStripMats = [];
  const lampGlowMats = [];
  const lampPoolMats = [];
  const lampPointLights = [];
  const headlightMats = [];
  const brakelightMats = [];
  const beamMats = [];

  const asphalt = createAsphaltTextures();
  const granite = createGranitePlazaTextures();
  const grassTex = createBotanicalGrassTexture();
  const leafTex = createLeafClusterTexture();
  const shadowTex = createRadialGlowTexture("rgba(0,0,0,0.68)", "rgba(0,0,0,0)");
  const lampPoolTex = createRadialGlowTexture("rgba(255,212,132,0.72)", "rgba(255,212,132,0)");
  const beamTex = createRadialGlowTexture("rgba(255,244,200,0.52)", "rgba(255,244,200,0)");

  const leafMat = new THREE.MeshStandardMaterial({
    map: leafTex,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.82,
    metalness: 0.02,
  });
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x453528, roughness: 0.95 });
  const palmFrondMat = new THREE.MeshStandardMaterial({ color: 0x2f542c, side: THREE.DoubleSide, roughness: 0.72 });

  // ---- 1. CONTINUOUS URBAN GROUND ----
  const horizonGround = new THREE.Mesh(
    new THREE.PlaneGeometry(520, 520),
    new THREE.MeshStandardMaterial({ color: 0x2e343d, roughness: 0.96 })
  );
  horizonGround.rotation.x = -Math.PI / 2;
  horizonGround.position.y = -0.06;
  horizonGround.receiveShadow = true;
  group.add(horizonGround);

  // Bitexco flamed granite plaza
  const plazaMat = new THREE.MeshStandardMaterial({
    map: granite.map,
    roughnessMap: granite.roughnessMap,
    bumpMap: granite.bumpMap,
    bumpScale: 0.03,
    roughness: 0.74,
    metalness: 0.05,
  });
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(36, 0.28, 36), plazaMat);
  plaza.receiveShadow = true;
  group.add(plaza);

  // Botanical Park (West)
  const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.94 });
  const parkSlab = new THREE.Mesh(new THREE.BoxGeometry(34, 0.24, 58), grassMat);
  parkSlab.position.set(-46, 0, -11); parkSlab.receiveShadow = true;
  group.add(parkSlab);

  const walkMat = new THREE.MeshStandardMaterial({ map: granite.map, color: 0xbcb8af, roughness: 0.80 });
  const walkH = new THREE.Mesh(new THREE.BoxGeometry(34, 0.06, 4.4), walkMat);
  walkH.position.set(-46, 0.12, -8); walkH.receiveShadow = true;
  const walkV = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.06, 58), walkMat);
  walkV.position.set(-46, 0.12, -11); walkV.receiveShadow = true;
  group.add(walkH, walkV);

  // Surrounding urban city blocks
  const farEast = new THREE.Mesh(new THREE.BoxGeometry(38, 0.24, 76), plazaMat);
  farEast.position.set(49, -0.01, -14); farEast.receiveShadow = true;
  const farSouth = new THREE.Mesh(new THREE.BoxGeometry(126, 0.24, 36), plazaMat);
  farSouth.position.set(-4, -0.01, 48); farSouth.receiveShadow = true;
  const farNorth = new THREE.Mesh(new THREE.BoxGeometry(92, 0.24, 36), plazaMat);
  farNorth.position.set(-6, -0.01, -48); farNorth.receiveShadow = true;
  group.add(farEast, farSouth, farNorth);

  // ---- 2. WEATHERED ASPHALT BOULEVARDS ----
  const roadMat = new THREE.MeshStandardMaterial({
    map: asphalt.map,
    roughnessMap: asphalt.roughnessMap,
    bumpMap: asphalt.bumpMap,
    bumpScale: 0.04,
    roughness: 0.88,
    metalness: 0.04,
  });
  const southRoad = new THREE.Mesh(new THREE.PlaneGeometry(360, 12.6), roadMat);
  southRoad.rotation.x = -Math.PI / 2; southRoad.position.set(0, 0.02, 24.3); southRoad.receiveShadow = true;
  const eastRoad = new THREE.Mesh(new THREE.PlaneGeometry(12.6, 360), roadMat);
  eastRoad.rotation.x = -Math.PI / 2; eastRoad.position.set(24.3, 0.022, 0); eastRoad.receiveShadow = true;
  const westRoad = new THREE.Mesh(new THREE.PlaneGeometry(10.6, 360), roadMat);
  westRoad.rotation.x = -Math.PI / 2; westRoad.position.set(-23.5, 0.022, 0); westRoad.receiveShadow = true;
  group.add(southRoad, eastRoad, westRoad);

  // Road lane dashes & double yellow median
  const whiteMark = new THREE.MeshBasicMaterial({ color: 0xcbd5e1 });
  const yellowMark = new THREE.MeshBasicMaterial({ color: 0xd9a20b });
  for (let x = -110; x <= 110; x += 6.2) {
    if ((x > 16 && x < 32) || (x > -29 && x < -18)) continue;
    const d = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.24), whiteMark);
    d.rotation.x = -Math.PI / 2; d.position.set(x, 0.04, 24.3);
    group.add(d);
  }
  for (let z = -110; z <= 110; z += 6.2) {
    if (z > 16 && z < 32) continue;
    const d = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 3.0), yellowMark);
    d.rotation.x = -Math.PI / 2; d.position.set(24.3, 0.04, z);
    group.add(d);
  }
  for (let i = -2; i <= 2; i++) {
    const off = i * 2.1;
    const cwW = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.85), whiteMark);
    cwW.rotation.x = -Math.PI / 2; cwW.position.set(16.0, 0.042, 24.3 + off);
    const cwE = cwW.clone(); cwE.position.x = 32.6;
    const cwN = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 3.2), whiteMark);
    cwN.rotation.x = -Math.PI / 2; cwN.position.set(24.3 + off, 0.042, 16.0);
    const cwS = cwN.clone(); cwS.position.z = 32.6;
    group.add(cwW, cwE, cwN, cwS);
  }

  // ---- 3. GRANITE PARK FOUNTAIN ----
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(-46, 0.14, -8);
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x9ca2a9, roughness: 0.62, metalness: 0.08 });
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x125a7a,
    roughness: 0.06,
    metalness: 0.25,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
  });
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.9, 0.9, 32), stoneMat);
  basin.position.y = 0.45; basin.castShadow = true; basin.receiveShadow = true;
  const waterDisc = new THREE.Mesh(new THREE.CircleGeometry(5.1, 32), waterMat);
  waterDisc.rotation.x = -Math.PI / 2; waterDisc.position.y = 0.86;
  const fCol = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.95, 3.0, 18), stoneMat);
  fCol.position.y = 1.6; fCol.castShadow = true;
  const upperBowl = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 1.5, 0.52, 24), stoneMat);
  upperBowl.position.y = 3.02; upperBowl.castShadow = true;
  fountainGroup.add(basin, waterDisc, fCol, upperBowl);

  const drops = [];
  const dropMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.72 });
  const dropGeom = new THREE.SphereGeometry(0.11, 5, 5);
  for (let i = 0; i < 42; i++) {
    const m = new THREE.Mesh(dropGeom, dropMat);
    fountainGroup.add(m);
    drops.push({ mesh: m, ang: (i / 42) * Math.PI * 2, offset: rand() });
  }
  group.add(fountainGroup);

  // Teak & steel park benches
  const benchWood = new THREE.MeshStandardMaterial({ color: 0x6b482e, roughness: 0.78 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x20262e, metalness: 0.75, roughness: 0.35 });
  for (const [bx, bz, rot] of [
    [-46, -15.5, 0], [-46, -0.5, Math.PI],
    [-38.5, -8, -Math.PI / 2], [-53.5, -8, Math.PI / 2],
    [-11.5, 14.2, 0], [11.5, 14.2, 0],
  ]) {
    const bg = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 0.62), benchWood);
    seat.position.y = 0.50; seat.castShadow = true;
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.48, 0.10), benchWood);
    back.position.set(0, 0.84, -0.26); back.castShadow = true;
    for (const lx of [-1.0, 1.0]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.50, 0.56), ironMat);
      leg.position.set(lx, 0.25, 0);
      bg.add(leg);
    }
    bg.add(seat, back);
    bg.position.set(bx, 0.13, bz); bg.rotation.y = rot;
    group.add(bg);
  }

  // ---- 4. BOTANICAL TROPICAL TREES & SAIGON ROYAL PALMS ----
  const shadeTreeSpots = [
    [-58, -32, 1.55], [-52, -26, 1.35], [-39, -30, 1.48], [-33, -23, 1.28],
    [-59, -18, 1.45], [-55, -13, 1.20], [-35, -14, 1.25], [-32, -2, 1.38],
    [-58, -1, 1.50],  [-54, 6, 1.30],   [-40, 6, 1.42],   [-34, 12, 1.22],
    [-57, 13, 1.35],  [-48, 12, 1.28],  [-41, -21, 1.32], [-51, -34, 1.42],
    [-34, 34, 1.30],  [-12, 34, 1.22],  [8, 34, 1.25],    [38, 34, 1.35],
    [34, -4, 1.18],   [34, -22, 1.28],  [-22, -25, 1.20], [-10, -25, 1.25],
  ];
  for (const [tx, tz, sc] of shadeTreeSpots) {
    const t = buildBotanicalTree(sc, rand, leafMat, barkMat);
    t.position.set(tx, 0.12, tz);
    group.add(t);
  }
  const palmSpots = [
    [-14.2, -12.5, 1.15], [14.2, -12.5, 1.18], [-14.2, 11.2, 1.12], [14.2, 11.2, 1.15],
    [-14.2, -1.0, 1.08],  [14.2, -1.0, 1.10],  [-7.2, 14.5, 1.05],  [7.2, 14.5, 1.05],
    [-37, -1, 1.18],      [-54, -19, 1.22],    [34, 10, 1.10],      [10, -25, 1.15],
  ];
  for (const [px, pz, sc] of palmSpots) {
    const p = buildRoyalPalm(sc, rand, palmFrondMat, barkMat);
    p.position.set(px, 0.12, pz);
    group.add(p);
  }

  // ---- 5. ARCHITECTURAL STREETLAMPS (WITH NIGHT GROUND POOLS) & TRAFFIC LIGHTS ----
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x262c36, metalness: 0.80, roughness: 0.28 });
  const lampSpots = [
    [-16.5, 16.5], [0, 16.5], [16.5, 16.5], [16.5, 0], [16.5, -14],
    [-32, 16.5], [-42, -16], [-50, -16], [-42, 0], [-50, 0],
    [32, 16.5], [32, 32], [-10, 32], [10, 32],
  ];
  for (let i = 0; i < lampSpots.length; i++) {
    const [lx, lz] = lampSpots[i];
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 6.0, 8), poleMat);
    pole.position.set(lx, 3.0, lz);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.08), poleMat);
    arm.position.set(lx + (lx < 0 ? 0.45 : -0.45), 5.95, lz);
    const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff7dc, emissive: 0xffd080, emissiveIntensity: 0.0 });
    lampGlowMats.push(bulbMat);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.10, 0.24), bulbMat);
    bulb.position.set(lx + (lx < 0 ? 0.85 : -0.85), 5.88, lz);
    group.add(pole, arm, bulb);

    // Warm circular ground illumination pool (visible at sunset & night)
    const poolMat = new THREE.MeshBasicMaterial({
      map: lampPoolTex,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    lampPoolMats.push(poolMat);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 11.5), poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(lx, 0.06, lz);
    group.add(pool);

    if (i < 4) {
      const pl = new THREE.PointLight(0xffcb78, 0, 22, 1.8);
      pl.position.set(lx, 5.4, lz);
      lampPointLights.push(pl);
      group.add(pl);
    }
  }

  const tlLights = [];
  for (const [tx, tz, axis] of [[17.6, 17.6, "south"], [31.0, 31.0, "east"], [31.0, 17.6, "south"], [17.6, 31.0, "east"]]) {
    const tg = new THREE.Group();
    tg.position.set(tx, 0.12, tz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 5.8, 8), poleMat);
    post.position.y = 2.9;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.60, 0.56), new THREE.MeshStandardMaterial({ color: 0x181c22 }));
    head.position.y = 5.4;
    const rM = new THREE.MeshBasicMaterial({ color: 0x3b1515 });
    const yM = new THREE.MeshBasicMaterial({ color: 0x3b3515 });
    const gM = new THREE.MeshBasicMaterial({ color: 0x153b22 });
    const mkB = (m, y) => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), m); s.position.set(0, y, 0.27); tg.add(s); };
    mkB(rM, 5.86); mkB(yM, 5.40); mkB(gM, 4.94);
    if (axis === "east") tg.rotation.y = Math.PI / 2;
    tg.add(post, head);
    group.add(tg);
    tlLights.push({ axis, rM, yM, gM });
  }

  // ---- 6. MULTI-TIERED SAIGON DOWNTOWN SKYLINE + DISTANT HORIZON SILHOUETTE ----
  const towerTexSets = [0, 1, 2, 3, 4].map((v) => createCityTowerTextures(v));
  const skylineSpecs = [
    [42, -32, 14, 28, 14, 0], [45, -14, 16, 35, 15, 2], [44, 6, 13, 21, 13, 1],
    [58, -24, 15, 25, 16, 3], [59, 4, 14, 20, 14, 4],
    [-34, -48, 16, 22, 14, 1], [-12, -46, 18, 32, 15, 3], [10, -48, 15, 26, 14, 0],
    [34, -50, 16, 21, 14, 2],
    [-46, 46, 18, 12, 14, 1], [-16, 47, 16, 10, 12, 4], [8, 48, 15, 10, 13, 0],
    [44, 46, 16, 18, 15, 3],
    [-72, -16, 16, 28, 16, 0], [-74, 8, 15, 19, 14, 2], [-70, -38, 14, 23, 14, 4],
    [76, -42, 18, 22, 18, 1], [68, 28, 16, 16, 16, 0],
  ];
  for (const [bx, bz, bw, bh, bd, varIdx] of skylineSpecs) {
    const tset = towerTexSets[varIdx];
    const mat = new THREE.MeshPhysicalMaterial({
      map: tset.map,
      roughnessMap: tset.roughnessMap,
      emissive: new THREE.Color(0xffdfa8),
      emissiveMap: tset.emissiveMap,
      emissiveIntensity: 0.05,
      metalness: 0.35,
      roughness: 0.25,
      clearcoat: 0.45,
    });
    cityTowerMats.push(mat);

    // Street-level podium base
    const pod = new THREE.Mesh(
      new THREE.BoxGeometry(bw + 1.8, 3.6, bd + 1.8),
      new THREE.MeshStandardMaterial({ color: 0x3a404a, roughness: 0.72, metalness: 0.15 })
    );
    pod.position.set(bx, 1.8, bz);
    pod.castShadow = true; pod.receiveShadow = true;
    group.add(pod);

    // Main tower shaft (clean non-emissive dark concrete roof on top face!)
    const roofCapMat = new THREE.MeshStandardMaterial({ color: 0x2b323c, roughness: 0.86, metalness: 0.12 });
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), [mat, mat, roofCapMat, roofCapMat, mat, mat]);
    shaft.position.set(bx, bh * 0.5, bz);
    shaft.castShadow = true; shaft.receiveShadow = true;
    group.add(shaft);

    // Stepped upper setback + mechanical crown (no glowing windows on horizontal roofs!)
    const topBox = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.64, 2.6, bd * 0.64), [mat, mat, roofCapMat, roofCapMat, mat, mat]);
    topBox.position.set(bx, bh + 1.3, bz);
    group.add(topBox);

    const crownStrip = new THREE.MeshStandardMaterial({
      color: 0xd8e2ec,
      emissive: varIdx % 2 === 0 ? 0x60a5fa : 0xffd084,
      emissiveIntensity: 0.05,
    });
    crownStripMats.push(crownStrip);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.18, 0.28, bd + 0.18), crownStrip);
    rim.position.set(bx, bh - 0.14, bz);
    group.add(rim);
  }

  // Distant low-contrast metropolitan skyline silhouette ring fading into atmospheric fog
  const distMat = new THREE.MeshStandardMaterial({ color: 0x3f4c5e, roughness: 0.9, metalness: 0.08 });
  for (let i = 0; i < 34; i++) {
    const ang = (i / 34) * Math.PI * 2 + rand() * 0.12;
    const rad = 128 + rand() * 48;
    const bw = 14 + rand() * 18;
    const bh = 16 + rand() * 34;
    const bd = 14 + rand() * 16;
    const sil = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), distMat);
    sil.position.set(Math.cos(ang) * rad, bh * 0.5, Math.sin(ang) * rad);
    sil.rotation.y = rand() * Math.PI * 0.5;
    group.add(sil);
  }

  // ---- 7. CONTOURED METALLIC VEHICLES (MUTED REAL-WORLD PAINTS) ----
  const vehicleSpecs = [
    ["sedan", 0x1e293b, "south_east", -58, 11.4], // Obsidian
    ["bus",   0x1f6b58, "south_east", -22, 9.0],  // Saigon Green-Teal Bus
    ["suv",   0xe2e6ec, "south_east",  52, 12.2], // Pearl White
    ["taxi",  0xd9a20b, "south_west",  62, 12.5], // Classic Gold-Yellow
    ["sedan", 0x94a3b8, "south_west",  10, 11.6], // Liquid Silver
    ["suv",   0x334155, "south_west", -38, 11.8], // Titanium Grey
    ["sedan", 0x1d3557, "east_north",  48, 11.4], // Deep Navy
    ["sedan", 0xf1f5f9, "east_north", -10, 12.4], // Pearl
    ["suv",   0x6b5a4e, "east_south", -44, 11.9], // Champagne Bronze
    ["sedan", 0x7f1d1d, "east_south",   4, 11.2], // Deep Burgundy
    ["sedan", 0x475569, "west_south", -32, 11.0], // Slate
    ["suv",   0x111827, "west_north",  44, 11.5], // Midnight Black
  ];
  const vehicles = vehicleSpecs.map(([kind, col, lane, pos, baseSpeed]) => {
    const mesh = buildVehicle(kind, col, headlightMats, brakelightMats, beamMats, shadowTex, beamTex);
    group.add(mesh);
    return { kind, lane, pos, speed: baseSpeed, baseSpeed, mesh, len: kind === "bus" ? 9.0 : 4.7 };
  });

  // ---- 8. GROUNDED PEDESTRIANS (MUTED REALISTIC ATTIRE) ----
  const shirts = [0x1e293b, 0x334155, 0xe2e8f0, 0x3b4d63, 0x6b5b52, 0x8b9aa8, 0x2c4a3e, 0x5c3740];
  const pants = [0x181c22, 0x242a34, 0x383e48, 0x1f242b];
  const hairs = [0x141212, 0x221c1a, 0x332b26];
  const pedRoutes = [
    [[-56, -8], [-36, -8], [-36, 4], [-56, 4]],
    [[-46, -24], [-46, 10]],
    [[-34, -20], [-56, -20], [-56, -2], [-34, -2]],
    [[-15, 13.5], [14, 13.5], [14, 15.8], [-15, 15.8]],
    [[14.5, 12], [11.2, 0], [14.5, -10]],
    [[-14, 11], [-12, 0], [-14, -11]],
    [[-64, 19.2], [14, 19.2]],
    [[14, 18.8], [-64, 18.8]],
    [[-52, 30.2], [14, 30.2]],
    [[18.9, 14], [18.9, -46]],
    [[29.8, -46], [29.8, 14]],
    [[-39, -14], [-53, -14], [-53, -2], [-39, -2]],
  ];
  const pedestrians = [];
  for (let i = 0; i < 24; i++) {
    const route = pedRoutes[i % pedRoutes.length];
    const startIdx = i % route.length;
    const ped = buildPedestrian(shirts[i % shirts.length], pants[i % pants.length], hairs[i % hairs.length], 0.90 + rand() * 0.14, shadowTex);
    const [sx, sz] = route[startIdx];
    ped.group.position.set(sx, 0.13, sz);
    group.add(ped.group);
    pedestrians.push({ ...ped, route, wpIdx: startIdx, x: sx, z: sz, speed: 2.0 + rand() * 1.0, phase: rand() * Math.PI * 2, yaw: 0 });
  }

  let tlTimer = 0;

  return {
    group,
    getTrafficState() {
      if (tlTimer < 8.0) return { south: "green", east: "red" };
      if (tlTimer < 10.5) return { south: "yellow", east: "red" };
      if (tlTimer < 18.5) return { south: "red", east: "green" };
      return { south: "red", east: "yellow" };
    },
    vehicleCount: vehicles.length,
    pedestrianCount: pedestrians.length,
    setMood(mood) {
      for (const m of cityTowerMats) {
        m.emissiveIntensity = mood.cityEmissive;
        m.envMapIntensity = mood.envIntensity;
      }
      for (const m of crownStripMats) m.emissiveIntensity = mood.cityEmissive * 0.9 + 0.04;
      for (const m of lampGlowMats) m.emissiveIntensity = mood.lampIntensity * 1.8;
      for (const m of lampPoolMats) m.opacity = Math.min(0.62, mood.lampIntensity * 0.28);
      for (const pl of lampPointLights) pl.intensity = mood.lampIntensity * 14;
      for (const m of headlightMats) m.emissiveIntensity = mood.headlightIntensity * 2.2;
      for (const m of brakelightMats) m.emissiveIntensity = 0.2 + mood.headlightIntensity * 1.4;
      for (const m of beamMats) m.opacity = Math.min(0.55, mood.headlightIntensity * 0.26);
    },
    update(dt, time) {
      tlTimer = (tlTimer + dt) % 21.0;
      const st = this.getTrafficState();
      for (const tl of tlLights) {
        const s = st[tl.axis];
        tl.rM.color.setHex(s === "red" ? 0xff4d4d : 0x3b1515);
        tl.yM.color.setHex(s === "yellow" ? 0xfacc15 : 0x3b3515);
        tl.gM.color.setHex(s === "green" ? 0x4ade80 : 0x153b22);
      }

      for (const v of vehicles) {
        let stop = false;
        if (v.lane === "south_east" && st.south !== "green" && v.pos > 10 && v.pos < 16.5) stop = true;
        if (v.lane === "south_west" && st.south !== "green" && v.pos < 38.6 && v.pos > 32) stop = true;
        if (v.lane === "east_north" && st.east !== "green" && v.pos < 38.6 && v.pos > 32) stop = true;
        if (v.lane === "east_south" && st.east !== "green" && v.pos > 10 && v.pos < 16.5) stop = true;
        for (const o of vehicles) {
          if (o === v || o.lane !== v.lane) continue;
          const forward = v.lane === "south_east" || v.lane === "east_south" || v.lane === "west_south";
          const gap = forward ? (o.pos - v.pos) : (v.pos - o.pos);
          if (gap > 0 && gap < (v.len + o.len) * 0.5 + 3.2) { stop = true; break; }
        }
        v.speed += ((stop ? 0 : v.baseSpeed) - v.speed) * Math.min(1, dt * 6.0);
        if (v.lane === "south_east") { v.pos += v.speed * dt; if (v.pos > 82) v.pos = -82; v.mesh.position.set(v.pos, 0.04, 27.3); v.mesh.rotation.y = Math.PI / 2; }
        else if (v.lane === "south_west") { v.pos -= v.speed * dt; if (v.pos < -82) v.pos = 82; v.mesh.position.set(v.pos, 0.04, 21.3); v.mesh.rotation.y = -Math.PI / 2; }
        else if (v.lane === "east_north") { v.pos -= v.speed * dt; if (v.pos < -82) v.pos = 82; v.mesh.position.set(27.3, 0.04, v.pos); v.mesh.rotation.y = Math.PI; }
        else if (v.lane === "east_south") { v.pos += v.speed * dt; if (v.pos > 82) v.pos = -82; v.mesh.position.set(21.3, 0.04, v.pos); v.mesh.rotation.y = 0; }
        else if (v.lane === "west_south") { v.pos += v.speed * dt; if (v.pos > 82) v.pos = -82; v.mesh.position.set(-25.8, 0.04, v.pos); v.mesh.rotation.y = 0; }
        else if (v.lane === "west_north") { v.pos -= v.speed * dt; if (v.pos < -82) v.pos = 82; v.mesh.position.set(-21.2, 0.04, v.pos); v.mesh.rotation.y = Math.PI; }
      }

      for (const p of pedestrians) {
        const nextIdx = (p.wpIdx + 1) % p.route.length;
        const [tx, tz] = p.route[nextIdx];
        const dx = tx - p.x, dz = tz - p.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= p.speed * dt + 0.05) { p.x = tx; p.z = tz; p.wpIdx = nextIdx; }
        else {
          p.x += (dx / dist) * p.speed * dt;
          p.z += (dz / dist) * p.speed * dt;
          p.phase += dt * 7.6;
          const diff = ((Math.atan2(dx, dz) - p.yaw + Math.PI) % (Math.PI * 2)) - Math.PI;
          p.yaw += diff * Math.min(1, dt * 8.0);
        }
        p.group.position.set(p.x, 0.13, p.z);
        p.group.rotation.y = p.yaw;
        const sw = Math.sin(p.phase) * 0.42;
        p.leftLeg.rotation.x = sw; p.rightLeg.rotation.x = -sw;
        p.leftArm.rotation.x = -sw * 0.65; p.rightArm.rotation.x = sw * 0.65;
      }

      for (const d of drops) {
        const ph = (time * 0.90 + d.offset) % 1.0;
        const r = 0.22 + ph * 3.8;
        const y = 3.22 + 2.5 * (ph - ph * ph) * 2.2 - ph * 2.35;
        d.mesh.position.set(Math.cos(d.ang) * r, Math.max(0.88, y), Math.sin(d.ang) * r);
      }
    },
  };
}
