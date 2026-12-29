// Everything of which the city has many: cars, motorbikes, people, trees, lamps. Each kind is one geometry with its
// colours in the vertices, drawn in a single call however many there are. Wheels, legs, leaves and drops of water
// move in the vertex shader. Models are in metres and face +Z.

import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { cyl, post, rod } from "../../models/js/office3d.js";
import { block, extrude, outline, pose, rect, side, span } from "../../models/js/shapes.js";
import { createFrondTexture, createGlowTexture, createLeafTexture, seededRandom } from "./textures.js";

// Size of cars, people and lamps next to the tower, whose storeys are one unit high
export const STREET = 0.36;

export const TINT = "tint"; // material name for the parts that take the colour of the single instance

// Takes the same calls as the Batch of web/js/batch.js, but with a colour (0xrrggbb) in place of a material name
export class Painter {
  constructor() {
    this.frame = new THREE.Matrix4();
    this.list = [];
    this.turn = [0, 0, 0]; // axle or joint of what is drawn next: y, z, and how far it turns
  }
  add(color, geometry, matrix) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone(), n = g.attributes.position.count;
    g.deleteAttribute("uv");
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(this.frame, matrix));
    const c = new THREE.Color(color === TINT ? 0xffffff : color);
    const fill = (size, values) => new THREE.Float32BufferAttribute(Float32Array.from({ length: n * size }, (_, i) => values[i % size]), size);
    g.setAttribute("color", fill(3, [c.r, c.g, c.b]));
    g.setAttribute("tint", fill(1, [color === TINT ? 1 : 0]));
    g.setAttribute("turn", fill(3, this.turn));
    this.list.push(g);
    return this;
  }
  build() { return mergeGeometries(this.list); }
}
export function painted(draw, ...args) {
  const p = new Painter();
  draw(p, ...args);
  return p.build();
}

// Standard material for painted geometry. move: "roll" for wheels, "walk" for legs and arms.
export function paintedMaterial({ move = null, ...options }) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, ...options });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>
        attribute float tint;
        ${move ? "attribute vec3 turn; attribute float travel; mat2 turned() { float a = " + (move === "roll" ? "travel * turn.z" : "sin(travel * 4.4) * turn.z") + "; return mat2(cos(a), sin(a), -sin(a), cos(a)); }" : ""}`)
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
        ${move ? "if (turn.z != 0.0) objectNormal.yz = turned() * objectNormal.yz;" : ""}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        ${move ? "if (turn.z != 0.0) transformed.yz = turned() * (transformed.yz - turn.xy) + turn.xy;" : ""}`)
      .replace("#include <color_vertex>", `
        #ifdef USE_INSTANCING_COLOR
          vColor = vec4(mix(color, color * instanceColor.rgb, tint), 1.0);
        #else
          vColor = vec4(color, 1.0);
        #endif`);
    shader.fragmentShader = shader.fragmentShader.replace("#include <emissivemap_fragment>", "totalEmissiveRadiance *= vColor.rgb;"); // glows in its own colours
  };
  material.customProgramCacheKey = () => `painted-${move}`;
  return material;
}

// ---- Vehicles ----
const GLASS = 0x10161d, TYRE = 0x15171a, TRIM = 0x24282e, CHROME = 0xb6bec6;
const hump = (z, y, r, from = Math.PI, to = 0) => Array.from({ length: 9 }, (_, i) => { const a = from + (to - from) * i / 8; return [z + r * Math.cos(a), y + r * Math.sin(a)]; });

function wheels(b, r, w, track, axles) {
  for (const z of axles) for (const s of [-1, 1]) {
    b.turn = [r, z, 1 / r];
    b.add(TYRE, new THREE.CylinderGeometry(r, r, w, 16).rotateZ(Math.PI / 2), pose(s * track, r, z));
    b.add(CHROME, new THREE.CylinderGeometry(r * 0.62, r * 0.62, w + 0.015, 12).rotateZ(Math.PI / 2), pose(s * track, r, z));
    for (let k = 0; k < 5; k++) block(b, TRIM, 0.02, r * 0.5, r * 0.14, pose(s * (track + w / 2 + 0.004), r, z, k * Math.PI * 0.4).multiply(pose(0, r * 0.36, 0)), 0);
    b.turn = [0, 0, 0];
  }
}

function sedan(b, taxi = false) {
  const [f, k] = [1.36, -1.3], r = 0.33;
  extrude(b, TINT, outline([[-2.22, 0.45, 0.05], [-2.12, 0.27], ...hump(k, 0.31, 0.4), ...hump(f, 0.31, 0.4), [2.12, 0.27], [2.24, 0.46, 0.06], [2.2, 0.7, 0.12], [1.95, 0.8, 0.2], [1.02, 0.94, 0.2], [-1.62, 1.0, 0.1], [-2.2, 0.94, 0.08]]), 1.74, side(0), 0.05);
  span(b, TYRE, [-0.7, 0.7], [0.2, 0.5], [-1.9, 1.9]);
  extrude(b, GLASS, outline([[1.08, 0.9], [0.32, 1.38, 0.1], [-0.95, 1.41, 0.16], [-1.8, 0.95]]), 1.5, side(0), 0.05);
  extrude(b, TINT, outline([[0.34, 1.35], [0.2, 1.43, 0.06], [-0.85, 1.46, 0.08], [-1.06, 1.38]]), 1.42, side(0), 0.03);
  for (const s of [-1, 1]) {
    for (const [z0, y0, z1, y1] of [[1.0, 0.94, 0.3, 1.41], [-0.3, 0.95, -0.34, 1.42], [-1.66, 0.98, -0.95, 1.42]]) rod(b, TINT, 0.032, [s * 0.77, y0, z0], [s * 0.71, y1, z1], 6);
    block(b, TINT, 0.14, 0.1, 0.09, pose(s * 0.96, 0.98, 0.72), 0.03, 1);
    span(b, CHROME, s > 0 ? [0.866, 0.882] : [-0.882, -0.866], [0.8, 0.825], [-0.42, -0.26]);
    span(b, CHROME, s > 0 ? [0.866, 0.882] : [-0.882, -0.866], [0.8, 0.825], [0.4, 0.56]);
    span(b, TRIM, s > 0 ? [0.84, 0.885] : [-0.885, -0.84], [0.24, 0.33], [-0.86, 0.92]);
  }
  span(b, TRIM, [-0.52, 0.52], [0.34, 0.6], [2.17, 2.245]);
  for (const s of [-1, 1]) span(b, 0xe9e9e4, [-0.26, 0.26], [0.5, 0.6], s > 0 ? [2.243, 2.255] : [-2.235, -2.215]);
  if (taxi) { block(b, 0xf6f3e6, 0.62, 0.15, 0.2, pose(0, 1.54, -0.2), 0.03, 1); for (const s of [-1, 1]) span(b, 0xf6f3e6, s > 0 ? [0.868, 0.879] : [-0.879, -0.868], [0.6, 0.7], [-0.9, 0.9]); }
  wheels(b, r, 0.22, 0.755, [f, k]);
}
const sedanLamps = [[0.62, 0.68, 2.2, 0.36, 0.13], [0.62, 0.84, -2.2, 0.36, 0.13]];

function suv(b) {
  const [f, k] = [1.4, -1.36], r = 0.37;
  extrude(b, TINT, outline([[-2.25, 0.5, 0.05], [-2.16, 0.34], ...hump(k, 0.36, 0.45), ...hump(f, 0.36, 0.45), [2.16, 0.34], [2.28, 0.55, 0.06], [2.26, 0.92, 0.12], [2.0, 1.03, 0.14], [1.12, 1.1, 0.14], [-2.2, 1.14, 0.08]]), 1.84, side(0), 0.05);
  span(b, TYRE, [-0.75, 0.75], [0.26, 0.6], [-1.95, 1.95]);
  extrude(b, GLASS, outline([[1.16, 1.06], [0.56, 1.66, 0.1], [-1.86, 1.7, 0.12], [-2.18, 1.1]]), 1.6, side(0), 0.05);
  extrude(b, TINT, outline([[0.6, 1.63], [0.46, 1.72, 0.06], [-1.8, 1.76, 0.08], [-1.98, 1.66]]), 1.54, side(0), 0.03);
  for (const s of [-1, 1]) {
    for (const [z0, y0, z1, y1] of [[1.1, 1.1, 0.54, 1.69], [-0.24, 1.12, -0.26, 1.72], [-1.3, 1.12, -1.32, 1.72]]) rod(b, TINT, 0.036, [s * 0.82, y0, z0], [s * 0.77, y1, z1], 6);
    extrude(b, TINT, outline([[-1.66, 1.12], [-1.62, 1.7], [-1.92, 1.7], [-2.2, 1.12]]), 0.04, side(s * 0.8));
    block(b, TINT, 0.14, 0.13, 0.1, pose(s * 1.01, 1.16, 0.84), 0.03, 1);
    rod(b, CHROME, 0.02, [s * 0.66, 1.81, 0.2], [s * 0.66, 1.81, -1.6], 6);
    span(b, TRIM, s > 0 ? [0.89, 0.94] : [-0.94, -0.89], [0.3, 0.42], [-0.9, 0.92]);
  }
  span(b, TRIM, [-0.62, 0.62], [0.46, 0.86], [2.22, 2.285]);
  for (const s of [-1, 1]) span(b, 0xe9e9e4, [-0.26, 0.26], [0.56, 0.67], s > 0 ? [2.283, 2.295] : [-2.262, -2.24]);
  wheels(b, r, 0.24, 0.795, [f, k]);
}
const suvLamps = [[0.7, 0.9, 2.24, 0.34, 0.14], [0.78, 0.98, -2.24, 0.16, 0.32]];

function bus(b) {
  const L = 5.2, W = 1.24, r = 0.46;
  extrude(b, TINT, outline([[-L, 0.42], ...hump(-2.9, 0.44, 0.56), ...hump(3.0, 0.44, 0.56), [L, 0.42], [L + 0.06, 1.3], [L, 2.9, 0.18], [-L, 2.95, 0.15]]), W * 2, side(0), 0.05);
  span(b, TYRE, [-1, 1], [0.34, 0.8], [-L + 0.3, L - 0.3]);
  for (const s of [-1, 1]) {
    span(b, GLASS, s > 0 ? [W - 0.01, W + 0.015] : [-W - 0.015, -W + 0.01], [1.35, 2.42], [-L + 0.35, L - 0.25]);
    for (let z = -L + 1.5; z < L - 1; z += 1.35) span(b, TINT, s > 0 ? [W, W + 0.022] : [-W - 0.022, -W], [1.35, 2.42], [z - 0.04, z + 0.04]);
    span(b, 0xf3f3ee, s > 0 ? [W, W + 0.012] : [-W - 0.012, -W], [0.86, 1.02], [-L + 0.05, L - 0.05]);
    rod(b, TRIM, 0.025, [s * 1.2, 2.6, L], [s * 1.5, 2.3, L + 0.25], 6);
    block(b, TRIM, 0.16, 0.36, 0.08, pose(s * 1.52, 2.1, L + 0.27), 0.03, 1);
  }
  for (const z of [3.9, -0.6]) span(b, 0x2c3640, [-W - 0.02, -W + 0.01], [0.48, 2.42], [z - 0.55, z + 0.55]); // doors on the kerb side
  span(b, GLASS, [-1.08, 1.08], [1.25, 2.5], [L - 0.05, L + 0.075]);
  span(b, 0x14181d, [-0.8, 0.8], [2.55, 2.8], [L - 0.05, L + 0.04]);
  span(b, GLASS, [-0.95, 0.95], [1.5, 2.45], [-L - 0.012, -L + 0.05]);
  block(b, 0xd9dde0, 1.5, 0.24, 2.6, pose(0, 3.02, -1.2), 0.08, 1);
  span(b, TRIM, [-1.18, 1.18], [0.34, 0.6], [L - 0.05, L + 0.1]);
  wheels(b, r, 0.3, 1.06, [3.0, -2.9]);
}
const busLamps = [[0.86, 0.82, 5.26, 0.36, 0.16], [1.0, 1.1, -5.22, 0.16, 0.42]];

function van(b) {
  const r = 0.34;
  extrude(b, TINT, outline([[-2.4, 0.36], ...hump(-1.55, 0.33, 0.42), ...hump(1.5, 0.33, 0.42), [2.3, 0.36], [2.42, 0.6, 0.1], [2.3, 1.06, 0.12], [1.62, 1.94, 0.16], [1.2, 2.02, 0.1], [-2.4, 2.04, 0.1]]), 1.8, side(0), 0.05);
  span(b, TYRE, [-0.74, 0.74], [0.22, 0.6], [-2.1, 2.1]);
  extrude(b, GLASS, outline([[2.27, 1.14], [1.68, 1.88], [1.6, 1.86], [2.17, 1.1]]), 1.6, side(0));
  for (const s of [-1, 1]) {
    extrude(b, GLASS, outline([[2.0, 1.16], [1.55, 1.78, 0.04], [0.72, 1.78], [0.72, 1.16]]), 0.02, side(s * 0.898));
    span(b, 0x9aa1a7, s > 0 ? [0.897, 0.905] : [-0.905, -0.897], [0.5, 1.9], [0.58, 0.6]);
    block(b, TRIM, 0.16, 0.22, 0.1, pose(s * 1.02, 1.3, 1.75), 0.03, 1);
  }
  span(b, TRIM, [-0.7, 0.7], [0.4, 0.72], [2.33, 2.43]);
  wheels(b, r, 0.22, 0.785, [1.5, -1.55]);
}
const vanLamps = [[0.7, 0.84, 2.35, 0.3, 0.16], [0.8, 1.15, -2.4, 0.12, 0.5]];

function motorbike(b) {
  const r = 0.27;
  for (const z of [0.62, -0.6]) {
    b.turn = [r, z, 1 / r];
    b.add(TYRE, new THREE.TorusGeometry(r - 0.045, 0.045, 5, 14).rotateY(Math.PI / 2), pose(0, r, z));
    for (let k = 0; k < 5; k++) block(b, CHROME, 0.03, r * 1.5, 0.03, pose(0, r, z, k * Math.PI / 5), 0);
    b.turn = [0, 0, 0];
  }
  extrude(b, TINT, outline([[0.5, 0.86, 0.05], [0.42, 0.44, 0.1], [0.1, 0.34, 0.05], [-0.25, 0.36, 0.08], [-0.85, 0.62, 0.05], [-0.82, 0.76, 0.05], [-0.2, 0.7, 0.1], [0.12, 0.48, 0.08], [0.32, 0.92, 0.05]]), 0.2, side(0), 0.03);
  block(b, 0x1d1f22, 0.24, 0.09, 0.72, pose(0, 0.77, -0.42), 0);
  rod(b, TRIM, 0.03, [0, 0.95, 0.44], [0, r, 0.62], 6);
  rod(b, TRIM, 0.018, [-0.3, 1.02, 0.36], [0.3, 1.02, 0.36], 5);
  cyl(b, 0x5a5f64, 0.045, 0.045, 0.5, pose(0.15, 0.3, -0.5, Math.PI / 2), 10);
  // Rider
  const skin = 0xd9a47c, legs = 0x2a3340;
  extrude(b, 0x6f8fae, outline([[-0.36, 0.82, 0.06], [-0.12, 0.84, 0.06], [-0.02, 1.3, 0.08], [-0.2, 1.4, 0.06], [-0.34, 1.2, 0.1]]), 0.36, side(0), 0.05);
  for (const s of [-1, 1]) {
    rod(b, legs, 0.075, [s * 0.12, 0.88, -0.22], [s * 0.17, 0.82, 0.2], 6);
    rod(b, legs, 0.06, [s * 0.17, 0.82, 0.2], [s * 0.15, 0.4, 0.14], 6);
    block(b, 0x222222, 0.09, 0.07, 0.24, pose(s * 0.15, 0.38, 0.2), 0);
    rod(b, 0x6f8fae, 0.05, [s * 0.2, 1.3, -0.12], [s * 0.25, 1.08, 0.1], 6);
    rod(b, skin, 0.04, [s * 0.25, 1.08, 0.1], [s * 0.25, 1.04, 0.34], 6);
  }
  b.add(skin, new THREE.SphereGeometry(0.105, 9, 6), pose(0, 1.5, -0.08));
  b.add(TINT, new THREE.SphereGeometry(0.145, 11, 6, 0, Math.PI * 2, 0, Math.PI * 0.58), pose(0, 1.52, -0.1, -0.1));
}
const motorbikeLamps = [[0, 0.88, 0.52, 0.12, 0.1], [0, 0.68, -0.86, 0.12, 0.08]];

// The lit parts: lamps are [x, y, z, width, height], front ones white and rear ones red
function lampGeometry([front, rear]) {
  const p = new Painter();
  for (const [[x, y, z, w, h], color] of [[front, 0xfff2d8], [rear, 0xe01208]]) for (const s of x ? [-1, 1] : [0]) block(p, color, w, h, 0.05, pose(s * x, y, z), 0.02, 1);
  return p.build();
}

export const VEHICLES = {
  sedan: { draw: (b) => sedan(b), lamps: sedanLamps, length: 4.5 },
  taxi: { draw: (b) => sedan(b, true), lamps: sedanLamps, length: 4.5 },
  suv: { draw: suv, lamps: suvLamps, length: 4.6 },
  van: { draw: van, lamps: vanLamps, length: 4.9 },
  bus: { draw: bus, lamps: busLamps, length: 10.6 },
  motorbike: { draw: motorbike, lamps: motorbikeLamps, length: 1.9 },
};

// ---- People ----
function person(b) {
  const skin = 0xdcab86, shoe = 0x25262a;
  b.add(TINT, new THREE.LatheGeometry([[0.13, 0.82], [0.155, 0.95], [0.14, 1.1], [0.175, 1.3], [0.16, 1.4], [0.06, 1.46]].map(([x, y]) => new THREE.Vector2(x, y)), 12).scale(1.12, 1, 0.68), pose(0, 0, 0));
  cyl(b, skin, 0.05, 0.05, 0.1, pose(0, 1.48, 0), 10);
  b.add(skin, new THREE.SphereGeometry(0.105, 10, 8).scale(0.92, 1.14, 1), pose(0, 1.62, 0.005));
  b.add(0x221c19, new THREE.SphereGeometry(0.115, 11, 6, 0, Math.PI * 2, 0, Math.PI * 0.56).scale(0.96, 1.16, 1.04), pose(0, 1.635, -0.012, -0.28));
  for (const s of [-1, 1]) {
    b.turn = [0.86, 0, s * 0.46];
    cyl(b, 0x2f3744, 0.052, 0.082, 0.8, pose(s * 0.082, 0.47, 0), 8);
    block(b, shoe, 0.09, 0.075, 0.25, pose(s * 0.082, 0.04, 0.045), 0.03, 1);
    b.turn = [1.38, 0, -s * 0.36];
    cyl(b, TINT, 0.045, 0.055, 0.3, pose(s * 0.225, 1.25, 0, 0, 0, s * 0.1), 8);
    cyl(b, skin, 0.03, 0.038, 0.3, pose(s * 0.25, 0.97, 0.02), 6);
    b.turn = [0, 0, 0];
  }
}

// ---- Trees ----
const wind = { value: 0 }; // seconds
export const updateWind = (time) => { wind.value = time; };

function swaying(material, amount) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWind = wind;
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\n uniform float uWind;").replace("#include <begin_vertex>", `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float gust = uWind + instanceMatrix[3].x * 0.31 + instanceMatrix[3].z * 0.23;
        transformed.xz += ${amount.toFixed(3)} * transformed.y * vec2(sin(gust * 1.3) + 0.4 * sin(gust * 3.1 + position.y * 2.0), 0.7 * cos(gust * 1.1) + 0.4 * sin(gust * 2.7 + position.x * 2.0));
      #endif`);
  };
  material.customProgramCacheKey = () => `sway-${amount}`;
  return material;
}

// A crown made of cards that carry a picture of leaves. Their normals point away from the middle of the crown, so it
// is lit like one round shape. Every card is drawn from both sides.
function leafCrown(centre, radius, cards, size, rand) {
  const position = [], normal = [], uv = [], color = [];
  for (let i = 0; i < cards; i++) {
    const h = 1 - 2 * (i + 0.5) / cards, a = i * 2.39996, ring = Math.sqrt(1 - h * h), depth = 0.62 + 0.38 * Math.sqrt(rand());
    const n = new THREE.Vector3(Math.cos(a) * ring, h, Math.sin(a) * ring);
    const at = n.clone().multiply(radius).multiplyScalar(depth).add(centre);
    if (at.y < centre.y - radius.y * 0.62) continue;
    const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n.clone().add(new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5)).normalize())
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), rand() * 6.28));
    const s = size * (0.8 + rand() * 0.45), tone = (0.5 + 0.5 * depth) * (0.72 + 0.34 * (h + 1) / 2) * (0.9 + rand() * 0.2);
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => ({ p: new THREE.Vector3(x * s, y * s, 0).applyQuaternion(turn).add(at), t: [(x + 1) / 2, (y + 1) / 2] }));
    for (const k of [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]) {
      const { p, t } = corners[k], away = p.clone().sub(centre).divide(radius).normalize().lerp(n, 0.4).normalize();
      position.push(p.x, p.y, p.z);
      normal.push(away.x, away.y, away.z);
      uv.push(...t);
      color.push(tone, tone, tone * 0.92);
    }
  }
  const g = new THREE.BufferGeometry();
  for (const [name, data, n] of [["position", position, 3], ["normal", normal, 3], ["uv", uv, 2], ["color", color, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(data, n));
  return g;
}

const shadeTrunk = (b) => {
  const bark = 0x6f5a45;
  b.add(bark, new THREE.LatheGeometry([[0.42, 0], [0.27, 0.35], [0.22, 1.4], [0.18, 3.1], [0.1, 4.4]].map(([x, y]) => new THREE.Vector2(x, y)), 10), pose(0, 0, 0));
  for (let k = 0; k < 5; k++) { const a = k * 1.257 + 0.3; rod(b, bark, 0.075, [0, 2.7 + k * 0.16, 0], [Math.cos(a) * 1.5, 4.5 + (k % 2) * 0.5, Math.sin(a) * 1.5], 6); }
};

const PALM_HEIGHT = 8.4;
const palmTrunk = (b) => {
  const pts = [[0.36, 0], [0.24, 0.4]];
  for (let k = 0; k <= 16; k++) { const y = 0.6 + k * 0.4, r = 0.21 - k * 0.004; pts.push([r, y], [r + 0.016, y + 0.19]); }
  b.add(0x9b8f7e, new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 12), pose(0, 0, 0));
  b.add(0x6d8a4a, new THREE.LatheGeometry([[0.17, 7.0], [0.2, 7.3], [0.13, 8.1], [0.06, 8.5]].map(([x, y]) => new THREE.Vector2(x, y)), 12), pose(0, 0, 0));
};

// Fronds: strips that rise, bend over and hang, with a fold along the stem
function palmCrown(rand) {
  const position = [], normal = [], uv = [], color = [], steps = 7;
  for (let i = 0; i < 17; i++) {
    const a = i * 2.39996, rise = 1.15 - (i / 17) * 1.35, length = 3.0 + rand() * 0.5, dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), across = new THREE.Vector3(-dir.z, 0, dir.x);
    const tone = 0.68 + 0.34 * (1 - i / 17), rows = [];
    let r = 0.05, y = PALM_HEIGHT - 0.25, lean = rise;
    for (let k = 0; k <= steps; k++) {
      const w = 0.62 * Math.sin(Math.PI * Math.min(1, 0.22 + k / steps * 0.72)), stem = dir.clone().multiplyScalar(r).setY(y), droop = new THREE.Vector3(0, -w * 0.55, 0);
      rows.push({ stem, l: stem.clone().addScaledVector(across, -w).add(droop), r: stem.clone().addScaledVector(across, w).add(droop), n: new THREE.Vector3(-Math.sin(lean) * dir.x, Math.cos(lean), -Math.sin(lean) * dir.z), v: k / steps });
      r += Math.cos(lean) * length / steps;
      y += Math.sin(lean) * length / steps;
      lean -= 0.3;
    }
    const put = (row, key, u, bend) => {
      const p = row[key], n = row.n.clone().addScaledVector(across, bend).normalize();
      position.push(p.x, p.y, p.z); normal.push(n.x, n.y, n.z); uv.push(u, row.v * 0.98 + 0.01); color.push(tone, tone, tone * 0.9);
    };
    for (let k = 0; k < steps; k++) for (const [key, u, bend] of [["l", 0.02, -0.45], ["r", 0.98, 0.45]]) {
      const A = rows[k], B = rows[k + 1], quad = [[A, "stem", 0.5, 0], [A, key, u, bend], [B, key, u, bend], [B, "stem", 0.5, 0]];
      for (const j of [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]) put(...quad[j]);
    }
  }
  const g = new THREE.BufferGeometry();
  for (const [name, data, n] of [["position", position, 3], ["normal", normal, 3], ["uv", uv, 2], ["color", color, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(data, n));
  return g;
}

// ---- Lamps and other street furniture ----
const lampPost = (b) => {
  const metal = 0x4a535d;
  cyl(b, metal, 0.16, 0.12, 0.5, pose(0, 0.25, 0), 8);
  cyl(b, metal, 0.085, 0.055, 6.6, pose(0, 3.7, 0), 8);
  rod(b, metal, 0.045, [0, 6.95, 0], [0, 7.35, 1.5], 6);
  block(b, metal, 0.26, 0.09, 0.8, pose(0, 7.38, 1.75, -0.12), 0.03, 1);
};
const lampBulb = (b) => { block(b, 0xffffff, 0.2, 0.03, 0.62, pose(0, 7.325, 1.76, -0.12), 0.01, 1); };

const bench = (b) => {
  for (const z of [-0.18, -0.04, 0.1, 0.24]) span(b, 0x9a6b43, [-0.95, 0.95], [0.42, 0.46], [z - 0.055, z + 0.055]);
  for (const y of [0.6, 0.76]) block(b, 0x9a6b43, 1.9, 0.11, 0.035, pose(0, y, -0.29 - (y - 0.6) * 0.3, -0.18), 0.008, 1);
  for (const x of [-0.75, 0.75]) { span(b, 0x3a4047, [x - 0.03, x + 0.03], [0, 0.42], [-0.26, -0.2]); span(b, 0x3a4047, [x - 0.03, x + 0.03], [0, 0.42], [0.2, 0.26]); rod(b, 0x3a4047, 0.025, [x, 0.4, -0.23], [x, 0.86, -0.36], 6); }
};

// signal head with three lamps; they are lit by meshes of their own
const signalPost = (b) => {
  cyl(b, 0x3c434b, 0.09, 0.07, 4.6, pose(0, 2.3, 0), 12);
  block(b, 0x1b1f24, 0.42, 1.22, 0.3, pose(0, 4.1, 0.14), 0.06, 1);
  for (const y of [3.74, 4.1, 4.46]) b.add(0x1b1f24, new THREE.CylinderGeometry(0.16, 0.16, 0.2, 14, 1, true, Math.PI * 0.5, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI), pose(0, y, 0.36));
  span(b, 0x3c434b, [-0.05, 0.05], [3.9, 4.0], [-0.05, 0.05]);
};
export const SIGNAL_LAMPS = { red: 4.46, yellow: 4.1, green: 3.74 };

const boat = (b) => {
  const hull = [[9, 0, 0.9, 1.7], [7.5, 1.1, 0.15, 1.55], [4, 2.0, -0.2, 1.4], [-6, 2.1, -0.2, 1.4], [-8.5, 1.9, 0.0, 1.5]].map(([z, w, y0, y1]) => ({ z, w, y0, y1 }));
  const position = [], tri = (...p) => position.push(...p.flat());
  for (let i = 0; i < hull.length - 1; i++) for (const s of [-1, 1]) {
    const A = hull[i], B = hull[i + 1], a = [s * A.w * 0.72, A.y0, A.z], c = [s * A.w, A.y1, A.z], d = [s * B.w * 0.72, B.y0, B.z], e = [s * B.w, B.y1, B.z];
    if (s > 0) { tri(a, d, e); tri(a, e, c); } else { tri(a, e, d); tri(a, c, e); }
  }
  const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.computeVertexNormals();
  b.add(TINT, g, pose(0, 0, 0));
  span(b, TINT, [-1.9, 1.9], [0, 1.5], [-8.52, -8.4]);
  extrude(b, 0xb48d62, outline([[-1.85, -8.4], [1.85, -8.4], [2.05, -6], [1.95, 4], [1.05, 7.4], [0, 8.9], [-1.05, 7.4], [-1.95, 4], [-2.05, -6]].map(([x, z]) => [x, -z])), 0.06, pose(0, 1.36, 0, -Math.PI / 2));
  span(b, 0xf2f1ec, [-1.55, 1.55], [1.4, 3.2], [-7, 2.2], 0.12);
  span(b, 0x24303a, [-1.58, 1.58], [2.0, 2.75], [-6.6, 2.24]);
  span(b, 0xf2f1ec, [-1.15, 1.15], [3.2, 4.5], [-1.2, 1.6], 0.1);
  span(b, 0x24303a, [-1.18, 1.18], [3.65, 4.25], [-1.0, 1.64]);
  extrude(b, 0xd7dce0, outline(rect(-1.7, -2.6, 1.7, 7.2)), 0.08, pose(0, 3.28, 0, -Math.PI / 2));
};

// ---- Putting many of one kind on the map ----
const flat = (w, d) => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2);

// spots: [x, y, z, turn, size, colour?]
function many(geometry, material, spots, { shadow = true, tint = false } = {}) {
  const mesh = new THREE.InstancedMesh(geometry, material, spots.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), color = new THREE.Color();
  spots.forEach(([x, y, z, turn = 0, size = 1, hex = 0xffffff], i) => {
    mesh.setMatrixAt(i, m.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(up, turn), new THREE.Vector3(size, size, size)));
    if (tint) mesh.setColorAt(i, color.set(hex));
  });
  mesh.castShadow = shadow;
  mesh.receiveShadow = shadow;
  mesh.computeBoundingSphere();
  return mesh;
}

// Meshes that share the place of their instances with another one
function follow(leader, geometry, material) {
  const mesh = new THREE.InstancedMesh(geometry, material, leader.count);
  mesh.instanceMatrix = leader.instanceMatrix;
  mesh.boundingSphere = leader.boundingSphere;
  mesh.frustumCulled = leader.frustumCulled;
  return mesh;
}

export function createStreetKit() {
  const rand = seededRandom(515), plain = paintedMaterial({ roughness: 0.62, metalness: 0.12 });
  const foliage = (map, amount) => swaying(new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.85, alphaTest: 0.45, alphaToCoverage: true }), amount);
  const leaves = foliage(createLeafTexture(), 0.004), fronds = foliage(createFrondTexture(), 0.0055);
  const bulbs = new THREE.MeshBasicMaterial({ color: 0xffffff }), glowMap = createGlowTexture();
  const glow = (color) => new THREE.MeshBasicMaterial({ map: glowMap, color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const pools = glow(0xffc983), beams = glow(0xffeccb), lamps = new THREE.MeshBasicMaterial({ vertexColors: true });
  const beamMeshes = [], poolMeshes = [];

  return {
    plain,
    many: (geometry, spots, material = plain) => many(geometry, material, spots),
    follow,
    // Bulbs that belong to other meshes, and the light they throw on the ground: size and z in metres
    light(leader, bulb, size, z) {
      const pool = follow(leader, flat(size, size).translate(0, 0.05, z), pools);
      poolMeshes.push(pool);
      return [follow(leader, bulb, bulbs), pool];
    },
    shadeTrees(spots) {
      const crown = leafCrown(new THREE.Vector3(0, 5.5, 0), new THREE.Vector3(2.7, 1.9, 2.7), 92, 0.86, rand);
      return [many(painted(shadeTrunk), plain, spots), many(crown, leaves, spots, { tint: true })];
    },
    hedges(spots) {
      return [many(leafCrown(new THREE.Vector3(0, 0.55, 0), new THREE.Vector3(1.05, 0.62, 1.05), 40, 0.42, rand), leaves, spots, { tint: true })];
    },
    palms(spots) { return [many(painted(palmTrunk), plain, spots), many(palmCrown(rand), fronds, spots, { tint: true })]; },
    benches: (spots) => [many(painted(bench), plain, spots)],
    signals: (spots) => [many(painted(signalPost), plain, spots)],
    lamps(spots) {
      const posts = many(painted(lampPost), plain, spots);
      return [posts, ...this.light(posts, painted(lampBulb), 24, 1.6)];
    },
    boats: (count) => {
      const mesh = many(painted(boat), plain, Array.from({ length: count }, () => [0, 0, 0]), { tint: true });
      mesh.frustumCulled = false;
      return mesh;
    },

    // Vehicles or people that move: place(i, x, y, z, turn, size, metres travelled). load draws what a person carries
    fleet(kind, colors, load = () => {}) {
      const isPerson = kind === "person", spec = VEHICLES[kind];
      const geometry = painted(isPerson ? (b) => { person(b); load(b); } : spec.draw), n = colors.length;
      const travel = new THREE.InstancedBufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute("travel", travel);
      const body = new THREE.InstancedMesh(geometry, isPerson ? this.people : this.paint, n);
      body.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      colors.forEach((hex, i) => body.setColorAt(i, new THREE.Color(hex)));
      body.castShadow = body.receiveShadow = true;
      body.frustumCulled = false; // it is all over the city
      const meshes = [body];
      if (spec) {
        meshes.push(follow(body, lampGeometry(spec.lamps), lamps));
        const reach = kind === "motorbike" ? 8 : 14, beam = follow(body, flat(kind === "motorbike" ? 4.5 : 8, reach).translate(0, 0.06, spec.length / 2 + reach / 2 - 2), beams);
        beamMeshes.push(beam);
        meshes.push(beam);
      }
      const at = body.instanceMatrix.array;
      return {
        meshes,
        // pitch: the front points down on a ramp, up when below 0
        place(i, x, y, z, turn, size, metres, pitch = 0) {
          const c = Math.cos(turn) * size, s = Math.sin(turn) * size, cp = Math.cos(pitch), sp = Math.sin(pitch), k = i * 16;
          at[k] = c; at[k + 1] = 0; at[k + 2] = -s; at[k + 3] = 0;
          at[k + 4] = s * sp; at[k + 5] = size * cp; at[k + 6] = c * sp; at[k + 7] = 0;
          at[k + 8] = s * cp; at[k + 9] = -size * sp; at[k + 10] = c * cp; at[k + 11] = 0;
          at[k + 12] = x; at[k + 13] = y; at[k + 14] = z; at[k + 15] = 1;
          travel.array[i] = metres % 1000;
        },
        upload() { body.instanceMatrix.needsUpdate = travel.needsUpdate = true; },
      };
    },
    paint: paintedMaterial({ move: "roll", roughness: 0.3, metalness: 0.35 }),
    people: paintedMaterial({ move: "walk", roughness: 0.8 }),

    setMood(mood) {
      bulbs.color.set(0xffe3b4).multiplyScalar(mood.lampIntensity ? 1.2 + mood.lampIntensity * 1.6 : 0.75);
      pools.opacity = Math.min(1, mood.lampIntensity * 0.21);
      lamps.color.setScalar(0.62 + mood.headlightIntensity * 1.9);
      beams.opacity = Math.min(1, mood.headlightIntensity * 0.26);
      for (const mesh of poolMeshes) mesh.visible = mood.lampIntensity > 0;
      for (const mesh of beamMeshes) mesh.visible = mood.headlightIntensity > 0;
    },
  };
}
