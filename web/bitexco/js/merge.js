// Turns hundreds of small meshes into a handful. Plain materials differ only in colour, roughness, metalness and glow,
// so those four go into a palette, every vertex remembers its place in it, and all of them share one material: the
// furniture of a whole floor is one mesh. Textured, transparent and `keep` materials get one mesh each.

import * as THREE from "three";

const MAX_LOOKS = 1024;
const palette = new THREE.DataTexture(new Float32Array(MAX_LOOKS * 2 * 4), MAX_LOOKS, 2, THREE.RGBAFormat, THREE.FloatType);
const looks = new Map(); // "r,g,b,roughness..." -> column of the palette

const painted = new THREE.MeshStandardMaterial();
painted.onBeforeCompile = (shader) => {
  shader.uniforms.tPalette = { value: palette };
  shader.vertexShader = `
    attribute float look;
    uniform highp sampler2D tPalette;
    varying vec3 vPaint, vGlow;
    varying vec2 vFinish;
    ${shader.vertexShader}`.replace("#include <color_vertex>", `
    int column = int(look * 32767.0 + 0.5);
    vec4 paint = texelFetch(tPalette, ivec2(column, 0), 0), glow = texelFetch(tPalette, ivec2(column, 1), 0);
    vPaint = paint.rgb; vGlow = glow.rgb; vFinish = vec2(paint.a, glow.a);`);
  shader.fragmentShader = `
    varying vec3 vPaint, vGlow;
    varying vec2 vFinish;
    ${shader.fragmentShader}`
    .replace("#include <color_fragment>", "diffuseColor.rgb = vPaint;")
    .replace("#include <roughnessmap_fragment>", "float roughnessFactor = vFinish.x;")
    .replace("#include <metalnessmap_fragment>", "float metalnessFactor = vFinish.y;")
    .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += vGlow;");
};

const isPlain = (m) => m.type === "MeshStandardMaterial" && !m.map && !m.emissiveMap && !m.transparent && !m.vertexColors && m.side === THREE.FrontSide;

function lookOf({ color, roughness, metalness, emissive, emissiveIntensity }) {
  const glow = emissive.clone().multiplyScalar(emissiveIntensity);
  const paint = [color.r, color.g, color.b, roughness], shine = [glow.r, glow.g, glow.b, metalness];
  const key = [...paint, ...shine].join();
  if (!looks.has(key)) {
    const column = looks.size;
    if (column === MAX_LOOKS) throw new Error("merge.js: more looks than the palette has room for");
    palette.image.data.set(paint, column * 4);
    palette.image.data.set(shine, (MAX_LOOKS + column) * 4);
    palette.needsUpdate = true;
    looks.set(key, column);
  }
  return looks.get(key);
}

// parts: [{ geometry, material, matrix, castShadow, receiveShadow }] -> meshes that stand where the parts stood.
// The geometries must have plain Float32 attributes, as everything drawn with Batch or by three.js has. Parts that
// were merged before are passed on as they are.
// keep: materials that change later on and so cannot go into the palette.
// Triangles without a normal are left out. Their corners lie on one line, so there is nothing to see of them, but now
// and then rounding makes the graphics card draw a pixel of one. Its colour is NaN, and bloom spreads that over the screen.
export function mergeParts(parts, keep = new Set()) {
  const groups = new Map(), merged = [];
  for (const part of parts) {
    if (part.geometry.attributes.normal.isInterleavedBufferAttribute) {
      const mesh = Object.assign(new THREE.Mesh(part.geometry, part.material), { castShadow: part.castShadow, receiveShadow: part.receiveShadow });
      mesh.applyMatrix4(part.matrix);
      merged.push(mesh);
      continue;
    }
    const { material, castShadow, receiveShadow } = part, plain = isPlain(material) && !keep.has(material);
    const key = `${plain ? "plain" : material.uuid}|${castShadow}|${receiveShadow}`;
    if (!groups.has(key)) groups.set(key, { plain, material: plain ? painted : material, castShadow, receiveShadow, parts: [], count: 0 });
    const group = groups.get(key);
    group.parts.push(part);
    group.count += part.geometry.index ? part.geometry.index.count : part.geometry.attributes.position.count;
  }

  const turn = new THREE.Matrix3();
  return merged.concat([...groups.values()].map(({ plain, material, castShadow, receiveShadow, parts, count }) => {
    const position = new Float32Array(count * 3), normal = new Int16Array(count * 4), uv = plain || !material.map ? null : new Float32Array(count * 2);
    let at = 0;
    for (const { geometry, material: own, matrix } of parts) {
      const { attributes } = geometry, index = geometry.index?.array, length = index ? index.length : attributes.position.count;
      const from = attributes.position.array, facing = attributes.normal.array, look = plain ? lookOf(own) : 0;
      const m = matrix.elements, r = turn.getNormalMatrix(matrix).elements;
      // Millions of vertices pass through here while the page loads, hence the plain arithmetic
      const lost = (i) => { const k = (index ? index[i] : i) * 3; return facing[k] === 0 && facing[k + 1] === 0 && facing[k + 2] === 0; };
      for (let i = 0; i < length; i++, at++) {
        if (i % 3 === 0 && lost(i) && lost(i + 1) && lost(i + 2)) { i += 2; at--; continue; }
        const k = index ? index[i] : i, x = from[k * 3], y = from[k * 3 + 1], z = from[k * 3 + 2];
        position[at * 3] = m[0] * x + m[4] * y + m[8] * z + m[12];
        position[at * 3 + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
        position[at * 3 + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
        const a = facing[k * 3], b = facing[k * 3 + 1], c = facing[k * 3 + 2];
        const nx = r[0] * a + r[3] * b + r[6] * c, ny = r[1] * a + r[4] * b + r[7] * c, nz = r[2] * a + r[5] * b + r[8] * c;
        const full = 32767 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
        normal[at * 4] = nx * full;
        normal[at * 4 + 1] = ny * full;
        normal[at * 4 + 2] = nz * full;
        normal[at * 4 + 3] = look;
        if (uv) { uv[at * 2] = attributes.uv.array[k * 2]; uv[at * 2 + 1] = attributes.uv.array[k * 2 + 1]; }
      }
    }
    const used = (array, size) => (at < count ? array.slice(0, at * size) : array);
    const geometry = new THREE.BufferGeometry(), packed = new THREE.InterleavedBuffer(used(normal, 4), 4);
    geometry.setAttribute("position", new THREE.BufferAttribute(used(position, 3), 3));
    geometry.setAttribute("normal", new THREE.InterleavedBufferAttribute(packed, 3, 0, true));
    if (plain) geometry.setAttribute("look", new THREE.InterleavedBufferAttribute(packed, 1, 3, true));
    if (uv) geometry.setAttribute("uv", new THREE.BufferAttribute(used(uv, 2), 2));
    return Object.assign(new THREE.Mesh(geometry, material), { castShadow, receiveShadow });
  }));
}

// Every mesh below an object as a part for mergeParts, in the space of the object's parent
export function partsOf(object) {
  const parts = [];
  object.updateMatrixWorld(true);
  object.traverse((o) => {
    if (o.isMesh) parts.push({ geometry: o.geometry, material: o.material, matrix: o.matrixWorld, castShadow: o.castShadow, receiveShadow: o.receiveShadow });
  });
  return parts;
}
