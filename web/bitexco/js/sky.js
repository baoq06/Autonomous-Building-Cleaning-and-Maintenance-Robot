// Sky dome with clouds, sun and stars, and the light that reflections are made of (one bake per mood, kept).
// The colour at the horizon is also the colour of the fog, so the ground fades into the sky without an edge.

import * as THREE from "three";

const VERTEX = `
  varying vec3 vDir;
  void main() {
    vDir = position;
    gl_Position = (projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0)).xyww; // always behind everything
  }
`;

const FRAGMENT = `
  varying vec3 vDir;
  uniform vec3 uTop, uMid, uHorizon, uGround, uGlow, uCloud, uShade, uSun;
  uniform float uClouds, uStars, uTime, uDisc;
  uniform vec2 uFall;

  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float sum = 0.0, k = 0.5;
    for (int i = 0; i < 5; i++) { sum += k * noise(p); p = mat2(1.62, 1.18, -1.18, 1.62) * p; k *= 0.5; }
    return sum;
  }

  void main() {
    vec3 d = normalize(vDir);
    float h = d.y, sun = max(dot(d, uSun), 0.0);
    vec3 c = mix(uHorizon, uMid, smoothstep(0.0, 0.24, h));
    c = mix(c, uTop, smoothstep(0.12, 0.85, h));
    c += uGlow * (0.10 * pow(sun, 5.0) + 0.30 * pow(sun, 48.0));

    if (h > 0.0 && uStars > 0.0) {
      vec2 p = vec2(atan(d.z, d.x) * 64.0, h * 88.0), cell = floor(p);
      float r = hash(cell), size = 0.045 + 0.06 * hash(cell + 7.0);
      vec2 at = fract(p) - 0.5 - 0.7 * (vec2(hash(cell + 3.0), hash(cell + 5.0)) - 0.5);
      c += uStars * step(0.93, r) * smoothstep(size, 0.0, length(at)) * smoothstep(0.05, 0.3, h) * vec3(0.75, 0.85, 1.0);
    }
    if (h > 0.015) {
      vec2 p = d.xz / (h + 0.16) * 1.15 + vec2(uTime * 0.004, uTime * 0.0015) + 3.7;
      float n = fbm(p), lit = fbm(p + uSun.xz * 0.22);
      float cover = smoothstep(0.46, 0.74, n) * smoothstep(0.015, 0.16, h) * uClouds;
      vec3 cloud = mix(uCloud, uShade, clamp((lit - 0.42) * 2.4, 0.0, 1.0)) + uGlow * 0.35 * pow(sun, 9.0);
      c = mix(c, cloud, cover);
      sun *= 1.0 - 0.9 * cover;
    }
    c += uDisc * uGlow * smoothstep(0.99968, 0.99985, sun);
    c = mix(c, uGround, smoothstep(uFall.x, uFall.y, h));
    gl_FragColor = vec4(c * (1.0 + (hash(gl_FragCoord.xy) - 0.5) * 0.02), 1.0); // a little noise hides the colour steps
  }
`;

// Unit vector towards the sun
export const sunDirection = ({ elevation, azimuth }) => new THREE.Vector3().setFromSphericalCoords(
  1, THREE.MathUtils.degToRad(90 - elevation), THREE.MathUtils.degToRad(azimuth));

// A plain room with ceiling lights and one window side: what the furniture reflects
function createStudio() {
  const room = new THREE.Scene();
  const panel = (color, power, w, h, d, x, y, z, side = THREE.FrontSide) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side }));
    mesh.position.set(x, y, z);
    room.add(mesh);
  };
  panel(0xb9bcc0, 0.62, 30, 12, 22, 0, 4, 0, THREE.BackSide);
  panel(0x8d8a86, 0.55, 30, 0.2, 22, 0, -2, 0);
  for (const x of [-10, -5, 0, 5, 10]) panel(0xfff3e2, 7.5, 1.1, 0.1, 15, x, 9.9, 0);
  panel(0xcfe4ff, 2.6, 24, 6.5, 0.1, 0, 4.5, -10.9);
  for (const [x, z, h] of [[-8, 6, 3], [6, -5, 4], [11, 4, 2.5], [-11, -5, 5]]) panel(0x4b4f55, 0.6, 2, h, 2, x, h / 2 - 2, z);
  return room;
}

export function createSky(renderer) {
  const uniforms = Object.fromEntries(["uTop", "uMid", "uHorizon", "uGround", "uGlow", "uCloud", "uShade"].map((name) => [name, { value: new THREE.Color() }]));
  Object.assign(uniforms, { uSun: { value: new THREE.Vector3(0, 1, 0) }, uClouds: { value: 0 }, uStars: { value: 0 }, uTime: { value: 0 }, uDisc: { value: 1 }, uFall: { value: new THREE.Vector2() } });
  const material = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), material);
  dome.frustumCulled = false;
  dome.renderOrder = 1000; // last of the opaque objects, so hidden parts of the sky cost nothing

  function show(colors, sun) {
    for (const [name, key] of [["uTop", "top"], ["uMid", "mid"], ["uHorizon", "horizon"], ["uGround", "ground"], ["uGlow", "glow"], ["uCloud", "cloud"], ["uShade", "shade"]]) {
      uniforms[name].value.setHex(colors[key]);
    }
    uniforms.uGlow.value.multiplyScalar(colors.glowPower ?? 1);
    uniforms.uDisc.value = colors.disc ?? 0;
    uniforms.uFall.value.set(...(colors.fall ?? [-0.35, -0.8])); // below the horizon it stays the colour of the fog for a while
    uniforms.uClouds.value = colors.clouds ?? 0;
    uniforms.uStars.value = colors.stars ?? 0;
    uniforms.uSun.value.copy(sun);
  }

  // What the glass of the tower reflects: the sky, the street and a ring of dark buildings on the horizon
  const pmrem = new THREE.PMREMGenerator(renderer);
  const surroundings = new THREE.Scene();
  const ground = new THREE.MeshBasicMaterial(), blocks = new THREE.MeshBasicMaterial();
  surroundings.add(new THREE.Mesh(dome.geometry, material));
  surroundings.children[0].renderOrder = 1000;
  surroundings.children[0].frustumCulled = false;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(90, 48).rotateX(-Math.PI / 2), ground);
  floor.position.y = -6;
  surroundings.add(floor);
  for (let i = 0; i < 34; i++) {
    const a = i / 34 * Math.PI * 2, h = 5 + 9 * Math.abs(Math.sin(i * 2.7) * Math.cos(i * 1.3)), r = 44 + 14 * Math.abs(Math.sin(i * 4.1));
    const block = new THREE.Mesh(new THREE.BoxGeometry(5 + 3 * Math.abs(Math.sin(i * 1.9)), h, 5), blocks);
    block.position.set(Math.cos(a) * r, h / 2 - 6, Math.sin(a) * r);
    block.rotation.y = -a;
    surroundings.add(block);
  }

  const outside = new Map();
  let inside = null;
  return {
    dome,
    show,
    update: (dt) => { uniforms.uTime.value += dt; },
    // Reflections outside, by mood
    outdoor(key, mood) {
      if (!outside.has(key)) {
        show({ ...mood.sky, disc: 0 }, sunDirection(mood));
        ground.color.setHex(mood.sky.street);
        blocks.color.setHex(mood.sky.skyline);
        outside.set(key, pmrem.fromScene(surroundings, 0, 0.1, 200).texture);
      }
      return outside.get(key);
    },
    indoor: () => (inside ??= pmrem.fromScene(createStudio(), 0.03, 0.1, 100).texture),
  };
}
