// How a frame gets onto the screen: the scene is drawn larger than the screen and with multisampling, darkened in
// the corners where things meet (ambient occlusion), given bloom and tone mapped. When the computer cannot keep up,
// the picture gets a step coarser instead of the animation getting choppy.

import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

// scale: pixels drawn per screen pixel along one side
const LEVELS = [
  { scale: 1.5, shadow: 4096, occlusion: true },
  { scale: 1.0, shadow: 4096, occlusion: true },
  { scale: 1.0, shadow: 2048, occlusion: false },
  { scale: 0.75, shadow: 1024, occlusion: false },
];
const MAX_PIXELS = 5.4e6; // about 3K, enough for a 4K screen as well

const QUAD_VERTEX = "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }";

// Obscurance after McGuire et al., half size, from the depth buffer alone. Writes (openness, distance).
const OCCLUSION_FRAGMENT = `
  varying vec2 vUv;
  uniform sampler2D tDepth;
  uniform vec2 uTexel, uSlope, uShift, uRange;
  uniform float uRadius, uPower;
  const int SAMPLES = 14;

  vec3 at(vec2 uv) {
    float z = uRange.x * uRange.y / (uRange.y - (uRange.y - uRange.x) * textureLod(tDepth, uv, 0.0).x);
    return vec3((uv * 2.0 - 1.0 + uShift) * uSlope, -1.0) * z;
  }
  float order(vec2 p) { // 4 x 4 pattern of turns, averaged away by the blur
    ivec2 i = ivec2(mod(p, 4.0));
    int k = i.x + i.y * 4;
    int turns[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
    return float(turns[k]) / 16.0;
  }
  void main() {
    if (textureLod(tDepth, vUv, 0.0).x >= 1.0) { gl_FragColor = vec4(1.0, 1e4, 0.0, 1.0); return; }
    vec3 p = at(vUv);
    vec3 l = p - at(vUv - vec2(uTexel.x, 0.0)), r = at(vUv + vec2(uTexel.x, 0.0)) - p;
    vec3 b = p - at(vUv - vec2(0.0, uTexel.y)), t = at(vUv + vec2(0.0, uTexel.y)) - p;
    vec3 n = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(b.z) < abs(t.z) ? b : t));
    float dist = -p.z, R2 = uRadius * uRadius, sum = 0.0, turn = order(gl_FragCoord.xy) * 6.2832;
    vec2 reach = min(uRadius / dist, 0.35) * 0.5 / uSlope;
    for (int i = 0; i < SAMPLES; i++) {
      float k = (float(i) + 0.5) / float(SAMPLES), a = turn + float(i) * 2.39996;
      vec3 q = at(vUv + vec2(cos(a), sin(a)) * k * reach) - p;
      float vv = dot(q, q), f = max(1.0 - vv / R2, 0.0);
      sum += f * f * max(dot(q, n) - 0.0012 * dist, 0.0) / (vv + 0.02 * R2);
    }
    float open = max(0.0, 1.0 - sum * uPower * uRadius / float(SAMPLES));
    gl_FragColor = vec4(mix(open, 1.0, smoothstep(120.0, 260.0, dist)), dist, 0.0, 1.0);
  }
`;

const BLUR_FRAGMENT = `
  varying vec2 vUv;
  uniform sampler2D tOcclusion;
  uniform vec2 uTexel;
  void main() {
    float here = texture2D(tOcclusion, vUv).g, sum = 0.0, total = 0.0;
    for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) {
      vec2 s = textureLod(tOcclusion, vUv + (vec2(x, y) - 1.5) * uTexel, 0.0).rg;
      float w = max(0.0, 1.0 - abs(s.g - here) / (0.03 * here)) + 1e-4;
      sum += s.r * w;
      total += w;
    }
    gl_FragColor = vec4(vec3(sum / total), 1.0);
  }
`;

const quadMaterial = (fragmentShader, uniforms, extra = {}) => new THREE.ShaderMaterial({
  vertexShader: QUAD_VERTEX, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false,
  uniforms: Object.fromEntries(Object.entries(uniforms).map(([name, value]) => [name, { value }])), ...extra,
});

export function createPipeline(renderer, scene, camera, sunLight) {
  const frame = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
  const half = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, format: THREE.RGFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
  const occlusion = quadMaterial(OCCLUSION_FRAGMENT, { tDepth: frame.depthTexture, uTexel: new THREE.Vector2(), uSlope: new THREE.Vector2(), uShift: new THREE.Vector2(), uRange: new THREE.Vector2(), uRadius: 1, uPower: 1 });
  const blur = quadMaterial(BLUR_FRAGMENT, { tOcclusion: half.texture, uTexel: new THREE.Vector2() },
    { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  const occlusionQuad = new FullScreenQuad(occlusion), blurQuad = new FullScreenQuad(blur);
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0, 0.3, 1);
  const output = new OutputPass();
  output.renderToScreen = true;

  let level = 0;
  function resize() {
    const w = window.innerWidth, h = window.innerHeight, { scale, shadow } = LEVELS[level];
    const ratio = Math.min((window.devicePixelRatio || 1) * scale, 2.5, Math.max(0.75, Math.sqrt(MAX_PIXELS / (w * h))));
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h);
    const W = Math.floor(w * ratio), H = Math.floor(h * ratio);
    frame.setSize(W, H);
    half.setSize(W >> 1, H >> 1);
    bloom.setSize(W >> 1, H >> 1); // it is blurred anyway
    occlusion.uniforms.uTexel.value.set(1 / (W >> 1), 1 / (H >> 1));
    blur.uniforms.uTexel.value.copy(occlusion.uniforms.uTexel.value);
    if (sunLight.shadow.mapSize.x !== shadow) {
      sunLight.shadow.mapSize.set(shadow, shadow);
      sunLight.shadow.map?.dispose();
      sunLight.shadow.map = null;
    }
  }

  // ---- Watching the frame rate ----
  // trial: level and frame time from before the picture got coarser, until it is clear whether that helped
  let refresh = 1000 / 60, skip = 90, slow = 0, trial = null;
  const intervals = [];
  function watch(ms) {
    if (skip > 0) { skip--; return; }
    if (ms > 120) return; // the tab was in the background
    if (intervals.push(ms) < 90) return;
    intervals.sort((a, b) => a - b);
    const usual = intervals[45];
    refresh = Math.min(refresh, intervals[9]);
    intervals.length = 0;
    slow = usual > Math.max(refresh * 1.45, 8.6) ? slow + 1 : 0;
    if (!slow || (trial && usual < trial.usual * 0.85)) trial = null;
    if (slow < 2) return;
    if (level < LEVELS.length - 1) {
      trial ??= { level, usual };
      level++;
    } else if (trial) {
      // Even the coarsest picture is no faster: a screen with fewer frames per second sets the pace, not the drawing
      refresh = usual;
      level = trial.level;
      trial = null;
    } else return;
    slow = 0;
    skip = 60;
    resize();
  }

  return {
    resize,
    watch,
    bloom,
    // Building a floor or changing the view is not a sign of a slow computer
    settle: () => { skip = 90; intervals.length = 0; },
    setOcclusion(radius, power) {
      occlusion.uniforms.uRadius.value = radius;
      occlusion.uniforms.uPower.value = power;
    },
    get level() { return level; },
    set level(value) { level = value; resize(); },
    render() {
      renderer.setRenderTarget(frame);
      renderer.render(scene, camera);
      if (LEVELS[level].occlusion) {
        const slope = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), u = occlusion.uniforms;
        u.uSlope.value.set(slope * camera.aspect, slope);
        u.uShift.value.set(camera.projectionMatrix.elements[8], camera.projectionMatrix.elements[9]); // not 0 when the picture is off centre
        u.uRange.value.set(camera.near, camera.far);
        renderer.setRenderTarget(half);
        occlusionQuad.render(renderer);
        renderer.autoClear = false;
        renderer.setRenderTarget(frame);
        blurQuad.render(renderer);
        renderer.autoClear = true;
      }
      if (bloom.strength > 0) bloom.render(renderer, null, frame, 0, false);
      output.render(renderer, null, frame);
    },
  };
}
