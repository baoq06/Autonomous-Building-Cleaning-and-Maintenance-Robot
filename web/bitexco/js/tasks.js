// What the robots have to deal with: rubbish, stubborn stains and technical faults. Only data, nothing is drawn here.
// mess.js draws the kinds, interiors.js puts them on a floor, simulation.js has the robots deal with them.

// One group per type of robot (ROBOT_SPECS in config.js)
export const TASK_GROUPS = {
  trash: { name: "Rác thông thường", short: "Rác", robot: "quiet_clean" },
  stain: { name: "Vết bẩn cứng đầu", short: "Vết bẩn", robot: "heavy_clean" },
  fault: { name: "Sự cố kỹ thuật", short: "Sự cố", robot: "maint_bot" },
};

// draw: function of mess.js. doing and done: what the status line says while the robot is at it and afterwards.
// cost: price of driving into the cell while it is there (1 when left out). Faults stand in the way like furniture, so
// nobody drives through them; only the robot that is sent there gets close.
export const TASK_KINDS = {
  paper: { group: "trash", name: "Giấy vụn", draw: "mkPaperTrash", doing: "đang hút giấy vụn", done: "đã hút sạch giấy vụn" },
  packaging: { group: "trash", name: "Lon, ly và chai nhựa", draw: "mkPackagingTrash", doing: "đang gom lon, ly và chai nhựa", done: "đã gom hết lon, ly và chai nhựa" },
  dust: { group: "trash", name: "Bụi và lá khô", draw: "mkDustTrash", doing: "đang hút bụi và lá khô", done: "đã hút sạch bụi và lá khô" },

  mud: { group: "stain", name: "Bùn đất", draw: "mkMudStain", cost: 2, doing: "đang chà vết bùn", done: "đã chà sạch vết bùn" },
  food: { group: "stain", name: "Thức ăn đổ", draw: "mkFoodStain", cost: 2, doing: "đang chà vết thức ăn", done: "đã dọn sạch thức ăn đổ" },
  puddle: { group: "stain", name: "Vũng nước", draw: "mkPuddleStain", cost: 3, doing: "đang hút vũng nước", done: "đã hút khô vũng nước" },
  glass: { group: "stain", name: "Mảnh chai vỡ", draw: "mkGlassStain", cost: 3, doing: "đang gom mảnh chai", done: "đã gom hết mảnh chai" },

  fire: { group: "fault", name: "Đám cháy nhỏ", draw: "mkFireFault", doing: "đang dập lửa", done: "đã dập tắt đám cháy" },
  short: { group: "fault", name: "Chập điện", draw: "mkShortFault", doing: "đang ngắt điện và nối lại dây", done: "đã sửa xong chỗ chập điện" },
  leak: { group: "fault", name: "Rò ống nước", draw: "mkLeakFault", doing: "đang siết van và vá ống", done: "đã bịt kín ống nước" },
  lamp: { group: "fault", name: "Đèn trần rơi", draw: "mkLampFault", doing: "đang ngắt và gỡ đèn hỏng", done: "đã gỡ xong đèn hỏng" },
};

export const groupOf = (kind) => TASK_GROUPS[TASK_KINDS[kind].group];
export const canHandle = (robotType, kind) => groupOf(kind).robot === robotType;

// Kinds that turn up by themselves in each layout. A person can put any kind on any floor.
const POOLS = {
  parking: { trash: ["packaging", "dust"], stain: ["mud", "puddle", "glass"], fault: ["fire", "short", "leak"] },
  lobby: { trash: ["paper", "packaging"], stain: ["mud", "puddle"], fault: ["short", "lamp"] },
  mall: { trash: ["paper", "packaging"], stain: ["food", "puddle", "glass"], fault: ["fire", "short", "lamp"] },
  dining: { trash: ["paper", "packaging"], stain: ["food", "puddle", "glass"], fault: ["fire", "leak"] },
  dining_vip: { trash: ["paper", "dust"], stain: ["food", "puddle", "glass"], fault: ["fire", "lamp"] },
  classroom: { trash: ["paper", "dust"], stain: ["mud", "food", "puddle"], fault: ["short", "lamp"] },
  library: { trash: ["paper", "dust"], stain: ["mud", "puddle"], fault: ["short", "lamp"] },
  office_open: { trash: ["paper", "packaging", "dust"], stain: ["mud", "food", "puddle"], fault: ["fire", "short", "lamp"] },
  office_rooms: { trash: ["paper", "dust"], stain: ["food", "puddle"], fault: ["fire", "short"] },
  office_exec: { trash: ["paper", "dust"], stain: ["food", "puddle"], fault: ["leak", "lamp"] },
  skydeck: { trash: ["paper", "packaging"], stain: ["mud", "food", "puddle"], fault: ["short", "lamp"] },
  helipad: { trash: ["packaging", "dust"], stain: ["food", "puddle", "glass"], fault: ["fire", "short"] },
  mechanical: { trash: [], stain: [], fault: ["fire", "short", "leak"] }, // only the maintenance robot may go there
};

// How many of a group there are on one floor: [least, most]
const AMOUNTS = { trash: [2, 3], stain: [2, 3], fault: [1, 2] };

// The kinds for one floor, for example ["paper", "dust", "puddle", "mud", "fire"]. rand: function returning 0..1
export function rollKinds(layoutId, rand) {
  return Object.entries(POOLS[layoutId]).flatMap(([group, pool]) => {
    if (!pool.length) return [];
    const [least, most] = AMOUNTS[group], count = least + Math.floor(rand() * (most - least + 1));
    const deck = pool.map((kind) => [rand(), kind]).sort((a, b) => a[0] - b[0]).map(([, kind]) => kind);
    return Array.from({ length: count }, (_, i) => deck[i % deck.length]); // every kind once before one comes twice
  });
}

// The most there can be of each kind on one floor of a layout: { paper: 2, ... }
export function mostOfKinds(layoutId) {
  return Object.fromEntries(Object.entries(POOLS[layoutId]).flatMap(([group, pool]) =>
    pool.map((kind) => [kind, Math.ceil(AMOUNTS[group][1] / pool.length)])));
}
