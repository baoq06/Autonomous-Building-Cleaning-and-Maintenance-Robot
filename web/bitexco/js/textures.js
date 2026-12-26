// High-resolution ArchViz Procedural PBR Texture Suite (100% offline)
// Real-world muted color science with paired map, roughnessMap, bumpMap, and emissiveMap.

import * as THREE from "three";

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")];
}

function finalizeTexture(canvas, {
  repeatX = 1,
  repeatY = 1,
  srgb = true,
  wrap = THREE.RepeatWrapping,
  anisotropy = 8,
} = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = wrap;
  tex.wrapT = wrap;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Bitexco Financial Tower 68-story curtain-wall PBR pack:
 * - Deep oceanic steel-blue reflective glass with subtle blind/depth variation
 * - Ultra-crisp silver-anodized horizontal floor spandrels & vertical mullions
 * - Smoked-glass 6-story lower base with signature diagonal sweeping seam
 */
export function createBitexcoFacadeTextures() {
  const W = 1024;
  const H = 2048;
  const [cMap, ctx] = makeCanvas(W, H);
  const [cRough, rCtx] = makeCanvas(W, H);
  const [cEmis, eCtx] = makeCanvas(W, H);
  const [cBump, bCtx] = makeCanvas(W, H);
  const rand = seededRandom(24110098);

  const floors = 68;
  const cols = 48;
  const fh = H / floors;
  const cw = W / cols;

  ctx.fillStyle = "#22374c";
  ctx.fillRect(0, 0, W, H);
  rCtx.fillStyle = "#181818";
  rCtx.fillRect(0, 0, W, H);
  eCtx.fillStyle = "#000000";
  eCtx.fillRect(0, 0, W, H);
  bCtx.fillStyle = "#787878";
  bCtx.fillRect(0, 0, W, H);

  for (let f = 0; f < floors; f++) {
    const y = f * fh;
    const floorFromBottom = floors - 1 - f;
    const isMechanical = floorFromBottom === 34 || floorFromBottom === 51 || floorFromBottom === 65;
    const floorLitProb = isMechanical ? 0.015 : (0.12 + rand() * 0.28);

    // Subtle interior office ceiling glow band
    for (let c = 0; c < cols; c++) {
      const x = c * cw;
      const u = c / cols;
      const diagHeight = 5.4 + 3.2 * Math.sin(u * Math.PI * 2.0 + 0.65);
      const isBaseDark = floorFromBottom < diagHeight;

      const tone = rand();
      const blindDrop = rand() < 0.28 ? (0.3 + rand() * 0.45) : 0.0;
      let r, g, b;
      if (isBaseDark) {
        r = 22 + tone * 18;
        g = 29 + tone * 21;
        b = 39 + tone * 25;
      } else if (isMechanical) {
        r = 34 + tone * 14;
        g = 44 + tone * 16;
        b = 58 + tone * 18;
      } else {
        const alt = floorFromBottom / floors;
        r = 32 + alt * 20 + tone * 28;
        g = 52 + alt * 26 + tone * 32;
        b = 74 + alt * 32 + tone * 38;
      }

      const grad = ctx.createLinearGradient(x, y, x, y + fh);
      grad.addColorStop(0, `rgb(${r * 0.72 | 0},${g * 0.76 | 0},${b * 0.80 | 0})`);
      grad.addColorStop(0.55, `rgb(${r | 0},${g | 0},${b | 0})`);
      grad.addColorStop(1, `rgb(${r * 1.15 | 0},${g * 1.12 | 0},${b * 1.08 | 0})`);
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, cw, fh);

      // Realistic partial interior roller blind shade
      if (blindDrop > 0 && !isBaseDark && !isMechanical) {
        ctx.fillStyle = "rgba(182, 194, 208, 0.20)";
        ctx.fillRect(x + 1, y + fh * 0.26, cw - 2, fh * 0.65 * blindDrop);
      }

      // Glossy low roughness for glass panels
      const rv = isBaseDark ? 20 + rand() * 14 : 14 + rand() * 18;
      rCtx.fillStyle = `rgb(${rv | 0},${rv | 0},${rv | 0})`;
      rCtx.fillRect(x, y, cw, fh);

      // Realistic clustered interior lighting (warm offices + neutral LEDs)
      if (!isMechanical && rand() < floorLitProb) {
        const warm = rand() < 0.76;
        const bright = 0.42 + rand() * 0.58;
        eCtx.fillStyle = warm
          ? `rgb(${255 * bright | 0},${204 * bright | 0},${128 * bright | 0})`
          : `rgb(${182 * bright | 0},${214 * bright | 0},${250 * bright | 0})`;
        eCtx.fillRect(x + 2, y + fh * 0.28, cw - 4, fh * 0.56);
      }

      // Diagonal transition metallic seam at base
      if (Math.abs(floorFromBottom - diagHeight) < 0.58) {
        ctx.fillStyle = "rgba(196, 210, 224, 0.68)";
        ctx.fillRect(x, y + fh - 3, cw, 3);
        rCtx.fillStyle = "#5c5c5c";
        rCtx.fillRect(x, y + fh - 3, cw, 3);
      }
    }

    // Crisp dark slab spandrel + thin silver-anodized horizontal mullion
    const spH = Math.max(3, fh * 0.26);
    ctx.fillStyle = "rgba(18, 25, 34, 0.88)";
    ctx.fillRect(0, y, W, spH);
    ctx.fillStyle = "rgba(176, 192, 208, 0.42)";
    ctx.fillRect(0, y + spH - 1.5, W, 1.5);

    rCtx.fillStyle = "#969696";
    rCtx.fillRect(0, y, W, spH);
    bCtx.fillStyle = "#d8d8d8";
    bCtx.fillRect(0, y, W, spH);
    eCtx.fillStyle = "#000000";
    eCtx.fillRect(0, y, W, spH + 1);
  }

  // Vertical mullions (thin glass joints + thicker primary fins)
  for (let c = 0; c < cols; c++) {
    const x = c * cw;
    const major = c % 4 === 0;
    ctx.fillStyle = major ? "rgba(148, 166, 184, 0.42)" : "rgba(22, 32, 44, 0.48)";
    ctx.fillRect(x, 0, major ? 2.6 : 1.3, H);
    rCtx.fillStyle = major ? "#6a6a6a" : "#9c9c9c";
    rCtx.fillRect(x, 0, major ? 2.6 : 1.3, H);
    bCtx.fillStyle = major ? "#e4e4e4" : "#aaaaaa";
    bCtx.fillRect(x, 0, major ? 2.6 : 1.3, H);
  }

  return {
    map: finalizeTexture(cMap),
    roughnessMap: finalizeTexture(cRough, { srgb: false }),
    emissiveMap: finalizeTexture(cEmis),
    bumpMap: finalizeTexture(cBump, { srgb: false }),
  };
}

/**
 * Weathered concrete Helipad texture matching Bitexco T52
 */
export function createHelipadTexture() {
  const S = 1024;
  const [c, ctx] = makeCanvas(S, S);
  const cx = S / 2;
  const cy = S / 2;

  const grad = ctx.createRadialGradient(cx, cy, 40, cx, cy, S * 0.5);
  grad.addColorStop(0, "#d2d7dd");
  grad.addColorStop(0.74, "#bec5ce");
  grad.addColorStop(1, "#9aa3af");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);

  const rand = seededRandom(52);
  for (let i = 0; i < 14000; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const a = rand() * 0.09;
    ctx.fillStyle = rand() < 0.5 ? `rgba(38,44,54,${a})` : `rgba(245,248,252,${a})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle tire landing scuff marks
  ctx.fillStyle = "rgba(42, 46, 52, 0.09)";
  ctx.beginPath();
  ctx.ellipse(cx, cy, 180, 140, 0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#374151";
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(cx, cy, S * 0.455, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "#d9a20b";
  ctx.lineWidth = 28;
  ctx.beginPath();
  ctx.arc(cx, cy, S * 0.315, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 10;
  ctx.strokeStyle = "#5c4607";
  const drawH = (strokeOnly) => {
    ctx.beginPath();
    ctx.rect(cx - 128, cy - 172, 62, 344);
    ctx.rect(cx + 66, cy - 172, 62, 344);
    ctx.rect(cx - 128, cy - 34, 256, 68);
    if (strokeOnly) ctx.stroke();
    else ctx.fill();
  };
  drawH(true);
  ctx.fillStyle = "#eab308";
  drawH(false);

  return finalizeTexture(c, { wrap: THREE.ClampToEdgeWrapping });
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
 * 5 Realistic Saigon architectural tower facade PBR packs
 */
export function createCityTowerTextures(variant = 0) {
  const W = 512, H = 1024;
  const [cMap, ctx] = makeCanvas(W, H);
  const [cRough, rCtx] = makeCanvas(W, H);
  const [cEmis, eCtx] = makeCanvas(W, H);
  const rand = seededRandom(1400 + variant * 211);

  const palettes = [
    { wall: "#2e3742", glass: "#243b52", mullion: "#1e2630", rows: 24, cols: 12 }, // Blue-grey curtain wall
    { wall: "#524b45", glass: "#3a3634", mullion: "#2e2926", rows: 20, cols: 10 }, // Warm bronze tower
    { wall: "#9d9a94", glass: "#283948", mullion: "#6d6a64", rows: 18, cols: 8  }, // Travertine concrete + dark glass
    { wall: "#707a84", glass: "#2b4d5c", mullion: "#4d555e", rows: 22, cols: 11 }, // Silver aluminum + teal glass
    { wall: "#343942", glass: "#1e2d3c", mullion: "#22272f", rows: 16, cols: 8  }, // Charcoal modern residential
  ];
  const pal = palettes[variant % palettes.length];
  ctx.fillStyle = pal.wall;
  ctx.fillRect(0, 0, W, H);
  rCtx.fillStyle = "#b8b8b8";
  rCtx.fillRect(0, 0, W, H);
  eCtx.fillStyle = "#000000";
  eCtx.fillRect(0, 0, W, H);

  const rh = H / pal.rows, cw = W / pal.cols;
  for (let r = 0; r < pal.rows; r++) {
    const litProb = 0.14 + rand() * 0.24;
    for (let c = 0; c < pal.cols; c++) {
      const x = c * cw + 3;
      const y = r * rh + 6;
      const w = cw - 6;
      const h = rh - 10;
      ctx.fillStyle = pal.glass;
      ctx.fillRect(x, y, w, h);
      // subtle tonal variation
      const shade = rand() * 0.16;
      ctx.fillStyle = rand() < 0.5 ? `rgba(210,226,245,${shade})` : `rgba(8,14,22,${shade * 0.8})`;
      ctx.fillRect(x, y, w, h);
      // Glossy glass roughness
      rCtx.fillStyle = "#262626";
      rCtx.fillRect(x, y, w, h);
      // Night windows
      if (rand() < litProb) {
        const warm = rand() < 0.72;
        const b = 0.45 + rand() * 0.55;
        eCtx.fillStyle = warm
          ? `rgb(${255 * b | 0},${198 * b | 0},${122 * b | 0})`
          : `rgb(${176 * b | 0},${210 * b | 0},${248 * b | 0})`;
        eCtx.fillRect(x + 2, y + 2, w - 4, h - 4);
      }
    }
    ctx.fillStyle = pal.mullion;
    ctx.fillRect(0, r * rh, W, 3.5);
  }
  return {
    map: finalizeTexture(cMap),
    roughnessMap: finalizeTexture(cRough, { srgb: false }),
    emissiveMap: finalizeTexture(cEmis),
  };
}

export function createAsphaltTextures() {
  const S = 512;
  const [cMap, ctx] = makeCanvas(S, S);
  const [cRough, rCtx] = makeCanvas(S, S);
  const [cBump, bCtx] = makeCanvas(S, S);
  const rand = seededRandom(777);

  ctx.fillStyle = "#252930";
  ctx.fillRect(0, 0, S, S);
  rCtx.fillStyle = "#c8c8c8";
  rCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, S, S);

  for (let i = 0; i < 32000; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const v = 26 + (rand() * 26 | 0);
    ctx.fillStyle = `rgba(${v},${v + 1},${v + 4},0.55)`;
    ctx.fillRect(x, y, 2, 2);
    const bv = 95 + (rand() * 68 | 0);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, y, 2, 2);
  }

  // Subtle weathered tire tracks (smoother roughness)
  rCtx.fillStyle = "rgba(130, 130, 130, 0.35)";
  rCtx.fillRect(88, 0, 56, S);
  rCtx.fillRect(368, 0, 56, S);

  return {
    map: finalizeTexture(cMap, { repeatX: 10, repeatY: 10 }),
    roughnessMap: finalizeTexture(cRough, { srgb: false, repeatX: 10, repeatY: 10 }),
    bumpMap: finalizeTexture(cBump, { srgb: false, repeatX: 10, repeatY: 10 }),
  };
}

export function createGranitePlazaTextures() {
  const S = 512;
  const [cMap, ctx] = makeCanvas(S, S);
  const [cRough, rCtx] = makeCanvas(S, S);
  const [cBump, bCtx] = makeCanvas(S, S);
  const rand = seededRandom(333);

  ctx.fillStyle = "#9da2a8";
  ctx.fillRect(0, 0, S, S);
  rCtx.fillStyle = "#a8a8a8";
  rCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = "#888888";
  bCtx.fillRect(0, 0, S, S);

  const tile = 64;
  for (let y = 0; y < S; y += tile) {
    for (let x = 0; x < S; x += tile) {
      const shade = 148 + (rand() * 26 | 0);
      const warm = (rand() * 8 - 4) | 0;
      ctx.fillStyle = `rgb(${shade + warm},${shade + 1},${shade + 3})`;
      ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
      const rv = 135 + (rand() * 48 | 0);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
      // subtle speckles
      for (let i = 0; i < 45; i++) {
        const sx = x + 2 + rand() * (tile - 4);
        const sy = y + 2 + rand() * (tile - 4);
        ctx.fillStyle = rand() < 0.5 ? "rgba(50,55,64,0.14)" : "rgba(235,238,242,0.16)";
        ctx.fillRect(sx, sy, 2, 2);
      }
      // Grout joints
      bCtx.fillStyle = "#484848";
      bCtx.fillRect(x, y, tile, 2);
      bCtx.fillRect(x, y, 2, tile);
    }
  }
  return {
    map: finalizeTexture(cMap, { repeatX: 7, repeatY: 7 }),
    roughnessMap: finalizeTexture(cRough, { srgb: false, repeatX: 7, repeatY: 7 }),
    bumpMap: finalizeTexture(cBump, { srgb: false, repeatX: 7, repeatY: 7 }),
  };
}

export function createBotanicalGrassTexture() {
  const S = 512;
  const [c, ctx] = makeCanvas(S, S);
  const rand = seededRandom(999);
  ctx.fillStyle = "#2f492a";
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 28000; i++) {
    const g = 66 + (rand() * 38 | 0);
    const r = 40 + (rand() * 26 | 0);
    const b = 28 + (rand() * 20 | 0);
    ctx.fillStyle = `rgba(${r},${g},${b},0.55)`;
    ctx.fillRect(rand() * S, rand() * S, 2 + rand() * 2, 2 + rand() * 2);
  }
  return finalizeTexture(c, { repeatX: 12, repeatY: 12 });
}

/**
 * Alpha-cutout botanical leaf cluster texture for realistic Saigon street/park trees
 */
export function createLeafClusterTexture() {
  const S = 256;
  const [c, ctx] = makeCanvas(S, S);
  const rand = seededRandom(4242);
  ctx.clearRect(0, 0, S, S);

  const cx = S / 2, cy = S / 2;
  for (let i = 0; i < 72; i++) {
    const ang = rand() * Math.PI * 2;
    const rad = Math.pow(rand(), 0.72) * 96;
    const lx = cx + Math.cos(ang) * rad;
    const ly = cy + Math.sin(ang) * rad;
    const lw = 14 + rand() * 14;
    const lh = 7 + rand() * 8;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rand() * Math.PI * 2);
    const g = 74 + (rand() * 52 | 0);
    const r = 38 + (rand() * 32 | 0);
    const b = 28 + (rand() * 20 | 0);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, lw, lh, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  return finalizeTexture(c, { wrap: THREE.ClampToEdgeWrapping });
}

/**
 * Soft radial gradient texture for contact shadows, streetlamp ground pools & headlight cones
 */
export function createRadialGlowTexture(colorInner = "rgba(0,0,0,0.55)", colorOuter = "rgba(0,0,0,0)") {
  const S = 128;
  const [c, ctx] = makeCanvas(S, S);
  const g = ctx.createRadialGradient(S / 2, S / 2, 2, S / 2, S / 2, S / 2);
  g.addColorStop(0, colorInner);
  g.addColorStop(0.55, colorInner.replace(/[\d.]+\)$/, (m) => `${parseFloat(m) * 0.42})`));
  g.addColorStop(1, colorOuter);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  return finalizeTexture(c, { wrap: THREE.ClampToEdgeWrapping });
}

/**
 * Realistic PBR interior floor textures (map + roughnessMap + bumpMap)
 */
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
  const S = 512;
  const [cMap, ctx] = makeCanvas(S, S);
  const [cRough, rCtx] = makeCanvas(S, S);
  const [cBump, bCtx] = makeCanvas(S, S);
  const rand = seededRandom(kind.length * 913 + 17);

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
        bCtx.fillStyle = "#565656";
        bCtx.fillRect(x, y, 64, 1.5);
        bCtx.fillRect(x, y, 1.5, 64);
      }
    }
    ctx.strokeStyle = "rgba(130, 118, 102, 0.24)";
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 24; i++) {
      ctx.beginPath();
      ctx.moveTo(rand() * S, rand() * S);
      ctx.bezierCurveTo(rand() * S, rand() * S, rand() * S, rand() * S, rand() * S, rand() * S);
      ctx.stroke();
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
      }
    }
    ctx.strokeStyle = "rgba(150, 116, 74, 0.26)";
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 26; i++) {
      ctx.beginPath();
      ctx.moveTo(rand() * S, rand() * S);
      ctx.bezierCurveTo(rand() * S, rand() * S, rand() * S, rand() * S, rand() * S, rand() * S);
      ctx.stroke();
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
      ctx.fillStyle = `rgb(${144 + sh | 0},${102 + sh | 0},${64 + sh | 0})`;
      ctx.fillRect(0, y, S, 31);
      ctx.strokeStyle = "rgba(56, 36, 18, 0.28)";
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(S, y); ctx.stroke();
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
    const chips = ["#a68a6d", "#8d9698", "#e7ddcd", "#b9795c", "#6f6a63"];
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = chips[rand() * chips.length | 0];
      ctx.globalAlpha = 0.55;
      ctx.fillRect(rand() * S, rand() * S, 2 + rand() * 4, 2 + rand() * 3);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = "rgba(120, 100, 80, 0.5)";
    for (let p = 0; p < S; p += 128) { ctx.fillRect(p, 0, 2, S); ctx.fillRect(0, p, S, 2); }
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
