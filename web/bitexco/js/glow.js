// The light that shining things throw on their surroundings: signs, screens, the bar shelf, the dance floor. Real lights
// for all of them would be far too slow. Nothing of it moves, so it is worked out once for each layout and kept as a
// small picture of the floor that the shaders of the floor and the furniture look at (floors.js).

import * as THREE from "three";
import { SHADE_HALF } from "./floors.js";

const TEXEL = 0.2;   // metres
const REACH = 6;     // metres, beyond that there is nothing to see of the light
const PIECE = 0.7;   // metres, a larger shining face is split into pieces of this size
const BRIGHT = 0.05; // light close to a lamp gets no brighter than this, so that a small screen and a bar both show
const WIDTH = Math.round(SHADE_HALF[0] * 2 / TEXEL), HEIGHT = Math.round(SHADE_HALF[1] * 2 / TEXEL);

// Average colour of a picture that shines
const averages = new Map();
function averageOf({ image }) {
  if (!averages.has(image)) {
    const canvas = document.createElement("canvas"), n = canvas.width = canvas.height = 16;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, 0, 0, n, n);
    const sum = new THREE.Color(0, 0, 0), one = new THREE.Color(), { data } = ctx.getImageData(0, 0, n, n);
    for (let i = 0; i < data.length; i += 4) sum.add(one.setRGB(data[i] / 255, data[i + 1] / 255, data[i + 2] / 255, THREE.SRGBColorSpace).multiplyScalar(data[i + 3] / 255));
    averages.set(image, sum.multiplyScalar(1 / (n * n)));
  }
  return averages.get(image);
}

function shineOf({ emissive, emissiveIntensity, emissiveMap }) {
  if (!emissive || !emissiveIntensity) return null;
  const shine = emissive.clone().multiplyScalar(emissiveIntensity);
  if (emissiveMap?.image) shine.multiply(averageOf(emissiveMap));
  return Math.max(shine.r, shine.g, shine.b) > 0.02 ? shine : null;
}

// parts: [{ geometry, material, matrix }] as for mergeParts. Neighbouring triangles that face the same way become one lamp:
// { at, facing, power }, power being colour times area.
export function collectLights(parts) {
  const lamps = new Map();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), normal = new THREE.Vector3(), middle = new THREE.Vector3();
  for (const { geometry, material, matrix } of parts) {
    const shine = shineOf(material);
    if (!shine) continue;
    const { position } = geometry.attributes, index = geometry.index?.array, length = index?.length ?? position.count;
    for (let i = 0; i < length; i += 3) {
      [a, b, c].forEach((corner, k) => corner.fromBufferAttribute(position, index ? index[i + k] : i + k).applyMatrix4(matrix));
      middle.copy(a).add(b).add(c).divideScalar(3);
      normal.crossVectors(b.sub(a), c.sub(a));
      const area = normal.length() / 2;
      if (area < 1e-7) continue;
      normal.normalize();
      const key = [...middle.toArray().map((v) => Math.floor(v / PIECE)), ...normal.toArray().map(Math.round), shine.getHexString()].join();
      if (!lamps.has(key)) lamps.set(key, { at: new THREE.Vector3(), facing: new THREE.Vector3(), power: new THREE.Color(0, 0, 0), area: 0 });
      const lamp = lamps.get(key);
      lamp.at.addScaledVector(middle, area);
      lamp.facing.addScaledVector(normal, area);
      lamp.power.r += shine.r * area;
      lamp.power.g += shine.g * area;
      lamp.power.b += shine.b * area;
      lamp.area += area;
    }
  }
  return [...lamps.values()].map(({ at, facing, power, area }) => ({ at: at.divideScalar(area), facing: facing.normalize(), power }));
}

// What the lamps give to a floor facing up, as a picture of the floor
export function bakeGlow(lamps) {
  const light = new Float32Array(WIDTH * HEIGHT * 3);
  for (const { at, facing, power } of lamps) {
    if (at.y < 0.03) at.y = 0.03; // lies on the floor
    const x0 = Math.max(1, Math.floor((at.x - REACH + SHADE_HALF[0]) / TEXEL)), x1 = Math.min(WIDTH - 2, Math.ceil((at.x + REACH + SHADE_HALF[0]) / TEXEL));
    const z0 = Math.max(1, Math.floor((at.z - REACH + SHADE_HALF[1]) / TEXEL)), z1 = Math.min(HEIGHT - 2, Math.ceil((at.z + REACH + SHADE_HALF[1]) / TEXEL));
    for (let j = z0; j <= z1; j++) {
      const dz = (j + 0.5) * TEXEL - SHADE_HALF[1] - at.z;
      for (let i = x0; i <= x1; i++) {
        const dx = (i + 0.5) * TEXEL - SHADE_HALF[0] - at.x, far = dx * dx + dz * dz + at.y * at.y, away = dx * facing.x - at.y * facing.y + dz * facing.z;
        if (away <= 0 || far > REACH * REACH) continue;
        const fade = 1 - far / (REACH * REACH), k = away * at.y * fade * fade / (far * (far + 0.12)); // both cosines, inverse square, soft close by
        const n = (j * WIDTH + i) * 3;
        light[n] += power.r * k;
        light[n + 1] += power.g * k;
        light[n + 2] += power.b * k;
      }
    }
  }
  const data = new Uint16Array(WIDTH * HEIGHT * 4), one = THREE.DataUtils.toHalfFloat(1);
  for (let n = 0; n < WIDTH * HEIGHT; n++) {
    const soften = 1 / (1 + Math.max(light[n * 3], light[n * 3 + 1], light[n * 3 + 2]) / BRIGHT);
    for (let k = 0; k < 3; k++) data[n * 4 + k] = THREE.DataUtils.toHalfFloat(light[n * 3 + k] * soften);
    data[n * 4 + 3] = one;
  }
  const texture = new THREE.DataTexture(data, WIDTH, HEIGHT, THREE.RGBAFormat, THREE.HalfFloatType);
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
