// Simulation panel: set up a problem on the current floor, run an algorithm, play the search
// back step by step, then drive the robot along the route it found.

import * as THREE from "three";
import { cellToPos, keyOf, nearestCell, posToCell, RX, RZ, sameCell } from "./grid.js";
import { createSimView } from "./sim-view.js";
import { ALGORITHM_GROUPS, IS_SAMPLE, solve } from "./solver.js";

const UNITS_PER_SECOND = 12; // timeline speed at 1x: one search step is one unit
const MOVE_UNITS = 4;        // driving one cell takes as long as four search steps

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};
const cellName = ([r, c]) => `(${r}, ${c})`;
// "f 12 (g 5, h 7)", or only what the algorithm works with
function scoreText({ g, h, f } = {}) {
  const parts = Object.entries({ g, h }).filter(([, value]) => value !== undefined).map(([name, value]) => `${name} ${value}`).join(", ");
  if (f === undefined) return parts;
  return parts ? `f ${f} (${parts})` : `f ${f}`;
}
const hex = (color) => `#${color.toString(16).padStart(6, "0")}`;

// onRun is called when a new search is about to be played
export function createSimulation({ canvas, camera, onRun }) {
  const view = createSimView();
  const sim = {
    floor: null,
    robot: null,
    goal: null,
    placing: null,   // what a click on the floor moves: "goal" | "robot", or null when it moves nothing
    runs: [],        // one per algorithm for the current problem, newest last
    run: null,       // the run on the timeline
    pos: 0,          // timeline position in units
    playing: false,
    busy: false,
    speed: 1,
    undo: null,      // the problem and results that the last change replaced
  };
  const visited = new Map(); // floor number -> its problem and results when the user left it

  // ---- Problem ----
  const options = () => ({
    access: sim.robot.spec.access,
    occupied: new Set(sim.floor.robots.filter((r) => r !== sim.robot).map((r) => keyOf(r.cell))),
  });
  const reachable = () => sim.floor.grid.reachable(sim.robot.cell, options());

  // Rooms of this floor with the cell a robot would park on, or null when it cannot get there
  function rooms() {
    const cells = reachable().filter((cell) => !sameCell(cell, sim.robot.cell));
    return sim.floor.labels
      .filter(({ pos: [x, , z] }) => (x / RX) ** 2 + (z / RZ) ** 2 < 1)
      .map(({ text, pos: [x, , z], restricted }) => ({
        text,
        cell: restricted && !sim.robot.spec.access ? null : nearestCell(cells, x, z),
      }));
  }

  const dirtSpots = () => {
    const cells = new Set(reachable().map(keyOf));
    return sim.floor.dirt.map((cell, i) => ({
      text: `Vết bẩn ${i + 1}, ô ${cellName(cell)}`,
      cell: cells.has(keyOf(cell)) && !sameCell(cell, sim.robot.cell) ? cell : null,
    }));
  };

  // Default goal: the room farthest from the robot, so the first run has something to show
  function farthestRoom() {
    const [r, c] = sim.robot.cell;
    const distance = (cell) => Math.abs(cell[0] - r) + Math.abs(cell[1] - c);
    return rooms().map((room) => room.cell).filter(Boolean).sort((a, b) => distance(b) - distance(a))[0] ?? null;
  }

  const snapshot = () => ({ robot: sim.robot, cells: sim.floor.robots.map((r) => r.cell), goal: sim.goal, runs: sim.runs, run: sim.run });

  function restore({ robot, cells, goal, runs, run }) {
    sim.floor.robots.forEach((r, i) => { r.cell = cells[i]; parkRobot(r); });
    Object.assign(sim, { robot, goal, runs, undo: null, placing: null });
    load(run);
    renderSetup();
    seek(timelineEnd());
  }

  // A different problem makes the old results incomparable, so the table starts again; the undo button brings them back
  function changeProblem(change) {
    if (sim.runs.length) sim.undo = snapshot();
    if (sim.robot) parkRobot();
    change();
    sim.runs = [];
    load(null);
    renderSetup();
  }

  function selectRobot(robot) {
    if (robot === sim.robot) return;
    changeProblem(() => {
      sim.robot = robot;
      const stillFine = sim.goal && !sameCell(sim.goal, robot.cell) && reachable().some((cell) => sameCell(cell, sim.goal));
      if (!stillFine) sim.goal = farthestRoom();
    });
  }

  function whyNot(cell) {
    const { grid } = sim.floor, key = keyOf(cell);
    if (grid.blocked.has(key)) return "Ô này có đồ vật, robot không đứng được.";
    if (grid.restricted.has(key) && !sim.robot.spec.access) return `${sim.robot.spec.name} không được vào khu hạn chế.`;
    if (options().occupied.has(key)) return "Ô này đang có robot khác.";
    if (sim.placing === "goal" && sameCell(cell, sim.robot.cell)) return "Robot đang đứng ở ô này, hãy chọn ô khác.";
    if (sim.placing === "robot" && sameCell(cell, sim.goal)) return "Ô này là điểm đến, hãy chọn ô khác.";
    return null;
  }

  function placeAt(cell) {
    const problem = whyNot(cell);
    if (problem) return say(problem, true);
    changeProblem(() => {
      if (sim.placing === "goal") sim.goal = cell;
      else sim.robot.cell = cell;
      sim.placing = null; // one click, one move
    });
    view.setHover(null);
  }

  function setPlacing(what) {
    sim.placing = what;
    view.setHover(null);
    renderSetup();
  }

  // ---- Timeline ----
  const searchLength = () => sim.run?.steps.length ?? 0;
  const moveCount = () => (sim.run?.path ? sim.run.path.length - 1 : 0);
  const timelineEnd = () => {
    if (!sim.run) return 0;
    return sim.run.path ? searchLength() + moveCount() * MOVE_UNITS : searchLength() - 1;
  };

  // Stains disappear behind a cleaning robot: `count` cells of the route are done
  let cleaned = 0;
  function showCleaned(count) {
    if (count === cleaned) return;
    cleaned = count;
    sim.floor.setCleaned(new Set(count ? sim.run.path.slice(0, count).map(keyOf) : []));
  }

  function load(run) {
    sim.run = run;
    sim.pos = 0;
    sim.playing = false;
    view.showRoute(null);
    if (sim.floor) showCleaned(0);
    drawn = null;
    renderTimeline();
    draw();
  }

  function play() {
    if (!sim.run) return;
    if (sim.pos >= timelineEnd()) sim.pos = 0;
    sim.playing = true;
    draw();
  }

  function pause() {
    sim.playing = false;
    draw();
  }

  function seek(pos) {
    sim.playing = false;
    sim.pos = THREE.MathUtils.clamp(pos, 0, timelineEnd());
    draw();
  }

  // Jumps exactly one search step or one cell
  function stepBy(direction) {
    if (!sim.run) return;
    const s = searchLength();
    const size = sim.pos > s || (sim.pos === s && direction > 0) ? MOVE_UNITS : 1;
    const offset = size === MOVE_UNITS ? s : 0;
    const k = (sim.pos - offset) / size;
    seek(offset + (direction > 0 ? Math.floor(k + 1e-6) + 1 : Math.ceil(k - 1e-6) - 1) * size);
  }

  async function run() {
    if (!sim.goal || sim.busy) return;
    const algorithm = $("sim-algorithm").value;
    const limit = algorithm === "DLS" ? Math.max(0, Math.round(Number($("sim-limit").value) || 0)) : null;
    const problem = { algorithm, limit, start: sim.robot.cell, goal: sim.goal, grid: sim.floor.grid, options: options() };
    sim.busy = true;
    sayHint();
    renderRunButton();
    try {
      const result = await solve(problem);
      // the problem may have been changed while waiting for an answer
      if (!sim.robot || problem.start !== sim.robot.cell || problem.goal !== sim.goal) return;
      const entry = { ...result, algorithm, limit, name: limit === null ? algorithm : `${algorithm} (limit ${limit})` };
      sim.runs = [...sim.runs.filter((r) => r.name !== entry.name), entry];
      sim.undo = null;
      load(entry);
      renderResults();
      onRun?.();
      play();
    } catch (error) {
      say(`Chưa chạy được ${algorithm}: ${error.message}`, true);
    } finally {
      sim.busy = false;
      renderRunButton();
    }
  }

  // ---- 3D ----
  let drawn = null; // what the cells currently show, to avoid repainting every frame
  let yaw = 0;

  function parkRobot(robot = sim.robot) {
    const [x, z] = cellToPos(robot.cell);
    robot.group.position.set(x, 0, z);
  }

  // Cell key -> number of the step that expanded it, the latest one if there were several
  const expandedAt = (index) => new Map(sim.run.steps.slice(0, index + 1).map((step, i) => [keyOf(step.node), i + 1]));

  // Position and direction after t cells of the route. The robot pulls away and stops gently and takes corners in a
  // curve; at every whole t up to the last cell it is where the plain route has it, give or take the curve.
  const CURVE = 0.32; // part of a cell before and after a corner
  function along(path, t) {
    const last = path.length - 1, gentle = (k) => k * k * (2 - k); // from standing still to full speed
    if (last === 1) t = t * t * (3 - 2 * t);
    else if (t < 1) t = gentle(t);
    else if (t > last - 1) t = last - gentle(last - t);
    const corner = Math.round(t), off = t - corner;
    if (corner > 0 && corner < last && Math.abs(off) < CURVE) {
      const [cx, cz] = cellToPos(path[corner]), [ax, az] = cellToPos(path[corner - 1]), [bx, bz] = cellToPos(path[corner + 1]);
      const u = (off + CURVE) / (2 * CURVE), p = CURVE * (1 - u) ** 2, q = CURVE * u * u;
      return { t, x: cx + (ax - cx) * p + (bx - cx) * q, z: cz + (az - cz) * p + (bz - cz) * q, dx: (cx - ax) * (1 - u) + (bx - cx) * u, dz: (cz - az) * (1 - u) + (bz - cz) * u };
    }
    const i = Math.min(Math.floor(t), last - 1), [ax, az] = cellToPos(path[i]), [bx, bz] = cellToPos(path[i + 1]);
    return { t, x: ax + (bx - ax) * (t - i), z: az + (bz - az) * (t - i), dx: bx - ax, dz: bz - az };
  }

  function draw() {
    if (!sim.robot) return;
    const s = searchLength();
    const driving = !!sim.run?.path && sim.pos >= s;
    const index = Math.min(Math.floor(sim.pos + 1e-6), s - 1);
    const key = sim.run ? `${index}|${driving}` : null;
    if (key !== drawn || !sim.run) {
      if (sim.run) {
        view.showStep(sim.run.steps[index], driving, expandedAt(index));
        renderQueue(sim.run.steps[index]);
      } else view.showStep(null);
      view.showRoute(driving ? sim.run.path : null, sim.robot.spec.ring);
      drawn = key;
    }

    if (driving) {
      const { t, x, z, dx, dz } = along(sim.run.path, THREE.MathUtils.clamp((sim.pos - s) / MOVE_UNITS, 0, moveCount()));
      sim.robot.group.position.set(x, 0, z);
      yaw = Math.atan2(dx, dz);
      if (!sim.playing) sim.robot.group.rotation.y = yaw;
      showCleaned(sim.robot.spec.cleans ? Math.floor(t + 0.5) + 1 : 0);
    } else {
      parkRobot();
      showCleaned(0);
    }
    renderStatus(index, driving);
  }

  // ---- Panel ----
  const algorithmSelect = $("sim-algorithm");
  for (const { name, ready, items } of ALGORITHM_GROUPS) {
    algorithmSelect.append(el("optgroup", { label: ready ? name : `${name} (làm sau)`, disabled: !ready },
      ...items.map(([id, title]) => el("option", { value: id, textContent: id === title ? id : `${id}: ${title}` }))));
  }
  $("sim-sample").hidden = !IS_SAMPLE;
  if (IS_SAMPLE) $("sim-caption").append(" (số liệu mẫu)");

  function say(text, isProblem = false) {
    $("sim-message").textContent = text;
    $("sim-message").classList.toggle("problem", isProblem);
  }

  const HINTS = { goal: "Bấm lên sàn để đặt điểm đến mới. Esc để thôi.", robot: "Bấm lên sàn để đặt robot. Esc để thôi." };
  const sayHint = () => say(HINTS[sim.placing] ?? "Bấm một nút rồi bấm vào ô trên sàn.");

  function renderSetup() {
    $("sim-robots").replaceChildren(...sim.floor.robots.map((robot) => {
      const button = el("button", { type: "button", className: "sim-robot", title: robot.spec.role, onclick: () => selectRobot(robot) },
        el("span", { className: "sim-robot-dot" }), el("span", { className: "sim-robot-name", textContent: robot.spec.name }),
        el("span", { className: "sim-robot-role", textContent: robot.spec.role }));
      button.style.setProperty("--robot", hex(robot.spec.ring));
      button.setAttribute("aria-pressed", robot === sim.robot);
      return button;
    }));

    const places = rooms(), dirt = dirtSpots(), list = [...places, ...dirt];
    const current = list.findIndex((spot) => sameCell(spot.cell, sim.goal));
    const select = $("sim-goal");
    const optionsOf = (spots, from) => spots.map((spot, i) =>
      el("option", { value: from + i, textContent: spot.cell ? spot.text : `${spot.text}, robot không tới được`, disabled: !spot.cell }));
    select.replaceChildren(el("optgroup", { label: "Phòng" }, ...optionsOf(places, 0)));
    if (dirt.length) select.append(el("optgroup", { label: "Vết bẩn cần dọn" }, ...optionsOf(dirt, places.length)));
    if (current < 0) select.prepend(el("option", { value: "", textContent: sim.goal ? `Ô ${cellName(sim.goal)}` : "Chưa có điểm đến" }));
    select.value = current < 0 ? "" : current;

    document.querySelectorAll("[data-placing]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.placing === sim.placing));
    sayHint();
    view.setGoal(sim.goal);
    view.setStart(sim.robot.cell, sim.robot.spec.ring);
    renderResults();
    renderRunButton();
  }

  function renderRunButton() {
    const button = $("sim-run");
    button.disabled = !sim.goal || sim.busy;
    button.textContent = sim.busy ? "Đang tìm đường…" : `Chạy ${algorithmSelect.value}`;
    $("sim-limit-field").hidden = algorithmSelect.value !== "DLS";
  }

  function renderResults() {
    $("sim-results").hidden = !sim.runs.length;
    $("sim-empty").hidden = !!sim.runs.length;
    $("sim-empty").textContent = sim.undo
      ? "Đề đã đổi nên bảng so sánh làm lại từ đầu."
      : "Chạy nhiều thuật toán trên cùng một đề để so sánh kết quả ở đây.";
    $("sim-undo").hidden = !sim.undo;
    $("sim-rows").replaceChildren(...sim.runs.map((entry) => {
      const replay = el("button", { type: "button", textContent: entry.name, title: "Xem lại", onclick: () => { load(entry); renderResults(); play(); } });
      const row = el("tr", {}, el("th", { scope: "row" }, replay),
        el("td", { textContent: entry.path ? entry.path.length - 1 : "–" }),
        el("td", { textContent: entry.cost ?? "–" }),
        el("td", { textContent: entry.steps.at(-1).explored.length }));
      row.classList.toggle("current", entry === sim.run);
      return row;
    }));
  }

  // ---- Transport bar ----
  const range = $("sim-range");

  function renderTimeline() {
    $("sim-transport").hidden = !sim.run;
    document.body.classList.toggle("has-run", !!sim.run);
    if (!sim.run) return;
    const s = searchLength(), end = timelineEnd();
    range.max = end;
    const split = sim.run.path ? s / end : 1;
    $("sim-transport").style.setProperty("--split", split);
    $("sim-transport").style.setProperty("--robot", hex(sim.robot.spec.ring));
    $("sim-phase-search").textContent = `Tìm đường, ${s} bước`;
    $("sim-phase-drive").textContent = sim.run.path ? `Robot đi, ${moveCount()} ô` : "";
  }

  // The frontier in the order in which it will be emptied; what does not fit on the line is cut off by the style sheet
  function renderQueue({ node, frontier, scores = {} }) {
    const score = scoreText(scores[keyOf(node)]);
    $("sim-node-score").textContent = score;
    $("sim-node-score").hidden = !score;
    $("sim-queue").replaceChildren(...frontier.slice(0, 16).map((cell) => {
      const text = scoreText(scores[keyOf(cell)]);
      return el("li", {}, cellName(cell), ...(text ? [el("small", { textContent: text })] : []));
    }));
    if (!frontier.length) $("sim-queue").append(el("li", { className: "none", textContent: "Frontier rỗng" }));
  }

  // Runs in every frame while playing, so the page is only touched where something is different
  const write = (id, text) => { const node = $(id); if (node.textContent !== String(text)) node.textContent = text; };
  function renderStatus(index, driving) {
    const button = $("sim-play");
    button.classList.toggle("playing", sim.playing);
    button.setAttribute("aria-label", sim.playing ? "Dừng" : "Chạy tiếp");
    if (!sim.run) return;
    const { steps, path, cost, name } = sim.run, step = steps[index], end = timelineEnd();
    range.value = sim.pos;
    $("sim-transport").style.setProperty("--fill", end ? sim.pos / end : 1);
    write("sim-node", cellName(step.node));
    write("sim-frontier", step.frontier.length);
    write("sim-explored", step.explored.length);

    let text;
    if (driving) {
      const done = Math.floor((sim.pos - searchLength()) / MOVE_UNITS + 1e-6);
      text = done >= moveCount() ? `${name}: tới nơi, đi ${moveCount()} ô, chi phí ${cost}` : `${name}: robot đi ${done}/${moveCount()} ô`;
    } else if (!path && sim.pos >= end) {
      text = `${name}: không tìm được đường tới đích`;
    } else {
      text = `${name}: bước ${index + 1}/${steps.length}`;
    }
    if ($("sim-status").textContent === text) return;
    $("sim-status").textContent = text;
    range.setAttribute("aria-valuetext", text);
  }

  // ---- Events ----
  $("sim-goal").addEventListener("change", (e) => {
    const spot = [...rooms(), ...dirtSpots()][e.target.value];
    if (!spot?.cell) return;
    changeProblem(() => { sim.goal = spot.cell; });
  });
  document.querySelectorAll("[data-placing]").forEach((b) => b.addEventListener("click", () => {
    setPlacing(sim.placing === b.dataset.placing ? null : b.dataset.placing);
  }));
  $("sim-undo").addEventListener("click", () => restore(sim.undo));
  algorithmSelect.addEventListener("change", renderRunButton);
  $("sim-run").addEventListener("click", run);
  $("sim-play").addEventListener("click", () => (sim.playing ? pause() : play()));
  $("sim-back").addEventListener("click", () => stepBy(-1));
  $("sim-next").addEventListener("click", () => stepBy(1));
  $("sim-first").addEventListener("click", () => seek(0));
  $("sim-speed").addEventListener("change", (e) => { sim.speed = Number(e.target.value); });
  range.addEventListener("input", () => seek(Number(range.value)));

  const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2(), hit = new THREE.Vector3();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  function cellUnder(e) {
    pointer.set((e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2);
    raycaster.setFromCamera(pointer, camera);
    if (!raycaster.ray.intersectPlane(ground, hit)) return null;
    const cell = posToCell(hit.x, hit.z);
    return sim.floor.grid.inside.has(keyOf(cell)) ? cell : null;
  }
  let down = null;
  canvas.addEventListener("pointermove", (e) => {
    if (!sim.floor || e.buttons) return;
    const cell = sim.placing && cellUnder(e);
    view.setHover(cell, !!cell && !whyNot(cell));
    canvas.style.cursor = cell ? "pointer" : "grab";
  });
  canvas.addEventListener("pointerleave", () => view.setHover(null));
  canvas.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener("pointerup", (e) => {
    if (!sim.placing || !down || e.button !== 0 || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const cell = cellUnder(e);
    if (cell) placeAt(cell);
  });

  return {
    // Call leaveFloor before the floor object is switched to another storey
    enterFloor(floor) {
      sim.floor = floor;
      floor.group.add(view.group);
      if (visited.has(floor.id)) restore(visited.get(floor.id));
      else selectRobot(floor.robots[0]);
    },
    leaveFloor() {
      if (!sim.floor) return;
      if (sim.runs.length) visited.set(sim.floor.id, snapshot());
      else visited.delete(sim.floor.id);
      load(null);
      parkRobot();
      view.setHover(null);
      Object.assign(sim, { floor: null, robot: null, goal: null, runs: [], undo: null, placing: null });
    },
    // [x, z] of the goal pin, or null
    goalPosition: () => (sim.goal ? cellToPos(sim.goal) : null),
    // true when a click on the floor would have moved something
    cancelPlacing() {
      if (!sim.placing) return false;
      setPlacing(null);
      return true;
    },
    // true when there was something to play or pause
    togglePlay() {
      if (!sim.run) return false;
      if (sim.playing) pause(); else play();
      return true;
    },
    update(dt) {
      view.update(dt);
      sim.floor?.fadeStains(dt);
      if (!sim.playing) return;
      sim.pos = Math.min(sim.pos + dt * UNITS_PER_SECOND * sim.speed, timelineEnd());
      if (sim.pos >= timelineEnd()) sim.playing = false;
      draw();
      const turn = Math.atan2(Math.sin(yaw - sim.robot.group.rotation.y), Math.cos(yaw - sim.robot.group.rotation.y));
      if (sim.pos >= searchLength()) sim.robot.group.rotation.y += turn * (1 - Math.exp(-dt * 14 * Math.max(1, sim.speed)));
    },
  };
}
