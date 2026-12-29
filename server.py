"""Server của đồ án: phục vụ trang web 3D, dữ liệu tòa nhà và các thuật toán tìm đường.

Chạy:  .venv\\Scripts\\python server.py   rồi mở http://localhost:8000
"""
import mimetypes
import os
from pathlib import Path

import uvicorn
from fastapi import FastAPI, HTTPException
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from src.building import Building
from src.search import ALGORITHMS, Problem, compare, run

# registry của Windows đôi khi khai báo sai kiểu file .js làm trình duyệt không chạy module
mimetypes.add_type("text/javascript", ".js")
mimetypes.add_type("font/woff2", ".woff2")

WEB = Path(__file__).parent / "web"
app = FastAPI(title="Robot vệ sinh và bảo trì tòa nhà")


@app.middleware("http")
async def no_cache(request, call_next):
    # luôn hỏi lại server để sửa file xong chỉ cần tải lại trang
    response = await call_next(request)
    response.headers["Cache-Control"] = "no-cache"
    return response


@app.get("/api/building")
def get_building():
    return Building().to_dict()


class Cell(BaseModel):
    cell: tuple[int, int]
    cost: int                          # chi phí đi vào ô
    moves: dict[str, tuple[int, int]]  # hành động -> ô kế tiếp


class FloorProblem(BaseModel):
    start: tuple[int, int]
    goal: tuple[int, int]
    cells: list[Cell]  # các ô robot đứng được, web tính sẵn từ mặt bằng của tầng


class SolveRequest(FloorProblem):
    algorithm: str
    limit: int | None = Field(None, ge=0)  # độ sâu tối đa, chỉ DLS dùng


class CompareRequest(FloorProblem):
    limit: int = Field(ge=0)  # của DLS


def make_problem(request: FloorProblem):
    moves = {c.cell: c.moves for c in request.cells}
    costs = {c.cell: c.cost for c in request.cells}
    if request.start not in moves or request.start == request.goal:
        raise HTTPException(400, "ô xuất phát không hợp lệ")
    return Problem(
        initial_state=request.start,
        goal_condition=request.goal,
        actions=lambda state: list(moves[state]),
        result=lambda state, action: moves[state][action],
        step_cost=lambda state, action: costs[moves[state][action]],
    )


@app.post("/api/solve")
def solve(request: SolveRequest):
    """Tìm đường trên một tầng của tòa Bitexco, kết quả có dạng ghi trong src/search/runner.py."""
    if request.algorithm not in ALGORITHMS:
        raise HTTPException(400, "thuật toán này chưa làm")
    if request.algorithm == "DLS" and request.limit is None:
        raise HTTPException(400, "DLS cần có limit")
    result = run(request.algorithm, make_problem(request), request.limit)
    return JSONResponse(result)  # trả thẳng, vì để FastAPI tự chuyển đổi thì hàng nghìn bước của IDS rất chậm


@app.post("/api/compare")
def compare_all(request: CompareRequest):
    """Chạy và đo mọi thuật toán trên cùng một đề, kết quả có dạng ghi trong src/search/compare.py."""
    return JSONResponse(compare(make_problem(request), request.limit))


app.mount("/", StaticFiles(directory=WEB, html=True), name="web")

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=int(os.environ.get("PORT", 8000)))
