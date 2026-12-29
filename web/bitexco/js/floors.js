// What people and robots walk on: the floors and carpets of the interiors, made of photos (photos.js), and the light of
// the ceiling lamps. There is no ceiling to see, so its light is only felt: as pools below the rows of lamps, and as
// the soft shadow under and beside furniture (shade.js). Signs, screens and the like add their own light (glow.js).

import * as THREE from "three";
import { CELL_D, CELL_W } from "./grid.js";
import { floorPhotos } from "./photos.js";

export const SHADE_HALF = [16, 10.2]; // half the size of the picture that shade.js makes, a bit more than the floor

const number = (value) => value.toFixed(5);

// ---- Lamps ----
// Rows of lamps two cells apart. uLamp is their colour times their power, set by the mood.
export const lampGlow = { value: new THREE.Color(0, 0, 0) };
// Picture of the light of signs and screens on the floor that is open, and how strong it is, also set by the mood
const dark = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
dark.needsUpdate = true;
export const signGlow = { tGlow: { value: dark }, uGlow: { value: 0 } };
export const lampShader = {
  vertex: (code) => `varying vec3 vPlace;
    ${code}`.replace("#include <fog_vertex>", `#include <fog_vertex>
    vec4 place = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      place = instanceMatrix * place;
    #endif
    vPlace = (modelMatrix * place).xyz;`),
  fragment: (code) => `varying vec3 vPlace;
    uniform vec3 uLamp;
    uniform sampler2D tGlow;
    uniform float uGlow;
    float lampPool(vec2 at) {
      vec2 near = 0.5 + 0.5 * cos(at * vec2(${number(Math.PI / CELL_W)}, ${number(Math.PI / CELL_D)}));
      return 0.3 + 1.4 * near.x * (0.35 + 0.65 * near.y);
    }
    ${code}`,
};
const onFloor = (place) => `${place} / vec2(${number(SHADE_HALF[0] * 2)}, ${number(SHADE_HALF[1] * 2)}) + 0.5`;
// facing: how much of the light a surface catches, 1 when it faces the ceiling. beside: the same for the light of signs
export const LAMP_LIGHT = (facing, beside) => `reflectedLight.directDiffuse += BRDF_Lambert(material.diffuseContribution)
      * (uLamp * lampPool(vPlace.xz) * max(0.0, ${facing}) + texture2D(tGlow, ${onFloor("vPlace.xz")}).rgb * uGlow * (${beside}));`;

// ---- Floors ----
// metres: width of the photo. tile: width and depth, every tile shows another part of the photo. rows: planks across the
// photo, which must stay whole. joint: width and colour between the tiles, brass or grout. diamond: dark stone where
// four tiles meet. differ: how much brighter or darker one tile is than the next. rough: roughness from the smoothest to
// the dullest spot. grey: only the light and dark of the photo, the colour comes from tint.
const HALF_CELL = [CELL_W / 2, CELL_D / 2], TWO_CELLS = [CELL_W * 2, CELL_D * 2], ENDLESS = 1000;
const BRASS = 0x9a7743;
const FLOORS = {
  marble:       { photo: "marble", metres: 2.4, tile: HALF_CELL, joint: 0.007, jointColor: 0x5f554a, differ: 0.1, rough: [0.14, 0.34], relief: 0.3, tint: 0xcdc9c4 },
  marble_inlay: { photo: "marble", metres: 2.4, tile: HALF_CELL, joint: 0.014, jointColor: BRASS, brass: 1, diamond: 0.12, differ: 0.1, rough: [0.12, 0.3], relief: 0.3, tint: 0xccbfaa },
  terrazzo:     { photo: "terrazzo", metres: 1.0, tile: TWO_CELLS, joint: 0.012, jointColor: BRASS, brass: 1, differ: 0.03, rough: [0.2, 0.42], relief: 0.25, tint: 0xc4bcb0 },
  oak:          { photo: "planks", metres: 1.75, tile: [ENDLESS, 1.75 / 8], rows: 8, differ: 0.16, rough: [0.34, 0.62], relief: 0.8, tint: 0xdcc9b4 },
  office_tile:  { photo: "screed", metres: 2.2, tile: HALF_CELL, joint: 0.005, jointColor: 0x55595d, differ: 0.09, rough: [0.3, 0.55], relief: 0.35, tint: 0xc8cbcc },
  lab_epoxy:    { photo: "screed", metres: 3.4, differ: 0, rough: [0.2, 0.42], relief: 0.12, tint: 0xa7b1b9 },
  concrete:     { photo: "slab", metres: 3, tile: TWO_CELLS, joint: 0.014, jointColor: 0x2b2d2f, differ: 0.08, rough: [0.5, 0.9], relief: 0.7, grey: true, tint: 0x7f8286 },
  carpet:       { photo: "carpet", metres: 0.8, tile: [0.5, 0.5], differ: 0.14, rough: [0.88, 1], relief: 0.9, grey: true, tint: 0x4b5768 },
  rug:          { photo: "carpet", metres: 0.8, differ: 0, rough: [0.88, 1], relief: 0.9, grey: true, tint: 0x808080 },
};
// Brightness of the photos that are used in grey, so that `tint` comes out as it is written
const AVERAGE = { slab: 0.093, carpet: 0.055 };

const noShade = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
noShade.needsUpdate = true;

// Makes a material lie on the floor: in the soft shadow of the furniture and under the lamps. With `kind` it shows that
// floor instead of its own colour. The floor plan gives the shadow afterwards, see shadeWith.
export function layOnFloor(material, kind = null, tint = null) {
  const shade = (material.userData.shade = { value: noShade });
  const floor = kind && FLOORS[kind], uniforms = { tShade: shade, uLamp: lampGlow, ...signGlow };
  if (floor) {
    const { photo, metres, tile = [ENDLESS, ENDLESS], rows = 1, joint = 0, jointColor = 0, brass = 0, diamond = 0, differ, rough, relief, grey } = floor;
    const color = new THREE.Color(tint ?? floor.tint);
    if (grey) color.multiplyScalar(1 / AVERAGE[photo]);
    Object.assign(uniforms, {
      tPhoto: floorPhotos[photo].color, tRelief: floorPhotos[photo].relief,
      uTile: { value: new THREE.Vector4(...tile, joint, diamond) },
      uLay: { value: new THREE.Vector4(1 / metres, rows, differ, relief) },
      uRough: { value: new THREE.Vector4(...rough, brass, grey ? 1 : 0) },
      uTint: { value: color }, uJoint: { value: new THREE.Color(jointColor) },
    });
  }
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = lampShader.vertex(shader.vertexShader);
    shader.fragmentShader = `uniform sampler2D tShade;
      ${floor ? FLOOR_UNIFORMS : ""}
      ${lampShader.fragment(shader.fragmentShader)}`
      .replace("#include <aomap_fragment>", `
      vec2 open = texture2D(tShade, ${onFloor("vPlace.xz")}).rg;
      ${LAMP_LIGHT("open.r", "0.4 + 0.6 * open.r")}
      reflectedLight.indirectDiffuse *= open.r;
      reflectedLight.indirectSpecular *= open.r * open.r;
      reflectedLight.directDiffuse *= mix(0.3, 1.0, open.r);
      reflectedLight.directSpecular *= open.r;`);
    if (!floor) return;
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <map_fragment>", FLOOR_COLOR)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(mix(uRough.x, uRough.y, relief.r), 0.35 + 0.4 * (1.0 - uRough.z), joint);")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = joint * uRough.z * 0.75;")
      .replace("#include <normal_fragment_maps>", `
      vec2 slope = (relief.gb * 2.0 - 1.0) * uLay.w * (1.0 - joint);
      normal = normalize((viewMatrix * vec4(slope.x, 1.0, slope.y, 0.0)).xyz);`);
  };
  material.customProgramCacheKey = () => `floor ${!!floor}`;
  return material;
}

export const floorMaterial = (kind, tint = null) => layOnFloor(new THREE.MeshStandardMaterial(), kind, tint);
export const shadeWith = (material, texture) => { if (material.userData.shade) material.userData.shade.value = texture; };

const FLOOR_UNIFORMS = `
  uniform sampler2D tPhoto, tRelief;
  uniform vec4 uTile, uLay, uRough;
  uniform vec3 uTint, uJoint;
  vec3 dice(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973) + 0.37);
    q += dot(q, q.yxz + 33.33);
    return fract((q.xxy + q.yzz) * q.zyx);
  }`;
const FLOOR_COLOR = `
  vec2 at = vPlace.xz, tile = floor(at / uTile.xy), inside = at - tile * uTile.xy;
  vec2 atX = dFdx(at), atY = dFdy(at);
  vec3 chance = uTile.x + uTile.y < 1999.0 ? dice(tile + 40.0) : vec3(0.0, 0.0, 0.5);
  vec2 spot = at * uLay.x + vec2(chance.x, floor(chance.y * uLay.y) / uLay.y * step(1.5, uLay.y) + chance.y * step(uLay.y, 1.5));
  vec3 photo = textureGrad(tPhoto, spot, atX * uLay.x, atY * uLay.x).rgb, relief = textureGrad(tRelief, spot, atX * uLay.x, atY * uLay.x).rgb;
  photo = mix(photo, vec3(dot(photo, vec3(0.2126, 0.7152, 0.0722))), uRough.w) * uTint * (1.0 + (chance.z - 0.5) * uLay.z);
  // Joints get fainter with distance instead of breaking up
  vec2 edge = min(inside, uTile.xy - inside);
  float pixel = max(length(atX), length(atY)), joint = 0.0;
  if (uTile.z > 0.0) joint = clamp((uTile.z * 0.5 - min(edge.x, edge.y)) / pixel + 0.5, 0.0, 1.0) * min(1.0, uTile.z / pixel);
  if (uTile.w > 0.0) {
    float corner = (edge.x + edge.y - uTile.w) * 0.7071;
    photo = mix(photo, photo * vec3(0.10, 0.09, 0.085), clamp(0.5 - corner / pixel, 0.0, 1.0));
    joint = mix(joint, min(1.0, uTile.z / pixel), clamp((uTile.z * 0.5 - abs(corner)) / pixel + 0.5, 0.0, 1.0));
    if (corner < -uTile.z) joint = 0.0;
  }
  diffuseColor.rgb = mix(photo, uJoint, joint);
  #ifdef USE_MAP
    diffuseColor.rgb *= texture2D(map, vMapUv).rgb; // border of a rug
  #endif`;
