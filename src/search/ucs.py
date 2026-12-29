"""UCS (Uniform Cost Search), theo 24110080_BTTL_Buoi6.ipynb."""
import heapq
from itertools import count

from .problem import Node, child_node, is_goal, no_record, solution


# hàm khởi tạo priority queue
def PriorityQueue():
    return []


# hàm push vào priority queue, ưu tiên node có path_cost nhỏ nhất
order = count()  # khi bằng chi phí thì node vào trước ra trước


def push(queue, node):
    heapq.heappush(queue, (node.path_cost, next(order), node))


# hàm kiểm tra priority queue có rỗng hay không
def is_empty(queue):
    return len(queue) == 0


# hàm lấy node có path_cost nhỏ nhất ra (phải kiểm tra queue có rỗng không)
def pop(queue):
    if is_empty(queue):
        return None
    return heapq.heappop(queue)[2]


# các node đang chờ theo thứ tự sẽ lấy ra, không kể bản cũ vì UCS sẽ bỏ qua (chỉ để ghi lại từng bước)
# viết bằng yield nên chỉ tốn thời gian khi có ghi, lúc đo thời gian chạy thì không bị tính vào
def waiting(queue, best_cost, explored):
    for cost, _, node in sorted(queue):
        if node.state not in explored and cost == best_cost[node.state]:
            yield node


def UCS(problem, record=no_record):
    node = Node(problem.initial_state)
    frontier = PriorityQueue()
    push(frontier, node)
    best_cost = {node.state: 0}  # chi phí nhỏ nhất đã biết của mỗi trạng thái
    explored = set()

    while not is_empty(frontier):
        node = pop(frontier)
        # bỏ qua bản cũ (chi phí cao hơn) của trạng thái đã xét
        if node.state in explored:
            continue
        # chỉ kiểm tra goal khi lấy node ra để đảm bảo tối ưu
        if is_goal(problem, node.state):
            record(node, waiting(frontier, best_cost, explored), explored)
            return solution(node), node.path_cost

        explored.add(node.state)
        for action in problem.actions(node.state):
            child = child_node(problem, node, action)
            if child.state not in explored and child.path_cost < best_cost.get(child.state, float("inf")):
                best_cost[child.state] = child.path_cost
                push(frontier, child)
        record(node, waiting(frontier, best_cost, explored), explored)

    return None, None
