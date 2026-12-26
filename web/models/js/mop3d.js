// Robot lau sàn công nghiệp — Mẫu 3 "FloorPro"
// Quy ước đồng nhất với vacuum3d.js và maintenance3d.js:
// 1 đơn vị = 1 mét = 1 ô, trục y hướng lên, đầu robot hướng +x,
// gốc (0, 0, 0) nằm giữa đáy robot trên mặt sàn y = 0.
import * as THREE from 'three';
import { Batch } from '../../js/batch.js';
import { block, extrude, flat, outline, pose, span } from './shapes.js';

export const MOP_WHEEL_RADIUS = 0.072;
const WHEEL_WIDTH = 0.040;
const WHEEL_X = -0.085;
const WHEEL_Z = 0.172;

export const MOP_WHEELS = [
  { name: 'wheel_left', at: [WHEEL_X, MOP_WHEEL_RADIUS, -WHEEL_Z] },
  { name: 'wheel_right', at: [WHEEL_X, MOP_WHEEL_RADIUS, WHEEL_Z] },
];

// Sắp xếp lại khoảng Z tăng dần khi lấy đối xứng s = -1 để tránh đảo chiều khối
const zSpan = (s, a, b) => (s > 0 ? [a, b] : [-b, -a]);

// Bảng nét chữ 3D tối giản cho nhãn "FloorPro" (chữ hoa & thường)
const GLYPH = {
  F: [[0, 0, 0, 1], [0, 1, 0.72, 1], [0, 0.54, 0.56, 0.54]],
  P: [[0, 0, 0, 1], [0, 1, 0.62, 1], [0.62, 1, 0.76, 0.80], [0.76, 0.80, 0.62, 0.54], [0.62, 0.54, 0, 0.54]],
  l: [[0.22, 0, 0.22, 1]],
  o: [[0.14, 0.68, 0.56, 0.68], [0.56, 0.68, 0.68, 0.48], [0.68, 0.48, 0.68, 0.20], [0.68, 0.20, 0.56, 0], [0.56, 0, 0.14, 0], [0.14, 0, 0.02, 0.20], [0.02, 0.20, 0.02, 0.48], [0.02, 0.48, 0.14, 0.68]],
  r: [[0.10, 0, 0.10, 0.68], [0.10, 0.50, 0.28, 0.68], [0.28, 0.68, 0.52, 0.68]],
};

function drawFloorProText(b, frame, size = 0.044) {
  const saved = b.frame;
  b.frame = saved.clone().multiply(frame);
  const chars = [
    { ch: 'F', adv: 0.84, mat: 'm3MopBlue' },
    { ch: 'l', adv: 0.44, mat: 'm3MaintTrim' },
    { ch: 'o', adv: 0.78, mat: 'm3MaintTrim' },
    { ch: 'o', adv: 0.78, mat: 'm3MaintTrim' },
    { ch: 'r', adv: 0.58, mat: 'm3MaintTrim' },
    { ch: 'P', adv: 0.84, mat: 'm3MaintTrim' },
    { ch: 'r', adv: 0.58, mat: 'm3MaintTrim' },
    { ch: 'o', adv: 0.78, mat: 'm3MaintTrim' },
  ];
  const totalW = chars.reduce((s, c) => s + c.adv * size, 0);
  let cursor = -totalW / 2;
  const t = size * 0.155;
  for (const { ch, adv, mat } of chars) {
    for (const [x0, y0, x1, y1] of GLYPH[ch]) {
      const dx = (x1 - x0) * size;
      const dy = (y1 - y0) * size;
      b.add(
        mat,
        new THREE.BoxGeometry(Math.hypot(dx, dy) + t * 0.55, t, 0.0038),
        pose(cursor + ((x0 + x1) / 2) * size, ((y0 + y1) / 2 - 0.5) * size, 0, 0, 0, Math.atan2(dy, dx)),
      );
    }
    cursor += adv * size;
  }
  b.frame = saved;
}

// Bánh xe dẫn động nằm âm trong hốc bánh bên hông: tâm (0, 0, 0), trục quay Z
export function drawMopWheel(b) {
  b.add('m3Rubber', new THREE.CylinderGeometry(MOP_WHEEL_RADIUS, MOP_WHEEL_RADIUS, WHEEL_WIDTH, 28).rotateX(Math.PI / 2), pose(0, 0, 0));
  // Vai lốp bo gọn hai bên
  b.add('m3Rubber', new THREE.CylinderGeometry(MOP_WHEEL_RADIUS - 0.005, MOP_WHEEL_RADIUS - 0.005, WHEEL_WIDTH + 0.004, 28).rotateX(Math.PI / 2), pose(0, 0, 0));
  // Mâm tối màu + vòng kim loại + nắp trục
  b.add('m3MaintTrim', new THREE.CylinderGeometry(0.048, 0.048, WHEEL_WIDTH + 0.006, 24).rotateX(Math.PI / 2), pose(0, 0, 0));
  for (const s of [-1, 1]) {
    b.add('m3SteelLight', new THREE.TorusGeometry(0.042, 0.004, 6, 24), pose(0, 0, s * (WHEEL_WIDTH / 2 + 0.002)));
  }
  b.add('m3SteelDark', new THREE.CylinderGeometry(0.020, 0.020, WHEEL_WIDTH + 0.012, 16).rotateX(Math.PI / 2), pose(0, 0, 0));
}

// Ống trụ nối hai điểm bất kỳ trong không gian 3D
function tubeBetween(b, mat, p0, p1, r, seg = 14) {
  const a = new THREE.Vector3(...p0);
  const c = new THREE.Vector3(...p1);
  const dir = c.clone().sub(a);
  const len = dir.length();
  const mid = a.clone().add(c).multiplyScalar(0.5);
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  b.add(mat, new THREE.CylinderGeometry(r, r, len, seg), new THREE.Matrix4().compose(mid, quat, new THREE.Vector3(1, 1, 1)));
}

// Chổi đĩa xoay hai bên mặt trước với vành lông xanh đặc trưng chạm đúng y = 0
function drawSideBrush(b, cx, cz) {
  const rOuter = 0.095;
  // Bầu trục dẫn động phía trên
  b.add('m3MaintTrim', new THREE.CylinderGeometry(0.064, 0.070, 0.022, 24), pose(cx, 0.047, cz));
  // Tán lông chổi màu đen xòe xuống dưới
  b.add('m3Rubber', new THREE.CylinderGeometry(0.066, 0.089, 0.034, 28), pose(cx, 0.027, cz));
  // 24 gân bó lông quanh chu vi tạo chiều sâu khi bắt sáng
  const tufts = 24;
  for (let i = 0; i < tufts; i++) {
    const a = (i * Math.PI * 2) / tufts;
    const x0 = cx + 0.064 * Math.cos(a);
    const z0 = cz + 0.064 * Math.sin(a);
    const x1 = cx + 0.091 * Math.cos(a);
    const z1 = cz + 0.091 * Math.sin(a);
    tubeBetween(b, 'm3MaintTrim', [x0, 0.040, z0], [x1, 0.008, z1], 0.0042, 6);
  }
  // Vành lông xanh dương nổi bật sát mặt sàn (đáy chạm chính xác y = 0.000)
  b.add('m3MopBlue', new THREE.CylinderGeometry(rOuter - 0.004, rOuter, 0.011, 32), pose(cx, 0.0055, cz));
  // Đĩa tâm đáy che khít bên dưới
  b.add('m3MaintTrim', new THREE.CylinderGeometry(0.042, 0.042, 0.006, 18), pose(cx, 0.006, cz));
}

// Thân robot lau sàn công nghiệp FloorPro (không gồm 2 bánh xe dẫn động quay rời)
export function drawMopBody(b) {
  // ------------------------------------------------------- 1. Đế gầm tối màu & hốc bánh
  // Khối lõi hẹp ở giữa chừa hốc bánh hai bên để thấy rõ bánh dẫn động
  block(b, 'm3MaintTrim', 0.43, 0.160, 0.285, pose(-0.02, 0.135, 0), 0.020, 2);
  // Phần hông trước hốc bánh (x ∈ [0.005, 0.228])
  block(b, 'm3MaintTrim', 0.225, 0.155, 0.448, pose(0.118, 0.140, 0), 0.024, 2);
  // Phần hông sau hốc bánh vát gầm cao nhẹ như ảnh mẫu (x ∈ [-0.258, -0.165])
  block(b, 'm3MaintTrim', 0.098, 0.128, 0.446, pose(-0.212, 0.152, 0), 0.020, 2);
  // Nẹp viền mái hốc bánh ôm phía trên lốp
  for (const s of [-1, 1]) {
    span(b, 'm3MaintTrim', [-0.19, 0.02], [0.156, 0.222], zSpan(s, 0.175, 0.225), 0.014);
    span(b, 'm3Hollow', [-0.17, 0.0], [0.058, 0.162], zSpan(s, 0.140, 0.180));
  }
  // Trục nối 2 bánh dẫn động
  b.add('m3SteelDark', new THREE.CylinderGeometry(0.014, 0.014, 0.36, 12).rotateX(Math.PI / 2), pose(WHEEL_X, MOP_WHEEL_RADIUS, 0));
  // Bánh phụ tì phía sau (ẩn gọn dưới vát gầm, không vướng cần gạt nước)
  b.add('m3Rubber', new THREE.CylinderGeometry(0.022, 0.022, 0.020, 14).rotateX(Math.PI / 2), pose(-0.220, 0.022, 0));

  // Đai cổ tối bóng ngăn giữa đế dưới và thân bình nước trắng
  block(b, 'm3Gloss', 0.488, 0.044, 0.448, pose(-0.008, 0.200, 0), 0.016, 2);

  // 2 dải đèn LED xanh dương phát sáng ôm hai góc trước
  for (const s of [-1, 1]) {
    // Khung khe lõm tối màu
    span(b, 'm3Gloss', [0.155, 0.242], [0.186, 0.212], zSpan(s, 0.130, 0.227), 0.006);
    // Dải LED phía trước mặt mũi
    span(b, 'm3LedCyan', [0.233, 0.243], [0.191, 0.207], zSpan(s, 0.138, 0.214), 0.004);
    // Dải LED quặp sang cạnh hông
    span(b, 'm3LedCyan', [0.160, 0.238], [0.191, 0.207], zSpan(s, 0.219, 0.228), 0.004);
  }

  // ------------------------------------------------------- 2. Cụm bàn chải & bumper rộng phía trước
  // Vỏ bumper bàn chà nhô rộng phía trước, bo tròn mượt
  const deckShape = outline([
    [0.10, -0.245, 0.03],
    [0.378, -0.258, 0.088],
    [0.392, 0, 0.14],
    [0.378, 0.258, 0.088],
    [0.10, 0.245, 0.03],
  ]);
  extrude(b, 'm3MaintTrim', deckShape, 0.082, flat(0.094), 0.016, 6);
  // Gờ trên giật cấp nhẹ màu thép tối
  const deckLip = outline([
    [0.115, -0.222, 0.025],
    [0.348, -0.228, 0.072],
    [0.360, 0, 0.12],
    [0.348, 0.228, 0.072],
    [0.115, 0.222, 0.025],
  ]);
  extrude(b, 'm3SteelDark', deckLip, 0.016, flat(0.140), 0.005, 5);
  // Nẹp chắn cao su viền dưới xung quanh bàn chà
  const deckSkirt = outline([
    [0.12, -0.236, 0.025],
    [0.366, -0.248, 0.082],
    [0.378, 0, 0.12],
    [0.366, 0.248, 0.082],
    [0.12, 0.236, 0.025],
  ]);
  extrude(b, 'm3Rubber', deckSkirt, 0.020, flat(0.048), 0.004, 5);

  // Hốc cảm biến / cổng docking chính giữa mũi bumper trước
  span(b, 'm3Hollow', [0.372, 0.394], [0.068, 0.118], [-0.072, 0.072]);
  span(b, 'm3Gloss', [0.382, 0.396], [0.078, 0.108], [-0.056, 0.056], 0.004);
  for (const s of [-1, 1]) {
    span(b, 'm3SteelDark', [0.378, 0.398], [0.065, 0.122], zSpan(s, 0.072, 0.086), 0.004);
  }

  // Hai chổi đĩa xoay hai bên (mép xanh chạm đúng y = 0.000, nhô rộng tới z = ±0.295)
  drawSideBrush(b, 0.265, -0.200);
  drawSideBrush(b, 0.265, 0.200);

  // Bàn lau vi sợi màu xanh dương chính giữa mặt trước (nằm gọn giữa hai chổi đĩa)
  block(b, 'm3MaintTrim', 0.072, 0.032, 0.268, pose(0.354, 0.030, 0), 0.006, 2);
  block(b, 'm3MopBlue', 0.082, 0.015, 0.284, pose(0.356, 0.0075, 0), 0.004, 2);

  // ------------------------------------------------------- 3. Thanh gạt nước & tay hút phía sau
  // Cổ nối hút nước từ lưng bình nước xuống thanh gạt
  block(b, 'm3MaintTrim', 0.058, 0.092, 0.092, pose(-0.270, 0.320, 0), 0.014, 2);
  tubeBetween(b, 'm3MaintTrim', [-0.282, 0.305, 0], [-0.312, 0.092, 0], 0.028, 16);
  // Càng đỡ đôi nghiêng xuống thanh gạt
  for (const s of [-1, 1]) {
    tubeBetween(b, 'm3SteelDark', [-0.258, 0.125, s * 0.042], [-0.325, 0.050, s * 0.078], 0.011, 10);
  }
  // Cặp khớp trung tâm thanh gạt nước
  block(b, 'm3MaintTrim', 0.068, 0.052, 0.112, pose(-0.316, 0.062, 0), 0.010, 2);

  // Thanh gạt nước cong nhẹ về phía sau (x ≈ -0.335, rộng 0.50 m)
  const sqFrameShape = outline([
    [-0.312, -0.244, 0.018],
    [-0.348, -0.246, 0.018],
    [-0.332, 0, 0.08],
    [-0.348, 0.246, 0.018],
    [-0.312, 0.244, 0.018],
    [-0.298, 0, 0.08],
  ]);
  extrude(b, 'm3MaintTrim', sqFrameShape, 0.036, flat(0.044), 0.006, 5);
  // Lưỡi gạt cao su sát mặt sàn y = 0.000
  const sqBladeShape = outline([
    [-0.318, -0.240, 0.012],
    [-0.344, -0.242, 0.012],
    [-0.328, 0, 0.08],
    [-0.344, 0.242, 0.012],
    [-0.318, 0.240, 0.012],
    [-0.306, 0, 0.08],
  ]);
  extrude(b, 'm3Rubber', sqBladeShape, 0.030, flat(0.015), 0.002, 5);

  // Hai bánh lăn dẫn hướng đứng ở hai đầu thanh gạt nước
  for (const s of [-1, 1]) {
    const rz = s * 0.252;
    b.add('m3Rubber', new THREE.CylinderGeometry(0.022, 0.022, 0.044, 18), pose(-0.336, 0.034, rz));
    b.add('m3MaintTrim', new THREE.CylinderGeometry(0.026, 0.026, 0.016, 18), pose(-0.336, 0.064, rz));
    b.add('m3Steel', new THREE.CylinderGeometry(0.009, 0.009, 0.012, 12), pose(-0.336, 0.075, rz));
  }

  // ------------------------------------------------------- 4. Thân bình nước trắng bo cong công nghiệp
  // Biên dạng hông XY: nóc vòm mượt, trán nghiêng đặt màn hình cảm ứng, đuôi bo tròn
  const bodyProfile = outline([
    [-0.252, 0.214, 0.016],
    [-0.242, 0.422, 0.056],
    [-0.082, 0.472, 0.092],
    [0.045, 0.460, 0.048],
    [0.225, 0.268, 0.042],
    [0.236, 0.214, 0.014],
  ]);
  extrude(b, 'm3MaintBody', bodyProfile, 0.444, pose(0, 0, 0), 0.032, 8);

  // Khe ghép màu tối chạy dọc hai bên phân chia đầu máy và bình nước sau
  for (const s of [-1, 1]) {
    span(b, 'm3Seam', [0.028, 0.036], [0.222, 0.446], zSpan(s, 0.219, 0.224));
    // Thanh nhấn kim loại lõm trên hông bình nước
    span(b, 'm3Seam', [-0.205, -0.028], [0.344, 0.376], zSpan(s, 0.218, 0.224), 0.008);
    span(b, 'm3SteelLight', [-0.195, -0.038], [0.350, 0.370], zSpan(s, 0.221, 0.227), 0.005);
    // Logo "FloorPro" nổi trên CẢ 2 mặt hông, đọc xuôi từ trái sang phải
    drawFloorProText(b, pose(-0.105, 0.288, s * 0.224, 0, s > 0 ? 0 : Math.PI, 0), 0.036);
  }
  // Khe ghép tối trên nóc nối liền hai mặt hông
  span(b, 'm3Seam', [0.026, 0.036], [0.456, 0.464], [-0.190, 0.190]);
  // Nẹp logo sau lưng bình nước
  drawFloorProText(b, pose(-0.250, 0.398, 0, 0, -Math.PI / 2, 0), 0.028);
  // Tấm ốp lưng màu tối gọn gàng phía dưới bình nước sau
  block(b, 'm3MaintTrim', 0.018, 0.068, 0.18, pose(-0.247, 0.252, 0), 0.006, 2);

  // ------------------------------------------------------- 5. Màn hình cảm ứng nghiêng flush trên trán trước
  // Pháp tuyến ngoài của đoạn thẳng [0.045, 0.460] -> [0.225, 0.268]
  const pTop = [0.045, 0.460];
  const pBot = [0.225, 0.268];
  const slopeDx = pBot[0] - pTop[0];
  const slopeDy = pBot[1] - pTop[1];
  const normalAngle = Math.atan2(slopeDx, -slopeDy); // xoay local +X ra hướng pháp tuyến ngoài
  const scrCx = (pTop[0] + pBot[0]) * 0.5 - 0.006;
  const scrCy = (pTop[1] + pBot[1]) * 0.5 + 0.008;

  const saved = b.frame;
  b.frame = saved.clone().multiply(pose(scrCx, scrCy, 0, 0, 0, normalAngle));

  // Viền đen bóng bo góc (trục X cục bộ hướng ra ngoài màn hình, Y hướng lên dọc trán, Z ngang)
  block(b, 'm3Gloss', 0.024, 0.118, 0.214, pose(0, 0, 0), 0.020, 3);
  // Mặt kính màn hình tối satin
  block(b, 'm3Display', 0.008, 0.092, 0.178, pose(0.011, 0, 0), 0.012, 2);
  // Thanh trạng thái mảnh phía trên màn hình
  span(b, 'm3Seam', [0.014, 0.017], [0.026, 0.030], [-0.048, 0.048]);
  // 3 biểu tượng cảm ứng màu xanh cyan phát sáng
  for (const iz of [-0.052, 0, 0.052]) {
    block(b, 'm3LedCyan', 0.004, 0.030, 0.032, pose(0.0155, -0.010, iz), 0.006, 2);
    block(b, 'm3Display', 0.004, 0.020, 0.022, pose(0.0170, -0.010, iz), 0.004, 1);
    block(b, 'm3LedCyan', 0.004, 0.009, 0.010, pose(0.0180, -0.010, iz), 0.002, 1);
  }

  b.frame = saved;

  // ------------------------------------------------------- 6. Tay nắm cong màu đen trên nóc
  // Đế ôm nóc bình nước
  block(b, 'm3MaintTrim', 0.145, 0.028, 0.236, pose(-0.145, 0.464, 0), 0.012, 2);
  // Hai chân đỡ cong hướng vào trong
  for (const s of [-1, 1]) {
    tubeBetween(b, 'm3MaintTrim', [-0.145, 0.472, s * 0.096], [-0.145, 0.520, s * 0.078], 0.017, 14);
    b.ball('m3MaintTrim', 0.017, -0.145, 0.520, s * 0.078);
  }
  // Thanh cầm ngang (đỉnh đạt ~0.537 m) kèm đệm cao su mềm phía trên
  tubeBetween(b, 'm3MaintTrim', [-0.145, 0.520, -0.078], [-0.145, 0.520, 0.078], 0.017, 14);
  block(b, 'm3Rubber', 0.030, 0.012, 0.118, pose(-0.145, 0.533, 0), 0.005, 2);
  // Đường gân trang trí mảnh mặt trước chân tay nắm
  block(b, 'm3SteelDark', 0.022, 0.012, 0.160, pose(-0.112, 0.478, 0), 0.004, 1);

  // Dựng lại khung lót nhỏ mặt đáy để chắc chắn không nhìn xuyên khe dưới gầm
  span(b, 'm3Hollow', [-0.21, 0.22], [0.055, 0.085], [-0.16, 0.16]);
  // Nút xả / cổng nguồn tròn nhỏ đặt gọn trên vách hông dưới (tách khỏi chữ FloorPro)
  b.add('m3SteelDark', new THREE.CylinderGeometry(0.011, 0.011, 0.010, 12).rotateX(Math.PI / 2), pose(-0.215, 0.168, 0.224));
}

// Class tương thích với Robot3D trong vacuum3d.js
export class MopRobot3D {
  constructor(info, scale = 1) {
    this.info = info;
    this.group = new THREE.Group();
    this.group.userData.pick = { type: 'robot', id: info.id };
    this.model = new THREE.Group();
    this.model.scale.setScalar(scale);
    this.group.add(this.model);

    const b = new Batch();
    drawMopBody(b);
    this.model.add(b.build());

    this.wheels = MOP_WHEELS.map(({ at }) => {
      const w = new Batch();
      drawMopWheel(w);
      const g = w.build();
      g.position.set(...at);
      this.model.add(g);
      return g;
    });

    this.ring = new THREE.Mesh(
      new THREE.RingGeometry(0.46, 0.56, 48).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: info.color ?? '#2968c8' }),
    );
    this.ring.position.y = 0.03;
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
      for (const w of this.wheels) w.rotation.z -= moved / (MOP_WHEEL_RADIUS * this.model.scale.x);
    }
    this.last = p.clone();
  }
}
