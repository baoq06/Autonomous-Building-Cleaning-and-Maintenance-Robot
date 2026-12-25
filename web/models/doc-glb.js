// Đọc file .glb (glTF 2.0) thành THREE.Group: lưới, vật liệu PBR, texture nhúng, cây node.
// Không đọc chuyển động và xương; file nén Draco hoặc Meshopt sẽ báo lỗi.
import * as THREE from 'three';

const TYPES = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const ATTR = { POSITION: 'position', NORMAL: 'normal', TANGENT: 'tangent', TEXCOORD_0: 'uv', TEXCOORD_1: 'uv1', COLOR_0: 'color' };
const WRAP = { 33071: THREE.ClampToEdgeWrapping, 33648: THREE.MirroredRepeatWrapping, 10497: THREE.RepeatWrapping };
const OK = ['KHR_materials_emissive_strength', 'KHR_texture_transform', 'KHR_materials_specular', 'KHR_materials_ior', 'KHR_materials_clearcoat', 'KHR_materials_sheen', 'KHR_materials_transmission', 'KHR_materials_volume', 'KHR_mesh_quantization', 'EXT_texture_webp'];

export async function loadGLB(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('không tải được file');
  return parseGLB(await res.arrayBuffer());
}

export async function parseGLB(buffer) {
  const view = new DataView(buffer);
  if (buffer.byteLength < 20 || view.getUint32(0, true) !== 0x46546c67) throw new Error('không phải file GLB');
  let json, bin;
  for (let at = 12; at + 8 <= buffer.byteLength;) {
    const length = view.getUint32(at, true), type = view.getUint32(at + 4, true);
    if (type === 0x4e4f534a) json = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, at + 8, length)));
    else if (type === 0x004e4942) bin ??= at + 8;
    at += 8 + length;
  }
  const strange = (json.extensionsRequired ?? []).filter((e) => !OK.includes(e));
  if (strange.length) throw new Error(`file dùng ${strange.join(', ')}, hãy xuất lại và tắt nén`);
  if (json.buffers?.some((b) => b.uri)) throw new Error('dữ liệu nằm ở file khác, hãy xuất dạng .glb gộp một file');

  const accessor = (i) => {
    const a = json.accessors[i], n = SIZE[a.type], Type = TYPES[a.componentType];
    if (a.sparse) throw new Error('file dùng sparse accessor, chưa đọc được');
    const out = new Type(a.count * n);
    if (a.bufferView !== undefined) { // chép từng phần tử vì dữ liệu có thể xen kẽ hoặc lệch 4 byte
      const v = json.bufferViews[a.bufferView], row = n * Type.BYTES_PER_ELEMENT, stride = v.byteStride ?? row;
      const from = bin + (v.byteOffset ?? 0) + (a.byteOffset ?? 0), src = new Uint8Array(buffer), dst = new Uint8Array(out.buffer);
      if (stride === row) dst.set(src.subarray(from, from + row * a.count));
      else for (let k = 0; k < a.count; k++) dst.set(src.subarray(from + k * stride, from + k * stride + row), k * row);
    }
    return new THREE.BufferAttribute(out, n, a.normalized ?? false);
  };

  const images = await Promise.all((json.images ?? []).map(async (img) => {
    let blob;
    if (img.bufferView !== undefined) {
      const v = json.bufferViews[img.bufferView];
      blob = new Blob([new Uint8Array(buffer, bin + (v.byteOffset ?? 0), v.byteLength)], { type: img.mimeType });
    } else if (img.uri?.startsWith('data:')) blob = await (await fetch(img.uri)).blob();
    else throw new Error('texture nằm ở file khác, hãy xuất dạng .glb gộp một file');
    return createImageBitmap(blob, { colorSpaceConversion: 'none' });
  }));
  const texture = (ref, color = false) => {
    if (!ref) return null;
    const t = json.textures[ref.index], s = json.samplers?.[t.sampler] ?? {}, move = ref.extensions?.KHR_texture_transform;
    const tex = new THREE.Texture(images[t.source ?? t.extensions?.EXT_texture_webp?.source]);
    tex.flipY = false;
    tex.wrapS = WRAP[s.wrapS ?? 10497]; tex.wrapT = WRAP[s.wrapT ?? 10497];
    tex.channel = move?.texCoord ?? ref.texCoord ?? 0;
    tex.anisotropy = 8;
    if (color) tex.colorSpace = THREE.SRGBColorSpace;
    if (move) { tex.offset.fromArray(move.offset ?? [0, 0]); tex.repeat.fromArray(move.scale ?? [1, 1]); tex.rotation = move.rotation ?? 0; }
    tex.needsUpdate = true;
    return tex;
  };
  const material = (def = {}) => {
    const p = def.pbrMetallicRoughness ?? {}, c = p.baseColorFactor ?? [1, 1, 1, 1], blend = def.alphaMode === 'BLEND';
    const surface = texture(p.metallicRoughnessTexture);
    const m = new THREE.MeshStandardMaterial({
      name: def.name ?? '', color: new THREE.Color(c[0], c[1], c[2]), map: texture(p.baseColorTexture, true),
      metalness: p.metallicFactor ?? 1, roughness: p.roughnessFactor ?? 1, metalnessMap: surface, roughnessMap: surface,
      normalMap: texture(def.normalTexture), aoMap: texture(def.occlusionTexture), aoMapIntensity: def.occlusionTexture?.strength ?? 1,
      emissive: new THREE.Color(...(def.emissiveFactor ?? [0, 0, 0])), emissiveMap: texture(def.emissiveTexture, true),
      emissiveIntensity: def.extensions?.KHR_materials_emissive_strength?.emissiveStrength ?? 1,
      transparent: blend, opacity: blend ? c[3] : 1, depthWrite: !blend, alphaTest: def.alphaMode === 'MASK' ? def.alphaCutoff ?? 0.5 : 0,
      side: def.doubleSided ? THREE.DoubleSide : THREE.FrontSide,
    });
    m.normalScale.setScalar(def.normalTexture?.scale ?? 1);
    return m;
  };
  const materials = (json.materials ?? []).map(material);

  const primitive = (p) => {
    if ((p.mode ?? 4) !== 4) return null; // chỉ vẽ tam giác
    const g = new THREE.BufferGeometry();
    for (const [name, i] of Object.entries(p.attributes)) if (ATTR[name]) g.setAttribute(ATTR[name], accessor(i));
    if (p.indices !== undefined) g.setIndex(accessor(p.indices));
    let m = p.material === undefined ? material() : materials[p.material];
    if (!g.attributes.normal) g.computeVertexNormals();
    if (g.attributes.color) { m = m.clone(); m.vertexColors = true; }
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = mesh.receiveShadow = !m.transparent;
    return mesh;
  };
  const node = (i) => {
    const n = json.nodes[i], o = new THREE.Group();
    o.name = n.name ?? '';
    if (n.matrix) new THREE.Matrix4().fromArray(n.matrix).decompose(o.position, o.quaternion, o.scale);
    if (n.translation) o.position.fromArray(n.translation);
    if (n.rotation) o.quaternion.fromArray(n.rotation);
    if (n.scale) o.scale.fromArray(n.scale);
    if (n.mesh !== undefined) for (const p of json.meshes[n.mesh].primitives) { const mesh = primitive(p); if (mesh) o.add(mesh); }
    for (const c of n.children ?? []) o.add(node(c));
    return o;
  };
  const root = new THREE.Group();
  for (const i of json.scenes?.[json.scene ?? 0]?.nodes ?? []) root.add(node(i));
  return root;
}
