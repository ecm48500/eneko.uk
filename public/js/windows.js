// XP windows: open, minimise, maximise, close, drag, and the taskbar buttons.
// Each window is a <section class="win"> in index.html. Opening one fires an "open" event on it.
// Like a real screen, the desktop's edges are hard limits: windows always stay fully on it.
import { $, $$, clamp, isPhone } from "./dom.js";

const wins = $$(".win");
const desk = $("#desk");
let z = 20;

const topWindow = () => wins
  .filter((w) => !w.hidden && !w.classList.contains("minimized"))
  .sort((a, b) => b.style.zIndex - a.style.zIndex)[0];

function raise(w) {
  w.style.zIndex = ++z;
  for (const other of wins) other.classList.toggle("off", other !== w);
  renderTaskbar();
}

export function open(id) {
  const w = $("#" + id);
  w.hidden = false;
  w.classList.remove("minimized");
  w.dispatchEvent(new Event("open", { bubbles: true })); // first, so the app can fill itself in
  if (!w.dataset.placed) place(w);
  fit(w);
  raise(w);
}

export function hide(w, how = "close") { // how: "close" or "minimize"
  if (how === "close") w.hidden = true;
  else w.classList.add("minimized");
  const next = topWindow();
  if (next) raise(next);
  else renderTaskbar();
}

// first opening: CSS gives each window its spot; on a phone it starts as a sheet below the icons
function place(w) {
  w.dataset.placed = "1";
  if (!isPhone()) return;
  Object.assign(w.style, { left: "6px", width: desk.clientWidth - 12 + "px" });
  const height = Math.min(w.offsetHeight, desk.clientHeight - 150); // short windows keep their own height
  Object.assign(w.style, { height: height + "px", top: desk.clientHeight - height - 6 + "px" });
}

// keep a window fully on the desktop: shrink it if the screen is smaller, then pull it inside
function fit(w) {
  const width = Math.min(w.offsetWidth, desk.clientWidth);
  const height = Math.min(w.offsetHeight, desk.clientHeight);
  if (width < w.offsetWidth) w.style.width = width + "px";
  if (height < w.offsetHeight) w.style.height = height + "px";
  w.style.left = clamp(w.offsetLeft, 0, desk.clientWidth - width) + "px";
  w.style.top = clamp(w.offsetTop, 0, desk.clientHeight - height) + "px";
}
addEventListener("resize", () => wins.filter((w) => !w.hidden).forEach(fit));

function renderTaskbar() {
  const active = topWindow();
  $("#tasks").replaceChildren(...wins.filter((w) => !w.hidden).map((w) => {
    const b = document.createElement("button");
    b.className = w === active ? "on" : "";
    b.append(w.querySelector(".tb svg").cloneNode(true), w.getAttribute("aria-label"));
    b.onclick = () => {
      if (w === topWindow()) return hide(w, "minimize");
      w.classList.remove("minimized");
      raise(w);
    };
    return b;
  }));
}

for (const w of wins) {
  const titleBar = w.querySelector(".tb");
  w.addEventListener("pointerdown", () => { if (w !== topWindow()) raise(w); }, true);
  titleBar.querySelector(".min").onclick = () => hide(w, "minimize");
  titleBar.querySelector(".max").onclick = () => w.classList.toggle("maximized");
  titleBar.querySelector(".close").onclick = () => hide(w, "close");
  titleBar.ondblclick = (e) => { if (!e.target.closest("button")) w.classList.toggle("maximized"); };
  titleBar.addEventListener("pointerdown", (e) => drag(e, w, titleBar));
}

// move a window by its title bar, mouse or finger (not when maximised)
function drag(e, w, titleBar) {
  if (e.button || e.target.closest("button") || w.classList.contains("maximized")) return;
  const dx = e.clientX - w.offsetLeft;
  const dy = e.clientY - w.offsetTop;
  const move = (e) => {
    w.style.left = clamp(e.clientX - dx, 0, desk.clientWidth - w.offsetWidth) + "px";
    w.style.top = clamp(e.clientY - dy, 0, desk.clientHeight - w.offsetHeight) + "px";
  };
  const stop = () => {
    titleBar.removeEventListener("pointermove", move);
    titleBar.removeEventListener("pointerup", stop);
  };
  titleBar.setPointerCapture(e.pointerId);
  titleBar.addEventListener("pointermove", move);
  titleBar.addEventListener("pointerup", stop);
}
