// Gom nhiều khối nhỏ cùng vật liệu thành một lưới duy nhất để vẽ nhanh.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const std = (color, roughness = 0.8, metalness = 0, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

export const MAT = {
  wall: std('#eef1f0', 0.9),
  wallCap: std('#35454e', 0.85),
  slab: std('#9aa8ae', 0.9),
  glass: std('#a9d3e0', 0.1, 0, { transparent: true, opacity: 0.32, depthWrite: false }),
  frame: std('#51626b', 0.5, 0.4),
  metal: std('#b4bec3', 0.35, 0.7),
  darkMetal: std('#3b464c', 0.45, 0.5),
  black: std('#1c2327', 0.6),
  white: std('#f7f8f7', 0.6),
  wood: std('#c08d5a', 0.7),
  woodDark: std('#7c5537', 0.75),
  woodLight: std('#dcb98c', 0.7),
  fabric: std('#3f6f8c', 0.95),
  fabricDark: std('#39454d', 0.95),
  leaf: std('#4c8b57', 0.9),
  pot: std('#d9d4ca', 0.8),
  board: std('#275546', 0.8),
  screen: std('#16384a', 0.25, 0, { emissive: '#2c7ea3', emissiveIntensity: 0.55 }),
  cardboard: std('#bf9464', 0.95),
  red: std('#cf3b30', 0.5),
  blue: std('#2f79b9', 0.5),
  yellow: std('#e7b42c', 0.6),
  green: std('#3aa076', 0.6),
  water: std('#6fb9dd', 0.15, 0, { transparent: true, opacity: 0.75 }),
  ledGreen: std('#58e08c', 0.4, 0, { emissive: '#36d873', emissiveIntensity: 1.6 }),
  ledBlue: std('#59b7ff', 0.4, 0, { emissive: '#2f9cff', emissiveIntensity: 1.6 }),
};

const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);

export class Batch {
  constructor() {
    this.parts = new Map();
    this.frame = new THREE.Matrix4(); // hệ tọa độ hiện tại, dùng khi đặt từng món đồ
  }

  // đặt gốc tọa độ tại (x, y, z), xoay quanh trục đứng một góc ry
  at(x, y, z, ry = 0) {
    this.frame.makeRotationY(ry).setPosition(x, y, z);
    return this;
  }

  add(mat, geometry, matrix) {
    let g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    if (!MAT[mat].map) g.deleteAttribute('uv'); // chỉ bảng chữ và hình vẽ mới cần tọa độ ảnh
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(this.frame, matrix));
    if (!this.parts.has(mat)) this.parts.set(mat, []);
    this.parts.get(mat).push(g);
    return this;
  }

  // khối hộp: x, z là tâm, y là mặt đáy
  box(mat, w, h, d, x = 0, y = 0, z = 0, ry = 0) {
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y + h / 2, z),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry),
      new THREE.Vector3(w, h, d));
    return this.add(mat, UNIT_BOX, m);
  }

  round(mat, w, h, d, x = 0, y = 0, z = 0, r = 0.06) {
    return this.add(mat, new RoundedBoxGeometry(w, h, d, 2, r), new THREE.Matrix4().makeTranslation(x, y + h / 2, z));
  }

  cyl(mat, r, h, x = 0, y = 0, z = 0, rTop = r, seg = 20) {
    return this.add(mat, new THREE.CylinderGeometry(rTop, r, h, seg), new THREE.Matrix4().makeTranslation(x, y + h / 2, z));
  }

  ball(mat, r, x = 0, y = 0, z = 0) {
    return this.add(mat, new THREE.IcosahedronGeometry(r, 1), new THREE.Matrix4().makeTranslation(x, y, z));
  }

  // tạo các mesh, mỗi vật liệu một mesh
  build() {
    const group = new THREE.Group();
    for (const [key, geometries] of this.parts) {
      const mesh = new THREE.Mesh(mergeGeometries(geometries), MAT[key]);
      const clear = MAT[key].transparent;
      mesh.castShadow = !clear;
      mesh.receiveShadow = !clear;
      group.add(mesh);
    }
    return group;
  }
}
