"""Server của đồ án: phục vụ trang web 3D và dữ liệu tòa nhà.

Chạy:  .venv\\Scripts\\python server.py   rồi mở http://localhost:8000
"""
import mimetypes
import os
from pathlib import Path

import uvicorn
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from src.building import Building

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


app.mount("/", StaticFiles(directory=WEB, html=True), name="web")

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=int(os.environ.get("PORT", 8000)))
