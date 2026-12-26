// Architectural-Grade 3D Bitexco Financial Tower (Parametric lotus-bud + dual-layer reflective curtain wall)

import * as THREE from "three";
import { FLOORS, TOWER_HEIGHT, HELIPAD_Y } from "./config.js";
import {
  createBitexcoFacadeTextures,
  createHelipadTexture,
  createVietnamFlagTexture,
} from "./textures.js";

export function bitexcoProfile(t) {
  let env;
  if (t < 0.24) {
    const k = t / 0.24;
    env = 0.88 + 0.14 * Math.sin(k * Math.PI * 0.5);
  } else {
    const k = (t - 0.24) / 0.76;
    env = 1.02 * (1.0 - 0.62 * Math.pow(k, 1.38));
  }
  const rx = 8.4 * env;
  const rz = 4.55 * (0.94 + 0.08 * Math.sin(t * Math.PI)) * Math.pow(env, 0.96);
  const cx = -2.8 * Math.pow(t, 1.65);
  return { rx, rz, cx };
}

export function bitexcoSurfacePoint(t, theta) {
  const { rx, rz, cx } = bitexcoProfile(t);
  const ct = Math.cos(theta);
  const st = Math.sin(theta);

  const petalFactor = 1.0 + 0.10 * Math.pow(Math.abs(ct), 4.0);
  let x = cx + ct * rx * petalFactor;
  const z = st * rz * (1.0 - 0.05 * Math.pow(Math.abs(ct), 2.0));

  if (ct > 0.35 && t > 0.56 && t < 0.75) {
    const fadeT = Math.sin(((t - 0.56) / 0.19) * Math.PI);
    const fadeA = Math.min(1.0, (ct - 0.35) / 0.45);
    x -= 0.75 * fadeT * fadeA;
  }

  let y = t * TOWER_HEIGHT;
  if (t > 0.88) {
    const k = (t - 0.88) / 0.12;
    y += -3.8 * ((ct + 1.0) * 0.5) * k;
  }

  return new THREE.Vector3(x, y, z);
}

function buildTowerShellGeometry(ySegs = 96, rSegs = 76) {
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iy = 0; iy <= ySegs; iy++) {
    const t = iy / ySegs;
    for (let ir = 0; ir <= rSegs; ir++) {
      const u = ir / rSegs;
      const theta = u * Math.PI * 2.0;
      const p = bitexcoSurfacePoint(t, theta);
      positions.push(p.x, p.y, p.z);
      uvs.push(u, t);
    }
  }

  const row = rSegs + 1;
  for (let iy = 0; iy < ySegs; iy++) {
    for (let ir = 0; ir < rSegs; ir++) {
      const a = iy * row + ir;
      const b = a + 1;
      const c = (iy + 1) * row + ir;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  // Closed beveled crown cap
  const topCenterIdx = positions.length / 3;
  const pMinX = bitexcoSurfacePoint(1, Math.PI);
  const pMaxX = bitexcoSurfacePoint(1, 0);
  positions.push((pMinX.x + pMaxX.x) * 0.5, (pMinX.y + pMaxX.y) * 0.5 + 0.12, 0);
  uvs.push(0.5, 1.0);
  const topRowStart = ySegs * row;
  for (let ir = 0; ir < rSegs; ir++) {
    indices.push(topRowStart + ir, topCenterIdx, topRowStart + ir + 1);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

function buildCurveRingPoints(t, inflate = 0.25, segs = 72) {
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const theta = (i / segs) * Math.PI * 2;
    const p = bitexcoSurfacePoint(t, theta);
    const { cx } = bitexcoProfile(t);
    const dx = p.x - cx;
    const dz = p.z;
    const len = Math.hypot(dx, dz) || 1;
    pts.push(new THREE.Vector3(p.x + (dx / len) * inflate, p.y, p.z + (dz / len) * inflate));
  }
  return pts;
}

function buildRidgeTube(theta, radius = 0.14, tStart = 0.0, tEnd = 1.0, mat) {
  const pts = [];
  const steps = 42;
  for (let i = 0; i <= steps; i++) {
    pts.push(bitexcoSurfacePoint(tStart + ((tEnd - tStart) * i) / steps, theta));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, radius, 6, false), mat);
  mesh.castShadow = true;
  return mesh;
}

export function createBitexcoTower() {
  const group = new THREE.Group();
  group.name = "BitexcoTower";

  const tex = createBitexcoFacadeTextures();
  const facadeMat = new THREE.MeshPhysicalMaterial({
    map: tex.map,
    roughnessMap: tex.roughnessMap,
    bumpMap: tex.bumpMap,
    bumpScale: 0.09,
    emissive: new THREE.Color(0xffdfa6),
    emissiveMap: tex.emissiveMap,
    emissiveIntensity: 0.06,
    metalness: 0.38,
    roughness: 0.11,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.85,
  });

  // Main curved lotus-bud glass tower
  const shellMesh = new THREE.Mesh(buildTowerShellGeometry(96, 76), facadeMat);
  shellMesh.castShadow = true;
  shellMesh.receiveShadow = true;
  group.add(shellMesh);

  // Anodized silver aluminum vertical petal seam ridges
  const ridgeMat = new THREE.MeshStandardMaterial({
    color: 0x9aa9b8,
    metalness: 0.82,
    roughness: 0.24,
  });
  for (const ang of [0, Math.PI, Math.PI * 0.22, -Math.PI * 0.22, Math.PI * 0.78, -Math.PI * 0.78]) {
    group.add(buildRidgeTube(ang, 0.115, 0.0, 0.996, ridgeMat));
  }

  // Architectural recessed Skydeck collar rim
  const collarCurve = new THREE.CatmullRomCurve3(buildCurveRingPoints(0.725, 0.28, 64), true);
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x262e38,
    metalness: 0.78,
    roughness: 0.30,
  });
  group.add(new THREE.Mesh(new THREE.TubeGeometry(collarCurve, 64, 0.18, 8, true), darkMetalMat));

  // Sleek crown beveled apex fin accent
  const apexPts = [];
  for (let i = 0; i <= 20; i++) {
    const th = Math.PI * (1.0 - i / 20);
    const p = bitexcoSurfacePoint(1.0, th);
    apexPts.push(new THREE.Vector3(p.x, p.y + 0.14, p.z));
  }
  const crownGlowMat = new THREE.MeshStandardMaterial({
    color: 0xc8d8ea,
    emissive: 0x5ea8ff,
    emissiveIntensity: 0.22,
    metalness: 0.85,
    roughness: 0.18,
  });
  group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(apexPts), 28, 0.14, 6, false), crownGlowMat));

  // Architectural ground lobby entrance canopy + recessed revolving doors + warm downlights
  const baseProf = bitexcoProfile(0.0);
  const entryX = baseProf.rx * 0.92;
  const graniteStepMat = new THREE.MeshStandardMaterial({ color: 0x5b6068, roughness: 0.65, metalness: 0.08 });
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.22, 8.8), graniteStepMat);
  step1.position.set(entryX + 1.8, 0.18, 0);
  step1.receiveShadow = true;
  group.add(step1);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.32, 7.2), darkMetalMat);
  canopy.position.set(entryX + 1.6, 3.85, 0);
  canopy.castShadow = true;
  group.add(canopy);
  for (const cz of [-2.9, 2.9]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.65, 14), ridgeMat);
    col.position.set(entryX + 3.4, 2.02, cz);
    col.castShadow = true;
    group.add(col);
  }
  // Warm recessed lobby glass
  const lobbyGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffecd0,
    emissive: 0xffc670,
    emissiveIntensity: 0.48,
    metalness: 0.15,
    roughness: 0.18,
    transparent: true,
    opacity: 0.82,
  });
  const lobbyDoor = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.4, 5.2), lobbyGlowMat);
  lobbyDoor.position.set(entryX + 0.14, 1.9, 0);
  group.add(lobbyDoor);

  // Subtle downlight discs beneath canopy
  const downlightMat = new THREE.MeshBasicMaterial({ color: 0xffe4b2 });
  for (const dz of [-2.1, -0.7, 0.7, 2.1]) {
    const dl = new THREE.Mesh(new THREE.CircleGeometry(0.16, 12), downlightMat);
    dl.rotation.x = Math.PI / 2;
    dl.position.set(entryX + 2.2, 3.68, dz);
    group.add(dl);
  }

  // ---- ICONIC CANTILEVERED CIRCULAR HELIPAD (Tầng 52) ----
  const helipadGroup = new THREE.Group();
  const hRadius = 6.2;
  const wallXAtHeli = bitexcoSurfacePoint(HELIPAD_Y / TOWER_HEIGHT, 0).x;
  const padCenterX = wallXAtHeli + 6.4;
  helipadGroup.position.set(padCenterX, HELIPAD_Y, 0);

  const padDisc = new THREE.Mesh(new THREE.CylinderGeometry(hRadius, hRadius * 0.96, 0.88, 56), darkMetalMat);
  padDisc.position.y = -0.44;
  padDisc.castShadow = true;
  padDisc.receiveShadow = true;
  helipadGroup.add(padDisc);

  // Sculpted support collar + realistic diagonal structural steel truss ribs
  const neck = new THREE.Mesh(new THREE.BoxGeometry(9.8, 1.05, 5.6), darkMetalMat);
  neck.position.set(-5.3, -0.82, 0);
  neck.castShadow = true;
  helipadGroup.add(neck);

  for (const rz of [-2.2, -0.75, 0.75, 2.2]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.28, 0.26), darkMetalMat);
    strut.position.set(-4.2, -2.55, rz);
    strut.rotation.z = 0.44;
    strut.castShadow = true;
    helipadGroup.add(strut);
  }

  // Weathered concrete landing deck with yellow H & circle
  const padTop = new THREE.Mesh(
    new THREE.CircleGeometry(hRadius - 0.12, 56),
    new THREE.MeshStandardMaterial({ map: createHelipadTexture(), roughness: 0.78, metalness: 0.06 })
  );
  padTop.rotation.x = -Math.PI / 2;
  padTop.rotation.z = -Math.PI / 2;
  padTop.position.y = 0.02;
  padTop.receiveShadow = true;
  helipadGroup.add(padTop);

  // Perimeter safety net + brushed rim
  const railMat = new THREE.MeshStandardMaterial({
    color: 0x3b4250,
    metalness: 0.78,
    roughness: 0.36,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.54,
  });
  const safetyNet = new THREE.Mesh(new THREE.CylinderGeometry(hRadius + 0.68, hRadius + 0.04, 0.28, 56, 1, true), railMat);
  safetyNet.position.y = 0.13;
  helipadGroup.add(safetyNet);
  const safetyRim = new THREE.Mesh(new THREE.TorusGeometry(hRadius + 0.68, 0.065, 8, 56), darkMetalMat);
  safetyRim.rotation.x = Math.PI / 2;
  safetyRim.position.y = 0.27;
  helipadGroup.add(safetyRim);

  // 16 emerald aviation perimeter marker lights (pick up subtle HDR bloom!)
  const markerMat = new THREE.MeshStandardMaterial({
    color: 0x4ade80,
    emissive: 0x22c55e,
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), markerMat);
    led.position.set(Math.cos(a) * (hRadius - 0.20), 0.11, Math.sin(a) * (hRadius - 0.20));
    helipadGroup.add(led);
  }

  // Animated Vietnamese flag at outer tip
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 3.6, 8), ridgeMat);
  pole.position.set(hRadius + 0.25, 1.75, 0);
  helipadGroup.add(pole);

  const flagGeom = new THREE.PlaneGeometry(2.1, 1.38, 16, 6);
  flagGeom.translate(1.05, 0, 0);
  const flagMat = new THREE.MeshStandardMaterial({
    map: createVietnamFlagTexture(),
    side: THREE.DoubleSide,
    roughness: 0.75,
    metalness: 0.04,
  });
  const flagMesh = new THREE.Mesh(flagGeom, flagMat);
  flagMesh.position.set(hRadius + 0.25, 2.86, 0);
  const flagBasePos = flagGeom.attributes.position.array.slice();
  helipadGroup.add(flagMesh);

  group.add(helipadGroup);

  // Aviation crown beacon (glows via HDR bloom)
  const apexPos = bitexcoSurfacePoint(1.0, Math.PI);
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff5a5a,
    emissive: 0xff1f1f,
    emissiveIntensity: 2.6,
    roughness: 0.15,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), beaconMat);
  beacon.position.set(apexPos.x, apexPos.y + 0.55, 0);
  group.add(beacon);

  // Invisible raycast hit-bands per floor
  const hitMeshes = [];
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  for (const fl of FLOORS) {
    if (!fl.band) continue; // basements are under the street
    const [yMin, yMax] = fl.band;
    const tMid = ((yMin + yMax) * 0.5) / TOWER_HEIGHT;
    const { rx, rz, cx } = bitexcoProfile(tMid);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, yMax - yMin, 24), hitMat);
    cyl.scale.set(rx + 0.65, 1.0, rz + 0.65);
    cyl.position.set(cx, (yMin + yMax) * 0.5, 0);
    cyl.userData.floorId = fl.id;
    group.add(cyl);
    hitMeshes.push(cyl);
  }
  const padHit = new THREE.Mesh(new THREE.CylinderGeometry(hRadius + 0.8, hRadius + 0.8, 2.4, 24), hitMat);
  padHit.position.set(padCenterX, HELIPAD_Y, 0);
  padHit.userData.floorId = 52;
  group.add(padHit);
  hitMeshes.push(padHit);

  // Dynamic hover contour rings
  const highlightGroup = new THREE.Group();
  highlightGroup.visible = false;
  const hlMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.92 });
  const hlBandMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.20,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  group.add(highlightGroup);

  // target: { key, accent, bands: [[yMin, yMax], ...] } or null to clear
  let currentHighlighted = null;
  function setHighlight(target) {
    const key = target ? target.key : null;
    if (key === currentHighlighted) return;
    currentHighlighted = key;
    while (highlightGroup.children.length > 0) highlightGroup.children.pop().geometry.dispose();
    highlightGroup.visible = !!target;
    if (!target) return;
    hlMat.color.set(target.accent);
    hlBandMat.color.set(target.accent);

    for (const [yMin, yMax] of target.bands) {
      const t0 = THREE.MathUtils.clamp(yMin / TOWER_HEIGHT, 0.005, 0.972);
      const t1 = Math.min(0.985, yMax / TOWER_HEIGHT);
      for (const t of [t0, t1]) {
        const curve = new THREE.CatmullRomCurve3(buildCurveRingPoints(t, 0.30, 64), true);
        highlightGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.13, 6, true), hlMat));
      }
      const ptsBot = buildCurveRingPoints(t0, 0.28, 56);
      const ptsTop = buildCurveRingPoints(t1, 0.28, 56);
      const pos = [], idx = [];
      for (let i = 0; i < ptsBot.length; i++) {
        pos.push(ptsBot[i].x, ptsBot[i].y, ptsBot[i].z, ptsTop[i].x, ptsTop[i].y, ptsTop[i].z);
      }
      for (let i = 0; i < ptsBot.length - 1; i++) {
        const p = i * 2;
        idx.push(p, p + 1, p + 2, p + 1, p + 3, p + 2);
      }
      const bandGeom = new THREE.BufferGeometry();
      bandGeom.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      bandGeom.setIndex(idx);
      highlightGroup.add(new THREE.Mesh(bandGeom, hlBandMat));
    }
  }

  return {
    group,
    hitMeshes,
    facadeMat,
    setHighlight,
    update(time, mood) {
      const attr = flagGeom.attributes.position;
      for (let i = 0; i < attr.count; i++) {
        const bx = flagBasePos[i * 3];
        const by = flagBasePos[i * 3 + 1];
        attr.setZ(i, Math.sin(bx * 3.1 - time * 5.2 + by * 0.7) * (bx / 2.1) * 0.20);
      }
      attr.needsUpdate = true;
      flagGeom.computeVertexNormals();

      const blink = Math.sin(time * 3.4) > 0.25 ? 1.0 : 0.12;
      beaconMat.emissiveIntensity = blink * 2.8 * (mood.beaconBoost || 1.0);
    },
    setMood(mood) {
      facadeMat.emissiveIntensity = mood.windowEmissive;
      facadeMat.envMapIntensity = mood.envIntensity * 1.45;
      crownGlowMat.emissiveIntensity = mood.windowEmissive * 0.6 + 0.18;
      lobbyGlowMat.emissiveIntensity = 0.35 + mood.windowEmissive * 0.75;
      markerMat.emissiveIntensity = 1.2 + mood.beaconBoost * 0.85;
    },
  };
}
