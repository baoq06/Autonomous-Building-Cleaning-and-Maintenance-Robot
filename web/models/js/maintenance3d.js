// Robot bảo trì mặt đất đa năng (Ground Maintenance Robot)
// Quy ước đồng nhất với vacuum3d.js: 1 đơn vị = 1 mét = 1 ô, trục y hướng lên,
// đầu robot hướng +x, gốc (0, 0, 0) nằm giữa đáy bánh xe trên mặt sàn.
import * as THREE from 'three';
import { Batch } from '../../js/batch.js';
import { block, extrude, outline, pose, span } from './shapes.js';

export const MAINT_WHEEL_RADIUS = 0.165;
const TIRE_CORE_R = 0.153;
const TIRE_WIDTH = 0.122;
const WHEEL_Z = 0.3375; // TIRE_WIDTH/2 ≈ 0.0625 => tổng bề rộng 2*(0.3375 + 0.0625) = 0.800 m

export const MAINT_WHEELS = [
  { name: 'wheel_fl', at: [0.26, MAINT_WHEEL_RADIUS, -WHEEL_Z] },
  { name: 'wheel_fr', at: [0.26, MAINT_WHEEL_RADIUS, WHEEL_Z] },
  { name: 'wheel_rl', at: [-0.34, MAINT_WHEEL_RADIUS, -WHEEL_Z] },
  { name: 'wheel_rr', at: [-0.34, MAINT_WHEEL_RADIUS, WHEEL_Z] },
];

// Bảng nét chữ khối tối giản cho logo hông robot (tương tự lettering trong furniture3d.js)
const GLYPH = {
  A: [[0, 0, 0.42, 1], [0.42, 1, 0.84, 0], [0.16, 0.36, 0.68, 0.36]],
  B: [[0, 0, 0, 1], [0, 1, 0.66, 1], [0.66, 1, 0.78, 0.82], [0.78, 0.82, 0.66, 0.54], [0.66, 0.54, 0, 0.54], [0.68, 0.54, 0.84, 0.34], [0.84, 0.34, 0.7, 0], [0.7, 0, 0, 0]],
  C: [[0.82, 0.9, 0.62, 1], [0.62, 1, 0.18, 1], [0.18, 1, 0, 0.78], [0, 0.78, 0, 0.22], [0, 0.22, 0.18, 0], [0.18, 0, 0.62, 0], [0.62, 0, 0.82, 0.12]],
  D: [[0, 0, 0, 1], [0, 1, 0.54, 1], [0.54, 1, 0.82, 0.76], [0.82, 0.76, 0.82, 0.24], [0.82, 0.24, 0.54, 0], [0.54, 0, 0, 0]],
  E: [[0, 0, 0, 1], [0, 1, 0.78, 1], [0, 0.52, 0.64, 0.52], [0, 0, 0.78, 0]],
  G: [[0.82, 0.88, 0.62, 1], [0.62, 1, 0.18, 1], [0.18, 1, 0, 0.78], [0, 0.78, 0, 0.22], [0, 0.22, 0.18, 0], [0.18, 0, 0.76, 0], [0.76, 0, 0.82, 0.44], [0.82, 0.44, 0.46, 0.44]],
  I: [[0.42, 0, 0.42, 1], [0.18, 1, 0.66, 1], [0.18, 0, 0.66, 0]],
  L: [[0, 1, 0, 0], [0, 0, 0.76, 0]],
  M: [[0, 0, 0, 1], [0, 1, 0.42, 0.36], [0.42, 0.36, 0.84, 1], [0.84, 1, 0.84, 0]],
  N: [[0, 0, 0, 1], [0, 1, 0.8, 0], [0.8, 0, 0.8, 1]],
  O: [[0.18, 1, 0.66, 1], [0.66, 1, 0.84, 0.76], [0.84, 0.76, 0.84, 0.24], [0.84, 0.24, 0.66, 0], [0.66, 0, 0.18, 0], [0.18, 0, 0, 0.24], [0, 0.24, 0, 0.76], [0, 0.76, 0.18, 1]],
  R: [[0, 0, 0, 1], [0, 1, 0.68, 1], [0.68, 1, 0.82, 0.78], [0.82, 0.78, 0.68, 0.52], [0.68, 0.52, 0, 0.52], [0.42, 0.52, 0.84, 0]],
  T: [[0, 1, 0.86, 1], [0.43, 1, 0.43, 0]],
  U: [[0, 1, 0, 0.22], [0, 0.22, 0.18, 0], [0.18, 0, 0.64, 0], [0.64, 0, 0.82, 0.22], [0.82, 0.22, 0.82, 1]],
};

// Sắp xếp lại khoảng tọa độ Z theo đúng thứ tự tăng dần khi lấy đối xứng s = -1
const zSpan = (s, a, b) => (s > 0 ? [a, b] : [-b, -a]);

// Vẽ logo tòa nhà + chữ 3D trên mặt phẳng local z = 0 (mặt trước hướng +z)
function drawSideBranding(b, frame) {
  const saved = b.frame;
  b.frame = saved.clone().multiply(frame);

  // Biểu tượng 3 khối tháp màu xanh navy (gọn trong local x ∈ [-0.165, -0.085])
  const lx = -0.125;
  const by = -0.056;
  // Tháp trái thấp
  b.box('m3Navy', 0.020, 0.068, 0.004, lx - 0.026, by, 0);
  // Tháp giữa cao vát đỉnh
  const midTower = outline([[-0.014, 0], [0.014, 0], [0.014, 0.104], [0.002, 0.118], [-0.014, 0.100]]);
  extrude(b, 'm3Navy', midTower, 0.004, pose(lx, by, 0));
  // Tháp phải vừa
  b.box('m3Navy', 0.020, 0.084, 0.004, lx + 0.025, by, 0);
  // Đường nền chân biểu tượng
  b.box('m3Navy', 0.080, 0.008, 0.0045, lx, by - 0.006, 0.0003);
  // Cửa sổ sọc mảnh nền trắng tạo cảm giác kiến trúc
  for (const wx of [-0.026, 0.025]) {
    b.box('m3MaintBody', 0.0036, 0.044, 0.0018, lx + wx, by + 0.014, 0.0025);
  }
  b.box('m3MaintBody', 0.0036, 0.072, 0.0018, lx - 0.005, by + 0.016, 0.0025);
  b.box('m3MaintBody', 0.0036, 0.064, 0.0018, lx + 0.006, by + 0.016, 0.0025);

  // 3 dòng chữ nổi BUILDING / MAINTENANCE / ROBOT (gọn trong local x ∈ [-0.068, +0.158])
  const drawText = (text, startX, y, size, stepScale = 0.84) => {
    const step = size * stepScale;
    const t = size * 0.165;
    const k = size * 0.72;
    [...text].forEach((ch, i) => {
      const strokes = GLYPH[ch];
      if (!strokes) return;
      for (const [x0, y0, x1, y1] of strokes) {
        const dx = (x1 - x0) * k;
        const dy = (y1 - y0) * size;
        b.add(
          'm3Navy',
          new THREE.BoxGeometry(Math.hypot(dx, dy) + t * 0.75, t, 0.004),
          pose(startX + i * step + ((x0 + x1) / 2) * k, y + ((y0 + y1) / 2) * size, 0, 0, 0, Math.atan2(dy, dx)),
        );
      }
    });
  };

  drawText('BUILDING', -0.068, 0.024, 0.030, 0.86);
  drawText('MAINTENANCE', -0.068, -0.012, 0.025, 0.82);
  drawText('ROBOT', -0.068, -0.050, 0.028, 0.86);

  b.frame = saved;
}

// Thanh nối giữa hai tâm khớp (x0, y0) và (x1, y1) trong mặt phẳng XY
function linkBetween(b, mat, x0, y0, x1, y1, width, depth, r = 0.014, zOffset = 0) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx);
  block(b, mat, len, width, depth, pose((x0 + x1) / 2, (y0 + y1) / 2, zOffset, 0, 0, angle), r, 2);
}

// Cụm khớp xoay dọc trục Z gồm vỏ trắng, vòng đệm tối và nắp trục kim loại
function joint(b, x, y, r, width) {
  // Lõi khớp tối ở hai mép bên
  b.add('m3MaintTrim', new THREE.CylinderGeometry(r * 0.94, r * 0.94, width, 28).rotateX(Math.PI / 2), pose(x, y, 0));
  // Vỏ ngoài trắng bo gọn
  b.add('m3MaintBody', new THREE.CylinderGeometry(r, r, width * 0.74, 28).rotateX(Math.PI / 2), pose(x, y, 0));
  // Vành bạc đạn và nắp trục nổi hai bên
  for (const s of [-1, 1]) {
    b.add('m3MaintBody', new THREE.CylinderGeometry(r * 0.78, r * 0.78, 0.014, 24).rotateX(Math.PI / 2), pose(x, y, s * (width / 2 - 0.002)));
    b.add('m3MaintTrim', new THREE.CylinderGeometry(r * 0.62, r * 0.62, 0.018, 24).rotateX(Math.PI / 2), pose(x, y, s * (width / 2 + 0.001)));
    b.add('m3Steel', new THREE.CylinderGeometry(r * 0.34, r * 0.34, 0.022, 20).rotateX(Math.PI / 2), pose(x, y, s * (width / 2 + 0.003)));
  }
}

// Ống trụ nối hai điểm bất kỳ trong không gian 3D
function tubeBetween(b, mat, p0, p1, r, seg = 12) {
  const a = new THREE.Vector3(...p0);
  const c = new THREE.Vector3(...p1);
  const dir = c.clone().sub(a);
  const len = dir.length();
  const mid = a.clone().add(c).multiplyScalar(0.5);
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  b.add(mat, new THREE.CylinderGeometry(r, r, len, seg), new THREE.Matrix4().compose(mid, quat, new THREE.Vector3(1, 1, 1)));
}

// Bánh xe địa hình công nghiệp: tâm tại (0, 0, 0), trục quay quanh Z
export function drawMaintenanceWheel(b) {
  // Thân lốp cao su chính
  b.add('m3Rubber', new THREE.CylinderGeometry(TIRE_CORE_R, TIRE_CORE_R, TIRE_WIDTH, 32).rotateX(Math.PI / 2), pose(0, 0, 0));
  // Vai lốp bo vát hai bên (bề rộng tổng = 0.125 m)
  b.add('m3Rubber', new THREE.CylinderGeometry(0.146, 0.146, 0.125, 32).rotateX(Math.PI / 2), pose(0, 0, 0));

  // 20 cụm gai lốp so le — bội số của 4 giúp gai đáy chạm đúng y = -MAINT_WHEEL_RADIUS (-0.165 m)
  const treadCount = 20;
  const lugThick = 0.018;
  const lugCenterR = MAINT_WHEEL_RADIUS - lugThick / 2; // mặt ngoài đúng 0.165
  for (let i = 0; i < treadCount; i++) {
    const a = (i * Math.PI * 2) / treadCount;
    const cx = lugCenterR * Math.cos(a);
    const cy = lugCenterR * Math.sin(a);
    // Hai dải gai vai trái/phải
    for (const s of [-1, 1]) {
      b.add('m3Rubber', new THREE.BoxGeometry(lugThick, 0.028, 0.036), pose(cx, cy, s * 0.036, 0, 0, a));
    }
    // Gai giữa đặt lệch nhẹ tạo vân bánh địa hình khỏe
    const aMid = a + Math.PI / treadCount;
    b.add(
      'm3Rubber',
      new THREE.BoxGeometry(lugThick * 0.94, 0.024, 0.026),
      pose(lugCenterR * Math.cos(aMid), lugCenterR * Math.sin(aMid), 0, 0, 0, aMid),
    );
  }

  // Mâm la-zăng tối màu đối xứng hai mặt để dùng chung bánh trái/phải
  b.add('m3MaintTrim', new THREE.CylinderGeometry(0.102, 0.102, 0.118, 28).rotateX(Math.PI / 2), pose(0, 0, 0));
  b.add('m3SteelDark', new THREE.CylinderGeometry(0.088, 0.088, 0.126, 28).rotateX(Math.PI / 2), pose(0, 0, 0));
  // Vành viền nổi
  for (const s of [-1, 1]) {
    b.add('m3MaintTrim', new THREE.TorusGeometry(0.095, 0.009, 8, 28), pose(0, 0, s * 0.060));
    b.add('m3Steel', new THREE.TorusGeometry(0.084, 0.0035, 6, 24), pose(0, 0, s * 0.063));
  }
  // 5 chấu mâm + ốc tắc-kê
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    b.add('m3MaintTrim', new THREE.BoxGeometry(0.084, 0.022, 0.128), pose(0.044 * Math.cos(a), 0.044 * Math.sin(a), 0, 0, 0, a));
    for (const s of [-1, 1]) {
      b.add('m3SteelLight', new THREE.CylinderGeometry(0.006, 0.006, 0.012, 8).rotateX(Math.PI / 2), pose(0.029 * Math.cos(a), 0.029 * Math.sin(a), s * 0.066));
    }
  }
  // Moay-ơ trung tâm
  b.add('m3MaintTrim', new THREE.CylinderGeometry(0.040, 0.040, 0.132, 20).rotateX(Math.PI / 2), pose(0, 0, 0));
  b.add('m3SteelDark', new THREE.CylinderGeometry(0.020, 0.020, 0.138, 16).rotateX(Math.PI / 2), pose(0, 0, 0));
}

// Thân robot bảo trì đa năng (không gồm 4 bánh xe quay rời)
export function drawMaintenanceBody(b) {
  // ------------------------------------------------------- 1. Khung gầm, trục bánh & hộc pin
  // Sàn khung chính
  block(b, 'm3MaintTrim', 0.94, 0.21, 0.51, pose(-0.02, 0.24, 0), 0.032, 2);
  // 2 trục truyền động bánh trước / sau
  for (const ax of [-0.34, 0.26]) {
    b.add('m3SteelDark', new THREE.CylinderGeometry(0.034, 0.034, 0.62, 16).rotateX(Math.PI / 2), pose(ax, MAINT_WHEEL_RADIUS, 0));
  }
  // Hộc pin / điện tử hông giữa hai cặp bánh (chừa khe hở rõ với cả 4 lốp)
  block(b, 'm3MaintTrim', 0.21, 0.20, 0.65, pose(-0.04, 0.22, 0), 0.022, 2);
  for (const s of [-1, 1]) {
    // Khung nổi hộc pin hai bên
    span(b, 'm3Hollow', [-0.125, 0.045], [0.155, 0.285], zSpan(s, 0.318, 0.329));
    for (let i = 0; i < 4; i++) {
      const lx = -0.105 + i * 0.042;
      span(b, 'm3MaintTrim', [lx, lx + 0.018], [0.165, 0.275], zSpan(s, 0.322, 0.334), 0.004);
    }
    // Ốp chắn gầm thấp phía trước và sau hộc pin
    span(b, 'm3SteelDark', [-0.135, 0.055], [0.125, 0.145], zSpan(s, 0.26, 0.315), 0.006);
  }
  // Cản gầm dưới phía trước + lưới tản nhiệt
  block(b, 'm3MaintTrim', 0.10, 0.125, 0.56, pose(0.465, 0.215, 0), 0.022, 2);
  span(b, 'm3Hollow', [0.506, 0.517], [0.18, 0.245], [-0.18, 0.18]);
  for (const y of [0.196, 0.214, 0.232]) {
    span(b, 'm3SteelDark', [0.508, 0.520], [y, y + 0.007], [-0.165, 0.165]);
  }
  // Cản dưới phía sau + dải đèn cảnh báo đỏ
  block(b, 'm3MaintTrim', 0.08, 0.12, 0.58, pose(-0.485, 0.22, 0), 0.020, 2);
  for (const s of [-1, 1]) {
    span(b, 'm3Taillight', [-0.528, -0.520], [0.205, 0.232], zSpan(s, 0.155, 0.245), 0.004);
  }

  // ------------------------------------------------------- 2. Mũi xe trắng & bệ gắn cánh tay
  // Mũi vỏ trắng bo tròn đặc trưng phía trên bánh trước (đáy >= 0.345 để không cạ lốp 0.330)
  block(b, 'm3MaintBody', 0.45, 0.115, 0.62, pose(0.28, 0.402, 0), 0.036, 3);
  // Tạp dề trắng trước bánh xe (x >= 0.435, cách lốp trước 0.425 một khe an toàn)
  block(b, 'm3MaintBody', 0.078, 0.155, 0.61, pose(0.470, 0.345, 0), 0.026, 2);
  // Nẹp đen tạo ranh giới giữa mũi trắng và cản dưới
  block(b, 'm3MaintTrim', 0.46, 0.024, 0.60, pose(0.275, 0.342, 0), 0.008, 2);
  // 2 cụm đèn pha LED trắng + dải định vị trung tâm mặt trước (+X)
  for (const s of [-1, 1]) {
    span(b, 'm3Gloss', [0.498, 0.511], [0.334, 0.382], zSpan(s, 0.155, 0.258), 0.006);
    span(b, 'm3Headlight', [0.506, 0.514], [0.345, 0.371], zSpan(s, 0.168, 0.245), 0.004);
  }
  span(b, 'm3Headlight', [0.506, 0.514], [0.384, 0.398], [-0.095, 0.095], 0.004);
  // Đường chỉ tối mảnh chạy dọc hai hông mũi xe
  for (const s of [-1, 1]) {
    span(b, 'm3Seam', [0.09, 0.46], [0.396, 0.403], zSpan(s, 0.308, 0.313));
  }

  // ------------------------------------------------------- 3. Khoang chứa đồ nghề & vật tư phía sau
  // Lõi kết cấu tối màu (vách trước sau cánh tay, nắp trên và mặt sau gân nổi)
  block(b, 'm3MaintTrim', 0.555, 0.475, 0.59, pose(-0.245, 0.602, 0), 0.036, 3);
  // Nắp trên vát nhẹ
  block(b, 'm3MaintTrim', 0.535, 0.068, 0.56, pose(-0.245, 0.822, 0), 0.024, 2);
  // Mặt trước khoang đồ (ngay sau cánh tay robot) có gân tản nhiệt ngang
  span(b, 'm3Hollow', [0.025, 0.038], [0.465, 0.775], [-0.21, 0.21]);
  for (let i = 0; i < 6; i++) {
    const ry = 0.49 + i * 0.046;
    span(b, 'm3MaintTrim', [0.030, 0.044], [ry, ry + 0.018], [-0.195, 0.195], 0.005);
  }
  // Mặt sau khoang đồ (chi tiết theo góc nhìn "Mặt sau" trong ảnh mẫu)
  span(b, 'm3Hollow', [-0.526, -0.514], [0.425, 0.785], [-0.225, 0.225]);
  for (let i = 0; i < 4; i++) {
    const ry = 0.455 + i * 0.078;
    span(b, 'm3MaintTrim', [-0.531, -0.516], [ry, ry + 0.026], [-0.215, 0.215], 0.006);
  }
  for (const s of [-1, 1]) {
    // 2 nẹp khóa đứng phía sau
    span(b, 'm3SteelDark', [-0.534, -0.518], [0.39, 0.81], zSpan(s, 0.185, 0.215), 0.005);
    // Phản quang nhỏ góc dưới nắp sau
    span(b, 'm3Seam', [-0.534, -0.522], [0.405, 0.435], zSpan(s, 0.12, 0.16), 0.003);
  }

  // 2 ốp cửa khoang màu trắng satin hai bên hông + logo & chữ xanh navy
  for (const s of [-1, 1]) {
    // Tấm ốp hông chính
    block(b, 'm3MaintBody', 0.475, 0.425, 0.048, pose(-0.238, 0.595, s * 0.285), 0.024, 2);
    // Rãnh viền cánh cửa khoang
    span(b, 'm3Seam', [-0.435, -0.04], [0.42, 0.428], zSpan(s, 0.308, 0.312));
    span(b, 'm3Seam', [-0.435, -0.04], [0.762, 0.770], zSpan(s, 0.308, 0.312));
    span(b, 'm3Seam', [-0.438, -0.430], [0.42, 0.77], zSpan(s, 0.308, 0.312));
    span(b, 'm3Seam', [-0.048, -0.040], [0.42, 0.77], zSpan(s, 0.308, 0.312));
    // Tay nắm nhỏ đặt sát mép trước cửa khoang (tránh chồng lên logo và chữ ở cả 2 bên)
    span(b, 'm3MaintTrim', [-0.062, -0.046], [0.565, 0.635], zSpan(s, 0.305, 0.319), 0.005);
    // Bo góc trên-dưới nối liền khung trắng với khung đen
    span(b, 'm3MaintBody', [-0.48, -0.44], [0.40, 0.785], zSpan(s, 0.25, 0.30), 0.012);
    // Logo & tên BUILDING MAINTENANCE ROBOT đọc xuôi từ trái sang phải trên CẢ 2 mặt hông
    const brandFrame = pose(-0.245, 0.598, s * 0.310, 0, s > 0 ? 0 : Math.PI, 0);
    drawSideBranding(b, brandFrame);
  }

  // Hai tay nắm ống màu đen trên nóc khoang chứa đồ
  for (const s of [-1, 1]) {
    const hz = s * 0.205;
    tubeBetween(b, 'm3MaintTrim', [-0.435, 0.848, hz], [-0.435, 0.916, hz], 0.012);
    tubeBetween(b, 'm3MaintTrim', [-0.145, 0.848, hz], [-0.145, 0.916, hz], 0.012);
    tubeBetween(b, 'm3MaintTrim', [-0.435, 0.916, hz], [-0.145, 0.916, hz], 0.012);
    b.ball('m3MaintTrim', 0.012, -0.435, 0.916, hz);
    b.ball('m3MaintTrim', 0.012, -0.145, 0.916, hz);
  }

  // ------------------------------------------------------- 4. Cột nâng cảm biến & cụm camera 3 mắt
  // Bệ đỡ cột ở mép trước nóc khoang chứa đồ
  block(b, 'm3MaintTrim', 0.145, 0.072, 0.155, pose(-0.02, 0.858, 0), 0.016, 2);
  // Thân cột dọc telescopic + gân gia cường
  block(b, 'm3MaintTrim', 0.074, 0.30, 0.078, pose(-0.02, 1.03, 0), 0.012, 2);
  for (const s of [-1, 1]) {
    span(b, 'm3SteelDark', [-0.042, 0.002], [0.90, 1.15], zSpan(s, 0.036, 0.046), 0.004);
  }
  // Vòng kẹp nối tầng cột giữa
  block(b, 'm3SteelDark', 0.092, 0.042, 0.096, pose(-0.02, 1.045, 0), 0.010, 2);
  // Cổ xoay pan-tilt ngay dưới đầu camera
  b.add('m3MaintTrim', new THREE.CylinderGeometry(0.044, 0.048, 0.040, 20), pose(-0.02, 1.175, 0));

  // Đầu camera bo tròn màu trắng (đỉnh đạt chính xác y = 1.300 m)
  block(b, 'm3MaintBody', 0.175, 0.112, 0.292, pose(-0.01, 1.244, 0), 0.028, 3);
  // Mặt kính đen bóng phía trước (+X)
  block(b, 'm3Gloss', 0.016, 0.080, 0.244, pose(0.073, 1.244, 0), 0.014, 2);
  // Nắp cảm biến phụ hai bên đầu camera
  for (const s of [-1, 1]) {
    b.add('m3MaintTrim', new THREE.CylinderGeometry(0.022, 0.022, 0.012, 18).rotateX(Math.PI / 2), pose(-0.01, 1.244, s * 0.146));
  }
  // Khe tản nhiệt mỏng sau đầu camera
  for (const y of [1.226, 1.244, 1.262]) {
    span(b, 'm3Seam', [-0.100, -0.094], [y, y + 0.006], [-0.07, 0.07]);
  }
  // 3 ống kính quang học: 2 mắt stereo lớn hai bên + 1 mắt chiều sâu/nhiệt ở giữa
  for (const [lz, rOut, rMid, rLens] of [
    [-0.074, 0.028, 0.023, 0.017],
    [0, 0.021, 0.016, 0.011],
    [0.074, 0.028, 0.023, 0.017],
  ]) {
    b.add('m3SteelDark', new THREE.CylinderGeometry(rOut, rOut, 0.014, 24).rotateZ(Math.PI / 2), pose(0.080, 1.244, lz));
    b.add('m3Gloss', new THREE.CylinderGeometry(rMid, rMid, 0.016, 24).rotateZ(Math.PI / 2), pose(0.082, 1.244, lz));
    b.add('m3Lens', new THREE.CylinderGeometry(rLens, rLens, 0.017, 24).rotateZ(Math.PI / 2), pose(0.084, 1.244, lz));
  }
  // Đèn LED báo trạng thái xanh lá nhỏ phía trên ống kính giữa
  span(b, 'ledGreen', [0.077, 0.085], [1.272, 1.279], [-0.012, 0.012]);

  // ------------------------------------------------------- 5. Cánh tay robot 4 khớp + kẹp 2 ngàm
  // Bệ xoay turret trên mũi xe trắng
  b.add('m3MaintTrim', new THREE.CylinderGeometry(0.118, 0.128, 0.036, 28), pose(0.24, 0.474, 0));
  b.add('m3SteelDark', new THREE.CylinderGeometry(0.094, 0.104, 0.036, 24), pose(0.24, 0.506, 0));
  // Giá chữ U đỡ khớp vai J1
  for (const s of [-1, 1]) {
    block(b, 'm3MaintTrim', 0.112, 0.098, 0.034, pose(0.24, 0.525, s * 0.068), 0.012, 2);
  }

  // Chuỗi tọa độ khớp theo đúng dáng vươn trong ảnh mẫu
  const j1 = [0.24, 0.562];
  const j2 = [0.145, 0.865];
  const j3 = [0.375, 1.025];
  const j4 = [0.535, 0.778];

  // Đốt 1 (từ vai lên khuỷu sau)
  linkBetween(b, 'm3MaintBody', j1[0], j1[1], j2[0], j2[1], 0.092, 0.088, 0.018);
  linkBetween(b, 'm3MaintTrim', j1[0] - 0.018, j1[1], j2[0] - 0.018, j2[1], 0.024, 0.056, 0.006);
  // Ống dẫn cáp uốn dọc đốt 1
  tubeBetween(b, 'm3MaintTrim', [j1[0] - 0.050, j1[1] + 0.03, 0.024], [j2[0] - 0.044, j2[1] - 0.03, 0.024], 0.009);

  // Đốt 2 (cần vươn chính từ khuỷu sau ra trước-trên)
  linkBetween(b, 'm3MaintBody', j2[0], j2[1], j3[0], j3[1], 0.086, 0.082, 0.018);
  for (const s of [-1, 1]) {
    linkBetween(b, 'm3Seam', j2[0], j2[1], j3[0], j3[1], 0.018, 0.008, 0.003, s * 0.042);
  }

  // Đốt 3 (cẳng tay chúi xuống phía trước)
  linkBetween(b, 'm3MaintBody', j3[0], j3[1], j4[0], j4[1], 0.078, 0.074, 0.016);
  for (const s of [-1, 1]) {
    linkBetween(b, 'm3Hollow', j3[0], j3[1], j4[0], j4[1], 0.020, 0.008, 0.003, s * 0.038);
  }

  // Bốn khớp tròn có vỏ trắng + vòng đen + trục kim loại
  joint(b, j1[0], j1[1], 0.070, 0.168);
  joint(b, j2[0], j2[1], 0.062, 0.150);
  joint(b, j3[0], j3[1], 0.055, 0.136);
  joint(b, j4[0], j4[1], 0.042, 0.112);

  // Cổ tay xoay + ngàm kẹp 2 ngón cơ khí (xoay hướng xuống-trước theo đúng hướng đốt 3)
  const wristAngle = Math.atan2(j4[1] - j3[1], j4[0] - j3[0]);
  const saved = b.frame;
  b.frame = saved.clone().multiply(pose(j4[0], j4[1], 0, 0, 0, wristAngle));

  // Cổ tay đen hướng dọc +x cục bộ
  b.add('m3MaintTrim', new THREE.CylinderGeometry(0.034, 0.038, 0.058, 20).rotateZ(Math.PI / 2), pose(0.036, 0, 0));
  b.add('m3SteelDark', new THREE.CylinderGeometry(0.026, 0.026, 0.026, 18).rotateZ(Math.PI / 2), pose(0.070, 0, 0));
  // Hộp cơ cấu mở ngàm (palm)
  block(b, 'm3MaintTrim', 0.046, 0.098, 0.064, pose(0.095, 0, 0), 0.010, 2);
  span(b, 'm3Steel', [0.110, 0.122], [-0.044, 0.044], [-0.018, 0.018]);

  // 2 ngón kẹp chữ C mở sẵn
  for (const s of [-1, 1]) {
    const p1 = [0.106, s * 0.034];
    const p2 = [0.152, s * 0.064];
    const p3 = [0.198, s * 0.040];
    // Đốt trong ngón kẹp
    linkBetween(b, 'm3MaintTrim', p1[0], p1[1], p2[0], p2[1], 0.024, 0.036, 0.005);
    // Đốt đầu ngón kẹp khép nhẹ vào tâm
    linkBetween(b, 'm3MaintTrim', p2[0], p2[1], p3[0], p3[1], 0.020, 0.032, 0.005);
    // Đệm cao su bám bề mặt phía trong đầu ngón kẹp
    linkBetween(b, 'm3Rubber', p2[0] + 0.004, p2[1] - s * 0.010, p3[0] - 0.004, p3[1] - s * 0.010, 0.008, 0.028, 0.002);
    // Chốt xoay kim loại
    for (const [px, py] of [p1, p2]) {
      b.add('m3Steel', new THREE.CylinderGeometry(0.008, 0.008, 0.044, 12).rotateX(Math.PI / 2), pose(px, py, 0));
    }
  }

  b.frame = saved;
}

// Class dùng tương thích giao diện Robot3D trong vacuum3d.js (nếu gắn vào tòa nhà sau này)
export class MaintenanceRobot3D {
  constructor(info, scale = 1) {
    this.info = info;
    this.group = new THREE.Group();
    this.group.userData.pick = { type: 'robot', id: info.id };
    this.model = new THREE.Group();
    this.model.scale.setScalar(scale);
    this.group.add(this.model);

    const b = new Batch();
    drawMaintenanceBody(b);
    this.model.add(b.build());

    this.wheels = MAINT_WHEELS.map(({ at }) => {
      const w = new Batch();
      drawMaintenanceWheel(w);
      const g = w.build();
      g.position.set(...at);
      this.model.add(g);
      return g;
    });

    this.ring = new THREE.Mesh(
      new THREE.RingGeometry(0.72, 0.84, 48).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: info.color ?? '#1a3668' }),
    );
    this.ring.position.y = 0.04;
    this.ring.visible = false;
    this.group.add(this.ring);
    this.last = null;
  }

  place(floor3d, x, y) {
    floor3d.group.add(this.group);
    this.group.position.copy(floor3d.cellCenter(x, y, 0.02));
    this.last = null;
  }

  update() {
    const p = this.group.position;
    if (this.last) {
      const heading = this.group.rotation.y;
      const moved = (p.x - this.last.x) * Math.cos(heading) - (p.z - this.last.z) * Math.sin(heading);
      for (const w of this.wheels) w.rotation.z -= moved / (MAINT_WHEEL_RADIUS * this.model.scale.x);
    }
    this.last = p.clone();
  }
}
