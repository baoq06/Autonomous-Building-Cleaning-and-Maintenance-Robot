# Bộ model 3D

Mọi model đang đứng trong 68 tầng nổi và 3 tầng hầm của Bitexco: nội thất, xe, máy móc, robot và người. Có ba loại:

- **File `.glb`** trong `glb/`, dùng nhiều ở sảnh (T1), văn phòng mở (T10–T26), Skydeck (T49) và Sky Bar (T52), xem `web/bitexco/js/layouts.js`.
- **Rác, vết bẩn và sự cố** (`M108`–`M118`), robot phải xử lý. Hình dựng trong `js/mess3d.js`, `web/bitexco/js/mess.js` ghép lại và cho chuyển động, `web/bitexco/js/tasks.js` ghi loại nào tự sinh ra ở tầng nào.
- **Đồ vẽ bằng mã** (`M066`–`M107`), dùng ở các tầng còn lại, xem `web/bitexco/js/layouts-grid.js`. Hình dựng trong `js/town3d.js`, `js/work3d.js` và `js/crew3d.js`; `web/bitexco/js/furniture.js` đặt tên hàm cho từng món. Trang xem vẽ chúng đúng màu và cỡ như ở từng tầng. Web chính vẽ thẳng từ các file này nên sửa xong chỉ cần tải lại trang, không phải xuất `.glb`.

Mỗi model có một ID cố định (`M001`, `M002`...). ID, nguồn, tầng đang dùng và số lượng của từng model: [DANH-SACH-MODEL.md](DANH-SACH-MODEL.md), hoặc bấm vào tên model trong trang xem. Ô *Đang dùng ở tầng* lọc ra các model của một nhóm tầng.

## Xem

Tải repo về rồi bấm đúp `xem_model.bat` ở thư mục gốc. Chỉ cần có Python, không phải cài thêm thư viện. Trên macOS hoặc Linux:

```
python3 web/models/xem_model.py
```

Mở thẳng `index.html` bằng cách bấm đúp sẽ không chạy, vì trình duyệt chặn đọc file kiểu đó.

## Thêm model mới

1. Xuất model thành **một file `.glb`** (Blender: File > Export > glTF 2.0, Format chọn *glTF Binary*, không bật *Compression*). Tên file viết không dấu, không khoảng trắng, ví dụ `bookshelf.glb`.
2. Bỏ file vào `web/models/glb/`.
3. Chạy `xem_model.bat`. Model mới tự hiện trong trang xem, được cấp ID kế tiếp và ghi vào `danh-sach.json`.
4. Sửa `name` (tên hiển thị) và `source` (nguồn model) trong `danh-sach.json` rồi tải lại trang. Không sửa `id`.
5. Commit cả file `.glb` lẫn `danh-sach.json`, rồi push hoặc mở pull request.

Bỏ một model thì xóa file `.glb` rồi chạy lại `xem_model.bat`.

Muốn vẽ thêm đồ bằng mã thì viết hàm dựng hình trong `js/town3d.js` hoặc `js/work3d.js`, rồi thêm một hàm `mkTenHam` gọi nó trong `furniture.js`. Đồ mới tự hiện trong trang xem khi có tầng dùng tới. Muốn nó có ID và tên thì thêm một dòng vào `danh-sach.json`, `draw` là tên hàm: `{ "id": "M119", "draw": "mkTenHam", "name": "...", "source": "Tự dựng" }`.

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
| `danh-sach.json` | ID, tên hiển thị và nguồn |
| `DANH-SACH-MODEL.md` | Bảng model và tầng sử dụng, ghi lại bằng `node web/models/thong-ke.mjs` sau khi sửa layout |
| `index.html`, `doc-glb.js` | Trang xem và bộ đọc file GLB |
| `xem_model.py` | Cập nhật danh sách, mở trang xem |
| `js/furniture3d.js` | Mã dựng 8 món nội thất theo Modern Furniture Pack |
| `js/office3d.js` | Ghế xoay, bộ máy tính và đồ văn phòng, sảnh, thang máy, cầu thang |
| `js/sky3d.js` | Đồ cho Skydeck, Sky Bar và sân trực thăng |
| `js/vacuum3d.js`, `mop3d.js`, `maintenance3d.js` | Mã dựng robot |
| `js/town3d.js` | Xe và hầm xe, cửa hàng, khu ăn uống, nhà hàng VIP (M066–M074, M078–M086, M106) |
| `js/work3d.js` | Lớp học, thư viện, văn phòng, phòng máy (M075–M077, M087–M101) |
| `js/crew3d.js` | Robot, người và cột cờ của các tầng (M102–M105, M107) |
| `js/mess3d.js` | Rác, vết bẩn cứng đầu và sự cố kỹ thuật (M108–M118) |
| `js/shapes.js` | Hàm dựng khối, chữ và hình in dùng chung |
| `xuat-glb.mjs` | Xuất lại các file `.glb` sau khi sửa mã, cần Node.js 24: `node web/models/xuat-glb.mjs` |

## Xem qua link, không cần tải về

Chủ repo bật một lần: trên GitHub vào **Settings > Pages**, mục *Source* chọn **Deploy from a branch**, chọn nhánh `main`, thư mục `/ (root)`, bấm **Save**. Vài phút sau trang xem có ở:

https://baoq06.github.io/Autonomous-Building-Cleaning-and-Maintenance-Robot/web/models/

Mỗi lần push lên `main`, trang tự cập nhật. Có thể gửi link tới từng model, ví dụ thêm `#M003` hoặc `#sofa` vào cuối.
