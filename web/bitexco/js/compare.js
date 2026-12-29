// The comparison dialog: one map per algorithm with what it says about this problem (evaluate.js), a chart per measure
// and a table with every number. The numbers come from src/search/compare.py.

import { $, el, svg } from "./dom.js";
import { bestValue, conclusion, METRICS, metricText, remarks } from "./evaluate.js";
import { GRID_H, GRID_W, keyOf } from "./grid.js";
import { ALGORITHM_GROUPS } from "./solver.js";

const FULL_NAME = new Map(ALGORITHM_GROUPS.flatMap(({ items }) => items));
const NO_PATH = "không tới đích";

// How often a cell was examined, in steps because IDS comes back dozens of times
const VISIT_STEPS = [[1, "1 lần"], [5, "2–5"], [20, "6–20"], [Infinity, "trên 20"]];
const visitClass = (n) => `v${VISIT_STEPS.findIndex(([most]) => n <= most)}`;

function visitsOf({ steps, path }) {
  const visits = new Map(), goal = path && keyOf(path.at(-1));
  for (const { node } of steps) {
    const key = keyOf(node);
    if (key !== goal) visits.set(key, (visits.get(key) ?? 0) + 1);
  }
  return visits;
}

// The floor from above, one square per cell
function map(run, { grid, options, start, goal }) {
  const SIZE = 10, middle = (i) => i * SIZE + SIZE / 2, visits = visitsOf(run);
  const picture = svg("svg", { viewBox: `0 0 ${GRID_W * SIZE} ${GRID_H * SIZE}`, class: "cmp-map", role: "img", "aria-label": `Ô mà ${run.name} đã xét và đường đi` });
  for (const cell of grid.cells) {
    const [r, c] = cell, n = visits.get(keyOf(cell)), open = n || grid.passable(cell, options);
    const square = svg("rect", { x: c * SIZE + 0.5, y: r * SIZE + 0.5, width: SIZE - 1, height: SIZE - 1, rx: 1.5, class: n ? visitClass(n) : open ? "free" : "wall" });
    square.dataset.about = `Ô (${r}, ${c}): ${n ? `xét ${n} lần` : open ? "chưa xét" : "không đi được"}, chi phí ${grid.cost(cell)}`;
    if (!open) square.dataset.about = `Ô (${r}, ${c}): không đi được`;
    picture.append(square);
  }
  if (run.path) {
    const points = run.path.map(([r, c]) => `${middle(c)},${middle(r)}`).join(" ");
    picture.append(svg("polyline", { points, class: "route-edge" }), svg("polyline", { points, class: "route" }));
  }
  picture.append(
    svg("circle", { cx: middle(start[1]), cy: middle(start[0]), r: 3.6, class: "start" }),
    svg("circle", { cx: middle(goal[1]), cy: middle(goal[0]), r: 3.4, class: "goal" }),
  );
  return picture;
}

function card(run, problem, isPick, onReplay) {
  return el("article", { className: `cmp-card${isPick ? " pick" : ""}` },
    el("h3", {}, run.name, ...(isPick ? [el("span", { className: "cmp-badge", textContent: "Nên chọn" })] : [])),
    el("p", { className: "cmp-full", textContent: FULL_NAME.get(run.algorithm) ?? "" }),
    map(run, problem),
    ...remarks(run, problem.runs, problem.reachable).map((text) => el("p", { textContent: text })),
    el("button", { type: "button", className: "cmp-replay", textContent: "Xem từng bước", onclick: () => onReplay(run) }));
}

function chart(metric, runs) {
  const most = Math.max(...runs.map((run) => metric.value(run) ?? 0)) || 1, best = bestValue(metric, runs);
  return el("figure", { className: "cmp-chart" }, el("figcaption", { textContent: metric.name }),
    ...runs.map((run) => {
      const value = metric.value(run), text = metricText(metric, run);
      const isBest = !!run.path && value === best;
      const row = el("div", { className: `cmp-bar${isBest ? " best" : ""}` },
        el("span", { className: "cmp-bar-name", textContent: run.algorithm }),
        el("span", { className: "cmp-bar-track" }, el("i"), el("b", { textContent: text ?? NO_PATH })));
      row.style.setProperty("--part", (value ?? 0) / most);
      row.dataset.about = `${run.name}: ${text ?? NO_PATH}${text && !run.path ? `, ${NO_PATH}` : ""}`;
      return row;
    }));
}

function table(runs) {
  return el("table", {}, el("caption", { textContent: "Số đo" }),
    el("thead", {}, el("tr", {}, ...["Thuật toán", ...METRICS.map((metric) => metric.name)].map((textContent) => el("th", { scope: "col", textContent })))),
    el("tbody", {}, ...runs.map((run) => el("tr", {}, el("th", { scope: "row", textContent: run.name }),
      ...METRICS.map((metric) => el("td", {
        textContent: metricText(metric, run) ?? "–", className: run.path && metric.value(run) === bestValue(metric, runs) ? "best" : "",
      }))))));
}

// onReplay(run): the user wants to watch this run; onLimit(limit): compare again with this limit for DLS
export function createComparison({ onReplay, onLimit }) {
  const dialog = $("compare"), body = $("cmp-body"), limit = $("cmp-limit"), tip = $("cmp-tip");

  $("cmp-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); }); // beside the box
  limit.addEventListener("change", () => onLimit(Math.max(0, Math.round(Number(limit.value) || 0))));
  $("cmp-legend").append(...VISIT_STEPS.map(([, text], i) => el("span", { className: `cmp-key v${i}`, textContent: text })));

  // One tooltip for all the charts and maps
  body.addEventListener("pointermove", (e) => {
    const about = e.target.closest?.("[data-about]")?.dataset.about;
    tip.hidden = !about;
    if (!about) return;
    tip.textContent = about;
    const box = dialog.getBoundingClientRect(), left = e.clientX - box.left + 14;
    tip.style.left = `${Math.min(left, box.width - tip.offsetWidth - 10)}px`;
    tip.style.top = `${e.clientY - box.top + 16}px`;
  });
  body.addEventListener("pointerleave", () => { tip.hidden = true; });

  return {
    // problem: { title, runs, grid, options, start, goal, reachable, limit, robotColor }
    show(problem) {
      const { pick, text } = conclusion(problem.runs);
      $("cmp-title").textContent = `So sánh ${problem.runs.length} thuật toán`;
      $("cmp-problem").textContent = problem.title;
      limit.value = problem.limit;
      dialog.style.setProperty("--robot", problem.robotColor);
      $("cmp-conclusion").textContent = text;
      $("cmp-cards").replaceChildren(...problem.runs.map((run) => card(run, problem, run === pick, (chosen) => { dialog.close(); onReplay(chosen); })));
      $("cmp-charts").replaceChildren(...METRICS.map((metric) => chart(metric, problem.runs)));
      $("cmp-table").replaceChildren(table(problem.runs));
      tip.hidden = true;
      if (dialog.open) return;
      dialog.showModal();
      body.scrollTop = 0;
    },
    setBusy: (busy) => body.classList.toggle("busy", busy),
    say(message) { if (dialog.open) $("cmp-conclusion").textContent = message; },
  };
}
