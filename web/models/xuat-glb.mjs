// Xuất các model ra glb/ từ mã nguồn trong js/.  Chạy:  node web/models/xuat-glb.mjs
import { registerHooks } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const root = new URL('./', import.meta.url), vendor = new URL('../vendor/', root);
registerHooks({ resolve: (s, c, next) => next(s === 'three' ? new URL('three/three.module.js', vendor).href : s.startsWith('three/addons/') ? new URL(s, vendor).href : s, c) });
const THREE = await import('three');
const { mergeVertices } = await import('three/addons/utils/BufferGeometryUtils.js');
const { Batch, MAT } = await import('../js/batch.js');
const { FURNITURE } = await import('./js/furniture3d.js');
const { OFFICE } = await import('./js/office3d.js');
const { SKY, PARTS, ROTOR_AT } = await import('./js/sky3d.js');
const { drawVacuum, drawWheel, WHEELS } = await import('./js/vacuum3d.js');
const { drawMopBody, drawMopWheel, MOP_WHEELS } = await import('./js/mop3d.js');
const { drawMaintenanceBody, drawMaintenanceWheel, MAINT_WHEELS } = await import('./js/maintenance3d.js');
const keyOf = new Map(Object.entries(MAT).map(([k, m]) => [m, k]));

function glb(name, parts) { // parts: [{ name, group, at }]
  const j = { asset: { version: '2.0', generator: 'xuat-glb.mjs' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ name, children: [] }], meshes: [], materials: [], accessors: [], bufferViews: [], buffers: [] };
  const chunks = [], mats = new Map(); let size = 0, tris = 0;
  const put = (arr, type, target, extra = {}) => {
    const buf = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength), pad = (4 - buf.length % 4) % 4;
    j.bufferViews.push({ buffer: 0, byteOffset: size, byteLength: buf.length, target });
    chunks.push(buf, Buffer.alloc(pad)); size += buf.length + pad;
    return j.accessors.push({ bufferView: j.bufferViews.length - 1, componentType: arr instanceof Float32Array ? 5126 : 5125, count: arr.length / (type === 'VEC3' ? 3 : 1), type, ...extra }) - 1;
  };
  const material = (m) => {
    if (!mats.has(m)) {
      const glow = m.emissive.clone().multiplyScalar(Math.min(1, m.emissiveIntensity));
      mats.set(m, j.materials.push({ name: keyOf.get(m), pbrMetallicRoughness: { baseColorFactor: [...m.color.toArray(), m.opacity], metallicFactor: m.metalness, roughnessFactor: m.roughness },
        ...(glow.getHex() ? { emissiveFactor: glow.toArray() } : {}), ...(m.transparent ? { alphaMode: 'BLEND' } : {}) }) - 1);
    }
    return mats.get(m);
  };
  for (const p of parts) {
    const primitives = p.group.children.map((mesh) => {
      const g = mergeVertices(mesh.geometry, 1e-6), pos = g.attributes.position;
      g.computeBoundingBox(); tris += g.index.count / 3;
      return { attributes: { POSITION: put(new Float32Array(pos.array), 'VEC3', 34962, { min: g.boundingBox.min.toArray(), max: g.boundingBox.max.toArray() }), NORMAL: put(new Float32Array(g.attributes.normal.array), 'VEC3', 34962) }, indices: put(new Uint32Array(g.index.array), 'SCALAR', 34963), material: material(mesh.material) };
    });
    j.meshes.push({ name: p.name, primitives });
    j.nodes[0].children.push(j.nodes.push({ name: p.name, mesh: j.meshes.length - 1, ...(p.at ? { translation: p.at } : {}) }) - 1);
  }
  j.buffers.push({ byteLength: size });
  let json = Buffer.from(JSON.stringify(j)); json = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, 32)]);
  const u32 = (...n) => Buffer.from(new Uint32Array(n).buffer);
  writeFileSync(new URL(`glb/${name}.glb`, root), Buffer.concat([u32(0x46546c67, 2, 28 + json.length + size, json.length, 0x4e4f534a), json, u32(size, 0x004e4942), ...chunks]));
  const box = new THREE.Box3();
  for (const p of parts) { p.group.position.set(...(p.at ?? [0, 0, 0])); box.expandByObject(p.group); }
  const f = (v) => v.toArray().map((n) => n.toFixed(3)).join(' ');
  console.log(name.padEnd(14), `${tris} tam giác`.padEnd(16), 'min', f(box.min), ' max', f(box.max));
}
const build = (draw) => { const b = new Batch(); draw(b); return b.build(); };
mkdirSync(new URL('glb/', root), { recursive: true });
const parts = { helicopter: [{ name: 'rotor', at: ROTOR_AT, group: build(PARTS.helicopter_rotor) }] };
for (const [kind, draw] of Object.entries({ ...FURNITURE, ...OFFICE, ...SKY })) glb(kind, [{ name: `${kind}_mesh`, group: build((b) => draw(b)) }, ...(parts[kind] ?? [])]);
for (const [name, skills] of [['robot_vacuum', ['vacuum']], ['robot_inspect', ['vacuum', 'inspect']]])
  glb(name, [{ name: 'body', group: build((b) => drawVacuum(b, skills)) }, ...WHEELS.map((w) => ({ name: w.name, at: w.at, group: build(drawWheel) }))]);
glb('robot_mop', [{ name: 'body', group: build(drawMopBody) }, ...MOP_WHEELS.map((w) => ({ name: w.name, at: w.at, group: build(drawMopWheel) }))]);
glb('robot_maintenance', [{ name: 'body', group: build(drawMaintenanceBody) }, ...MAINT_WHEELS.map((w) => ({ name: w.name, at: w.at, group: build(drawMaintenanceWheel) }))]);
