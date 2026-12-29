"""DLS (Depth-Limited Search), theo 24110080_BTTL_Buoi7.ipynb.

Khác notebook đúng một chỗ: thêm best_depth để bỏ qua ô đã xét ở độ sâu nhỏ hơn hoặc bằng.
Notebook không nhớ ô đã xét nên robot đi qua đi lại giữa hai ô, mỗi khi limit tăng 1 thì số node tăng gần 4 lần:
trên lưới 12 x 16 ô, limit 11 đã là 4,4 triệu node, còn trên các tầng thật có chỗ cần limit tới 28.
Bỏ qua như vậy không làm mất lời giải, vì từ độ sâu nhỏ hơn đã thử được mọi đường mà từ độ sâu lớn hơn đi được.
"""
from .problem import Node, child_node, is_goal, no_record, solution


# hàm đệ quy tìm kiếm giới hạn độ sâu
def recursive_DLS(node, problem, limit, best_depth, record):
    best_depth[node.state] = node.depth
    record(node, limit, best_depth)
    if is_goal(problem, node.state):
        return solution(node)
    elif limit == 0:
        return "cutoff"
    else:
        cutoff_occurred = False
        for action in problem.actions(node.state):
            child = child_node(problem, node, action)
            if best_depth.get(child.state, float("inf")) <= child.depth:
                continue  # chỗ thêm so với notebook
            result = recursive_DLS(child, problem, limit - 1, best_depth, record)
            if result == "cutoff":
                cutoff_occurred = True
            elif result is not None:
                return result
        if cutoff_occurred:
            return "cutoff"
        else:
            return None


# hàm thuật toán DLS (Depth-Limited Search)
def DLS(problem, limit, record=no_record):
    node = Node(problem.initial_state)
    return recursive_DLS(node, problem, limit, {}, record)
