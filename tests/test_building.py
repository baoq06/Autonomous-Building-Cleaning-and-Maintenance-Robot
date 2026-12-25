"""Kiểm tra bản đồ.  Chạy:  .venv\\Scripts\\python -m unittest discover tests"""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))
from src.building import (DEVICES, DOORS, ELEVATORS, FLOORS, HEIGHT, PROPS, ROBOTS,  # noqa: E402
                          ROOMS, SHAFT, STAIRS, TASKS, WIDTH, WINDOWS, Building)


def reachable(b, start, access):
    seen, stack = {start}, [start]
    while stack:
        s = stack.pop()
        for a in b.actions(s, access):
            n = b.result(s, a)
            if n not in seen:
                seen.add(n)
                stack.append(n)
    return seen


class TestBuilding(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.b = Building()
        cls.full = reachable(cls.b, ROBOTS[0]["home"], True)
        cls.limited = reachable(cls.b, ROBOTS[0]["home"], False)

    def test_grid_size_and_closed_boundary(self):
        for floor in self.b.grid:
            self.assertEqual(len(floor), HEIGHT)
            self.assertTrue(all(len(row) == WIDTH for row in floor))
            self.assertEqual(set(floor[0]) | set(floor[-1]), {"#"})
            self.assertEqual({r[0] for r in floor} | {r[-1] for r in floor}, {"#"})

    def test_every_free_cell_is_reachable(self):
        free = {(f, x, y) for f in range(FLOORS) for y in range(HEIGHT) for x in range(WIDTH)
                if self.b.passable((f, x, y), True)}
        self.assertEqual(free - self.full, set())

    def test_restricted_cells_need_access(self):
        self.assertTrue(self.b.restricted)
        self.assertEqual(self.limited & self.b.restricted, set())
        # robot không có quyền vẫn tới được mọi nơi còn lại
        self.assertEqual(self.full - self.limited, self.b.restricted - self.b.blocked)

    def test_moves_are_reversible(self):
        back = dict(UP="DOWN", DOWN="UP", LEFT="RIGHT", RIGHT="LEFT", FLOOR_UP="FLOOR_DOWN", FLOOR_DOWN="FLOOR_UP")
        for s in self.full:
            for a in self.b.actions(s, True):
                n = self.b.result(s, a)
                self.assertIn(back[a], self.b.actions(n, True))
                self.assertGreaterEqual(self.b.step_cost(s, a), 1)

    def test_props_stand_on_free_floor_without_overlap(self):
        used = {}
        for p in PROPS:
            for x, y in self.b.cells(p):
                s = (p["floor"], x, y)
                self.assertIn(self.b.tile(s), ".~%", f"{p} nằm trên ô {self.b.tile(s)}")
                self.assertNotIn(s, used, f"{p} chồng lên {used.get(s)}")
                used[s] = p

    def test_doors_are_in_walls_and_not_blocked(self):
        for d in DOORS:
            for x, y in self.b.door_cells(d):
                sides = [(0, -1), (0, 1)] if d["dir"] == "h" else [(-1, 0), (1, 0)]
                for dx, dy in [(0, 0), *sides]:
                    self.assertTrue(self.b.passable((d["floor"], x + dx, y + dy), True), d)

    def test_windows_are_on_outer_walls(self):
        for w in WINDOWS:
            for x, y in self.b.door_cells(w):
                self.assertTrue(x in (0, WIDTH - 1) or y in (0, HEIGHT - 1), w)

    def test_tasks_can_be_done_by_some_robot(self):
        for t in TASKS:
            cells = set(self.b.task_cells(t))
            self.assertTrue(cells, t)
            self.assertTrue(all(self.b.room_at.get(c) == t["room"] for c in cells), t)
            able = [r for r in ROBOTS if t["skill"] in r["skills"]
                    and cells <= (self.full if r["access"] else self.limited)]
            self.assertTrue(able, t)

    def test_device_service_cells(self):
        for d in DEVICES:
            self.assertIn((d["floor"], *d["service"]), self.full, d)
            sx, sy = d["service"]
            self.assertEqual(abs(sx - d["x"]) + abs(sy - d["y"]), 1, d)

    def test_elevators_join_floors_and_stairs_do_not(self):
        for e in ELEVATORS:
            self.assertIn("FLOOR_UP", self.b.actions((0, e["x"], e["y"])))
            self.assertIn("FLOOR_DOWN", self.b.actions((1, e["x"], e["y"])))
        for x, y in self.b.cells(STAIRS) + self.b.cells(SHAFT):
            self.assertFalse(self.b.passable((0, x, y), True))

    def test_ids_are_unique(self):
        for group in (ROOMS, DEVICES, ROBOTS, TASKS):
            ids = [i["id"] for i in group]
            self.assertEqual(len(ids), len(set(ids)))


if __name__ == "__main__":
    unittest.main()
