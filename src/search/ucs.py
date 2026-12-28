"""Uniform Cost Search: luôn xét ô có g nhỏ nhất, đường tìm được có chi phí thấp nhất."""
from .problem import failure, solution


def uniform_cost_search(problem):
    frontier = [problem.initial]  # hàng đợi ưu tiên: luôn xếp theo g tăng dần
    parent = {problem.initial: None}
    g = {problem.initial: 0}      # chi phí từ ô xuất phát
    explored = []
    steps = []

    while frontier:
        node = frontier.pop(0)
        # chỉ nhận đích khi lấy ra, vì lúc mới sinh ra vẫn có thể còn đường rẻ hơn
        found = problem.is_goal(node)
        if not found:
            explored.append(node)
            for action in problem.actions(node):
                child = problem.result(node, action)
                cost = g[node] + problem.step_cost(node, action)
                if child in explored or (child in g and cost >= g[child]):
                    continue
                # tìm được đường rẻ hơn thì thay chỗ cũ, không để ô bị trùng
                if child in frontier:
                    frontier.remove(child)
                g[child] = cost
                parent[child] = node
                frontier.append(child)
                frontier.sort(key=g.get)  # g bằng nhau thì ô vào trước vẫn đứng trước
        scores = {f"{r},{c}": dict(g=g[r, c]) for r, c in [node, *frontier]}
        steps.append(dict(node=node, frontier=list(frontier), explored=list(explored), scores=scores))
        if found:
            return solution(problem, steps, parent)

    return failure(problem, steps)
