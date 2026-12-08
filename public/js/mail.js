// Mail: the form posts to /api/send (src/worker.js), which emails Eneko.
// A Cloudflare Turnstile check keeps bots out; it loads only when someone reaches for Mail.
import { $ } from "./dom.js";
import { hide } from "./windows.js";
import { chime } from "./sounds.js";
import { say } from "./ronty.js";

// Turnstile site key: public by design. Locally, Cloudflare's always-pass test key.
const SITE_KEY = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? "1x00000000000000000000AA" : "0x4AAAAAAGkz29TekBsQVdJV";
let turnstileReady = null;

function loadTurnstile() {
  turnstileReady ||= new Promise((resolve) => {
    window.onTurnstile = resolve;
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTurnstile";
    document.head.append(script);
  });
  return turnstileReady;
}

// put the (usually invisible) check inside `element`; its token lands in the form as cf-turnstile-response
export async function addTurnstile(element, theme = "light") {
  await loadTurnstile();
  return turnstile.render(element, { sitekey: SITE_KEY, theme, size: "flexible", appearance: "interaction-only" });
}

// send a form with from, name, subject, body; resolves to "" or an error message
export async function sendMail(form) {
  const from = form.elements.from.value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(from) || !form.elements.body.value.trim()) return "Add your email and a message.";
  try {
    const res = await fetch("/api/send", { method: "POST", body: new FormData(form) });
    const reply = await res.json().catch(() => ({}));
    return res.ok && reply.ok ? "" : reply.error || "Could not send. Try again in a moment.";
  } catch {
    return "Could not send (offline?).";
  }
}

// the XP Mail window
const form = $("#mform");
const message = $("#mst");
let widget = null;

// start loading the check as soon as a pointer heads for Mail
for (const type of ["pointerover", "touchstart", "focusin"]) {
  document.addEventListener(type, (e) => {
    if (e.target.closest?.("[data-open=w-mail]")) loadTurnstile();
  }, { passive: true });
}

$("#w-mail").addEventListener("open", async () => {
  setTimeout(() => form.elements.from.focus(), 50);
  widget ??= addTurnstile("#ts");
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  $("#msend").disabled = true;
  message.textContent = "Sending…";
  const error = await sendMail(form);
  $("#msend").disabled = false;
  message.textContent = error || "Sent. Thank you!";
  if (error) return window.turnstile?.reset(await widget);
  chime("ding");
  form.reset();
  say("Sent! Eneko has it now.");
  setTimeout(() => {
    hide($("#w-mail"));
    message.textContent = "";
  }, 1600);
});
