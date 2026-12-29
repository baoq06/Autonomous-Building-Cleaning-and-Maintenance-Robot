// Simulation panel: set up a problem on the current floor, run an algorithm, play the search
// back step by step, drive the robot along the route it found, then let it deal with the task at the end of it.

import * as THREE from "three";
import { createComparison } from "./compare.js";
import { $, el } from "./dom.js";
import { keyOf, nearestCell, posToCell, RX, RZ, sameCell, wallGap } from "./grid.js";
import { createHandling, jobUnits, STAND_OFF } from "./handling.js";
import { FLOOR_MAP, ROBOT_SPECS } from "./config.js";
import { createSimView } from "./sim-view.js";
import { ALGORITHM_GROUPS, compare, isReady, readyCount, solve } from "./solver.js";
import { canHandle, groupOf, TASK_GROUPS, TASK_KINDS } from "./tasks.js";

const UNITS_PER_SECOND = 12; // timeline speed at 1x: one search step is one unit
const MOVE_UNITS = 4;        // driving one cell takes as long as four search steps
const SEARCH_SECONDS = 20;   // a search that would take longer at 1x is played faster (IDS has many hundreds of steps)

const cellName = ([r, c]) => `(${r}, ${c})`;
// "f 12 (g 5, h 7)", or only what the algorithm works with; d is the depth
function scoreText({ d, g, h, f } = {}) {
  const parts = Object.entries({ d, g, h }).filter(([, value]) => value !== undefined).map(([name, value]) => `${name} ${value}`).join(", ");
  if (f === undefined) return parts;
  return parts ? `f ${f} (${parts})` : `f ${f}`;
}
const runName = (algorithm, limit) => (limit === null ? algorithm : `${algorithm} (limit ${limit})`);
const hex = (color) => `#${color.toString(16).padStart(6, "0")}`;

const shortName = (name) => name.split(" ")[0]; // "R1"
const robotFor = (kind) => ROBOT_SPECS[groupOf(kind).robot].name;
const lower = (text) => text[0].toLowerCase() + text.slice(1);

// onRun is called when a new search is about to be played, onTasks(tasks) when the tasks on the floor are different
export function createSimulation({ canvas, camera, onRun, onTasks }) {
  const view = createSimView(), handling = createHandling();
  const comparison = createComparison({ onReplay: replay, onLimit: (limit) => { $("sim-limit").value = limit; compareAll(); } });
  const sim = {
    floor: null,
    robot: null,
    goal: null,
    picked: false,   // the user chose the goal, so it stays when another robot is selected
    placing: null,   // what a click on the floor does: "goal" | "robot" moves it, "task" adds a task, "erase" takes one away
    runs: [],        // one per algorithm for the current problem, newest last
    run: null,       // the run on the timeline
    pos: 0,          // timeline position in units
    playing: false,
    busy: null,      // "run" | "compare" while waiting for the server
    speed: 1,
    undo: null,      // the problem and results that the last change replaced
  };
  const visited = new Map(); // floor number -> its problem and results when the user left it
  let progress = new Map();  // task id -> how it looks at this moment of the timeline

  const posOf = (cell) => sim.floor.grid.posOf(cell);

  // ---- Problem ----
  const taskAt = (cell, tasks = sim.floor.tasks) => (cell && tasks.find((task) => sameCell(task.cell, cell))) ?? null;
  const goalTask = () => taskAt(sim.goal);
  const handles = (task) => canHandle(sim.robot.type, task.kind);
  const isFault = (task) => TASK_KINDS[task.kind].group === "fault";

  // The problem as it stands now. Once a robot has dealt with something at the end of its route, it stays where it is and
  // the next problem starts from there; until then the same problem can be run again with another algorithm.
  function world() {
    const { path } = sim.run ?? {}, { tasks } = sim.floor;
    if (path && sim.pos >= timelineEnd()) {
      const left = tasks.filter((task) => !handles(task) || !path.some((cell) => sameCell(cell, task.cell)));
      const failed = taskAt(sim.goal, left);
      if (left.length < tasks.length) return { cell: failed ? path.at(-2) : sim.goal, tasks: left, changed: true };
    }
    return { cell: sim.robot.cell, tasks, changed: false };
  }

  // Faults are in the way like furniture, except the one the robot is sent to
  const options = (goal = sim.goal, tasks = sim.floor.tasks) => ({
    access: sim.robot.spec.access,
    occupied: new Set([
      ...sim.floor.robots.filter((r) => r !== sim.robot).map((r) => keyOf(r.cell)),
      ...tasks.filter((task) => isFault(task) && !sameCell(task.cell, goal)).map((task) => keyOf(task.cell)),
    ]),
  });
  const reachable = (goal = null, { cell, tasks } = world()) => sim.floor.grid.reachable(cell, options(goal, tasks));

  // Rooms of this floor with the cell a robot would park on, or null when it cannot get there
  function rooms(now = world()) {
    const cells = reachable(null, now).filter((cell) => !sameCell(cell, now.cell) && !taskAt(cell, now.tasks));
    return sim.floor.labels
      .filter(({ pos: [x, , z] }) => (x / RX) ** 2 + (z / RZ) ** 2 < 1)
      .map(({ text, pos: [x, , z], restricted }) => ({
        text,
        cell: restricted && !sim.robot.spec.access ? null : nearestCell(cells, x, z),
      }));
  }

  // Tasks of one group, with cell: null for those the robot cannot get to
  function taskSpots(group, now = world()) {
    const cells = new Set(reachable(null, now).map(keyOf));
    return now.tasks.filter(({ kind }) => TASK_KINDS[kind].group === group).map((task) => {
      const near = isFault(task) ? reachable(task.cell, now).some((cell) => sameCell(cell, task.cell)) : cells.has(keyOf(task.cell));
      return { text: `${TASK_KINDS[task.kind].name}, ô ${cellName(task.cell)}`, cell: near ? task.cell : null };
    });
  }

  // Default goal: the farthest task for this robot, or else the farthest room, so the first run has something to show
  function defaultGoal() {
    const now = world(), [r, c] = now.cell, group = Object.keys(TASK_GROUPS).find((key) => TASK_GROUPS[key].robot === sim.robot.type);
    const distance = (cell) => Math.abs(cell[0] - r) + Math.abs(cell[1] - c);
    const farthest = (spots) => spots.map((spot) => spot.cell).filter(Boolean).sort((a, b) => distance(b) - distance(a))[0] ?? null;
    return farthest(taskSpots(group, now)) ?? farthest(rooms(now));
  }

  function pickDefault() {
    sim.goal = defaultGoal();
    sim.picked = false;
  }

  const snapshot = () => ({
    robot: sim.robot, cells: sim.floor.robots.map((r) => r.cell), tasks: sim.floor.tasks, goal: sim.goal, picked: sim.picked, runs: sim.runs, run: sim.run,
  });

  function restore({ robot, cells, tasks, goal, picked, runs, run }) {
    sim.floor.robots.forEach((r, i) => { r.cell = cells[i]; parkRobot(r); });
    sim.floor.setTasks(tasks);
    Object.assign(sim, { robot, goal, picked, runs, undo: null, placing: null });
    load(run);
    seek(timelineEnd());
    renderSetup();
  }

  // A different problem makes the old results incomparable, so the table starts again; the undo button brings them back
  // together with the tasks. keep: the change itself is worth an undo, even without results.
  function changeProblem(change, { keep = false } = {}) {
    if (sim.runs.length || keep) sim.undo = snapshot();
    if (sim.robot) {
      const now = world();
      sim.robot.cell = now.cell;
      if (now.changed) sim.floor.setTasks(now.tasks);
      handling.hide(sim.robot);
      parkRobot();
    }
    sim.runs = [];
    sim.run = null;
    change();
    const taken = sim.floor.robots.some((r) => sameCell(r.cell, sim.goal));
    if (!sim.goal || taken) pickDefault();
    load(null);
    renderSetup();
  }

  function selectRobot(robot) {
    if (robot === sim.robot) return;
    changeProblem(() => {
      sim.robot = robot;
      // a task the user picked stays the goal, whether this is the right robot for it or not
      const stillFine = sim.picked && sim.goal && !sameCell(sim.goal, robot.cell) && reachable(sim.goal).some((cell) => sameCell(cell, sim.goal));
      if (!stillFine) pickDefault();
    });
  }

  function whyNot(cell, mode = sim.placing) {
    const { grid, robots } = sim.floor, key = keyOf(cell), now = world(), task = taskAt(cell, now.tasks);
    const name = task && lower(TASK_KINDS[task.kind].name), here = sameCell(cell, now.cell);
    const other = robots.some((r) => r !== sim.robot && sameCell(r.cell, cell));
    if (mode === "erase") return task ? null : "Ô này không có gì để gỡ.";
    if (grid.sealed.has(key)) return "Đồ vật xung quanh chắn hết lối vào ô này.";
    if (grid.blocked.has(key)) return `Ô này có đồ vật, ${mode === "task" ? "không đặt được" : "robot không đứng được"}.`;
    if (mode === "task") {
      if (task) return `Ô này đã có ${name}.`;
      return here || other ? "Ô này đang có robot." : null;
    }
    if (grid.restricted.has(key) && !sim.robot.spec.access) return `${sim.robot.spec.name} không được vào khu hạn chế.`;
    if (other) return "Ô này đang có robot khác.";
    if (mode === "goal" && here) return "Robot đang đứng ở ô này, hãy chọn ô khác.";
    if (mode === "robot" && task) return `Ô này đang có ${name}, hãy chọn ô khác.`;
    if (mode === "robot" && sameCell(cell, sim.goal)) return "Ô này là điểm đến, hãy chọn ô khác.";
    return null;
  }

  // mode: as sim.placing
  function placeAt(cell, mode = sim.placing) {
    const problem = whyNot(cell, mode);
    if (problem) return say(problem, true);
    changeProblem(() => {
      const { floor } = sim;
      if (mode === "goal") Object.assign(sim, { goal: cell, picked: true });
      else if (mode === "robot") sim.robot.cell = cell;
      else if (mode === "task") floor.setTasks([...floor.tasks, floor.newTask($("sim-kind").value, cell)]);
      else floor.setTasks(floor.tasks.filter((task) => !sameCell(task.cell, cell)));
      if (mode === "goal" || mode === "robot") sim.placing = null; // one click, one move; tasks can be put down one after the other
    });
    view.setHover(null);
  }

  function setPlacing(what) {
    sim.placing = what;
    view.setHover(null);
    renderSetup();
  }

  function replaceTasks(tasks) {
    changeProblem(() => {
      sim.floor.setTasks(tasks);
      sim.goal = null; // the old goal was most likely one of the tasks
    }, { keep: true });
  }

  // ---- Timeline ----
  // Three stretches: the search, the drive and, when there is a task at the goal, the work on it
  const searchLength = () => sim.run?.steps.length ?? 0;
  const moveCount = () => (sim.run?.path ? sim.run.path.length - 1 : 0);
  const driveEnd = () => searchLength() + moveCount() * MOVE_UNITS;
  const jobLength = () => {
    const task = sim.run?.path && goalTask();
    return task ? jobUnits(task.kind, handles(task)) : 0;
  };
  const timelineEnd = () => {
    if (!sim.run) return 0;
    return sim.run.path ? driveEnd() + jobLength() : searchLength() - 1;
  };

  // Positions along the route. With a task at the end the robot stops short of it
  let route = [];
  function layRoute() {
    route = (sim.run?.path ?? []).map(posOf);
    if (!jobLength()) return;
    const [x, z] = route.at(-1), [px, pz] = route.at(-2), k = Math.min(0.9, STAND_OFF / Math.hypot(px - x, pz - z)); // after the cell before, so that it still turns to the task
    route[route.length - 1] = [x + (px - x) * k, z + (pz - z) * k];
  }

  // What the robot can deal with and drives over on its way is swept up in passing. t: cells driven
  function sweep(t, x, z) {
    sim.run.path.forEach((cell, i) => {
      const task = i > 0 && taskAt(cell);
      if (!task || !handles(task) || (sameCell(cell, sim.goal) && jobLength())) return;
      const k = THREE.MathUtils.clamp((t - i + 0.75) / 0.75, 0, 1), [cx, cz] = posOf(cell);
      if (k > 0) progress.set(task.id, { left: 1 - k, gone: k < 1 ? 0 : 1, toward: [x - cx, z - cz] });
    });
  }

  function load(run) {
    sim.run = run;
    sim.pos = 0;
    sim.playing = false;
    view.showRoute(null);
    layRoute();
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
    const s = searchLength(), d = driveEnd();
    if (sim.run.path && (sim.pos > d || (sim.pos === d && direction > 0))) return seek(direction > 0 ? timelineEnd() : d); // the work is one step
    const size = sim.pos > s || (sim.pos === s && direction > 0) ? MOVE_UNITS : 1;
    const offset = size === MOVE_UNITS ? s : 0;
    const k = (sim.pos - offset) / size;
    seek(offset + (direction > 0 ? Math.floor(k + 1e-6) + 1 : Math.ceil(k - 1e-6) - 1) * size);
  }

  const limitForDLS = () => Math.max(0, Math.round(Number($("sim-limit").value) || 0));
  const currentProblem = (limit) => ({ limit, start: sim.robot.cell, goal: sim.goal, grid: sim.floor.grid, options: options() });

  // Waits for the server while the buttons are off. Gives null when it failed, or when the problem was changed in the
  // meantime: every change starts a new list of runs.
  async function wait(what, name, answer) {
    const { runs } = sim;
    sim.busy = what;
    sayHint();
    renderRunButton();
    try {
      const result = await answer;
      return sim.runs === runs ? result : null;
    } catch (error) {
      const message = `Chưa ${what === "run" ? "chạy" : "so sánh"} được${name}: ${error.message}`;
      say(message, true);
      comparison.say(message);
      return null;
    } finally {
      sim.busy = null;
      renderRunButton();
    }
  }

  async function run() {
    if (!sim.goal || sim.busy) return;
    const algorithm = $("sim-algorithm").value, limit = algorithm === "DLS" ? limitForDLS() : null;
    const result = await wait("run", ` ${algorithm}`, solve({ algorithm, ...currentProblem(limit) }));
    if (!result) return;
    const entry = { ...result, algorithm, limit, name: runName(algorithm, limit) };
    sim.runs = [...sim.runs.filter((r) => r.name !== entry.name), entry];
    sim.undo = null;
    replay(entry);
  }

  function replay(entry) {
    load(entry);
    renderResults();
    onRun?.();
    play();
  }

  // Runs every algorithm on this problem and opens the comparison
  async function compareAll() {
    if (!sim.goal || sim.busy) return;
    const limit = limitForDLS(), problem = currentProblem(limit);
    comparison.setBusy(true);
    const results = await wait("compare", "", compare(problem));
    comparison.setBusy(false);
    if (!results) return;
    // A run that is on the timeline stays there: the same algorithm gives the same steps again
    const runs = results.map((result) => {
      const name = runName(result.algorithm, result.limit ?? null), { limit: used = null } = result;
      return Object.assign(sim.runs.find((r) => r.name === name) ?? {}, result, { name, limit: used });
    });
    sim.runs = [...runs, ...sim.runs.filter((r) => !runs.includes(r))]; // DLS runs with another limit stay in the list
    sim.undo = null;
    renderResults();
    const { code } = FLOOR_MAP[sim.floor.id], task = goalTask(), start = cellName(problem.start), goal = cellName(problem.goal);
    comparison.show({
      ...problem, runs,
      title: `${code}, ${sim.robot.spec.name} đi từ ô ${start} tới ${task ? `${lower(TASK_KINDS[task.kind].name)} ở ` : ""}ô ${goal}`,
      reachable: problem.grid.reachable(problem.start, problem.options).filter((cell) => !sameCell(cell, problem.goal)).length,
      robotColor: hex(sim.robot.spec.ring),
    });
  }

  // ---- 3D ----
  let settled = null; // whether the timeline is at its end, see draw()
  let drawn = null; // what the cells currently show, to avoid repainting every frame
  let yaw = 0;

  function parkRobot(robot = sim.robot) {
    const [x, z] = posOf(robot.cell);
    robot.group.position.set(x, 0, z);
  }

  // Cell key -> number of the step that expanded it, the latest one if there were several. IDS starts again from the
  // start with every limit, and so do the numbers.
  function expandedAt(index) {
    const { steps } = sim.run, first = steps.findIndex((step) => step.limit === steps[index].limit);
    return new Map(steps.slice(first, index + 1).map((step, i) => [keyOf(step.node), i + 1]));
  }

  // Position and direction after t cells of the route. The robot pulls away and stops gently and takes corners in a
  // curve; at every whole t up to the last cell it is where the plain route has it, give or take the curve.
  const CURVE = 0.32; // part of a cell before and after a corner
  function along(points, t) {
    const last = points.length - 1, gentle = (k) => k * k * (2 - k); // from standing still to full speed
    if (last === 1) t = t * t * (3 - 2 * t);
    else if (t < 1) t = gentle(t);
    else if (t > last - 1) t = last - gentle(last - t);
    const corner = Math.round(t), off = t - corner;
    if (corner > 0 && corner < last && Math.abs(off) < CURVE) {
      const [cx, cz] = points[corner], [ax, az] = points[corner - 1], [bx, bz] = points[corner + 1];
      const u = (off + CURVE) / (2 * CURVE), p = CURVE * (1 - u) ** 2, q = CURVE * u * u;
      return { t, x: cx + (ax - cx) * p + (bx - cx) * q, z: cz + (az - cz) * p + (bz - cz) * q, dx: (cx - ax) * (1 - u) + (bx - cx) * u, dz: (cz - az) * (1 - u) + (bz - cz) * u };
    }
    const i = Math.min(Math.floor(t), last - 1), [ax, az] = points[i], [bx, bz] = points[i + 1];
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
      view.showRoute(driving ? route : null, sim.robot.spec.ring);
      drawn = key;
    }

    progress = new Map();
    const d = driveEnd(), working = driving && sim.pos > d;
    if (driving) {
      const { t, x, z, dx, dz } = along(route, THREE.MathUtils.clamp((sim.pos - s) / MOVE_UNITS, 0, moveCount()));
      yaw = Math.atan2(dx, dz);
      sweep(t, x, z);
      if (working) {
        const task = goalTask(), right = handles(task);
        progress.set(task.id, handling.show({
          robot: sim.robot, kind: task.kind, right, goal: posOf(sim.goal), stand: route.at(-1), yaw, p: (sim.pos - d) / jobLength(),
        }));
      } else {
        handling.hide(sim.robot);
        sim.robot.group.position.set(x, 0, z);
        if (!sim.playing) sim.robot.group.rotation.y = yaw;
      }
      handling.turn(sim.robot, sim.pos - s);
    } else {
      handling.hide(sim.robot);
      parkRobot();
    }
    view.setGoalPin(!working);
    renderStatus(index, driving, working);

    // At the end the lists show what has been done, and one step back they show the problem again
    const end = !!sim.run && sim.pos >= timelineEnd();
    if (end !== settled) {
      settled = end;
      onTasks?.(world().tasks);
      if (sim.run) { renderGoals(); sayHint(); }
    }
  }

  // ---- Panel ----
  const algorithmSelect = $("sim-algorithm");
  for (const { name, items } of ALGORITHM_GROUPS) {
    const ready = items.some(([id]) => isReady(id)); // otherwise the whole group is marked instead of every line
    algorithmSelect.append(el("optgroup", { label: ready ? name : `${name} (làm sau)`, disabled: !ready },
      ...items.map(([id, title]) => el("option", {
        value: id, textContent: (id === title ? id : `${id}: ${title}`) + (ready && !isReady(id) ? " (làm sau)" : ""), disabled: !isReady(id),
      }))));
  }

  function say(text, isProblem = false) {
    $("sim-message").textContent = text;
    $("sim-message").classList.toggle("problem", isProblem);
  }

  const HINTS = {
    goal: () => "Bấm lên sàn để đặt điểm đến mới. Esc để thôi.",
    robot: () => "Bấm lên sàn để đặt robot. Esc để thôi.",
    task: () => `Bấm lên sàn để đặt ${lower(TASK_KINDS[$("sim-kind").value].name)}, đặt được nhiều chỗ. Esc để thôi.`,
    erase: () => "Bấm vào rác, vết bẩn hoặc sự cố muốn gỡ. Esc để thôi.",
  };
  function sayHint() {
    if (sim.placing) return say(HINTS[sim.placing]());
    const task = goalTask(), who = shortName(sim.robot.spec.name);
    if (task && !handles(task)) return say(`${who} không xử lý được ${lower(TASK_KINDS[task.kind].name)}, việc này của ${robotFor(task.kind)}. Vẫn chạy được để xem đường đi.`, true);
    if (world().changed) return say(`Xong. Chọn việc tiếp theo, ${who} sẽ đi từ chỗ đang đứng.`);
    say("Bấm vào rác, vết bẩn hoặc sự cố trên sàn để giao việc.");
  }

  function renderSetup() {
    $("sim-robots").replaceChildren(...sim.floor.robots.map((robot) => {
      const button = el("button", { type: "button", className: "sim-robot", title: robot.spec.role, onclick: () => selectRobot(robot) },
        el("span", { className: "sim-robot-dot" }), el("span", { className: "sim-robot-name", textContent: robot.spec.name }),
        el("span", { className: "sim-robot-role", textContent: robot.spec.role }));
      button.style.setProperty("--robot", hex(robot.spec.ring));
      button.setAttribute("aria-pressed", robot === sim.robot);
      return button;
    }));

    renderGoals();
    document.querySelectorAll("[data-placing]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.placing === sim.placing));
    sayHint();
    const task = goalTask();
    view.setGoal(sim.goal, task && isFault(task) ? 0.75 : 0);
    view.setStart(sim.robot.cell, sim.robot.spec.ring);
    renderResults();
    renderRunButton();
    onTasks?.(world().tasks);
  }

  let goalCells = []; // cells of the options of the goal list, in the same order
  function renderGoals() {
    const now = world(), select = $("sim-goal");
    const groups = [
      ...Object.entries(TASK_GROUPS).map(([key, { name, robot }]) => [`${name} (${shortName(ROBOT_SPECS[robot].name)})`, taskSpots(key, now)]),
      ["Phòng", rooms(now)],
    ].filter(([, spots]) => spots.length);
    goalCells = groups.flatMap(([, spots]) => spots.map((spot) => spot.cell));
    let value = 0;
    select.replaceChildren(...groups.map(([label, spots]) => el("optgroup", { label }, ...spots.map((spot) =>
      el("option", { value: value++, textContent: spot.cell ? spot.text : `${spot.text}, robot không tới được`, disabled: !spot.cell })))));
    const current = goalCells.findIndex((cell) => sameCell(cell, sim.goal)), task = goalTask();
    if (current < 0) {
      const text = !sim.goal ? "Chưa có điểm đến" : task && !taskAt(sim.goal, now.tasks) ? `Đã xong: ${TASK_KINDS[task.kind].name}` : `Ô ${cellName(sim.goal)}`;
      select.prepend(el("option", { value: "", textContent: text }));
    }
    select.value = current < 0 ? "" : current;
  }

  function renderRunButton() {
    $("sim-run").disabled = $("sim-compare-all").disabled = !sim.goal || !!sim.busy;
    $("sim-run").textContent = sim.busy === "run" ? "Đang tìm đường…" : `Chạy ${algorithmSelect.value}`;
    $("sim-compare-all").textContent = sim.busy === "compare" ? "Đang so sánh…" : `So sánh ${readyCount} thuật toán`;
    $("sim-limit-field").hidden = algorithmSelect.value !== "DLS";
  }

  function renderResults() {
    $("sim-results").hidden = !sim.runs.length;
    $("sim-empty").hidden = !!sim.runs.length;
    $("sim-empty").textContent = !sim.undo ? "Chạy nhiều thuật toán trên cùng một đề để so sánh kết quả ở đây."
      : sim.undo.runs.length ? "Đề đã đổi nên bảng so sánh làm lại từ đầu." : "Đã thay hết rác, vết bẩn và sự cố trên sàn.";
    $("sim-undo").textContent = sim.undo?.runs.length ? "Lấy lại đề và bảng cũ" : "Hoàn tác";
    $("sim-undo").hidden = !sim.undo;
    $("sim-rows").replaceChildren(...sim.runs.map((entry) => {
      const replay = el("button", { type: "button", textContent: entry.name, title: "Xem lại", onclick: () => replay(entry) });
      const row = el("tr", {}, el("th", { scope: "row" }, replay),
        el("td", { textContent: entry.path ? entry.path.length - 1 : "–" }),
        el("td", { textContent: entry.cost ?? "–" }),
        el("td", { textContent: entry.examined }));
      row.classList.toggle("current", entry === sim.run);
      return row;
    }));
  }

  // ---- Transport bar ----
  const range = $("sim-range");

  function renderTimeline() {
    $("sim-transport").hidden = !sim.run;
    if (!sim.run) return;
    const s = searchLength(), end = timelineEnd(), { path } = sim.run, task = jobLength() ? goalTask() : null, right = task && handles(task);
    range.max = end;
    $("sim-transport").style.setProperty("--split", path ? s / end : 1);
    $("sim-transport").style.setProperty("--split2", path ? driveEnd() / end : 1);
    $("sim-transport").classList.toggle("wrong", !!task && !right);
    $("sim-transport").style.setProperty("--robot", hex(sim.robot.spec.ring));
    $("sim-phase-search").textContent = `Tìm đường, ${s} bước`;
    $("sim-phase-drive").textContent = path ? `Robot đi, ${moveCount()} ô` : "";
    $("sim-phase-work").textContent = task ? (right ? "Xử lý" : "Sai loại robot") : "";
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
  function renderStatus(index, driving, working) {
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
    if (working) {
      const { kind } = goalTask(), who = shortName(sim.robot.spec.name), route = `đi ${moveCount()} ô, chi phí ${cost}`;
      if (!handles(goalTask())) text = `${name}: ${who} tới nơi nhưng không xử lý được ${lower(TASK_KINDS[kind].name)}, cần ${robotFor(kind)}`;
      else if (sim.pos >= end) text = `${name}: ${who} ${TASK_KINDS[kind].done}, ${route}`;
      else text = `${name}: ${who} ${TASK_KINDS[kind].doing}, ${Math.floor((sim.pos - driveEnd()) / jobLength() * 100)}%`;
    } else if (driving) {
      const done = Math.floor((sim.pos - searchLength()) / MOVE_UNITS + 1e-6);
      text = done >= moveCount() ? `${name}: tới nơi, đi ${moveCount()} ô, chi phí ${cost}` : `${name}: robot đi ${done}/${moveCount()} ô`;
    } else if (!path && sim.pos >= end) {
      text = sim.run.cutoff ? `${name}: hết limit mà chưa tới đích, hãy thử limit lớn hơn` : `${name}: không tìm được đường tới đích`;
    } else {
      text = `${name}: ${step.limit === undefined ? "" : `limit ${step.limit}, `}bước ${index + 1}/${steps.length}`;
    }
    if ($("sim-status").textContent === text) return;
    $("sim-status").textContent = text;
    range.setAttribute("aria-valuetext", text);
  }

  // ---- Events ----
  $("sim-goal").addEventListener("change", (e) => {
    const cell = goalCells[e.target.value];
    if (e.target.value !== "" && cell) changeProblem(() => { Object.assign(sim, { goal: cell, picked: true }); });
  });
  $("sim-kind").replaceChildren(...Object.entries(TASK_GROUPS).map(([key, { name, robot }]) =>
    el("optgroup", { label: `${name} (${shortName(ROBOT_SPECS[robot].name)})` }, ...Object.entries(TASK_KINDS).filter(([, { group }]) => group === key)
      .map(([kind, { name: title }]) => el("option", { value: kind, textContent: title })))));
  $("sim-kind").addEventListener("change", () => setPlacing("task"));
  $("sim-random").addEventListener("click", () => replaceTasks(sim.floor.randomTasks()));
  $("sim-clear").addEventListener("click", () => { if (world().tasks.length) replaceTasks([]); });
  document.querySelectorAll("[data-placing]").forEach((b) => b.addEventListener("click", () => {
    setPlacing(sim.placing === b.dataset.placing ? null : b.dataset.placing);
  }));
  $("sim-undo").addEventListener("click", () => restore(sim.undo));
  algorithmSelect.addEventListener("change", renderRunButton);
  $("sim-run").addEventListener("click", run);
  $("sim-compare-all").addEventListener("click", compareAll);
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
    if (!raycaster.ray.intersectPlane(ground, hit) || wallGap(hit.x, hit.z) < 0) return null; // nothing beyond the outer wall
    const cell = posToCell(hit.x, hit.z);
    return sim.floor.grid.inside.has(keyOf(cell)) ? cell : null;
  }
  let down = null;
  // While nothing is being placed, a click on a task sends the robot there
  const clickable = (cell) => (cell && (sim.placing || (taskAt(cell, world().tasks) && !sameCell(cell, sim.goal))) ? cell : null);
  canvas.addEventListener("pointermove", (e) => {
    if (!sim.floor || e.buttons) return;
    const cell = clickable(cellUnder(e));
    view.setHover(cell, !!cell && !whyNot(cell, sim.placing ?? "goal"));
    canvas.style.cursor = cell ? "pointer" : "grab";
  });
  canvas.addEventListener("pointerleave", () => view.setHover(null));
  canvas.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener("pointerup", (e) => {
    if (!sim.floor || !down || e.button !== 0 || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const under = cellUnder(e), cell = clickable(under);
    if (!sim.placing && sameCell(under, sim.goal)) sim.picked = true; // chosen by the page before, now by the user
    if (cell) placeAt(cell, sim.placing ?? "goal");
  });

  return {
    // Call leaveFloor before the floor object is switched to another storey
    enterFloor(floor) {
      sim.floor = floor;
      view.setFloor(floor);
      floor.group.add(view.group, handling.group);
      if (visited.has(floor.id)) restore(visited.get(floor.id));
      else selectRobot(floor.robots[0]);
    },
    leaveFloor() {
      if (!sim.floor) return;
      visited.set(sim.floor.id, snapshot());
      load(null);
      handling.hide(sim.robot);
      parkRobot();
      view.setHover(null);
      Object.assign(sim, { floor: null, robot: null, goal: null, runs: [], undo: null, placing: null });
    },
    // Calls onTasks with what there is to do right now
    reportTasks: () => { if (sim.floor) onTasks?.(world().tasks); },
    // [x, z] of the goal pin, or null
    goalPosition: () => (sim.goal ? posOf(sim.goal) : null),
    // true while cells and route of a search are being looked at
    showsSearch: () => !!sim.run && sim.pos < timelineEnd(),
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
      sim.floor?.showTasks(progress);
      if (!sim.playing) return;
      const s = searchLength(), searching = sim.pos < s, hurry = searching ? Math.max(1, s / (SEARCH_SECONDS * UNITS_PER_SECOND)) : 1;
      sim.pos = Math.min(sim.pos + dt * UNITS_PER_SECOND * sim.speed * hurry, searching ? s : Infinity, timelineEnd());
      if (sim.pos >= timelineEnd()) sim.playing = false;
      draw();
      if (sim.pos > driveEnd()) return; // handling.js turns the robot itself
      const turn = Math.atan2(Math.sin(yaw - sim.robot.group.rotation.y), Math.cos(yaw - sim.robot.group.rotation.y));
      if (sim.pos >= searchLength()) sim.robot.group.rotation.y += turn * (1 - Math.exp(-dt * 14 * Math.max(1, sim.speed)));
    },
  };
}
