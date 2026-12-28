"""Breadth-First Search: tìm theo chiều rộng, đường tìm được đi qua ít ô nhất."""
from collections import deque

from .problem import failure, solution


def breadth_first_search(problem):
    frontier = deque([problem.initial])  # hàng đợi: vào trước ra trước
    parent = {problem.initial: None}     # mọi ô đã sinh ra
    explored = []
    steps = []

    while frontier:
        node = frontier.popleft()
        explored.append(node)
        found = False
        for action in problem.actions(node):
            child = problem.result(node, action)
            if child in parent:
                continue
            parent[child] = node
            frontier.append(child)
            # lần đầu gặp đích đã là đường ít ô nhất nên dừng ngay khi sinh ra
            if problem.is_goal(child):
                found = True
                break
        steps.append(dict(node=node, frontier=list(frontier), explored=list(explored)))
        if found:
            return solution(problem, steps, parent)

    return failure(problem, steps)
