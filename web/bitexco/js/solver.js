// The only file to change when the real algorithms are ready.
//
// solve(request) gets:
//   { algorithm: "BFS", limit: 12 | null, start: [r, c], goal: [r, c], grid, options }
//   grid.neighbors(cell, options) -> [["Up", [r, c]], ...] is the actions + result of the problem.
//   grid.cost(cell) -> step_cost of driving into that cell: 1, or more on rugs, ramps, wet floor...
//
// and resolves to:
//   { steps: [{ node: [r, c], frontier: [[r, c], ...], explored: [[r, c], ...], scores }, ...],
//     path: [[r, c], ...] from start to goal, or null when there is none,
//     cost: number or null }
//   One step = the state of the search right after `node` was expanded.
//   frontier: the cell that will be taken out next comes first (front of the queue, top of the stack, lowest f...).
//   scores: optional, { "r,c": { g, h, f }, ... } for the cells of this step. Leave out what the algorithm does not
//   use, for example { g } for UCS and { h } for GBFS. The panel shows whatever is there.

import { keyOf, sameCell } from "./grid.js";

// While true, the panel says that every algorithm shares the same made-up search.
export const IS_SAMPLE = true;

export const ALGORITHM_GROUPS = [
  {
    name: "Uninformed search",
    ready: true,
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
    ready: true,
    items: [
      ["GBFS", "Greedy Best-First Search"],
      ["A*", "A* Search"],
      ["RBFS", "Recursive Best-First Search"],
    ],
  },
  // These four do not answer "which way to the goal", so they need their own screens.
  { name: "Local search", ready: false, items: [["HC", "Hill Climbing"], ["SA", "Simulated Annealing"], ["LBS", "Local Beam Search"]] },
  { name: "Constraint satisfaction", ready: false, items: [["BT", "Backtracking"], ["FC", "Forward Checking"], ["AC-3", "Arc Consistency"]] },
  { name: "Complex environment", ready: false, items: [["ANDOR", "AND-OR Search"], ["Belief", "Belief-State Search"]] },
  { name: "Adversarial search", ready: false, items: [["Minimax", "Minimax"], ["Alpha-Beta", "Alpha-Beta Pruning"], ["Expectimax", "Expectimax"]] },
];

export async function solve(request) {
  return sampleSearch(request);
}

// Placeholder: spreads out from the start cell by cell so the panel has something to play.
function sampleSearch({ start, goal, grid, options, limit }) {
  const parent = new Map([[keyOf(start), null]]);
  const depth = new Map([[keyOf(start), 0]]);
  const frontier = [start], explored = [], steps = [];
  let found = false;
  while (frontier.length && !found) {
    const node = frontier.shift();
    explored.push(node);
    const d = depth.get(keyOf(node));
    if (limit === null || d < limit) {
      for (const [, next] of grid.neighbors(node, options)) {
        if (parent.has(keyOf(next))) continue;
        parent.set(keyOf(next), node);
        depth.set(keyOf(next), d + 1);
        frontier.push(next);
        if (sameCell(next, goal)) found = true;
      }
    }
    steps.push({ node, frontier: [...frontier], explored: [...explored] });
  }
  if (!found) return { steps, path: null, cost: null };
  const path = [];
  for (let cell = goal; cell; cell = parent.get(keyOf(cell))) path.unshift(cell);
  return { steps, path, cost: path.slice(1).reduce((sum, cell) => sum + grid.cost(cell), 0) };
}
