// XP windows: open, minimise, maximise, close, drag, and the taskbar buttons.
// Each window is a <section class="win"> in index.html. Opening one fires an "open" event on it.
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
  raise(w);
  w.dispatchEvent(new Event("open", { bubbles: true }));
}

export function hide(w, how = "close") { // how: "close" or "minimize"
  if (how === "close") w.hidden = true;
  else w.classList.add("minimized");
  const next = topWindow();
  if (next) raise(next);
  else renderTaskbar();
}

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

// move a window by its title bar (not on phones, not when maximised)
function drag(e, w, titleBar) {
  if (e.button || e.target.closest("button") || isPhone() || w.classList.contains("maximized")) return;
  const box = w.getBoundingClientRect();
  const area = desk.getBoundingClientRect();
  const dx = e.clientX - box.left;
  const dy = e.clientY - box.top;
  const move = (e) => {
    w.style.left = clamp(e.clientX - dx - area.left, 80 - box.width, area.width - 80) + "px";
    w.style.top = clamp(e.clientY - dy - area.top, 0, area.height - 28) + "px";
  };
  const stop = () => {
    titleBar.removeEventListener("pointermove", move);
    titleBar.removeEventListener("pointerup", stop);
  };
  titleBar.setPointerCapture(e.pointerId);
  titleBar.addEventListener("pointermove", move);
  titleBar.addEventListener("pointerup", stop);
}
