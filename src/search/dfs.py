"""Depth-First Search: tìm theo chiều sâu, đường tìm được không đảm bảo tối ưu."""
from .problem import failure, solution


def depth_first_search(problem):
    frontier = [problem.initial]  # ngăn xếp: vào sau ra trước, đỉnh ở cuối danh sách
    parent = {problem.initial: None}
    explored = []
    steps = []

    while frontier:
        node = frontier.pop()
        found = problem.is_goal(node)
        if not found:
            explored.append(node)
            # thêm ngược để hành động đầu tiên nằm trên đỉnh và được thử trước
            for action in reversed(problem.actions(node)):
                child = problem.result(node, action)
                if child in explored:
                    continue
                # ô đang chờ mà gặp lại thì đưa lên đỉnh, nhờ vậy luôn đi sâu tiếp từ ô mới nhất
                if child in frontier:
                    frontier.remove(child)
                frontier.append(child)
                parent[child] = node
        steps.append(dict(node=node, frontier=frontier[::-1], explored=list(explored)))
        if found:
            return solution(problem, steps, parent)

    return failure(problem, steps)
