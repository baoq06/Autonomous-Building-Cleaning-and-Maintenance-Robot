"""IDS (Iterative Deepening Search), theo 24110080_BTTL_Buoi8_IDS.ipynb, gọi lại DLS của Buổi 7."""
from .dls import DLS
from .problem import no_record


# hàm thuật toán IDS (Iterative Deepening Search)
# tăng dần giới hạn độ sâu, mỗi lần gọi lại DLS
def IDS(problem, max_depth=50, record=no_record):
    for depth in range(max_depth + 1):
        result = DLS(problem, depth, record)
        if result != "cutoff":
            # tìm được lời giải, hoặc None nghĩa là chắc chắn không có lời giải
            return result, depth
    return None, max_depth
