# eneko.uk

My personal site, built as a radiologist's workstation from 2004: a PACS viewer
with my CV as the scan, a mail app that really sends, Rönty the helper, and a
switch to a tiling Linux desktop (with a real Linux kernel running in WebAssembly).

No framework, no build step. Three files do the work:

| File                | What it is                                                     |
| ------------------- | -------------------------------------------------------------- |
| `public/index.html` | The whole XP desktop: markup, styles and script                |
| `public/omarchy.js` | The tiling Linux desktop, loaded only when you switch to it    |
| `src/worker.js`     | Cloudflare Worker: sends mail, serves a text version to `curl` |

## Run it

```sh
npx wrangler dev        # http://localhost:8787
```

Mail needs two secrets. Locally, put them in `.dev.vars`:

```
MAIL_TO=you@example.com
TURNSTILE_SECRET=1x0000000000000000000000000000000AA   # Turnstile's test key
```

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
- `public/unkernel/`: [unkernel](https://github.com/pithings/unkernel), shipped
  as published. SDK MIT, kernel and base system GPL-2.0; see the licence files
  in that folder.
- `public/rontgen-1896.webp`: Röntgen's 1896 X-ray, public domain.
- `public/bliss.*`: "Bliss" by Charles O'Rear, © Microsoft. Used here as a
  nod to Windows XP; it is not covered by this repo's licence. Swap in your
  own picture if you reuse this.
