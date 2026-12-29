// The soft shadow of the furniture on the floor. The light of a room comes from its whole ceiling, so a spot on the
// floor is as dark as the furniture around it hides the ceiling. That never changes, so it is worked out once for each
// layout on the graphics card and kept as a picture of the floor.

import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { SHADE_HALF } from "./floors.js";

const WIDTH = 1280, HEIGHT = 816; // 2.5 cm per pixel

// What stands on each spot: height of its underside in red and, counted downwards, of its top in green
const heights = new THREE.ShaderMaterial({
  side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true,
  blending: THREE.CustomBlending, blendEquation: THREE.MinEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  vertexShader: `
    varying float vHeight;
    void main() {
      vec4 at = vec4(position, 1.0);
      #ifdef USE_INSTANCING
        at = instanceMatrix * at;
      #endif
      at = modelMatrix * at;
      vHeight = at.y;
      gl_Position = vec4(at.x / ${SHADE_HALF[0].toFixed(1)}, at.z / ${SHADE_HALF[1].toFixed(1)}, 0.0, 1.0);
    }`,
  fragmentShader: `
    varying float vHeight;
    void main() { gl_FragColor = vec4(vHeight, -vHeight, 0.0, 1.0); }`,
});

// From every spot the shader looks in 20 directions. The ceiling along one is cut into 32 slices that give the same
// amount of light, one bit each, and everything on the way strikes out the slices behind it.
const look = new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false, uniforms: { tHeights: { value: null } },
  vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
  fragmentShader: `
    varying vec2 vUv;
    uniform sampler2D tHeights;
    float height(float h, float r) { return h <= 0.0 ? 0.0 : h * h / (h * h + r * r); }
    uint slices(float from, float to) {
      uint a = uint(clamp(from * 32.0 + 0.5, 0.0, 32.0)), b = uint(clamp(to * 32.0 + 0.5, 0.0, 32.0));
      uint below = a == 0u ? 0u : (a > 31u ? 0xffffffffu : (1u << a) - 1u), upTo = b > 31u ? 0xffffffffu : (1u << b) - 1u;
      return upTo & ~below;
    }
    float count(uint n) {
      n = n - ((n >> 1) & 0x55555555u);
      n = (n & 0x33333333u) + ((n >> 2) & 0x33333333u);
      return float((((n + (n >> 4)) & 0x0f0f0f0fu) * 0x01010101u) >> 24);
    }
    void main() {
      float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), open = 0.0;
      for (int i = 0; i < 20; i++) {
        float a = (float(i) + turn) * 0.314159265, r0 = 0.0, r1 = 0.035;
        vec2 way = vec2(cos(a), sin(a)) / vec2(${(SHADE_HALF[0] * 2).toFixed(1)}, ${(SHADE_HALF[1] * 2).toFixed(1)});
        uint hidden = 0u;
        for (int k = 0; k < 16; k++) {
          vec2 at = textureLod(tHeights, vUv + way * mix(r0, r1, 0.5 + 0.5 * turn), 0.0).rg;
          float low = at.x, high = -at.y;
          if (high > 0.03 && low < 50.0) hidden |= slices(height(low < 0.03 ? 0.0 : low, r1), height(high, max(r0, 0.02)));
          r0 = r1;
          r1 = r1 * 1.32 + 0.012;
        }
        open += 32.0 - count(hidden);
      }
      gl_FragColor = vec4(vec3(pow(open / 640.0, 1.35)), 1.0); // a little deeper, as walls take light away too
    }`,
});

// The directions differ from pixel to pixel, which this smooths out. Furniture hides what is under it anyway.
const smooth = new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false, uniforms: { tShade: { value: null } },
  vertexShader: look.vertexShader,
  fragmentShader: `
    varying vec2 vUv;
    uniform sampler2D tShade;
    void main() {
      float sum = 0.0, total = 0.0;
      for (int y = -3; y <= 3; y++) for (int x = -3; x <= 3; x++) {
        float w = exp(-float(x * x + y * y) / 6.0);
        sum += w * textureLod(tShade, vUv + vec2(x, y) / vec2(${WIDTH}.0, ${HEIGHT}.0), 0.0).r;
        total += w;
      }
      gl_FragColor = vec4(vec3(sum / total), 1.0);
    }`,
});

// meshes: what stands on the floor. Returns the picture, 1 where nothing is in the way of the light.
export function bakeShade(renderer, meshes) {
  const nearest = { type: THREE.HalfFloatType, format: THREE.RGFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false };
  const map = new THREE.WebGLRenderTarget(WIDTH, HEIGHT, nearest), rough = new THREE.WebGLRenderTarget(WIDTH, HEIGHT, { depthBuffer: false });
  const shade = new THREE.WebGLRenderTarget(WIDTH, HEIGHT, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 });
  const stage = new THREE.Scene(), camera = new THREE.Camera(), before = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
  for (const mesh of meshes) {
    const copy = mesh.clone();
    copy.material = heights;
    copy.frustumCulled = false;
    stage.add(copy);
  }
  renderer.setRenderTarget(map);
  renderer.setClearColor(new THREE.Color(99, 99, 99), 1);
  renderer.clear();
  const { autoClear } = renderer, shadows = renderer.shadowMap.autoUpdate;
  renderer.autoClear = renderer.shadowMap.autoUpdate = false;
  renderer.render(stage, camera);
  renderer.setClearColor(before, alpha);

  const quad = new FullScreenQuad(look);
  look.uniforms.tHeights.value = map.texture;
  renderer.setRenderTarget(rough);
  quad.render(renderer);
  quad.material = smooth;
  smooth.uniforms.tShade.value = rough.texture;
  renderer.setRenderTarget(shade);
  quad.render(renderer);
  renderer.setRenderTarget(null);
  Object.assign(renderer, { autoClear });
  renderer.shadowMap.autoUpdate = shadows;
  quad.dispose();
  map.dispose();
  rough.dispose();
  return shade.texture;
}
