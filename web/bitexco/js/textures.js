// Every texture of the page is drawn here on canvases, nothing is downloaded.
// The ones of the city are drawn to scale: one storey, like one unit of the scene, is a fixed number of pixels.

import * as THREE from "three";

export function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// scale > 1 gives a sharper picture from the same drawing
function makeCanvas(w, h, scale = 1) {
  const c = document.createElement("canvas");
  c.width = w * scale;
  c.height = h * scale;
  const ctx = c.getContext("2d");
  ctx.scale(scale, scale);
  return [c, ctx];
}

function finalizeTexture(canvas, { repeatX = 1, repeatY = 1, srgb = true, wrap = THREE.RepeatWrapping, anisotropy = 16 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = wrap;
  tex.wrapT = wrap;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const rgb = (r, g, b) => `rgb(${r | 0},${g | 0},${b | 0})`;

// Light of an office at night, seen from outside: ceiling lamps at the top, fading towards the floor
const WARM = [255, 206, 136], WHITE = [214, 232, 255];
function litWindow(ctx, x, y, w, h, [r, g, b], power) {
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, rgb(r * power, g * power, b * power));
  grad.addColorStop(0.3, rgb(r * power * 0.72, g * power * 0.7, b * power * 0.66));
  grad.addColorStop(1, rgb(r * power * 0.3, g * power * 0.27, b * power * 0.22));
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);
}

/**
 * Glass of the Bitexco tower, 64 panes around and 68 storeys high. The slabs and mullions in front of it are real
 * geometry (bitexco.js). Every pane leans a little differently (normalMap), which breaks up the reflections like on
 * a real curtain wall.
 */
export const FACADE_COLUMNS = 64;
export function createBitexcoFacadeTextures(floors) {
  const cols = FACADE_COLUMNS, cw = 32, fh = 60, W = cols * cw, H = floors * fh;
  const [cMap, ctx] = makeCanvas(W, H);
  const [cEmis, eCtx] = makeCanvas(W, H);
  const rand = seededRandom(24110098);
  eCtx.fillStyle = "#000000";
  eCtx.fillRect(0, 0, W, H);
  const tilt = new Uint8Array(cols * floors * 4);

  for (let f = 0; f < floors; f++) {
    const y = (floors - 1 - f) * fh, technical = [34, 51, 65, 66, 67].includes(f), lobby = f < 2;
    const litShare = technical ? 0.04 : 0.2 + rand() * 0.45;
    let run = 0, lit = null, power = 0;
    for (let c = 0; c < cols; c++) {
      const x = c * cw, tone = 0.9 + rand() * 0.2, dark = f < 5.4 + 3.2 * Math.sin(c / cols * Math.PI * 2 + 0.65);
      let [r, g, b] = dark ? [70, 82, 96] : [112 + f * 0.25, 142 + f * 0.25, 172 + f * 0.25];
      if (technical) [r, g, b] = [84, 96, 108];
      const grad = ctx.createLinearGradient(0, y, 0, y + fh);
      grad.addColorStop(0, rgb(r * tone * 0.8, g * tone * 0.82, b * tone * 0.86));
      grad.addColorStop(0.5, rgb(r * tone, g * tone, b * tone));
      grad.addColorStop(1, rgb(r * tone * 1.08, g * tone * 1.06, b * tone * 1.04));
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, cw, fh);
      if (technical) { // louvres
        ctx.fillStyle = "rgba(20, 26, 34, 0.55)";
        for (let k = 8; k < fh; k += 7) ctx.fillRect(x, y + k, cw, 3.4);
      } else if (!dark && rand() < 0.24) { // roller blind
        ctx.fillStyle = "rgba(206, 214, 222, 0.32)";
        ctx.fillRect(x + 1, y + 8, cw - 2, fh * (0.2 + rand() * 0.5));
      }
      // Offices span several panes, so light comes in runs
      if (run-- <= 0) {
        run = 1 + Math.floor(rand() * 7);
        lit = rand() < litShare ? (rand() < 0.62 ? WARM : WHITE) : null;
        power = 0.45 + rand() * 0.55;
      }
      if (lobby) litWindow(eCtx, x, y, cw, fh, WARM, 0.95);
      else if (lit) {
        litWindow(eCtx, x + 1, y + 11, cw - 2, fh - 13, lit, power * (0.85 + rand() * 0.15));
        eCtx.fillStyle = rgb(255 * power, 246 * power, 226 * power);
        eCtx.fillRect(x + 8, y + 15, cw - 16, 2.4);
        if (rand() < 0.5) { // desks and people in front of the light
          eCtx.fillStyle = "rgba(0, 0, 0, 0.42)";
          eCtx.fillRect(x + 2 + rand() * 8, y + fh - 19, 10 + rand() * 12, 17);
        }
      }
      const i = (f * cols + c) * 4;
      tilt[i] = 128 + (rand() - 0.5) * 7;
      tilt[i + 1] = 128 + (rand() - 0.5) * 6;
      tilt[i + 2] = tilt[i + 3] = 255;
    }
  }
  const normalMap = new THREE.DataTexture(tilt, cols, floors);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.magFilter = THREE.NearestFilter;
  normalMap.minFilter = THREE.LinearMipmapLinearFilter;
  normalMap.generateMipmaps = true;
  normalMap.needsUpdate = true;
  return { map: finalizeTexture(cMap), emissiveMap: finalizeTexture(cEmis), normalMap };
}

export function createVietnamFlagTexture() {
  const [c, ctx] = makeCanvas(512, 340);
  ctx.fillStyle = "#c81e17";
  ctx.fillRect(0, 0, 512, 340);
  const cx = 256, cy = 170, outer = 98, inner = 38;
  ctx.fillStyle = "#facc15";
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? outer : inner;
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = cx + Math.cos(ang) * rad;
    const y = cy + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  return finalizeTexture(c, { wrap: THREE.ClampToEdgeWrapping });
}

/**
 * Fronts of the city, BAYS x STOREYS windows to a tile and one window to a unit:
 * 0 blue curtain wall, 1 bronze ribbon windows, 2 concrete grid, 3 silver fins, 4 flats and shophouses (white, so
 * that the buildings can give it their own colour), 5 row of shops, one storey high.
 */
export const BAYS = 16, STOREYS = 24;
const SHOPS = ["CÀ PHÊ", "PHỞ 24H", "BÁNH MÌ", "NHÀ THUỐC", "SIÊU THỊ", "KHÁCH SẠN", "TRÀ SỮA", "NGÂN HÀNG", "HOA TƯƠI", "SÁCH", "THỜI TRANG", "CƠM TẤM", "ĐIỆN MÁY", "SPA", "QUÁN NHẬU", "TIỆM VÀNG"];

export function createCityFront(style) {
  const px = 64, storeys = style === 5 ? 1 : STOREYS, W = BAYS * px, H = storeys * px;
  const [cMap, ctx] = makeCanvas(W, H, style === 5 ? 2 : 1), [cEmis, eCtx] = makeCanvas(W, H, style === 5 ? 2 : 1), [cSurf, sCtx] = makeCanvas(W, H, 0.5);
  const rand = seededRandom(1400 + style * 211);
  const wall = ["#51606e", "#6e5d4d", "#c9c4b8", "#aeb7bf", "#f4f1ea", "#8b8f94"][style];
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, W, H);
  eCtx.fillStyle = "#000000";
  eCtx.fillRect(0, 0, W, H);
  sCtx.fillStyle = "rgb(0, 205, 0)"; // green: roughness, blue: metalness
  sCtx.fillRect(0, 0, W, H);
  // One pane of glass with its reflection of the sky, its shine and perhaps a light behind it
  const pane = (x, y, w, h, [r, g, b], light, metal = 170) => {
    const k = 0.82 + rand() * 0.36, grad = ctx.createLinearGradient(0, y, 0, y + h);
    grad.addColorStop(0, rgb(r * k * 1.15, g * k * 1.12, b * k * 1.1));
    grad.addColorStop(1, rgb(r * k * 0.78, g * k * 0.8, b * k * 0.84));
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);
    sCtx.fillStyle = `rgb(0, 34, ${metal})`;
    sCtx.fillRect(x, y, w, h);
    if (light) litWindow(eCtx, x, y, w, h, light[0], light[1]);
  };

  if (style === 5) {
    for (let c = 0; c < BAYS; c++) {
      const x = c * px, color = `hsl(${[8, 28, 145, 205, 350, 190, 45, 260][Math.floor(rand() * 8)]}, ${45 + rand() * 25}%, ${34 + rand() * 16}%)`;
      ctx.fillStyle = "#3a3d42";
      ctx.fillRect(x, 0, px, px);
      pane(x + 4, 24, px - 8, px - 24, [96, 104, 108], [WARM, 0.75 + rand() * 0.25], 60);
      ctx.fillStyle = eCtx.fillStyle = "rgba(20, 16, 12, 0.6)"; // goods, door
      for (let k = 0; k < 6; k++) { const w = 4 + rand() * 9, h = 6 + rand() * 16, gx = x + 5 + rand() * (px - 20); ctx.fillRect(gx, px - h, w, h); eCtx.fillRect(gx, px - h, w, h); }
      ctx.fillStyle = "#23262b"; ctx.fillRect(x + px * 0.62, 24, 1.5, 40); ctx.fillRect(x + 4, 24, px - 8, 1.5);
      ctx.fillStyle = color; ctx.fillRect(x + 1, 4, px - 2, 15);
      eCtx.fillStyle = color; eCtx.globalAlpha = 0.8; eCtx.fillRect(x + 1, 4, px - 2, 15); eCtx.globalAlpha = 1;
      for (const target of [ctx, eCtx]) {
        target.fillStyle = "#fffaf0";
        target.font = '700 9.5px "Segoe UI", sans-serif';
        target.textAlign = "center"; target.textBaseline = "middle";
        target.fillText(SHOPS[c], x + px / 2, 12.2, px - 8);
      }
      for (let k = 0; k < 8; k++) { ctx.fillStyle = k % 2 ? "#f2efe8" : color; ctx.fillRect(x + 2 + k * 7.5, 19, 7.5, 6); } // awning
    }
  } else for (let r = 0; r < STOREYS; r++) {
    const y = r * px;
    let run = 0, light = null;
    for (let c = 0; c < BAYS; c++) {
      const x = c * px;
      if (run-- <= 0) { run = style === 4 ? 0 : Math.floor(rand() * 4); light = rand() < (style === 4 ? 0.34 : 0.3) ? [rand() < 0.68 ? WARM : WHITE, 0.4 + rand() * 0.6] : null; }
      if (style === 0) {
        pane(x + 1.5, y + 12, px - 3, px - 13, [92, 128, 158], light);
        ctx.fillStyle = "#6f8496"; ctx.fillRect(x, y + 1, px, 10);
        ctx.fillStyle = "#39444f"; ctx.fillRect(x + 31, y + 12, 1.6, px - 13);
      } else if (style === 1) {
        pane(x, y + 20, px, px - 30, [104, 96, 88], light);
        ctx.fillStyle = "#8a7258"; ctx.fillRect(x, y + 17, px, 3); ctx.fillRect(x, y + px - 10, px, 2.5);
        ctx.fillStyle = "#41362c"; ctx.fillRect(x, y + 20, 2, px - 30); ctx.fillRect(x + 32, y + 20, 1.4, px - 30);
      } else if (style === 2) {
        pane(x + 11, y + 15, px - 22, px - 27, [74, 92, 108], light, 120);
        ctx.fillStyle = "rgba(60, 54, 46, 0.5)"; ctx.fillRect(x + 11, y + 15, px - 22, 5); ctx.fillRect(x + 11, y + 15, 3.5, px - 27);
        ctx.fillStyle = "#dcd8ce"; ctx.fillRect(x + 8, y + px - 13, px - 16, 4);
        ctx.fillStyle = "rgba(90, 84, 74, 0.35)"; ctx.fillRect(x, y, px, 1.6); ctx.fillRect(x, y, 1.6, px);
      } else if (style === 3) {
        pane(x + 7, y + 9, px - 14, px - 10, [84, 126, 136], light);
        ctx.fillStyle = "#d5dce1"; ctx.fillRect(x, y, 6, px); ctx.fillStyle = "#87929b"; ctx.fillRect(x + 6, y, 1.6, px);
        ctx.fillStyle = "#93a0a9"; ctx.fillRect(x + 7, y + 3, px - 14, 5);
      } else {
        const door = rand() < 0.45, w = door ? 34 : 28, h = door ? 42 : 27, wx = x + (px - w) / 2, wy = y + (door ? 15 : 17);
        ctx.fillStyle = "#ffffff"; ctx.fillRect(wx - 3, wy - 3, w + 6, h + 6);
        pane(wx, wy, w, h, [86, 98, 106], light, 60);
        ctx.fillStyle = ["#7f9d8f", "#8a6a4d", "#e9e6df", "#5d7f97"][Math.floor(rand() * 4)]; // shutters
        if (rand() < 0.6) { ctx.fillRect(wx - 1, wy, 8, h); ctx.fillRect(wx + w - 7, wy, 8, h); }
        ctx.fillStyle = "#e6e2d8"; ctx.fillRect(wx + w / 2 - 1, wy, 2, h);
        ctx.fillStyle = "rgba(120, 112, 98, 0.45)"; ctx.fillRect(x, y + px - 3, px, 3);
        if (door) { // balcony
          ctx.fillStyle = "rgba(90, 86, 80, 0.5)"; ctx.fillRect(x + 5, y + px - 7, px - 10, 5);
          ctx.fillStyle = "#4b4f54"; for (let k = 0; k < 13; k++) ctx.fillRect(x + 6 + k * 4.3, y + px - 23, 1.1, 17); ctx.fillRect(x + 5, y + px - 24, px - 10, 1.8);
        } else if (rand() < 0.5) { ctx.fillStyle = "#d9dcdd"; ctx.fillRect(x + 4, y + 47, 13, 9); ctx.fillStyle = "#8b9094"; ctx.beginPath(); ctx.arc(x + 9, y + 51.5, 3.2, 0, 7); ctx.fill(); }
      }
    }
    if (style === 4) { // rain marks
      ctx.fillStyle = "rgba(96, 88, 74, 0.05)";
      for (let k = 0; k < 10; k++) ctx.fillRect(rand() * W, y, 3 + rand() * 10, px * (0.4 + rand() * 0.6));
    }
  }
  return { map: finalizeTexture(cMap), emissiveMap: finalizeTexture(cEmis), surface: finalizeTexture(cSurf, { srgb: false, anisotropy: 4 }) };
}

// Fine grain all over a canvas. It is drawn as pixels, which is much faster than thousands of small rectangles.
function grain(ctx, strength, rand, coarse = 0) {
  const { width: w, height: h } = ctx.canvas, image = ctx.getImageData(0, 0, w, h), d = image.data;
  const cell = 32, n = w / cell, soft = coarse ? Float32Array.from({ length: n * n }, () => rand() - 0.5) : null;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
    let v = (rand() - 0.5) * strength;
    if (soft) { // clouds of light and dark that repeat without a seam
      const fx = x / cell, fy = y / cell, ix = Math.floor(fx), iy = Math.floor(fy), kx = fx - ix, ky = fy - iy, sx = kx * kx * (3 - 2 * kx), sy = ky * ky * (3 - 2 * ky);
      const at = (a, b) => soft[(b % n) * n + a % n];
      v += coarse * ((at(ix, iy) * (1 - sx) + at(ix + 1, iy) * sx) * (1 - sy) + (at(ix, iy + 1) * (1 - sx) + at(ix + 1, iy + 1) * sx) * sy);
    }
    d[i] += v; d[i + 1] += v; d[i + 2] += v;
  }
  ctx.putImageData(image, 0, 0);
}

// Ground of the city. The number is the width of one tile in units, for the texture coordinates of city.js.
export const GROUND_TILE = { asphalt: 10, pavement: 4, plaza: 6, grass: 9 };
export function createGroundTexture(kind) {
  const S = 1024, [c, ctx] = makeCanvas(S, S), rand = seededRandom({ asphalt: 777, pavement: 333, plaza: 335, grass: 999 }[kind]);
  if (kind === "asphalt") {
    ctx.fillStyle = "#4b4f55";
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 5; i++) { ctx.fillStyle = `rgba(${rand() < 0.5 ? "30, 32, 36" : "96, 100, 106"}, 0.16)`; ctx.fillRect(80 + rand() * 600, 80 + rand() * 600, 90 + rand() * 180, 60 + rand() * 120); } // repairs
    grain(ctx, 34, rand, 22);
  } else if (kind === "pavement") {
    const T = 64;
    for (let y = 0; y < S; y += T) for (let x = 0; x < S; x += T) {
      const v = (rand() - 0.5) * 16, red = (x / T + y / T) % 4 === 0;
      ctx.fillStyle = red ? rgb(168 + v, 128 + v, 112 + v) : rgb(172 + v, 168 + v, 160 + v);
      ctx.fillRect(x, y, T, T);
      ctx.fillStyle = "rgba(60, 56, 52, 0.4)";
      ctx.fillRect(x, y, T, 2); ctx.fillRect(x, y, 2, T);
    }
    grain(ctx, 18, rand, 14);
  } else if (kind === "plaza") {
    const T = 128;
    for (let y = 0; y < S; y += T) for (let x = 0; x < S; x += T) {
      const v = (rand() - 0.5) * 14, dark = x % 512 === 0 || y % 512 === 0;
      ctx.fillStyle = dark ? rgb(118 + v, 122 + v, 128 + v) : rgb(186 + v, 186 + v, 184 + v);
      ctx.fillRect(x, y, T, T);
      ctx.fillStyle = "rgba(50, 54, 60, 0.45)";
      ctx.fillRect(x, y, T, 2.4); ctx.fillRect(x, y, 2.4, T);
      if (!dark) { ctx.fillRect(x + T / 2, y, 1.4, T); }
    }
    grain(ctx, 20, rand, 10);
  } else {
    ctx.fillStyle = "#5b7a3c";
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 5200; i++) { // blades
      const x = rand() * S, y = rand() * S, a = rand() * Math.PI, l = 5 + rand() * 9, g = 100 + rand() * 60;
      ctx.strokeStyle = `rgba(${(g * 0.72) | 0}, ${g | 0}, ${(g * 0.42) | 0}, 0.5)`;
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke();
    }
    grain(ctx, 20, rand, 26);
  }
  return finalizeTexture(c);
}

// Ripples of the river as a normal map that repeats without a seam
export function createWaterNormals() {
  const S = 256, waves = [], rand = seededRandom(31), data = new Uint8Array(S * S * 4);
  for (let i = 0; i < 26; i++) { const a = rand() * Math.PI * 2, f = 2 + rand() * 13; waves.push([Math.round(Math.cos(a) * f), Math.round(Math.sin(a) * f), rand() * 6.28, 1 / (4 + f)]); }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let dx = 0, dy = 0;
    for (const [u, v, phase, k] of waves) { const s = Math.cos((u * x + v * y) / S * Math.PI * 2 + phase) * k; dx += u * s; dy += v * s; }
    const i = (y * S + x) * 4;
    data[i] = 128 + dx * 9; data[i + 1] = 128 + dy * 9; data[i + 2] = data[i + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, S, S);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

// A bunch of leaves with gaps between them. The colour of the see-through part is green too, or the edges turn black.
export function createLeafTexture() {
  const S = 512, [c, ctx] = makeCanvas(S, S), rand = seededRandom(4242);
  ctx.fillStyle = "rgba(76, 112, 48, 0.004)";
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 210; i++) {
    const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * 208, l = 26 + rand() * 18, turn = a + (rand() - 0.5) * 2;
    const g = 108 + (i / 210) * 62 + rand() * 24;
    ctx.save();
    ctx.translate(S / 2 + Math.cos(a) * r, S / 2 + Math.sin(a) * r);
    ctx.rotate(turn);
    ctx.fillStyle = rgb(g * 0.66, g, g * 0.42);
    ctx.beginPath(); ctx.moveTo(-l, 0); ctx.quadraticCurveTo(-l * 0.1, -l * 0.52, l, 0); ctx.quadraticCurveTo(-l * 0.1, l * 0.52, -l, 0); ctx.fill();
    ctx.strokeStyle = "rgba(210, 226, 150, 0.35)"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-l, 0); ctx.lineTo(l * 0.8, 0); ctx.stroke();
    ctx.restore();
  }
  return finalizeTexture(c, { wrap: THREE.ClampToEdgeWrapping });
}

// One palm frond, stem at the bottom
export function createFrondTexture() {
  const W = 256, H = 1024, [c, ctx] = makeCanvas(W, H), rand = seededRandom(88);
  ctx.fillStyle = "rgba(78, 116, 52, 0.004)";
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 92; i++) {
    const k = i / 92, y = H * (0.97 - k * 0.95), l = 122 * Math.sin(Math.PI * Math.min(1, 0.16 + k * 0.86)) ** 0.7;
    for (const s of [-1, 1]) {
      const g = 112 + rand() * 48;
      ctx.fillStyle = rgb(g * 0.66, g, g * 0.44);
      ctx.beginPath(); ctx.moveTo(W / 2, y + 6); ctx.quadraticCurveTo(W / 2 + s * l * 0.5, y - 26, W / 2 + s * l, y - 34 - rand() * 14); ctx.quadraticCurveTo(W / 2 + s * l * 0.5, y - 10, W / 2, y - 5); ctx.fill();
    }
  }
  ctx.fillStyle = "#a9b878";
  ctx.beginPath(); ctx.moveTo(W / 2 - 7, H); ctx.lineTo(W / 2 - 1, 20); ctx.lineTo(W / 2 + 1, 20); ctx.lineTo(W / 2 + 7, H); ctx.fill();
  return finalizeTexture(c, { wrap: THREE.ClampToEdgeWrapping });
}

// Soft round spot: pool of light under a lamp, beam of a headlight
export function createGlowTexture() {
  const S = 256, [c, ctx] = makeCanvas(S, S), g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  for (let i = 0; i <= 24; i++) { const k = i / 24; g.addColorStop(k, `rgba(255, 255, 255, ${(Math.exp(-4.5 * k * k) * (1 - k * k)).toFixed(3)})`); }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  return finalizeTexture(c, { wrap: THREE.ClampToEdgeWrapping });
}

// ---- Inside ----
// Lit plate with the floor number, redrawn when another floor of the same layout is shown
export function createFloorSign() {
  const [canvas, ctx] = makeCanvas(256, 256);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return {
    texture,
    set(code, accent) {
      ctx.clearRect(0, 0, 256, 256);
      ctx.fillStyle = "#10161f";
      ctx.beginPath(); ctx.roundRect(4, 4, 248, 248, 26); ctx.fill();
      ctx.fillStyle = accent;
      ctx.fillRect(40, 196, 176, 8);
      ctx.fillStyle = "#f4f7fc";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = `800 ${code.length > 2 ? 112 : 136}px system-ui, sans-serif`;
      ctx.fillText(code, 128, 112);
      texture.needsUpdate = true;
    },
  };
}

export function createInteriorFloorTextures(kind = "marble") {
  const S = 512; // drawn at twice this size
  const [cMap, ctx] = makeCanvas(S, S, 2);
  const [cRough, rCtx] = makeCanvas(S, S);
  const [cBump, bCtx] = makeCanvas(S, S, 2);
  const rand = seededRandom(kind.length * 913 + 17);

  // Veins of one marble slab: a few long wandering lines with thin branches, cut off at its edge
  const veins = (x, y, size, color, amount) => {
    ctx.save();
    ctx.beginPath(); ctx.rect(x + 0.6, y + 0.6, size - 1.2, size - 1.2); ctx.clip();
    const lean = rand() * Math.PI;
    for (let k = 0; k < amount; k++) {
      let px = x + rand() * size, py = y + rand() * size, a = lean + (rand() - 0.5) * 0.7;
      for (const way of [0, Math.PI]) {
        let qx = px, qy = py, b = a + way;
        for (let i = 0; i < 14; i++) {
          ctx.strokeStyle = `rgba(${color}, ${(0.05 + rand() * 0.2).toFixed(3)})`;
          ctx.lineWidth = 0.3 + rand() * (k ? 0.7 : 1.5);
          ctx.beginPath(); ctx.moveTo(qx, qy);
          b += (rand() - 0.5) * 0.8; qx += Math.cos(b) * size * 0.09; qy += Math.sin(b) * size * 0.09;
          ctx.lineTo(qx, qy); ctx.stroke();
        }
      }
    }
    ctx.restore();
  };

  rCtx.fillStyle = "#808080";
  rCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, S, S);

  if (kind === "marble") {
    ctx.fillStyle = "#dcd6ca";
    ctx.fillRect(0, 0, S, S);
    rCtx.fillStyle = "#484848"; // honed marble sheen
    rCtx.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 64) {
      for (let x = 0; x < S; x += 64) {
        const v = 212 + (rand() * 18 | 0);
        ctx.fillStyle = `rgb(${v},${v - 5},${v - 14})`;
        ctx.fillRect(x + 1, y + 1, 62, 62);
        veins(x, y, 64, "122, 108, 92", 3);
        ctx.fillStyle = "rgba(112, 102, 90, 0.5)";
        ctx.fillRect(x, y, 64, 0.8);
        ctx.fillRect(x, y, 0.8, 64);
        bCtx.fillStyle = "#565656";
        bCtx.fillRect(x, y, 64, 1);
        bCtx.fillRect(x, y, 1, 64);
      }
    }
  } else if (kind === "marble_inlay") {
    // Cream marble, brass joints and a small black diamond where four tiles meet
    rCtx.fillStyle = "#4c4c4c";
    rCtx.fillRect(0, 0, S, S);
    const T = 128;
    for (let y = 0; y < S; y += T) {
      for (let x = 0; x < S; x += T) {
        const v = 222 + (rand() * 14 | 0);
        ctx.fillStyle = `rgb(${v},${v - 9},${v - 26})`;
        ctx.fillRect(x, y, T, T);
        veins(x, y, T, "146, 112, 72", 5);
      }
    }
    ctx.fillStyle = "#b08a45";
    for (let p = 0; p <= S; p += T) { ctx.fillRect(p - 1.5, 0, 3, S); ctx.fillRect(0, p - 1.5, S, 3); }
    for (let y = 0; y <= S; y += T) {
      for (let x = 0; x <= S; x += T) {
        for (const [size, color] of [[21, "#b08a45"], [17, "#26211f"]]) {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.moveTo(x, y - size); ctx.lineTo(x + size, y); ctx.lineTo(x, y + size); ctx.lineTo(x - size, y);
          ctx.fill();
        }
      }
    }
  } else if (kind === "oak") {
    ctx.fillStyle = "#8d643d";
    ctx.fillRect(0, 0, S, S);
    rCtx.fillStyle = "#969696";
    rCtx.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 32) {
      const sh = rand() * 24 - 12;
      const joint = rand() * S;
      for (const [from, width] of [[joint - S, S], [joint, S]]) {
        const v = sh + rand() * 14 - 7;
        ctx.fillStyle = `rgb(${144 + v | 0},${102 + v | 0},${64 + v | 0})`;
        ctx.fillRect(from, y, width, 31);
      }
      for (let i = 0; i < 26; i++) { // grain
        ctx.fillStyle = `rgba(${rand() < 0.7 ? "74, 46, 24" : "206, 164, 116"}, ${0.05 + rand() * 0.1})`;
        ctx.fillRect(rand() * S - 60, y + 1 + rand() * 29, 60 + rand() * 260, 0.4 + rand() * 1.1);
      }
      ctx.fillStyle = "rgba(50, 32, 16, 0.55)";
      ctx.fillRect(0, y, S, 0.9);
      ctx.fillRect(joint, y, 0.9, 32);
      bCtx.fillStyle = "#525252";
      bCtx.fillRect(0, y, S, 1.5);
    }
  } else if (kind === "carpet") {
    ctx.fillStyle = "#2e394a";
    ctx.fillRect(0, 0, S, S);
    rCtx.fillStyle = "#e0e0e0";
    rCtx.fillRect(0, 0, S, S);
    for (let i = 0; i < 20000; i++) {
      const v = 38 + (rand() * 24 | 0);
      ctx.fillStyle = `rgba(${v},${v + 10},${v + 24},0.5)`;
      ctx.fillRect(rand() * S, rand() * S, 2, 2);
    }
  } else if (kind === "lab_epoxy") {
    ctx.fillStyle = "#a8b4c2";
    ctx.fillRect(0, 0, S, S);
    rCtx.fillStyle = "#5a5a5a";
    rCtx.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 64) {
      for (let x = 0; x < S; x += 64) {
        const v = 162 + (rand() * 14 | 0);
        ctx.fillStyle = `rgb(${v},${v + 8},${v + 16})`;
        ctx.fillRect(x + 1, y + 1, 62, 62);
      }
    }
  } else if (kind === "concrete") {
    ctx.fillStyle = "#6d737b";
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 14000; i++) {
      const v = 92 + (rand() * 44 | 0);
      ctx.fillStyle = `rgba(${v},${v + 4},${v + 9},0.35)`;
      ctx.fillRect(rand() * S, rand() * S, 3, 2);
    }
    bCtx.fillStyle = "#5c5c5c";
    ctx.fillStyle = "rgba(40, 44, 50, 0.55)";
    for (const p of [0, S / 2]) {
      ctx.fillRect(p, 0, 2, S); ctx.fillRect(0, p, S, 2);
      bCtx.fillRect(p, 0, 2, S); bCtx.fillRect(0, p, S, 2);
    }
  } else if (kind === "terrazzo") {
    ctx.fillStyle = "#cbbfae";
    ctx.fillRect(0, 0, S, S);
    rCtx.fillStyle = "#5a5a5a";
    rCtx.fillRect(0, 0, S, S);
    // Broken stone from one to four centimetres across; one path per colour keeps this quick
    ctx.globalAlpha = 0.6;
    for (const color of ["#a68a6d", "#8d9698", "#e9e0d2", "#b98468", "#756f67", "#ddd2c0"]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i < 2600; i++) {
        const x = rand() * S, y = rand() * S, r = 0.3 + 0.9 * rand() ** 2, turn = rand() * 6.3, corners = 4 + (rand() * 3 | 0);
        for (let k = 0; k < corners; k++) {
          const a = turn + (k + rand() * 0.5) / corners * Math.PI * 2, far = r * (0.65 + rand() * 0.6);
          ctx[k ? "lineTo" : "moveTo"](x + Math.cos(a) * far, y + Math.sin(a) * far);
        }
        ctx.closePath();
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#a98f63"; // brass strips between the bays
    for (let p = 0; p < S; p += 128) { ctx.fillRect(p, 0, 0.8, S); ctx.fillRect(0, p, S, 0.8); }
  } else if (kind === "hazard") {
    ctx.fillStyle = "#232830";
    ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = "#ca9a0d";
    ctx.lineWidth = 22;
    for (let i = -S; i < S * 2; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + S, S); ctx.stroke();
    }
    ctx.fillStyle = "rgba(32, 37, 44, 0.78)";
    ctx.fillRect(38, 38, S - 76, S - 76);
  } else {
    // office_tile
    ctx.fillStyle = "#b8c0ca";
    ctx.fillRect(0, 0, S, S);
    rCtx.fillStyle = "#8a8a8a";
    rCtx.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 64) {
      for (let x = 0; x < S; x += 64) {
        const even = ((x + y) / 64) % 2 === 0;
        ctx.fillStyle = even ? "#c2c9d2" : "#b3bcc7";
        ctx.fillRect(x + 1, y + 1, 62, 62);
      }
    }
  }

  return {
    map: finalizeTexture(cMap, { repeatX: 3, repeatY: 2 }),
    roughnessMap: finalizeTexture(cRough, { srgb: false, repeatX: 3, repeatY: 2 }),
    bumpMap: finalizeTexture(cBump, { srgb: false, repeatX: 3, repeatY: 2 }),
  };
}
