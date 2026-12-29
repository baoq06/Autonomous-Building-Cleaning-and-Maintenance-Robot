// Asks the server for a route. The search algorithms themselves are written in Python, one file each in src/search.
//
// solve(request) gets, with start and goal two different cells:
//   { algorithm: "BFS", limit: 12 for DLS or null, start: [r, c], goal: [r, c], grid, options }
//   grid.neighbors(cell, options) -> [["Up", [r, c]], ...] is the actions + result of the problem.
//   grid.cost(cell) -> step_cost of driving into that cell: 1, or more on rugs, ramps, wet floor...
//
// and resolves to { steps, path, cost } as described in src/search/runner.py.
//
// compare(request) runs all of them on one problem; the limit is for DLS. Resolves to a list as described in src/search/compare.py.

import { sameCell } from "./grid.js";

export const ALGORITHM_GROUPS = [
  {
    name: "Uninformed search",
    items: [
      ["BFS", "Breadth-First Search"],
      ["DFS", "Depth-First Search"],
      ["UCS", "Uniform Cost Search"],
      ["DLS", "Depth-Limited Search"],
      ["IDS", "Iterative Deepening Search"],
    ],
  },
  {
    name: "Informed search",
    items: [
      ["GBFS", "Greedy Best-First Search"],
      ["A*", "A* Search"],
      ["RBFS", "Recursive Best-First Search"],
    ],
  },
  // These four do not answer "which way to the goal", so they need their own screens.
  { name: "Local search", items: [["HC", "Hill Climbing"], ["SA", "Simulated Annealing"], ["LBS", "Local Beam Search"]] },
  { name: "Constraint satisfaction", items: [["BT", "Backtracking"], ["FC", "Forward Checking"], ["AC-3", "Arc Consistency"]] },
  { name: "Complex environment", items: [["ANDOR", "AND-OR Search"], ["Belief", "Belief-State Search"]] },
  { name: "Adversarial search", items: [["Minimax", "Minimax"], ["Alpha-Beta", "Alpha-Beta Pruning"], ["Expectimax", "Expectimax"]] },
];

// The algorithms in ALGORITHMS of src/search/runner.py; the panel offers only these
const READY = new Set(["BFS", "DFS", "UCS", "DLS", "IDS"]);
export const isReady = (algorithm) => READY.has(algorithm);
export const readyCount = READY.size;

export const solve = ({ algorithm, ...problem }) => ask("/api/solve", problem, { algorithm });
export const compare = (problem) => ask("/api/compare", problem);

async function ask(address, { limit, start, goal, grid, options }, extra = {}) {
  // The start counts even where nobody could drive to
  const cells = grid.cells.filter((cell) => sameCell(cell, start) || grid.passable(cell, options))
    .map((cell) => ({ cell, cost: grid.cost(cell), moves: Object.fromEntries(grid.neighbors(cell, options)) }));
  let response;
  try {
    response = await fetch(address, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...extra, limit, start, goal, cells }),
    });
  } catch {
    throw new Error("không kết nối được server, hãy mở lại chay_web.bat");
  }
  if (response.status === 404 || response.status === 405) throw new Error("server đang chạy bản cũ, hãy tắt rồi mở lại chay_web.bat");
  if (!response.ok) {
    const { detail } = await response.json().catch(() => ({}));
    throw new Error(typeof detail === "string" ? detail : `server báo lỗi ${response.status}`);
  }
  return response.json();
}
