// The PACS viewer: a radiology image viewer, with the CV as the image.
// Window/level is done with CSS filters: wider window = less contrast, higher level = darker.
import { $, clamp } from "./dom.js";
import { say, tipOnce } from "./ronty.js";

const PRESETS = [[400, 40, "SOFT TISSUE"], [1500, -600, "LUNG"], [2000, 500, "BONE"], [80, 40, "BRAIN"]];
const MM_PER_PX = .2646; // one CSS pixel at 96 dpi
const stage = $("#stage");
const viewport = $(".vp");
const calipers = $("#cal");
let width = 400;
let level = 40;
let inverted = false;
let tool = "wl"; // "wl" window/level or "ms" measure
let drag = null;
let handFound = false;

export function draw(name = "CUSTOM") {
  $("#w").textContent = width;
  $("#l").textContent = level;
  $("#pn").textContent = name;
  $("#txt").style.filter = `contrast(${(400 / width).toFixed(2)}) brightness(${Math.max(.15, 1 + (40 - level) / 1000).toFixed(2)})`;
  viewport.style.filter = inverted ? "invert(1)" : "";
  // the 1896 hand shows through as the window widens or the level drops
  const reveal = clamp((width - 400) / 1600 + (40 - level) / 1400, 0, .55);
  $("#hand").style.opacity = (.035 + reveal).toFixed(3);
  if (reveal > .3 && !handFound) {
    handFound = true;
    setTimeout(() => say("You found it: Röntgen's X-ray of Albert von Kölliker's hand, January 1896. One of the first ever taken."), 400);
  }
}

function preset(i) {
  [width, level] = PRESETS[i];
  $("#t-pre").value = i;
  draw(PRESETS[i][2]);
}

function setTool(t) {
  tool = t;
  $("#t-wl").setAttribute("aria-pressed", t === "wl");
  $("#t-ms").setAttribute("aria-pressed", t === "ms");
  stage.classList.toggle("ms", t === "ms");
  stage.style.touchAction = t === "ms" ? "none" : "";
  status(t === "ms" ? "Measure: drag to draw a distance" : "Window/level: drag to change brightness and contrast");
}

function setInverted(on) {
  inverted = on;
  $("#t-inv").setAttribute("aria-pressed", String(on));
  draw($("#pn").textContent);
}

function reset() {
  preset(0);
  setInverted(false);
  setTool("wl");
  calipers.innerHTML = "";
  status("Ready");
}

export function status(text) { $("#st").textContent = text; }

$("#t-wl").onclick = () => setTool("wl");
$("#t-ms").onclick = () => setTool(tool === "ms" ? "wl" : "ms");
$("#t-inv").onclick = () => setInverted(!inverted);
$("#t-rs").onclick = reset;
$("#t-pre").onchange = (e) => {
  preset(+e.target.value);
  if (+e.target.value && !handFound) tipOnce("pre", "That's a window preset. Radiologists use them to look at lung, bone or brain in the same scan.");
};
$("#w-pacs").addEventListener("open", () => stage.focus({ preventScroll: true }));

// dragging: window/level with a mouse, or measure (Measure tool, or shift-drag). On touch a drag scrolls.
stage.addEventListener("pointerdown", (e) => {
  if (e.button || e.target.closest("a,button")) return;
  const measuring = tool === "ms" || e.shiftKey;
  if (!measuring && e.pointerType !== "mouse") return;
  drag = { kind: measuring ? "ms" : "wl", x: e.clientX, y: e.clientY, width, level };
  if (measuring) calipers.innerHTML = "";
  stage.setPointerCapture(e.pointerId);
  e.preventDefault();
});

stage.addEventListener("pointermove", (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x;
  const dy = e.clientY - drag.y;
  if (drag.kind === "ms") return drawCaliper(drag.x, drag.y, e.clientX, e.clientY, Math.hypot(dx, dy) * MM_PER_PX);
  width = clamp(Math.round(drag.width + dx * 3), 10, 3000);
  level = clamp(Math.round(drag.level + dy * 3), -1000, 1000);
  $("#t-pre").value = "";
  draw();
});

stage.addEventListener("pointerup", () => {
  if (drag?.kind === "wl") tipOnce("wl", "That's called windowing. Wider window, lower level… keep going.");
  if (drag?.kind === "ms") tipOnce("ms", "Measured. Radiologists do this all day.");
  drag = null;
});

function drawCaliper(x1, y1, x2, y2, mm) {
  const r = viewport.getBoundingClientRect();
  const [a, b, c, d] = [x1 - r.left, y1 - r.top, x2 - r.left, y2 - r.top];
  calipers.innerHTML = `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}"/>`
    + `<circle cx="${a}" cy="${b}" r="2.5"/><circle cx="${c}" cy="${d}" r="2.5"/>`
    + `<text x="${c + 10}" y="${d - 10}">${mm.toFixed(1)} mm</text>`;
}

// keys while the viewer has focus: 1-4 presets, i invert, m measure, w window/level, esc reset
stage.addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (["1", "2", "3", "4"].includes(k)) preset(+k - 1);
  else if (k === "i") setInverted(!inverted);
  else if (k === "m") setTool("ms");
  else if (k === "w") setTool("wl");
  else if (k === "escape") reset();
});

// "IM: 3/8": scrolling the page is scrolling through slices
export function slice() {
  const h = stage.clientHeight;
  const H = stage.scrollHeight;
  const total = Math.max(1, Math.ceil(H / h * 8));
  $("#n").textContent = total;
  $("#im").textContent = 1 + Math.round(stage.scrollTop / Math.max(1, H - h) * (total - 1));
}
stage.addEventListener("scroll", slice, { passive: true });
addEventListener("resize", slice);
$("#dt").textContent = new Date().toISOString().slice(0, 10).replaceAll("-", "");
