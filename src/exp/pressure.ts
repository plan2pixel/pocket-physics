import { C, rr, text, clamp, type Experiment } from "./types";

// A tall water tank with three holes. Deeper holes squirt further.
const T = { x: 40, w: 90, top: 34, bottom: 180 };
const HOLES = [0.25, 0.55, 0.85]; // as a fraction of the tank height from the top
type Drop = { x: number; y: number; vx: number; vy: number; life: number };

export function pressure(): Experiment {
  let level = 1; // how full, 0 to 1
  let open = [false, false, false];
  let drops: Drop[] = [];
  let cupX = 300;
  let filled = 0;
  let tap = false;
  let solvedFlag = false;
  let drag = false;
  const surfaceY = () => T.bottom - (T.bottom - T.top) * level;
  const holeY = (i: number) => T.top + (T.bottom - T.top) * HOLES[i];
  const depth = (i: number) => Math.max(0, holeY(i) - surfaceY());

  const exp: Experiment = {
    id: "pressure",
    title: "Squirt Tank",
    emoji: "💦",
    topic: "Pressure in liquids · Year 8",
    intro: "Tap the holes to open them. Watch which jet goes furthest. Use the tap to keep the tank full.",
    goal: "Fill the bucket. Drag it where a jet lands and keep the water coming.",
    learn: {
      title: "Deeper water pushes harder",
      body: [
        "Water has weight. The deeper you go, the more water is sitting on top, pushing down. So pressure gets bigger with depth.",
        "That's why the bottom jet shoots out fastest and the top one is the weakest. As the tank empties, every jet gets weaker.",
        "Dams are built much thicker at the bottom for the same reason, and divers feel the pressure on their ears as they swim deeper.",
      ],
      words: [["Pressure", "how hard something pushes on an area"], ["Depth", "how far below the surface something is"]],
    },
    controls: [
      { kind: "button", id: "tap", label: "Tap on / off", primary: true },
      { kind: "button", id: "refill", label: "Refill" },
      { kind: "button", id: "close", label: "Close holes" },
    ],
    reset() { level = 1; open = [false, false, false]; drops = []; filled = 0; tap = false; },
    set() {},
    press(id) {
      if (id === "tap") tap = !tap;
      if (id === "refill") level = 1;
      if (id === "close") open = [false, false, false];
    },
    step(dt) {
      const out = open.reduce((s, o, i) => s + (o ? Math.sqrt(depth(i) / 146) : 0), 0);
      level = clamp(level - out * 0.05 * dt + (tap ? 0.12 * dt : 0), 0, 1);
      for (let i = 0; i < 3; i++) {
        if (!open[i] || depth(i) < 1) continue;
        const speed = Math.sqrt(2 * 9.8 * (depth(i) / 100)) * 100; // Torricelli, px/s
        for (let k = 0; k < 2; k++) drops.push({ x: T.x + T.w, y: holeY(i) + (Math.random() - 0.5) * 3, vx: speed * (0.97 + Math.random() * 0.06), vy: 0, life: 3 });
      }
      for (const d of drops) {
        d.vy += 980 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.life -= dt;
        if (d.y > 252 && d.y < 270 && Math.abs(d.x - cupX) < 24 && d.vy > 0) { d.life = 0; filled = Math.min(1, filled + 0.0025); }
        if (d.y > 290) d.life = 0;
      }
      drops = drops.filter((d) => d.life > 0).slice(-600);
      if (filled >= 1) solvedFlag = true;
    },
    draw(c) {
      c.fillStyle = "#ece8de"; c.fillRect(0, 290, 400, 30);
      c.strokeStyle = C.chalk; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 290); c.lineTo(400, 290); c.stroke();
      // stand
      c.fillStyle = "#2a5298"; c.fillRect(T.x + 14, T.bottom, 12, 110); c.fillRect(T.x + T.w - 26, T.bottom, 12, 110); c.fillRect(T.x + 6, T.bottom, T.w - 12, 8);
      // water
      const s = surfaceY();
      const grd = c.createLinearGradient(0, s, 0, T.bottom);
      grd.addColorStop(0, "rgba(76,201,240,0.35)"); grd.addColorStop(1, "rgba(30,110,220,0.8)");
      c.fillStyle = grd; c.fillRect(T.x, s, T.w, T.bottom - s);
      c.strokeStyle = C.chalk; c.lineWidth = 3;
      c.beginPath(); c.moveTo(T.x, T.top); c.lineTo(T.x, T.bottom); c.lineTo(T.x + T.w, T.bottom); c.lineTo(T.x + T.w, T.top); c.stroke();
      // tap
      c.fillStyle = tap ? C.green : C.dim; rr(c, T.x + 20, T.top - 22, 50, 10, 4); c.fill();
      text(c, tap ? "tap ON" : "tap off", T.x + 45, T.top - 28, 10, tap ? C.green : C.dim, "center");
      if (tap) { c.fillStyle = "rgba(76,201,240,0.7)"; c.fillRect(T.x + 42, T.top - 12, 5, s - T.top + 12); }
      // holes + pressure bars
      for (let i = 0; i < 3; i++) {
        const y = holeY(i);
        c.fillStyle = open[i] ? "#ddd8cc" : C.yellow;
        c.beginPath(); c.arc(T.x + T.w, y, 7, 0, 6.28); c.fill();
        c.strokeStyle = C.chalk; c.lineWidth = 2; c.stroke();
        const p = depth(i) / 146;
        c.fillStyle = C.red; rr(c, 6, y - 4, Math.max(2, p * 28), 8, 3); c.fill();
        text(c, open[i] ? "" : "tap", T.x + T.w + 12, y + 4, 9, C.dim);
      }
      text(c, "pressure", 6, T.top + 2, 9, C.red);
      // drops
      c.fillStyle = "rgba(120,210,255,0.85)";
      for (const d of drops) c.fillRect(d.x - 1.5, d.y - 1.5, 3, 3);
      // bucket
      c.fillStyle = "#ffffff";
      c.beginPath(); c.moveTo(cupX - 24, 252); c.lineTo(cupX + 24, 252); c.lineTo(cupX + 18, 290); c.lineTo(cupX - 18, 290); c.closePath(); c.fill();
      c.fillStyle = "rgba(40,130,230,0.9)";
      const fh = 36 * filled;
      c.fillRect(cupX - 18 - (1 - (fh / 38)) * 0, 290 - fh, 36, fh);
      c.strokeStyle = C.chalk; c.lineWidth = 1.5; c.strokeRect(cupX - 26, 248, 52, 44);
      text(c, `${Math.round(filled * 100)}%`, cupX, 244, 12, C.yellow, "center");
      text(c, "↔ drag", cupX, 306, 10, C.dim, "center");
    },
    down(x, y) {
      for (let i = 0; i < 3; i++) if (Math.hypot(x - (T.x + T.w), y - holeY(i)) < 20) { open[i] = !open[i]; return; }
      if (Math.abs(x - cupX) < 34 && y > 230) drag = true;
      if (Math.abs(x - (T.x + 45)) < 34 && Math.abs(y - (T.top - 18)) < 20) tap = !tap;
    },
    move(x) { if (drag) cupX = clamp(x, 170, 375); },
    up() { drag = false; },
    readout() { return `Water level ${Math.round(level * 100)}% · bucket ${Math.round(filled * 100)}%`; },
    solved() { return solvedFlag; },
  };
  return exp;
}
