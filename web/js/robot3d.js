// Mô hình 3D của robot. Hình dạng phụ thuộc vào chức năng:
// hút bụi có chổi xoay, lau sàn có con lăn và bình nước, kiểm tra có cột camera.
import * as THREE from 'three';
import { Batch } from './batch.js';

export class Robot3D {
  constructor(info) {
    this.info = info;
    this.group = new THREE.Group(); // đầu robot hướng về +x
    this.group.userData.pick = { type: 'robot', id: info.id };
    const paint = new THREE.MeshStandardMaterial({ color: info.color, roughness: 0.35, metalness: 0.1 });
    const has = (s) => info.skills.includes(s);
    const b = new Batch();

    // khung gầm, bánh xe, cản trước
    b.cyl('black', 0.44, 0.1, 0, 0.06, 0, 0.44, 40);
    for (const s of [-1, 1]) b.box('darkMetal', 0.24, 0.2, 0.08, 0, 0, s * 0.36);
    b.cyl('darkMetal', 0.46, 0.09, 0, 0.17, 0, 0.46, 40);
    b.box('ledBlue', 0.02, 0.05, 0.26, 0.455, 0.19, 0);
    b.cyl('white', 0.34, 0.05, 0, 0.47, 0, 0.32, 40);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.45, 0.23, 40), paint);
    body.position.y = 0.365;
    body.castShadow = body.receiveShadow = true;
    this.group.add(body);

    if (has('mop')) { // con lăn phía sau và bình nước
      b.box('white', 0.16, 0.14, 0.72, -0.44, 0.02, 0);
      b.cyl('water', 0.15, 0.24, -0.14, 0.52, 0);
      b.cyl('white', 0.07, 0.05, -0.14, 0.76, 0);
    }
    let lidarY = 0.52;
    if (has('inspect')) { // cột camera
      b.cyl('darkMetal', 0.045, 0.75, 0.12, 0.5, 0);
      b.round('white', 0.2, 0.2, 0.36, 0.14, 1.25, 0, 0.05);
      for (const s of [-1, 1]) b.box('black', 0.05, 0.1, 0.1, 0.25, 1.3, s * 0.09);
      b.box('ledGreen', 0.12, 0.03, 0.12, 0.12, 1.45, 0);
    }
    this.group.add(b.build());

    // cảm biến lidar xoay
    this.lidar = new THREE.Group();
    const l = new Batch();
    l.cyl('black', 0.11, 0.1); l.box('ledBlue', 0.02, 0.04, 0.1, 0.105, 0.03, 0);
    this.lidar.add(l.build());
    this.lidar.position.set(has('mop') || has('inspect') ? -0.02 : 0, lidarY, has('inspect') || has('mop') ? 0.2 : 0);
    if (has('mop')) this.lidar.position.set(0.12, lidarY, has('inspect') ? 0.2 : 0);
    this.group.add(this.lidar);

    this.brushes = [];
    if (has('vacuum')) for (const s of [-1, 1]) { // chổi quét hai bên
      const brush = new Batch();
      for (let i = 0; i < 3; i++) brush.box('yellow', 0.42, 0.02, 0.05, 0, 0, 0, i * Math.PI / 3);
      const g = brush.build();
      g.position.set(0.32, 0.03, s * 0.34);
      this.brushes.push(g);
      this.group.add(g);
    }

    // vòng sáng khi được chọn
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.74, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: info.color }));
    this.ring.position.y = 0.04;
    this.ring.visible = false;
    this.group.add(this.ring);
  }

  place(floor3d, x, y) {
    floor3d.group.add(this.group);
    this.group.position.copy(floor3d.cellCenter(x, y, 0.02));
  }

  update(dt) {
    this.lidar.rotation.y += dt * 4;
  }
}
