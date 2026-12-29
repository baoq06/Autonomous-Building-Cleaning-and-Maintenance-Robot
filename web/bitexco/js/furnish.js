// Places models from web/models on an interior floor. Each kind is drawn once; merge.js then turns all furniture of the
// floor into one mesh, except for kinds that are there so often that instancing them saves memory.
// Units are metres, a model's front faces +Z.

import * as THREE from "three";
import { Batch } from "../../js/batch.js";
import { FURNITURE } from "../../models/js/furniture3d.js";
import { OFFICE } from "../../models/js/office3d.js";
import { PARTS, SKY } from "../../models/js/sky3d.js";
import { layOnFloor } from "./floors.js";
import { collectLights } from "./glow.js";
import { collectSolids, RX, RZ } from "./grid.js";
import { mergeParts, partsOf } from "./merge.js";
import { createHazardTexture } from "./textures.js";

const MODELS = { ...FURNITURE, ...OFFICE, ...SKY, ...PARTS };

// Heights a robot can bump into, same limits as collectSolids in grid.js
const LOW = 0.12, HIGH = 1.3;

const INSTANCED_FROM = 120000; // vertices of all pieces of one kind together

// Kinds whose obstacle is not simply their outline: [x0, x1, z0, z1]
const FOOTPRINTS = {
  charging_dock: [-0.42, 0.42, -0.78, -0.64], // the pad is meant to be driven onto, only the tower is in the way
};

const prototypes = new Map();

function prototype(kind) {
  if (!prototypes.has(kind)) {
    if (!MODELS[kind]) throw new Error(`No model called "${kind}" in web/models/js`);
    const batch = new Batch();
    MODELS[kind](batch);
    const meshes = batch.build().children;
    prototypes.set(kind, { meshes, footprint: FOOTPRINTS[kind] ?? footprintOf(meshes) });
  }
  return prototypes.get(kind);
}

function footprintOf(meshes) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const { geometry } of meshes) {
    const p = geometry.attributes.position.array; // three vertices per triangle, no index
    for (let i = 0; i < p.length; i += 9) {
      if (Math.max(p[i + 1], p[i + 4], p[i + 7]) <= LOW || Math.min(p[i + 1], p[i + 4], p[i + 7]) >= HIGH) continue;
      for (const k of [i, i + 3, i + 6]) {
        x0 = Math.min(x0, p[k]); x1 = Math.max(x1, p[k]);
        z0 = Math.min(z0, p[k + 2]); z1 = Math.max(z1, p[k + 2]);
      }
    }
  }
  return x0 <= x1 ? [x0, x1, z0, z1] : null;
}

// A width x depth rectangle at (x, z), trimmed where it would stick out over the edge of the floor
function rugGeometry(x, z, width, depth) {
  const edge = (px) => RZ * Math.sqrt(Math.max(0, 1 - (px / RX) ** 2)) - 0.08;
  const near = [], far = [], n = 24;
  for (let i = 0; i <= n; i++) {
    const dx = (i / n - 0.5) * width, limit = edge(x + dx);
    // shapes are drawn in XY and laid flat afterwards, so shape Y is -Z
    near.push(new THREE.Vector2(dx, -Math.min(depth / 2, limit - z)));
    far.unshift(new THREE.Vector2(dx, -Math.max(-depth / 2, -limit - z)));
  }
  const geometry = new THREE.ShapeGeometry(new THREE.Shape([...near, ...far]));
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, position.getX(i) / width + 0.5, position.getY(i) / depth + 0.5);
  return geometry;
}

const solidBox = (x0, x1, z0, z1, y1 = 1) => new THREE.Box3(new THREE.Vector3(x0, 0, z0), new THREE.Vector3(x1, y1, z1));

export function createFurnisher(group) {
  const placed = new Map(); // kind -> matrices
  const built = new Batch(); // walls and other one-off boxes
  const solids = [];
  const spinning = []; // objects the floor keeps turning
  const drawn = []; // pieces of furniture.js
  const leds = []; // blinking lights: { mat, offset }

  const furnisher = {
    lights: [], // what shines on this floor, see glow.js
    solids,
    spinning,
    leds,
    hazardTexture: createHazardTexture,

    // A moving part, turning about its own vertical axis
    spin(part, x, y, z) {
      const object = new THREE.Group().add(...prototype(part).meshes.map((mesh) => mesh.clone()));
      object.position.set(x, y, z);
      group.add(object);
      spinning.push(object);
    },

    // y > 0 puts the model on top of something, which is already in the way
    place(kind, x, z, degrees = 0, { y = 0, solid = y === 0 } = {}) {
      const { footprint } = prototype(kind);
      const matrix = new THREE.Matrix4().makeRotationY(THREE.MathUtils.degToRad(degrees)).setPosition(x, y, z);
      if (!placed.has(kind)) placed.set(kind, []);
      placed.get(kind).push(matrix);
      if (solid && footprint) {
        const [x0, x1, z0, z1] = footprint;
        solids.push(solidBox(x0, x1, z0, z1).applyMatrix4(matrix));
      }
    },

    // A piece of furniture.js as [function, ...arguments], so that usage.js can count the pieces without drawing.
    add([make, ...args], x, z, degrees = 0) {
      const object = make(...args);
      object.position.set(x, 0, z);
      object.rotation.y = THREE.MathUtils.degToRad(degrees);
      drawn.push(object);
    },

    box(material, [x0, x1], [y0, y1], [z0, z1], { solid = true } = {}) {
      built.box(material, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2);
      if (solid) solids.push(solidBox(x0, x1, z0, z1));
    },

    // Straight wall along X or Z. Solid walls are cut low so the camera can look over them.
    wall(from, to, { glass = false, height = glass ? 2.4 : 1.5 } = {}) {
      const t = glass ? 0.03 : 0.06;
      const [x0, x1] = [Math.min(from[0], to[0]), Math.max(from[0], to[0])];
      const [z0, z1] = [Math.min(from[1], to[1]), Math.max(from[1], to[1])];
      const alongX = x1 - x0 > z1 - z0;
      const xs = alongX ? [x0, x1] : [x0 - t, x0 + t], zs = alongX ? [z0 - t, z0 + t] : [z0, z1];
      solids.push(solidBox(xs[0], xs[1], zs[0], zs[1]));
      const part = (material, x, y, z) => furnisher.box(material, x, y, z, { solid: false });
      if (!glass) {
        part("m3Laminate", xs, [0, height], zs);
        part("m3SlateDark", [xs[0] - 0.01, xs[1] + 0.01], [height, height + 0.04], [zs[0] - 0.01, zs[1] + 0.01]);
        return;
      }
      const pane = 0.008, length = alongX ? x1 - x0 : z1 - z0, posts = Math.max(1, Math.round(length / 1.5));
      part("m3Pane", alongX ? xs : [x0 - pane, x0 + pane], [0.05, height - 0.05], alongX ? [z0 - pane, z0 + pane] : zs);
      part("m3SteelDark", xs, [0, 0.05], zs);
      part("m3SteelDark", xs, [height - 0.05, height], zs);
      for (let i = 0; i <= posts; i++) {
        const k = i / posts, px = x0 + (x1 - x0) * k, pz = z0 + (z1 - z0) * k;
        part("m3SteelDark", [px - t, px + t], [0, height], [pz - t, pz + t]);
      }
    },

    // Flat finish on the floor: carpet, mat, painted zone. `shape` overrides the rectangle.
    rug(x, z, width, depth, material, { y = 0.014, shape = null } = {}) {
      const geometry = shape ? new THREE.ShapeGeometry(shape, 32) : rugGeometry(x, z, width, depth);
      const mesh = new THREE.Mesh(geometry.rotateX(-Math.PI / 2), material.userData.shade ? material : layOnFloor(material));
      mesh.position.set(x, y, z);
      mesh.receiveShadow = true;
      group.add(mesh);
      return mesh;
    },

    // Call once, after everything has been placed. Returns the meshes that stand still on this floor.
    build() {
      const parts = partsOf(built.build()), meshes = [], often = [];
      for (const [kind, matrices] of placed) {
        const own = prototype(kind).meshes, corners = own.reduce((sum, { geometry }) => sum + geometry.attributes.position.count, 0);
        if (matrices.length < 4 || corners * matrices.length < INSTANCED_FROM) {
          for (const { geometry, material, castShadow, receiveShadow } of own) {
            for (const matrix of matrices) parts.push({ geometry, material, matrix, castShadow, receiveShadow });
          }
          continue;
        }
        for (const { geometry, material } of own) for (const matrix of matrices) often.push({ geometry, material, matrix });
        const here = new THREE.Matrix4(); // the pieces of one model are merged first
        for (const { geometry, material, castShadow, receiveShadow } of mergeParts(own.map((mesh) => ({
          geometry: mesh.geometry, material: mesh.material, matrix: here, castShadow: mesh.castShadow, receiveShadow: mesh.receiveShadow,
        })), { photos: true })) {
          const mesh = new THREE.InstancedMesh(geometry, material, matrices.length);
          matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
          meshes.push(Object.assign(mesh, { castShadow, receiveShadow }));
        }
      }
      solids.push(...collectSolids(drawn));
      for (const object of drawn) parts.push(...partsOf(object));
      furnisher.lights = collectLights([...parts, ...often]);
      meshes.push(...mergeParts(parts, { keep: new Set(leds.map(({ mat }) => mat)), photos: true }));
      group.add(...meshes);
      return meshes;
    },
  };
  return furnisher;
}
