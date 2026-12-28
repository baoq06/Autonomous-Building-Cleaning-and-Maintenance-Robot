// What a robot does once it has reached a task: R1 sucks up rubbish, R2 scrubs stains, R3 repairs faults with its arm, and
// a robot of the wrong type can only shake its head. Everything is worked out from p, the part of the job that is done
// (0..1), so the timeline can be dragged to any moment.

import * as THREE from "three";
import { wallGap } from "./grid.js";
import { TASK_KINDS } from "./tasks.js";

export const STAND_OFF = 1.2; // metres from the middle of the task at which a robot stops to start on it
const CLEAR = 0.65; // radius of R1 and R2, which stay this far from the outer wall while they clean

// Length of a job on the timeline, in the units of simulation.js
const UNITS = { trash: 54, stain: 66, fault: 84 }, WRONG_UNITS = 28;
export const jobUnits = (kind, right) => (right ? UNITS[TASK_KINDS[kind].group] : WRONG_UNITS);

const { clamp, lerp } = THREE.MathUtils;
const fract = (v) => v - Math.floor(v);
const chance = (n) => fract(Math.sin(n * 91.7 + 3.1) * 24634.6345);
// 0 before `from`, 1 after `to`, smooth in between
const ramp = (p, from, to) => { const k = clamp((p - from) / (to - from), 0, 1); return k * k * (3 - 2 * k); };
// Value at p on a line through the points [p, value], slowing down at each of them
function through(points, p) {
  const i = Math.max(1, points.findIndex(([at]) => at >= p)), [p0, v0] = points[i - 1], [p1, v1] = points[i];
  return lerp(v0, v1, ramp(p, p0, p1));
}

// Joints of the arm [shoulder, elbow, wrist] in radians, seen from the resting position
const REACH = {
  fire: [1.3, -0.95, -0.05],
  short: [1.45, -0.72, 0.1],
  leak: [1.35, -0.85, 0.05],
  lamp: [1.6, -0.62, 0.15],
};

// Round badge above the robot: a tick or a cross
function badge(color, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.beginPath();
  ctx.arc(64, 64, 56, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();
  ctx.lineWidth = 15;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.beginPath();
  draw(ctx);
  ctx.stroke();
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
  sprite.renderOrder = 5;
  sprite.visible = false;
  return sprite;
}

export function createHandling() {
  const tick = badge("#15803d", (ctx) => { ctx.moveTo(38, 66); ctx.lineTo(57, 85); ctx.lineTo(91, 46); });
  const cross = badge("#c62828", (ctx) => { ctx.moveTo(44, 44); ctx.lineTo(84, 84); ctx.moveTo(84, 44); ctx.lineTo(44, 84); });

  // Foam, dust and spray: one mesh of small balls
  const MOST = 90;
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 7), new THREE.MeshStandardMaterial({ roughness: 0.35 }), MOST);
  balls.frustumCulled = false;
  const WHITE = new THREE.Color(0xffffff), FOAM = new THREE.Color(0xd9f0ff), DUST = new THREE.Color(0x8b8272), WATER = new THREE.Color(0x9ed4f5);
  balls.setColorAt(0, WHITE);
  const matrix = new THREE.Matrix4();
  let used = 0;
  function ball(x, y, z, size, color) {
    if (size <= 0.002 || used === MOST || wallGap(x, z) < 0) return; // nothing gets through the outer wall
    balls.setMatrixAt(used, matrix.makeScale(size, size, size).setPosition(x, y, z));
    balls.setColorAt(used++, color);
  }

  const flash = new THREE.Mesh(new THREE.IcosahedronGeometry(0.06, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 3.2, 5) }));
  const group = new THREE.Group().add(balls, flash, tick, cross);
  const tip = new THREE.Vector3();

  function pop(sprite, x, z, k) {
    sprite.visible = k > 0;
    sprite.position.set(x, 2.05, z);
    sprite.scale.setScalar(0.95 * (k < 1 ? k * (1.6 - 0.6 * k) : 1) || 0.001);
  }

  function clear() {
    used = 0;
    flash.visible = tick.visible = cross.visible = false;
  }
  function finish() {
    balls.count = used;
    balls.visible = used > 0;
    balls.instanceMatrix.needsUpdate = balls.instanceColor.needsUpdate = true;
  }

  // ---- R1: drives into the rubbish swaying from side to side while it flies into the brushes, then turns once around ----
  function suck({ robot, goal, stand, yaw, p, ux, uz }) {
    const k = ramp(p, 0.06, 0.7), sway = Math.sin(p * 30) * (1 - ramp(p, 0.58, 0.7)) * ramp(p, 0, 0.08);
    const ahead = lerp(stand[0], goal[0], k), beside = lerp(stand[1], goal[1], k);
    const wide = clamp(wallGap(ahead, beside) - CLEAR, 0, 0.1); // less when the outer wall is close
    const x = ahead + uz * sway * wide, z = beside - ux * sway * wide;
    robot.group.position.set(x, 0, z);
    robot.group.rotation.y = yaw + sway * 0.24 + ramp(p, 0.72, 0.94) * Math.PI * 2;
    const mouth = [x + ux * 0.44, z + uz * 0.44];
    if (p > 0.03 && p < 0.68) for (let i = 0; i < 18; i++) {
      const beat = p * 13 + i / 18, t = fract(beat), n = i + Math.floor(beat) * 18, a = chance(n) * 6.28, r = 0.2 + chance(n + 50) * 0.4;
      ball(lerp(goal[0] + Math.cos(a) * r, mouth[0], t * t), 0.04 + 0.12 * Math.sin(t * Math.PI), lerp(goal[1] + Math.sin(a) * r, mouth[1], t * t), 0.017 * (1 - t * 0.5), DUST);
    }
    return { left: 1 - clamp((p - 0.03) / 0.66, 0, 1), toward: mouth };
  }

  // ---- R2: sprays foam on the stain, scrubs over it twice and wipes it dry ----
  function scrub({ robot, goal, stand, yaw, p, ux, uz }) {
    const away = Math.hypot(stand[0] - goal[0], stand[1] - goal[1]);
    const gap = wallGap(...goal), loss = gap - wallGap(goal[0] + ux * 0.2, goal[1] + uz * 0.2);
    const past = loss > 0 ? 0.2 * clamp((gap - CLEAR) / loss, 0, 1) : 0.2; // stops in front of the outer wall
    const s = through([[0, -away], [0.2, -away], [0.38, past], [0.52, -Math.min(away, 0.55)], [0.68, past], [0.84, 0], [1, 0]], p);
    const busy = ramp(p, 0.18, 0.24) * (1 - ramp(p, 0.8, 0.86)), x = goal[0] + ux * s, z = goal[1] + uz * s;
    robot.group.position.set(x, 0, z);
    robot.group.rotation.y = yaw + busy * 0.07 * Math.sin(p * 90);
    for (let i = 0; i < 52; i++) { // foam lies where it was sprayed until the squeegee has been there
      const a = i * 2.39996, r = 0.62 * Math.sqrt((i + 0.5) / 52), born = 0.05 + 0.12 * chance(i), size = 0.035 + 0.04 * chance(i + 70);
      const there = ramp(p, born, born + 0.06) * (1 - ramp(p, 0.42 + 0.34 * chance(i + 9), 0.5 + 0.34 * chance(i + 9)));
      ball(goal[0] + Math.cos(a) * r, 0.02 + size * 0.35, goal[1] + Math.sin(a) * r, size * there, i % 3 ? FOAM : WHITE);
    }
    if (p < 0.2) for (let i = 0; i < 24; i++) {
      const t = fract(p * 22 + i / 24), side = (chance(i) - 0.5) * 0.9 * t, reach = 0.5 + t * (0.45 + 0.5 * chance(i + 20));
      if (p * 22 + i / 24 < 1) continue;
      ball(x + ux * reach + uz * side, 0.42 * (1 - t * t) + 0.03, z + uz * reach - ux * side, 0.02 + 0.012 * t, WATER);
    }
    return { left: 1 - ramp(p, 0.24, 0.8), toward: [x + ux * 0.3, z + uz * 0.3] };
  }

  // ---- R3: stretches its arm out to the fault, repairs it, clears it away and rolls on to the cell ----
  function repair({ robot, goal, stand, yaw, p, ux, uz, kind }) {
    const away = Math.hypot(stand[0] - goal[0], stand[1] - goal[1]), near = Math.min(away, kind === "fire" ? 1.12 : 0.98);
    const s = through([[0, -away], [0.12, -near], [0.82, -near], [0.99, 0], [1, 0]], p);
    robot.group.position.set(goal[0] + ux * s, 0, goal[1] + uz * s);
    robot.group.rotation.y = yaw;

    const { shoulder, elbow, wrist } = robot.parts, out = ramp(p, 0.02, 0.16) * (1 - ramp(p, 0.68, 0.8)), at = p > 0.17 && p < 0.66;
    const [a, b, c] = REACH[kind], beat = p * 60;
    shoulder.rotation.set(a * out, -0.15 * out + (at && kind === "fire" ? 0.2 * Math.sin(beat * 0.6) : 0), 0, "YXZ");
    elbow.rotation.x = b * out + (at ? 0.05 * Math.sin(beat * 0.9) : 0);
    wrist.rotation.set(c * out, 0, at && kind !== "fire" ? (kind === "short" ? 0.3 * Math.sin(beat) : 0.9 * Math.sin(beat * 0.45)) : 0);
    wrist.updateWorldMatrix(true, false);
    tip.set(0, -0.05, 0.24).applyMatrix4(wrist.matrixWorld);

    if (at && kind === "fire") for (let i = 0; i < 70; i++) { // extinguisher: a cone of white powder
      const flow = p * 34 + i / 70, t = fract(flow), n = i + Math.floor(flow) * 70, wide = t * 0.3;
      if (flow - 0.17 * 34 < t) continue; // the front of the jet has not come this far yet
      ball(lerp(tip.x, goal[0], t) + (chance(n) - 0.5) * wide, lerp(tip.y, 0.5, t) + (chance(n + 7) - 0.5) * wide, lerp(tip.z, goal[1], t) + (chance(n + 13) - 0.5) * wide, 0.025 + 0.075 * t, WHITE);
    }
    if (at && kind === "short") {
      flash.visible = chance(Math.floor(p * 150)) > 0.45;
      flash.position.copy(tip);
      flash.scale.setScalar(0.6 + 0.8 * chance(Math.floor(p * 150) + 5));
    }
    return { left: 1 - ramp(p, 0.2, 0.64), gone: ramp(p, 0.76, 0.88) };
  }

  const JOBS = { trash: suck, stain: scrub, fault: repair };

  return {
    group,

    // Brushes and pads turn with the timeline while the robot drives or works
    turn({ parts }, units) {
      if (!parts.left) return;
      parts.left.rotation.y = units * 0.75;
      parts.right.rotation.y = -units * 0.75;
    },

    // Moment p of the job. robot stands at `stand` facing yaw, the task is at `goal`, both [x, z].
    // Returns what is left of the task, for show() in mess.js
    show(job) {
      const { robot, kind, right, goal, stand, yaw, p } = job;
      clear();
      let state;
      if (right) {
        state = JOBS[TASK_KINDS[kind].group]({ ...job, ux: Math.sin(yaw), uz: Math.cos(yaw) });
        if (state.toward) state.toward = [state.toward[0] - goal[0], state.toward[1] - goal[1]];
        if (p >= 1) state = { left: 0, gone: 1 };
        else if (!state.gone) state.gone = ramp(p, 0.8, 0.95);
        pop(tick, goal[0], goal[1], ramp(p, 0.9, 1));
      } else {
        robot.group.position.set(stand[0], 0, stand[1]);
        robot.group.rotation.y = yaw + 0.42 * Math.sin(p * Math.PI * 6) * (1 - p) * ramp(p, 0, 0.1);
        pop(cross, stand[0], stand[1], ramp(p, 0.08, 0.3));
        state = {};
      }
      finish();
      return state;
    },

    hide(robot) {
      clear();
      finish();
      const { shoulder, elbow, wrist } = robot?.parts ?? {};
      for (const joint of [shoulder, elbow, wrist]) joint?.rotation.set(0, 0, 0);
    },
  };
}
