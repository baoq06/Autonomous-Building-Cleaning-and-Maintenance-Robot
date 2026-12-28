"""Các thuật toán tìm đường, mỗi thuật toán một file.

Thêm thuật toán mới: viết file mới, ghi vào ALGORITHMS, rồi thêm tên vào READY trong web/bitexco/js/solver.js.
"""
from .bfs import breadth_first_search
from .dfs import depth_first_search
from .dls import depth_limited_search
from .ids import iterative_deepening_search
from .problem import Problem
from .ucs import uniform_cost_search

ALGORITHMS = {
    "BFS": breadth_first_search,
    "DFS": depth_first_search,
    "UCS": uniform_cost_search,
    "DLS": depth_limited_search,  # nhận thêm limit
    "IDS": iterative_deepening_search,
}
