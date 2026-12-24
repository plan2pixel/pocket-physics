import { C, rr, text, type Experiment } from "./types";

// A battery, a switch and up to three bulbs, wired in series or in parallel.
// Bulbs are 3 ohm each. Brightness is power in each bulb compared with one bulb on its own.

export function circuit(): Experiment {
  let cells = 1; // 1.5 V each
  let bulbs = 1;
  let parallel = 0;
  let on = false;
  let broken = -1; // a bulb that's been unscrewed
  const seen = new Set<string>();
  let solvedFlag = false;

  const calc = () => {
    const V = cells * 1.5, R = 3;
    const working = bulbs - (broken >= 0 && broken < bulbs ? 1 : 0);
    if (!on) return { I: 0, each: Array(bulbs).fill(0) as number[] };
    if (parallel) {
      const each = Array.from({ length: bulbs }, (_, i) => (i === broken ? 0 : V / R));
      return { I: (V / R) * working, each };
    }
    if (broken >= 0 && broken < bulbs) return { I: 0, each: Array(bulbs).fill(0) as number[] };
    const I = V / (R * bulbs);
    return { I, each: Array(bulbs).fill(I) as number[] };
  };
  const bright = (i: number) => { const p = i * i * 3; return Math.min(1.6, p / 0.75); }; // 1 = one bulb on one cell

  const bulbPos = (k: number) => parallel ? { x: 300, y: 70 + k * 80 } : { x: 130 + k * 85, y: 60 };

  const exp: Experiment = {
    id: "circuit",
    title: "Light It Up",
    emoji: "💡",
    topic: "Electricity and circuits · Year 4 and Year 6",
    intro: "Flip the switch. Add bulbs and batteries, and try series and parallel. Tap a bulb to unscrew it.",
    goal: "Make three bulbs glow as brightly as one bulb on its own, with only one battery.",
    learn: {
      title: "Current needs a complete loop",
      body: [
        "Electricity only flows around a complete circuit. Open the switch, or unscrew a bulb in a series circuit, and the loop breaks, so everything goes out.",
        "In series, the bulbs share the battery's push, so each extra bulb makes them all dimmer. More batteries give a bigger push and brighter bulbs.",
        "In parallel, every bulb gets its own loop back to the battery. Each one glows fully, and unscrewing one leaves the others lit. That's how the lights in your house are wired.",
      ],
      words: [["Circuit", "a complete loop that electricity can flow around"], ["Series / parallel", "bulbs in one loop / bulbs each on their own branch"]],
    },
    controls: [
      { kind: "choice", id: "parallel", label: "Wiring", options: [["Series", 0], ["Parallel", 1]], value: 0 },
      { kind: "slider", id: "bulbs", label: "Bulbs", min: 1, max: 3, step: 1, value: 1, fmt: (v) => String(v) },
      { kind: "slider", id: "cells", label: "Batteries", min: 1, max: 3, step: 1, value: 1, fmt: (v) => `${v} (${(v * 1.5).toFixed(1)} V)` },
      { kind: "button", id: "switch", label: "Switch on / off", primary: true },
    ],
    reset() { on = false; broken = -1; },
    set(id, v) { if (id === "bulbs") bulbs = v; if (id === "cells") cells = v; if (id === "parallel") parallel = v; broken = -1; },
    press(id) { if (id === "switch") on = !on; },
    step() {
      const r = calc();
      if (on) seen.add(`${parallel}${bulbs}${cells}${broken}`);
      if (on && bulbs === 3 && cells === 1 && broken < 0 && r.each.every((i) => Math.abs(bright(i) - 1) < 0.05)) solvedFlag = true;
    },
    draw(c, t) {
      const r = calc();
      c.strokeStyle = r.I > 0 ? C.yellow : C.chalk; c.lineWidth = 4; c.lineJoin = "round";
      // battery on the left, switch at the bottom
      const BX = 40, BY = 170;
      c.beginPath();
      if (parallel) {
        c.moveTo(BX, BY - 40); c.lineTo(BX, 40); c.lineTo(240, 40);
        for (let k = 0; k < bulbs; k++) { const p = bulbPos(k); c.moveTo(240, 40); c.lineTo(240, p.y); c.lineTo(p.x - 14, p.y); c.moveTo(p.x + 14, p.y); c.lineTo(360, p.y); c.lineTo(360, 280); }
        c.moveTo(240, 40); c.lineTo(240, bulbPos(bulbs - 1).y);
        c.moveTo(360, bulbPos(0).y); c.lineTo(360, 280); c.lineTo(250, 280);
      } else {
        c.moveTo(BX, BY - 40); c.lineTo(BX, 60);
        for (let k = 0; k < bulbs; k++) { const p = bulbPos(k); c.lineTo(p.x - 14, 60); c.moveTo(p.x + 14, 60); }
        c.lineTo(360, 60); c.lineTo(360, 280); c.lineTo(250, 280);
      }
      c.moveTo(190, 280); c.lineTo(BX, 280); c.lineTo(BX, BY + 40);
      c.stroke();
      // flowing charge dots
      if (r.I > 0) {
        c.fillStyle = C.yellow;
        const speed = 40 + r.I * 60;
        const path = parallel ? [[40, 130], [40, 40], [240, 40], [240, bulbPos(0).y], [360, bulbPos(0).y], [360, 280], [40, 280], [40, 210]] : [[40, 130], [40, 60], [360, 60], [360, 280], [40, 280], [40, 210]];
        let total = 0; const segs: number[] = [];
        for (let k = 1; k < path.length; k++) { const d = Math.hypot(path[k][0] - path[k - 1][0], path[k][1] - path[k - 1][1]); segs.push(d); total += d; }
        for (let n = 0; n < 14; n++) {
          let d = ((t / 1000) * speed + (n * total) / 14) % total;
          for (let k = 0; k < segs.length; k++) { if (d <= segs[k]) { const f = d / segs[k]; const x = path[k][0] + (path[k + 1][0] - path[k][0]) * f, y = path[k][1] + (path[k + 1][1] - path[k][1]) * f; c.beginPath(); c.arc(x, y, 3, 0, 6.28); c.fill(); break; } d -= segs[k]; }
        }
      }
      // battery
      for (let k = 0; k < cells; k++) {
        const y = BY - 30 + k * 22 - (cells - 1) * 11;
        c.fillStyle = "#1b1b1b"; rr(c, BX - 16, y, 32, 20, 4); c.fill();
        c.fillStyle = C.orange; rr(c, BX - 16, y, 32, 8, 3); c.fill();
        text(c, "+", BX + 22, y + 9, 11, C.orange);
      }
      text(c, `${(cells * 1.5).toFixed(1)} V`, BX + 22, BY + 46, 12, C.chalk);
      // switch
      c.strokeStyle = C.chalk; c.lineWidth = 4;
      c.beginPath(); c.arc(190, 280, 5, 0, 6.28); c.moveTo(190, 280);
      c.lineTo(on ? 250 : 240, on ? 280 : 250); c.stroke();
      c.beginPath(); c.arc(250, 280, 5, 0, 6.28); c.stroke();
      text(c, on ? "switch ON" : "switch OFF", 220, 304, 11, on ? C.green : C.dim, "center");
      // bulbs
      for (let k = 0; k < bulbs; k++) {
        const p = bulbPos(k);
        const b = k === broken ? 0 : bright(r.each[k] ?? 0);
        if (b > 0) {
          const g = c.createRadialGradient(p.x, p.y, 2, p.x, p.y, 20 + b * 30);
          g.addColorStop(0, `rgba(255,230,120,${Math.min(1, b * 0.9)})`); g.addColorStop(1, "rgba(255,230,120,0)");
          c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, 20 + b * 30, 0, 6.28); c.fill();
        }
        c.fillStyle = k === broken ? "rgba(234,242,255,0.15)" : `rgb(${200 + b * 34},${200 + b * 30},${140 + b * 40})`;
        c.beginPath(); c.arc(p.x, p.y, 13, 0, 6.28); c.fill();
        c.strokeStyle = C.chalk; c.lineWidth = 2; c.stroke();
        text(c, k === broken ? "unscrewed" : b > 0 ? `${Math.round(b * 100)}%` : "off", p.x, p.y + (parallel ? 30 : 32), 10, b > 0 ? C.yellow : C.dim, "center");
      }
      text(c, `Current ${r.I.toFixed(2)} A`, 392, 20, 13, C.chalk, "right");
    },
    down(x, y) {
      for (let k = 0; k < bulbs; k++) { const p = bulbPos(k); if (Math.hypot(x - p.x, y - p.y) < 22) { broken = broken === k ? -1 : k; return; } }
      if (Math.hypot(x - 220, y - 270) < 36) on = !on;
    },
    readout() { const r = calc(); return `${parallel ? "Parallel" : "Series"} · ${bulbs} bulb${bulbs > 1 ? "s" : ""} · ${r.I.toFixed(2)} A`; },
    solved() { return solvedFlag; },
  };
  void seen;
  return exp;
}
