import { C, rr, text, clamp, type Experiment } from "./types";

// Floating and sinking: drop blocks into a tank. Density decides.
const TANK = { x: 60, y: 110, w: 280, h: 180 };
type Item = { name: string; emoji: string; density: number; w: number; h: number; x: number; y: number; vy: number; held: boolean; color: string; placed: boolean };
const ITEMS = (): Item[] => [
  { name: "Cork", emoji: "", density: 0.24, w: 40, h: 26, x: 50, y: 50, vy: 0, held: false, placed: false, color: "#d9a066" },
  { name: "Apple", emoji: "", density: 0.8, w: 34, h: 34, x: 110, y: 50, vy: 0, held: false, placed: false, color: "#ff5a5f" },
  { name: "Ice", emoji: "", density: 0.92, w: 36, h: 30, x: 180, y: 50, vy: 0, held: false, placed: false, color: "#d6f3ff" },
  { name: "Brick", emoji: "", density: 1.9, w: 46, h: 24, x: 250, y: 50, vy: 0, held: false, placed: false, color: "#c0533a" },
  { name: "Coin", emoji: "", density: 8.9, w: 24, h: 8, x: 345, y: 60, vy: 0, held: false, placed: false, color: "#ffd23f" },
];
const LIQUIDS: Record<number, { name: string; density: number; color: string }> = {
  0: { name: "Water", density: 1.0, color: "rgba(76,201,240,0.45)" },
  1: { name: "Very salty water", density: 1.2, color: "rgba(140,220,230,0.5)" },
  2: { name: "Cooking oil", density: 0.9, color: "rgba(255,210,63,0.4)" },
};

export function float(): Experiment {
  let items = ITEMS();
  let liquid = 0;
  let grab: Item | null = null;
  let tested = new Set<string>();
  let solvedFlag = false;
  const surface = TANK.y + 30;

  const exp: Experiment = {
    id: "float",
    title: "Sink or Float?",
    emoji: "🛟",
    topic: "Floating, sinking and upthrust · Year 7",
    intro: "Drag things into the tank. Guess first! Then try a different liquid.",
    goal: "Find something that floats in salty water but sinks in oil.",
    learn: {
      title: "Upthrust pushes back",
      body: [
        "Water pushes up on anything in it. This push is called upthrust. The more water something pushes out of the way, the bigger the upthrust.",
        "If something is less dense than the liquid (lighter for its size), upthrust can hold it up and it floats. If it's more dense, it sinks.",
        "Ice floats in water, but sinks in oil, because oil is less dense than ice. Salty water is denser than plain water, which is why it's easier to float in the sea.",
      ],
      words: [["Density", "how heavy something is for its size"], ["Upthrust", "the upward push from a liquid or gas"]],
    },
    controls: [
      { kind: "choice", id: "liquid", label: "Liquid", options: [["Water", 0], ["Salty", 1], ["Oil", 2]], value: 0 },
      { kind: "button", id: "reset", label: "Take out" },
    ],
    reset() { items = ITEMS(); },
    set(id, v) { if (id === "liquid") { liquid = v; for (const it of items) if (it.y > TANK.y) it.vy = 0; } },
    press(id) { if (id === "reset") exp.reset(); },
    step(dt) {
      const L = LIQUIDS[liquid];
      for (const it of items) {
        if (it.held) continue;
        if (!it.placed) { it.y = 92 - it.h / 2; continue; }
        const inside = it.x > TANK.x && it.x < TANK.x + TANK.w;
        const bottom = inside ? TANK.y + TANK.h : 92;
        const sub = inside ? clamp((it.y + it.h / 2 - surface) / it.h, 0, 1) : 0;
        const a = 9.8 * (1 - (L.density / it.density) * sub);
        it.vy += a * dt * 40;
        it.vy *= sub > 0 ? Math.pow(0.04, dt) : 1;
        it.y += it.vy * dt;
        if (it.y + it.h / 2 > bottom) { it.y = bottom - it.h / 2; it.vy = 0; }
        if (inside && it.vy === 0 || (inside && Math.abs(it.vy) < 2 && sub > 0)) {
          const floats = it.density < L.density;
          tested.add(`${it.name}:${liquid}:${floats ? "f" : "s"}`);
          if (tested.has(`${it.name}:1:f`) && tested.has(`${it.name}:2:s`)) solvedFlag = true;
        }
      }
    },
    draw(c) {
      const L = LIQUIDS[liquid];
      // shelf
      c.fillStyle = "#0f2c60"; c.fillRect(0, 92, 400, 6);
      // tank
      c.fillStyle = L.color; c.fillRect(TANK.x, surface, TANK.w, TANK.y + TANK.h - surface);
      c.strokeStyle = C.chalk; c.lineWidth = 3;
      c.beginPath(); c.moveTo(TANK.x, TANK.y); c.lineTo(TANK.x, TANK.y + TANK.h); c.lineTo(TANK.x + TANK.w, TANK.y + TANK.h); c.lineTo(TANK.x + TANK.w, TANK.y); c.stroke();
      text(c, `${L.name} · density ${L.density}`, TANK.x + 8, TANK.y + TANK.h - 8, 11, C.chalk);
      for (const it of items) {
        c.fillStyle = it.color;
        if (it.name === "Apple") { c.beginPath(); c.arc(it.x, it.y + 2, it.w / 2 - 1, 0, 6.28); c.fill(); c.fillStyle = "#3c9a4a"; c.beginPath(); c.ellipse(it.x + 5, it.y - it.h / 2 + 1, 6, 3, -0.5, 0, 6.28); c.fill(); }
        else { rr(c, it.x - it.w / 2, it.y - it.h / 2, it.w, it.h, 5); c.fill(); }
        const inside = it.x > TANK.x && it.x < TANK.x + TANK.w && it.y > surface - it.h;
        text(c, inside ? `${it.name} ${it.density < L.density ? "floats" : "sinks"}` : it.name, it.x, it.y - it.h / 2 - 6, 10, inside ? (it.density < L.density ? C.green : C.red) : C.dim, "center");
        if (inside && it.y > surface) {
          c.strokeStyle = C.green; c.fillStyle = C.green; c.lineWidth = 2;
          c.beginPath(); c.moveTo(it.x + it.w / 2 + 8, it.y + 12); c.lineTo(it.x + it.w / 2 + 8, it.y - 8); c.stroke();
        }
      }
      text(c, "Drag things from the shelf into the tank", 200, 22, 12, C.dim, "center");
      text(c, "Density: cork 0.24 · apple 0.8 · ice 0.92 · brick 1.9 · coin 8.9", 200, 310, 10, C.dim, "center", 600);
    },
    down(x, y) { grab = items.find((it) => Math.abs(it.x - x) < it.w / 2 + 12 && Math.abs(it.y - y) < it.h / 2 + 12) ?? null; if (grab) grab.held = true; },
    move(x, y) { if (grab) { grab.x = clamp(x, 20, 380); grab.y = clamp(y, 20, TANK.y + TANK.h - grab.h / 2); grab.vy = 0; } },
    up() { if (grab) { grab.held = false; grab.placed = true; } grab = null; },
    readout() { return `${LIQUIDS[liquid].name}: things lighter than ${LIQUIDS[liquid].density} float`; },
    solved() { return solvedFlag; },
  };
  return exp;
}
