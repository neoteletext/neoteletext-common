/*! nt { "api": 3, "renderer": "naplps", "tick": 1, "keys": ["ArrowLeft", "ArrowRight", " "], "pointer": "move" } */
// Task 11, NAPLPS: Breakout. Paddle, ball and bricks are macro objects moved by ANIMATE operations; the score
// line is a macro object whose macro is defined again when the score changes (an unchanged body sends nothing).
// Everything is in the unit screen, y up: the ball rises with a positive vy.
const n = nt.naplps;
const U = 1 / 256; // one step of the default three-byte operands, the state an object's macro runs in
const NOMINAL_WHITE = 7;
const TOP = n.displayArea.height;
const ROWS = 5;
const COLUMNS = 8;
const BRICK = { width: 30 * U, height: 6 * U, gap: U, top: 120 * U, left: 5 * U };
const PADDLE = { width: 32 * U, height: 3 * U, y: 8 * U, speed: 3 * U };
const BALL_RADIUS = 2 * U;
const BALL_SPEED = 2 * U;
const orange = n.colorMap.define("orange", { green: 0.5, red: 1, blue: 0 });
const ROW_COLOURS: NaplpsEntry[] = [
  n.colorMap.define("red", { green: 0, red: 1, blue: 0 }),
  orange,
  n.colorMap.define("yellow", { green: 1, red: 1, blue: 0 }),
  n.colorMap.define("green", { green: 1, red: 0, blue: 0 }),
  n.colorMap.define("cyan", { green: 1, red: 0, blue: 1 }),
];
let score = 0;
let bricksLeft = 0;
let lives = 3;
let playing = true;
let paddleX = (n.displayArea.width - PADDLE.width) / 2;
let ball = { x: 0, y: 0, vx: BALL_SPEED, vy: BALL_SPEED };

n.defineMacro("paddle", [{ op: "selectColor", entry: NOMINAL_WHITE }, { op: "setRectangle", pairs: [[[0, 0], [PADDLE.width, PADDLE.height]]], filled: true }]);
n.defineMacro("ball", [{ op: "selectColor", entry: NOMINAL_WHITE }, { op: "setArc", start: [0, BALL_RADIUS], steps: [[2 * BALL_RADIUS, 0]], filled: true }]);
ROW_COLOURS.forEach((entry, row) =>
  n.defineMacro(`brick-${row}`, [{ op: "selectColor", entry }, { op: "setRectangle", pairs: [[[0, 0], [BRICK.width, BRICK.height]]], filled: true }]),
);
n.object("paddle", { frames: ["paddle"], layer: 2, x: paddleX, y: PADDLE.y, width: PADDLE.width, height: PADDLE.height });
n.object("ball", { frames: ["ball"], layer: 2, x: 0, y: 0, width: 2 * BALL_RADIUS, height: 2 * BALL_RADIUS });
const hud = (): void =>
  n.defineMacro("hud", [{ op: "selectColor", entry: NOMINAL_WHITE }, { op: "gridText", row: 0, column: 1, text: `SCORE ${score}  LIVES ${lives}` }]);
const build = (): void => {
  n.remove(".brick");
  bricksLeft = ROWS * COLUMNS;
  for (let row = 0; row < ROWS; row++)
    for (let column = 0; column < COLUMNS; column++)
      n.object(`brick-${row}-${column}`, {
        class: "brick", frames: [`brick-${row}`], layer: 1,
        x: BRICK.left + column * (BRICK.width + BRICK.gap), y: BRICK.top - row * (BRICK.height + BRICK.gap),
        width: BRICK.width, height: BRICK.height,
      });
};
const serve = (): void => {
  ball = { x: paddleX + PADDLE.width / 2, y: PADDLE.y + PADDLE.height + BALL_RADIUS, vx: BALL_SPEED, vy: BALL_SPEED };
};
const restart = (): void => {
  score = 0;
  lives = 3;
  playing = true;
  n.remove("game-over");
  build();
  serve();
  hud();
};
restart();
// The score line's object comes after restart() has defined its macro, "hud": an object's frames are macros that
// exist (section 7.10). Score line and message draw grid text at its own place, so each object's origin is its own
// corner: no move.
const hudRow = n.cell(0, 0);
n.object("hud", { frames: ["hud"], layer: 3, x: 0, y: hudRow.y, width: 1, height: hudRow.height, originY: hudRow.y });

nt.addEventListener("tick", () => {
  if (!playing) {
    if (nt.keys.pressed(" ")) restart();
    return;
  }
  if (nt.pointer.inside) paddleX = nt.pointer.x - PADDLE.width / 2;
  else paddleX += (nt.keys.down("ArrowRight") ? PADDLE.speed : 0) - (nt.keys.down("ArrowLeft") ? PADDLE.speed : 0);
  paddleX = Math.min(n.displayArea.width - PADDLE.width, Math.max(0, paddleX));
  ball.x += ball.vx;
  ball.y += ball.vy;
  if (ball.x < BALL_RADIUS || ball.x > n.displayArea.width - BALL_RADIUS) ball.vx = -ball.vx;
  if (ball.y > TOP - BALL_RADIUS) ball.vy = -ball.vy;
  n.animation.move("paddle", paddleX, PADDLE.y);
  n.animation.move("ball", ball.x - BALL_RADIUS, ball.y - BALL_RADIUS);
  if (ball.vy < 0 && n.overlaps("ball", "paddle")) {
    ball.vy = -ball.vy;
    ball.vx = ((ball.x - (paddleX + PADDLE.width / 2)) / (PADDLE.width / 2)) * BALL_SPEED || BALL_SPEED;
  }
  const [brick] = n.hits("ball", ".brick");
  if (brick !== undefined) {
    n.remove(brick);
    ball.vy = -ball.vy;
    score++;
    nt.log(`SCORE ${score}`);
    hud();
    if (--bricksLeft === 0) build();
  }
  if (ball.y < 0) {
    lives--;
    hud();
    if (lives > 0) serve();
    else {
      playing = false;
      nt.log("GAME OVER");
      // DOUBLE HEIGHT grid text on row 13 takes rows 13 and 14 (DEC-7716 item 5).
      const lower = n.cell(14, 0);
      n.defineMacro("game-over", [{ op: "selectColor", entry: NOMINAL_WHITE }, { op: "gridText", row: 13, column: 28, text: "GAME OVER - press space", size: "double-height" }]);
      n.object("game-over", { frames: ["game-over"], layer: 3, x: 0, y: lower.y, width: 1, height: 2 * lower.height, originY: lower.y });
    }
  }
});
