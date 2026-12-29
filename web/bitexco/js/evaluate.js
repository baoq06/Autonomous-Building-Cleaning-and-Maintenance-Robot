// What the comparison says about the algorithms. Every sentence is worked out from the numbers that src/search/compare.py
// measured on this very problem, except GUARANTEES: those hold for every problem and are checked by tests/test_search.py.

const GUARANTEES = {
  BFS: "Luôn cho đường ít ô nhất, nhưng không nhìn chi phí.",
  DFS: "Không đảm bảo đường ngắn hay rẻ.",
  UCS: "Luôn cho đường rẻ nhất.",
  DLS: "Không đảm bảo đường ngắn hay rẻ, và không thấy đích nếu limit nhỏ.",
  IDS: "Luôn cho đường ít ô nhất, nhưng không nhìn chi phí.",
};
const CHEAPEST_FOR_SURE = "UCS";
const IDS_MAX_DEPTH = 50; // max_depth in src/search/ids.py

export const count = (value) => value.toLocaleString("vi-VN");
export const moves = (run) => (run.path ? run.path.length - 1 : null);
const lowest = (runs, value) => runs.reduce((best, run) => (value(run) < value(best) ? run : best));
const ratio = (a, b) => count(Math.round(a / b * (a / b < 10 ? 10 : 1)) / (a / b < 10 ? 10 : 1));

// Lower is better in all of them. An algorithm that did not get to the goal cannot be the best at anything.
export const METRICS = [
  { id: "moves", name: "Số ô phải đi", value: moves },
  { id: "cost", name: "Chi phí đường đi", value: (run) => run.cost },
  { id: "examined", name: "Lượt xét ô", value: (run) => run.examined },
  { id: "generated", name: "Node sinh ra", value: (run) => run.generated },
  { id: "frontier", name: "Frontier lớn nhất", value: (run) => run.max_frontier },
  { id: "time", name: "Thời gian chạy (ms)", value: (run) => run.time_ms, text: (ms) => ms.toLocaleString("vi-VN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) },
];
export const metricText = (metric, run) => (metric.value(run) === null ? null : (metric.text ?? count)(metric.value(run)));

export function bestValue(metric, runs) {
  const values = runs.filter((run) => run.path).map(metric.value);
  return values.length ? Math.min(...values) : null;
}

function aboutPath(run, runs) {
  const found = runs.filter((other) => other.path);
  if (!run.path) {
    if (run.cutoff && found.length) {
      const fewest = Math.min(...found.map(moves));
      return `Không tới đích vì hết limit ${run.limit}: đích cách ít nhất ${fewest} ô, nên cần limit từ ${fewest}.`;
    }
    if (run.cutoff) return `Dừng vì hết limit ${run.limit}, nên chưa kết luận được là không có đường.`;
    if (run.algorithm === "IDS" && run.steps.at(-1).limit === IDS_MAX_DEPTH) return `Đã thử tới limit ${IDS_MAX_DEPTH} mà chưa tới đích.`;
    return "Đã xét hết các ô tới được mà không gặp đích, nên chắc chắn không có đường.";
  }
  const longer = moves(run) - Math.min(...found.map(moves)), dearer = run.cost - Math.min(...found.map((other) => other.cost));
  if (!longer && !dearer) return "Đường vừa ít ô nhất vừa rẻ nhất.";
  if (!longer) return `Đường ít ô nhất, nhưng tốn hơn đường rẻ nhất ${dearer}.`;
  if (!dearer) return `Đường rẻ nhất, dù dài hơn đường ngắn nhất ${longer} ô.`;
  return `Đường dài hơn đường ngắn nhất ${longer} ô và tốn hơn đường rẻ nhất ${dearer}.`;
}

function aboutEffort(run, reachable) {
  const again = run.examined - run.distinct;
  if (run.algorithm === "IDS") {
    const last = run.steps.at(-1).limit;
    return last ? `Chạy lại từ đầu ${last + 1} lần (limit 0 đến ${last}), xét ${count(run.examined)} lượt trên ${count(run.distinct)} ô khác nhau.` : "";
  }
  return `Xét ${count(run.distinct)} trên ${count(reachable)} ô tới được${again ? `, trong đó ${count(again)} lượt là xét lại ô cũ` : ""}.`;
}

// Sentences about one algorithm. reachable: how many cells the robot can get to on this floor, without the goal
export const remarks = (run, runs, reachable) => [aboutPath(run, runs), aboutEffort(run, reachable), GUARANTEES[run.algorithm]].filter(Boolean);

// The algorithm for this problem: the cheapest route, and among those the one that examined the fewest cells
export function conclusion(runs) {
  const found = runs.filter((run) => run.path);
  if (!found.length) return { pick: null, text: "Không thuật toán nào tới được đích." };
  const cost = Math.min(...found.map((run) => run.cost)), cheapest = found.filter((run) => run.cost === cost);
  const fewest = Math.min(...cheapest.map((run) => run.examined)), equal = cheapest.filter((run) => run.examined === fewest);
  const sure = runs.find((run) => run.algorithm === CHEAPEST_FOR_SURE), pick = equal.includes(sure) ? sure : equal[0];
  const text = [cheapest.length === 1
    ? `Chỉ ${pick.algorithm} tìm được đường rẻ nhất (chi phí ${cost}, ${moves(pick)} ô), sau khi xét ${count(fewest)} lượt.`
    : `${cheapest.length} thuật toán cùng ra đường rẻ nhất (chi phí ${cost}), trong đó ${equal.map((run) => run.algorithm).join(", ")} xét ít nhất: ${count(fewest)} lượt.`];

  if (sure && pick !== sure) text.push(`Sang đề khác thì chỉ ${CHEAPEST_FOR_SURE} luôn cho đường rẻ nhất; ở đây ${CHEAPEST_FOR_SURE} xét ${count(sure.examined)} lượt.`);

  const least = lowest(found, (run) => run.examined), most = lowest(found, (run) => -run.examined);
  if (most.examined >= 2 * least.examined && least.examined) {
    text.push(`Tốn công nhất là ${most.algorithm}: ${count(most.examined)} lượt xét, gấp ${ratio(most.examined, least.examined)} lần ${least.algorithm}.`);
  }
  return { pick, text: text.join(" ") };
}
