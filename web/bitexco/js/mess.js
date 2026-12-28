// Rubbish, stains and faults, put together from the shapes in web/models/js/mess3d.js. One function per kind of tasks.js.
// Each returns { group, show, dispose }:
//   show({ left, gone, time, toward }): left 1..0 is how much is still to be dealt with, gone 0..1 how far the object
//   itself has been cleared away, time in seconds keeps flames and water moving, toward [x, z] is where a robot is
//   pulling things to, seen from the middle of the object.
// What is shown depends on these numbers alone, so the simulation can be played back in both directions.
// Every function also has an entry in web/models/danh-sach.json, which gives it an ID in the model viewer.

import * as THREE from "three";
import { LEAK_AT, MESS } from "../../models/js/mess3d.js";
import { mkWetSign, model } from "./furniture.js";
import { wallGap } from "./grid.js";
import { TASK_KINDS } from "./tasks.js";

const SIZE = 1.2; // a little larger than life, to be seen from across the floor; a cell still holds it

const { clamp } = THREE.MathUtils;
const fract = (v) => v - Math.floor(v);
const chance = (n) => fract(Math.sin(n * 127.1 + 11.7) * 43758.5453); // the same number for the same n

function put(object, x, y, z, turn = 0) {
  object.position.set(x, y, z);
  object.rotation.y = turn;
  return object;
}

// film: what is spread on the floor, fades away. pieces: [draw, argument, x, z, turn], pulled in one after the other.
// fixed: parts that only go when the whole thing goes. animate(left, time): whatever moves by itself.
function mess({ film = null, pieces = [], fixed = [], animate = null, base = 0.55 }) {
  const group = new THREE.Group(), own = [];
  if (film) {
    const object = model(film);
    object.traverse((o) => {
      if (!o.isMesh) return;
      o.material = o.material.clone(); // it fades by itself
      own.push({ material: o.material, opacity: o.material.opacity });
    });
    group.add(object);
  }
  const loose = pieces.map(([draw, arg, x, z, turn = 0]) => {
    const object = put(model(draw, arg), x, 0, z, turn);
    group.add(object);
    return { object, x, z, turn };
  });
  for (const object of fixed) group.add(object);

  function show({ left = 1, gone = 0, time = 0, toward = null } = {}) {
    group.visible = gone < 1;
    group.scale.setScalar(SIZE * Math.max(0.001, 1 - gone * gone));
    for (const { material, opacity } of own) material.opacity = opacity * clamp(left * 1.15, 0, 1) * (1 - gone);
    loose.forEach(({ object, x, z, turn }, i) => {
      const from = (i / loose.length) * base, k = clamp((1 - left - from) / (1 - base), 0, 1), pull = k * k;
      const [tx, tz] = toward ? [toward[0] / SIZE, toward[1] / SIZE] : [x, z];
      object.visible = k < 1;
      object.position.set(x + (tx - x) * pull, 0.16 * Math.sin(k * Math.PI), z + (tz - z) * pull);
      object.rotation.set(0, turn + k * 5, k * 1.4);
      object.scale.setScalar(1 - 0.8 * pull);
    });
    animate?.(left, time);
  }
  show();
  return { group, show, dispose: () => own.forEach(({ material }) => material.dispose()) };
}

// ---- Rubbish ----
export const mkPaperTrash = () => mess({
  pieces: [
    [MESS.paper_ball, 0, 0.12, 0.08], [MESS.paper_sheet, 0, -0.27, -0.16, 0.5], [MESS.paper_scrap, 0, 0.02, 0.42, 1], [MESS.paper_ball, 1, -0.3, 0.3, 2],
    [MESS.paper_sheet, 1, 0.33, -0.26, -0.9], [MESS.paper_scrap, 1, 0.48, 0.1, 2.2], [MESS.paper_ball, 2, -0.02, -0.4], [MESS.paper_scrap, 2, -0.52, 0.05, 0.3],
    [MESS.paper_scrap, 3, 0.3, 0.42, 4],
  ],
});

export const mkPackagingTrash = () => mess({
  pieces: [
    [MESS.soda_can, 0, 0.25, 0.26, 0.5], [MESS.paper_cup, 0, -0.18, -0.2, -0.5], [MESS.water_bottle, 0, 0.24, -0.27, 0.9],
    [MESS.snack_bag, 0, -0.32, 0.26, 0.4], [MESS.soda_can, 1, 0.02, 0.05, 2.3],
  ],
});

export const mkDustTrash = () => mess({
  film: MESS.dust_film,
  pieces: [
    [MESS.dry_leaf, 0, 0.18, 0.14, 0.4], [MESS.dust_ball, 0, -0.16, 0.06], [MESS.dry_leaf, 1, -0.3, -0.26, 2], [MESS.dry_leaf, 2, 0.36, -0.2, 3.6],
    [MESS.dust_ball, 1, 0.1, -0.33], [MESS.dry_leaf, 3, -0.4, 0.27, 5], [MESS.dry_leaf, 0, 0.05, 0.46, 1.2], [MESS.dust_ball, 2, 0.45, 0.16], [MESS.dry_leaf, 1, -0.02, -0.08, 4.4],
  ],
});

// ---- Stubborn stains ----
export const mkMudStain = () => mess({
  film: MESS.mud_film,
  pieces: [[MESS.mud_clod, 0, 0.1, 0.12], [MESS.mud_clod, 1, -0.24, -0.1], [MESS.mud_clod, 2, 0.02, -0.22], [MESS.mud_clod, 3, -0.16, 0.24], [MESS.mud_clod, 2, 0.3, 0.02]],
});

export const mkFoodStain = () => mess({
  film: MESS.food_film,
  pieces: [
    [MESS.noodles, 0, 0.1, 0.14], [MESS.food_bit, 0, 0.3, -0.05], [MESS.food_bit, 1, 0.02, 0.36, 1], [MESS.food_bit, 2, 0.32, 0.27], [MESS.noodles, 1, -0.04, 0.02, 1.4],
    [MESS.food_bit, 3, -0.3, 0.24], [MESS.food_bit, 0, -0.36, 0.02], [MESS.food_bit, 3, 0.17, -0.26], [MESS.food_box, 0, -0.13, -0.24, 0.35],
  ],
});

export function mkPuddleStain() {
  const sign = put(mkWetSign(), 0.5, 0, 0.42);
  sign.scale.setScalar(0.85);
  return mess({ film: MESS.water_film, fixed: [sign] });
}

export const mkGlassStain = () => mess({
  film: MESS.beer_film,
  pieces: [
    [MESS.glass_shard, 0, 0.08, 0.16], [MESS.glass_shard, 1, -0.12, -0.16], [MESS.glass_shard, 2, 0.3, 0.05], [MESS.glass_shard, 3, 0.12, -0.3], [MESS.glass_shard, 4, -0.38, 0.05],
    [MESS.glass_shard, 5, 0.22, 0.38], [MESS.glass_shard, 6, -0.2, 0.36], [MESS.glass_shard, 7, 0.44, -0.2], [MESS.glass_shard, 8, 0.02, 0.02],
    [MESS.bottle_neck, 0, 0.27, -0.1, 0.7], [MESS.bottle_base, 0, -0.16, 0.12, 2.6],
  ],
});

// ---- Technical faults ----
export function mkFireFault() {
  const flames = [[0, 0, 0], [0.1, 0.05, 1], [-0.09, 0.06, 2], [0.01, -0.1, 3], [0.36, 0.16, 4]].map(([x, z, i]) => put(model(MESS.flame, i), x, i === 4 ? 0.05 : 0.4, z));
  const smoke = [0, 1, 2, 3].map((i) => model(MESS.smoke_puff, i));
  return mess({
    film: MESS.fire_soot,
    fixed: [model(MESS.burning_bin), ...flames, ...smoke],
    animate(left, time) {
      flames.forEach((flame, i) => {
        const flicker = 1 + 0.16 * Math.sin(time * 11 + i * 2.1) + 0.1 * Math.sin(time * 23 + i * 4.7), size = Math.sqrt(left);
        flame.visible = left > 0.02;
        flame.scale.set(size * (1.06 - 0.12 * flicker), size * flicker, size * (1.06 - 0.12 * flicker));
        flame.rotation.y = time * (0.7 + i * 0.3) + i;
      });
      // more smoke while the fire is going out, none once it is
      smoke.forEach((puff, i) => {
        const k = fract(time * 0.42 + i / smoke.length), amount = Math.min(1, left * 4) * (1.35 - 0.5 * left);
        puff.visible = left > 0.02;
        puff.position.set(0.1 * Math.sin(i * 2 + k * 3), 0.85 + k * 1.05, 0.08 * Math.cos(i * 3 + k * 2));
        puff.scale.setScalar(Math.max(0.001, amount * Math.sin(k * Math.PI) * (0.6 + k * 0.9)));
      });
    },
  });
}

export function mkShortFault() {
  const sparks = Array.from({ length: 16 }, () => model(MESS.spark)), bolts = [model(MESS.bolt, 0), model(MESS.bolt, 1)];
  const sources = [[-0.01, 0.06, 0.44], [0.035, 0.44, -0.02]]; // the end of the cable, the burnt switch
  bolts.forEach((bolt, i) => put(bolt, ...sources[i]));
  return mess({
    fixed: [model(MESS.power_box), ...sparks, ...bolts],
    animate(left, time) {
      sparks.forEach((spark, i) => {
        const beat = time * 1.7 + chance(i), n = Math.floor(beat), t = fract(beat) * 0.62; // seconds since it flew off
        const seed = i * 31 + n * 7, a = chance(seed) * 6.28, out = 0.35 + chance(seed + 1) * 0.55, up = 1 + chance(seed + 2) * 1.3;
        const [x, y, z] = sources[i % 2], height = y + up * t - 4.9 * t * t;
        spark.visible = height > 0.02 && chance(seed + 3) < left * 1.2;
        if (!spark.visible) return;
        spark.position.set(x + Math.cos(a) * out * t, height, z + Math.sin(a) * out * t);
        spark.rotation.set(-Math.atan2(up - 9.8 * t, out), Math.atan2(Math.cos(a), Math.sin(a)), 0, "YXZ");
        spark.scale.setScalar(1.25 - t);
      });
      bolts.forEach((bolt, i) => {
        const n = Math.floor(time * 13 + i * 5);
        bolt.visible = chance(n + i * 100) < 0.42 * left;
        bolt.rotation.y = chance(n + 3) * 6.28;
      });
    },
  });
}

export function mkLeakFault() {
  const drops = Array.from({ length: 34 }, () => model(MESS.water_drop)), [ox, oy, oz] = LEAK_AT;
  return mess({
    film: MESS.leak_film,
    fixed: [model(MESS.burst_pipe), ...drops],
    animate(left, time) {
      drops.forEach((drop, i) => {
        const beat = time * 1.9 + i / drops.length, n = Math.floor(beat), t = fract(beat) * 0.52;
        const spread = chance(i * 13 + n), a = 0.5 + (spread - 0.5) * 0.9, out = (0.55 + 0.45 * chance(i * 5 + n * 3)) * left, up = (0.9 + 0.7 * chance(i * 3 + n)) * left;
        const height = oy + up * t - 4.9 * t * t;
        drop.visible = left > 0.04 && height > 0.02 && i / drops.length < 0.25 + left;
        if (!drop.visible) return;
        drop.position.set(ox + Math.cos(a) * out * t, height, oz + Math.sin(a) * out * t);
        drop.rotation.set(-Math.atan2(up - 9.8 * t, out), Math.PI / 2 - a, 0, "YXZ");
      });
    },
  });
}

export function mkLampFault() {
  const tubes = model(MESS.lamp_tubes), glow = [];
  tubes.traverse((o) => {
    if (!o.isMesh) return;
    o.material = o.material.clone(); // every lamp flickers by itself
    glow.push(o.material);
  });
  const made = mess({
    film: MESS.lamp_rubble,
    fixed: [model(MESS.lamp_frame), tubes],
    animate(left, time) {
      const n = Math.floor(time * 9), on = chance(n) > 0.45 ? 1 : 0.12;
      for (const material of glow) material.emissiveIntensity = left > 0.05 ? 2.6 * on * left + 0.05 : 0.02;
    },
  });
  return { ...made, dispose() { made.dispose(); glow.forEach((material) => material.dispose()); } };
}

const MAKE = {
  mkPaperTrash, mkPackagingTrash, mkDustTrash, mkMudStain, mkFoodStain, mkPuddleStain, mkGlassStain,
  mkFireFault, mkShortFault, mkLeakFault, mkLampFault,
};
const mkTask = (kind) => MAKE[TASK_KINDS[kind].draw]();

// How far a kind spreads from its middle in each of DIRECTIONS directions, the first one +X and the next ones towards +Z
const DIRECTIONS = 24, spreads = new Map();
const direction = (i) => [Math.cos(i / DIRECTIONS * Math.PI * 2), Math.sin(i / DIRECTIONS * Math.PI * 2)];
function spreadOf(kind, group) {
  if (!spreads.has(kind)) {
    const spread = new Array(DIRECTIONS).fill(0), point = new THREE.Vector3();
    group.updateMatrixWorld(true);
    group.traverse(({ isMesh, visible, geometry, matrixWorld }) => {
      if (!isMesh || !visible) return;
      const { position } = geometry.attributes;
      for (let k = 0; k < position.count; k++) {
        point.fromBufferAttribute(position, k).applyMatrix4(matrixWorld);
        for (let i = 0; i < DIRECTIONS; i++) { const [x, z] = direction(i); spread[i] = Math.max(spread[i], point.x * x + point.z * z); }
      }
    });
    spreads.set(kind, spread);
  }
  return spreads.get(kind);
}

// A task at [x, z] of a floor. Close to the outer wall it has its flattest side there, so that nothing of it lies outside.
export function placeTask(kind, [x, z]) {
  const task = mkTask(kind), spread = spreadOf(kind, task.group);
  let turn = 0;
  if (wallGap(x, z) < Math.max(...spread)) {
    const gapAt = (i) => { const [dx, dz] = direction(i); return wallGap(x + dx * 0.3, z + dz * 0.3); };
    const all = spread.map((_, i) => i), wall = all.reduce((a, b) => (gapAt(b) < gapAt(a) ? b : a)), flat = all.reduce((a, b) => (spread[b] < spread[a] ? b : a));
    turn = (flat - wall) / DIRECTIONS * Math.PI * 2;
  }
  put(task.group, x, 0, z, turn);
  const cos = Math.cos(turn), sin = Math.sin(turn);
  return { ...task, show: ({ toward = null, ...state }) => task.show({ ...state, toward: toward && [toward[0] * cos - toward[1] * sin, toward[0] * sin + toward[1] * cos] }) };
}
