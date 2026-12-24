import { WW, WH, type Experiment, type Control } from "./exp/types";
import { gravity } from "./exp/gravity";
import { friction } from "./exp/friction";
import { lever } from "./exp/lever";
import { float } from "./exp/float";
import { pressure } from "./exp/pressure";
import { circuit } from "./exp/circuit";
import { resistance } from "./exp/resistance";
import { magnets } from "./exp/magnets";
import { store } from "./store";
import { sfx, unlockAudio, isMuted, setMuted } from "./sound";

// Guess first, then try it. Each experiment starts with a prediction.
type Predict = { q: string; options: string[]; answer: number };
const PREDICT: Record<string, Predict> = {
  gravity: { q: "A hammer and a feather are dropped together with no air at all. Which lands first?", options: ["The hammer", "The feather", "They land together"], answer: 2 },
  friction: { q: "Which surface lets a toy car roll the furthest?", options: ["Carpet", "Wood", "Ice"], answer: 2 },
  lever: { q: "A 4 kg weight sits 3 steps from the middle of a seesaw. Where does a 2 kg weight balance it?", options: ["3 steps", "6 steps", "8 steps"], answer: 1 },
  float: { q: "Does an ice cube float in cooking oil?", options: ["Yes, ice always floats", "No, it sinks"], answer: 1 },
  pressure: { q: "A bottle of water has three holes. Which one squirts out fastest?", options: ["The top hole", "The middle hole", "The bottom hole"], answer: 2 },
  circuit: { q: "Add a second bulb in series with the first. What happens to the first bulb?", options: ["It gets brighter", "It gets dimmer", "It stays the same"], answer: 1 },
  resistance: { q: "Make a wire twice as long. What happens to the bulb?", options: ["It gets brighter", "It gets dimmer", "Nothing changes"], answer: 1 },
  magnets: { q: "Which of these does a magnet pick up?", options: ["A coin", "Kitchen foil", "A steel paperclip"], answer: 2 },
};

const MAKERS = [gravity, friction, lever, float, pressure, circuit, resistance, magnets];
const meta = MAKERS.map((m) => m());

type Progress = { done: boolean; guessed: boolean | null; bestTime: number | null };
let progress: Record<string, Progress> = store.get("progress", {});
const prog = (id: string): Progress => (progress[id] ??= { done: false, guessed: null, bestTime: null });
const save = () => store.set("progress", progress);

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const screens = { home: $("home"), predict: $("predict"), lab: $("lab"), learn: $("learn") };
function show(name: keyof typeof screens) {
  for (const [k, el] of Object.entries(screens)) el.hidden = k !== name;
}

// ---------- Home ----------
function renderHome() {
  const grid = $("cards");
  grid.innerHTML = "";
  meta.forEach((e, i) => {
    const p = prog(e.id);
    const b = document.createElement("button");
    b.type = "button";
    b.className = "card" + (p.done ? " done" : "");
    b.innerHTML = `<span class="card-emoji" aria-hidden="true">${e.emoji}</span><span class="card-title">${e.title}</span><span class="card-topic">${e.topic}</span><span class="card-badge">${p.done ? "★ Solved" : "Try it"}</span>`;
    b.addEventListener("click", () => { unlockAudio(); sfx.click(); openPredict(i); });
    grid.appendChild(b);
  });
  const n = meta.filter((e) => prog(e.id).done).length;
  $("home-progress").textContent = `${n} of ${meta.length} experiments solved`;
  ($("home-bar") as HTMLElement).style.width = `${(n / meta.length) * 100}%`;
}

// ---------- Predict ----------
let current = 0;
let guess = -1;
function openPredict(i: number) {
  current = i;
  guess = -1;
  const e = meta[i];
  const p = PREDICT[e.id];
  $("p-emoji").textContent = e.emoji;
  $("p-title").textContent = e.title;
  $("p-q").textContent = p.q;
  const opts = $("p-options");
  opts.innerHTML = "";
  p.options.forEach((o, k) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "option";
    b.textContent = o;
    b.addEventListener("click", () => {
      guess = k;
      sfx.click();
      for (const el of opts.children) el.classList.remove("picked");
      b.classList.add("picked");
      ($("p-go") as HTMLButtonElement).disabled = false;
    });
    opts.appendChild(b);
  });
  ($("p-go") as HTMLButtonElement).disabled = true;
  show("predict");
}

// ---------- Lab ----------
const cv = $("cv") as HTMLCanvasElement;
const g = cv.getContext("2d")!;
let exp: Experiment = meta[0];
let paused = false;
let solvedAt = 0;
let elapsed = 0;

function openLab() {
  exp = MAKERS[current]();
  exp.reset();
  paused = false;
  solvedAt = 0;
  elapsed = 0;
  $("l-title").textContent = `${exp.emoji} ${exp.title}`;
  $("l-intro").textContent = exp.intro;
  $("l-goal").textContent = exp.goal;
  $("pause").hidden = true;
  buildControls(exp.controls);
  show("lab");
  resize();
}

function buildControls(list: Control[]) {
  const box = $("controls");
  box.innerHTML = "";
  for (const c of list) {
    if (c.kind === "slider") {
      const wrap = document.createElement("label");
      wrap.className = "ctl slider";
      const out = document.createElement("span");
      out.className = "val";
      out.textContent = c.fmt(c.value);
      const input = document.createElement("input");
      input.type = "range";
      input.min = String(c.min); input.max = String(c.max); input.step = String(c.step); input.value = String(c.value);
      input.addEventListener("input", () => { const v = Number(input.value); out.textContent = c.fmt(v); exp.set(c.id, v); });
      const name = document.createElement("span");
      name.className = "name";
      name.textContent = c.label;
      wrap.append(name, out, input);
      box.appendChild(wrap);
    } else if (c.kind === "choice") {
      const wrap = document.createElement("div");
      wrap.className = "ctl choice";
      wrap.setAttribute("role", "radiogroup");
      wrap.setAttribute("aria-label", c.label);
      const name = document.createElement("span");
      name.className = "name";
      name.textContent = c.label;
      const row = document.createElement("div");
      row.className = "seg";
      for (const [label, v] of c.options) {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = label;
        b.setAttribute("role", "radio");
        b.setAttribute("aria-checked", String(v === c.value));
        b.addEventListener("click", () => {
          sfx.click();
          for (const el of row.children) el.setAttribute("aria-checked", "false");
          b.setAttribute("aria-checked", "true");
          exp.set(c.id, v);
        });
        row.appendChild(b);
      }
      wrap.append(name, row);
      box.appendChild(wrap);
    } else {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "ctl btn" + (c.primary ? " primary" : "");
      b.textContent = c.label;
      b.addEventListener("click", () => { sfx.click(); exp.press?.(c.id); });
      box.appendChild(b);
    }
  }
}

let scale = 1, offX = 0, offY = 0;
function resize() {
  const r = cv.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.max(1, Math.round(r.width * dpr));
  cv.height = Math.max(1, Math.round(r.height * dpr));
  scale = Math.min(cv.width / WW, cv.height / WH);
  offX = (cv.width - WW * scale) / 2;
  offY = (cv.height - WH * scale) / 2;
}
window.addEventListener("resize", resize);
new ResizeObserver(resize).observe(cv);

function toWorld(ev: PointerEvent) {
  const r = cv.getBoundingClientRect();
  const dpr = cv.width / r.width;
  return { x: ((ev.clientX - r.left) * dpr - offX) / scale, y: ((ev.clientY - r.top) * dpr - offY) / scale };
}
cv.addEventListener("pointerdown", (ev) => {
  if (paused) return;
  unlockAudio();
  cv.setPointerCapture(ev.pointerId);
  const p = toWorld(ev);
  exp.down?.(p.x, p.y);
  ev.preventDefault();
});
cv.addEventListener("pointermove", (ev) => { if (!paused) { const p = toWorld(ev); exp.move?.(p.x, p.y); } });
const release = () => exp.up?.();
cv.addEventListener("pointerup", release);
cv.addEventListener("pointercancel", release);

let last = performance.now();
function frame(now: number) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (!screens.lab.hidden) {
    if (!paused) {
      exp.step(dt);
      elapsed += dt;
      if (!solvedAt && exp.solved()) { solvedAt = now; sfx.solved(); $("l-goal").classList.add("met"); }
      if (solvedAt && now - solvedAt > 1400) openLearn();
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = "#163a7a";
    g.fillRect(0, 0, cv.width, cv.height);
    g.setTransform(scale, 0, 0, scale, offX, offY);
    // graph paper
    g.strokeStyle = "rgba(255,255,255,0.06)";
    g.lineWidth = 1 / scale;
    g.beginPath();
    for (let x = 0; x <= WW; x += 20) { g.moveTo(x, 0); g.lineTo(x, WH); }
    for (let y = 0; y <= WH; y += 20) { g.moveTo(0, y); g.lineTo(WW, y); }
    g.stroke();
    exp.draw(g, now);
    $("l-readout").textContent = exp.readout();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function setPaused(p: boolean) {
  if (screens.lab.hidden) return;
  paused = p;
  $("pause").hidden = !p;
}
$("btn-pause").addEventListener("click", () => setPaused(!paused));
$("btn-resume").addEventListener("click", () => setPaused(false));
$("btn-restart").addEventListener("click", () => { setPaused(false); openLab(); });
$("btn-quit").addEventListener("click", () => { setPaused(false); renderHome(); show("home"); });
$("btn-back").addEventListener("click", () => { renderHome(); show("home"); });
window.addEventListener("blur", () => setPaused(true));
document.addEventListener("visibilitychange", () => { if (document.hidden) setPaused(true); });
window.addEventListener("keydown", (ev) => {
  if ((ev.key === "p" || ev.key === "P" || ev.key === "Escape") && !screens.lab.hidden) { setPaused(!paused); ev.preventDefault(); }
});

// ---------- Learn (end of experiment summary) ----------
function openLearn() {
  const e = exp;
  const p = prog(e.id);
  const pr = PREDICT[e.id];
  const right = guess === pr.answer;
  const first = !p.done;
  p.done = true;
  if (p.guessed === null) p.guessed = right;
  p.bestTime = p.bestTime === null ? elapsed : Math.min(p.bestTime, elapsed);
  save();
  $("s-emoji").textContent = e.emoji;
  $("s-title").textContent = e.learn.title;
  $("s-guess").className = "guess " + (right ? "right" : "wrong");
  $("s-guess").textContent = guess < 0 ? "" : right ? `You guessed right: ${pr.options[pr.answer]}.` : `You guessed "${pr.options[guess]}". The answer is: ${pr.options[pr.answer]}.`;
  $("s-body").innerHTML = e.learn.body.map((t) => `<p>${t}</p>`).join("");
  $("s-words").innerHTML = e.learn.words.map(([w, d]) => `<li><b>${w}</b> ${d}</li>`).join("");
  const m = Math.floor(elapsed / 60), s = Math.round(elapsed % 60);
  $("s-time").textContent = `Solved in ${m ? `${m} min ` : ""}${s} s${first ? " · new ★" : ""}`;
  const allDone = meta.every((x) => prog(x.id).done);
  const next = meta.findIndex((x, k) => k > current && !prog(x.id).done);
  const nextIdx = next >= 0 ? next : meta.findIndex((x) => !prog(x.id).done);
  const nb = $("btn-next") as HTMLButtonElement;
  nb.textContent = allDone ? "See all experiments" : `Next: ${meta[nextIdx].emoji} ${meta[nextIdx].title}`;
  nb.onclick = () => { sfx.click(); if (allDone) { renderHome(); show("home"); } else openPredict(nextIdx); };
  $("s-all").hidden = !allDone;
  show("learn");
  sfx.right();
}
$("btn-again").addEventListener("click", () => { sfx.click(); openLab(); });
$("btn-home").addEventListener("click", () => { renderHome(); show("home"); });

$("p-go").addEventListener("click", () => {
  unlockAudio();
  const pr = PREDICT[meta[current].id];
  if (guess === pr.answer) sfx.right(); else sfx.click();
  openLab();
});
$("p-back").addEventListener("click", () => { renderHome(); show("home"); });

// ---------- Mute + reset ----------
const muteBtns = document.querySelectorAll<HTMLButtonElement>(".mute");
const paintMute = () => muteBtns.forEach((b) => { b.textContent = isMuted() ? "🔇" : "🔊"; b.setAttribute("aria-label", isMuted() ? "Sound off" : "Sound on"); });
muteBtns.forEach((b) => b.addEventListener("click", () => { unlockAudio(); setMuted(!isMuted()); paintMute(); }));
paintMute();
$("btn-wipe").addEventListener("click", () => {
  const b = $("btn-wipe");
  if (b.dataset.sure) { progress = {}; save(); renderHome(); b.textContent = "Start over"; delete b.dataset.sure; }
  else { b.dataset.sure = "1"; b.textContent = "Tap again to wipe your stars"; }
});

renderHome();
show("home");

declare global { interface Window { __game: unknown } }
window.__game = {
  get exp() { return exp; },
  get screen() { return Object.entries(screens).find(([, el]) => !el.hidden)?.[0]; },
  get paused() { return paused; },
  open(i: number) { current = i; guess = PREDICT[meta[i].id].answer; openLab(); },
};
