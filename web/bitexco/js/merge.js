// Turns hundreds of small meshes into a handful. Plain materials differ only in colour, roughness, metalness and glow,
// so those four go into a palette, every vertex remembers its place in it, and all of them share one material: the
// furniture of a whole floor is one mesh. Textured, transparent and `keep` materials get one mesh each.
// Indoors the palette also says which photo (photos.js) lies on a material. The models have no texture coordinates, so
// the photo is laid on every triangle from the side it faces most, in metres, with the grain along the piece.

import * as THREE from "three";
import { LAMP_LIGHT, lampGlow, lampShader, signGlow } from "./floors.js";
import { surfaceList, surfaceOf, surfacePhotos } from "./photos.js";

const MAX_LOOKS = 1024;
const palette = new THREE.DataTexture(new Float32Array(MAX_LOOKS * 2 * 4), MAX_LOOKS, 2, THREE.RGBAFormat, THREE.FloatType);
const looks = new Map(); // "r,g,b,roughness..." -> column of the palette, 10 bits. The bits above hold the number of the photo

const painted = new THREE.MeshStandardMaterial();
painted.onBeforeCompile = (shader) => {
  shader.uniforms.tPalette = { value: palette };
  shader.vertexShader = `
    attribute float look;
    uniform highp sampler2D tPalette;
    varying vec3 vPaint, vGlow;
    varying vec2 vFinish;
    ${shader.vertexShader}`.replace("#include <color_vertex>", `
    int number = int(look * 32767.0 + 0.5), column = number & ${MAX_LOOKS - 1};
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

// The same with photos, and under the lamps of the ceiling
const STEPS = 1024; // of a texture coordinate per repeat of the photo, so 32 repeats fit in 16 bits
const pictured = new THREE.MeshStandardMaterial();
pictured.onBeforeCompile = (shader) => {
  painted.onBeforeCompile(shader);
  Object.assign(shader.uniforms, { tPhotos: { value: surfacePhotos }, uLamp: lampGlow, ...signGlow });
  shader.vertexShader = `
    attribute vec2 photoAt;
    varying vec3 vPhotoAt; // place on the photo and its number, 0 for none
    ${lampShader.vertex(shader.vertexShader)}`.replace("vPaint = paint.rgb;", `vPaint = paint.rgb;
    vPhotoAt = vec3(photoAt * ${(32767 / STEPS).toFixed(6)}, float(number / ${MAX_LOOKS}));`);
  shader.fragmentShader = `
    uniform sampler2DArray tPhotos;
    varying vec3 vPhotoAt;
    const vec2 SURFACES[${surfaceList.length + 1}] = vec2[](vec2(0.0), ${surfaceList.map(({ contrast, relief }) => `vec2(${contrast.toFixed(3)}, ${relief.toFixed(3)})`).join(", ")}); // contrast, relief
    ${lampShader.fragment(shader.fragmentShader)}`
    .replace("diffuseColor.rgb = vPaint;", `
    int surface = int(vPhotoAt.z + 0.5);
    vec3 photo = (texture(tPhotos, vec3(vPhotoAt.xy, float(max(surface - 1, 0)))).rgb * 2.0 - 1.0) * SURFACES[surface].xyy;
    diffuseColor.rgb = vPaint * max(0.1, 1.0 + photo.r);`)
    .replace("float roughnessFactor = vFinish.x;", "float roughnessFactor = clamp(vFinish.x - photo.r * 0.3, 0.05, 1.0);")
    .replace("#include <normal_fragment_maps>", `
    vec3 across = cross(dFdy(-vViewPosition), normal), along = cross(normal, dFdx(-vViewPosition));
    vec2 px = dFdx(vPhotoAt.xy), py = dFdy(vPhotoAt.xy);
    vec3 tangent = across * px.x + along * py.x, bitangent = across * px.y + along * py.y;
    float size = max(dot(tangent, tangent), dot(bitangent, bitangent));
    if (size > 0.0) normal = normalize(normal + (tangent * photo.g + bitangent * photo.b) * inversesqrt(size));`)
    .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
    float up = dot(normal, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
    ${LAMP_LIGHT("0.3 + 0.7 * up", "0.55 + 0.45 * up")}`);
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

// Lays a photo on one part: turn() looks which way a triangle faces, across() and along() place its corners on the photo.
// The grain of the photo runs along the longer side of the part, and up on its sides unless the part is low and long.
let laid = 0;
function photoLayer(geometry, { metres }) {
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox, w = max.x - min.x, h = max.y - min.y, d = max.z - min.z;
  const alongX = w >= d, low = h < 0.3 && h * 4 < Math.max(w, d), k = STEPS / metres;
  laid++;
  const moveU = laid * 0.618 % 1 * STEPS, moveV = laid * 0.755 % 1 * STEPS; // no two pieces show the same bit of the photo
  let face = 1, u0 = 0, v0 = 0;
  const across = (x, y, z) => (face === 1 ? (alongX ? z : x) : low ? y : face === 0 ? z : x) * k + moveU;
  const along = (x, y, z) => (face === 1 ? (alongX ? x : z) : low ? (face === 0 ? z : x) : y) * k + moveV;
  const fit = (value) => Math.max(-32767, Math.min(32767, value));
  return {
    turn(a, b, c, x, y, z) {
      const p = Math.abs(a), q = Math.abs(b), r = Math.abs(c);
      face = q >= p && q >= r ? 1 : p >= r ? 0 : 2;
      u0 = Math.round(across(x, y, z) / STEPS) * STEPS;
      v0 = Math.round(along(x, y, z) / STEPS) * STEPS;
    },
    across: (x, y, z) => fit(across(x, y, z) - u0),
    along: (x, y, z) => fit(along(x, y, z) - v0),
  };
}

// parts: [{ geometry, material, matrix, castShadow, receiveShadow }] -> meshes that stand where the parts stood.
// The geometries must have plain Float32 attributes, as everything drawn with Batch or by three.js has. Parts that
// were merged before are passed on as they are.
// keep: materials that change later on and so cannot go into the palette. photos: with photos, for the inside of a floor.
// Triangles without a normal are left out. Their corners lie on one line, so there is nothing to see of them, but now
// and then rounding makes the graphics card draw a pixel of one. Its colour is NaN, and bloom spreads that over the screen.
export function mergeParts(parts, { keep = new Set(), photos = false } = {}) {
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
    if (!groups.has(key)) groups.set(key, { plain, material: !plain ? material : photos ? pictured : painted, castShadow, receiveShadow, parts: [], count: 0 });
    const group = groups.get(key);
    group.parts.push(part);
    group.count += part.geometry.index ? part.geometry.index.count : part.geometry.attributes.position.count;
  }

  const turn = new THREE.Matrix3();
  return merged.concat([...groups.values()].map(({ plain, material, castShadow, receiveShadow, parts, count }) => {
    const withPhoto = material === pictured, size = withPhoto ? 6 : 4; // numbers per vertex next to its position
    const position = new Float32Array(count * 3), normal = new Int16Array(count * size), uv = plain || !material.map ? null : new Float32Array(count * 2);
    let at = 0;
    for (const { geometry, material: own, matrix } of parts) {
      const { attributes } = geometry, index = geometry.index?.array, length = index ? index.length : attributes.position.count;
      const from = attributes.position.array, facing = attributes.normal.array;
      const surface = withPhoto ? surfaceOf(own) : null, look = plain ? lookOf(own) + (surface ? surface.number * MAX_LOOKS : 0) : 0, lay = surface && photoLayer(geometry, surface);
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
        normal[at * size] = nx * full;
        normal[at * size + 1] = ny * full;
        normal[at * size + 2] = nz * full;
        normal[at * size + 3] = look;
        if (lay) {
          if (i % 3 === 0) lay.turn(a, b, c, x, y, z);
          normal[at * size + 4] = lay.across(x, y, z);
          normal[at * size + 5] = lay.along(x, y, z);
        }
        if (uv) { uv[at * 2] = attributes.uv.array[k * 2]; uv[at * 2 + 1] = attributes.uv.array[k * 2 + 1]; }
      }
    }
    const used = (array, width) => (at < count ? array.slice(0, at * width) : array);
    const geometry = new THREE.BufferGeometry(), packed = new THREE.InterleavedBuffer(used(normal, size), size);
    geometry.setAttribute("position", new THREE.BufferAttribute(used(position, 3), 3));
    geometry.setAttribute("normal", new THREE.InterleavedBufferAttribute(packed, 3, 0, true));
    if (plain) geometry.setAttribute("look", new THREE.InterleavedBufferAttribute(packed, 1, 3, true));
    if (withPhoto) geometry.setAttribute("photoAt", new THREE.InterleavedBufferAttribute(packed, 2, 4, true));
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
