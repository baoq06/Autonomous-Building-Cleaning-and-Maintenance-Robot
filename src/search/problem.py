"""Bài toán tìm đường trên một tầng, dùng chung cho mọi thuật toán.

Trạng thái là ô (r, c): hàng, cột.

Mọi thuật toán nhận một Problem (ô xuất phát khác ô đích) và trả về dict:
    steps: mỗi phần tử là trạng thái tìm kiếm ngay sau khi xét xong node:
        node      ô vừa lấy ra khỏi frontier
        frontier  các ô đang chờ, ô sẽ lấy ra tiếp theo đứng đầu
        explored  các ô đã xét, không kể ô đích để so sánh công bằng giữa các thuật toán
        scores    không bắt buộc: {"r,c": {"d": ..., "g": ..., "h": ..., "f": ...}}, chỉ ghi điểm mà thuật toán có dùng,
                  d là độ sâu
    path: các ô từ xuất phát tới đích, None nếu không có đường
    cost: tổng chi phí của path, None nếu không có đường
    examined: số lượt xét ô, không kể ô đích; ô xét lại được tính thêm lần nữa
"""


class Problem:
    def __init__(self, initial, goal, moves, costs):
        """moves: ô -> {hành động: ô kế tiếp}; costs: ô -> chi phí đi vào ô đó."""
        self.initial = initial
        self.goal = goal
        self.moves = moves
        self.costs = costs

    def actions(self, state):
        return list(self.moves[state])

    def result(self, state, action):
        return self.moves[state][action]

    def step_cost(self, state, action):
        return self.costs[self.result(state, action)]

    def is_goal(self, state):
        return state == self.goal


def examined(problem, steps):
    return sum(not problem.is_goal(step["node"]) for step in steps)


def solution(problem, steps, parent):
    """Lần ngược từ đích về xuất phát. parent: ô -> ô đứng trước nó, None với ô xuất phát."""
    path = [problem.goal]
    while parent[path[-1]] is not None:
        path.append(parent[path[-1]])
    path.reverse()
    cost = sum(problem.costs[cell] for cell in path[1:])
    return dict(steps=steps, path=path, cost=cost, examined=examined(problem, steps))


def failure(problem, steps):
    return dict(steps=steps, path=None, cost=None, examined=examined(problem, steps))
