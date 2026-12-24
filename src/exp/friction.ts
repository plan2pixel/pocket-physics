import { C, ground, rr, text, clamp, type Experiment } from "./types";

// A toy car rolls down a ramp, then slides along the floor until friction stops it.
// 100 world units = 1 metre.
const GROUND = 270;
const BOTTOM_X = 150; // where the ramp meets the floor
const RAMP = 1.4; // ramp length in metres
const ZONE: [number, number] = [1.35, 1.75]; // parking box, metres from the bottom of the ramp
const WALL = 2.4;
const SURFACES: Record<number, { name: string; mu: number; color: string }> = {
  0: { name: "Ice", mu: 0.03, color: "#bfe9ff" },
  1: { name: "Wood", mu: 0.25, color: "#c98b4f" },
  2: { name: "Carpet", mu: 0.55, color: "#b55a8a" },
};

export function friction(): Experiment {
  let angle = 20;
  let surface = 1;
  let s = 0; // distance travelled, metres (0 = top of ramp)
  let v = 0;
  let state: "ready" | "rolling" | "stopped" | "stuck" | "crash" = "ready";
  let solvedFlag = false;
  let result = "";

  const rad = () => (angle * Math.PI) / 180;
  const pos = () => {
    if (s < RAMP) {
      const back = RAMP - s;
      return { x: BOTTOM_X - back * Math.cos(rad()) * 100, y: GROUND - back * Math.sin(rad()) * 100, rot: -rad() };
    }
    return { x: BOTTOM_X + (s - RAMP) * 100, y: GROUND, rot: 0 };
  };

  const exp: Experiment = {
    id: "friction",
    title: "Slippery Slope",
    emoji: "🚗",
    topic: "Friction · Year 5",
    intro: "Pick a surface and a slope, then let the car go. Rough surfaces grip the wheels and slow the car down.",
    goal: "Park the car inside the green box.",
    learn: {
      title: "Friction slows things down",
      body: [
        "Friction is a force between two surfaces rubbing together. It always pushes against the way something is moving.",
        "Ice is smooth, so there's hardly any friction and the car slides a long way. Carpet is rough and grips hard, so the car stops quickly. On a gentle slope it might not even start.",
        "A steeper slope lets gravity speed the car up more before it reaches the floor, so it travels further before friction stops it.",
      ],
      words: [["Friction", "a force that slows things when surfaces rub together"], ["Grip", "how much friction a surface gives"]],
    },
    controls: [
      { kind: "slider", id: "angle", label: "Slope", min: 10, max: 45, step: 1, value: 20, fmt: (v) => `${v}°` },
      { kind: "choice", id: "surface", label: "Surface", options: [["Ice", 0], ["Wood", 1], ["Carpet", 2]], value: 1 },
      { kind: "button", id: "go", label: "Let go!", primary: true },
    ],
    reset() { s = 0; v = 0; state = "ready"; result = ""; },
    set(id, val) { if (id === "angle") angle = val; if (id === "surface") surface = val; exp.reset(); },
    press(id) {
      if (id !== "go") return;
      exp.reset();
      const mu = SURFACES[surface].mu;
      if (Math.tan(rad()) <= mu * 1.25) { state = "stuck"; result = "Too much grip! The car won't start. Try a steeper slope."; return; }
      state = "rolling";
    },
    step(dt) {
      if (state !== "rolling") return;
      const mu = SURFACES[surface].mu;
      const g = 9.8;
      for (let k = 0; k < 4; k++) {
        const h = dt / 4;
        const a = s < RAMP ? g * (Math.sin(rad()) - mu * Math.cos(rad())) : -mu * g;
        v = Math.max(0, v + a * h);
        s += v * h;
        if (s >= RAMP && v <= 0) break;
      }
      if (s - RAMP >= WALL) { s = RAMP + WALL; v = 0; state = "crash"; result = "Bump! It slid all the way to the wall."; return; }
      if (s >= RAMP && v <= 0.001) {
        state = "stopped";
        const d = s - RAMP;
        if (d >= ZONE[0] && d <= ZONE[1]) { solvedFlag = true; result = `Parked! ${d.toFixed(2)} m from the ramp.`; }
        else result = d < ZONE[0] ? `Stopped short at ${d.toFixed(2)} m.` : `Went too far: ${d.toFixed(2)} m.`;
      }
    },
    draw(c) {
      const surf = SURFACES[surface];
      ground(c, GROUND);
      // floor surface strip
      c.fillStyle = surf.color; c.globalAlpha = 0.85;
      c.fillRect(BOTTOM_X, GROUND - 4, WALL * 100, 4);
      c.globalAlpha = 1;
      // parking box
      const z0 = BOTTOM_X + ZONE[0] * 100, z1 = BOTTOM_X + ZONE[1] * 100;
      c.fillStyle = "rgba(82,214,129,0.22)"; c.fillRect(z0, GROUND - 40, z1 - z0, 40);
      c.strokeStyle = C.green; c.setLineDash([5, 4]); c.lineWidth = 2; c.strokeRect(z0, GROUND - 40, z1 - z0, 40); c.setLineDash([]);
      text(c, "P", (z0 + z1) / 2, GROUND - 48, 14, C.green, "center", 900);
      // wall
      c.fillStyle = "#e04848"; rr(c, BOTTOM_X + WALL * 100, GROUND - 46, 10, 46, 3); c.fill();
      // ramp
      const topX = BOTTOM_X - RAMP * Math.cos(rad()) * 100, topY = GROUND - RAMP * Math.sin(rad()) * 100;
      c.fillStyle = "#2a5298";
      c.beginPath(); c.moveTo(topX, topY); c.lineTo(BOTTOM_X, GROUND); c.lineTo(topX, GROUND); c.closePath(); c.fill();
      c.strokeStyle = surf.color; c.lineWidth = 5;
      c.beginPath(); c.moveTo(topX, topY); c.lineTo(BOTTOM_X, GROUND); c.stroke();
      text(c, `${angle}°`, BOTTOM_X - 34, GROUND - 6, 12, C.chalk, "center");
      // ruler
      for (let m = 0; m <= WALL; m += 0.5) {
        const x = BOTTOM_X + m * 100;
        c.fillStyle = C.dim; c.fillRect(x - 0.5, GROUND + 4, 1, 6);
        text(c, `${m}m`, x, GROUND + 22, 9, C.dim, "center");
      }
      // car
      const p = pos();
      c.save(); c.translate(p.x, p.y); c.rotate(p.rot);
      c.fillStyle = C.orange; rr(c, -18, -20, 36, 14, 5); c.fill();
      c.fillStyle = "#ffd9b0"; rr(c, -9, -28, 18, 10, 4); c.fill();
      c.fillStyle = "#1b1b1b"; c.beginPath(); c.arc(-10, -5, 5, 0, 6.28); c.arc(10, -5, 5, 0, 6.28); c.fill();
      c.restore();
      text(c, `Speed ${v.toFixed(2)} m/s`, 392, 20, 13, C.chalk, "right");
      text(c, `Surface: ${surf.name}`, 392, 38, 12, surf.color, "right");
      if (result) {
        rr(c, 70, 70, 260, 34, 10); c.fillStyle = solvedFlag && state === "stopped" && result.startsWith("Parked") ? C.green : "rgba(255,255,255,0.95)"; c.fill();
        text(c, result, 200, 92, 12, result.startsWith("Parked") ? "#ffffff" : C.chalk, "center");
      }
    },
    down(x, y) { const p = pos(); if (state === "ready" && Math.hypot(x - p.x, y - p.y + 12) < 30) exp.press!("go"); },
    readout() { return `Friction: ${SURFACES[surface].name.toLowerCase()} (${SURFACES[surface].mu}) · Slope ${angle}°`; },
    solved() { return solvedFlag; },
  };
  void clamp;
  return exp;
}
