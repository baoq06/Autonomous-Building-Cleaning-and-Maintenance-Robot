"""Problem, Node và các hàm dùng chung cho mọi thuật toán, viết như trong các notebook BTTL.

Trên một tầng, trạng thái là ô (r, c): hàng, cột.
"""


# class khởi tạo Problem
class Problem:
    def __init__(self, initial_state, goal_condition, actions, result, step_cost=None):
        self.initial_state = initial_state
        self.goal_condition = goal_condition
        self.actions = actions
        self.result = result
        # chi phí một bước đi, mặc định mỗi hành động tốn 1
        self.step_cost = step_cost or (lambda state, action: 1)


# class khởi tạo Node
class Node:
    def __init__(self, state, parent=None, action=None, path_cost=0, depth=0):
        self.state = state
        self.parent = parent
        self.action = action
        self.path_cost = path_cost  # g(n): chi phí từ start tới node
        self.depth = depth          # độ sâu của node tính từ start


# hàm check trạng thái hiện tại có phải là goal hay không
def is_goal(problem, state):
    if callable(problem.goal_condition):
        return problem.goal_condition(state)
    return state == problem.goal_condition


# hàm tạo node con của một node
def child_node(problem, parent, action):
    new_state = problem.result(parent.state, action)
    new_cost = parent.path_cost + problem.step_cost(parent.state, action)
    return Node(state=new_state, parent=parent, action=action, path_cost=new_cost, depth=parent.depth + 1)


# hàm trả về các bước từ start tới goal
def solution(node):
    trace = []
    while node is not None:
        trace.append(node.state)
        node = node.parent
    trace.reverse()
    return trace


# record mặc định: chạy thuật toán mà không ghi lại từng bước
def no_record(*args):
    pass
