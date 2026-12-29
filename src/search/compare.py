"""Chạy mọi thuật toán trên cùng một đề và đo lại để so sánh, không sửa gì trong thuật toán.

compare() trả về list, mỗi thuật toán một dict: mọi mục của run() trong runner.py, cộng thêm
    algorithm     tên thuật toán
    limit         chỉ DLS có: limit đã dùng
    distinct      số ô khác nhau đã xét, không kể ô đích; nhỏ hơn examined là có ô bị xét lại
    generated     số node con đã sinh ra, tức số lần gọi child_node, kể cả node bị bỏ ngay sau đó
    max_frontier  lúc nhiều nhất có bao nhiêu ô chờ trong frontier; với DLS và IDS là số nhánh còn phải quay lại thử
    time_ms       thời gian chạy (mili giây), trung vị của REPEATS lần, không tính phần ghi lại từng bước cho web
"""
from statistics import median
from time import perf_counter

from .problem import Problem, is_goal
from .runner import ALGORITHMS, call, run

REPEATS = 5


def compare(problem, limit):
    """limit: độ sâu tối đa của DLS."""
    return [measure(name, problem, limit if name == "DLS" else None) for name in ALGORITHMS]


def measure(name, problem, limit=None):
    result = run(name, problem, limit)
    steps = result["steps"]
    if limit is not None:
        result["limit"] = limit
    return dict(
        result,
        algorithm=name,
        distinct=len({step["node"] for step in steps if not is_goal(problem, step["node"])}),
        generated=count_generated(name, problem, limit),
        max_frontier=max(len(step["frontier"]) for step in steps),
        time_ms=run_time(name, problem, limit),
    )


def count_generated(name, problem, limit):
    """child_node gọi problem.result đúng một lần cho mỗi node, nên đếm số lần gọi result là ra số node con."""
    calls = 0

    def result(state, action):
        nonlocal calls
        calls += 1
        return problem.result(state, action)

    call(name, Problem(problem.initial_state, problem.goal_condition, problem.actions, result, problem.step_cost), limit)
    return calls


def run_time(name, problem, limit):
    times = []
    for _ in range(REPEATS):
        begin = perf_counter()
        call(name, problem, limit)
        times.append(perf_counter() - begin)
    return median(times) * 1000
