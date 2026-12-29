// Shared configuration for Photorealistic Bitexco Financial Tower 3D (ArchViz T9)

export const TOWER_HEIGHT = 68;
export const HELIPAD_Y = 50.8;

// A layout is one interior design shared by several floors. Floors with the same layout have the
// same furniture but their own floor number, tasks and people (see setFloor in interiors.js).
// ranges: [from, to] floor numbers, basements are negative (B1 = -1). Listed from the top down.
// lamps: colour and strength of the ceiling lamps, warm and dim in the bar, cool and even where people work.
export const LAYOUTS = [
  { id: "mechanical", name: "Tầng kỹ thuật & mái", accent: "#94a3b8", lamps: [0xdfeaff, 0.85], ranges: [[66, 68]] },
  { id: "office_exec", name: "Văn phòng cao cấp", accent: "#e0a458", lamps: [0xffe9cf, 0.95], ranges: [[53, 65]] },
  { id: "helipad", name: "Sân trực thăng & Sky Bar", accent: "#eab308", lamps: [0xffc793, 0.56], ranges: [[52, 52]] },
  { id: "dining_vip", name: "Nhà hàng VIP", accent: "#e0525f", lamps: [0xffcf9e, 0.68], ranges: [[50, 51]] },
  { id: "skydeck", name: "Đài quan sát Skydeck", accent: "#38bdf8", lamps: [0xeaf1ff, 0.92], ranges: [[49, 49]] },
  { id: "office_rooms", name: "Văn phòng chia phòng", accent: "#a78bfa", lamps: [0xf4f7ff, 1], ranges: [[27, 48]] },
  { id: "office_open", name: "Văn phòng mở", accent: "#60a5fa", lamps: [0xf4f7ff, 1], ranges: [[10, 26]] },
  { id: "library", name: "Thư viện", accent: "#a3e635", lamps: [0xffe2bd, 0.92], ranges: [[9, 9]] },
  { id: "classroom", name: "Lớp học", accent: "#34d399", lamps: [0xf6f8ff, 1], ranges: [[7, 8]] },
  { id: "dining", name: "Khu ăn uống", accent: "#fb7185", lamps: [0xffe6c4, 0.92], ranges: [[5, 6]] },
  { id: "mall", name: "Trung tâm thương mại", accent: "#f472b6", lamps: [0xfff3e6, 1], ranges: [[2, 4]] },
  { id: "lobby", name: "Sảnh & lễ tân", accent: "#f59e0b", lamps: [0xffeedb, 0.95], ranges: [[1, 1]] },
  { id: "parking", name: "Hầm xe & trạm sạc", accent: "#2dd4bf", lamps: [0xdce9f5, 0.8], ranges: [[-3, -1]] },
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

// sky and room: colours of the dome (sky.js) outside and behind an interior; the horizon is also the fog.
// street and skyline: what the glass of the tower reflects below the sky.
export const MOODS = {
  day: {
    elevation: 40,
    azimuth: -60,
    sky: {
      top: 0x2f73c8, mid: 0x86b7e8, horizon: 0xc6dbee, ground: 0x93a1ae, glow: 0xffedc9, glowPower: 1, disc: 14,
      cloud: 0xffffff, shade: 0xaebccb, clouds: 0.9, stars: 0, street: 0x5d6670, skyline: 0x6f8093,
    },
    fog: [220, 620],
    sunColor: 0xfff0d8,
    sunIntensity: 3.3,
    hemiSky: 0xbcd9f7,
    hemiGround: 0x565b52,
    hemiIntensity: 0.62,
    reflections: 0.66,
    glass: 1.12,
    exposure: 0.92,
    bloomStrength: 0.05,
    bloomThreshold: 1.6,
    bloomRadius: 0.3,
    windowEmissive: 0.05,
    cityEmissive: 0.04,
    lampIntensity: 0.0,
    headlightIntensity: 0.0,
    beaconBoost: 1.1,
    led: 2.2,
    interior: {
      room: { top: 0x3f6f9f, mid: 0x7295b5, horizon: 0x7f9bb6, ground: 0x263a50, glow: 0x000000 },
      exposure: 0.84, sunColor: 0xfff1de, sun: 1.6, fill: 0.36, reflections: 0.55, lamp: 2.0, ceilingColor: 0xfff3e2, ceiling: 1.5, signs: 22,
    },
  },
  sunset: {
    elevation: 9,
    azimuth: -84, // the west
    sky: {
      top: 0x3b4f8c, mid: 0xc98a86, horizon: 0xffc08a, ground: 0x6d5560, glow: 0xff9b4d, glowPower: 1.5, disc: 9,
      cloud: 0xffc39b, shade: 0x7a5d7c, clouds: 0.95, stars: 0, street: 0x453b42, skyline: 0x4a3c4a,
    },
    fog: [190, 580],
    sunColor: 0xffa862,
    sunIntensity: 3.2,
    hemiSky: 0xc9a3b4,
    hemiGround: 0x3a3440,
    hemiIntensity: 0.55,
    reflections: 0.6,
    glass: 1.0,
    exposure: 0.86,
    bloomStrength: 0.12,
    bloomThreshold: 1.3,
    bloomRadius: 0.38,
    windowEmissive: 0.85,
    cityEmissive: 0.95,
    lampIntensity: 1.25,
    headlightIntensity: 1.05,
    beaconBoost: 1.8,
    led: 2.0,
    interior: {
      room: { top: 0x4a4a78, mid: 0xb07f86, horizon: 0xe0a988, ground: 0x2c2533, glow: 0x000000 },
      exposure: 0.9, sunColor: 0xffc593, sun: 1.7, fill: 0.3, reflections: 0.42, lamp: 5.0, ceilingColor: 0xffe3c2, ceiling: 1.35, signs: 60,
    },
  },
  night: {
    elevation: 46, // the moon
    azimuth: -66,
    sky: {
      top: 0x050b1c, mid: 0x0d1c3a, horizon: 0x2b3c5f, ground: 0x141c2c, glow: 0x9db8e8, glowPower: 0.12, disc: 6,
      cloud: 0x2b3854, shade: 0x0d1526, clouds: 0.55, stars: 0.9, street: 0x2a2520, skyline: 0x1a2233,
    },
    fog: [170, 540],
    sunColor: 0x9dbcf5,
    sunIntensity: 0.7,
    hemiSky: 0x4465a3,
    hemiGround: 0x3a3026,
    hemiIntensity: 0.5,
    reflections: 0.7,
    glass: 1.0,
    exposure: 1.05,
    bloomStrength: 0.26,
    bloomThreshold: 1.0,
    bloomRadius: 0.44,
    windowEmissive: 1.38,
    cityEmissive: 1.3,
    lampIntensity: 2.4,
    headlightIntensity: 1.9,
    beaconBoost: 2.8,
    led: 2.0,
    interior: {
      room: { top: 0x060c1c, mid: 0x0f1d38, horizon: 0x223353, ground: 0x0a101c, glow: 0x000000 },
      exposure: 0.9, sunColor: 0xffe7c8, sun: 0.8, fill: 0.24, reflections: 0.36, lamp: 7.0, ceilingColor: 0xffe6c6, ceiling: 1.6, signs: 130,
    },
  },
};

// What each type can deal with is in TASK_GROUPS (tasks.js)
export const ROBOT_SPECS = {
  quiet_clean: { name: "R1 QuietClean", body: 0xd9e2ea, trim: 0x10b981, ring: 0x10b981, role: "Hút rác", access: false },
  heavy_clean: { name: "R2 HeavyClean", body: 0xcbd5e1, trim: 0x2563eb, ring: 0x3b82f6, role: "Chà vết bẩn", access: false },
  maint_bot:   { name: "R3 MaintBot",   body: 0x334155, trim: 0xf59e0b, ring: 0xf59e0b, role: "Sửa sự cố", access: true },
};
