# Bộ model 3D

Robot và nội thất dùng cho tòa nhà. Hai layout của Bitexco là sảnh (T1) và văn phòng mở (T7–T26) lấy đồ từ đây, xem `web/bitexco/js/layouts.js`.

## Xem

Tải repo về rồi bấm đúp `xem_model.bat` ở thư mục gốc. Chỉ cần có Python, không phải cài thêm thư viện. Trên macOS hoặc Linux:

```
python3 web/models/xem_model.py
```

Mở thẳng `index.html` bằng cách bấm đúp sẽ không chạy, vì trình duyệt chặn đọc file kiểu đó.

## Thêm model mới

1. Xuất model thành **một file `.glb`** (Blender: File > Export > glTF 2.0, Format chọn *glTF Binary*, không bật *Compression*). Tên file viết không dấu, không khoảng trắng, ví dụ `bookshelf.glb`.
2. Bỏ file vào `web/models/glb/`.
3. Chạy `xem_model.bat`. Model mới tự hiện trong trang xem và được ghi vào `danh-sach.json`.
4. Muốn đổi tên hiển thị thì sửa `name` trong `danh-sach.json` rồi tải lại trang.
5. Commit cả file `.glb` lẫn `danh-sach.json`, rồi push hoặc mở pull request.

Bỏ một model thì xóa file `.glb` rồi chạy lại `xem_model.bat`.

### Quy ước để sau này lắp vừa tòa nhà

- 1 đơn vị = 1 mét = 1 ô lưới, trục y hướng lên. Blender mặc định dùng mét và tự đổi trục khi xuất.
- Gốc tọa độ ở giữa chân đồ vật, đáy nằm trên mặt sàn.
- Mặt trước nội thất hướng +z (trong Blender là hướng -Y). Đầu robot hướng +x.
- Trang xem không chạy chuyển động và xương. GitHub không nhận file trên 100 MB, nên giữ mỗi model dưới vài MB.
- Chỉ đưa lên model tự làm hoặc có giấy phép cho chia sẻ lại.

## Trong thư mục có gì

| Đường dẫn | Nội dung |
|---|---|
| `glb/` | File model |
| `danh-sach.json` | Danh sách và tên hiển thị |
| `index.html`, `doc-glb.js` | Trang xem và bộ đọc file GLB |
| `xem_model.py` | Cập nhật danh sách, mở trang xem |
| `js/furniture3d.js` | Mã dựng 8 món nội thất theo Modern Furniture Pack |
| `js/office3d.js` | Ghế xoay, bộ máy tính và đồ văn phòng, sảnh, thang máy, cầu thang |
| `js/vacuum3d.js`, `mop3d.js`, `maintenance3d.js` | Mã dựng robot |
| `xuat-glb.mjs` | Xuất lại các model đó sau khi sửa mã, cần Node.js 24: `node web/models/xuat-glb.mjs` |

## Xem qua link, không cần tải về

Chủ repo bật một lần: trên GitHub vào **Settings > Pages**, mục *Source* chọn **Deploy from a branch**, chọn nhánh `main`, thư mục `/ (root)`, bấm **Save**. Vài phút sau trang xem có ở:

https://baoq06.github.io/Autonomous-Building-Cleaning-and-Maintenance-Robot/web/models/

Mỗi lần push lên `main`, trang tự cập nhật. Có thể gửi link tới từng model, ví dụ thêm `#sofa` vào cuối.
