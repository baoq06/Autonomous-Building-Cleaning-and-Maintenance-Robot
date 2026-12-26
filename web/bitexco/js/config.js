// Shared configuration for Photorealistic Bitexco Financial Tower 3D (ArchViz T9)

export const TOWER_HEIGHT = 68;
export const HELIPAD_Y = 50.8;

// A layout is one interior design shared by several floors. Floors with the same layout have the
// same furniture but their own floor number, dirt, wet floor and people (see setFloor in interiors.js).
// ranges: [from, to] floor numbers, basements are negative (B1 = -1). Listed from the top down.
export const LAYOUTS = [
  { id: "mechanical", name: "Tầng kỹ thuật & mái", accent: "#94a3b8", ranges: [[66, 68]] },
  { id: "office_exec", name: "Văn phòng cao cấp", accent: "#e0a458", ranges: [[53, 65]] },
  { id: "helipad", name: "Sân trực thăng & Sky Bar", accent: "#eab308", ranges: [[52, 52]] },
  { id: "dining_vip", name: "Nhà hàng VIP", accent: "#e0525f", ranges: [[50, 51]] },
  { id: "skydeck", name: "Đài quan sát Skydeck", accent: "#38bdf8", ranges: [[49, 49]] },
  { id: "office_rooms", name: "Văn phòng chia phòng", accent: "#a78bfa", ranges: [[27, 48]] },
  { id: "office_open", name: "Văn phòng mở", accent: "#60a5fa", ranges: [[10, 26]] },
  { id: "library", name: "Thư viện", accent: "#a3e635", ranges: [[9, 9]] },
  { id: "classroom", name: "Lớp học", accent: "#34d399", ranges: [[7, 8]] },
  { id: "dining", name: "Khu ăn uống", accent: "#fb7185", ranges: [[5, 6]] },
  { id: "mall", name: "Trung tâm thương mại", accent: "#f472b6", ranges: [[2, 4]] },
  { id: "lobby", name: "Sảnh & lễ tân", accent: "#f59e0b", ranges: [[1, 1]] },
  { id: "parking", name: "Hầm xe & trạm sạc", accent: "#2dd4bf", ranges: [[-3, -1]] },
];

export const floorCode = (n) => (n < 0 ? `B${-n}` : `T${n}`);

// "T10–T26", or "T5–T6, T50–T51" for a layout with two ranges
export const layoutCode = ({ ranges }) => ranges
  .map(([a, b]) => (a === b ? floorCode(a) : (a < 0 ? [b, a] : [a, b]).map(floorCode).join("–"))).join(", ");

// One storey is one unit tall on the tower model, so floor n spans y = n - 1 .. n
export const FLOORS = LAYOUTS.flatMap((layout) => layout.ranges.flatMap(([from, to]) =>
  Array.from({ length: to - from + 1 }, (_, i) => {
    const id = from + i;
    return {
      id,
      code: floorCode(id),
      layout,
      name: layout.name,
      accent: layout.accent,
      band: id > 0 ? [id - 1, id] : null,
    };
  })
)).sort((a, b) => a.id - b.id);

export const FLOOR_MAP = Object.fromEntries(FLOORS.map((f) => [f.id, f]));

export const MOODS = {
  day: {
    skyMode: "physical",
    elevation: 42,
    azimuth: 138,
    turbidity: 2.2,
    rayleigh: 1.9,
    mieCoefficient: 0.0022,
    mieDirectionalG: 0.78,
    fogColor: 0xaec6df,
    fogDensity: 0.0020,
    sunColor: 0xfff4e0,
    sunIntensity: 2.55,
    hemiSky: 0xaecff2,
    hemiGround: 0x3b4438,
    hemiIntensity: 0.78,
    ambientIntensity: 0.14,
    exposure: 0.54,
    bloomStrength: 0.06,
    bloomThreshold: 1.45,
    bloomRadius: 0.30,
    envIntensity: 1.15,
    windowEmissive: 0.06,
    cityEmissive: 0.05,
    lampIntensity: 0.0,
    headlightIntensity: 0.0,
    beaconBoost: 1.1,
    interiorExposure: 0.96,
    interiorBg: 0x162438,
    interiorSunIntensity: 2.05,
    interiorFillIntensity: 0.75,
  },
  sunset: {
    skyMode: "physical",
    elevation: 8.5,
    azimuth: -158,
    turbidity: 6.5,
    rayleigh: 2.8,
    mieCoefficient: 0.0028,
    mieDirectionalG: 0.84,
    fogColor: 0xb87a5e,
    fogDensity: 0.0026,
    sunColor: 0xffa458,
    sunIntensity: 2.85,
    hemiSky: 0xdc956b,
    hemiGround: 0x262533,
    hemiIntensity: 0.65,
    ambientIntensity: 0.14,
    exposure: 0.52,
    bloomStrength: 0.14,
    bloomThreshold: 1.25,
    bloomRadius: 0.38,
    envIntensity: 1.28,
    windowEmissive: 0.85,
    cityEmissive: 0.95,
    lampIntensity: 1.25,
    headlightIntensity: 1.05,
    beaconBoost: 1.8,
    interiorExposure: 0.94,
    interiorBg: 0x281e2c,
    interiorSunIntensity: 1.95,
    interiorFillIntensity: 0.70,
  },
  night: {
    skyMode: "night",
    elevation: -8,
    azimuth: -115,
    turbidity: 10.0,
    rayleigh: 0.4,
    mieCoefficient: 0.002,
    mieDirectionalG: 0.7,
    skyTop: 0x050b19,
    skyHorizon: 0x16294a,
    fogColor: 0x11203b,
    fogDensity: 0.0044,
    sunColor: 0x8cb4f2,
    sunIntensity: 0.75,
    hemiSky: 0x33528a,
    hemiGround: 0x141822,
    hemiIntensity: 0.60,
    ambientIntensity: 0.16,
    exposure: 0.96,
    bloomStrength: 0.34,
    bloomThreshold: 1.05,
    bloomRadius: 0.44,
    envIntensity: 0.72,
    windowEmissive: 1.38,
    cityEmissive: 1.48,
    lampIntensity: 2.4,
    headlightIntensity: 1.9,
    beaconBoost: 2.8,
    interiorExposure: 0.98,
    interiorBg: 0x0b1424,
    interiorSunIntensity: 0.95,
    interiorFillIntensity: 0.95,
  },
};

export const ROBOT_SPECS = {
  quiet_clean: { name: "R1 QuietClean", body: 0xd9e2ea, trim: 0x10b981, ring: 0x10b981, role: "Hút bụi êm", access: false, cleans: true },
  heavy_clean: { name: "R2 HeavyClean", body: 0xcbd5e1, trim: 0x2563eb, ring: 0x3b82f6, role: "Chà sàn", access: false, cleans: true },
  maint_bot:   { name: "R3 MaintBot",   body: 0x334155, trim: 0xf59e0b, ring: 0xf59e0b, role: "Kiểm tra thiết bị", access: true, cleans: false },
};
