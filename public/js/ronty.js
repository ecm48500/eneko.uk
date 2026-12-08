// Rönty, the helper: a speech bubble with options, eyes that follow the pointer, a blink, a wave.
// Drag him anywhere on the desktop; a click (without moving) opens his menu.
import { $, clamp, isPhone } from "./dom.js";
import { open } from "./windows.js";

const ronty = $("#rt");
const bubble = $("#bub");
const buddy = $("#buddy");
const desk = $("#desk");
const tipsShown = new Set();

export function wave() {
  ronty.classList.remove("wave");
  void ronty.offsetWidth; // reflow, so the animation restarts
  ronty.classList.add("wave");
}

// say("text", [["option", onClick], ...])
export function say(text, options = []) {
  wave();
  $("#bt").textContent = text;
  $("#bo").replaceChildren(...options.map(([label, onclick]) =>
    Object.assign(document.createElement("button"), { textContent: label, onclick })));
  bubble.hidden = false;
  placeBubble();
}

// the bubble opens toward the roomier side, so it never leaves the screen
function placeBubble() {
  const r = ronty.getBoundingClientRect();
  buddy.classList.toggle("below", r.top < 220);
  buddy.classList.toggle("left", r.left + r.width / 2 < desk.clientWidth / 2);
}

// a tip that shows only the first time
export function tipOnce(key, text) {
  if (tipsShown.has(key)) return;
  tipsShown.add(key);
  say(text);
}

export function menu() {
  say("Hi, I'm Rönty. It looks like you're trying to find out who Eneko is.", [
    ["Show me the scan", () => {
      open("w-pacs");
      say("This is a PACS viewer, where radiologists read images. Drag on the image to change brightness and contrast, or pick Lung from the presets. Something is hiding in there.");
    }],
    ["Write an email to Eneko", () => {
      open("w-mail");
      if (isPhone()) bubble.hidden = true;
      else say("Type here and press Send. It goes straight to Eneko's inbox.");
    }],
    ["Just looking", () => { bubble.hidden = true; }],
  ]);
}

// drag to move; a press that barely moves counts as a click
let moved = false;
ronty.addEventListener("pointerdown", (e) => {
  if (e.button) return;
  const startX = e.clientX - buddy.offsetLeft;
  const startY = e.clientY - buddy.offsetTop;
  const from = [e.clientX, e.clientY];
  moved = false;
  const move = (e) => {
    if (!moved && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 5) return;
    moved = true;
    moveTo(e.clientX - startX, e.clientY - startY);
  };
  const stop = () => {
    ronty.removeEventListener("pointermove", move);
    ronty.removeEventListener("pointerup", stop);
  };
  ronty.setPointerCapture(e.pointerId);
  ronty.addEventListener("pointermove", move);
  ronty.addEventListener("pointerup", stop);
});

function moveTo(x, y) {
  Object.assign(buddy.style, {
    left: clamp(x, 0, desk.clientWidth - buddy.offsetWidth) + "px",
    top: clamp(y, 0, desk.clientHeight - buddy.offsetHeight) + "px",
    right: "auto",
    bottom: "auto",
  });
  placeBubble();
}
addEventListener("resize", () => { if (buddy.style.left) moveTo(buddy.offsetLeft, buddy.offsetTop); });

ronty.onclick = () => {
  if (moved) return;
  if (bubble.hidden) menu();
  else bubble.hidden = true;
};
$("#bub .cl").onclick = () => { bubble.hidden = true; };

// the eyes ease toward the pointer wherever it is
const eye = { x: 0, y: 0, targetX: 0, targetY: 0, frame: 0 };

function look(e) {
  const r = ronty.getBoundingClientRect();
  const dx = e.clientX - (r.left + r.width / 2);
  const dy = e.clientY - (r.top + r.height * .34);
  const distance = Math.hypot(dx, dy) || 1;
  const reach = Math.min(1, distance / 220); // far away = eyes fully to the side
  eye.targetX = dx / distance * reach;
  eye.targetY = dy / distance * reach;
  eye.frame ||= requestAnimationFrame(moveEyes);
}

function moveEyes() {
  eye.x += (eye.targetX - eye.x) * .25;
  eye.y += (eye.targetY - eye.y) * .25;
  const t = `translate(${(eye.x * 3.2).toFixed(2)} ${(eye.y * 3.6).toFixed(2)})`;
  $("#p1").setAttribute("transform", t);
  $("#p2").setAttribute("transform", t);
  const stillMoving = Math.abs(eye.targetX - eye.x) + Math.abs(eye.targetY - eye.y) > .01;
  eye.frame = stillMoving ? requestAnimationFrame(moveEyes) : 0;
}

addEventListener("pointermove", look, { passive: true, capture: true });
addEventListener("pointerdown", look, { passive: true, capture: true });
setInterval(() => {
  ronty.classList.add("blink");
  setTimeout(() => ronty.classList.remove("blink"), 140);
}, 4200);
