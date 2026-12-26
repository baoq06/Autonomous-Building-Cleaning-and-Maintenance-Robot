# Danh sách model và tầng sử dụng

File này do `node web/models/thong-ke.mjs` ghi ra từ `danh-sach.json`, `web/bitexco/js/layouts.js` và `web/bitexco/js/layouts-grid.js`, đừng sửa tay. Trang xem model (`xem_model.bat`) luôn hiện số liệu mới nhất.

Số trong cột tầng là số cái trên **mỗi tầng**, ô trống là không dùng. Muốn thêm, bớt hoặc dời thì sửa dòng `f.place("tên trong mã", ...)` trong `layouts.js`.

## Tất cả 65 model

| ID | Tên | Tên trong mã | Nguồn | B1–B3 | T1 | T2–T4 | T5–T6 | T7–T8 | T9 | T10–T26 | T27–T48 | T49 | T50–T51 | T52 | T53–T65 | T66–T68 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| M001 | Ghế bành | `armchair` | Modern Furniture Pack |  | 1 |  |  |  |  |  |  |  |  |  |  |  |
| M002 | Ghế thư giãn khung thép | `lounge_chair` | Modern Furniture Pack |  | 1 |  |  |  |  |  |  |  | 1 | 2 |  |  |
| M003 | Sofa 3 chỗ | `sofa` | Modern Furniture Pack |  | 2 |  |  |  |  | 1 |  |  |  | 2 |  |  |
| M004 | Sofa lớn ghép 3 khối | `corner_sofa` | Modern Furniture Pack |  | 1 |  |  |  |  |  |  |  | 1 | 1 |  |  |
| M005 | Quầy lễ tân | `reception` | Modern Furniture Pack |  | 1 |  |  |  |  |  |  |  |  |  |  |  |
| M006 | Bàn khung thép | `console_table` | Modern Furniture Pack |  | 1 |  |  |  |  |  |  |  |  |  |  |  |
| M007 | Bàn trà | `coffee_table` | Modern Furniture Pack |  | 2 |  |  |  |  | 1 |  |  | 1 | 2 |  |  |
| M008 | Bàn cao mặt gỗ | `high_table` | Modern Furniture Pack |  |  |  |  |  |  | 2 |  |  |  | 1 |  |  |
| M009 | Ghế xoay văn phòng | `office_chair` | Office Chair Modern |  | 2 |  |  |  |  | 48 |  | 2 |  |  |  |  |
| M010 | Bộ máy tính | `computer` | PSX Modern Computer |  |  |  |  |  |  | 42 |  |  |  |  |  |  |
| M011 | Màn hình rời | `monitor` | Tự dựng |  | 2 |  |  |  |  |  |  |  |  |  |  |  |
| M012 | Bàn làm việc | `office_desk` | Tự dựng |  |  |  |  |  |  | 42 |  |  |  |  |  |  |
| M013 | Bàn họp | `meeting_table` | Tự dựng |  |  |  |  |  |  | 1 |  |  |  |  |  |  |
| M014 | Màn hình trình chiếu | `tv_stand` | Tự dựng |  |  |  |  |  |  | 1 |  |  |  |  |  |  |
| M015 | Bảng trắng | `whiteboard` | Tự dựng |  |  |  |  |  |  | 1 |  |  |  |  |  |  |
| M016 | Buồng gọi điện | `phone_booth` | Tự dựng |  |  |  |  |  |  | 2 |  |  |  |  |  |  |
| M017 | Máy in | `office_printer` | Tự dựng |  |  |  |  |  |  | 1 |  |  |  |  |  |  |
| M018 | Tủ đồ cá nhân | `locker` | Tự dựng |  |  |  |  | 1 |  | 2 |  |  |  |  |  |  |
| M019 | Quầy pantry | `kitchen_counter` | Tự dựng |  |  |  |  |  |  | 1 |  |  |  |  |  |  |
| M020 | Tủ lạnh | `fridge` | Tự dựng |  |  |  |  |  |  | 1 |  |  |  |  |  |  |
| M021 | Ghế quầy bar | `bar_stool` | Tự dựng |  |  |  |  |  |  | 8 |  |  |  | 18 |  |  |
| M022 | Thùng rác phân loại | `recycle_bin` | Tự dựng |  | 1 |  |  |  |  | 1 |  | 1 |  |  |  |  |
| M023 | Chậu cây cao | `planter_tree` | Tự dựng |  | 3 |  |  |  |  | 6 |  | 6 | 2 | 6 |  |  |
| M024 | Bồn cây dài | `planter_box` | Tự dựng |  | 5 |  |  |  |  | 1 |  |  |  | 1 |  |  |
| M025 | Bồn cây có ghế ngồi | `planter_bench` | Tự dựng |  | 2 |  |  |  |  |  |  |  |  | 1 |  |  |
| M026 | Cổng an ninh | `speed_gate` | Tự dựng |  |  |  |  |  |  |  |  |  |  |  |  |  |
| M027 | Ki-ốt thông tin | `info_kiosk` | Tự dựng |  | 2 |  |  |  |  |  |  | 2 |  |  |  |  |
| M028 | Trạm sạc robot | `charging_dock` | Tự dựng | 3 | 3 |  |  | 2 | 2 | 5 |  | 2 | 2 | 3 |  |  |
| M029 | Kệ kho | `storage_shelf` | Tự dựng |  | 3 |  |  |  |  |  |  |  |  |  |  |  |
| M030 | Vách sau lễ tân | `feature_wall` | Tự dựng |  | 1 |  |  |  |  |  |  |  |  |  |  |  |
| M031 | Cửa chính | `entrance_door` | Tự dựng |  | 1 |  |  |  |  |  |  |  |  |  |  |  |
| M032 | Cụm thang máy | `elevator_bank` | Tự dựng | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 |
| M033 | Cầu thang | `staircase` | Tự dựng | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 |
| M034 | Robot hút bụi | `robot_vacuum` | Robot Vacuum Cleaner Low Poly |  |  |  |  |  |  |  |  |  |  |  |  |  |
| M035 | Robot lau sàn | `robot_mop` | Thành viên nhóm dựng |  |  |  |  |  |  |  |  |  |  |  |  |  |
| M036 | Robot kiểm tra | `robot_inspect` | Robot Vacuum Cleaner Low Poly, thêm cột camera |  |  |  |  |  |  |  |  |  |  |  |  |  |
| M037 | Robot bảo trì đa năng | `robot_maintenance` | Thành viên nhóm dựng |  |  |  |  |  |  |  |  |  |  |  |  |  |
| M038 | Tủ cổng an ninh | `gate_cabinet` | Tự dựng |  | 5 |  |  |  |  |  |  |  |  |  |  |  |
| M039 | Cánh kính cổng an ninh | `gate_wings` | Tự dựng |  | 2 |  |  |  |  |  |  |  |  |  |  |  |
| M040 | Ống nhòm ngắm cảnh | `telescope` | Tự dựng |  |  |  |  |  |  |  |  | 11 |  |  |  |  |
| M041 | Bảng chỉ dẫn toàn cảnh | `view_panel` | Tự dựng |  |  |  |  |  |  |  |  | 6 |  |  |  |  |
| M042 | Sa bàn thành phố | `city_model` | Tự dựng |  |  |  |  |  |  |  |  | 1 |  |  |  |  |
| M043 | Bảng triển lãm | `exhibit_panel` | Tự dựng |  |  |  |  |  |  |  |  | 4 |  |  |  |  |
| M044 | Phông chụp ảnh Skydeck | `photo_backdrop` | Tự dựng |  |  |  |  |  |  |  |  | 1 |  |  |  |  |
| M045 | Bàn bày quà lưu niệm | `souvenir_table` | Tự dựng |  |  |  |  |  |  |  |  | 1 |  |  |  |  |
| M046 | Kệ quà lưu niệm | `souvenir_shelf` | Tự dựng |  |  |  |  |  |  |  |  | 1 |  |  |  |  |
| M047 | Quầy vé | `ticket_counter` | Tự dựng |  |  |  |  |  |  |  |  | 1 |  |  |  |  |
| M048 | Cột dây xếp hàng | `queue_barrier` | Tự dựng |  |  |  |  |  |  |  |  | 2 |  | 1 |  |  |
| M049 | Quầy cà phê | `cafe_counter` | Tự dựng |  |  |  |  |  |  |  |  | 1 |  |  |  |  |
| M050 | Bàn cà phê tròn | `cafe_table` | Tự dựng |  |  |  |  |  |  |  |  | 4 |  |  |  |  |
| M051 | Ghế cà phê | `cafe_chair` | Tự dựng |  |  |  |  |  |  |  |  | 8 |  |  |  |  |
| M052 | Sofa tròn có bồn cây | `island_sofa` | Tự dựng |  |  |  |  |  |  |  |  | 2 |  |  |  |  |
| M053 | Quầy bar | `bar_counter` | Tự dựng |  |  |  |  |  |  |  |  |  |  | 1 |  |  |
| M054 | Tủ rượu sau quầy bar | `bar_shelf` | Tự dựng |  |  |  |  |  |  |  |  |  |  | 1 |  |  |
| M055 | Bàn đứng cocktail | `cocktail_table` | Tự dựng |  |  |  |  |  |  |  |  |  |  | 5 |  |  |
| M056 | Bàn DJ và loa | `dj_booth` | Tự dựng |  |  |  |  |  |  |  |  |  |  | 1 |  |  |
| M057 | Sàn nhảy phát sáng | `dance_floor` | Tự dựng |  |  |  |  |  |  |  |  |  |  | 1 |  |  |
| M058 | Đèn cây cần cong | `floor_lamp` | Tự dựng |  |  |  |  |  | 1 |  |  |  | 1 | 2 |  |  |
| M059 | Bục đón khách Sky Bar | `host_stand` | Tự dựng |  |  |  |  |  |  |  |  |  |  | 1 |  |  |
| M060 | Trực thăng | `helicopter` | Tự dựng |  |  |  |  |  |  |  |  |  |  | 1 |  |  |
| M061 | Sân đáp trực thăng | `helipad` | Tự dựng |  |  |  |  |  |  |  |  |  |  | 1 |  |  |
| M062 | Ống gió | `windsock` | Tự dựng |  |  |  |  |  |  |  |  |  |  | 1 |  |  |
| M063 | Lan can an toàn | `safety_rail` | Tự dựng |  |  |  |  |  |  |  |  |  |  | 5 |  |  |
| M064 | Tủ thiết bị chữa cháy | `safety_cabinet` | Tự dựng |  |  |  |  |  |  |  |  |  |  | 1 |  |  |
| M065 | Xe kéo hành lý | `ground_cart` | Tự dựng |  |  |  |  |  |  |  |  |  |  | 1 |  |  |

## Theo tầng

**B1–B3, Hầm xe & trạm sạc** (3 loại): M028 Trạm sạc robot, M032 Cụm thang máy, M033 Cầu thang.

**T1, Sảnh & lễ tân** (22 loại): M001 Ghế bành, M002 Ghế thư giãn khung thép, M003 Sofa 3 chỗ, M004 Sofa lớn ghép 3 khối, M005 Quầy lễ tân, M006 Bàn khung thép, M007 Bàn trà, M009 Ghế xoay văn phòng, M011 Màn hình rời, M022 Thùng rác phân loại, M023 Chậu cây cao, M024 Bồn cây dài, M025 Bồn cây có ghế ngồi, M027 Ki-ốt thông tin, M028 Trạm sạc robot, M029 Kệ kho, M030 Vách sau lễ tân, M031 Cửa chính, M032 Cụm thang máy, M033 Cầu thang, M038 Tủ cổng an ninh, M039 Cánh kính cổng an ninh.

**T2–T4, Trung tâm thương mại** (2 loại): M032 Cụm thang máy, M033 Cầu thang.

**T5–T6, Khu ăn uống** (2 loại): M032 Cụm thang máy, M033 Cầu thang.

**T7–T8, Lớp học** (4 loại): M018 Tủ đồ cá nhân, M028 Trạm sạc robot, M032 Cụm thang máy, M033 Cầu thang.

**T9, Thư viện** (4 loại): M028 Trạm sạc robot, M032 Cụm thang máy, M033 Cầu thang, M058 Đèn cây cần cong.

**T10–T26, Văn phòng mở** (21 loại): M003 Sofa 3 chỗ, M007 Bàn trà, M008 Bàn cao mặt gỗ, M009 Ghế xoay văn phòng, M010 Bộ máy tính, M012 Bàn làm việc, M013 Bàn họp, M014 Màn hình trình chiếu, M015 Bảng trắng, M016 Buồng gọi điện, M017 Máy in, M018 Tủ đồ cá nhân, M019 Quầy pantry, M020 Tủ lạnh, M021 Ghế quầy bar, M022 Thùng rác phân loại, M023 Chậu cây cao, M024 Bồn cây dài, M028 Trạm sạc robot, M032 Cụm thang máy, M033 Cầu thang.

**T27–T48, Văn phòng chia phòng** (2 loại): M032 Cụm thang máy, M033 Cầu thang.

**T49, Đài quan sát Skydeck** (20 loại): M009 Ghế xoay văn phòng, M022 Thùng rác phân loại, M023 Chậu cây cao, M027 Ki-ốt thông tin, M028 Trạm sạc robot, M032 Cụm thang máy, M033 Cầu thang, M040 Ống nhòm ngắm cảnh, M041 Bảng chỉ dẫn toàn cảnh, M042 Sa bàn thành phố, M043 Bảng triển lãm, M044 Phông chụp ảnh Skydeck, M045 Bàn bày quà lưu niệm, M046 Kệ quà lưu niệm, M047 Quầy vé, M048 Cột dây xếp hàng, M049 Quầy cà phê, M050 Bàn cà phê tròn, M051 Ghế cà phê, M052 Sofa tròn có bồn cây.

**T50–T51, Nhà hàng VIP** (8 loại): M002 Ghế thư giãn khung thép, M004 Sofa lớn ghép 3 khối, M007 Bàn trà, M023 Chậu cây cao, M028 Trạm sạc robot, M032 Cụm thang máy, M033 Cầu thang, M058 Đèn cây cần cong.

**T52, Sân trực thăng & Sky Bar** (26 loại): M002 Ghế thư giãn khung thép, M003 Sofa 3 chỗ, M004 Sofa lớn ghép 3 khối, M007 Bàn trà, M008 Bàn cao mặt gỗ, M021 Ghế quầy bar, M023 Chậu cây cao, M024 Bồn cây dài, M025 Bồn cây có ghế ngồi, M028 Trạm sạc robot, M032 Cụm thang máy, M033 Cầu thang, M048 Cột dây xếp hàng, M053 Quầy bar, M054 Tủ rượu sau quầy bar, M055 Bàn đứng cocktail, M056 Bàn DJ và loa, M057 Sàn nhảy phát sáng, M058 Đèn cây cần cong, M059 Bục đón khách Sky Bar, M060 Trực thăng, M061 Sân đáp trực thăng, M062 Ống gió, M063 Lan can an toàn, M064 Tủ thiết bị chữa cháy, M065 Xe kéo hành lý.

**T53–T65, Văn phòng cao cấp** (2 loại): M032 Cụm thang máy, M033 Cầu thang.

**T66–T68, Tầng kỹ thuật & mái** (2 loại): M032 Cụm thang máy, M033 Cầu thang.

**Chưa dùng ở tầng nào** (5 loại): M026 Cổng an ninh, M034 Robot hút bụi, M035 Robot lau sàn, M036 Robot kiểm tra, M037 Robot bảo trì đa năng.

Bốn layout trong `layouts.js` (T1, T10–T26, T49, T52) dựng bằng bộ model này. Chín layout trong `layouts-grid.js` chủ yếu dùng hình vẽ riêng trong `web/bitexco/js/furniture.js`, nên cột của các tầng đó gần như trống. Robot chạy trong Bitexco cũng vẽ riêng.
