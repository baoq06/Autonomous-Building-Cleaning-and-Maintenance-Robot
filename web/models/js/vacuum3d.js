// Robot hút bụi dựng lại theo mẫu "robot vacuum cleaner low poly".
// Class Robot3D dùng y như robot3d.js cũ: đầu robot hướng +x, gốc ở tâm robot trên mặt sàn.
import * as THREE from 'three';
import { Batch } from '../../js/batch.js';
import { extrude, flat, pose, span } from './shapes.js';

export const REAL_SIZE = 0.353; // đường kính thật, mét
const CELL_SCALE = 2.5;         // phóng to cho vừa một ô và dễ nhìn từ xa
const R = REAL_SIZE / 2, Y0 = 0.032, TOP = 0.0815;

const arc = (r0, r1, a0, a1, seg = 40) => { // hình quạt khuyết, góc 0 là +x
  const s = new THREE.Shape();
  for (let i = 0; i <= seg; i++) { const a = a0 + (a1 - a0) * i / seg; s[i ? 'lineTo' : 'moveTo'](r1 * Math.cos(a), r1 * Math.sin(a)); }
  for (let i = seg; i >= 0; i--) { const a = a0 + (a1 - a0) * i / seg; s.lineTo(r0 * Math.cos(a), r0 * Math.sin(a)); }
  return s;
};
const segment = (r, x0, front, seg = 40) => { // phần hình tròn ở trước hoặc sau đường x = x0
  const a = Math.acos(x0 / r), from = front ? -a : a, to = front ? a : 2 * Math.PI - a, s = new THREE.Shape();
  for (let i = 0; i <= seg; i++) { const t = from + (to - from) * i / seg; s[i ? 'lineTo' : 'moveTo'](r * Math.cos(t), r * Math.sin(t)); }
  return s;
};

// thân robot theo kích thước thật; skills thêm bộ phận cho robot lau sàn và robot kiểm tra
export function drawVacuum(b, skills = ['vacuum'], accent = 'm3Shell') {
  const seam = 0.087, notch = Math.acos(0.018 / R), half = 0.05;
  // vỏ: cản trước và thân sau, cách nhau bằng hai khe ở hông
  const h = TOP - 0.003 - Y0, mid = Y0 + h / 2;
  extrude(b, 'm3Shell', arc(0.12, R, -notch + half, notch - half), h, flat(mid), 0.0025);
  extrude(b, 'm3Shell', arc(0.12, R, notch + half, 2 * Math.PI - notch - half, 64), h, flat(mid), 0.0025);
  b.add('m3Seam', new THREE.CylinderGeometry(R - 0.006, R - 0.006, h - 0.002, 64), pose(0, mid, 0));
  b.add('m3Under', new THREE.CylinderGeometry(R - 0.008, R - 0.01, 0.003, 64), pose(0, Y0 + 0.0005, 0));
  // nắp trên hai mảnh, chừa đường ghép
  extrude(b, 'm3Shell', segment(R - 0.005, seam - 0.001, false, 64), 0.005, flat(TOP - 0.0025), 0.001);
  extrude(b, accent, segment(R - 0.005, seam + 0.001, true), 0.005, flat(TOP - 0.0025), 0.001);
  // dải cảm biến đen phía trước
  extrude(b, 'm3Gloss', arc(R - 0.004, R + 0.0006, -1.17, 1.17), 0.017, flat(0.058));
  // cụm nút bấm
  const pill = (r, x0, x1) => { const s = new THREE.Shape(); s.absarc(x1, 0, r, -Math.PI / 2, Math.PI / 2); s.absarc(x0, 0, r, Math.PI / 2, 1.5 * Math.PI); return s; };
  extrude(b, 'm3Seam', pill(0.0125, 0.112, 0.146), 0.002, flat(TOP + 0.0002), 0, 10);
  extrude(b, 'm3Shell', pill(0.0115, 0.112, 0.146), 0.002, flat(TOP + 0.0006), 0, 10);
  b.add('m3Gloss', new THREE.CylinderGeometry(0.0085, 0.009, 0.004, 24), pose(0.146, TOP + 0.002, 0));
  for (const x of [0.11, 0.126]) b.add('m3Seam', new THREE.TorusGeometry(0.0045, 0.0005, 4, 20), pose(x, TOP + 0.0017, 0, Math.PI / 2));
  // bánh lái phía sau
  b.add('m3Rubber', new THREE.CylinderGeometry(0.015, 0.015, 0.024, 16).rotateX(Math.PI / 2), pose(-0.155, 0.015 + 0.0035, 0));

  if (skills.includes('mop')) { // khăn lau và bình nước ở đuôi
    extrude(b, 'blue', segment(R - 0.004, -0.095, false), 0.028, flat(0.016));
    extrude(b, 'water', arc(0.1, 0.15, Math.PI - 0.75, Math.PI + 0.75, 24), 0.022, flat(TOP + 0.011), 0.003);
  }
  if (skills.includes('inspect')) { // cột camera
    b.add('m3SteelDark', new THREE.CylinderGeometry(0.009, 0.012, 0.29, 16), pose(0.03, TOP + 0.145, 0));
    span(b, 'm3Shell', [0, 0.075], [0.365, 0.435], [-0.065, 0.065], 0.012);
    for (const z of [-0.032, 0.032]) b.add('m3Gloss', new THREE.CylinderGeometry(0.017, 0.017, 0.012, 20).rotateZ(Math.PI / 2), pose(0.077, 0.4, z));
    span(b, 'ledGreen', [0.02, 0.055], [0.434, 0.439], [-0.02, 0.02]);
  }
}

export function drawWheel(b) { // gốc ở tâm bánh, lăn quanh trục z
  b.add('m3Rubber', new THREE.CylinderGeometry(0.036, 0.036, 0.021, 28).rotateX(Math.PI / 2), pose(0, 0, 0));
  b.add('m3Under', new THREE.CylinderGeometry(0.018, 0.018, 0.0225, 6).rotateX(Math.PI / 2), pose(0, 0, 0));
}
export const WHEELS = [[-0.092, 'wheel_left'], [0.092, 'wheel_right']].map(([z, name]) => ({ name, at: [0.033, 0.036, z] }));

export class Robot3D {
  constructor(info, scale = CELL_SCALE) {
    this.info = info;
    this.group = new THREE.Group();
    this.group.userData.pick = { type: 'robot', id: info.id };
    this.model = new THREE.Group();
    this.model.scale.setScalar(scale);
    this.group.add(this.model);

    const b = new Batch();
    drawVacuum(b, info.skills, 'm3Shell');
    this.model.add(b.build());
    if (info.color) { // màu riêng để phân biệt các robot: nắp trước và viền
      const paint = new THREE.MeshStandardMaterial({ color: info.color, roughness: 0.35 });
      const c = new Batch();
      extrude(c, 'm3Shell', segment(R - 0.008, 0.09, true), 0.001, flat(TOP + 0.0003));
      extrude(c, 'm3Shell', arc(R - 0.004, R + 0.0008, 1.75, 2 * Math.PI - 1.75, 48), 0.012, flat(0.058));
      const skin = c.build();
      skin.children.forEach((m) => { m.material = paint; });
      this.model.add(skin);
    }
    this.wheels = WHEELS.map(({ at }) => {
      const w = new Batch();
      drawWheel(w);
      const g = w.build();
      g.position.set(...at);
      this.model.add(g);
      return g;
    });

    // vòng sáng khi được chọn
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.74, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: info.color ?? '#1f7ae0' }));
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

  // bánh xe lăn theo quãng đường robot vừa đi trên sàn
  update() {
    const p = this.group.position;
    if (this.last) {
      const heading = this.group.rotation.y;
      const moved = (p.x - this.last.x) * Math.cos(heading) - (p.z - this.last.z) * Math.sin(heading);
      for (const w of this.wheels) w.rotation.z -= moved / (0.036 * this.model.scale.x);
    }
    this.last = p.clone();
  }
}
