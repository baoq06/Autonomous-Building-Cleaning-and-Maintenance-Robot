// Which model stands on which floors, read from the plans in layouts.js and layouts-grid.js. Nothing is drawn: every plan is
// run once against a furnisher that only counts. Used by web/models/index.html and web/models/thong-ke.mjs.

import { PERSON_LOOKS } from "../../models/js/crew3d.js";
import { LAYOUTS, layoutCode } from "./config.js";
import { mkArea, mkBlock, mkPipe } from "./furniture.js";
import { PLANS } from "./layouts.js";
import { mostOfKinds, TASK_KINDS } from "./tasks.js";

// Paint on the floor and pipes are cut to size for one place, so they are not models
const NOT_MODELS = new Set([mkArea, mkBlock, mkPipe]);

// Kind of an entry of danh-sach.json: name of the .glb file, or of the function in furniture.js that draws it.
// The robots share one function, there the type follows after a colon: "mkRobot:quiet_clean".
export const kindOf = ({ file, draw }) => draw ?? file.replace(/\.glb$/i, "");

// The number of people changes from floor to floor, counts has the most there can be
export const PERSON = "mkPersonIndoor";

// The same goes for rubbish, stains and faults, which are dealt at random. A person can put them on any other floor as well.
const TASKS = new Set(Object.values(TASK_KINDS).map(({ draw }) => draw));
export const isTask = (kind) => TASKS.has(kind);

// [{ layout: "lobby", name: "Sảnh & lễ tân", floors: "T1", storeys: 1, from: 1, counts: { reception: 1, ... }, looks }, ...]
// from the ground up. counts are per storey. looks: for a kind drawn by furniture.js, the different arguments it is drawn with.
export function modelUsage() {
  return LAYOUTS.filter((layout) => PLANS[layout.id]).map((layout) => {
    const counts = {}, looks = {};
    const tally = (kind, args = null) => {
      counts[kind] = (counts[kind] ?? 0) + 1;
      if (!args) return;
      const known = (looks[kind] ??= []), look = JSON.stringify(args);
      if (!known.some((other) => JSON.stringify(other) === look)) known.push(args);
    };
    const plan = PLANS[layout.id]({
      leds: [],
      place: (kind) => tally(kind),
      add([make, ...args]) { if (!NOT_MODELS.has(make)) tally(make.name, args); },
      spin() {},
      box() {},
      wall() {},
      rug: () => ({ rotation: {} }),
      hazardTexture: () => null,
    });
    // What interiors.js adds to the furniture
    for (const { type } of plan.robots) tally(`mkRobot:${type}`, [type]);
    plan.people.forEach(({ shirt }, i) => tally(PERSON, [shirt, i % PERSON_LOOKS]));
    for (const [kind, most] of Object.entries(mostOfKinds(layout.id))) {
      for (let i = 0; i < most; i++) {
        tally(TASK_KINDS[kind].draw, []);
        if (kind === "puddle") tally("mkWetSign", []); // stands next to it
      }
    }
    if (plan.flag) tally("mkFlag", []);
    const storeys = layout.ranges.reduce((sum, [from, to]) => sum + to - from + 1, 0);
    return { layout: layout.id, name: layout.name, floors: layoutCode(layout), storeys, from: layout.ranges[0][0], counts, looks };
  }).sort((a, b) => a.from - b.from);
}
