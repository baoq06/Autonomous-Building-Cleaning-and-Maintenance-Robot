"""DFS (Depth-First Search), theo 24110080_BTTL_Buoi5.ipynb."""
from .problem import Node, child_node, is_goal, no_record, solution


# hàm khởi tạo stack
def Stack():
    return []


# hàm push vào stack
def push(stack, item):
    stack.append(item)


# hàm kiểm tra stack có rỗng hay không
def is_empty(stack):
    return len(stack) == 0


# hàm pop phần tử trên đỉnh stack ra (phải kiểm tra stack có rỗng không)
def pop(stack):
    if is_empty(stack):
        return None
    return stack.pop()


def DFS(problem, record=no_record):
    node = Node(problem.initial_state)
    if is_goal(problem, node.state):
        return solution(node)

    frontier = Stack()
    push(frontier, node)
    explored = set()

    while not is_empty(frontier):
        node = pop(frontier)
        if is_goal(problem, node.state):
            record(node, reversed(frontier), explored)
            return solution(node)

        explored.add(node.state)
        for action in problem.actions(node.state):
            child = child_node(problem, node, action)
            if child.state not in explored:
                push(frontier, child)
        record(node, reversed(frontier), explored)

    return None
