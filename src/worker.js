// eneko.uk
// - curl/wget/httpie on "/" get the plain-text page; browsers get the static HTML.
// - POST /api/send delivers the Mail app's message to Eneko's inbox via Cloudflare Email Routing.
//   His address lives only in this Worker's config, never in the page.
import { EmailMessage } from "cloudflare:email";

const CLI = /^(curl|wget|httpie|xh|fetch)\b/i;
const EMAIL = /^[^\s@<>"(),;:]+@[^\s@<>"(),;:]+\.[^\s@<>"(),;:]{2,}$/;

export default {
  async fetch(req, env) {
    const url = new URL(req.url);

    if (url.pathname === "/api/send") {
      if (req.method !== "POST") return json({ ok: false, error: "POST only" }, 405);
      try {
        return await send(req, env);
      } catch (e) {
        console.error("send failed", e && e.message);
        return json({ ok: false, error: "Could not send right now. Try again later." }, 500);
      }
    }

    if (url.pathname === "/" && CLI.test(req.headers.get("user-agent") || "")) {
      url.pathname = "/index.txt";
      const res = await env.ASSETS.fetch(new Request(url, req));
      return new Response(res.body, {
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=300", vary: "user-agent" },
      });
    }

    const res = await env.ASSETS.fetch(req);
    if (url.pathname !== "/" || res.status !== 200) return res;
    // the page itself: reuse for a minute, then serve instantly while refreshing in the background
    const out = new Response(res.body, res);
    out.headers.set("cache-control", "public, max-age=60, stale-while-revalidate=86400");
    out.headers.append("vary", "user-agent");
    return out;
  },
};

async function send(req, env) {
  const f = await req.formData();

  // bots fill the hidden field; pretend it worked
  if (f.get("website")) return json({ ok: true });

  const ip = req.headers.get("cf-connecting-ip") || "";
  const verdict = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: String(f.get("cf-turnstile-response") || ""), remoteip: ip }),
  }).then((r) => r.json());
  if (!verdict.success) return json({ ok: false, error: "Could not verify you're human. Reload and try again." }, 400);

  const line = (v, n) => String(v || "").replace(/[\r\n\t]+/g, " ").trim().slice(0, n);
  const from = line(f.get("from"), 200);
  const name = line(f.get("name"), 100);
  const subject = line(f.get("subject"), 200) || "(no subject)";
  const body = String(f.get("body") || "").replace(/\r\n?/g, "\n").trim().slice(0, 8000);
  if (!EMAIL.test(from) || !body) return json({ ok: false, error: "Add your email and a message." }, 400);

  const text = `${name ? name + " " : ""}<${from}> wrote via eneko.uk:\n\n${body}\n`;
  const raw = [
    `From: "eneko.uk" <${env.MAIL_FROM}>`,
    `To: <${env.MAIL_TO}>`,
    `Reply-To: ${name ? b64word(name) + " " : ""}<${from}>`,
    `Subject: ${b64word("[eneko.uk] " + subject)}`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${crypto.randomUUID()}@eneko.uk>`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8",
    "Content-Transfer-Encoding: base64",
    "",
    b64(text).replace(/.{76}/g, "$&\r\n"),
  ].join("\r\n");

  await env.MAIL.send(new EmailMessage(env.MAIL_FROM, env.MAIL_TO, raw));
  return json({ ok: true });
}

function b64(s) {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
const b64word = (s) => `=?UTF-8?B?${b64(s)}?=`;
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
