# Robot tự động vệ sinh và bảo trì tòa nhà

Đồ án cuối kì môn Artificial Intelligence. Thuật toán viết bằng Python, mô hình 3D chạy trên trình duyệt bằng Three.js.

## Cài đặt (chỉ làm một lần)

```powershell
python -m venv .venv
```

```powershell
.venv\Scripts\python -m pip install -r requirements.txt
```

## Chạy

Bấm đúp vào `chay_web.bat`: file tự cài thư viện nếu thiếu, chạy server và mở trình duyệt. Đóng cửa sổ đen là tắt web.

Hoặc chạy bằng lệnh:

```powershell
.venv\Scripts\python server.py
```

Mở http://localhost:8000 bằng Chrome hoặc Edge. Three.js và phông chữ đã có sẵn trong `web/vendor` nên không cần mạng.

## Bộ model 3D

Bấm đúp vào `xem_model.bat` để xem các model robot và nội thất. Cách thêm model mới: [web/models/README.md](web/models/README.md).

## Cấu trúc

| Đường dẫn | Nội dung |
|---|---|
| `src/building.py` | Bản đồ, phòng, đồ vật, thiết bị, robot, nhiệm vụ và các hàm `actions`, `result`, `step_cost` |
| `src/search/bfs.py`, `dfs.py`, `ucs.py`, `dls.py`, `ids.py` | Các thuật toán tìm đường, mỗi thuật toán một file |
| `src/search/compare.py` | Chạy mọi thuật toán trên cùng một đề và đo để so sánh |
| `src/search/problem.py` | Bài toán tìm đường dùng chung cho các thuật toán và dạng kết quả trả về |
| `server.py` | Server FastAPI, trả dữ liệu tòa nhà tại `/api/building`, chạy thuật toán tại `/api/solve`, so sánh tại `/api/compare` |
| `web/js/building3d.js` | Dựng sàn, tường, cửa, thang máy, cầu thang |
| `web/js/props.js` | Hình dạng đồ vật |
| `web/js/robot3d.js` | Hình dạng robot |
| `web/js/main.js` | Máy quay, ánh sáng, giao diện |
| `web/models/` | Bộ model 3D và trang xem, bảng ID và tầng sử dụng ở `DANH-SACH-MODEL.md` |
| `web/bitexco/js/main.js` | Tòa nhà Bitexco 68 tầng: máy quay, giao diện, vòng lặp hình |
| `web/bitexco/js/bitexco.js`, `city.js`, `street.js` | Tòa tháp, bảng LED chạy chữ HCM-UTE trên mặt tòa nhà, thành phố xung quanh, xe cộ, cây và người trên phố |
| `web/bitexco/js/vendors.js` | Quán vỉa hè quanh sân (bánh tráng nướng, cá viên chiên, bánh tráng trộn, bánh mì, nước mía, hủ tiếu gõ, cà phê), xích lô, gánh hàng rong |
| `web/bitexco/js/garage.js`, `gate.js` | Dốc xe nối các tầng hầm B1–B3; lối xuống hầm ở mặt đường và xe ra vào |
| `web/bitexco/js/sky.js`, `pipeline.js` | Bầu trời và ánh phản chiếu; khử răng cưa, đổ bóng góc, tự hạ độ nét khi máy yếu |
| `web/bitexco/js/merge.js` | Gộp đồ vật của một tầng thành vài khối để vẽ nhanh |
| `web/bitexco/js/photos.js`, `floors.js`, `shade.js`, `glow.js` | Ảnh vật liệu cho đồ đạc; các loại sàn và ánh đèn trần; bóng mềm dưới đồ đạc; ánh sáng hắt ra từ biển hiệu và màn hình |
| `web/bitexco/textures/` | Ảnh vật liệu CC0, nguồn từng ảnh ghi trong `NGUON.md` |
| `web/bitexco/js/config.js` | Bảng gom tầng: `LAYOUTS` cho biết tầng nào dùng chung layout nào, đèn trần màu gì; `MOODS` là ánh sáng ngày, hoàng hôn, đêm |
| `web/bitexco/js/layouts.js` | Mặt bằng sảnh (T1), văn phòng mở (T10–T26), Skydeck (T49), Sky Bar (T52), đặt đồ theo lưới 14 x 10 ô của mặt bằng |
| `web/bitexco/js/layouts-grid.js` | Mặt bằng 9 layout còn lại (hầm xe, thương mại, ăn uống, nhà hàng VIP, lớp học, thư viện, văn phòng chia phòng, văn phòng cao cấp, kỹ thuật), vẽ bằng bản đồ ký tự |
| `web/bitexco/js/furniture.js` | Đồ vật, người và robot tự vẽ cho các mặt bằng trên |
| `web/bitexco/js/furnish.js` | Đặt model từ `web/models` lên sàn và tính ô bị chắn |
| `web/bitexco/js/grid.js` | Lưới ô của tầng và tường kính cong: ô nào đi được, robot đứng ở đâu trong ô bị tường cắt |
| `web/bitexco/js/interiors.js` | Dựng tầng từ mặt bằng: sàn, vách, chi phí ô, người, robot; sinh ngẫu nhiên rác, vết bẩn và sự cố |
| `web/bitexco/js/tasks.js` | Các loại rác, vết bẩn, sự cố: robot nào xử lý, chi phí ô, tự sinh ra ở tầng nào |
| `web/bitexco/js/mess.js`, `handling.js` | Hình và chuyển động của rác, vết bẩn, sự cố; động tác xử lý của từng robot |
| `web/bitexco/js/simulation.js` | Khung mô phỏng: chọn robot, giao việc, đặt hoặc gỡ rác, chạy thuật toán, phát lại |
| `web/bitexco/js/solver.js` | Danh sách thuật toán trên giao diện, gửi đề của tầng cho server giải |
| `web/bitexco/js/compare.js`, `evaluate.js` | Bảng so sánh thuật toán: bản đồ, biểu đồ, bảng số đo; các câu nhận xét rút ra từ số đo |
| `tests/test_building.py`, `tests/test_search.py` | Kiểm tra bản đồ; kiểm tra thuật toán tìm đường |

## Lưới ô và tường cong (tòa Bitexco)

- Robot đi trên lưới 16 x 12 ô: 14 x 10 ô của mặt bằng cộng một vòng ô sát tường kính. Vì vậy số ô trên màn hình lớn hơn số ô trong `layouts.js` và `layouts-grid.js` 1 đơn vị.
- Ô bị tường cong cắt vẫn là một ô bình thường với thuật toán. Khi vẽ và khi chạy, robot đứng lùi vào trong, chỉ đi và dọn phần sàn bên trong tường.
- Ô trống nhưng bị đồ đạc chắn hết lối vào thì tô xám như ô có vật cản.

## Giao việc cho robot (tòa Bitexco)

| Nhóm | Gồm | Robot xử lý |
|---|---|---|
| Rác thông thường | Giấy vụn; lon, ly và chai nhựa; bụi và lá khô | R1 QuietClean |
| Vết bẩn cứng đầu | Bùn đất, thức ăn đổ, vũng nước, mảnh chai vỡ | R2 HeavyClean |
| Sự cố kỹ thuật | Đám cháy nhỏ, chập điện, rò ống nước, đèn trần rơi | R3 MaintBot |

- Mỗi tầng có sẵn một bộ ngẫu nhiên. Nút *Ngẫu nhiên* tạo bộ khác, *Đặt* để tự bấm lên sàn, *Gỡ bớt* và *Xóa hết* để bỏ đi.
- Bấm vào một món trên sàn (hoặc chọn trong danh sách) để giao việc cho robot đang chọn.
- Giao sai loại robot thì robot vẫn tìm đường và đi tới, nhưng không xử lý được.
- Vết bẩn làm ô tốn chi phí hơn (2 hoặc 3). Sự cố chắn ô, chỉ robot được giao mới tới gần.

## Thuật toán tìm đường (tòa Bitexco)

| Thuật toán | Frontier | Nhận ra đích khi | Đường tìm được |
|---|---|---|---|
| BFS | Hàng đợi | Vừa sinh ra ô | Ít ô nhất |
| DFS | Ngăn xếp, đẩy vào theo thứ tự lên, xuống, trái, phải nên đi về bên phải trước | Lấy ô ra | Không đảm bảo tối ưu |
| UCS | Hàng đợi ưu tiên theo `g` | Lấy ô ra | Chi phí thấp nhất |
| DLS | Không có, gọi đệ quy theo thứ tự lên, xuống, trái, phải và không đi sâu quá `limit` ô | Xét tới ô | Không đảm bảo tối ưu, có thể không tìm thấy nếu `limit` nhỏ |
| IDS | Chạy DLS với `limit` 0, 1, 2... tới 50 | Xét tới ô | Ít ô nhất |

- Chi phí tính theo ô đi vào: sàn thường 1, thảm và vết bẩn nhẹ 2, chỗ đông người, dốc, vũng nước và mảnh chai 3. Hai loại chồng nhau thì lấy số lớn hơn. Không tính ô xuất phát, có tính ô đích.
- Cột *Đã xét* là số lượt xét ô, không kể ô đích. DFS, DLS và IDS có thể xét lại một ô, IDS cộng dồn mọi vòng.
- Code viết theo các notebook BTTL: BFS buổi 4, DFS buổi 5, UCS buổi 6, DLS buổi 7, IDS buổi 8. Phần ghi lại từng bước cho web nằm riêng ở `src/search/runner.py`.
- DFS đẩy ô vào ngăn xếp mà không kiểm tra ô đã chờ sẵn, nên frontier có thể có ô trùng.
- Với DLS và IDS, frontier trên màn hình là các nhánh mà đệ quy còn phải quay lại thử.
- DLS và IDS nhớ độ sâu nhỏ nhất đã xét của từng ô, chỉ xét lại khi tới được ở độ sâu nhỏ hơn. Đây là chỗ duy nhất thêm so với notebook: không nhớ thì mỗi khi `limit` tăng 1, số ô phải xét tăng gần 4 lần và chạy không xong trên một tầng.
- Phần tìm đường dài hơn 20 giây ở tốc độ 1x (thường là IDS) sẽ được tự phát nhanh hơn.
- Thêm thuật toán mới: viết file trong `src/search`, ghi vào `ALGORITHMS` ở `src/search/runner.py`, rồi thêm tên vào `READY` ở `web/bitexco/js/solver.js` để mở khóa trên giao diện.
- Sửa file Python xong phải tắt và mở lại server thì mới có tác dụng.

### So sánh các thuật toán

Nút *So sánh 5 thuật toán* chạy tất cả trên đề đang chọn rồi mở bảng so sánh. Bấm *Xem từng bước* ở một thuật toán để phát lại trên sàn.

| Số đo | Cách tính |
|---|---|
| Số ô phải đi, chi phí | Từ đường đi thuật toán trả về |
| Lượt xét ô | Như cột *Đã xét* |
| Node sinh ra | Số lần gọi `child_node`, kể cả node bị bỏ ngay sau đó |
| Frontier lớn nhất | Lúc nhiều nhất có bao nhiêu ô chờ; với DLS và IDS là số nhánh đệ quy còn phải quay lại thử |
| Thời gian chạy | Trung vị của 5 lần chạy, không tính phần ghi lại từng bước cho web |

- *Nên chọn* là thuật toán có đường rẻ nhất, nếu nhiều thuật toán bằng nhau thì lấy thuật toán xét ít lượt nhất. Đây là kết luận cho đúng đề đó, đề khác có thể khác.
- Các câu nhận xét được tính từ số đo của đề. Riêng câu cuối ở mỗi thuật toán là tính chất đúng với mọi đề, ghi trong `GUARANTEES` ở `evaluate.js`; thêm thuật toán mới thì thêm một câu ở đó.

Kiểm tra thuật toán:

```powershell
.venv\Scripts\python -m unittest tests.test_search
```

## Chỉnh sửa tòa nhà

Sửa các danh sách `ROOMS`, `DOORS`, `PROPS`, `ROBOTS`, `TASKS` trong `src/building.py`, khởi động lại server rồi tải lại trang. Mô hình 3D tự vẽ theo dữ liệu mới.

In bản đồ dạng chữ:

```powershell
.venv\Scripts\python src\building.py
```

Kiểm tra bản đồ sau khi sửa (mọi ô đều đi tới được, đồ vật không chồng nhau, nhiệm vụ nào cũng có robot làm được):

```powershell
.venv\Scripts\python -m unittest discover tests
```

## Quy ước

- Trạng thái của robot là `(floor, x, y)`: tầng tính từ 0, `x` từ trái sang phải, `y` từ bắc xuống nam.
- Robot đi 4 hướng và đổi tầng bằng thang máy (chi phí 5). Cầu thang chỉ dành cho người.
- Chi phí đi vào ô: sàn thường 1, thảm 2, khu vực đông người 3.
