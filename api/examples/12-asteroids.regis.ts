/*! nt { "api": 3, "renderer": "regis", "tick": 1, "keys": ["ArrowLeft", "ArrowRight", "ArrowUp", " "] } */
// Task 12, ReGIS: a vector ship in 16 headings, bullets, and eight rocks that split. ReGIS drawings only
// translate, so the 16 headings are 16 hidden drawings in the ship's frame list (F), made once by `rotated`,
// and turning is the ANIMATE frame operation; everything moves by ANIMATE moves.
const g = nt.regis;
const HEADINGS = 16;
const STEP = 360 / HEADINGS; // degrees between headings
const THRUST = 0.15; // pixels a tick, each tick of thrust
const BULLET_TRAVEL = 360; // pixels
const BULLET_LIFE = 750; // milliseconds
const ROCK_RADII = [36, 20, 10];
const silver = g.outputMap.define("silver", { l: 75 });
// Shapes are centred on the drawing's origin, so some vertices are negative. ReGIS has no absolute negative
// address (section 2.1.2), so an outline is written as ReGIS writes it: relative moves from the origin, where each
// drawing's fresh context starts. `rotated` turns the displacements and rounds each to the pixel.
const signed = (n: number): RegisCoordinate => (n < 0 ? `-${-n}` : `+${n}`);
const outline = (points: readonly (readonly [number, number])[]): RegisCommand[] => [
  { position: [[signed(points[0][0]), signed(points[0][1])]] },
  { vector: [...points.slice(1), points[0]].map(([x, y], i, all): RegisExtent => {
    const [fromX, fromY] = i === 0 ? points[0] : all[i - 1];
    return [signed(x - fromX), signed(y - fromY)];
  }) },
];
const jagged = (r: number): [number, number][] =>
  Array.from({ length: 10 }, (_, i): [number, number] => {
    const reach = i % 2 === 0 ? r : Math.round(r * 0.8);
    return [Math.round(reach * Math.cos((i * Math.PI) / 5)), Math.round(reach * Math.sin((i * Math.PI) / 5))];
  });
const hull: RegisCommand[] = [{ write: { foregroundIntensity: "W" } }, ...outline([[0, -12], [9, 10], [0, 5], [-9, 10]])];
// ReGIS counts angles counterclockwise; a heading turns clockwise on screen.
for (let h = 0; h < HEADINGS; h++) g.drawing(`ship-${h}`, { shown: false, contents: g.rotated(hull, -h * STEP, [0, 0]) });
g.drawing("bullet", { shown: false, contents: [{ write: { foregroundIntensity: "W" } }, { position: [[0, 0]] }, { fill: [{ curve: { circle: { through: ["+2", null] } } }] }] });
ROCK_RADII.forEach((r, size) => g.drawing(`rock-${size}`, { shown: false, contents: [{ write: { foregroundIntensity: silver } }, ...outline(jagged(r))] }));

interface Rock { id: string; x: number; y: number; vx: number; vy: number; size: number }
const ship = { x: 480, y: 270, vx: 0, vy: 0, heading: 0 };
let rocks: Rock[] = [];
let next = 0;
const wrap = (value: number, limit: number): number => (value + limit) % limit;
const addRock = (x: number, y: number, size: number): void => {
  const id = `rock-${next++}-${size}`;
  const direction = Math.random() * 2 * Math.PI;
  const speed = 1 + size;
  rocks.push({ id, x, y, vx: speed * Math.cos(direction), vy: speed * Math.sin(direction), size });
  g.drawing(id, { class: "rock", layer: 1, source: `rock-${size}`, x: Math.round(x), y: Math.round(y) });
};
const fire = (radians: number): void => {
  const id = `bullet-${next++}`;
  const x = Math.round(ship.x);
  const y = Math.round(ship.y);
  g.drawing(id, { class: "bullet", layer: 2, source: "bullet", x, y });
  const end = { x: x + Math.round(BULLET_TRAVEL * Math.sin(radians)), y: y - Math.round(BULLET_TRAVEL * Math.cos(radians)) };
  g.animate(id, [end], { duration: BULLET_LIFE }).finished.then(() => g.remove(id));
};
const hit = (rock: Rock): void => {
  nt.log(`HIT ${rock.id}`);
  g.remove(rock.id);
  rocks = rocks.filter((other) => other !== rock);
  if (rock.size + 1 < ROCK_RADII.length) {
    nt.log(`SPLIT ${rock.id}`);
    addRock(rock.x, rock.y, rock.size + 1);
    addRock(rock.x, rock.y, rock.size + 1);
  }
};

g.drawing("ship", { layer: 2, x: ship.x, y: ship.y, frames: Array.from({ length: HEADINGS }, (_, h) => `ship-${h}`), label: "Ship" });
for (let i = 0; i < 8; i++) addRock(Math.random() * g.width, Math.random() * 100, 0);

nt.addEventListener("tick", () => {
  if (nt.keys.pressed("ArrowLeft")) ship.heading = (ship.heading + HEADINGS - 1) % HEADINGS;
  if (nt.keys.pressed("ArrowRight")) ship.heading = (ship.heading + 1) % HEADINGS;
  const radians = (ship.heading * STEP * Math.PI) / 180;
  if (nt.keys.down("ArrowUp")) {
    ship.vx += THRUST * Math.sin(radians);
    ship.vy -= THRUST * Math.cos(radians);
  }
  ship.x = wrap(ship.x + ship.vx, g.width);
  ship.y = wrap(ship.y + ship.vy, g.height);
  g.animation.move("ship", Math.round(ship.x), Math.round(ship.y));
  g.animation.frame("ship", ship.heading);
  if (nt.keys.pressed(" ")) fire(radians);
  for (const rock of rocks) {
    rock.x = wrap(rock.x + rock.vx, g.width);
    rock.y = wrap(rock.y + rock.vy, g.height);
    g.animation.move(rock.id, Math.round(rock.x), Math.round(rock.y));
  }
  for (const rock of [...rocks]) {
    const [bullet] = g.hits(rock.id, ".bullet");
    if (bullet === undefined) continue;
    g.remove(bullet);
    hit(rock);
  }
});
