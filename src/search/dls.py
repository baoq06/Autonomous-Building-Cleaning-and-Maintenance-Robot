"""Depth-Limited Search: như DFS nhưng không đi sâu quá limit ô, đường tìm được không đảm bảo ngắn nhất."""
from .problem import failure, solution


def depth_limited_search(problem, limit):
    """Như các thuật toán khác, khi không có đường thì thêm cutoff:
    True là còn ô bị limit chặn nên có thể vẫn có đường, False là chắc chắn không có đường.
    """
    frontier = [(problem.initial, 0, None)]  # ngăn xếp gồm (ô, độ sâu, ô đứng trước)
    # Độ sâu nhỏ nhất đã xét của từng ô. Chỉ nhớ "đã xét" như DFS là không đủ: ô tới bằng đường vòng thì hết limit sớm,
    # sau đó tới bằng đường ngắn hơn vẫn còn đi tiếp được nên phải xét lại.
    depth = {}
    parent = {}
    steps = []

    while frontier:
        node, d, previous = frontier.pop()
        if node in depth and depth[node] <= d:
            continue  # đã xét ở độ sâu nhỏ hơn hoặc bằng, xét lại không được gì thêm
        depth[node] = d
        parent[node] = previous
        found = problem.is_goal(node)
        if not found and d < limit:
            # thêm ngược để hành động đầu tiên nằm trên đỉnh và được thử trước
            for action in reversed(problem.actions(node)):
                child = problem.result(node, action)
                if child not in depth or d + 1 < depth[child]:
                    frontier.append((child, d + 1, node))

        # Một ô có thể chờ ở nhiều độ sâu, chỉ ghi lần sẽ lấy ra trước
        waiting = {}
        for cell, cell_depth, _ in reversed(frontier):
            if cell not in depth or cell_depth < depth[cell]:
                waiting.setdefault(cell, cell_depth)
        steps.append(dict(
            node=node, frontier=list(waiting), explored=[cell for cell in depth if cell != problem.goal],
            scores={f"{r},{c}": dict(d=cell_depth) for (r, c), cell_depth in [(node, d), *waiting.items()]},
        ))
        if found:
            return solution(problem, steps, parent)

    return dict(failure(problem, steps), cutoff=limit in depth.values())
