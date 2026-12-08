// The desktop around the windows: icons, start menu, and the Turn Off dialog.
import { $, $$, isPhone } from "./dom.js";
import { open } from "./windows.js";
import { chime } from "./sounds.js";
import { say } from "./ronty.js";

const desk = $("#desk");

// anything with data-open="w-…" opens that window
for (const b of $$("[data-open]:not(.ico)")) b.onclick = () => open(b.dataset.open);

/* ---------- icons: click selects, double-click opens, a tap opens on touch screens ---------- */
const isTap = (e) => e.pointerType === "touch" || isPhone() || e.detail === 0;
const icons = $$(".ico");
for (const icon of icons) {
  icon.addEventListener("click", (e) => {
    for (const other of icons) other.classList.toggle("sel", other === icon);
    if (icon.tagName === "A" && !isTap(e)) e.preventDefault();
    if (icon.dataset.open && isTap(e)) open(icon.dataset.open);
  });
  icon.addEventListener("dblclick", () => {
    if (icon.dataset.open) open(icon.dataset.open);
    else window.open(icon.href, "_blank", "noopener");
  });
}
desk.addEventListener("pointerdown", (e) => {
  if (e.target === desk || e.target.id === "icons") for (const icon of icons) icon.classList.remove("sel");
  if (!e.target.closest("#sm")) closeStart();
});

/* ---------- start menu ---------- */
const startMenu = $("#sm");
const startButton = $("#startb");
function closeStart() {
  startMenu.hidden = true;
  startButton.setAttribute("aria-expanded", "false");
}
startButton.onclick = (e) => {
  e.stopPropagation();
  startMenu.hidden = !startMenu.hidden;
  startButton.setAttribute("aria-expanded", String(!startMenu.hidden));
};
document.addEventListener("open", closeStart); // any window opening closes the menu

/* ---------- Turn Off Computer ---------- */
const dialog = $("#tod");
const OMARCHY = "/js/omarchy/omarchy.js";

$("#shut").onclick = () => {
  closeStart();
  desk.classList.add("gray");
  dialog.hidden = false;
  // fetch the Linux desktop now, so switching to it is instant
  document.head.append(Object.assign(document.createElement("link"), { rel: "modulepreload", href: OMARCHY }));
};
dialog.onclick = async (e) => {
  const choice = e.target.closest("button")?.dataset.k;
  if (!choice) return;
  dialog.hidden = true;
  desk.classList.remove("gray");
  if (choice === "standby") return ($("#sb").hidden = false);
  if (choice === "cancel") return;
  chime("off");
  if (choice === "off") setTimeout(() => { $("#off").hidden = false; }, 900);
  if (choice === "restart") setTimeout(() => boot("Welcome back."), 900);
  if (choice === "omarchy") (await import(OMARCHY)).start(() => boot("Welcome back to 2004."));
};
$("#sb").onclick = () => { $("#sb").hidden = true; };
$("#off").onclick = () => {
  $("#off").hidden = true;
  boot("Welcome back.");
};

function boot(greeting) {
  $("#boot").hidden = false;
  setTimeout(() => {
    $("#boot").hidden = true;
    chime("on");
    say(greeting);
  }, 1500);
}
