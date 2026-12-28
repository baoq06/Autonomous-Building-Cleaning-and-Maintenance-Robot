"""Iterative Deepening Search: chạy DLS với limit 0, 1, 2..., đường tìm được đi qua ít ô nhất."""
from itertools import count

from .dls import depth_limited_search


def iterative_deepening_search(problem):
    """Mỗi bước có thêm limit của vòng đang chạy."""
    steps = []
    examined = 0
    for limit in count():
        result = depth_limited_search(problem, limit)
        steps += [dict(step, limit=limit) for step in result["steps"]]
        examined += result["examined"]
        # không còn ô nào bị limit chặn thì tăng limit cũng không tới thêm được ô nào
        if result["path"] or not result["cutoff"]:
            return dict(result, steps=steps, examined=examined)
