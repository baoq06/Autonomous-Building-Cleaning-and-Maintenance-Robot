// Which model stands on which floors, read from the plans in layouts.js and layouts-grid.js. Nothing is drawn: every plan is
// run once against a furnisher that only counts. Used by web/models/index.html and web/models/thong-ke.mjs.

import { LAYOUTS, layoutCode } from "./config.js";
import { PLANS } from "./layouts.js";

// [{ layout: "lobby", name: "Sảnh & lễ tân", floors: "T1", from: 1, counts: { reception: 1, ... } }, ...] from the ground up
export function modelUsage() {
  return LAYOUTS.filter((layout) => PLANS[layout.id]).map((layout) => {
    const counts = {};
    PLANS[layout.id]({
      place(kind) { counts[kind] = (counts[kind] ?? 0) + 1; },
      spin() {},
      box() {},
      wall() {},
      add() {}, // drawn in furniture.js, not a model
      rug: () => ({ rotation: {} }),
      texture: () => null,
    });
    return { layout: layout.id, name: layout.name, floors: layoutCode(layout), from: layout.ranges[0][0], counts };
  }).sort((a, b) => a.from - b.from);
}
