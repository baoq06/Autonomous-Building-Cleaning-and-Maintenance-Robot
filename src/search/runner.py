"""Chạy một thuật toán và ghi lại từng bước cho trang web phát lại.

run() trả về dict:
    steps: mỗi phần tử là trạng thái tìm kiếm ngay sau khi xét xong node:
        node      ô vừa lấy ra khỏi frontier
        frontier  các ô đang chờ, ô sẽ lấy ra tiếp theo đứng đầu
        explored  các ô đã xét, không kể ô đích để so sánh công bằng giữa các thuật toán
        scores    không bắt buộc: {"r,c": {"d": ..., "g": ..., "h": ..., "f": ...}}, chỉ ghi điểm mà thuật toán có dùng,
                  d là độ sâu
        limit     chỉ IDS có: limit của vòng đang chạy
    path: các ô từ xuất phát tới đích, None nếu không có đường
    cost: tổng chi phí của path, None nếu không có đường
    examined: số lượt xét ô, không kể ô đích; ô xét lại được tính thêm lần nữa
    cutoff: chỉ DLS có: True là dừng vì chạm limit nên có thể vẫn có đường
"""
from .bfs import BFS
from .dfs import DFS
from .dls import DLS
from .ids import IDS
from .problem import is_goal, no_record
from .ucs import UCS

ALGORITHMS = {"BFS": BFS, "DFS": DFS, "UCS": UCS, "DLS": DLS, "IDS": IDS}


def run(name, problem, limit=None):
    """limit: độ sâu tối đa, chỉ DLS dùng."""
    steps = []

    def record(node, frontier, explored):
        frontier = list(frontier)
        step = dict(node=node.state, frontier=[n.state for n in frontier], explored=list(explored))
        if name == "UCS":
            step["scores"] = {score_key(n.state): dict(g=n.path_cost) for n in [node, *frontier]}
        steps.append(step)

    def record_depth(node, limit_left, best_depth):
        frontier = untried(problem, node, limit_left, best_depth)
        step = dict(node=node.state, frontier=list(frontier),
                    explored=[state for state in best_depth if not is_goal(problem, state)],
                    scores={score_key(state): dict(d=d) for state, d in [(node.state, node.depth), *frontier.items()]})
        if name == "IDS":
            step["limit"] = node.depth + limit_left
        steps.append(step)

    path = call(name, problem, limit, record_depth if name in ("DLS", "IDS") else record)
    extra = {}
    if name == "DLS":
        extra["cutoff"] = path == "cutoff"
        if path == "cutoff":
            path = None

    examined = sum(not is_goal(problem, step["node"]) for step in steps)
    return dict(steps=steps, path=path, cost=path_cost(problem, path), examined=examined, **extra)


def call(name, problem, limit=None, record=no_record):
    """Gọi thuật toán, trả về path; riêng DLS có thể trả về "cutoff". IDS và UCS trả về thêm một số, ở đây không dùng."""
    if name == "DLS":
        return DLS(problem, limit, record)
    if name in ("IDS", "UCS"):
        path, _ = ALGORITHMS[name](problem, record=record)
        return path
    return ALGORITHMS[name](problem, record)


def score_key(state):
    return f"{state[0]},{state[1]}"


def path_cost(problem, path):
    if path is None:
        return None
    total = 0
    for state, following in zip(path, path[1:]):
        action = next(a for a in problem.actions(state) if problem.result(state, a) == following)
        total += problem.step_cost(state, action)
    return total


def untried(problem, node, limit_left, best_depth):
    """DLS đệ quy không có frontier, nên lấy các ô mà nó sẽ quay lại thử: con của node, rồi các nhánh còn lại của
    cha, của ông... Trả về {ô: độ sâu} theo thứ tự sẽ thử.
    """
    waiting = {}

    def add(parent, actions):
        for action in actions:
            state = problem.result(parent.state, action)
            if parent.depth + 1 < best_depth.get(state, float("inf")):
                waiting.setdefault(state, parent.depth + 1)

    if limit_left > 0 and not is_goal(problem, node.state):
        add(node, problem.actions(node.state))
    while node.parent is not None:
        actions = problem.actions(node.parent.state)
        add(node.parent, actions[actions.index(node.action) + 1:])
        node = node.parent
    return waiting
