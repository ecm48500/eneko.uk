// eneko.uk — the Linux side. A homage to Omarchy (DHH's Arch + Hyprland setup); not affiliated.
// Keyboard first. SUPER is ⌃⌥ on a Mac (plain ⌥ belongs to AeroSpace and friends) and Alt elsewhere.
// Loaded only when someone leaves Windows behind.
(() => {
  const E = window.ENEKO || {};
  const MAC = /Mac|iPhone|iPad/.test(navigator.platform);
  const SUPER = MAC ? "⌃⌥" : "Alt"; // plain ⌥ is taken by tiling WMs like AeroSpace on macOS
  const THEMES = {
    "tokyo-night": { bg: "#1a1b26", fg: "#c0caf5", ac: "#7aa2f7", pu: "#bb9af7", gr: "#9ece6a", re: "#f7768e", ye: "#e0af68", dim: "#565f89", b2: "#2f334d", wp: ["#1a1b26", "#24283b", "#414868"] },
    catppuccin: { bg: "#1e1e2e", fg: "#cdd6f4", ac: "#89b4fa", pu: "#cba6f7", gr: "#a6e3a1", re: "#f38ba8", ye: "#f9e2af", dim: "#6c7086", b2: "#313244", wp: ["#1e1e2e", "#302d41", "#575268"] },
    gruvbox: { bg: "#282828", fg: "#ebdbb2", ac: "#d79921", pu: "#d3869b", gr: "#b8bb26", re: "#fb4934", ye: "#fabd2f", dim: "#928374", b2: "#3c3836", wp: ["#282828", "#32302f", "#504945"] },
    nord: { bg: "#2e3440", fg: "#eceff4", ac: "#88c0d0", pu: "#b48ead", gr: "#a3be8c", re: "#bf616a", ye: "#ebcb8b", dim: "#616e88", b2: "#3b4252", wp: ["#2e3440", "#3b4252", "#4c566a"] },
    "rose-pine": { bg: "#191724", fg: "#e0def4", ac: "#ebbcba", pu: "#c4a7e7", gr: "#9ccfd8", re: "#eb6f92", ye: "#f6c177", dim: "#6e6a86", b2: "#26233a", wp: ["#191724", "#1f1d2e", "#403d52"] },
    everforest: { bg: "#2d353b", fg: "#d3c6aa", ac: "#a7c080", pu: "#d699b6", gr: "#a7c080", re: "#e67e80", ye: "#dbbc7f", dim: "#859289", b2: "#3d484d", wp: ["#2d353b", "#343f44", "#475258"] },
    kanagawa: { bg: "#1f1f28", fg: "#dcd7ba", ac: "#7e9cd8", pu: "#957fb8", gr: "#98bb6c", re: "#e46876", ye: "#e6c384", dim: "#727169", b2: "#2a2a37", wp: ["#1f1f28", "#2a2a37", "#363646"] },
    "matte-black": { bg: "#121212", fg: "#bebebe", ac: "#e68e0d", pu: "#d35f5f", gr: "#8a9a5b", re: "#d35f5f", ye: "#ffc107", dim: "#5c5c5c", b2: "#262626", wp: ["#0e0e0e", "#161616", "#222222"] },
  };
  const LINKS = {
    bidaiesim: "https://bidaiesim.com",
    linkedin: "https://www.linkedin.com/in/eneko-cornejo-merodio-336529231/",
    lab: "https://www.ukaachen.de/en/kliniken-institute/klinik-fuer-diagnostische-und-interventionelle-radiologie/forschung/labor-fuer-kuenstliche-intelligenz-in-der-medizin/",
    paper: "https://truhnlab.github.io/RadiographLandmarkMatching/",
    urko: "https://github.com/burny48500",
  };

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const span = (cls, s) => `<span class="${cls}">${esc(s)}</span>`;
  const link = (href, s) => `<a href="${href}" target="_blank" rel="noopener">${esc(s)}</a>`;
  const narrow = () => matchMedia("(max-width:700px)").matches;

  let root, tilesEl, barEl, menuEl;
  let theme = localStorage.getItem("om-theme") || "tokyo-night";
  let ws = 1, nextId = 1;
  const wins = new Map(); // id -> {id, ws, app, el, title, onKey, onClose}
  const order = { 1: [], 2: [], 3: [], 4: [], 5: [] };
  const focused = { 1: null, 2: null, 3: null, 4: null, 5: null };
  let full = false;

  // ---------------------------------------------------------------- style
  function style() {
    const st = document.createElement("style");
    st.textContent = `
#om{position:fixed;inset:0;z-index:99995;color:var(--fg);font:13px/1.55 ui-monospace,"JetBrains Mono","SF Mono",Menlo,Consolas,monospace;
  background:radial-gradient(ellipse at 20% 0%,var(--wp2),transparent 60%),radial-gradient(ellipse at 90% 100%,var(--wp3),transparent 55%),var(--wp1);user-select:none;-webkit-user-select:none}
#om[hidden]{display:none}
#om *{box-sizing:border-box}
#om a{color:var(--ac);text-decoration:none}#om a:hover{text-decoration:underline}
#om .ombar{position:absolute;left:0;right:0;top:0;height:26px;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;padding:0 10px;font-size:12px;background:var(--bg)}
#om .ombar .l,#om .ombar .r{display:flex;gap:2px;align-items:center}#om .ombar .r{justify-content:flex-end;gap:12px}
#om .ombar button{background:none;border:0;color:var(--dim);font:inherit;cursor:pointer;padding:0 6px;line-height:26px}
#om .ombar button.on{color:var(--ac)}#om .ombar button.has{color:var(--fg)}#om .ombar button:hover{color:var(--ac)}
#om .ombar .hint{color:var(--dim)}
#om .tiles{position:absolute;left:0;right:0;top:26px;bottom:0}
#om .win{position:absolute;display:flex;flex-direction:column;background:var(--bg);border:2px solid var(--b2);overflow:hidden;transition:left .18s,top .18s,width .18s,height .18s,opacity .18s}
#om .win.on{border-color:var(--ac)}
#om .win.hide{display:none}
#om .wt{flex:none;padding:2px 10px;font-size:11px;color:var(--dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#om .wb{flex:1;min-height:0;overflow:auto;padding:8px 12px 10px;user-select:text;-webkit-user-select:text}
#om .wb:focus{outline:none}
#om pre{margin:0;white-space:pre-wrap;word-break:break-word;font:inherit}
#om .ln{display:flex;gap:.6ch}#om .ln input{flex:1;min-width:0;background:none;border:0;outline:0;color:var(--fg);font:inherit;caret-color:var(--ac);padding:0}
#om .g{color:var(--gr)}#om .b{color:var(--ac)}#om .p{color:var(--pu)}#om .r{color:var(--re)}#om .y{color:var(--ye)}#om .d{color:var(--dim)}
#om .doc{line-height:1.7;max-width:70ch}
#om .doc h1{font-size:14px;color:var(--ac);margin:4px 0 10px}#om .doc h1::before{content:"# ";color:var(--dim)}
#om .doc h2{font-size:13px;color:var(--pu);margin:16px 0 4px}#om .doc h2::before{content:"## ";color:var(--dim)}
#om .doc ul{list-style:none;margin:0;padding:0}#om .doc li{padding-left:2ch;text-indent:-2ch}#om .doc li::before{content:"- ";color:var(--ac)}
#om .form label{display:grid;grid-template-columns:9ch 1fr;gap:1ch;align-items:center;margin:3px 0}
#om .form label span{color:var(--dim)}
#om .form input,#om .form textarea{background:none;border:0;border-bottom:1px solid var(--b2);color:var(--fg);font:inherit;padding:2px 0;outline:0;width:100%}
#om .form input:focus,#om .form textarea:focus{border-color:var(--ac)}
#om .form textarea{border:1px solid var(--b2);min-height:9em;resize:vertical;margin-top:8px;padding:6px}
#om .keys{display:grid;grid-template-columns:auto 1fr;gap:2px 2ch}#om .keys kbd{font:inherit;color:var(--ac)}
#om .menu{position:absolute;left:50%;top:22%;transform:translateX(-50%);width:min(560px,92vw);background:var(--bg);border:2px solid var(--ac);box-shadow:0 20px 60px rgba(0,0,0,.5);z-index:5}
#om .menu[hidden]{display:none}
#om .menu input{width:100%;background:none;border:0;border-bottom:1px solid var(--b2);color:var(--fg);font:15px/1 inherit;font-family:inherit;padding:12px 14px;outline:0}
#om .menu ul{list-style:none;margin:0;padding:4px 0;max-height:46vh;overflow:auto}
#om .menu li{display:flex;gap:1.5ch;padding:5px 14px;cursor:pointer;align-items:baseline}
#om .menu li .k{margin-left:auto;color:var(--dim);font-size:11px}
#om .menu li .i{width:2ch;color:var(--dim)}
#om .menu li.sel{background:var(--b2)}#om .menu li.sel .i{color:var(--ac)}
#om .menu .sw{display:inline-flex;gap:2px;margin-left:auto}#om .menu .sw i{width:12px;height:12px;display:inline-block}
#om .vm{background:#000;color:#d0d0d0;padding:8px 10px}#om .vm .cur{background:var(--ac);color:#000}
#om .boot{position:absolute;inset:0;z-index:9;background:#0b0b0f;color:#c0caf5;font:12.5px/1.5 ui-monospace,Menlo,monospace;padding:18px;overflow:hidden}
#om .boot .ok{color:#9ece6a}
#om .toast{position:absolute;right:14px;top:36px;z-index:6;background:var(--bg);border:2px solid var(--ac);padding:8px 12px;max-width:340px;font-size:12px}
@media (max-width:700px){#om .ombar .hint,#om .ombar .clk{display:none}#om{font-size:12.5px}#om input,#om textarea,#om .ln input,#om .menu input,#om .form input,#om .form textarea{font-size:16px!important}}`;
    document.head.append(st);
  }

  function applyTheme(name, persist = true) {
    const t = THEMES[name];
    if (!t) return false;
    for (const k of ["bg", "fg", "ac", "pu", "gr", "re", "ye", "dim", "b2"]) root.style.setProperty("--" + k, t[k]);
    root.style.setProperty("--wp1", t.wp[0]); root.style.setProperty("--wp2", t.wp[1]); root.style.setProperty("--wp3", t.wp[2]);
    if (persist) { theme = name; localStorage.setItem("om-theme", name); renderBar(); }
    return true;
  }

  // ---------------------------------------------------------------- window manager (dwindle)
  function layout() {
    const W = tilesEl.clientWidth, H = tilesEl.clientHeight, G = 8;
    for (const w of wins.values()) w.el.classList.toggle("hide", w.ws !== ws);
    const ids = order[ws];
    const f = focused[ws];
    if ((full || narrow()) && f != null) {
      ids.forEach((id) => { const w = wins.get(id); w.el.classList.toggle("hide", id !== f); });
      place(wins.get(f), G, G, W - 2 * G, H - 2 * G);
    } else {
      let x = G, y = G, w = W - 2 * G, h = H - 2 * G;
      ids.forEach((id, i) => {
        const win = wins.get(id);
        if (i === ids.length - 1) return place(win, x, y, w, h);
        if (w >= h) { const a = (w - G) / 2; place(win, x, y, a, h); x += a + G; w -= a + G; }
        else { const a = (h - G) / 2; place(win, x, y, w, a); y += a + G; h -= a + G; }
      });
    }
    for (const w of wins.values()) w.el.classList.toggle("on", w.id === f);
    renderBar();
  }
  function place(w, x, y, wd, ht) { Object.assign(w.el.style, { left: x + "px", top: y + "px", width: wd + "px", height: ht + "px" }); }

  function openWin(app, opts = {}) {
    const id = nextId++;
    const el = document.createElement("section");
    el.className = "win";
    el.innerHTML = `<div class="wt"></div><div class="wb" tabindex="-1"></div>`;
    tilesEl.append(el);
    const w = { id, ws, app, el, body: el.querySelector(".wb"), setTitle: (t) => (el.querySelector(".wt").textContent = t) };
    wins.set(id, w);
    const f = focused[ws];
    const idx = f != null ? order[ws].indexOf(f) + 1 : order[ws].length;
    order[ws].splice(idx, 0, id);
    el.addEventListener("pointerdown", () => focus(id));
    APPS[app](w, opts);
    focus(id);
    return w;
  }
  function closeWin(id) {
    const w = wins.get(id);
    if (!w) return;
    w.onClose && w.onClose();
    w.el.remove();
    wins.delete(id);
    const list = order[w.ws], i = list.indexOf(id);
    list.splice(i, 1);
    if (focused[w.ws] === id) focused[w.ws] = list[Math.max(0, i - 1)] ?? null;
    full = false;
    layout();
    const nf = focused[ws];
    nf != null && wins.get(nf).focusInput?.();
  }
  function focus(id) {
    const w = wins.get(id);
    if (!w) return;
    focused[w.ws] = id;
    if (w.ws !== ws) ws = w.ws;
    layout();
    (w.focusInput || (() => w.body.focus({ preventScroll: true })))();
  }
  function moveFocus(dir) {
    const f = focused[ws];
    if (f == null) return;
    const r = wins.get(f).el.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let best = null, bd = Infinity;
    for (const id of order[ws]) {
      if (id === f) continue;
      const q = wins.get(id).el.getBoundingClientRect(), qx = q.left + q.width / 2, qy = q.top + q.height / 2;
      const dx = qx - cx, dy = qy - cy;
      const ok = { left: dx < -5, right: dx > 5, up: dy < -5, down: dy > 5 }[dir];
      if (!ok) continue;
      const d = Math.hypot(dx, dy);
      if (d < bd) { bd = d; best = id; }
    }
    if (best != null) focus(best);
  }
  function goWs(n) { ws = n; full = false; layout(); const f = focused[ws]; f != null && focus(f); }
  function moveToWs(n) {
    const f = focused[ws];
    if (f == null || n === ws) return;
    const w = wins.get(f);
    order[ws].splice(order[ws].indexOf(f), 1);
    focused[ws] = order[ws][0] ?? null;
    w.ws = n; order[n].push(f); focused[n] = f;
    layout();
    toast(`moved to workspace ${n}`);
  }

  // ---------------------------------------------------------------- bar
  function renderBar() {
    if (!barEl) return;
    const l = [1, 2, 3, 4, 5].map((n) => `<button data-ws="${n}" class="${n === ws ? "on" : order[n].length ? "has" : ""}">${n}</button>`).join("");
    barEl.querySelector(".l").innerHTML = l;
    barEl.querySelector(".r").innerHTML = `<span class="hint">${SUPER}+Space apps · ${SUPER}+K keys</span><button data-m="apps" title="apps">apps</button><button data-m="themes" title="themes">${theme}</button><button data-m="power" title="power">⏻</button>`;
  }
  function clock() { const c = barEl.querySelector(".clk"); c.textContent = new Date().toLocaleString([], { weekday: "long", hour: "2-digit", minute: "2-digit" }); }

  // ---------------------------------------------------------------- launcher / menus (walker-ish)
  let menuState = null;
  const fuzzy = (q, s) => { q = q.toLowerCase(); s = s.toLowerCase(); let i = 0; for (const ch of s) if (ch === q[i]) i++; return i === q.length; };
  function appItems() {
    return [
      { i: ">", name: "Terminal", key: `${SUPER}+Enter`, run: () => openWin("term") },
      { i: "#", name: "About Eneko", key: `${SUPER}+A`, run: () => openWin("about") },
      { i: "@", name: "Mail Eneko", key: `${SUPER}+M`, run: () => openWin("mail") },
      { i: "λ", name: "Linux (real kernel, unkernel)", key: "", run: () => openWin("linux") },
      { i: "◐", name: "Theme…", key: `${SUPER}+T`, run: () => setTimeout(() => menu("themes")) },
      { i: "?", name: "Keybindings", key: `${SUPER}+K`, run: () => openWin("keys") },
      { i: "↗", name: "bidaiesim.com", key: "", run: () => window.open(LINKS.bidaiesim, "_blank", "noopener") },
      { i: "↗", name: "LinkedIn", key: "", run: () => window.open(LINKS.linkedin, "_blank", "noopener") },
      { i: "↗", name: "Paper: landmark matching on X-rays", key: "", run: () => window.open(LINKS.paper, "_blank", "noopener") },
      { i: "⏻", name: "Back to Windows XP", key: `${SUPER}+Esc`, run: () => backToXP() },
    ];
  }
  function menu(kind) {
    const prevTheme = theme;
    const items = kind === "themes"
      ? Object.keys(THEMES).map((n) => ({ i: n === theme ? "●" : " ", name: n, sw: THEMES[n], run: () => { applyTheme(n); toast(`theme → ${n}`); } }))
      : kind === "power"
        ? [{ i: "⏻", name: "Back to Windows XP", run: () => backToXP() }]
        : appItems();
    menuState = { kind, items, sel: kind === "themes" ? Math.max(0, items.findIndex((x) => x.name === theme)) : 0, prevTheme };
    menuEl.hidden = false;
    const inp = menuEl.querySelector("input");
    inp.value = "";
    inp.placeholder = kind === "themes" ? "pick a theme (↑↓ previews, Enter applies, Esc reverts)" : kind === "power" ? "power" : "search apps…";
    drawMenu();
    inp.focus();
  }
  function shown() { const q = menuEl.querySelector("input").value.trim(); return menuState.items.filter((x) => !q || fuzzy(q, x.name)); }
  function drawMenu() {
    const list = shown();
    menuState.sel = Math.min(menuState.sel, Math.max(0, list.length - 1));
    menuEl.querySelector("ul").innerHTML = list.map((x, i) =>
      `<li data-i="${i}" class="${i === menuState.sel ? "sel" : ""}"><span class="i">${esc(x.i)}</span><span>${esc(x.name)}</span>${x.sw ? `<span class="sw">${["bg", "ac", "pu", "gr", "re", "ye"].map((k) => `<i style="background:${x.sw[k]}"></i>`).join("")}</span>` : `<span class="k">${esc(x.key || "")}</span>`}</li>`).join("");
    if (menuState.kind === "themes" && list[menuState.sel]) applyTheme(list[menuState.sel].name, false);
    menuEl.querySelector("li.sel")?.scrollIntoView({ block: "nearest" });
  }
  function closeMenu(revert) {
    if (!menuState) return;
    if (revert && menuState.kind === "themes") applyTheme(menuState.prevTheme, false);
    menuEl.hidden = true; menuState = null;
    const f = focused[ws]; f != null && wins.get(f).focusInput?.();
  }
  function pick(i) { const x = shown()[i]; if (!x) return; const k = menuState.kind; menuEl.hidden = true; menuState = null; x.run(); if (k !== "themes") {} }

  function toast(t) {
    const d = document.createElement("div"); d.className = "toast"; d.innerHTML = t; root.append(d);
    setTimeout(() => d.remove(), 2200);
  }

  // ---------------------------------------------------------------- apps
  const ABOUT = () => `<div class="doc"><h1>eneko cornejo merodio</h1><ul>
<li>Studied medicine at Universidad de Navarra, 2018–2024</li>
<li>Then research at the ${link(LINKS.lab, "Lab for AI in Medicine")}, Uniklinik RWTH Aachen</li>
<li>Helped build a model that finds the same landmark on ${link(LINKS.paper, "any X-ray")}</li>
<li>Radiology resident there since 2026</li>
<li>Helping my brother ${link(LINKS.urko, "Urko")} grow ${link(LINKS.bidaiesim, "bidaiesim")}, travel eSIMs out of Bilbao</li></ul>
<h2>off hours</h2><ul>
<li>Built a tool for writing papers: every number, table and figure in the manuscript is generated from the data, so nothing gets typed twice and nothing drifts</li>
<li>Hosting my own email, and building the client I actually want on top: all my inboxes in one calm place, with AI that tells me what I'm missing</li>
<li>Whatever else breaks first</li></ul>
<h2>contact</h2><p>${SUPER}+M opens mail · ${link(LINKS.linkedin, "linkedin")}</p></div>`;

  const APPS = {
    about(w) { w.setTitle("about.md — glow"); w.body.innerHTML = ABOUT(); },

    keys(w) {
      w.setTitle("keybindings");
      const k = [
        ["Space", "app launcher"], ["Enter", "terminal"], ["W", "close window"], ["F", "fullscreen"],
        ["←↑↓→ / H J K L", "move focus"], ["1 … 5", "workspace"], ["Shift+1 … 5", "move window to workspace"],
        ["T", "theme picker"], ["A", "about"], ["M", "mail"], ["K", "this list"], ["Esc", "power menu"],
      ];
      w.body.innerHTML = `<div class="keys">${k.map(([a, b]) => `<kbd>${SUPER}+${esc(a)}</kbd><span>${esc(b)}</span>`).join("")}</div>
        <p class="d" style="margin-top:10px">${SUPER} stands in for Super: browsers never get the real Super/⌘ key, and plain ⌥ belongs to tiling managers like AeroSpace.</p>`;
    },

    term(w) {
      w.setTitle("alacritty — eneko@omarchy");
      w.body.innerHTML = `<pre></pre><div class="ln"><span class="pr"></span><input autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="terminal"></div>`;
      const out = w.body.querySelector("pre"), inp = w.body.querySelector("input"), pr = w.body.querySelector(".pr");
      const hist = []; let hp = 0;
      const PROMPT = `${span("g", "eneko")}${span("d", "@")}${span("b", "omarchy")} ${span("p", "~")} ${span("g", "❯")}`;
      pr.innerHTML = PROMPT;
      const print = (h) => { out.insertAdjacentHTML("beforeend", h + "\n"); w.body.scrollTop = 1e9; };
      w.focusInput = () => inp.focus({ preventScroll: true });
      w.body.addEventListener("click", () => { if (!getSelection().toString()) inp.focus(); });
      const cmds = {
        help: () => print([`${span("b", "about")} ${span("b", "ls")} ${span("b", "cat")} ${span("b", "open")} ${span("b", "mail")} ${span("b", "theme")} ${span("b", "linux")} ${span("b", "fastfetch")} ${span("b", "clear")} ${span("b", "exit")}`,
          span("d", `the desktop is keyboard driven: ${SUPER}+Space for apps, ${SUPER}+K for all keys`)].join("\n")),
        about: () => openWin("about"),
        ls: () => print(`${span("b", "about.md")}  bidaiesim.url  linkedin.url  paper.url  ${span("d", ".ring")}`),
        cat: (a) => ({ "about.md": () => openWin("about"), ".ring": () => print("The hand hiding in the PACS viewer is Albert von Kölliker's, X-rayed by Röntgen on 23 January 1896.\nThe ring is real. Röntgen's first one, a month earlier, was his wife's hand: ring and all."),
          "bidaiesim.url": () => print(link(LINKS.bidaiesim, LINKS.bidaiesim)), "linkedin.url": () => print(link(LINKS.linkedin, LINKS.linkedin)), "paper.url": () => print(link(LINKS.paper, LINKS.paper)) }[a] || (() => print(span("r", `cat: ${a || "?"}: No such file or directory`))))(),
        open: (a) => { const u = LINKS[a.replace(/\.url$/, "")]; if (!u) return print(span("r", "open: bidaiesim, linkedin, paper, lab")); window.open(u, "_blank", "noopener"); },
        mail: () => openWin("mail"),
        theme: (a) => { if (!a) return setTimeout(() => menu("themes")); applyTheme(a) ? print(span("g", `theme → ${a}`)) : print(span("r", `no theme ${a}. try: ${Object.keys(THEMES).join(" ")}`)); },
        linux: () => openWin("linux"),
        fastfetch: () => fetch_(print), neofetch: () => fetch_(print),
        whoami: () => print("eneko"), uname: () => print("Omarchy-ish 0.1 eneko.uk (this is a div; type linux for a real kernel)"),
        date: () => print(new Date().toString()), clear: () => (out.innerHTML = ""), echo: (a) => print(esc(a)),
        history: () => print(hist.map((h, i) => `${String(i + 1).padStart(4)}  ${esc(h)}`).join("\n")),
        sudo: () => print(span("r", "eneko is not in the sudoers file. This incident will be reported.")),
        exit: () => closeWin(w.id), cd: () => print(span("d", "nowhere else to go.")),
      };
      inp.addEventListener("keydown", (e) => {
        if (e.altKey || e.metaKey) return;
        if (e.key === "Enter") {
          const v = inp.value.trim(); inp.value = "";
          print(`${PROMPT} ${esc(v)}`);
          if (!v) return;
          hist.push(v); hp = hist.length;
          const [c, ...a] = v.split(/\s+/);
          (cmds[c] || (() => print(span("r", `zsh: command not found: ${c}`))))(a.join(" "));
        } else if (e.key === "ArrowUp") { if (hp > 0) inp.value = hist[--hp]; e.preventDefault(); }
        else if (e.key === "ArrowDown") { hp = Math.min(hist.length, hp + 1); inp.value = hist[hp] || ""; e.preventDefault(); }
        else if (e.key === "Tab") { e.preventDefault(); const m = Object.keys(cmds).filter((k) => k.startsWith(inp.value)); if (m.length === 1) inp.value = m[0] + " "; }
        else if (e.key === "l" && e.ctrlKey) { e.preventDefault(); out.innerHTML = ""; }
      });
      if (!APPS.term.greeted) { APPS.term.greeted = 1; fetch_(print); print(span("d", `${SUPER}+Space apps · ${SUPER}+K keys · type help`)); }
    },

    mail(w) {
      w.setTitle("mail — to Eneko");
      w.body.innerHTML = `<form class="form" novalidate>
        <label><span>to</span><b>Eneko Cornejo Merodio</b></label>
        <label><span>from</span><input name="from" type="email" placeholder="your email, so I can answer" autocomplete="email"></label>
        <label><span>name</span><input name="name" placeholder="optional" autocomplete="name"></label>
        <label><span>subject</span><input name="subject"></label>
        <input name="website" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px" aria-hidden="true">
        <textarea name="body" placeholder="message"></textarea>
        <div class="ts" style="margin-top:8px"></div>
        <p class="st d" style="margin-top:6px">Ctrl+Enter sends · Esc leaves the field</p></form>`;
      const f = w.body.querySelector("form"), st = w.body.querySelector(".st");
      w.focusInput = () => f.from.focus();
      let token = null;
      const ts = () => {
        const go = () => window.turnstile.render(w.body.querySelector(".ts"), { sitekey: E.tsKey, theme: "dark", size: "flexible", appearance: "interaction-only", callback: (t) => (token = t) });
        if (window.turnstile) return go();
        const s = document.createElement("script"); s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; s.onload = go; document.head.append(s);
      };
      ts();
      const send = async () => {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.from.value.trim()) || !f.body.value.trim()) { st.innerHTML = span("r", "add your email and a message"); return; }
        st.innerHTML = span("d", "sending…");
        const fd = new FormData(f); fd.set("cf-turnstile-response", token || "");
        try {
          const r = await fetch("/api/send", { method: "POST", body: fd }); const j = await r.json().catch(() => ({}));
          if (r.ok && j.ok) { st.innerHTML = span("g", "✓ sent. Eneko has it."); E.chime && E.chime("ding"); f.reset(); setTimeout(() => closeWin(w.id), 1400); }
          else st.innerHTML = span("r", "✗ " + (j.error || "could not send"));
        } catch { st.innerHTML = span("r", "✗ could not send (offline?)"); }
      };
      f.addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send(); } if (e.key === "Escape") e.target.blur(); });
      f.addEventListener("submit", (e) => { e.preventDefault(); send(); });
    },

    linux(w) {
      w.setTitle("unkernel — Linux 7.3 compiled to WebAssembly · loading");
      w.body.classList.add("vm");
      w.body.innerHTML = `<pre></pre>`;
      const pre = w.body.querySelector("pre");
      const lines = [""]; let row = 0, col = 0, vm = null, dead = false;
      const dec = new TextDecoder();
      const draw = () => {
        const start = Math.max(0, lines.length - 400);
        pre.innerHTML = lines.slice(start).map((l, i) => {
          if (i + start !== row) return esc(l);
          const p = l.padEnd(col + 1, " ");
          return esc(p.slice(0, col)) + `<span class="cur">${esc(p[col])}</span>` + esc(p.slice(col + 1));
        }).join("\n");
        w.body.scrollTop = 1e9;
      };
      const put = (s) => {
        for (let i = 0; i < s.length; i++) {
          const ch = s[i];
          if (ch === "\x1b") { // CSI / OSC: handle the few a shell uses, skip the rest
            if (s[i + 1] === "[") {
              let j = i + 2; while (j < s.length && !/[@-~]/.test(s[j])) j++;
              const fin = s[j], n = parseInt(s.slice(i + 2, j)) || 1;
              if (fin === "K") lines[row] = lines[row].slice(0, col);
              else if (fin === "C") col += n; else if (fin === "D") col = Math.max(0, col - n);
              else if (fin === "J" && s.slice(i + 2, j) === "2") { lines.length = 0; lines.push(""); row = col = 0; }
              i = j; continue;
            }
            if (s[i + 1] === "]") { let j = i + 2; while (j < s.length && s[j] !== "\x07" && !(s[j] === "\x1b" && s[j + 1] === "\\")) j++; i = s[j] === "\x07" ? j : j + 1; continue; }
            i++; continue;
          }
          if (ch === "\r") col = 0;
          else if (ch === "\n") { row++; if (row >= lines.length) lines.push(""); col = 0; }
          else if (ch === "\b") col = Math.max(0, col - 1);
          else if (ch === "\x07") {}
          else { const l = lines[row].padEnd(col, " "); lines[row] = l.slice(0, col) + ch + l.slice(col + 1); col++; }
        }
        draw();
      };
      put("fetching a real Linux kernel (13 MB, compiled to WebAssembly)…\r\nno network is attached; everything runs in this tab.\r\n\r\n");
      w.focusInput = () => w.body.focus({ preventScroll: true });
      w.body.addEventListener("keydown", (e) => {
        if (!vm || e.altKey || e.metaKey) return;
        const map = { Enter: "\r", Backspace: "\x7f", Tab: "\t", Escape: "\x1b", ArrowUp: "\x1b[A", ArrowDown: "\x1b[B", ArrowRight: "\x1b[C", ArrowLeft: "\x1b[D" };
        let s = map[e.key];
        if (!s && e.ctrlKey && e.key.length === 1) s = String.fromCharCode(e.key.toUpperCase().charCodeAt(0) - 64);
        if (!s && e.key.length === 1) s = e.key;
        if (s) { vm.write(s); e.preventDefault(); }
      });
      w.body.addEventListener("paste", (e) => { if (vm) { vm.write(e.clipboardData.getData("text")); e.preventDefault(); } });
      (async () => {
        try {
          const U = await import("/unkernel/web.mjs");
          const sup = await U.checkSupport();
          if (!sup.ok) { put("this browser can't run it yet:\r\n  " + sup.problems.join("\r\n  ") + "\r\n(needs JSPI: Chrome/Edge 137+, Firefox 153+, Safari 27+)\r\n"); w.setTitle("unkernel — not supported here"); return; }
          const t = performance.now();
          vm = await U.createKernel({ memoryMiB: 256 });
          if (dead) { vm.stop(); return; }
          vm.onOutput((b) => put(dec.decode(b, { stream: true })));
          w.setTitle(`unkernel — Linux in WebAssembly · booted in ${((performance.now() - t) / 1000).toFixed(1)}s · click, then type`);
          w.body.focus();
        } catch (e) { put("\r\ncould not start: " + (e && e.message) + "\r\n"); }
      })();
      w.onClose = () => { dead = true; try { vm && vm.stop(); } catch {} };
    },
  };

  function fetch_(print) {
    const t = THEMES[theme];
    const art = ["  ▄▄▄▄▄▄▄▄  ", "  █▀▀▀▀▀▀   ", "  █▄▄▄▄▄    ", "  █▀▀▀▀▀    ", "  █▄▄▄▄▄▄▄  ", "            "];
    const info = [`${span("g", "eneko")}@${span("b", "omarchy")}`, span("d", "────────────────"),
      `${span("b", "OS")}      Omarchy ${span("d", "(a homage, in your browser)")}`, `${span("b", "WM")}      dwindle, ${SUPER} as Super`,
      `${span("b", "Theme")}   ${theme}`, `${span("b", "Job")}     radiology resident, Aachen`, `${span("b", "Side")}    bidaiesim, with Urko`];
    print(info.map((l, i) => span("b", art[i] || "            ") + l).join("\n") + "\n            " +
      ["bg", "re", "gr", "ye", "ac", "pu"].map((k) => `<span style="color:${t[k]}">███</span>`).join("") + "\n");
  }

  // ---------------------------------------------------------------- keys
  function onKey(e) {
    if (root.hidden) return;
    if (menuState) {
      const list = shown();
      if (e.key === "Escape") { e.preventDefault(); return closeMenu(true); }
      if (e.key === "ArrowDown" || (e.ctrlKey && e.key === "n")) { e.preventDefault(); menuState.sel = (menuState.sel + 1) % Math.max(1, list.length); return drawMenu(); }
      if (e.key === "ArrowUp" || (e.ctrlKey && e.key === "p")) { e.preventDefault(); menuState.sel = (menuState.sel - 1 + list.length) % Math.max(1, list.length); return drawMenu(); }
      if (e.key === "Enter") { e.preventDefault(); return pick(menuState.sel); }
      return;
    }
    const sup = MAC ? e.ctrlKey && e.altKey : e.altKey && !e.ctrlKey;
    if (!sup) return;
    const c = e.code, f = focused[ws];
    const act = {
      Space: () => menu("apps"), Enter: () => openWin("term"), KeyW: () => f != null && closeWin(f),
      KeyF: () => { full = !full; layout(); }, KeyT: () => menu("themes"), KeyK: () => openWin("keys"),
      KeyA: () => openWin("about"), KeyM: () => openWin("mail"), Escape: () => menu("power"),
      ArrowLeft: () => moveFocus("left"), ArrowRight: () => moveFocus("right"), ArrowUp: () => moveFocus("up"), ArrowDown: () => moveFocus("down"),
      KeyH: () => moveFocus("left"), KeyL: () => moveFocus("right"), KeyJ: () => moveFocus("down"),
    };
    const m = /^Digit([1-5])$/.exec(c);
    if (m) { e.preventDefault(); return e.shiftKey ? moveToWs(+m[1]) : goWs(+m[1]); }
    if (act[c]) { e.preventDefault(); act[c](); }
  }

  // ---------------------------------------------------------------- boot / exit
  function install(done) {
    const b = document.createElement("div"); b.className = "boot"; root.append(b);
    const L = [":: Synchronizing package databases...", " core is up to date", " extra is up to date",
      ":: Removing windows-xp (2001–2008)", ":: Keeping macos (for the memories)", "resolving dependencies...",
      "(1/6) installing hyprland", "(2/6) installing waybar", "(3/6) installing walker", "(4/6) installing alacritty",
      "(5/6) installing neovim", "(6/6) installing eneko-dotfiles", `:: theme ${theme}`, ":: exec Hyprland"];
    let i = 0;
    const tick = () => {
      if (i >= L.length) return setTimeout(() => { b.remove(); done(); }, 90);
      const l = L[i++], d = document.createElement("div");
      d.innerHTML = /installing|theme|exec/.test(l) ? `${esc(l)} <span class="ok">ok</span>` : esc(l);
      b.append(d); setTimeout(tick, 14 + Math.random() * 22);
    };
    tick();
  }
  function backToXP() {
    for (const id of [...wins.keys()]) closeWin(id);
    E.chime && E.chime("off");
    setTimeout(() => { root.hidden = true; window.backToXP && window.backToXP(); }, 600);
  }

  window.startOmarchy = () => {
    if (root) { root.hidden = false; E.chime && E.chime("on"); if (!order[ws].length) openWin("term"); else layout(); return; }
    if (!document.getElementById("om-style")) style();
    root = document.createElement("div"); root.id = "om";
    root.innerHTML = `<div class="ombar"><div class="l"></div><div class="clk"></div><div class="r"></div></div><div class="tiles"></div>
      <div class="menu" hidden><input aria-label="search" autocomplete="off" spellcheck="false"><ul></ul></div>`;
    document.body.append(root);
    barEl = root.querySelector(".ombar"); tilesEl = root.querySelector(".tiles"); menuEl = root.querySelector(".menu");
    applyTheme(theme);
    barEl.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.ws) goWs(+b.dataset.ws); else menu(b.dataset.m);
    });
    menuEl.querySelector("input").addEventListener("input", () => { menuState.sel = 0; drawMenu(); });
    menuEl.addEventListener("click", (e) => { const li = e.target.closest("li"); if (li) pick(+li.dataset.i); });
    root.addEventListener("pointerdown", (e) => { if (menuState && !e.target.closest(".menu")) closeMenu(true); });
    addEventListener("keydown", onKey, true);
    addEventListener("resize", () => root && !root.hidden && layout());
    clock(); setInterval(clock, 15000);
    install(() => { E.chime && E.chime("on"); openWin("term"); openWin("about"); focus(order[ws][0]); });
  };
})();
