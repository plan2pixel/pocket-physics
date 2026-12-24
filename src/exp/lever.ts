import { C, ground, rr, text, clamp, type Experiment } from "./types";

// A seesaw. Drag the weights along the plank. Moment = weight x distance from the pivot.
const PX = 200, PY = 230, HALF = 170; // pivot and half plank length
const SLOTS = 8; // slot positions per side, each 1 unit apart
type W = { kg: number; side: -1 | 1; slot: number; color: string; label: string };

export function lever(): Experiment {
  let left: W, right: W;
  let tilt = 0, vel = 0;
  let drag: W | null = null;
  let level = 0;
  let solvedFlag = false;
  let held = 0; // seconds balanced
  const puzzles: [number, number, number][] = [[2, 4, 4], [3, 2, 4], [4, 3, 6]]; // left kg, right kg, left slot

  const load = () => {
    const [lk, rk, ls] = puzzles[level % puzzles.length];
    left = { kg: lk, side: -1, slot: ls, color: C.orange, label: `${lk} kg` };
    right = { kg: rk, side: 1, slot: 7, color: C.blue, label: `${rk} kg` };
    tilt = 0; vel = 0; held = 0;
  };
  load();
  const moment = (w: W) => w.kg * w.slot;
  const posOf = (w: W) => {
    const d = (w.slot / SLOTS) * HALF * w.side;
    return { x: PX + d * Math.cos(tilt), y: PY - 14 + d * Math.sin(tilt) };
  };

  const exp: Experiment = {
    id: "lever",
    title: "Seesaw",
    emoji: "⚖️",
    topic: "Levers and moments · Year 5 to Year 8",
    intro: "Drag the blue weight along the plank. Further from the middle means a bigger turning push.",
    goal: "Balance the seesaw and hold it level. Do it for all three puzzles.",
    learn: {
      title: "A small force can lift a big one",
      body: [
        "A turning effect is called a moment. Moment = force × distance from the pivot.",
        "A light weight far from the pivot can balance a heavy weight close to it. 2 kg at 6 steps turns just as hard as 3 kg at 4 steps, because 2 × 6 = 3 × 4 = 12.",
        "That's how levers work. A long spanner, a crowbar or a wheelbarrow lets you lift things too heavy to lift directly.",
      ],
      words: [["Pivot", "the point a lever turns around"], ["Moment", "the turning effect of a force: force × distance"]],
    },
    controls: [
      { kind: "button", id: "next", label: "Next puzzle" },
      { kind: "button", id: "reset", label: "Reset" },
    ],
    reset() { load(); },
    set() {},
    press(id) { if (id === "next") { level++; load(); } if (id === "reset") load(); },
    step(dt) {
      const net = moment(right) - moment(left); // positive tips right side down
      const target = clamp(net * 0.03, -0.32, 0.32);
      vel += (target - tilt) * 30 * dt;
      vel *= Math.pow(0.02, dt);
      tilt += vel * dt;
      tilt = clamp(tilt, -0.34, 0.34);
      if (net === 0 && !drag) { held += dt; if (held > 1.2 && level >= puzzles.length - 1) solvedFlag = true; else if (held > 1.6 && level < puzzles.length - 1) { level++; load(); } } else held = 0;
    },
    draw(c) {
      ground(c, 290);
      // pivot
      c.fillStyle = C.yellow;
      c.beginPath(); c.moveTo(PX, PY - 4); c.lineTo(PX - 26, 290); c.lineTo(PX + 26, 290); c.closePath(); c.fill();
      // plank
      c.save(); c.translate(PX, PY - 4); c.rotate(tilt);
      c.fillStyle = "#c98b4f"; rr(c, -HALF - 10, -8, HALF * 2 + 20, 10, 4); c.fill();
      for (let s = 1; s <= SLOTS; s++) for (const side of [-1, 1]) {
        const x = (s / SLOTS) * HALF * side;
        c.fillStyle = "rgba(0,0,0,0.3)"; c.fillRect(x - 1, -8, 2, 10);
        c.save(); c.rotate(-tilt); text(c, String(s), x, 22, 9, C.dim, "center"); c.restore();
      }
      c.restore();
      for (const w of [left, right]) {
        const p = posOf(w);
        const size = 18 + w.kg * 4;
        c.fillStyle = w.color; rr(c, p.x - size / 2, p.y - size + 4, size, size, 6); c.fill();
        text(c, w.label, p.x, p.y - size / 2 + 8, 11, "#ddd8cc", "center", 900);
        if (w === right) { c.strokeStyle = C.chalk; c.lineWidth = 1.5; c.setLineDash([3, 3]); rr(c, p.x - size / 2 - 4, p.y - size, size + 8, size + 8, 8); c.stroke(); c.setLineDash([]); }
      }
      const lm = moment(left), rm = moment(right);
      text(c, `${left.kg} kg × ${left.slot} = ${lm}`, 16, 40, 14, C.orange);
      text(c, `${right.kg} × ${right.slot} = ${rm}`, 384, 40, 14, C.blue, "right");
      text(c, lm === rm ? "= balanced =" : lm > rm ? "◀ left wins" : "right wins ▶", 200, 70, 15, lm === rm ? C.green : C.chalk, "center", 900);
      text(c, `Puzzle ${(level % puzzles.length) + 1} of ${puzzles.length}`, 200, 20, 12, C.dim, "center");
      if (held > 1.2) { rr(c, 130, 90, 140, 30, 10); c.fillStyle = C.green; c.fill(); text(c, level >= puzzles.length - 1 ? "All balanced!" : "Balanced! Next one…", 200, 110, 13, "#ffffff", "center"); }
    },
    down(x, y) { const p = posOf(right); if (Math.hypot(x - p.x, y - p.y + 12) < 34) drag = right; },
    move(x) {
      if (!drag) return;
      const d = (x - PX) / Math.cos(tilt);
      drag.slot = clamp(Math.round((d / HALF) * SLOTS), 1, SLOTS);
    },
    up() { drag = null; },
    readout() { return `Left turns ${moment(left)}, right turns ${moment(right)}`; },
    solved() { return solvedFlag; },
  };
  return exp;
}
