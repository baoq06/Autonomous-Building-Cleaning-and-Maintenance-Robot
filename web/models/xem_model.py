"""Cập nhật danh sách model rồi mở trang xem. Chỉ cần Python, không phải cài thêm gì.

Chạy:  python web/models/xem_model.py            (hoặc bấm đúp xem_model.bat)
       python web/models/xem_model.py --chi-cap-nhat   chỉ ghi lại danh-sach.json
"""
import functools
import json
import sys
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
LIST = HERE / "danh-sach.json"


def update_list():
    """Thêm file .glb mới vào danh sách và cấp ID kế tiếp, bỏ file đã xóa, giữ nguyên ID và tên đã đặt.

    Mục có "draw" được vẽ bằng mã trong web/bitexco/js/furniture.js nên không có file, luôn giữ lại."""
    old = json.loads(LIST.read_text(encoding="utf-8")) if LIST.exists() else []
    files = {p.name for p in (HERE / "glb").iterdir() if p.suffix.lower() == ".glb"}
    items = [i for i in old if "draw" in i or i["file"] in files]
    known = {i["file"] for i in items if "file" in i}
    new = [dict(file=f, name=Path(f).stem.replace("_", " ").replace("-", " ").capitalize()) for f in sorted(files - known)]
    # mục chưa có ID, hoặc trùng ID do hai người cùng thêm model, thì nhận ID mới; mục đứng trước giữ ID cũ
    used, renumbered = set(), []
    for i in items + new:
        if i.get("id") in used or not i.get("id"):
            renumbered.append(i)
        else:
            used.add(i["id"])
    last = max((int(i[1:]) for i in used), default=0)
    for n, i in enumerate(renumbered, last + 1):
        rest = {k: v for k, v in i.items() if k != "id"}
        i.clear()
        i.update(id=f"M{n:03d}", **rest)
        i.setdefault("source", "Chưa ghi nguồn")
    if renumbered or len(items) != len(old):
        rows = ",\n".join("  { " + json.dumps(i, ensure_ascii=False)[1:-1] + " }" for i in items + new)
        LIST.write_text(f"[\n{rows}\n]\n", encoding="utf-8", newline="\n")
    for i in new:
        print("  Thêm mới:", i["id"], i["file"])
    print(f"  Có {len(items) + len(new)} model.")


class Handler(SimpleHTTPRequestHandler):
    # registry của Windows đôi khi khai báo sai kiểu file .js làm trình duyệt không chạy module
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".glb": "model/gltf-binary"}

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, *args):
        pass


class Server(ThreadingHTTPServer):
    allow_reuse_address = False  # để biết cổng đã có chương trình khác dùng


def serve():
    handler = functools.partial(Handler, directory=str(HERE.parent))
    for port in range(8010, 8030):
        try:
            server = Server(("127.0.0.1", port), handler)
            break
        except OSError:
            continue
    else:
        sys.exit("Không còn cổng trống từ 8010 đến 8029.")
    url = f"http://127.0.0.1:{port}/models/"
    print(f"\n  Đang mở {url}\n  Muốn tắt: đóng cửa sổ này hoặc nhấn Ctrl + C", flush=True)
    if "--khong-mo" not in sys.argv:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    update_list()
    if "--chi-cap-nhat" not in sys.argv:
        serve()
