# eneko.uk

My personal site, built as a radiologist's workstation from 2004: a PACS viewer
with my CV as the scan, a mail app that really sends, Rönty the helper, and a
switch to a tiling Linux desktop (with a real Linux kernel running in WebAssembly).

No framework, no build step, no dependencies: plain HTML, CSS and JavaScript
modules that the browser loads as they are. Change a file, reload, done.

```
public/                  everything the browser gets
├── index.html           the page: desktop, windows, start menu (markup only)
├── index.txt            what `curl eneko.uk` prints
├── _headers             how long browsers cache each file
├── css/
│   ├── xp.css           the Windows XP look
│   └── omarchy.css      the Linux desktop's look
├── js/
│   ├── main.js          start here: loads every feature, opens the viewer
│   ├── dom.js           tiny shared helpers
│   ├── windows.js       open, minimise, maximise, close, drag, taskbar;
│   │                    windows always stay inside the screen
│   ├── desktop.js       icons, start menu, Turn Off dialog
│   ├── clock.js         taskbar clock and the Date and Time window
│   ├── pacs.js          the image viewer (window/level, presets, measuring)
│   ├── mail.js          the Mail window and sending
│   ├── ronty.js         Rönty, the helper (draggable)
│   ├── sounds.js        synthesised chimes
│   └── omarchy/         the Linux desktop, loaded only when you switch to it
│       ├── omarchy.js   tiling window manager, launcher, keys
│       ├── apps.js      terminal, about, mail, keybindings, real Linux
│       └── themes.js    colour themes
├── img/                 wallpaper and the 1896 X-ray
└── vendor/unkernel/     a real Linux kernel in WebAssembly (third party)
src/worker.js            Cloudflare Worker: sends mail, plain text for curl
wrangler.jsonc           Cloudflare config
```

Why it is fast: the first screen is one small HTML file, one stylesheet and
a preloaded wallpaper (AVIF, ~36 KB on phones). Scripts are deferred modules,
Turnstile loads only when you reach for Mail, and the Linux desktop only when
you switch to it. Repeat visits come straight from the browser cache.

## Run it

```sh
npx wrangler dev        # http://localhost:8787
```

Mail needs two secrets. Locally: `cp .dev.vars.example .dev.vars` (it uses
Turnstile's always-pass test key).

## Deploy

```sh
npx wrangler secret put MAIL_TO
npx wrangler secret put TURNSTILE_SECRET
npx wrangler deploy
```

Sending uses Cloudflare Email Routing: `MAIL_TO` must be a verified destination
address, and `MAIL_FROM` (in `wrangler.jsonc`) an address on your own domain.

## Licences

- My code: MIT, see `LICENSE`.
- `public/vendor/unkernel/`: [unkernel](https://github.com/pithings/unkernel), shipped
  as published. SDK MIT, kernel and base system GPL-2.0; see the licence files
  in that folder.
- `public/img/rontgen-1896.webp`: Röntgen's 1896 X-ray, public domain.
- `public/img/bliss.*`: "Bliss" by Charles O'Rear, © Microsoft. Used here as a
  nod to Windows XP; it is not covered by this repo's licence. Swap in your
  own picture if you reuse this.
