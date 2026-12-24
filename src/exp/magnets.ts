import { C, rr, text, clamp, type Experiment } from "./types";

// Drag a bar magnet around. Iron things are attracted; a second magnet attracts or repels.
type Thing = { name: string; magnetic: boolean; x: number; y: number; vx: number; vy: number; stuck: boolean; color: string; w: number; h: number };
const THINGS = (): Thing[] => [
  { name: "paperclip", magnetic: true, x: 60, y: 250, vx: 0, vy: 0, stuck: false, color: "#c9d2dc", w: 22, h: 8 },
  { name: "nail", magnetic: true, x: 120, y: 260, vx: 0, vy: 0, stuck: false, color: "#8f99a3", w: 30, h: 6 },
  { name: "coin", magnetic: false, x: 180, y: 260, vx: 0, vy: 0, stuck: false, color: "#ffd23f", w: 18, h: 18 },
  { name: "rubber", magnetic: false, x: 230, y: 258, vx: 0, vy: 0, stuck: false, color: "#ff8fb1", w: 26, h: 14 },
  { name: "foil", magnetic: false, x: 280, y: 260, vx: 0, vy: 0, stuck: false, color: "#dfe6ee", w: 24, h: 6 },
  { name: "key", magnetic: true, x: 340, y: 258, vx: 0, vy: 0, stuck: false, color: "#b7c0ca", w: 28, h: 10 },
];

export function magnets(): Experiment {
  let things = THINGS();
  let mag = { x: 200, y: 80, flip: false };
  let other = { x: 320, y: 150, vx: 0, flip: false };
  let drag = false;
  const tested = new Set<string>();
  let pushed = false;
  let solvedFlag = false;

  const poles = () => {
    const n = mag.flip ? 1 : -1;
    return { n: { x: mag.x + n * 40, y: mag.y }, s: { x: mag.x - n * 40, y: mag.y } };
  };

  const exp: Experiment = {
    id: "magnets",
    title: "Magnet Hunt",
    emoji: "🧲",
    topic: "Magnets · Year 3",
    intro: "Drag the magnet over the things on the floor. Which ones jump up? Then push it towards the other magnet. Tap it to flip it.",
    goal: "Test all six things, and make the other magnet push away.",
    learn: {
      title: "Magnets pull iron, and push or pull each other",
      body: [
        "Magnets attract things made of iron or steel, like paperclips, nails and keys. Most metals, such as the gold-coloured coin or kitchen foil, aren't magnetic at all. Nor are plastic or rubber.",
        "Every magnet has a north pole and a south pole. Opposite poles attract (N pulls S). The same poles repel (N pushes N away).",
        "The pull works through the air without touching, and it gets weaker quickly as you move further away.",
      ],
      words: [["Attract / repel", "pull together / push apart"], ["Poles", "the two ends of a magnet, north and south"]],
    },
    controls: [
      { kind: "button", id: "flip", label: "Flip my magnet", primary: true },
      { kind: "button", id: "reset", label: "Drop everything" },
    ],
    reset() { things = THINGS(); other = { x: 320, y: 150, vx: 0, flip: false }; },
    set() {},
    press(id) { if (id === "flip") mag.flip = !mag.flip; if (id === "reset") exp.reset(); },
    step(dt) {
      const P = poles();
      for (const t of things) {
        if (t.stuck) { continue; }
        if (t.magnetic) {
          let fx = 0, fy = 0;
          for (const p of [P.n, P.s]) { const dx = p.x - t.x, dy = p.y - t.y; const d = Math.max(14, Math.hypot(dx, dy)); const f = 9e5 / (d * d * d); fx += (dx / d) * f; fy += (dy / d) * f; }
          t.vx += fx * dt; t.vy += fy * dt;
          for (const p of [P.n, P.s]) if (Math.hypot(p.x - t.x, p.y - t.y) < 18) { t.stuck = true; tested.add(t.name); }
        }
        t.vy += 600 * dt;
        t.vx *= Math.pow(0.05, dt);
        t.x += t.vx * dt; t.y += t.vy * dt;
        if (t.y > 280 - t.h / 2) { t.y = 280 - t.h / 2; t.vy = 0; t.vx *= 0.8; }
        t.x = clamp(t.x, 10, 390);
        if (!t.magnetic && Math.hypot(P.n.x - t.x, P.n.y - t.y) < 70) tested.add(t.name);
        if (!t.magnetic && Math.hypot(P.s.x - t.x, P.s.y - t.y) < 70) tested.add(t.name);
      }
      // stuck things ride on the nearest pole
      for (const t of things) if (t.stuck) { const p = Math.hypot(P.n.x - t.x, P.n.y - t.y) < Math.hypot(P.s.x - t.x, P.s.y - t.y) ? P.n : P.s; t.x += (p.x - t.x) * 0.5; t.y += (p.y + 10 - t.y) * 0.5; }
      // second magnet: slides left/right on a track
      const myFacing = mag.x < other.x ? (mag.flip ? "N" : "S") : (mag.flip ? "S" : "N"); // my pole nearest the other
      const otherFacing = mag.x < other.x ? (other.flip ? "S" : "N") : (other.flip ? "N" : "S");
      const d = Math.max(60, Math.hypot(other.x - mag.x, other.y - mag.y));
      const same = myFacing === otherFacing;
      const f = (same ? 1 : -1) * Math.sign(other.x - mag.x) * 4e7 / (d * d * d);
      if (Math.abs(other.y - mag.y) < 60 && d < 200) { other.vx += f * dt; if (same && Math.abs(f) > 3) { pushed = true; } }
      other.vx *= Math.pow(0.1, dt);
      other.x = clamp(other.x + other.vx * dt, 60, 360);
      if (Math.hypot(other.x - mag.x, other.y - mag.y) < 82 && !same) { other.x = mag.x + Math.sign(other.x - mag.x || 1) * 82; other.vx = 0; }
      if (tested.size >= 6 && pushed) solvedFlag = true;
    },
    draw(c) {
      c.fillStyle = "#0f2c60"; c.fillRect(0, 280, 400, 40);
      c.strokeStyle = C.chalk; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 280); c.lineTo(400, 280); c.stroke();
      // track for the other magnet
      c.strokeStyle = C.dim; c.setLineDash([4, 5]); c.beginPath(); c.moveTo(20, 172); c.lineTo(380, 172); c.stroke(); c.setLineDash([]);
      const drawMag = (x: number, y: number, flip: boolean, glow: boolean) => {
        const left = flip ? "N" : "S", right = flip ? "S" : "N";
        if (glow) { c.fillStyle = "rgba(255,255,255,0.08)"; c.beginPath(); c.arc(x, y, 90, 0, 6.28); c.fill(); }
        c.fillStyle = left === "N" ? C.red : C.blue; rr(c, x - 40, y - 12, 40, 24, 5); c.fill();
        c.fillStyle = right === "N" ? C.red : C.blue; rr(c, x, y - 12, 40, 24, 5); c.fill();
        text(c, left, x - 20, y + 5, 14, "#fff", "center", 900);
        text(c, right, x + 20, y + 5, 14, "#fff", "center", 900);
      };
      drawMag(other.x, other.y, other.flip, false);
      text(c, "other magnet", other.x, other.y + 28, 10, C.dim, "center");
      for (const t of things) {
        c.fillStyle = t.color;
        if (t.name === "coin") { c.beginPath(); c.arc(t.x, t.y, 9, 0, 6.28); c.fill(); }
        else { rr(c, t.x - t.w / 2, t.y - t.h / 2, t.w, t.h, 3); c.fill(); }
        const done = tested.has(t.name);
        text(c, done ? (t.magnetic ? `${t.name} ✓` : `${t.name} ✗`) : t.name, t.x, t.stuck ? t.y + 18 : 300, 10, done ? (t.magnetic ? C.green : C.red) : C.dim, "center");
      }
      drawMag(mag.x, mag.y, mag.flip, true);
      text(c, "drag me · tap to flip", mag.x, mag.y - 20, 10, C.chalk, "center");
      text(c, `Tested ${tested.size} of 6`, 8, 20, 12, C.chalk);
      text(c, pushed ? "Pushed away! ✓" : "Make it push away", 392, 20, 12, pushed ? C.green : C.dim, "right");
    },
    down(x, y) {
      if (Math.abs(x - mag.x) < 50 && Math.abs(y - mag.y) < 30) { drag = true; moved = 0; return; }
      if (Math.abs(x - other.x) < 50 && Math.abs(y - other.y) < 30) other.flip = !other.flip;
    },
    move(x, y) { if (drag) { moved += Math.abs(x - mag.x) + Math.abs(y - mag.y); mag.x = clamp(x, 40, 360); mag.y = clamp(y, 30, 250); } },
    up() { if (drag && moved < 6) mag.flip = !mag.flip; drag = false; },
    readout() { return `Found ${things.filter((t) => tested.has(t.name) && t.magnetic).length} magnetic things`; },
    solved() { return solvedFlag; },
  };
  let moved = 0;
  return exp;
}
