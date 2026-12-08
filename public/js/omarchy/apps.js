// The apps you can open on the Linux side. Each one fills a tiled window `w`:
//   w.body (the content element), w.setTitle(text), w.focusInput(), w.onClose()
// `os` is the desktop: os.open(app), os.close(w), os.menu(kind), os.setTheme(name), os.theme, os.SUPER
import { THEMES } from "./themes.js";
import { chime } from "../sounds.js";
import { addTurnstile, sendMail } from "../mail.js";

const LINKS = {
  bidaiesim: "https://bidaiesim.com",
  linkedin: "https://www.linkedin.com/in/eneko-cornejo-merodio-336529231/",
  paper: "https://truhnlab.github.io/RadiographLandmarkMatching/",
};
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const color = (cls, text) => `<span class="${cls}">${esc(text)}</span>`; // g green, b blue, p purple, r red, d dim
const link = (href) => `<a href="${href}" target="_blank" rel="noopener">${esc(href)}</a>`;
let greeted = false;

export const APPS = {
  // the same CV as the PACS viewer, copied from the page
  about(w, os) {
    w.setTitle("about.md — glow");
    const doc = document.querySelector("#txt").cloneNode(true);
    doc.removeAttribute("id");
    doc.removeAttribute("style");
    doc.className = "doc";
    doc.querySelector("p").innerHTML = `${os.SUPER}+M opens mail · <a href="${LINKS.linkedin}" target="_blank" rel="noopener">linkedin</a>`;
    doc.querySelector("p").before(Object.assign(document.createElement("h2"), { textContent: "contact" }));
    w.body.append(doc);
  },

  keys(w, os) {
    w.setTitle("keybindings");
    const keys = [
      ["Space", "app launcher"], ["Enter", "terminal"], ["W", "close window"], ["F", "fullscreen"],
      ["←↑↓→ / H J K L", "move focus"], ["1 … 5", "workspace"], ["Shift+1 … 5", "move window to workspace"],
      ["T", "theme picker"], ["A", "about"], ["M", "mail"], ["K", "this list"], ["Esc", "power menu"],
    ];
    w.body.innerHTML = `<div class="keys">${keys.map(([k, what]) => `<kbd>${os.SUPER}+${esc(k)}</kbd><span>${esc(what)}</span>`).join("")}</div>
      <p class="d" style="margin-top:10px">${os.SUPER} stands in for Super: browsers never get the real Super/⌘ key, and plain ⌥ belongs to tiling managers like AeroSpace.</p>`;
  },

  term(w, os) {
    w.setTitle("alacritty — eneko@omarchy");
    w.body.innerHTML = `<pre></pre><div class="ln"><span></span><input autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="terminal"></div>`;
    const out = w.body.querySelector("pre");
    const input = w.body.querySelector("input");
    const prompt = `${color("g", "eneko")}${color("d", "@")}${color("b", "omarchy")} ${color("p", "~")} ${color("g", "❯")}`;
    w.body.querySelector(".ln span").innerHTML = prompt;
    const print = (html) => {
      out.insertAdjacentHTML("beforeend", html + "\n");
      w.body.scrollTop = 1e9;
    };
    const history = [];
    let back = 0; // position while browsing history with ↑ ↓
    w.focusInput = () => input.focus({ preventScroll: true });
    w.body.addEventListener("click", () => { if (!getSelection().toString()) input.focus(); });

    const FILES = {
      "about.md": () => os.open("about"),
      ".ring": () => print("The hand hiding in the PACS viewer is Albert von Kölliker's, X-rayed by Röntgen on 23 January 1896.\nThe ring is real. Röntgen's first one, a month earlier, was his wife's hand: ring and all."),
      "bidaiesim.url": () => print(link(LINKS.bidaiesim)),
      "linkedin.url": () => print(link(LINKS.linkedin)),
      "paper.url": () => print(link(LINKS.paper)),
    };
    const COMMANDS = {
      help: () => print(["about", "ls", "cat", "open", "mail", "theme", "linux", "fastfetch", "clear", "exit"].map((c) => color("b", c)).join(" ")
        + "\n" + color("d", `the desktop is keyboard driven: ${os.SUPER}+Space for apps, ${os.SUPER}+K for all keys`)),
      about: () => os.open("about"),
      ls: () => print(`${color("b", "about.md")}  bidaiesim.url  linkedin.url  paper.url  ${color("d", ".ring")}`),
      cat: (file) => (FILES[file] || (() => print(color("r", `cat: ${file || "?"}: No such file or directory`))))(),
      open: (name) => {
        const url = LINKS[name.replace(/\.url$/, "")];
        if (url) window.open(url, "_blank", "noopener");
        else print(color("r", "open: bidaiesim, linkedin, paper"));
      },
      mail: () => os.open("mail"),
      theme: (name) => {
        if (!name) return setTimeout(() => os.menu("themes"));
        if (os.setTheme(name)) print(color("g", `theme → ${name}`));
        else print(color("r", `no theme ${name}. try: ${Object.keys(THEMES).join(" ")}`));
      },
      linux: () => os.open("linux"),
      fastfetch: () => print(fastfetch(os)),
      neofetch: () => print(fastfetch(os)),
      whoami: () => print("eneko"),
      uname: () => print("Omarchy-ish 0.1 eneko.uk (this is a div; type linux for a real kernel)"),
      date: () => print(new Date().toString()),
      echo: (text) => print(esc(text)),
      history: () => print(history.map((h, i) => `${String(i + 1).padStart(4)}  ${esc(h)}`).join("\n")),
      sudo: () => print(color("r", "eneko is not in the sudoers file. This incident will be reported.")),
      cd: () => print(color("d", "nowhere else to go.")),
      clear: () => { out.innerHTML = ""; },
      exit: () => os.close(w),
    };

    input.addEventListener("keydown", (e) => {
      if (e.altKey || e.metaKey) return;
      if (e.key === "Enter") {
        const line = input.value.trim();
        input.value = "";
        print(`${prompt} ${esc(line)}`);
        if (!line) return;
        history.push(line);
        back = history.length;
        const [command, ...args] = line.split(/\s+/);
        (COMMANDS[command] || (() => print(color("r", `zsh: command not found: ${command}`))))(args.join(" "));
      } else if (e.key === "ArrowUp" && back > 0) {
        e.preventDefault();
        input.value = history[--back];
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        back = Math.min(history.length, back + 1);
        input.value = history[back] || "";
      } else if (e.key === "Tab") { // complete a command name
        e.preventDefault();
        const matches = Object.keys(COMMANDS).filter((c) => c.startsWith(input.value));
        if (matches.length === 1) input.value = matches[0] + " ";
      } else if (e.key === "l" && e.ctrlKey) {
        e.preventDefault();
        out.innerHTML = "";
      }
    });

    if (!greeted) {
      greeted = true;
      print(fastfetch(os));
      print(color("d", `${os.SUPER}+Space apps · ${os.SUPER}+K keys · type help`));
    }
  },

  mail(w, os) {
    w.setTitle("mail — to Eneko");
    w.body.innerHTML = `<form class="form" novalidate>
      <label><span>to</span><b>Eneko Cornejo Merodio</b></label>
      <label><span>from</span><input name="from" type="email" placeholder="your email, so I can answer" autocomplete="email"></label>
      <label><span>name</span><input name="name" placeholder="optional" autocomplete="name"></label>
      <label><span>subject</span><input name="subject"></label>
      <input name="website" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px" aria-hidden="true">
      <textarea name="body" placeholder="message"></textarea>
      <div style="margin-top:8px"></div>
      <p class="d" style="margin-top:6px">Ctrl+Enter sends · Esc leaves the field</p></form>`;
    const form = w.body.querySelector("form");
    const status = w.body.querySelector("p");
    const widget = addTurnstile(form.querySelector("div"), "dark");
    w.focusInput = () => form.elements.from.focus();

    const send = async () => {
      status.innerHTML = color("d", "sending…");
      const error = await sendMail(form);
      if (error) {
        status.innerHTML = color("r", "✗ " + error);
        window.turnstile?.reset(await widget);
        return;
      }
      status.innerHTML = color("g", "✓ sent. Eneko has it.");
      chime("ding");
      form.reset();
      setTimeout(() => os.close(w), 1400);
    };
    form.addEventListener("submit", (e) => { e.preventDefault(); send(); });
    form.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send(); }
      if (e.key === "Escape") e.target.blur();
    });
  },

  // a real Linux kernel compiled to WebAssembly (unkernel), with a minimal terminal screen
  linux(w) {
    w.setTitle("unkernel — Linux 7.3 compiled to WebAssembly · loading");
    w.body.classList.add("vm");
    const screen = document.createElement("pre");
    w.body.append(screen);
    const lines = [""];
    let row = 0;
    let col = 0;
    let vm = null;
    let closed = false;

    const render = () => {
      const first = Math.max(0, lines.length - 400);
      screen.innerHTML = lines.slice(first).map((line, i) => {
        if (first + i !== row) return esc(line);
        const l = line.padEnd(col + 1, " "); // draw the cursor
        return esc(l.slice(0, col)) + `<span class="cur">${esc(l[col])}</span>` + esc(l.slice(col + 1));
      }).join("\n");
      w.body.scrollTop = 1e9;
    };

    // write terminal output: plain text plus the few escape codes a shell uses
    const write = (s) => {
      for (let i = 0; i < s.length; i++) {
        const ch = s[i];
        if (ch === "\x1b" && s[i + 1] === "[") { // CSI: cursor moves and clears
          let j = i + 2;
          while (j < s.length && !/[@-~]/.test(s[j])) j++;
          const arg = s.slice(i + 2, j);
          const n = parseInt(arg) || 1;
          if (s[j] === "K") lines[row] = lines[row].slice(0, col);
          if (s[j] === "C") col += n;
          if (s[j] === "D") col = Math.max(0, col - n);
          if (s[j] === "J" && arg === "2") { lines.length = 0; lines.push(""); row = col = 0; }
          i = j;
        } else if (ch === "\x1b" && s[i + 1] === "]") { // OSC (window titles): skip
          let j = i + 2;
          while (j < s.length && s[j] !== "\x07" && !(s[j] === "\x1b" && s[j + 1] === "\\")) j++;
          i = s[j] === "\x07" ? j : j + 1;
        } else if (ch === "\x1b") {
          i++;
        } else if (ch === "\r") {
          col = 0;
        } else if (ch === "\n") {
          row++;
          if (row >= lines.length) lines.push("");
          col = 0;
        } else if (ch === "\b") {
          col = Math.max(0, col - 1);
        } else if (ch !== "\x07") {
          const l = lines[row].padEnd(col, " ");
          lines[row] = l.slice(0, col) + ch + l.slice(col + 1);
          col++;
        }
      }
      render();
    };

    write("fetching a real Linux kernel (13 MB, compiled to WebAssembly)…\r\nno network is attached; everything runs in this tab.\r\n\r\n");
    w.focusInput = () => w.body.focus({ preventScroll: true });

    const KEYS = { Enter: "\r", Backspace: "\x7f", Tab: "\t", Escape: "\x1b", ArrowUp: "\x1b[A", ArrowDown: "\x1b[B", ArrowRight: "\x1b[C", ArrowLeft: "\x1b[D" };
    w.body.addEventListener("keydown", (e) => {
      if (!vm || e.altKey || e.metaKey) return;
      let key = KEYS[e.key];
      if (!key && e.ctrlKey && e.key.length === 1) key = String.fromCharCode(e.key.toUpperCase().charCodeAt(0) - 64); // Ctrl+C = \x03
      if (!key && e.key.length === 1) key = e.key;
      if (key) {
        vm.write(key);
        e.preventDefault();
      }
    });
    w.body.addEventListener("paste", (e) => {
      if (!vm) return;
      vm.write(e.clipboardData.getData("text"));
      e.preventDefault();
    });
    w.onClose = () => {
      closed = true;
      vm?.stop();
    };

    (async () => {
      try {
        const unkernel = await import("/vendor/unkernel/web.mjs");
        const support = await unkernel.checkSupport();
        if (!support.ok) {
          w.setTitle("unkernel — not supported here");
          return write("this browser can't run it yet:\r\n  " + support.problems.join("\r\n  ") + "\r\n(needs JSPI: Chrome/Edge 137+, Firefox 153+, Safari 27+)\r\n");
        }
        const started = performance.now();
        vm = await unkernel.createKernel({ memoryMiB: 256 });
        if (closed) return vm.stop();
        const decoder = new TextDecoder();
        vm.onOutput((bytes) => write(decoder.decode(bytes, { stream: true })));
        w.setTitle(`unkernel — Linux in WebAssembly · booted in ${((performance.now() - started) / 1000).toFixed(1)}s · click, then type`);
        w.body.focus();
      } catch (e) {
        write("\r\ncould not start: " + e?.message + "\r\n");
      }
    })();
  },
};

function fastfetch(os) {
  const t = THEMES[os.theme];
  const logo = ["  ▄▄▄▄▄▄▄▄  ", "  █▀▀▀▀▀▀   ", "  █▄▄▄▄▄    ", "  █▀▀▀▀▀    ", "  █▄▄▄▄▄▄▄  ", "            "];
  const info = [
    `${color("g", "eneko")}@${color("b", "omarchy")}`,
    color("d", "────────────────"),
    `${color("b", "OS")}      Omarchy ${color("d", "(a homage, in your browser)")}`,
    `${color("b", "WM")}      dwindle, ${os.SUPER} as Super`,
    `${color("b", "Theme")}   ${os.theme}`,
    `${color("b", "Job")}     radiology resident, Aachen`,
    `${color("b", "Side")}    bidaiesim, with Urko`,
  ];
  const swatches = ["bg", "re", "gr", "ye", "ac", "pu"].map((k) => `<span style="color:${t[k]}">███</span>`).join("");
  return info.map((line, i) => color("b", logo[i] || "            ") + line).join("\n") + "\n            " + swatches + "\n";
}
