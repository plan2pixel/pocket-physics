// Every experiment is a small world 400 wide and 320 tall, drawn on a shared canvas.
export const WW = 400;
export const WH = 320;

export type Control =
  | { kind: "slider"; id: string; label: string; min: number; max: number; step: number; value: number; fmt: (v: number) => string }
  | { kind: "choice"; id: string; label: string; options: [string, number][]; value: number }
  | { kind: "button"; id: string; label: string; primary?: boolean };

export interface Experiment {
  id: string;
  title: string;
  emoji: string;
  topic: string; // e.g. "Forces · Year 5"
  intro: string; // what to try, shown above the canvas
  goal: string; // the challenge
  learn: { title: string; body: string[]; words: [string, string][] };
  controls: Control[];
  reset(): void;
  set(id: string, value: number): void;
  press?(id: string): void;
  step(dt: number): void;
  draw(g: CanvasRenderingContext2D, t: number): void;
  down?(x: number, y: number): void;
  move?(x: number, y: number): void;
  up?(): void;
  readout(): string;
  solved(): boolean;
}

// ---------- Drawing helpers ----------
export const C = {
  bg: "#fbfaf7",
  grid: "rgba(31,36,51,0.06)",
  chalk: "#1f2433",
  dim: "rgba(31,36,51,0.5)",
  orange: "#f26b1d",
  yellow: "#e8a800",
  red: "#e5484d",
  blue: "#1f8fd6",
  green: "#2fb36b",
  water: "rgba(31,143,214,0.28)",
};

export function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

export function arrow(g: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number, color: string, label?: string) {
  const len = Math.hypot(dx, dy);
  if (len < 3) return;
  const ux = dx / len, uy = dy / len;
  g.strokeStyle = color;
  g.fillStyle = color;
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x + dx - ux * 7, y + dy - uy * 7);
  g.stroke();
  g.beginPath();
  g.moveTo(x + dx, y + dy);
  g.lineTo(x + dx - ux * 10 - uy * 6, y + dy - uy * 10 + ux * 6);
  g.lineTo(x + dx - ux * 10 + uy * 6, y + dy - uy * 10 - ux * 6);
  g.closePath();
  g.fill();
  if (label) text(g, label, x + dx + ux * 12 + (uy !== 0 ? 0 : 0), y + dy + uy * 12 + 4, 11, color, "center");
}

export function text(g: CanvasRenderingContext2D, s: string, x: number, y: number, size = 12, color = C.chalk, align: CanvasTextAlign = "left", weight = 700) {
  g.font = `${weight} ${size}px ui-rounded, "Avenir Next", "Segoe UI", system-ui, sans-serif`;
  g.textAlign = align;
  g.fillStyle = color;
  g.fillText(s, x, y);
}

export function ground(g: CanvasRenderingContext2D, y: number) {
  g.fillStyle = "#ece8de";
  g.fillRect(0, y, WW, WH - y);
  g.strokeStyle = C.chalk;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(0, y);
  g.lineTo(WW, y);
  g.stroke();
  g.strokeStyle = C.dim;
  g.lineWidth = 1;
  for (let x = -10; x < WW; x += 14) { g.beginPath(); g.moveTo(x, y + 12); g.lineTo(x + 10, y + 2); g.stroke(); }
}

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
