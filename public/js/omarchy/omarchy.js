// The Linux side: a homage to Omarchy (DHH's Arch + Hyprland setup); not affiliated.
// A keyboard-first tiling desktop. Loaded only when someone leaves Windows behind.
// SUPER is ⌃⌥ on a Mac (plain ⌥ belongs to tiling managers like AeroSpace) and Alt elsewhere.
import { THEMES } from "./themes.js";
import { APPS, esc } from "./apps.js";
import { chime } from "../sounds.js";

const MAC = /Mac|iPhone|iPad/.test(navigator.platform);
const SUPER = MAC ? "⌃⌥" : "Alt";
const GAP = 8;
const narrow = () => matchMedia("(max-width:700px)").matches;

let root, bar, tiles, menuBox;
let onExit = () => {};
let theme = localStorage.getItem("om-theme") || "tokyo-night";
let ws = 1; // current workspace, 1-5
let fullscreen = false;
let nextId = 1;
const wins = new Map(); // id -> window {id, ws, app, el, body, setTitle, focusInput, onClose}
const order = { 1: [], 2: [], 3: [], 4: [], 5: [] }; // window ids per workspace, in tiling order
const focused = { 1: null, 2: null, 3: null, 4: null, 5: null };

// what apps.js may use
const os = {
  SUPER,
  get theme() { return theme; },
  open: (app) => openWin(app),
  close: (w) => closeWin(w.id),
  menu: (kind) => menu(kind),
  setTheme: (name) => setTheme(name),
};

/* ---------- start and exit ---------- */
export async function start(exit) {
  onExit = exit;
  if (root) { // second visit: just show it again
    root.hidden = false;
    chime("on");
    if (!order[ws].length) openWin("term");
    else layout();
    return;
  }
  await loadCss("/css/omarchy.css");
  root = document.createElement("div");
  root.id = "om";
  root.innerHTML = `<div class="ombar"><div class="l"></div><div class="clk"></div><div class="r"></div></div><div class="tiles"></div>
    <div class="menu" hidden><input aria-label="search" autocomplete="off" spellcheck="false"><ul></ul></div>`;
  document.body.append(root);
  bar = root.querySelector(".ombar");
  tiles = root.querySelector(".tiles");
  menuBox = root.querySelector(".menu");
  setTheme(theme, false);

  bar.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (b?.dataset.ws) goToWorkspace(+b.dataset.ws);
    else if (b) menu(b.dataset.m);
  });
  menuBox.querySelector("input").addEventListener("input", () => { picker.sel = 0; drawMenu(); });
  menuBox.addEventListener("click", (e) => { const li = e.target.closest("li"); if (li) pick(+li.dataset.i); });
  root.addEventListener("pointerdown", (e) => { if (picker && !e.target.closest(".menu")) closeMenu(true); });
  addEventListener("keydown", onKey, true);
  addEventListener("resize", () => !root.hidden && layout());
  clock();
  setInterval(clock, 15000);

  installLog(() => {
    chime("on");
    openWin("term");
    openWin("about");
    focus(order[ws][0]);
  });
}

function exit() {
  for (const id of [...wins.keys()]) closeWin(id);
  chime("off");
  setTimeout(() => {
    root.hidden = true;
    onExit();
  }, 600);
}

const loadCss = (href) => new Promise((resolve) => {
  const css = Object.assign(document.createElement("link"), { rel: "stylesheet", href, onload: resolve, onerror: resolve });
  document.head.append(css);
});

// a fake pacman log while "installing"
function installLog(done) {
  const log = document.createElement("div");
  log.className = "boot";
  root.append(log);
  const LINES = [":: Synchronizing package databases...", " core is up to date", " extra is up to date",
    ":: Removing windows-xp (2001–2008)", ":: Keeping macos (for the memories)", "resolving dependencies...",
    "(1/6) installing hyprland", "(2/6) installing waybar", "(3/6) installing walker", "(4/6) installing alacritty",
    "(5/6) installing neovim", "(6/6) installing eneko-dotfiles", `:: theme ${theme}`, ":: exec Hyprland"];
  let i = 0;
  const next = () => {
    if (i === LINES.length) return setTimeout(() => { log.remove(); done(); }, 90);
    const line = LINES[i++];
    const ok = /installing|theme|exec/.test(line) ? ' <span class="ok">ok</span>' : "";
    log.insertAdjacentHTML("beforeend", `<div>${esc(line)}${ok}</div>`);
    setTimeout(next, 14 + Math.random() * 22);
  };
  next();
}

/* ---------- themes: colours become CSS variables on #om ---------- */
function setTheme(name, save = true) {
  const t = THEMES[name];
  if (!t) return false;
  for (const k of ["bg", "fg", "ac", "pu", "gr", "re", "ye", "dim", "b2"]) root.style.setProperty("--" + k, t[k]);
  t.wp.forEach((c, i) => root.style.setProperty(`--wp${i + 1}`, c));
  if (save) {
    theme = name;
    localStorage.setItem("om-theme", name);
    renderBar();
  }
  return true;
}

/* ---------- tiling window manager (dwindle: each new window splits the last one in half) ---------- */
function layout() {
  const ids = order[ws];
  const active = focused[ws];
  for (const w of wins.values()) w.el.classList.toggle("hide", w.ws !== ws);
  let x = GAP;
  let y = GAP;
  let width = tiles.clientWidth - 2 * GAP;
  let height = tiles.clientHeight - 2 * GAP;
  if ((fullscreen || narrow()) && active != null) { // one window fills the screen
    for (const id of ids) wins.get(id).el.classList.toggle("hide", id !== active);
    place(wins.get(active), x, y, width, height);
  } else {
    ids.forEach((id, i) => {
      const w = wins.get(id);
      if (i === ids.length - 1) return place(w, x, y, width, height);
      if (width >= height) { // split side by side
        const half = (width - GAP) / 2;
        place(w, x, y, half, height);
        x += half + GAP;
        width -= half + GAP;
      } else { // split top and bottom
        const half = (height - GAP) / 2;
        place(w, x, y, width, half);
        y += half + GAP;
        height -= half + GAP;
      }
    });
  }
  for (const w of wins.values()) w.el.classList.toggle("on", w.id === active);
  renderBar();
}

function place(w, x, y, width, height) {
  Object.assign(w.el.style, { left: x + "px", top: y + "px", width: width + "px", height: height + "px" });
}

function openWin(app) {
  const el = document.createElement("section");
  el.className = "win";
  el.innerHTML = `<div class="wt"></div><div class="wb" tabindex="-1"></div>`;
  tiles.append(el);
  const w = { id: nextId++, ws, app, el, body: el.querySelector(".wb"), setTitle: (t) => { el.querySelector(".wt").textContent = t; } };
  wins.set(w.id, w);
  // new windows go right after the focused one
  const after = focused[ws];
  order[ws].splice(after != null ? order[ws].indexOf(after) + 1 : order[ws].length, 0, w.id);
  el.addEventListener("pointerdown", () => focus(w.id));
  APPS[app](w, os);
  focus(w.id);
}

function closeWin(id) {
  const w = wins.get(id);
  if (!w) return;
  w.onClose?.();
  w.el.remove();
  wins.delete(id);
  const list = order[w.ws];
  const i = list.indexOf(id);
  list.splice(i, 1);
  if (focused[w.ws] === id) focused[w.ws] = list[Math.max(0, i - 1)] ?? null;
  fullscreen = false;
  layout();
  const next = wins.get(focused[ws]);
  next?.focusInput?.();
}

function focus(id) {
  const w = wins.get(id);
  if (!w) return;
  focused[w.ws] = id;
  ws = w.ws;
  layout();
  if (w.focusInput) w.focusInput();
  else w.body.focus({ preventScroll: true });
}

// focus the nearest window in a direction
function moveFocus(direction) {
  const current = wins.get(focused[ws]);
  if (!current) return;
  const center = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const [cx, cy] = center(current.el);
  let best = null;
  let bestDistance = Infinity;
  for (const id of order[ws]) {
    const [x, y] = center(wins.get(id).el);
    const dx = x - cx;
    const dy = y - cy;
    const inDirection = { left: dx < -5, right: dx > 5, up: dy < -5, down: dy > 5 }[direction];
    if (inDirection && Math.hypot(dx, dy) < bestDistance) {
      best = id;
      bestDistance = Math.hypot(dx, dy);
    }
  }
  if (best != null) focus(best);
}

function goToWorkspace(n) {
  ws = n;
  fullscreen = false;
  layout();
  if (focused[ws] != null) focus(focused[ws]);
}

function moveToWorkspace(n) {
  const id = focused[ws];
  if (id == null || n === ws) return;
  order[ws].splice(order[ws].indexOf(id), 1);
  focused[ws] = order[ws][0] ?? null;
  wins.get(id).ws = n;
  order[n].push(id);
  focused[n] = id;
  layout();
  toast(`moved to workspace ${n}`);
}

/* ---------- top bar ---------- */
function renderBar() {
  if (!bar) return;
  bar.querySelector(".l").innerHTML = [1, 2, 3, 4, 5]
    .map((n) => `<button data-ws="${n}" class="${n === ws ? "on" : order[n].length ? "has" : ""}">${n}</button>`).join("");
  bar.querySelector(".r").innerHTML = `<span class="hint">${SUPER}+Space apps · ${SUPER}+K keys</span>`
    + `<button data-m="apps">apps</button><button data-m="themes">${theme}</button><button data-m="power" aria-label="power">⏻</button>`;
}

function clock() {
  bar.querySelector(".clk").textContent = new Date().toLocaleString([], { weekday: "long", hour: "2-digit", minute: "2-digit" });
}

function toast(text) {
  const el = Object.assign(document.createElement("div"), { className: "toast", textContent: text });
  root.append(el);
  setTimeout(() => el.remove(), 2200);
}

/* ---------- launcher menus: apps, themes, power. Type to filter, ↑↓ to choose, Enter to run ---------- */
let picker = null; // { kind, items, sel, themeBefore } while a menu is open

const fuzzy = (query, text) => {
  let i = 0;
  for (const ch of text.toLowerCase()) if (ch === query[i]) i++;
  return i === query.length;
};

function menuItems(kind) {
  const web = (url) => () => window.open(url, "_blank", "noopener");
  if (kind === "themes") return Object.keys(THEMES).map((name) => ({ icon: name === theme ? "●" : " ", name, swatch: THEMES[name], run: () => { setTheme(name); toast(`theme → ${name}`); } }));
  if (kind === "power") return [{ icon: "⏻", name: "Back to Windows XP", run: exit }];
  return [
    { icon: ">", name: "Terminal", key: `${SUPER}+Enter`, run: () => openWin("term") },
    { icon: "#", name: "About Eneko", key: `${SUPER}+A`, run: () => openWin("about") },
    { icon: "@", name: "Mail Eneko", key: `${SUPER}+M`, run: () => openWin("mail") },
    { icon: "λ", name: "Linux (real kernel, unkernel)", run: () => openWin("linux") },
    { icon: "◐", name: "Theme…", key: `${SUPER}+T`, run: () => setTimeout(() => menu("themes")) },
    { icon: "?", name: "Keybindings", key: `${SUPER}+K`, run: () => openWin("keys") },
    { icon: "↗", name: "bidaiesim.com", run: web("https://bidaiesim.com") },
    { icon: "↗", name: "LinkedIn", run: web("https://www.linkedin.com/in/eneko-cornejo-merodio-336529231/") },
    { icon: "↗", name: "Paper: landmark matching on X-rays", run: web("https://truhnlab.github.io/RadiographLandmarkMatching/") },
    { icon: "⏻", name: "Back to Windows XP", key: `${SUPER}+Esc`, run: exit },
  ];
}

function menu(kind) {
  const items = menuItems(kind);
  picker = { kind, items, sel: kind === "themes" ? items.findIndex((x) => x.name === theme) : 0, themeBefore: theme };
  const input = menuBox.querySelector("input");
  input.value = "";
  input.placeholder = { themes: "pick a theme (↑↓ previews, Enter applies, Esc reverts)", power: "power" }[kind] || "search apps…";
  menuBox.hidden = false;
  drawMenu();
  input.focus();
}

function visibleItems() {
  const query = menuBox.querySelector("input").value.trim().toLowerCase();
  return picker.items.filter((x) => !query || fuzzy(query, x.name));
}

function drawMenu() {
  const list = visibleItems();
  picker.sel = Math.min(picker.sel, Math.max(0, list.length - 1));
  menuBox.querySelector("ul").innerHTML = list.map((x, i) => {
    const right = x.swatch
      ? `<span class="sw">${["bg", "ac", "pu", "gr", "re", "ye"].map((k) => `<i style="background:${x.swatch[k]}"></i>`).join("")}</span>`
      : `<span class="k">${esc(x.key || "")}</span>`;
    return `<li data-i="${i}" class="${i === picker.sel ? "sel" : ""}"><span class="i">${esc(x.icon)}</span><span>${esc(x.name)}</span>${right}</li>`;
  }).join("");
  if (picker.kind === "themes" && list[picker.sel]) setTheme(list[picker.sel].name, false); // live preview
  menuBox.querySelector("li.sel")?.scrollIntoView({ block: "nearest" });
}

function closeMenu(revertTheme) {
  if (!picker) return;
  if (revertTheme && picker.kind === "themes") setTheme(picker.themeBefore, false);
  menuBox.hidden = true;
  picker = null;
  wins.get(focused[ws])?.focusInput?.();
}

function pick(i) {
  const item = visibleItems()[i];
  if (!item) return;
  menuBox.hidden = true;
  picker = null;
  item.run();
}

/* ---------- keyboard ---------- */
function onKey(e) {
  if (root.hidden) return;
  if (picker) {
    const count = Math.max(1, visibleItems().length);
    if (e.key === "Escape") closeMenu(true);
    else if (e.key === "ArrowDown" || (e.ctrlKey && e.key === "n")) picker.sel = (picker.sel + 1) % count;
    else if (e.key === "ArrowUp" || (e.ctrlKey && e.key === "p")) picker.sel = (picker.sel - 1 + count) % count;
    else if (e.key === "Enter") pick(picker.sel);
    else return; // typing goes to the search field
    e.preventDefault();
    if (picker) drawMenu();
    return;
  }
  const superKey = MAC ? e.ctrlKey && e.altKey : e.altKey && !e.ctrlKey;
  if (!superKey) return;
  const workspace = /^Digit([1-5])$/.exec(e.code);
  const ACTIONS = {
    Space: () => menu("apps"),
    Enter: () => openWin("term"),
    KeyW: () => closeWin(focused[ws]),
    KeyF: () => { fullscreen = !fullscreen; layout(); },
    KeyT: () => menu("themes"),
    KeyK: () => openWin("keys"),
    KeyA: () => openWin("about"),
    KeyM: () => openWin("mail"),
    Escape: () => menu("power"),
    ArrowLeft: () => moveFocus("left"), KeyH: () => moveFocus("left"),
    ArrowRight: () => moveFocus("right"), KeyL: () => moveFocus("right"),
    ArrowUp: () => moveFocus("up"),
    ArrowDown: () => moveFocus("down"), KeyJ: () => moveFocus("down"),
  };
  const action = workspace
    ? () => (e.shiftKey ? moveToWorkspace(+workspace[1]) : goToWorkspace(+workspace[1]))
    : ACTIONS[e.code];
  if (!action) return;
  e.preventDefault();
  action();
}
