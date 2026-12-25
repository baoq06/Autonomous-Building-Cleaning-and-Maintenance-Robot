"""Bản đồ tòa nhà 2 tầng: nguồn dữ liệu duy nhất cho cả thuật toán lẫn mô hình 3D.

Trạng thái của robot là (floor, x, y): tầng, cột (trái -> phải), hàng (bắc -> nam).
Muốn sửa tòa nhà thì sửa các danh sách ROOMS, DOORS, PROPS... bên dưới, web tự vẽ lại.

Chạy trực tiếp file này để in bản đồ ra màn hình:  python src/building.py
"""

WIDTH, HEIGHT, FLOORS = 40, 28, 2

# ---------------------------------------------------------------- các loại ô
# ký hiệu: (tên, chi phí đi vào ô); chi phí None là robot không đi được
TILES = {
    "#": ("Tường", None),
    "H": ("Hộp kỹ thuật", None),
    "S": ("Cầu thang (chỉ người đi)", None),
    ".": ("Sàn thường", 1),
    "~": ("Thảm", 2),
    "%": ("Khu vực đông người", 3),
    "+": ("Cửa", 1),
    "C": ("Trạm sạc", 1),
    "E": ("Thang máy", 1),
}
ELEVATOR_COST = 5  # chi phí một lần đổi tầng bằng thang máy

# ---------------------------------------------------------------- các phòng
# x, y, w, h là phần sàn bên trong, chưa tính tường
ROOMS = [
    # tầng 1
    dict(id="F1-HL", floor=0, name="Hành lang tầng 1", kind="corridor", x=1, y=12, w=38, h=4),
    dict(id="A101", floor=0, name="Phòng học A101", kind="classroom", x=1, y=1, w=12, h=10),
    dict(id="A102", floor=0, name="Phòng học A102", kind="classroom", x=14, y=1, w=12, h=10),
    dict(id="A103", floor=0, name="Văn phòng", kind="office", x=27, y=1, w=12, h=10, tile="~"),
    dict(id="SAC", floor=0, name="Trạm robot", kind="station", x=1, y=17, w=10, h=10),
    dict(id="KHO", floor=0, name="Kho dụng cụ", kind="storage", x=12, y=24, w=8, h=3),
    dict(id="SANH", floor=0, name="Sảnh chính", kind="lobby", x=21, y=17, w=9, h=10),
    dict(id="A104", floor=0, name="Phòng họp", kind="meeting", x=31, y=17, w=8, h=10, tile="~"),
    # tầng 2
    dict(id="F2-HL", floor=1, name="Hành lang tầng 2", kind="corridor", x=1, y=12, w=38, h=4),
    dict(id="B201", floor=1, name="Thư viện", kind="library", x=1, y=1, w=19, h=10, tile="~"),
    dict(id="B202", floor=1, name="Phòng thí nghiệm", kind="lab", x=21, y=1, w=18, h=10),
    dict(id="B203", floor=1, name="Phòng máy chủ", kind="server", x=1, y=17, w=10, h=10, restricted=True),
    dict(id="B204", floor=1, name="Phòng điện", kind="utility", x=12, y=24, w=8, h=3, restricted=True),
    dict(id="TUHOC", floor=1, name="Khu tự học", kind="study", x=21, y=17, w=9, h=10),
    dict(id="B205", floor=1, name="Văn phòng khoa", kind="office", x=31, y=17, w=8, h=10, tile="~"),
]

# cửa: ô đầu tiên và số ô; dir="h" là cửa nằm trên tường ngang, "v" là tường dọc
# kind="open" là lối đi rộng không có cánh cửa
DOORS = [
    dict(floor=0, x=10, y=11, len=2, dir="h", kind="door", room="A101"),
    dict(floor=0, x=23, y=11, len=2, dir="h", kind="door", room="A102"),
    dict(floor=0, x=28, y=11, len=2, dir="h", kind="door", room="A103"),
    dict(floor=0, x=5, y=16, len=2, dir="h", kind="door", room="SAC"),
    dict(floor=0, x=11, y=24, len=2, dir="v", kind="door", room="KHO"),
    dict(floor=0, x=22, y=16, len=7, dir="h", kind="open", room="SANH"),
    dict(floor=0, x=32, y=16, len=2, dir="h", kind="door", room="A104"),
    dict(floor=1, x=9, y=11, len=2, dir="h", kind="door", room="B201"),
    dict(floor=1, x=26, y=11, len=2, dir="h", kind="door", room="B202"),
    dict(floor=1, x=35, y=11, len=2, dir="h", kind="door", room="B202"),
    dict(floor=1, x=5, y=16, len=2, dir="h", kind="door", room="B203"),
    dict(floor=1, x=20, y=24, len=2, dir="v", kind="door", room="B204"),
    dict(floor=1, x=22, y=16, len=7, dir="h", kind="open", room="TUHOC"),
    dict(floor=1, x=32, y=16, len=2, dir="h", kind="door", room="B205"),
]

# thang máy và cầu thang nằm cùng vị trí ở cả hai tầng
ELEVATORS = [
    dict(id="E1", name="Thang máy E1", x=12, y=17, w=2, h=2),
    dict(id="E2", name="Thang máy E2", x=37, y=17, w=2, h=2),
]
STAIRS = dict(x=15, y=17, w=5, h=6)
SHAFT = dict(x=12, y=20, w=2, h=3)  # hộp kỹ thuật sau thang máy E1

# khu vực đông người: đi qua tốn thêm chi phí
CROWDED = [dict(floor=0, x=21, y=12, w=9, h=4)]

# cửa sổ và cửa chính trên tường ngoài (chỉ để vẽ, vẫn là tường)
WINDOWS = [
    dict(floor=0, x=2, y=0, len=3, dir="h"), dict(floor=0, x=9, y=0, len=3, dir="h"),
    dict(floor=0, x=15, y=0, len=3, dir="h"), dict(floor=0, x=22, y=0, len=3, dir="h"),
    dict(floor=0, x=28, y=0, len=4, dir="h"), dict(floor=0, x=34, y=0, len=4, dir="h"),
    dict(floor=0, x=39, y=21, len=4, dir="v"), dict(floor=0, x=39, y=12, len=4, dir="v"),
    dict(floor=0, x=22, y=27, len=7, dir="h", entrance=True),
    dict(floor=0, x=33, y=27, len=4, dir="h"),
    dict(floor=1, x=2, y=0, len=5, dir="h"), dict(floor=1, x=8, y=0, len=5, dir="h"),
    dict(floor=1, x=14, y=0, len=5, dir="h"), dict(floor=1, x=22, y=0, len=5, dir="h"),
    dict(floor=1, x=28, y=0, len=5, dir="h"),
    dict(floor=1, x=0, y=12, len=4, dir="v"), dict(floor=1, x=39, y=12, len=4, dir="v"),
    dict(floor=1, x=22, y=27, len=7, dir="h"), dict(floor=1, x=33, y=27, len=4, dir="h"),
    dict(floor=1, x=39, y=21, len=4, dir="v"),
]


# ---------------------------------------------------------------- đồ vật
def prop(floor, kind, x, y, w, h, face="s"):
    """Đồ vật chiếm w x h ô, robot không đi qua được; face là hướng mặt trước (n, s, e, w)."""
    return dict(floor=floor, kind=kind, x=x, y=y, w=w, h=h, face=face)


def classroom(floor, x0):
    """Bộ bàn ghế của một phòng học rộng 12 x 10 bắt đầu từ cột x0."""
    desks = [prop(floor, "student_desk", x0 + dx, y, 2, 2, "n") for y in (4, 7) for dx in (0, 3, 6, 9)]
    return desks + [prop(floor, "teacher_desk", x0 + 4, 2, 3, 1), prop(floor, "plant", x0 + 11, 1, 1, 1)]


PROPS = [
    # ---- tầng 1
    *classroom(0, 1),
    *classroom(0, 14),
    *[prop(0, "workstation", x, y, 2, 2, "n") for x in (28, 32) for y in (2, 6)],
    prop(0, "sofa", 38, 3, 1, 3, "w"), prop(0, "coffee_table", 36, 4, 1, 1),
    prop(0, "printer", 38, 9, 1, 1, "w"), prop(0, "cabinet", 33, 10, 4, 1, "n"),
    prop(0, "plant", 38, 1, 1, 1),
    prop(0, "workbench", 5, 26, 4, 1, "n"), prop(0, "tool_shelf", 10, 19, 1, 3, "w"),
    prop(0, "water_tank", 10, 17, 1, 1),
    prop(0, "tool_shelf", 13, 26, 4, 1, "n"), prop(0, "boxes", 18, 26, 2, 1, "n"),
    prop(0, "reception", 23, 20, 4, 1, "s"),
    prop(0, "sofa", 21, 22, 1, 3, "e"), prop(0, "sofa", 29, 22, 1, 3, "w"),
    prop(0, "plant", 21, 17, 1, 1), prop(0, "plant", 29, 17, 1, 1),
    prop(0, "plant", 21, 26, 1, 1), prop(0, "plant", 29, 26, 1, 1),
    prop(0, "meeting_table", 32, 22, 5, 3), prop(0, "cabinet", 35, 17, 1, 2, "w"),
    prop(0, "plant", 31, 26, 1, 1),
    prop(0, "bench", 15, 12, 3, 1, "s"), prop(0, "vending", 20, 15, 1, 1, "n"),
    prop(0, "bin", 8, 15, 1, 1, "n"), prop(0, "plant", 1, 12, 1, 1), prop(0, "plant", 38, 12, 1, 1),
    # ---- tầng 2
    *[prop(1, "bookshelf", x, y, 5, 1) for x in (2, 8) for y in (2, 4, 6, 8)],
    prop(1, "reading_table", 15, 1, 3, 3), prop(1, "reading_table", 15, 5, 3, 3),
    prop(1, "reception", 14, 10, 3, 1, "n"),
    prop(1, "plant", 19, 10, 1, 1),
    *[prop(1, "lab_bench", x, y, 4, 2) for x in (23, 29) for y in (3, 7)],
    prop(1, "fume_hood", 35, 1, 3, 1, "s"), prop(1, "lab_bench", 35, 4, 2, 4, "e"),
    prop(1, "fridge", 38, 9, 1, 1, "w"), prop(1, "cabinet", 21, 3, 1, 4, "e"),
    *[prop(1, "server_rack", x, 20, 1, 4, "w") for x in (3, 6, 9)],
    prop(1, "cabinet", 1, 26, 3, 1, "n"),
    prop(1, "power_cabinet", 13, 26, 4, 1, "n"), prop(1, "boxes", 12, 24, 1, 1, "e"),
    *[prop(1, "reading_table", x, y, 3, 3) for x in (22, 26) for y in (18, 23)],
    *[prop(1, "workstation", x, y, 2, 2, "n") for x in (31, 34) for y in (20, 23)],
    prop(1, "cabinet", 38, 21, 1, 4, "w"), prop(1, "printer", 35, 17, 1, 1, "w"),
    prop(1, "bench", 14, 12, 3, 1, "s"), prop(1, "water_cooler", 30, 15, 1, 1, "n"),
    prop(1, "bin", 20, 15, 1, 1, "n"), prop(1, "plant", 1, 12, 1, 1), prop(1, "plant", 38, 12, 1, 1),
]

# ---------------------------------------------------------------- thiết bị cần kiểm tra
# x, y là nơi đặt thiết bị; service là ô robot đứng để kiểm tra
DEVICES = [
    dict(id="D1", floor=0, name="Điều hòa A101", kind="ac", x=0, y=6, face="e", service=(1, 6)),
    dict(id="D2", floor=0, name="Điều hòa văn phòng", kind="ac", x=39, y=7, face="w", service=(38, 7)),
    dict(id="D3", floor=0, name="Bình chữa cháy tầng 1", kind="extinguisher", x=13, y=11, face="s", service=(13, 12)),
    dict(id="D4", floor=0, name="Cửa thang máy E1", kind="elevator", x=12, y=16, face="n", service=(12, 15)),
    dict(id="D5", floor=1, name="Cụm máy chủ", kind="server", x=6, y=21, face="w", service=(5, 21)),
    dict(id="D6", floor=1, name="Tủ điện tổng", kind="power", x=14, y=26, face="n", service=(14, 25)),
    dict(id="D7", floor=1, name="Điều hòa thí nghiệm", kind="ac", x=39, y=5, face="w", service=(38, 5)),
    dict(id="D8", floor=1, name="Tủ hút khí độc", kind="fume", x=36, y=1, face="s", service=(36, 2)),
    dict(id="D9", floor=1, name="Bình chữa cháy tầng 2", kind="extinguisher", x=20, y=11, face="s", service=(20, 12)),
]

# ---------------------------------------------------------------- robot
# skills: vacuum = hút bụi, mop = lau sàn, inspect = kiểm tra thiết bị
SKILLS = {"vacuum": "Hút bụi", "mop": "Lau sàn", "inspect": "Kiểm tra thiết bị"}
ROBOTS = [
    dict(id="R1", name="Robot 1", color="#e4572e", skills=["vacuum", "mop"], battery=100,
         access=False, home=(0, 1, 18)),
    dict(id="R2", name="Robot 2", color="#1f7ae0", skills=["vacuum"], battery=85,
         access=False, home=(0, 1, 20)),
    dict(id="R3", name="Robot 3", color="#8a4fd3", skills=["vacuum", "inspect"], battery=70,
         access=True, home=(0, 1, 22)),
    dict(id="R4", name="Robot 4", color="#12a37a", skills=["mop", "inspect"], battery=95,
         access=True, home=(0, 1, 24)),
]

# ---------------------------------------------------------------- nhiệm vụ mẫu
# area = (x, y, w, h) với việc vệ sinh; device = mã thiết bị với việc kiểm tra
# priority 1 (thấp) -> 5 (khẩn cấp); duration tính bằng phút; window là khung phút được phép làm
TASKS = [
    dict(id="T1", skill="vacuum", floor=0, room="A101", area=(1, 8, 12, 3), priority=3, duration=8, window=(0, 60)),
    dict(id="T2", skill="vacuum", floor=0, room="A103", area=(30, 1, 6, 8), priority=2, duration=9, window=(0, 90)),
    dict(id="T3", skill="mop", floor=0, room="SANH", area=(22, 21, 7, 5), priority=5, duration=10, window=(0, 40)),
    dict(id="T4", skill="mop", floor=0, room="F1-HL", area=(3, 13, 8, 2), priority=4, duration=6, window=(0, 60)),
    dict(id="T5", skill="vacuum", floor=1, room="B201", area=(1, 3, 13, 3), priority=3, duration=8, window=(0, 90)),
    dict(id="T6", skill="mop", floor=1, room="B202", area=(27, 2, 2, 8), priority=4, duration=6, window=(10, 80)),
    dict(id="T7", skill="vacuum", floor=1, room="TUHOC", area=(21, 21, 9, 2), priority=2, duration=6, window=(0, 90)),
    dict(id="T8", skill="mop", floor=1, room="F2-HL", area=(22, 13, 10, 2), priority=2, duration=7, window=(0, 90)),
    dict(id="T9", skill="inspect", floor=0, room="A101", device="D1", priority=2, duration=4, window=(0, 90)),
    dict(id="T10", skill="inspect", floor=0, room="F1-HL", device="D4", priority=4, duration=5, window=(0, 60)),
    dict(id="T11", skill="inspect", floor=1, room="B203", device="D5", priority=5, duration=6, window=(0, 45)),
    dict(id="T12", skill="inspect", floor=1, room="B204", device="D6", priority=4, duration=5, window=(0, 60)),
    dict(id="T13", skill="inspect", floor=1, room="B202", device="D8", priority=3, duration=5, window=(10, 80)),
]


class Building:
    """Lưới ô của tòa nhà và các hàm actions / result / step_cost cho class Problem."""

    def __init__(self):
        # bắt đầu bằng toàn tường rồi khoét phòng, hành lang, cửa
        self.grid = [[["#"] * WIDTH for _ in range(HEIGHT)] for _ in range(FLOORS)]
        self.room_at = {}       # (floor, x, y) -> mã phòng
        self.restricted = set()  # các ô chỉ robot có quyền mới được vào
        self.blocked = set()     # các ô có đồ vật cố định

        for room in ROOMS:
            self._fill(room["floor"], room, room.get("tile", "."), room["id"])
        for zone in CROWDED:
            self._fill(zone["floor"], zone, "%")
        for f in range(FLOORS):
            for e in ELEVATORS:
                # tường bao quanh thang máy, cửa thang quay ra hành lang
                self._fill(f, dict(x=e["x"] - 1, y=e["y"] - 1, w=e["w"] + 2, h=e["h"] + 2), "#", None)
                self._fill(f, e, "E", None)
                self._fill(f, dict(x=e["x"], y=e["y"] - 1, w=e["w"], h=1), "+", None)
            self._fill(f, dict(x=STAIRS["x"], y=STAIRS["y"] - 1, w=STAIRS["w"], h=STAIRS["h"] + 1), "S")
            self._fill(f, SHAFT, "H")
        for d in DOORS:
            for x, y in self.door_cells(d):
                self.grid[d["floor"]][y][x] = "+" if d["kind"] == "door" else "."
                self.room_at[(d["floor"], x, y)] = d["room"]
        for r in ROBOTS:
            f, x, y = r["home"]
            self.grid[f][y][x] = "C"
        for p in PROPS:
            self.blocked.update((p["floor"], x, y) for x, y in self.cells(p))

        closed = {r["id"] for r in ROOMS if r.get("restricted")}
        self.restricted = {s for s, room in self.room_at.items() if room in closed}

    @staticmethod
    def cells(rect):
        return [(x, y) for y in range(rect["y"], rect["y"] + rect["h"])
                for x in range(rect["x"], rect["x"] + rect["w"])]

    @staticmethod
    def door_cells(d):
        return [(d["x"] + i, d["y"]) if d["dir"] == "h" else (d["x"], d["y"] + i) for i in range(d["len"])]

    def _fill(self, floor, rect, tile, room=""):
        for x, y in self.cells(rect):
            if not (0 <= x < WIDTH and 0 <= y < HEIGHT):
                continue
            self.grid[floor][y][x] = tile
            if room is None:
                self.room_at.pop((floor, x, y), None)
            elif room:
                self.room_at[(floor, x, y)] = room

    # ------------------------------------------------ dùng cho các thuật toán
    def tile(self, state):
        f, x, y = state
        return self.grid[f][y][x]

    def passable(self, state, access=False):
        """Robot có đứng được ở ô này không; access=True là robot được vào khu vực hạn chế."""
        f, x, y = state
        if not (0 <= f < FLOORS and 0 <= x < WIDTH and 0 <= y < HEIGHT):
            return False
        if TILES[self.tile(state)][1] is None or state in self.blocked:
            return False
        return access or state not in self.restricted

    def result(self, state, action):
        f, x, y = state
        return {
            "UP": (f, x, y - 1), "DOWN": (f, x, y + 1),
            "LEFT": (f, x - 1, y), "RIGHT": (f, x + 1, y),
            "FLOOR_UP": (f + 1, x, y), "FLOOR_DOWN": (f - 1, x, y),
        }[action]

    def actions(self, state, access=False):
        moves = ["UP", "DOWN", "LEFT", "RIGHT"]
        if self.tile(state) == "E":
            moves += ["FLOOR_UP", "FLOOR_DOWN"]
        return [a for a in moves if self.passable(self.result(state, a), access)]

    def step_cost(self, state, action):
        if action.startswith("FLOOR"):
            return ELEVATOR_COST
        return TILES[self.tile(self.result(state, action))][1]

    def task_cells(self, task):
        """Các ô robot phải tới để hoàn thành nhiệm vụ."""
        f = task["floor"]
        if "device" in task:
            device = next(d for d in DEVICES if d["id"] == task["device"])
            return [(f, *device["service"])]
        x, y, w, h = task["area"]
        return [(f, cx, cy) for cx, cy in self.cells(dict(x=x, y=y, w=w, h=h))
                if self.passable((f, cx, cy), access=True)]

    # ------------------------------------------------ xuất dữ liệu
    def to_dict(self):
        """Toàn bộ dữ liệu để web dựng 3D."""
        return dict(
            width=WIDTH, height=HEIGHT, floors=FLOORS,
            grid=[["".join(row) for row in floor] for floor in self.grid],
            tiles={k: dict(name=n, cost=c) for k, (n, c) in TILES.items()},
            elevatorCost=ELEVATOR_COST, skills=SKILLS,
            rooms=ROOMS, doors=DOORS, windows=WINDOWS, props=PROPS,
            elevators=ELEVATORS, stairs=STAIRS, shaft=SHAFT,
            blocked=sorted(self.blocked), restricted=sorted(self.restricted),
            roomAt={f"{f},{x},{y}": r for (f, x, y), r in self.room_at.items()},
            devices=DEVICES, robots=ROBOTS,
            tasks=[dict(t, cells=self.task_cells(t)) for t in TASKS],
        )

    def __str__(self):
        """In bản đồ: o là đồ vật, x là khu vực hạn chế, còn lại theo bảng TILES."""
        out = []
        for f in range(FLOORS):
            out.append(f"Tầng {f + 1}")
            for y in range(HEIGHT):
                row = ""
                for x in range(WIDTH):
                    s = (f, x, y)
                    t = self.grid[f][y][x]
                    row += "o" if s in self.blocked else "x" if s in self.restricted and t != "+" else t
                out.append(row)
            out.append("")
        return "\n".join(out)


if __name__ == "__main__":
    import sys
    sys.stdout.reconfigure(encoding="utf-8")
    print(Building())
