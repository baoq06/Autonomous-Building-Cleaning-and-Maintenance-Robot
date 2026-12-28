// The entrance of the car park at street level: a ramp from the street beside the square down to B1 (garage.js draws
// it), and the cars that turn in there or come up again. Units are those of the city, one storey is one unit.

import * as THREE from "three";
import { Batch } from "../../js/batch.js";
import { block, extrude, outline, pose, side, sign, span, within } from "../../models/js/shapes.js";
import { TOWN } from "../../models/js/town3d.js";
import { asphalt, drawRamp, line, rise, WALL } from "./garage.js";
import { mergeParts, partsOf } from "./merge.js";
import { STREET } from "./street.js";

// Cars drive west off the street, over the square and down. X: where the ramp begins, Z: the middle of the way in
const X = 18.3, Z = -7.9, SQUARE = 0.1;
const KERB = [20.56, 20.7], APRON = 21.15; // the kerb of the square, and how far the wedge in front of it reaches
const WIDTH = 6, LENGTH = 14.8, TUNNEL = 6, HOOD = 0.9; // metres
const HALF = (WIDTH + WALL) / 2 * STREET;

// Where the square and the street under it are open: [x0, x1, z0, z1]
export const OPENING = [X - (LENGTH + HOOD / 2) * STREET, X, Z - HALF, Z + HALF];
export const DRIVEWAY = [OPENING[0], KERB[0], Z - WIDTH / 2 * STREET, Z + WIDTH / 2 * STREET];

const heightAt = (x) => (x < X ? SQUARE - STREET * rise((X - x) / STREET) : x < KERB[1] ? SQUARE : Math.max(0, SQUARE * (APRON - x) / (APRON - KERB[1])));

// hit: invisible box that catches the mouse, like the floors of the tower have
export function createGate() {
  const b = new Batch(), group = new THREE.Group(), w = WIDTH / 2;
  const { road, beam } = drawRamp(b, { way: -1, width: WIDTH, length: LENGTH, tunnel: TUNNEL, hood: HOOD, parapet: 0.75, head: 2.7 });
  const [x, y, z] = beam, kerb = KERB.map((at) => (at - X) / STREET), apron = (APRON - X) / STREET, low = -SQUARE / STREET;
  sign(b, "P", 1.5, 1.5, pose(x - 2.15, y, z), { bg: "#1d5f9e", glow: 0.8 });
  sign(b, "HẦM XE", 3.9, 1.5, pose(x + 0.75, y, z), { bg: "#1d5f9e", glow: 0.8 });
  extrude(b, "m3Slate", outline([[kerb[1] - 0.05, low], [kerb[1] - 0.05, 0.01], [kerb[1], 0.01], [apron, low + 0.01], [apron, low]]), WIDTH, side(0));

  // Island between the lanes with the two barriers, both open
  span(b, "m3Concrete", [-0.22, 0.22], [0, 0.16], [0.9, 4.1], 0.03);
  for (const [at, s] of [[1.5, -1], [3.4, 1]]) {
    span(b, "m3Caution", [-0.17, 0.17], [0.16, 1.2], [at - 0.17, at + 0.17], 0.03);
    within(b, pose(s * 0.1, 1.1, at + 0.22, 0, 0, -s * 0.2), () => {
      for (let k = 0; k < 6; k++) block(b, k % 2 ? "m3Red" : "m3White", 0.12, 0.45, 0.06, pose(0, 0.22 + k * 0.45, 0), 0.01);
    });
  }
  within(b, pose(w + 1.5, 0, -1.6, 0, -Math.PI / 2), () => TOWN.guard_booth(b));

  // Post with a P on every side, to be seen from the street
  within(b, pose(-w - 1.15, 0, (KERB[0] - X) / STREET - 1), () => {
    block(b, "m3Concrete", 1.1, 0.2, 1.1, pose(0, 0.1, 0), 0.03);
    block(b, "m3HullBlue", 0.95, 5.2, 0.95, pose(0, 2.8, 0), 0.04);
    for (let k = 0; k < 4; k++) within(b, pose(0, 0, 0, 0, k * Math.PI / 2), () => {
      sign(b, "P", 0.86, 1.1, pose(0, 4.7, 0.48), { bg: null, glow: 0.8 });
      sign(b, "HẦM XE", 0.86, 0.3, pose(0, 3.8, 0.48), { bg: null, glow: 0.8 });
      span(b, "m3White", [-0.4, 0.4], [3.5, 3.56], [0.47, 0.48]);
    });
  });

  group.add(...mergeParts(partsOf(b.build())), road, asphalt([-w, w], [0, kerb[0]], () => 0.005, (ctx, arrow) => {
    line(ctx, "#f0bf2c", 0.1, [], [0, 4.1], [0, kerb[0]]);
    line(ctx, "#e6e8ea", 0.2, [], [-w, 0.6], [0, 0.6]); // where cars wait before they cross the pavement
    arrow(w / 2, 3, 0, -1);
    arrow(-w / 2, 3, 0, 1);
  }));
  group.scale.setScalar(STREET);
  group.rotation.y = Math.PI / 2; // the ramp runs to the west
  group.position.set(X, SQUARE, Z);
  const [x0, x1, z0, z1] = [OPENING[0] - 0.3, KERB[1], OPENING[2] - 0.2, OPENING[3] + 0.2];
  const hit = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 1, z1 - z0).translate((x0 + x1) / 2, 0.55, (z0 + z1) / 2), new THREE.MeshBasicMaterial({ visible: false }));
  hit.userData.floorId = -1;
  return { group, hit };
}

// ---- Cars that use the entrance ----
const RADIUS = 0.95, IN = Z - WIDTH / 4 * STREET, OUT = Z + WIDTH / 4 * STREET, DEEP = 9.4; // x where nobody sees a car any more
const SPEED = 2.6, ARC = RADIUS * Math.PI / 2;

// lane: the queue of city.js that passes the square on its way south, s is z there. Cars with `guest` turn in when they
// come by and are out of the queue until they are back on the street.
// waiting: cars that are down there to begin with. draw(car, x, y, z, turn, pitch) puts a car somewhere.
export function createGuests(lane, waiting, draw) {
  const corner = lane.line - RADIUS, turnIn = IN - RADIUS, join = OUT + RADIUS, straight = corner - DEEP;
  const inside = waiting.map((car, i) => ({ car, way: "down", u: 0, v: 0, rest: 1 + i * 11 }));
  let onFoot = false, crossing = false; // somebody, or a car, on the piece of pavement both use
  const isCrossing = ({ x, z }) => x > X && x < KERB[1] && Math.abs(z - Z) < HALF + 0.1;

  const at = ({ car, way, u }) => {
    const a = Math.min(Math.max((way === "in" ? u : u - straight) / RADIUS, 0), Math.PI / 2), off = car.side * (way === "in" ? 1 - a / (Math.PI / 2) : a / (Math.PI / 2));
    return way === "in" ? { x: corner + RADIUS * Math.cos(a) - Math.max(0, u - ARC) + off, z: turnIn + RADIUS * Math.sin(a), turn: -a }
      : { x: DEEP + Math.min(u, straight) + RADIUS * Math.sin(a) + off, z: join - RADIUS * Math.cos(a), turn: Math.PI / 2 - a };
  };
  const show = (guest) => {
    const { x, z, turn } = at(guest), half = guest.car.length * 0.3, front = heightAt(x + Math.sin(turn) * half), back = heightAt(x - Math.sin(turn) * half);
    draw(guest.car, x, (front + back) / 2, z, turn, Math.atan2(back - front, 2 * half));
  };

  return {
    // Speed a car of the lane should not exceed, because it is about to turn in
    limit: (car) => (car.guest && car.s < turnIn && car.s > turnIn - 9 ? Math.sqrt(SPEED ** 2 + 3 * (turnIn - car.s)) : Infinity),
    // People stop at the edge of the driveway while a car is coming
    mustWait: (from, to) => crossing && isCrossing(to) && !isCrossing(from),
    seePeople(people) { onFoot = people.some(isCrossing); },

    update(dt) {
      const { cars } = lane, next = cars.findIndex((car) => car.guest && car.s >= turnIn && car.s < turnIn + 0.6);
      if (next >= 0 && !onFoot) { // with somebody in the way it drives on and tries again when it comes by the next time
        const [car] = cars.splice(next, 1);
        inside.push({ car, way: "in", u: car.s - turnIn, v: car.v, rest: 0 });
      }
      crossing = false;
      for (const guest of [...inside]) {
        const { car, way } = guest;
        if (way === "down") {
          guest.rest -= dt;
          if (guest.rest <= 0 && !inside.some((other) => other.way === "out")) Object.assign(guest, { way: "out", u: 0, v: SPEED, free: false });
          show({ car, way: "out", u: 0 });
          continue;
        }
        // On the way up it stops at the line until there is nobody on the pavement and a gap in the traffic
        const hold = X - 0.2 - car.length / 2 - DEEP;
        if (way === "out" && !guest.free && hold - guest.u < 0.5) guest.free = !onFoot && !cars.some(({ s }) => s > join - 11 && s < join + 2);
        const most = way === "out" && !guest.free ? Math.sqrt(4 * Math.max(0, hold - guest.u)) : SPEED;
        guest.v = Math.min(guest.v + 1.8 * dt, most);
        guest.u += guest.v * dt;
        car.metres += guest.v * dt / STREET;
        const { x } = at(guest);
        crossing ||= way === "in" ? x > X - 0.3 : guest.free;
        if (way === "in" && x < DEEP) Object.assign(guest, { way: "down", u: 0, rest: 8 + car.metres % 14 });
        else if (way === "out" && guest.u >= straight + ARC) {
          inside.splice(inside.indexOf(guest), 1);
          Object.assign(car, { s: join, v: guest.v });
          const ahead = cars.findIndex(({ s }) => s > join);
          cars.splice(ahead < 0 ? cars.length : ahead, 0, car);
        }
        show(guest);
      }
    },
  };
}
