// Builds the inside of a floor: the shell every floor shares (slab, outer wall, light), the furniture of
// its layout (layouts.js), and what differs from floor to floor (number, tasks, people).

import * as THREE from "three";
import { floorCode, FLOOR_MAP, FLOORS, ROBOT_SPECS } from "./config.js";
import { HIP, PERSON_LOOKS } from "../../models/js/crew3d.js";
import { createFurnisher } from "./furnish.js";
import { floorMaterial, lampGlow, shadeWith, signGlow } from "./floors.js";
import { createCarRamps } from "./garage.js";
import { bakeGlow } from "./glow.js";
import { makeMat, mkFlag, mkPersonIndoor, mkRobot } from "./furniture.js";
import { CELL_D, CELL_W, cellMiddle, cellShape, cellToPos, flatGeometry, FloorGrid, keyOf, nearestCell, planCell, posToCell, RX, RZ, sameCell, SILL, wallGap } from "./grid.js";
import { PLANS } from "./layouts.js";
import { placeTask } from "./mess.js";
import { bakeShade } from "./shade.js";
import { canHandle, rollKinds, TASK_KINDS } from "./tasks.js";
import { createFloorSign } from "./textures.js";

const WALL_HEIGHT = 3.2;
const LIDAR_RING = 0.78; // outer radius of the ring that mkRobot draws
const SHIRTS = [0x3b82f6, 0xec4899, 0x10b981, 0xf59e0b, 0xf8fafc, 0x8b5cf6, 0x0ea5e9, 0xef4444];

// Same floor number, same numbers: every visit starts from the same situation
function seededRandom(seed) {
  let s = seed * 2654435761 >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}

// ---- Shell ----
function addShell(group, plan) {
  const shape = new THREE.Shape().absellipse(0, 0, RX, RZ, 0, Math.PI * 2);

  const slabGeometry = new THREE.ExtrudeGeometry(shape, { depth: 0.72, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2, curveSegments: 64 });
  const slab = new THREE.Mesh(slabGeometry.rotateX(Math.PI / 2), makeMat(0x212936, 0.52, 0.55));
  slab.position.y = -0.08;
  slab.castShadow = slab.receiveShadow = true;

  const top = new THREE.Mesh(new THREE.ShapeGeometry(shape, 64).rotateX(-Math.PI / 2), floorMaterial(plan.floor));
  top.position.y = 0.006;
  top.receiveShadow = true;
  group.add(slab, top);

  // Back half of the outer wall; the front stays open so the floor can be seen
  const concrete = plan.shell === "concrete";
  const points = [], index = [], SEGMENTS = 40;
  for (let i = 0; i <= SEGMENTS; i++) {
    const a = Math.PI + (i / SEGMENTS) * Math.PI;
    const x = Math.cos(a) * RX, z = Math.sin(a) * RZ;
    points.push(x, 0, z, x, WALL_HEIGHT, z);
    if (i < SEGMENTS) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const wall = new THREE.BufferGeometry();
  wall.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  wall.setIndex(index);
  wall.computeVertexNormals();
  group.add(new THREE.Mesh(wall, concrete
    ? new THREE.MeshStandardMaterial({ color: 0x7d8792, roughness: 0.9, side: THREE.DoubleSide })
    : new THREE.MeshPhysicalMaterial({ color: 0x9bd2f2, roughness: 0.08, metalness: 0.12, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false })));
  // Its frame: a post every tenth of the wall with a thin one between, a sill and a head rail
  const frame = concrete ? makeMat(0x59626d, 0.6, 0.1) : makeMat(0x56616e, 0.4, 0.55), POSTS = 20;
  const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(1, WALL_HEIGHT, 0.14), frame, POSTS + 1);
  for (let i = 0; i <= POSTS; i++) {
    const a = Math.PI + (i / POSTS) * Math.PI, matrix = new THREE.Matrix4().makeRotationY(Math.atan2(Math.cos(a) / RX, Math.sin(a) / RZ));
    posts.setMatrixAt(i, matrix.scale(new THREE.Vector3(i % 2 ? 0.05 : 0.13, 1, 1)).setPosition(Math.cos(a) * RX, WALL_HEIGHT / 2, Math.sin(a) * RZ));
  }
  posts.castShadow = true;
  group.add(posts);
  for (const [y, height, half] of [[0, 0.1, SILL], [WALL_HEIGHT - 0.04, 0.12, 0.1]]) {
    const band = new THREE.Shape().absellipse(0, 0, RX + half, RZ + half, 0, Math.PI).absellipse(0, 0, RX - half, RZ - half, Math.PI, 0, true);
    const rail = new THREE.Mesh(new THREE.ExtrudeGeometry(band, { depth: height, bevelEnabled: false, curveSegments: 60 }).rotateX(-Math.PI / 2), frame);
    rail.position.y = y;
    group.add(rail);
  }
}

// ---- Grid overlay (key G) ----
const GRID_STYLE = {
  free: { fill: 0x06b6d4, line: 0x22d3ee, opacity: 0.2 },
  costly: { fill: 0xf59e0b, line: 0xfbbf24, opacity: 0.5 },
  restricted: { fill: 0xef4444, line: 0xf87171, opacity: 0.36 },
  blocked: { fill: 0x1e293b, line: 0x475569, opacity: 0.62 },
};
const costTextures = new Map();
function costTexture(cost) {
  if (!costTextures.has(cost)) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "rgba(20, 12, 0, 0.8)";
    ctx.lineWidth = 7;
    ctx.font = '700 46px "Segoe UI", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.strokeText(cost, 32, 34);
    ctx.fillText(cost, 32, 34);
    costTextures.set(cost, new THREE.CanvasTexture(canvas));
  }
  return costTextures.get(cost);
}

// Fill and outline of a cell, ending at the outer wall. The same on every floor, so all of them share these.
const overlayCache = new Map();
function overlayShapes(cell) {
  const key = keyOf(cell);
  if (!overlayCache.has(key)) {
    const outline = cellShape(cell, CELL_W - 0.14, CELL_D - 0.13).map(([x, z]) => new THREE.Vector3(x, 0, z));
    overlayCache.set(key, { tileGeometry: flatGeometry(cellShape(cell, CELL_W - 0.18, CELL_D - 0.17)), edgeGeometry: new THREE.BufferGeometry().setFromPoints(outline) });
  }
  return overlayCache.get(key);
}

function createOverlay(grid) {
  const group = new THREE.Group();
  group.visible = false;
  const numberGeometry = new THREE.PlaneGeometry(0.8, 0.8).rotateX(-Math.PI / 2);
  const tiles = grid.cells.map((cell) => {
    const [x, z] = cellToPos(cell), [px, pz] = cellMiddle(cell);
    const { tileGeometry, edgeGeometry } = overlayShapes(cell);
    const tile = new THREE.Mesh(tileGeometry, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
    const edge = new THREE.LineLoop(edgeGeometry, new THREE.LineBasicMaterial({ transparent: true, opacity: 0.78 }));
    const number = new THREE.Mesh(numberGeometry, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
    tile.position.set(x, 0.06, z);
    edge.position.set(x, 0.065, z);
    number.position.set(px, 0.07, pz);
    group.add(tile, edge, number);
    return { cell, tile, edge, number };
  });
  return {
    group,
    refresh() {
      for (const { cell, tile, edge, number } of tiles) {
        const key = keyOf(cell), cost = grid.cost(cell);
        const kind = grid.blocked.has(key) ? "blocked" : grid.restricted.has(key) ? "restricted" : cost > 1 ? "costly" : "free";
        tile.material.color.setHex(GRID_STYLE[kind].fill);
        tile.material.opacity = GRID_STYLE[kind].opacity;
        edge.material.color.setHex(GRID_STYLE[kind].line);
        number.visible = cost > 1 && kind !== "blocked";
        if (number.visible) { number.material.map = costTexture(cost); number.material.needsUpdate = true; }
      }
    },
  };
}

let nextTaskId = 1;

// ---- One layout, ready to be shown as any of its floors ----
function buildLayout(layoutId) {
  const group = new THREE.Group();
  const furnisher = createFurnisher(group);
  const plan = PLANS[layoutId](furnisher);
  const furniture = furnisher.build(), glow = bakeGlow(furnisher.lights);
  addShell(group, plan);
  const flag = plan.flag ? mkFlag() : null;
  if (flag) {
    flag.group.position.set(plan.flag[0], 0, plan.flag[1]);
    group.add(flag.group);
  }
  const ramps = plan.ramps ? createCarRamps() : null;
  if (ramps) group.add(ramps.group);
  const grid = new FloorGrid(furnisher.solids, plan.isRestricted);

  const sign = createFloorSign();
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(plan.sign.size, plan.sign.size), new THREE.MeshBasicMaterial({ map: sign.texture, transparent: true }));
  plate.position.set(...plan.sign.position);
  const overlay = createOverlay(grid);
  group.add(plate, overlay.group);

  const robots = plan.robots.map(({ type, home, name }) => {
    const robot = mkRobot(type);
    group.add(robot.group);
    return { ...robot, type, home, spec: { ...ROBOT_SPECS[type], ...(name ? { name } : {}) }, cell: null, phase: Math.random() * 6 };
  });
  grid.seal(robots.map(({ home }) => nearestCell(grid.cells.filter((cell) => grid.passable(cell, { access: true })), ...home)));
  // With a path a person walks along it, without one they wander from cell to cell
  const people = plan.people.map(({ shirt, path }, i) => {
    const person = mkPersonIndoor(shirt, i % PERSON_LOOKS);
    group.add(person.group);
    return { ...person, path, idx: 0, active: true, cell: null, next: null, heading: null, wait: 0, x: 0, z: 0, speed: path ? 1.45 : 1.2 + (i % 3) * 0.2, phase: i, stride: 0, way: 1 };
  });

  // ---- Tasks: rubbish, stains and faults (tasks.js) ----
  let tasks = [];          // [{ id, kind, cell }], replaced as a whole and never changed in place
  const views = new Map(); // id -> what mess.js made of it
  const isFault = ({ kind }) => TASK_KINDS[kind].group === "fault";
  const faultCells = () => tasks.filter(isFault).map((task) => keyOf(task.cell));

  // Cells on the fixed routes of people, where a fault would be in the way
  const routes = new Set();
  for (const { path } of people) path?.forEach(([x0, z0], i) => {
    const [x1, z1] = path[(i + 1) % path.length];
    for (let k = 0; k <= 20; k++) routes.add(keyOf(posToCell(x0 + (x1 - x0) * k / 20, z0 + (z1 - z0) * k / 20)));
  });

  const shuffled = (cells, rand) => cells.map((cell) => [rand(), cell]).sort((a, b) => a[0] - b[0]).map(([, cell]) => cell);
  const isLiftDoor = (cell) => { const [r, c] = planCell(cell); return c === 1 && r >= 3 && r <= 6; };

  // Random tasks for this layout, each where the robot for it can get to. Faults block their cell, so they go where
  // the rest of the floor stays connected.
  function dealTasks(rand) {
    const taken = new Set(robots.map((robot) => keyOf(robot.cell))), faults = new Set(), dealt = [];
    const reach = (robot) => grid.reachable(robot.cell, {
      access: robot.spec.access, occupied: new Set([...faults, ...robots.filter((other) => other !== robot).map((other) => keyOf(other.cell))]),
    });
    const cutsOff = (cell) => robots.some((robot) => {
      const before = reach(robot), key = keyOf(cell), inside = before.some((other) => sameCell(other, cell));
      faults.add(key);
      const after = reach(robot);
      faults.delete(key);
      return after.length < before.length - (inside ? 1 : 0);
    });
    const kinds = rollKinds(layoutId, rand).sort((a, b) => isFault({ kind: b }) - isFault({ kind: a })); // faults first
    for (const kind of kinds) {
      const robot = robots.find(({ type }) => canHandle(type, kind)), fault = isFault({ kind });
      if (!robot) continue;
      const cell = shuffled(reach(robot), rand).find((spot) => !taken.has(keyOf(spot)) && !isLiftDoor(spot)
        && !(fault && (routes.has(keyOf(spot)) || cutsOff(spot))));
      if (!cell) continue;
      taken.add(keyOf(cell));
      if (fault) faults.add(keyOf(cell));
      dealt.push({ id: nextTaskId++, kind, cell });
    }
    return dealt;
  }

  function refreshCosts() {
    grid.costs.clear();
    for (const { rows, cols, cost } of plan.zones) {
      if (!cost) continue;
      for (const cell of grid.cells) {
        const [r, c] = planCell(cell);
        if (r >= rows[0] && r <= rows[1] && c >= cols[0] && c <= cols[1]) grid.setCost(cell, cost);
      }
    }
    for (const { kind, cell } of tasks) grid.setCost(cell, TASK_KINDS[kind].cost ?? 1);
    overlay.refresh();
  }

  // People mostly keep walking straight on and never step into a robot or a fault
  function chooseNext(person) {
    const options = grid.neighbors(person.cell, { occupied: new Set([...robots.map((r) => keyOf(r.cell)), ...faultCells()]) });
    const ahead = options.find(([action]) => action === person.heading);
    const back = { Up: "Down", Down: "Up", Left: "Right", Right: "Left" }[person.heading];
    const turns = options.filter(([action]) => action !== back);
    const pool = turns.length ? turns : options;
    const choice = ahead && Math.random() < 0.72 ? ahead : pool[Math.floor(Math.random() * pool.length)];
    if (!choice) { person.wait = 1; return; }
    [person.heading, person.next] = choice;
    if (Math.random() < 0.08) person.wait = 1 + Math.random() * 2;
  }

  // Position the person is walking to, or null while standing still
  function targetOf(person) {
    if (person.path) return person.path[(person.idx + person.way + person.path.length) % person.path.length];
    if (!person.next) chooseNext(person);
    return person.next && grid.posOf(person.next);
  }

  function arrive(person) {
    if (person.path) person.idx = (person.idx + person.way + person.path.length) % person.path.length;
    else { person.cell = person.next; person.next = null; }
  }

  // Someone on a fixed route turns round in front of a fault
  function turnBack(person, [dx, dz]) {
    const blocked = tasks.some((task) => {
      if (!isFault(task)) return false;
      const [x, z] = grid.posOf(task.cell), ax = x - person.x, az = z - person.z;
      return Math.hypot(ax, az) < 1.15 && ax * dx + az * dz > 0;
    });
    if (!blocked) return false;
    arrive(person);
    person.way = -person.way;
    person.wait = 0.6;
    return true;
  }

  let clock = 0;
  return {
    id: null, // floor number currently shown
    group, grid, robots, glow,
    labels: plan.labels,
    stats: null,
    get tasks() { return tasks; },

    setTasks(next) {
      for (const [id, view] of views) {
        if (next.some((task) => task.id === id)) continue;
        group.remove(view.group);
        view.dispose();
        views.delete(id);
      }
      for (const { id, kind, cell } of next) {
        if (views.has(id)) continue;
        const view = placeTask(kind, grid.posOf(cell));
        group.add(view.group);
        views.set(id, view);
      }
      tasks = next;
      refreshCosts();
    },
    // The soft shadow of the furniture on everything that lies on the floor
    bake(renderer) {
      const shade = bakeShade(renderer, furniture);
      group.traverse(({ material }) => { if (material) shadeWith(material, shade); });
    },

    newTask: (kind, cell) => ({ id: nextTaskId++, kind, cell }),
    randomTasks: () => dealTasks(Math.random),

    // progress: task id -> { left, gone, toward } (mess.js); tasks that are not in it are untouched
    showTasks(progress) {
      for (const [id, view] of views) view.show({ time: clock, ...progress.get(id) });
    },

    // Puts the layout in the situation of one floor
    setFloor(id) {
      const rand = seededRandom(id), meta = FLOOR_MAP[id];
      const alone = FLOORS.filter((f) => f.layout === meta.layout).length === 1;
      this.id = id;
      sign.set(floorCode(id), meta.accent);
      ramps?.setFloor(id);
      this.labels = [...plan.labels, ...(ramps?.labels(id) ?? [])];

      const taken = new Set();
      for (const robot of robots) {
        const free = grid.cells.filter((cell) => grid.passable(cell, { access: robot.spec.access, occupied: taken }));
        robot.cell = nearestCell(free, ...robot.home);
        taken.add(keyOf(robot.cell));
        const [x, z] = grid.posOf(robot.cell);
        robot.group.position.set(x, 0, z);
        robot.group.rotation.y = 0;
      }

      this.setTasks(dealTasks(rand));
      for (const { cell } of tasks) taken.add(keyOf(cell));
      const access = !!plan.staffOnly, first = robots.find((robot) => robot.spec.access === access);
      const open = shuffled(grid.reachable(first.cell, { access }).filter((cell) => !taken.has(keyOf(cell)) && !isLiftDoor(cell)), rand);

      const always = Math.floor(rand() * people.length);
      people.forEach((person, i) => {
        person.active = alone || i === always || rand() < 0.6;
        person.group.visible = person.active;
        if (!alone) person.shirt.color.setHex(SHIRTS[Math.floor(rand() * SHIRTS.length)]);
        person.idx = 0;
        person.way = 1;
        person.next = person.heading = null;
        if (!person.path) person.cell = open[i % open.length];
        [person.x, person.z] = person.path ? person.path[0] : grid.posOf(person.cell);
        person.group.position.set(person.x, 0, person.z);
      });

      this.stats = {
        rooms: plan.labels.map((l) => ({ name: l.text, restricted: l.restricted })),
        staffOnly: access,
        robotCount: robots.length,
        peopleCount: people.filter((person) => person.active).length,
        passableCells: grid.cells.length - grid.blocked.size,
        totalCells: grid.cells.length,
      };
    },

    setGridVisible(v) {
      overlay.group.visible = v;
    },

    update(dt, time) {
      clock = time;
      // Lidar rings pulse, but never through the outer wall; the simulation moves the robots themselves
      for (const robot of robots) {
        robot.phase += dt * 3.0;
        const pulse = 0.92 + 0.28 * Math.sin(robot.phase), { position } = robot.group;
        robot.lidarRing.scale.setScalar(Math.min(pulse, Math.max(wallGap(position.x, position.z), 0.5) / LIDAR_RING));
        robot.lidarRing.material.opacity = 0.85 - (pulse - 0.92) * 1.4;
      }
      for (const p of people) {
        if (!p.active) continue;
        if (p.wait > 0) p.wait -= dt;
        const target = p.wait > 0 ? null : targetOf(p);
        p.stride += ((target ? 1 : 0) - p.stride) * (1 - Math.exp(-dt * 9)); // the limbs come to rest instead of snapping
        if (target) p.phase += dt * p.speed * 4.9; // in step with the ground, so the feet do not slide
        p.lLeg.rotation.x = Math.sin(p.phase) * 0.36 * p.stride;
        p.rLeg.rotation.x = -p.lLeg.rotation.x;
        p.lArm.rotation.x = p.rLeg.rotation.x * 0.8; // an arm swings with the opposite leg
        p.rArm.rotation.x = p.lLeg.rotation.x * 0.8;
        p.group.position.y = HIP[1] * (Math.cos(p.lLeg.rotation.x) - 1); // both feet stay down when the legs are apart
        if (!target) continue;
        const dx = target[0] - p.x, dz = target[1] - p.z, d = Math.hypot(dx, dz), step = p.speed * dt;
        if (p.path && turnBack(p, [dx, dz])) continue;
        if (d <= step) { [p.x, p.z] = target; arrive(p); }
        else {
          p.x += (dx / d) * step;
          p.z += (dz / d) * step;
          const turn = Math.atan2(dx, dz) - p.group.rotation.y; // the short way round, not all at once
          p.group.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 10));
        }
        p.group.position.x = p.x;
        p.group.position.z = p.z;
      }
      for (const { mat, offset } of furnisher.leds) {
        const on = Math.sin(time * 5.0 + offset) > 0;
        mat.emissive.setHex(on ? 0x22c55e : 0x38bdf8);
        mat.emissiveIntensity = on ? 1.6 : 0.7;
      }
      for (const part of furnisher.spinning) part.rotation.y += dt * 6.2; // helicopter rotor
      flag?.wave(time);
      ramps?.update(dt);
    },
  };
}

// Layouts are built the first time one of their floors is opened, then reused
export function createInteriorManager() {
  const root = new THREE.Group();
  const built = {};
  const lamp = new THREE.PointLight(0xffe2ba, 1, 46, 1.4); // warm light, far enough forward that its reflection misses the floor
  lamp.position.set(0, 9.5, 8.5);
  root.add(lamp);
  root.visible = false;
  let mood = null;
  // Every layout has its own kind of lamps (LAYOUTS in config.js), under the light of the time of day
  function light(manager) {
    if (!mood || !manager.active) return;
    const { lamps: [tint, strength] } = FLOOR_MAP[manager.active.id].layout, { power, color, ceiling, signs } = mood;
    lamp.intensity = power * strength;
    lampGlow.value.setHex(color).multiplyScalar(ceiling * strength).multiply(new THREE.Color(tint));
    signGlow.uGlow.value = signs;
  }
  return {
    root,
    active: null,
    // power: of the warm light in front. ceiling: of the lamps in the ceiling. signs: of the light of signs and screens
    setLamp(power, color, ceiling, signs) {
      mood = { power, color, ceiling, signs };
      light(this);
    },
    open(floorId) {
      const { id } = FLOOR_MAP[floorId].layout;
      if (!built[id]) root.add((built[id] = buildLayout(id)).group);
      this.close();
      this.active = built[id];
      this.active.setFloor(floorId);
      signGlow.tGlow.value = this.active.glow;
      light(this);
      this.active.group.visible = root.visible = true;
      return this.active;
    },
    close() {
      if (this.active) this.active.group.visible = root.visible = false;
      this.active = null;
    },
  };
}
