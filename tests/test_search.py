"""Kiểm tra BFS, DFS, UCS.  Chạy:  .venv\\Scripts\\python -m unittest discover tests"""
import random
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))
from src.search import ALGORITHMS, Problem  # noqa: E402

ROWS, COLS = 10, 14
MOVES = {"Up": (-1, 0), "Down": (1, 0), "Left": (0, -1), "Right": (0, 1)}
NAMES = ["BFS", "DFS", "UCS"]


def make_problem(start, goal, blocked=(), costs=None):
    """Tầng trống hình chữ nhật, thêm ô bị chặn và ô tốn chi phí."""
    cells = [(r, c) for r in range(ROWS) for c in range(COLS) if (r, c) not in blocked]
    moves = {(r, c): {a: (r + dr, c + dc) for a, (dr, dc) in MOVES.items() if (r + dr, c + dc) in cells}
             for r, c in cells}
    return Problem(start, goal, moves, {cell: (costs or {}).get(cell, 1) for cell in cells})


def cheapest(problem, price):
    """Đáp án để so: lặp tới khi không ô nào rẻ hơn được nữa. None nếu không tới được đích."""
    best, changed = {problem.initial: 0}, True
    while changed:
        changed = False
        for cell in list(best):
            for child in problem.moves[cell].values():
                cost = best[cell] + price(child)
                if cost < best.get(child, float("inf")):
                    best[child] = cost
                    changed = True
    return best.get(problem.goal)


class TestSearch(unittest.TestCase):
    def check(self, problem, result):
        steps, path = result["steps"], result["path"]
        nodes = [s["node"] for s in steps]
        self.assertEqual(len(nodes), len(set(nodes)), "xét một ô hai lần")
        for i, s in enumerate(steps):
            self.assertEqual(len(s["frontier"]), len(set(s["frontier"])), "frontier có ô trùng")
            self.assertFalse(set(s["frontier"]) & set(s["explored"]), "ô vừa ở frontier vừa ở explored")
            self.assertNotIn(problem.goal, s["explored"])
            if i + 1 < len(steps):
                self.assertEqual(nodes[i + 1], s["frontier"][0], "ô đầu frontier phải được lấy ra ở bước sau")
        if path is None:
            self.assertIsNone(result["cost"])
            self.assertEqual(steps[-1]["frontier"], [], "dừng khi frontier còn ô")
            return
        self.assertEqual((path[0], path[-1]), (problem.initial, problem.goal))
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
                results = {name: ALGORITHMS[name](problem) for name in NAMES}
                for result in results.values():
                    self.check(problem, result)
                    self.assertEqual(result["path"] is None, fewest is None)
                if fewest is None:
                    unsolved += 1
                    continue
                solved += 1
                self.assertEqual(len(results["BFS"]["path"]) - 1, fewest)
                self.assertEqual(results["UCS"]["cost"], least)
                differ += results["UCS"]["cost"] < results["BFS"]["cost"]
        self.assertTrue(min(solved, unsolved, differ) > 20, (solved, unsolved, differ))

    def test_ucs_goes_around_two_puddles(self):
        problem = make_problem((4, 3), (4, 7), costs={(4, 4): 3, (4, 5): 3})
        bfs, ucs = ALGORITHMS["BFS"](problem), ALGORITHMS["UCS"](problem)
        self.assertEqual((len(bfs["path"]) - 1, bfs["cost"]), (4, 8))
        self.assertEqual((len(ucs["path"]) - 1, ucs["cost"]), (6, 6))
        self.assertEqual(ucs["steps"][0]["scores"]["4,4"], {"g": 3})

    def test_dfs_tries_up_first(self):
        steps = ALGORITHMS["DFS"](make_problem((4, 6), (9, 6)))["steps"]
        self.assertEqual([s["node"] for s in steps[:5]], [(4, 6), (3, 6), (2, 6), (1, 6), (0, 6)])

    def test_neighbour_and_enclosed_goal(self):
        for name in NAMES:
            with self.subTest(name=name):
                self.assertEqual(ALGORITHMS[name](make_problem((4, 6), (3, 6)))["path"], [(4, 6), (3, 6)])
                closed = make_problem((6, 6), (2, 6), blocked={(1, 6), (3, 6), (2, 5), (2, 7)})
                self.assertIsNone(ALGORITHMS[name](closed)["path"])


if __name__ == "__main__":
    unittest.main()
