import { C, rr, text, clamp, type Experiment } from "./types";

// A bulb lit through a wire you can stretch. Resistance grows with length and shrinks with thickness.
const MATERIALS: Record<number, { name: string; rho: number; color: string }> = {
  0: { name: "Copper", rho: 1, color: "#e07a3f" },
  1: { name: "Iron", rho: 6, color: "#9aa3ad" },
  2: { name: "Nichrome", rho: 60, color: "#b8b2d8" },
  3: { name: "Pencil lead", rho: 200, color: "#4b4b55" },
};

export function resistance(): Experiment {
  let length = 0.5; // metres
  let thick = 1; // 1 to 3 (mm²)
  let mat = 2;
  let volts = 6;
  let drag = false;
  let solvedFlag = false;
  let hold = 0;
  const BULB_R = 6;
  const wireR = () => (MATERIALS[mat].rho * 0.1 * length) / thick;
  const current = () => volts / (BULB_R + wireR());
  const brightness = () => clamp((current() ** 2 * BULB_R) / 6, 0, 1.4);
  const TARGET: [number, number] = [0.45, 0.55];
  const endX = () => 70 + length * 280;

  const exp: Experiment = {
    id: "resistance",
    title: "Dimmer Wire",
    emoji: "〰️",
    topic: "Resistance and V = IR · Year 8 and Year 9",
    intro: "Drag the clip along the wire to make it longer or shorter. Try thicker wire and other materials.",
    goal: "Dim the bulb to exactly half brightness and hold it there.",
    learn: {
      title: "Resistance fights the current",
      body: [
        "Resistance is how hard it is for electricity to flow through something. More resistance means less current, so the bulb glows less.",
        "A longer wire has more resistance: the current has further to squeeze through. A thicker wire has less, like a wider pipe. Copper hardly resists at all, which is why it's used for wires. Nichrome and pencil lead resist a lot.",
        "Voltage, current and resistance are linked: V = I × R. Double the resistance and the current halves. A dimmer switch works this way.",
      ],
      words: [["Resistance (Ω)", "how much something opposes current, measured in ohms"], ["Current (A)", "how much electricity flows, measured in amps"]],
    },
    controls: [
      { kind: "choice", id: "mat", label: "Wire", options: [["Copper", 0], ["Iron", 1], ["Nichrome", 2], ["Pencil", 3]], value: 2 },
      { kind: "slider", id: "thick", label: "Thickness", min: 1, max: 3, step: 0.5, value: 1, fmt: (v) => `${v} mm²` },
      { kind: "slider", id: "volts", label: "Battery", min: 1.5, max: 9, step: 1.5, value: 6, fmt: (v) => `${v} V` },
    ],
    reset() { length = 0.5; },
    set(id, v) { if (id === "mat") mat = v; if (id === "thick") thick = v; if (id === "volts") volts = v; },
    step(dt) {
      const b = brightness();
      if (b >= TARGET[0] && b <= TARGET[1] && !drag) { hold += dt; if (hold > 1) solvedFlag = true; } else if (!drag) hold = 0;
    },
    draw(c) {
      const m = MATERIALS[mat];
      const b = brightness();
      // circuit
      c.strokeStyle = C.chalk; c.lineWidth = 3;
      c.beginPath(); c.moveTo(70, 170); c.lineTo(40, 170); c.lineTo(40, 270); c.lineTo(160, 270);
      c.moveTo(240, 270); c.lineTo(370, 270); c.lineTo(370, 90); c.lineTo(250, 90);
      c.moveTo(200, 90); c.lineTo(endX(), 90); c.lineTo(endX(), 150); c.stroke();
      // battery
      c.fillStyle = "#1b1b1b"; rr(c, 160, 258, 80, 24, 6); c.fill();
      c.fillStyle = C.orange; rr(c, 160, 258, 20, 24, 6); c.fill();
      text(c, `${volts} V`, 210, 275, 12, C.chalk, "center");
      // test wire laid on a ruler
      c.fillStyle = "#0f2c60"; rr(c, 60, 176, 300, 24, 4); c.fill();
      for (let k = 0; k <= 10; k++) { const x = 70 + k * 28; c.fillStyle = C.dim; c.fillRect(x, 192, 1, 8); if (k % 2 === 0) text(c, `${(k / 10).toFixed(1)}`, x, 214, 9, C.dim, "center"); }
      text(c, "m", 364, 214, 9, C.dim);
      c.strokeStyle = m.color; c.lineWidth = 2 + thick * 2.5; c.lineCap = "round";
      c.beginPath(); c.moveTo(70, 170); c.lineTo(345, 170); c.stroke();
      c.strokeStyle = "rgba(255,210,63,0.6)"; c.lineWidth = 2 + thick * 2.5;
      c.beginPath(); c.moveTo(70, 170); c.lineTo(endX(), 170); c.stroke();
      c.lineCap = "butt";
      // crocodile clip
      c.fillStyle = C.red; rr(c, endX() - 9, 146, 18, 30, 5); c.fill();
      text(c, "↔", endX(), 140, 14, C.chalk, "center");
      // bulb
      const bx = 225, by = 90;
      if (b > 0.02) {
        const g = c.createRadialGradient(bx, by, 2, bx, by, 20 + b * 50);
        g.addColorStop(0, `rgba(255,230,120,${Math.min(1, b)})`); g.addColorStop(1, "rgba(255,230,120,0)");
        c.fillStyle = g; c.beginPath(); c.arc(bx, by, 20 + b * 50, 0, 6.28); c.fill();
      }
      c.fillStyle = `rgb(${190 + b * 45},${190 + b * 40},${130 + b * 60})`; c.beginPath(); c.arc(bx, by, 16, 0, 6.28); c.fill();
      c.strokeStyle = C.chalk; c.lineWidth = 2; c.stroke();
      // brightness meter
      rr(c, 16, 18, 150, 14, 7); c.fillStyle = "rgba(255,255,255,0.12)"; c.fill();
      c.fillStyle = "rgba(82,214,129,0.45)"; c.fillRect(16 + TARGET[0] / 1.4 * 150, 18, (TARGET[1] - TARGET[0]) / 1.4 * 150, 14);
      rr(c, 16, 18, Math.max(6, (b / 1.4) * 150), 14, 7); c.fillStyle = C.yellow; c.fill();
      text(c, `Brightness ${Math.round(b * 100)}%`, 16, 48, 12, C.yellow);
      text(c, `R = ${wireR().toFixed(1)} Ω wire + 6 Ω bulb`, 392, 24, 12, C.chalk, "right");
      text(c, `I = V ÷ R = ${volts} ÷ ${(wireR() + BULB_R).toFixed(1)} = ${current().toFixed(2)} A`, 392, 44, 12, C.blue, "right");
      text(c, `${m.name} wire, ${length.toFixed(2)} m long`, 70, 236, 11, m.color);
    },
    down(x, y) { if (Math.abs(x - endX()) < 30 && y > 120 && y < 220) drag = true; },
    move(x) { if (drag) length = clamp((x - 70) / 280, 0.02, 0.98); },
    up() { drag = false; },
    readout() { return `Wire ${wireR().toFixed(1)} Ω · Current ${current().toFixed(2)} A`; },
    solved() { return solvedFlag; },
  };
  return exp;
}
