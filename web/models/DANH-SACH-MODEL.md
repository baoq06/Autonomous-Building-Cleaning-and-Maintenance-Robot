# Danh sách model và tầng sử dụng

File này do `node web/models/thong-ke.mjs` ghi ra từ `danh-sach.json`, `web/bitexco/js/layouts.js` và `web/bitexco/js/layouts-grid.js`, đừng sửa tay. Trang xem model (`xem_model.bat`) luôn hiện số liệu mới nhất.

Số trong cột tầng là số cái trên **mỗi tầng**, ô trống là không dùng. Cột *Cả tòa nhà* cộng đủ 71 tầng. Số người đổi theo từng tầng nên `mkPersonIndoor` là số tối đa. Rác, vết bẩn, sự cố (M108–M118) và biển báo sàn ướt sinh ngẫu nhiên nên cũng là số tối đa; cột tầng cho biết chúng tự xuất hiện ở đâu, còn người dùng đặt được loại nào lên tầng nào cũng được.

Tên trong mã bắt đầu bằng `mk` là đồ vẽ bằng mã, gọi qua `web/bitexco/js/furniture.js` hoặc `mess.js`, còn lại là file trong `glb/`. Nguồn ghi *bản dựng lại* là model đã thay cho bản đơn giản trước đây, ID giữ nguyên. Muốn thêm, bớt hoặc dời thì sửa `layouts.js` (T1, T10–T26, T49, T52) hoặc `layouts-grid.js` (các tầng khác); với rác, vết bẩn và sự cố thì sửa `POOLS` trong `tasks.js`.

## Tất cả 118 model

| ID | Tên | Tên trong mã | Nguồn | Cả tòa nhà | B1–B3 | T1 | T2–T4 | T5–T6 | T7–T8 | T9 | T10–T26 | T27–T48 | T49 | T50–T51 | T52 | T53–T65 | T66–T68 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| M001 | Ghế bành | `armchair` | Modern Furniture Pack | 1 |  | 1 |  |  |  |  |  |  |  |  |  |  |  |
| M002 | Ghế thư giãn khung thép | `lounge_chair` | Modern Furniture Pack | 5 |  | 1 |  |  |  |  |  |  |  | 1 | 2 |  |  |
| M003 | Sofa 3 chỗ | `sofa` | Modern Furniture Pack | 21 |  | 2 |  |  |  |  | 1 |  |  |  | 2 |  |  |
| M004 | Sofa lớn ghép 3 khối | `corner_sofa` | Modern Furniture Pack | 4 |  | 1 |  |  |  |  |  |  |  | 1 | 1 |  |  |
| M005 | Quầy lễ tân | `reception` | Modern Furniture Pack | 1 |  | 1 |  |  |  |  |  |  |  |  |  |  |  |
| M006 | Bàn khung thép | `console_table` | Modern Furniture Pack | 1 |  | 1 |  |  |  |  |  |  |  |  |  |  |  |
| M007 | Bàn trà | `coffee_table` | Modern Furniture Pack | 23 |  | 2 |  |  |  |  | 1 |  |  | 1 | 2 |  |  |
| M008 | Bàn cao mặt gỗ | `high_table` | Modern Furniture Pack | 35 |  |  |  |  |  |  | 2 |  |  |  | 1 |  |  |
| M009 | Ghế xoay văn phòng | `office_chair` | Office Chair Modern | 820 |  | 2 |  |  |  |  | 48 |  | 2 |  |  |  |  |
| M010 | Bộ máy tính | `computer` | PSX Modern Computer | 714 |  |  |  |  |  |  | 42 |  |  |  |  |  |  |
| M011 | Màn hình rời | `monitor` | Tự dựng | 2 |  | 2 |  |  |  |  |  |  |  |  |  |  |  |
| M012 | Bàn làm việc | `office_desk` | Tự dựng | 714 |  |  |  |  |  |  | 42 |  |  |  |  |  |  |
| M013 | Bàn họp | `meeting_table` | Tự dựng | 17 |  |  |  |  |  |  | 1 |  |  |  |  |  |  |
| M014 | Màn hình trình chiếu | `tv_stand` | Tự dựng | 17 |  |  |  |  |  |  | 1 |  |  |  |  |  |  |
| M015 | Bảng trắng | `whiteboard` | Tự dựng | 17 |  |  |  |  |  |  | 1 |  |  |  |  |  |  |
| M016 | Buồng gọi điện | `phone_booth` | Tự dựng | 34 |  |  |  |  |  |  | 2 |  |  |  |  |  |  |
| M017 | Máy in | `office_printer` | Tự dựng | 17 |  |  |  |  |  |  | 1 |  |  |  |  |  |  |
| M018 | Tủ đồ cá nhân | `locker` | Tự dựng | 36 |  |  |  |  | 1 |  | 2 |  |  |  |  |  |  |
| M019 | Quầy pantry | `kitchen_counter` | Tự dựng | 17 |  |  |  |  |  |  | 1 |  |  |  |  |  |  |
| M020 | Tủ lạnh | `fridge` | Tự dựng | 17 |  |  |  |  |  |  | 1 |  |  |  |  |  |  |
| M021 | Ghế quầy bar | `bar_stool` | Tự dựng | 154 |  |  |  |  |  |  | 8 |  |  |  | 18 |  |  |
| M022 | Thùng rác phân loại | `recycle_bin` | Tự dựng | 19 |  | 1 |  |  |  |  | 1 |  | 1 |  |  |  |  |
| M023 | Chậu cây cao | `planter_tree` | Tự dựng | 121 |  | 3 |  |  |  |  | 6 |  | 6 | 2 | 6 |  |  |
| M024 | Bồn cây dài | `planter_box` | Tự dựng | 23 |  | 5 |  |  |  |  | 1 |  |  |  | 1 |  |  |
| M025 | Bồn cây có ghế ngồi | `planter_bench` | Tự dựng | 3 |  | 2 |  |  |  |  |  |  |  |  | 1 |  |  |
| M026 | Cổng an ninh | `speed_gate` | Tự dựng |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| M027 | Ki-ốt thông tin | `info_kiosk` | Tự dựng | 4 |  | 2 |  |  |  |  |  |  | 2 |  |  |  |  |
| M028 | Trạm sạc robot | `charging_dock` | Tự dựng | 112 | 3 | 3 |  |  | 2 | 2 | 5 |  | 2 | 2 | 3 |  |  |
| M029 | Kệ kho | `storage_shelf` | Tự dựng | 3 |  | 3 |  |  |  |  |  |  |  |  |  |  |  |
| M030 | Vách sau lễ tân | `feature_wall` | Tự dựng | 1 |  | 1 |  |  |  |  |  |  |  |  |  |  |  |
| M031 | Cửa chính | `entrance_door` | Tự dựng | 1 |  | 1 |  |  |  |  |  |  |  |  |  |  |  |
| M032 | Cụm thang máy | `elevator_bank` | Tự dựng | 71 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 |
| M033 | Cầu thang | `staircase` | Tự dựng | 71 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 |
| M034 | Robot hút bụi | `robot_vacuum` | Robot Vacuum Cleaner Low Poly |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| M035 | Robot lau sàn | `robot_mop` | Thành viên nhóm dựng |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| M036 | Robot kiểm tra | `robot_inspect` | Robot Vacuum Cleaner Low Poly, thêm cột camera |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| M037 | Robot bảo trì đa năng | `robot_maintenance` | Thành viên nhóm dựng |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| M038 | Tủ cổng an ninh | `gate_cabinet` | Tự dựng | 5 |  | 5 |  |  |  |  |  |  |  |  |  |  |  |
| M039 | Cánh kính cổng an ninh | `gate_wings` | Tự dựng | 2 |  | 2 |  |  |  |  |  |  |  |  |  |  |  |
| M040 | Ống nhòm ngắm cảnh | `telescope` | Tự dựng | 11 |  |  |  |  |  |  |  |  | 11 |  |  |  |  |
| M041 | Bảng chỉ dẫn toàn cảnh | `view_panel` | Tự dựng | 6 |  |  |  |  |  |  |  |  | 6 |  |  |  |  |
| M042 | Sa bàn thành phố | `city_model` | Tự dựng | 1 |  |  |  |  |  |  |  |  | 1 |  |  |  |  |
| M043 | Bảng triển lãm | `exhibit_panel` | Tự dựng | 4 |  |  |  |  |  |  |  |  | 4 |  |  |  |  |
| M044 | Phông chụp ảnh Skydeck | `photo_backdrop` | Tự dựng | 1 |  |  |  |  |  |  |  |  | 1 |  |  |  |  |
| M045 | Bàn bày quà lưu niệm | `souvenir_table` | Tự dựng | 1 |  |  |  |  |  |  |  |  | 1 |  |  |  |  |
| M046 | Kệ quà lưu niệm | `souvenir_shelf` | Tự dựng | 1 |  |  |  |  |  |  |  |  | 1 |  |  |  |  |
| M047 | Quầy vé | `ticket_counter` | Tự dựng | 1 |  |  |  |  |  |  |  |  | 1 |  |  |  |  |
| M048 | Cột dây xếp hàng | `queue_barrier` | Tự dựng | 3 |  |  |  |  |  |  |  |  | 2 |  | 1 |  |  |
| M049 | Quầy cà phê | `cafe_counter` | Tự dựng | 1 |  |  |  |  |  |  |  |  | 1 |  |  |  |  |
| M050 | Bàn cà phê tròn | `cafe_table` | Tự dựng | 4 |  |  |  |  |  |  |  |  | 4 |  |  |  |  |
| M051 | Ghế cà phê | `cafe_chair` | Tự dựng | 8 |  |  |  |  |  |  |  |  | 8 |  |  |  |  |
| M052 | Sofa tròn có bồn cây | `island_sofa` | Tự dựng | 2 |  |  |  |  |  |  |  |  | 2 |  |  |  |  |
| M053 | Quầy bar | `bar_counter` | Tự dựng | 1 |  |  |  |  |  |  |  |  |  |  | 1 |  |  |
| M054 | Tủ rượu sau quầy bar | `bar_shelf` | Tự dựng | 1 |  |  |  |  |  |  |  |  |  |  | 1 |  |  |
| M055 | Bàn đứng cocktail | `cocktail_table` | Tự dựng | 5 |  |  |  |  |  |  |  |  |  |  | 5 |  |  |
| M056 | Bàn DJ và loa | `dj_booth` | Tự dựng | 1 |  |  |  |  |  |  |  |  |  |  | 1 |  |  |
| M057 | Sàn nhảy phát sáng | `dance_floor` | Tự dựng | 1 |  |  |  |  |  |  |  |  |  |  | 1 |  |  |
| M058 | Đèn cây cần cong | `floor_lamp` | Tự dựng | 5 |  |  |  |  |  | 1 |  |  |  | 1 | 2 |  |  |
| M059 | Bục đón khách Sky Bar | `host_stand` | Tự dựng | 1 |  |  |  |  |  |  |  |  |  |  | 1 |  |  |
| M060 | Trực thăng | `helicopter` | Tự dựng | 1 |  |  |  |  |  |  |  |  |  |  | 1 |  |  |
| M061 | Sân đáp trực thăng | `helipad` | Tự dựng | 1 |  |  |  |  |  |  |  |  |  |  | 1 |  |  |
| M062 | Ống gió | `windsock` | Tự dựng | 1 |  |  |  |  |  |  |  |  |  |  | 1 |  |  |
| M063 | Lan can an toàn | `safety_rail` | Tự dựng | 5 |  |  |  |  |  |  |  |  |  |  | 5 |  |  |
| M064 | Tủ thiết bị chữa cháy | `safety_cabinet` | Tự dựng | 1 |  |  |  |  |  |  |  |  |  |  | 1 |  |  |
| M065 | Xe kéo hành lý | `ground_cart` | Tự dựng | 1 |  |  |  |  |  |  |  |  |  |  | 1 |  |  |
| M066 | Ô tô | `mkCar` | Tự dựng (bản dựng lại) | 24 | 8 |  |  |  |  |  |  |  |  |  |  |  |  |
| M067 | Dãy 3 xe máy | `mkMotorbikes` | Tự dựng (bản dựng lại) | 21 | 7 |  |  |  |  |  |  |  |  |  |  |  |  |
| M068 | Cột hầm xe | `mkPillar` | Tự dựng (bản dựng lại) | 6 | 2 |  |  |  |  |  |  |  |  |  |  |  |  |
| M069 | Chốt bảo vệ | `mkGuardBooth` | Tự dựng (bản dựng lại) | 3 | 1 |  |  |  |  |  |  |  |  |  |  |  |  |
| M070 | Giá treo quần áo | `mkClothesRack` | Tự dựng (bản dựng lại) | 12 |  |  | 4 |  |  |  |  |  |  |  |  |  |  |
| M071 | Bàn trưng bày hàng | `mkDisplayTable` | Tự dựng (bản dựng lại) | 15 |  |  | 5 |  |  |  |  |  |  |  |  |  |  |
| M072 | Bàn trưng bày điện máy | `mkGadgetTable` | Tự dựng (bản dựng lại) | 12 |  |  | 4 |  |  |  |  |  |  |  |  |  |  |
| M073 | Quầy thu ngân, thủ thư | `mkCheckout` | Tự dựng (bản dựng lại) | 7 |  |  | 2 |  |  | 1 |  |  |  |  |  |  |  |
| M074 | Ki-ốt bán hàng | `mkKiosk` | Tự dựng (bản dựng lại) | 3 |  |  | 1 |  |  |  |  |  |  |  |  |  |  |
| M075 | Kệ sách | `mkBookshelf` | Tự dựng (bản dựng lại) | 33 |  |  | 4 |  |  | 8 |  |  |  |  |  | 1 |  |
| M076 | Kệ sách thấp hai mặt | `mkBookStack` | Tự dựng (bản dựng lại) | 12 |  |  |  |  |  | 12 |  |  |  |  |  |  |  |
| M077 | Chậu cây tròn | `mkPlant` | Tự dựng (bản dựng lại) | 46 |  |  | 2 |  | 2 | 1 |  | 1 |  |  |  | 1 |  |
| M078 | Quầy món ăn | `mkFoodStall` | Tự dựng (bản dựng lại) | 6 |  |  |  | 3 |  |  |  |  |  |  |  |  |  |
| M079 | Bàn ăn tròn kèm 4 ghế | `mkDiningSet` | Tự dựng (bản dựng lại) | 28 |  |  |  | 14 |  |  |  |  |  |  |  |  |  |
| M080 | Quầy trả khay | `mkTrayStation` | Tự dựng (bản dựng lại) | 2 |  |  |  | 1 |  |  |  |  |  |  |  |  |  |
| M081 | Bàn tiệc VIP kèm 4 ghế nhung | `mkFineTable` | Tự dựng (bản dựng lại) | 10 |  |  |  |  |  |  |  |  |  | 5 |  |  |  |
| M082 | Bàn dài phòng VIP | `mkBanquetTable` | Tự dựng (bản dựng lại) | 4 |  |  |  |  |  |  |  |  |  | 2 |  |  |  |
| M083 | Ghế bọc cong kèm bàn | `mkBooth` | Tự dựng (bản dựng lại) | 4 |  |  |  |  |  |  |  |  |  | 2 |  |  |  |
| M084 | Đàn piano | `mkGrandPiano` | Tự dựng (bản dựng lại) | 2 |  |  |  |  |  |  |  |  |  | 1 |  |  |  |
| M085 | Tủ rượu vang | `mkWineWall` | Tự dựng (bản dựng lại) | 4 |  |  |  |  |  |  |  |  |  | 2 |  |  |  |
| M086 | Bục đón khách VIP | `mkHostDesk` | Tự dựng (bản dựng lại) | 2 |  |  |  |  |  |  |  |  |  | 1 |  |  |  |
| M087 | Bàn ghế học sinh | `mkStudentDesk` | Tự dựng (bản dựng lại) | 36 |  |  |  |  | 18 |  |  |  |  |  |  |  |  |
| M088 | Bảng lớp học | `mkBoard` | Tự dựng (bản dựng lại) | 4 |  |  |  |  | 2 |  |  |  |  |  |  |  |  |
| M089 | Bàn làm việc hai màn hình kèm ghế | `mkOfficeDesk` | Tự dựng (bản dựng lại) | 186 |  |  |  |  | 2 | 2 |  | 7 |  |  |  | 2 |  |
| M090 | Bàn giám đốc | `mkExecDesk` | Tự dựng (bản dựng lại) | 35 |  |  |  |  |  |  |  | 1 |  |  |  | 1 |  |
| M091 | Bàn họp kèm ghế | `mkMeetingTable` | Tự dựng (bản dựng lại) | 35 |  |  |  |  |  |  |  | 1 |  |  |  | 1 |  |
| M092 | Bàn đọc sách có đèn | `mkReadingTable` | Tự dựng (bản dựng lại) | 4 |  |  |  |  |  | 4 |  |  |  |  |  |  |  |
| M093 | Ghế bành bọc nỉ | `mkArmchair` | Tự dựng (bản dựng lại) | 41 |  |  |  |  |  | 2 |  |  |  |  |  | 3 |  |
| M094 | Sofa nâu kèm gối | `mkSofa` | Tự dựng (bản dựng lại) | 13 |  |  |  |  |  |  |  |  |  |  |  | 1 |  |
| M095 | Bàn trà mặt kính | `mkTable` | Tự dựng (bản dựng lại) | 13 |  |  |  |  |  |  |  |  |  |  |  | 1 |  |
| M096 | Tủ hồ sơ | `mkCabinet` | Tự dựng (bản dựng lại) | 22 |  |  |  |  |  |  |  | 1 |  |  |  |  |  |
| M097 | Tủ máy chủ | `mkServerRack` | Tự dựng (bản dựng lại) | 132 |  |  |  |  |  |  |  | 6 |  |  |  |  |  |
| M098 | Máy lạnh trung tâm | `mkChiller` | Tự dựng (bản dựng lại) | 9 |  |  |  |  |  |  |  |  |  |  |  |  | 3 |
| M099 | Bồn nước | `mkWaterTank` | Tự dựng (bản dựng lại) | 9 |  |  |  |  |  |  |  |  |  |  |  |  | 3 |
| M100 | Máy bơm | `mkPump` | Tự dựng (bản dựng lại) | 6 |  |  |  |  |  |  |  |  |  |  |  |  | 2 |
| M101 | Tủ điện chính | `mkElectricCabinet` | Tự dựng (bản dựng lại) | 9 |  |  |  |  |  |  |  |  |  |  |  |  | 3 |
| M102 | Robot QuietClean | `mkRobot:quiet_clean` | Tự dựng (bản dựng lại) | 85 | 1 | 1 | 1 | 1 | 1 | 1 | 2 | 1 | 1 | 1 | 1 | 1 |  |
| M103 | Robot HeavyClean | `mkRobot:heavy_clean` | Tự dựng (bản dựng lại) | 85 | 1 | 1 | 1 | 1 | 1 | 1 | 2 | 1 | 1 | 1 | 1 | 1 |  |
| M104 | Robot MaintBot | `mkRobot:maint_bot` | Tự dựng (bản dựng lại) | 71 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 |
| M105 | Người trong tòa nhà | `mkPersonIndoor` | Tự dựng (bản dựng lại) | 269 | 2 | 4 | 6 | 6 | 5 | 4 | 6 | 3 | 6 | 5 | 5 | 2 |  |
| M106 | Biển báo sàn ướt | `mkWetSign` | Tự dựng (bản dựng lại) | 105 | 1 | 2 | 1 | 1 | 1 | 2 | 1 | 2 | 1 | 1 | 1 | 2 |  |
| M107 | Cột cờ Việt Nam | `mkFlag` | Tự dựng (bản dựng lại) | 1 |  |  |  |  |  |  |  |  |  |  | 1 |  |  |
| M108 | Rác: giấy vụn | `mkPaperTrash` | Tự dựng | 111 |  | 2 | 2 | 2 | 2 | 2 | 1 | 2 | 2 | 2 |  | 2 |  |
| M109 | Rác: lon, ly và chai nhựa | `mkPackagingTrash` | Tự dựng | 39 | 2 | 2 | 2 | 2 |  |  | 1 |  | 2 |  | 2 |  |  |
| M110 | Rác: bụi và lá khô | `mkDustTrash` | Tự dựng | 105 | 2 |  |  |  | 2 | 2 | 1 | 2 |  | 2 | 2 | 2 |  |
| M111 | Vết bẩn: bùn đất | `mkMudStain` | Tự dựng | 27 | 1 | 2 |  |  | 1 | 2 | 1 |  | 1 |  |  |  |  |
| M112 | Vết bẩn: thức ăn đổ | `mkFoodStain` | Tự dựng | 98 |  |  | 1 | 1 | 1 |  | 1 | 2 | 1 | 1 | 1 | 2 |  |
| M113 | Vết bẩn: vũng nước | `mkPuddleStain` | Tự dựng | 105 | 1 | 2 | 1 | 1 | 1 | 2 | 1 | 2 | 1 | 1 | 1 | 2 |  |
| M114 | Vết bẩn: mảnh chai vỡ | `mkGlassStain` | Tự dựng | 11 | 1 |  | 1 | 1 |  |  |  |  |  | 1 | 1 |  |  |
| M115 | Sự cố: đám cháy nhỏ | `mkFireFault` | Tự dựng | 53 | 1 |  | 1 | 1 |  |  | 1 | 1 |  | 1 | 1 |  | 1 |
| M116 | Sự cố: chập điện | `mkShortFault` | Tự dựng | 54 | 1 | 1 | 1 |  | 1 | 1 | 1 | 1 | 1 |  | 1 |  | 1 |
| M117 | Sự cố: rò ống nước | `mkLeakFault` | Tự dựng | 21 | 1 |  |  | 1 |  |  |  |  |  |  |  | 1 | 1 |
| M118 | Sự cố: đèn trần rơi | `mkLampFault` | Tự dựng | 40 |  | 1 | 1 |  | 1 | 1 | 1 |  | 1 | 1 |  | 1 |  |

## Theo tầng

**B1–B3, Hầm xe & trạm sạc** (20 loại): M028 Trạm sạc robot (3), M032 Cụm thang máy (1), M033 Cầu thang (1), M066 Ô tô (8), M067 Dãy 3 xe máy (7), M068 Cột hầm xe (2), M069 Chốt bảo vệ (1), M102 Robot QuietClean (1), M103 Robot HeavyClean (1), M104 Robot MaintBot (1), M105 Người trong tòa nhà (2), M106 Biển báo sàn ướt (1), M109 Rác: lon, ly và chai nhựa (2), M110 Rác: bụi và lá khô (2), M111 Vết bẩn: bùn đất (1), M113 Vết bẩn: vũng nước (1), M114 Vết bẩn: mảnh chai vỡ (1), M115 Sự cố: đám cháy nhỏ (1), M116 Sự cố: chập điện (1), M117 Sự cố: rò ống nước (1).

**T1, Sảnh & lễ tân** (33 loại): M001 Ghế bành (1), M002 Ghế thư giãn khung thép (1), M003 Sofa 3 chỗ (2), M004 Sofa lớn ghép 3 khối (1), M005 Quầy lễ tân (1), M006 Bàn khung thép (1), M007 Bàn trà (2), M009 Ghế xoay văn phòng (2), M011 Màn hình rời (2), M022 Thùng rác phân loại (1), M023 Chậu cây cao (3), M024 Bồn cây dài (5), M025 Bồn cây có ghế ngồi (2), M027 Ki-ốt thông tin (2), M028 Trạm sạc robot (3), M029 Kệ kho (3), M030 Vách sau lễ tân (1), M031 Cửa chính (1), M032 Cụm thang máy (1), M033 Cầu thang (1), M038 Tủ cổng an ninh (5), M039 Cánh kính cổng an ninh (2), M102 Robot QuietClean (1), M103 Robot HeavyClean (1), M104 Robot MaintBot (1), M105 Người trong tòa nhà (4), M106 Biển báo sàn ướt (2), M108 Rác: giấy vụn (2), M109 Rác: lon, ly và chai nhựa (2), M111 Vết bẩn: bùn đất (2), M113 Vết bẩn: vũng nước (2), M116 Sự cố: chập điện (1), M118 Sự cố: đèn trần rơi (1).

**T2–T4, Trung tâm thương mại** (22 loại): M032 Cụm thang máy (1), M033 Cầu thang (1), M070 Giá treo quần áo (4), M071 Bàn trưng bày hàng (5), M072 Bàn trưng bày điện máy (4), M073 Quầy thu ngân, thủ thư (2), M074 Ki-ốt bán hàng (1), M075 Kệ sách (4), M077 Chậu cây tròn (2), M102 Robot QuietClean (1), M103 Robot HeavyClean (1), M104 Robot MaintBot (1), M105 Người trong tòa nhà (6), M106 Biển báo sàn ướt (1), M108 Rác: giấy vụn (2), M109 Rác: lon, ly và chai nhựa (2), M112 Vết bẩn: thức ăn đổ (1), M113 Vết bẩn: vũng nước (1), M114 Vết bẩn: mảnh chai vỡ (1), M115 Sự cố: đám cháy nhỏ (1), M116 Sự cố: chập điện (1), M118 Sự cố: đèn trần rơi (1).

**T5–T6, Khu ăn uống** (17 loại): M032 Cụm thang máy (1), M033 Cầu thang (1), M078 Quầy món ăn (3), M079 Bàn ăn tròn kèm 4 ghế (14), M080 Quầy trả khay (1), M102 Robot QuietClean (1), M103 Robot HeavyClean (1), M104 Robot MaintBot (1), M105 Người trong tòa nhà (6), M106 Biển báo sàn ướt (1), M108 Rác: giấy vụn (2), M109 Rác: lon, ly và chai nhựa (2), M112 Vết bẩn: thức ăn đổ (1), M113 Vết bẩn: vũng nước (1), M114 Vết bẩn: mảnh chai vỡ (1), M115 Sự cố: đám cháy nhỏ (1), M117 Sự cố: rò ống nước (1).

**T7–T8, Lớp học** (20 loại): M018 Tủ đồ cá nhân (1), M028 Trạm sạc robot (2), M032 Cụm thang máy (1), M033 Cầu thang (1), M077 Chậu cây tròn (2), M087 Bàn ghế học sinh (18), M088 Bảng lớp học (2), M089 Bàn làm việc hai màn hình kèm ghế (2), M102 Robot QuietClean (1), M103 Robot HeavyClean (1), M104 Robot MaintBot (1), M105 Người trong tòa nhà (5), M106 Biển báo sàn ướt (1), M108 Rác: giấy vụn (2), M110 Rác: bụi và lá khô (2), M111 Vết bẩn: bùn đất (1), M112 Vết bẩn: thức ăn đổ (1), M113 Vết bẩn: vũng nước (1), M116 Sự cố: chập điện (1), M118 Sự cố: đèn trần rơi (1).

**T9, Thư viện** (22 loại): M028 Trạm sạc robot (2), M032 Cụm thang máy (1), M033 Cầu thang (1), M058 Đèn cây cần cong (1), M073 Quầy thu ngân, thủ thư (1), M075 Kệ sách (8), M076 Kệ sách thấp hai mặt (12), M077 Chậu cây tròn (1), M089 Bàn làm việc hai màn hình kèm ghế (2), M092 Bàn đọc sách có đèn (4), M093 Ghế bành bọc nỉ (2), M102 Robot QuietClean (1), M103 Robot HeavyClean (1), M104 Robot MaintBot (1), M105 Người trong tòa nhà (4), M106 Biển báo sàn ướt (2), M108 Rác: giấy vụn (2), M110 Rác: bụi và lá khô (2), M111 Vết bẩn: bùn đất (2), M113 Vết bẩn: vũng nước (2), M116 Sự cố: chập điện (1), M118 Sự cố: đèn trần rơi (1).

**T10–T26, Văn phòng mở** (35 loại): M003 Sofa 3 chỗ (1), M007 Bàn trà (1), M008 Bàn cao mặt gỗ (2), M009 Ghế xoay văn phòng (48), M010 Bộ máy tính (42), M012 Bàn làm việc (42), M013 Bàn họp (1), M014 Màn hình trình chiếu (1), M015 Bảng trắng (1), M016 Buồng gọi điện (2), M017 Máy in (1), M018 Tủ đồ cá nhân (2), M019 Quầy pantry (1), M020 Tủ lạnh (1), M021 Ghế quầy bar (8), M022 Thùng rác phân loại (1), M023 Chậu cây cao (6), M024 Bồn cây dài (1), M028 Trạm sạc robot (5), M032 Cụm thang máy (1), M033 Cầu thang (1), M102 Robot QuietClean (2), M103 Robot HeavyClean (2), M104 Robot MaintBot (1), M105 Người trong tòa nhà (6), M106 Biển báo sàn ướt (1), M108 Rác: giấy vụn (1), M109 Rác: lon, ly và chai nhựa (1), M110 Rác: bụi và lá khô (1), M111 Vết bẩn: bùn đất (1), M112 Vết bẩn: thức ăn đổ (1), M113 Vết bẩn: vũng nước (1), M115 Sự cố: đám cháy nhỏ (1), M116 Sự cố: chập điện (1), M118 Sự cố: đèn trần rơi (1).

**T27–T48, Văn phòng chia phòng** (19 loại): M032 Cụm thang máy (1), M033 Cầu thang (1), M077 Chậu cây tròn (1), M089 Bàn làm việc hai màn hình kèm ghế (7), M090 Bàn giám đốc (1), M091 Bàn họp kèm ghế (1), M096 Tủ hồ sơ (1), M097 Tủ máy chủ (6), M102 Robot QuietClean (1), M103 Robot HeavyClean (1), M104 Robot MaintBot (1), M105 Người trong tòa nhà (3), M106 Biển báo sàn ướt (2), M108 Rác: giấy vụn (2), M110 Rác: bụi và lá khô (2), M112 Vết bẩn: thức ăn đổ (2), M113 Vết bẩn: vũng nước (2), M115 Sự cố: đám cháy nhỏ (1), M116 Sự cố: chập điện (1).

**T49, Đài quan sát Skydeck** (32 loại): M009 Ghế xoay văn phòng (2), M022 Thùng rác phân loại (1), M023 Chậu cây cao (6), M027 Ki-ốt thông tin (2), M028 Trạm sạc robot (2), M032 Cụm thang máy (1), M033 Cầu thang (1), M040 Ống nhòm ngắm cảnh (11), M041 Bảng chỉ dẫn toàn cảnh (6), M042 Sa bàn thành phố (1), M043 Bảng triển lãm (4), M044 Phông chụp ảnh Skydeck (1), M045 Bàn bày quà lưu niệm (1), M046 Kệ quà lưu niệm (1), M047 Quầy vé (1), M048 Cột dây xếp hàng (2), M049 Quầy cà phê (1), M050 Bàn cà phê tròn (4), M051 Ghế cà phê (8), M052 Sofa tròn có bồn cây (2), M102 Robot QuietClean (1), M103 Robot HeavyClean (1), M104 Robot MaintBot (1), M105 Người trong tòa nhà (6), M106 Biển báo sàn ướt (1), M108 Rác: giấy vụn (2), M109 Rác: lon, ly và chai nhựa (2), M111 Vết bẩn: bùn đất (1), M112 Vết bẩn: thức ăn đổ (1), M113 Vết bẩn: vũng nước (1), M116 Sự cố: chập điện (1), M118 Sự cố: đèn trần rơi (1).

**T50–T51, Nhà hàng VIP** (26 loại): M002 Ghế thư giãn khung thép (1), M004 Sofa lớn ghép 3 khối (1), M007 Bàn trà (1), M023 Chậu cây cao (2), M028 Trạm sạc robot (2), M032 Cụm thang máy (1), M033 Cầu thang (1), M058 Đèn cây cần cong (1), M081 Bàn tiệc VIP kèm 4 ghế nhung (5), M082 Bàn dài phòng VIP (2), M083 Ghế bọc cong kèm bàn (2), M084 Đàn piano (1), M085 Tủ rượu vang (2), M086 Bục đón khách VIP (1), M102 Robot QuietClean (1), M103 Robot HeavyClean (1), M104 Robot MaintBot (1), M105 Người trong tòa nhà (5), M106 Biển báo sàn ướt (1), M108 Rác: giấy vụn (2), M110 Rác: bụi và lá khô (2), M112 Vết bẩn: thức ăn đổ (1), M113 Vết bẩn: vũng nước (1), M114 Vết bẩn: mảnh chai vỡ (1), M115 Sự cố: đám cháy nhỏ (1), M118 Sự cố: đèn trần rơi (1).

**T52, Sân trực thăng & Sky Bar** (39 loại): M002 Ghế thư giãn khung thép (2), M003 Sofa 3 chỗ (2), M004 Sofa lớn ghép 3 khối (1), M007 Bàn trà (2), M008 Bàn cao mặt gỗ (1), M021 Ghế quầy bar (18), M023 Chậu cây cao (6), M024 Bồn cây dài (1), M025 Bồn cây có ghế ngồi (1), M028 Trạm sạc robot (3), M032 Cụm thang máy (1), M033 Cầu thang (1), M048 Cột dây xếp hàng (1), M053 Quầy bar (1), M054 Tủ rượu sau quầy bar (1), M055 Bàn đứng cocktail (5), M056 Bàn DJ và loa (1), M057 Sàn nhảy phát sáng (1), M058 Đèn cây cần cong (2), M059 Bục đón khách Sky Bar (1), M060 Trực thăng (1), M061 Sân đáp trực thăng (1), M062 Ống gió (1), M063 Lan can an toàn (5), M064 Tủ thiết bị chữa cháy (1), M065 Xe kéo hành lý (1), M102 Robot QuietClean (1), M103 Robot HeavyClean (1), M104 Robot MaintBot (1), M105 Người trong tòa nhà (5), M106 Biển báo sàn ướt (1), M107 Cột cờ Việt Nam (1), M109 Rác: lon, ly và chai nhựa (2), M110 Rác: bụi và lá khô (2), M112 Vết bẩn: thức ăn đổ (1), M113 Vết bẩn: vũng nước (1), M114 Vết bẩn: mảnh chai vỡ (1), M115 Sự cố: đám cháy nhỏ (1), M116 Sự cố: chập điện (1).

**T53–T65, Văn phòng cao cấp** (21 loại): M032 Cụm thang máy (1), M033 Cầu thang (1), M075 Kệ sách (1), M077 Chậu cây tròn (1), M089 Bàn làm việc hai màn hình kèm ghế (2), M090 Bàn giám đốc (1), M091 Bàn họp kèm ghế (1), M093 Ghế bành bọc nỉ (3), M094 Sofa nâu kèm gối (1), M095 Bàn trà mặt kính (1), M102 Robot QuietClean (1), M103 Robot HeavyClean (1), M104 Robot MaintBot (1), M105 Người trong tòa nhà (2), M106 Biển báo sàn ướt (2), M108 Rác: giấy vụn (2), M110 Rác: bụi và lá khô (2), M112 Vết bẩn: thức ăn đổ (2), M113 Vết bẩn: vũng nước (2), M117 Sự cố: rò ống nước (1), M118 Sự cố: đèn trần rơi (1).

**T66–T68, Tầng kỹ thuật & mái** (10 loại): M032 Cụm thang máy (1), M033 Cầu thang (1), M098 Máy lạnh trung tâm (3), M099 Bồn nước (3), M100 Máy bơm (2), M101 Tủ điện chính (3), M104 Robot MaintBot (1), M115 Sự cố: đám cháy nhỏ (1), M116 Sự cố: chập điện (1), M117 Sự cố: rò ống nước (1).

**Chưa dùng ở tầng nào** (5 loại): M026 Cổng an ninh, M034 Robot hút bụi, M035 Robot lau sàn, M036 Robot kiểm tra, M037 Robot bảo trì đa năng.

Không tính vào đây: tường, vách ngăn, ống kỹ thuật, thảm và vạch sơn, vì chúng được cắt theo từng chỗ chứ không phải model.
