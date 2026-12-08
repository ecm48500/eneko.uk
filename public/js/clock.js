// The taskbar clock and its Date and Time window. Click the clock to open it.
// Visitors can change the date, time and time zone, like on a real PC; it only changes this page's clock.
import { $ } from "./dom.js";
import { open, hide } from "./windows.js";

const ZONES = [
  ["Europe/Berlin", "Aachen, Berlin"], ["Europe/Madrid", "Bilbao, Madrid"], ["Europe/London", "London, Lisbon"],
  ["America/New_York", "New York"], ["America/Los_Angeles", "San Francisco"], ["Asia/Tokyo", "Tokyo"], ["Australia/Sydney", "Sydney"],
];
const MONTHS = Array.from({ length: 12 }, (_, i) => new Date(2000, i, 15).toLocaleString([], { month: "long" }));

// what the visitor changed, kept between visits: how far the clock is moved, and the time zone
let offset = +localStorage.getItem("clock-offset") || 0;
let zone = localStorage.getItem("clock-zone") || "Europe/Berlin"; // the workstation is in Aachen
let view = null; // the month shown in the calendar: { year, month }

const now = () => new Date(Date.now() + offset);

// year, month, day, hour, minute, second of a moment in a time zone
function partsOf(date, timeZone = zone) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric",
  }).formatToParts(date);
  return Object.fromEntries(parts.filter((p) => p.type !== "literal").map((p) => [p.type, +p.value]));
}

const clockText = (date, timeZone = zone) => date.toLocaleTimeString([], { timeZone, hour: "2-digit", minute: "2-digit" });

function save(newOffset) {
  offset = newOffset;
  localStorage.setItem("clock-offset", offset);
  localStorage.setItem("clock-zone", zone);
  render();
}

/* ---------- drawing ---------- */
function render() {
  const date = now();
  const t = partsOf(date);
  const text = clockText(date);
  if ($("#clk").textContent !== text) { // touch the page only when the minute changes
    $("#clk").textContent = text;
    $("#clk").title = `Aachen ${clockText(date, "Europe/Berlin")} · Bilbao ${clockText(date, "Europe/Madrid")}`;
  }
  if ($("#w-time").hidden) return;

  for (const el of document.querySelectorAll(".world [data-zone]")) el.textContent = clockText(date, el.dataset.zone);
  $("#dt-h").setAttribute("transform", `rotate(${(t.hour % 12) * 30 + t.minute / 2} 50 50)`);
  $("#dt-m").setAttribute("transform", `rotate(${t.minute * 6} 50 50)`);
  $("#dt-s").setAttribute("transform", `rotate(${t.second * 6} 50 50)`);
  if (document.activeElement !== $("#dt-time")) $("#dt-time").value = [t.hour, t.minute, t.second].map((n) => String(n).padStart(2, "0")).join(":");
}

function renderCalendar() {
  const today = partsOf(now());
  view ||= { year: today.year, month: today.month };
  $("#dt-month").value = view.month;
  $("#dt-year").value = view.year;
  const firstWeekday = (new Date(Date.UTC(view.year, view.month - 1, 1)).getUTCDay() + 6) % 7; // Monday first
  const length = new Date(Date.UTC(view.year, view.month, 0)).getUTCDate();
  const cells = ["M", "T", "W", "T", "F", "S", "S"].map((d) => `<i>${d}</i>`);
  for (let i = 0; i < firstWeekday; i++) cells.push("<span></span>");
  for (let day = 1; day <= length; day++) {
    const isToday = view.year === today.year && view.month === today.month && day === today.day;
    cells.push(`<button data-day="${day}" class="${isToday ? "on" : ""}">${day}</button>`);
  }
  $("#dt-days").innerHTML = cells.join("");
}

/* ---------- changing the date, time and zone ---------- */
// a click on a day moves the clock by whole days, keeping the time of day
$("#dt-days").onclick = (e) => {
  const day = e.target.dataset.day;
  if (!day) return;
  const t = partsOf(now());
  save(offset + (Date.UTC(view.year, view.month - 1, +day) - Date.UTC(t.year, t.month - 1, t.day)));
  renderCalendar();
};

$("#dt-time").onchange = (e) => {
  const [h, m, s = 0] = e.target.value.split(":").map(Number);
  if (Number.isNaN(h)) return;
  const t = partsOf(now());
  save(offset + ((h - t.hour) * 3600 + (m - t.minute) * 60 + (s - t.second)) * 1000);
};

$("#dt-month").innerHTML = MONTHS.map((name, i) => `<option value="${i + 1}">${name}</option>`).join("");
$("#dt-month").onchange = (e) => { view.month = +e.target.value; renderCalendar(); };
$("#dt-year").onchange = (e) => { view.year = +e.target.value || view.year; renderCalendar(); };

const yourZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
if (!ZONES.some(([z]) => z === yourZone)) ZONES.push([yourZone, `${yourZone.split("/").pop().replace(/_/g, " ")} (yours)`]);
$("#dt-zone").innerHTML = ZONES.map(([z, name]) => `<option value="${z}">${name}</option>`).join("");
$("#dt-zone").value = zone;
$("#dt-zone").onchange = (e) => {
  zone = e.target.value;
  view = null;
  save(offset);
  renderCalendar();
};

$("#dt-real").onclick = () => {
  zone = "Europe/Berlin";
  $("#dt-zone").value = zone;
  view = null;
  save(0);
  renderCalendar();
};
$("#dt-ok").onclick = () => hide($("#w-time"));

/* ---------- opening ---------- */
$("#clk").onclick = () => open("w-time");
$("#w-time").addEventListener("open", () => {
  view = null;
  renderCalendar();
  render();
});
$("#dt-ticks").innerHTML = Array.from({ length: 12 }, (_, i) =>
  `<line x1="50" y1="8" x2="50" y2="${i % 3 ? 12 : 15}" stroke="#555" stroke-width="${i % 3 ? 1.5 : 3}" transform="rotate(${i * 30} 50 50)"/>`).join("");

render();
setInterval(render, 1000);

/* ---------- easter egg: clock in and out ---------- */
let clockedInAt = null;
$("#dt-in").onclick = () => {
  const at = now();
  if (!clockedInAt) {
    clockedInAt = at;
    balloon(`Clocked in · ${clockText(at)}`, "Registro de jornada saved. Press Clock out when you're done.");
  } else {
    const minutes = Math.max(1, Math.round((at - clockedInAt) / 60000));
    balloon(`Clocked out · ${clockText(at)}`, `You spent ${minutes} min on Eneko. Logged, approved, no paperwork.`);
    clockedInAt = null;
  }
  $("#dt-in").textContent = clockedInAt ? "Clock out" : "Clock in";
};

// XP notification balloon above the tray
const note = $("#bal");
let noteTimer;
note.querySelector("button").onclick = () => { note.hidden = true; };
function balloon(title, text) {
  note.querySelector("b").textContent = title;
  note.querySelector("span").textContent = text;
  note.hidden = false;
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => { note.hidden = true; }, 7000);
}
