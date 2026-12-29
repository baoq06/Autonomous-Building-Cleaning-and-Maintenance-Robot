"""BFS (Breadth-First Search), theo 24110080_BTTL_Buoi4.ipynb."""
from .problem import Node, child_node, is_goal, no_record, solution


# hàm khởi tạo queue
def Queue():
    return []


# hàm push vào queue
def enqueue(queue, item):
    queue.append(item)


# hàm kiểm tra queue có rỗng hay không
def is_empty(queue):
    return len(queue) == 0


# hàm pop phần tử đầu của queue ra (phải kiểm tra queue có rỗng không)
def dequeue(queue):
    if is_empty(queue):
        return None
    node = queue[0]
    del queue[0]
    return node


def BFS(problem, record=no_record):
    node = Node(problem.initial_state)
    if is_goal(problem, node.state):
        return solution(node)

    frontier = Queue()
    enqueue(frontier, node)
    explored = set()

    while not is_empty(frontier):
        node = dequeue(frontier)
        explored.add(node.state)
        for action in problem.actions(node.state):
            child = child_node(problem, node, action)
            if child.state not in explored and all(n.state != child.state for n in frontier):
                if is_goal(problem, child.state):
                    record(node, frontier, explored)
                    return solution(child)
                enqueue(frontier, child)
        record(node, frontier, explored)

    return None
