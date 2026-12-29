"""Kiểm tra BFS, DFS, UCS, DLS, IDS.  Chạy:  .venv\\Scripts\\python -m unittest discover tests"""
import random
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))
from src.search import ALGORITHMS, Problem, compare, run  # noqa: E402

ROWS, COLS = 10, 14
MOVES = {"Up": (-1, 0), "Down": (1, 0), "Left": (0, -1), "Right": (0, 1)}
NAMES = ["BFS", "DFS", "UCS"]


def make_problem(start, goal, blocked=(), costs=None):
    """Tầng trống hình chữ nhật, thêm ô bị chặn và ô tốn chi phí."""
    cells = [(r, c) for r in range(ROWS) for c in range(COLS) if (r, c) not in blocked]
    moves = {(r, c): {a: (r + dr, c + dc) for a, (dr, dc) in MOVES.items() if (r + dr, c + dc) in cells}
             for r, c in cells}
    prices = {cell: (costs or {}).get(cell, 1) for cell in cells}
    problem = Problem(start, goal, lambda s: list(moves[s]), lambda s, a: moves[s][a], lambda s, a: prices[moves[s][a]])
    problem.moves, problem.costs = moves, prices  # để test đối chiếu
    return problem


def DLS(problem, limit):
    return run("DLS", problem, limit)


def IDS(problem):
    return run("IDS", problem)


def cheapest(problem, price):
    """Đáp án để so: lặp tới khi không ô nào rẻ hơn được nữa. None nếu không tới được đích."""
    best, changed = {problem.initial_state: 0}, True
    while changed:
        changed = False
        for cell in list(best):
            for child in problem.moves[cell].values():
                cost = best[cell] + price(child)
                if cost < best.get(child, float("inf")):
                    best[child] = cost
                    changed = True
    return best.get(problem.goal_condition)


class TestSearch(unittest.TestCase):
    def check(self, name, problem, result):
        steps, path = result["steps"], result["path"]
        # DFS đẩy ô vào stack mà không xem ô đã chờ sẵn hay chưa nên có ô trùng, BFS và UCS thì không
        if name != "DFS":
            nodes = [s["node"] for s in steps]
            self.assertEqual(len(nodes), len(set(nodes)), "xét một ô hai lần")
            for s in steps:
                self.assertFalse(set(s["frontier"]) & set(s["explored"]), "ô vừa ở frontier vừa ở explored")
            self.assertEqual(result["examined"], len(steps[-1]["explored"]))
        self.check_steps(problem, steps, path, unique=name != "DFS")
        self.check_path(problem, result)

    def check_steps(self, problem, steps, path, unique=True):
        for i, s in enumerate(steps):
            if unique:
                self.assertEqual(len(s["frontier"]), len(set(s["frontier"])), "frontier có ô trùng")
            self.assertNotIn(problem.goal_condition, s["explored"])
            if i + 1 < len(steps):
                self.assertEqual(steps[i + 1]["node"], s["frontier"][0], "ô đầu frontier phải được lấy ra ở bước sau")
        if path is None:
            self.assertEqual(steps[-1]["frontier"], [], "dừng khi frontier còn ô")

    def check_path(self, problem, result):
        path = result["path"]
        if path is None:
            self.assertIsNone(result["cost"])
            return
        self.assertEqual((path[0], path[-1]), (problem.initial_state, problem.goal_condition))
        self.assertEqual(len(path), len(set(path)))
        for a, b in zip(path, path[1:]):
            self.assertIn(b, problem.moves[a].values(), "đường đi bị đứt")
        self.assertEqual(result["cost"], sum(problem.costs[c] for c in path[1:]))

    def test_random_problems(self):
        """BFS ít ô nhất, UCS rẻ nhất, cả ba cùng tìm thấy hoặc cùng không."""
        rand = random.Random(7)
        cells = [(r, c) for r in range(ROWS) for c in range(COLS)]
        solved = unsolved = differ = 0
        for i in range(300):
            start, goal = rand.sample(cells, 2)
            blocked = {c for c in cells if c not in (start, goal) and rand.random() < 0.28}
            costs = {c: rand.choice([2, 3]) for c in cells if rand.random() < 0.4}
            problem = make_problem(start, goal, blocked, costs)
            fewest, least = cheapest(problem, lambda c: 1), cheapest(problem, problem.costs.get)
            with self.subTest(i=i):
                results = {name: run(name, problem) for name in NAMES}
                for name, result in results.items():
                    self.check(name, problem, result)
                    self.assertEqual(result["path"] is None, fewest is None)
                if fewest is None:
                    unsolved += 1
                    continue
                solved += 1
                self.assertEqual(len(results["BFS"]["path"]) - 1, fewest)
                self.assertEqual(results["UCS"]["cost"], least)
                differ += results["UCS"]["cost"] < results["BFS"]["cost"]
        self.assertTrue(min(solved, unsolved, differ) > 20, (solved, unsolved, differ))

    def test_random_limited_problems(self):
        """DLS tìm thấy khi và chỉ khi limit đủ xa, IDS cho đường ít ô như BFS."""
        rand = random.Random(11)
        cells = [(r, c) for r in range(ROWS) for c in range(COLS)]
        found = cut = closed = again = 0
        for i in range(80):
            start, goal = rand.sample(cells, 2)
            blocked = {c for c in cells if c not in (start, goal) and rand.random() < 0.3}
            problem = make_problem(start, goal, blocked, {c: 3 for c in cells if rand.random() < 0.2})
            fewest = cheapest(problem, lambda c: 1)
            for limit in (0, 3, 8, 15, 140) + ((fewest - 1, fewest) if fewest else ()):
                with self.subTest(i=i, limit=limit):
                    result = DLS(problem, limit)
                    self.check_steps(problem, result["steps"], result["path"])
                    self.check_path(problem, result)
                    self.assertEqual(result["path"] is not None, fewest is not None and fewest <= limit)
                    if result["path"]:
                        found += 1
                        self.assertLessEqual(len(result["path"]) - 1, limit)
                    elif fewest is not None:
                        cut += 1
                        self.assertTrue(result["cutoff"], "có đường mà lại kết luận là không có")
                    elif limit == 140:
                        self.assertFalse(result["cutoff"], "limit đã quá đủ mà vẫn báo còn ô bị chặn")
                    nodes = [s["node"] for s in result["steps"]]
                    again += len(nodes) > len(set(nodes))
            with self.subTest(i=i):
                result = IDS(problem)
                self.check_path(problem, result)
                self.assertEqual(len(result["path"]) - 1 if result["path"] else None, fewest)
                limits = sorted({s["limit"] for s in result["steps"]})
                self.assertEqual(limits, list(range(len(limits))))
                rounds = [[s for s in result["steps"] if s["limit"] == limit] for limit in limits]
                for steps in rounds:
                    self.check_steps(problem, steps, result["path"] if steps is rounds[-1] else None)
                self.assertEqual(result["examined"], len(result["steps"]) - (result["path"] is not None))
                closed += fewest is None
        self.assertTrue(min(found, cut, closed, again) > 10, (found, cut, closed, again))

    def test_compare_measures_the_same_runs(self):
        """So sánh phải cho đúng kết quả của từng thuật toán khi chạy riêng, và các số đo phải khớp với các bước."""
        rand = random.Random(3)
        cells = [(r, c) for r in range(ROWS) for c in range(COLS)]
        for i in range(25):
            start, goal = rand.sample(cells, 2)
            blocked = {c for c in cells if c not in (start, goal) and rand.random() < 0.28}
            problem = make_problem(start, goal, blocked, {c: rand.choice([2, 3]) for c in cells if rand.random() < 0.3})
            results = compare(problem, 15)
            self.assertEqual([r["algorithm"] for r in results], list(ALGORITHMS))
            for r in results:
                name = r["algorithm"]
                with self.subTest(i=i, name=name):
                    alone = run(name, problem, 15 if name == "DLS" else None)
                    self.assertEqual({key: r[key] for key in alone}, alone)
                    self.assertEqual(r["max_frontier"], max(len(s["frontier"]) for s in r["steps"]))
                    self.assertLessEqual(r["distinct"], r["examined"])
                    if name in ("BFS", "UCS"):
                        self.assertEqual(r["distinct"], r["examined"])
                    self.assertGreater(r["time_ms"], 0)
                    # mỗi ô đã xét sinh ra một con cho mỗi hành động, trừ BFS và DLS, IDS dừng giữa chừng khi gặp đích
                    children = sum(len(problem.moves[s["node"]]) for s in r["steps"] if s["node"] != goal)
                    if name in ("DFS", "UCS"):
                        self.assertEqual(r["generated"], children)
                    else:
                        self.assertLessEqual(r["generated"], children)

    def test_dls_comes_back_to_a_cell_by_a_shorter_way(self):
        """DLS vòng lên trước, tới (1, 1) ở độ sâu 3 là hết limit; đi thẳng thì tới đó ở độ sâu 1 và còn đi tiếp được."""
        cells = [(0, 0), (0, 1), (1, 0), (1, 1), (1, 2), (1, 3)]
        problem = make_problem((1, 0), (1, 3), {(r, c) for r in range(ROWS) for c in range(COLS)} - set(cells))
        result = DLS(problem, 3)
        self.assertEqual(result["path"], [(1, 0), (1, 1), (1, 2), (1, 3)])
        self.assertEqual([s["node"] for s in result["steps"]].count((1, 1)), 2)
        self.assertEqual(result["steps"][0]["scores"]["1,1"], {"d": 1})

    def test_ucs_goes_around_two_puddles(self):
        problem = make_problem((4, 3), (4, 7), costs={(4, 4): 3, (4, 5): 3})
        bfs, ucs = run("BFS", problem), run("UCS", problem)
        self.assertEqual((len(bfs["path"]) - 1, bfs["cost"]), (4, 8))
        self.assertEqual((len(ucs["path"]) - 1, ucs["cost"]), (6, 6))
        self.assertEqual(ucs["steps"][0]["scores"]["4,4"], {"g": 3})

    def test_dfs_takes_the_last_action_first(self):
        """Stack lấy ra ô đẩy vào sau cùng, nên hành động cuối (Right) được đi trước như kết quả chạy trong notebook."""
        steps = run("DFS", make_problem((4, 6), (9, 6)))["steps"]
        self.assertEqual([s["node"] for s in steps[:4]], [(4, 6), (4, 7), (4, 8), (4, 9)])

    def test_dls_tries_the_first_action_first(self):
        steps = DLS(make_problem((4, 6), (9, 6)), 3)["steps"]
        self.assertEqual([s["node"] for s in steps[:4]], [(4, 6), (3, 6), (2, 6), (1, 6)])

    def test_neighbour_and_enclosed_goal(self):
        for name in NAMES:
            with self.subTest(name=name):
                beside = make_problem((4, 6), (3, 6))
                result = run(name, beside)
                self.check(name, beside, result)
                if name != "DFS":  # DFS chỉ nhận ra đích khi lấy ra nên có thể đi vòng dù đích sát bên
                    self.assertEqual(result["path"], [(4, 6), (3, 6)])
                closed = make_problem((6, 6), (2, 6), blocked={(1, 6), (3, 6), (2, 5), (2, 7)})
                self.assertIsNone(run(name, closed)["path"])


if __name__ == "__main__":
    unittest.main()
