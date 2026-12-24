import { C, arrow, ground, rr, text, clamp, type Experiment } from "./types";

// Falling with and without air. 100 world units = 1 metre.
const GROUND = 288;
const TOP = 48;
type Obj = { name: string; emoji: string; mass: number; drag: number; x: number; y: number; v: number; landed: number | null; held: boolean };

const make = (): Obj[] => [
  { name: "feather", emoji: "🪶", mass: 0.005, drag: 0.012, x: 140, y: TOP, v: 0, landed: null, held: false },
  { name: "hammer", emoji: "🔨", mass: 1.2, drag: 0.004, x: 260, y: TOP, v: 0, landed: null, held: false },
];

function drawThing(c: CanvasRenderingContext2D, name: string, x: number, y: number) {
  c.save();
  c.translate(x, y);
  if (name === "feather") {
    c.rotate(-0.6);
    c.fillStyle = "#d9ccff";
    c.beginPath(); c.moveTo(0, -16); c.quadraticCurveTo(10, -4, 2, 14); c.quadraticCurveTo(-9, -2, 0, -16); c.fill(); c.strokeStyle = "#8c78e0"; c.lineWidth = 1; c.stroke();
    c.strokeStyle = "#6a55c8"; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(0, -14); c.quadraticCurveTo(1, 2, 2, 18); c.stroke();
  } else {
    c.fillStyle = "#c98b4f"; c.fillRect(-3, -8, 6, 24);
    c.fillStyle = "#9aa3ad"; c.fillRect(-13, -14, 26, 10);
    c.fillStyle = "#6b7480"; c.fillRect(-13, -14, 6, 10);
  }
  c.restore();
}

export function gravity(): Experiment {
  let objs = make();
  let air = 1;
  let g = 9.8;
  let running = false;
  let time = 0;
  let solvedFlag = false;
  let grab: Obj | null = null;
  let message = "";
  let fair = false; // true when both were dropped together with the Drop button

  const exp: Experiment = {
    id: "gravity",
    title: "Drop Zone",
    emoji: "🪶",
    topic: "Gravity and air resistance · Year 5",
    intro: "Press Drop, or drag either thing up and let go. Change the air and the planet and drop again.",
    goal: "Make the feather and the hammer hit the ground at the same moment.",
    learn: {
      title: "Gravity pulls everything the same",
      body: [
        "Gravity speeds up a feather and a hammer by exactly the same amount. What makes the feather slow is air resistance: air pushing up against it as it falls.",
        "A feather is very light for how much air it pushes against, so the air wins. A hammer is heavy and small, so the air hardly matters.",
        "Take the air away and they fall together. Astronaut David Scott tried this for real on the Moon in 1971. The hammer and feather landed at the same time.",
      ],
      words: [["Gravity", "the pull that makes things fall towards the ground"], ["Air resistance", "the push of air against something moving through it"]],
    },
    controls: [
      { kind: "slider", id: "air", label: "Air", min: 0, max: 1, step: 0.05, value: 1, fmt: (v) => (v === 0 ? "none (a vacuum)" : v === 1 ? "normal" : `${Math.round(v * 100)}%`) },
      { kind: "choice", id: "planet", label: "Planet", options: [["Earth", 9.8], ["Moon", 1.6], ["Jupiter", 24.8]], value: 9.8 },
      { kind: "button", id: "drop", label: "Drop!", primary: true },
    ],
    reset() { objs = make(); running = false; time = 0; message = ""; },
    set(id, v) { if (id === "air") air = v; if (id === "planet") g = v; exp.reset(); },
    press(id) {
      if (id !== "drop") return;
      objs = make();
      running = true;
      fair = true;
      time = 0;
      message = "";
    },
    step(dt) {
      if (!running) return;
      time += dt;
      for (const o of objs) {
        if (o.landed !== null || o.held) continue;
        const v = o.v;
        const a = g - (o.drag * air * v * Math.abs(v)) / o.mass * 4;
        o.v += a * dt;
        o.y += o.v * dt * 100;
        if (o.y >= GROUND - 14) { o.y = GROUND - 14; o.landed = time; o.v = 0; }
      }
      if (objs.every((o) => o.landed !== null) && fair) {
        running = false;
        fair = false;
        const [f, h] = objs;
        const gap = Math.abs((f.landed ?? 0) - (h.landed ?? 0));
        if (gap < 0.05) { solvedFlag = true; message = "Together!"; }
        else message = `The ${f.landed! > h.landed! ? "hammer" : "feather"} won by ${gap.toFixed(2)} s`;
      } else if (objs.every((o) => o.landed !== null)) running = false;
    },
    draw(c) {
      ground(c, GROUND);
      // the drop platform
      c.strokeStyle = C.dim; c.setLineDash([4, 4]); c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(80, TOP - 16); c.lineTo(320, TOP - 16); c.stroke(); c.setLineDash([]);
      text(c, "2.4 m drop", 84, TOP - 22, 10, C.dim);
      // air particles
      if (air > 0) {
        c.fillStyle = `rgba(234,242,255,${0.12 * air})`;
        for (let k = 0; k < 50 * air; k++) { const x = (Math.sin(k * 12.9898) * 43758.5453 % 1 + 1) % 1 * 400, y = 30 + ((Math.sin(k * 78.233) * 12345.678 % 1 + 1) % 1) * 250; c.beginPath(); c.arc(x, y, 1.6, 0, 6.28); c.fill(); }
      }
      for (const o of objs) {
        drawThing(c, o.name, o.x, o.y);
        // forces
        if (running && o.landed === null) {
          arrow(c, o.x + 22, o.y, 0, 26, C.red);
          const drag = clamp((o.drag * air * o.v * o.v) / o.mass * 4 / g, 0, 1) * 26;
          arrow(c, o.x - 22, o.y, 0, -drag, C.blue);
        }
        text(c, o.landed !== null ? `${o.landed.toFixed(2)} s` : o.name, o.x, GROUND + 22, 12, o.landed !== null ? C.yellow : C.dim, "center");
      }
      text(c, `⏱ ${time.toFixed(2)} s`, 392, 20, 14, C.chalk, "right");
      if (message) {
        rr(c, 120, 120, 160, 34, 10); c.fillStyle = solvedFlag && message === "Together!" ? C.green : "rgba(255,255,255,0.95)"; c.fill();
        text(c, message, 200, 142, 14, solvedFlag && message === "Together!" ? "#ffffff" : C.chalk, "center");
      }
      text(c, "↓ gravity", 392, 40, 10, C.red, "right");
      text(c, "↑ air resistance", 392, 54, 10, C.blue, "right");
    },
    down(x, y) {
      grab = objs.find((o) => Math.abs(o.x - x) < 28 && Math.abs(o.y - y) < 28) ?? null;
      if (grab) { grab.held = true; grab.v = 0; fair = false; message = ""; }
    },
    move(x, y) { if (grab) { grab.x = clamp(x, 40, 360); grab.y = clamp(y, TOP, GROUND - 14); } },
    up() {
      if (!grab) return;
      grab.held = false;
      grab.landed = null;
      grab.v = 0;
      running = true;
      time = 0;
      grab = null;
    },
    readout() { return `Gravity ${g} m/s² · Air ${air === 0 ? "none" : Math.round(air * 100) + "%"}`; },
    solved() { return solvedFlag; },
  };
  return exp;
}
