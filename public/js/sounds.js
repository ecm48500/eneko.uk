// Start-up, shut-down and "ding" chimes, synthesised on the fly: nothing is sampled.
import { $ } from "./dom.js";

const CHIMES = { // [frequency Hz, start s, length s]
  on: [[311.1, 0, 2.6], [466.2, .14, 2.4], [622.3, .3, 2.2], [784, .5, 2.2], [932.3, .78, 2.6], [1244.5, .82, 1.6]],
  off: [[932.3, 0, 1.2], [784, .2, 1.2], [622.3, .42, 1.3], [466.2, .66, 1.9]],
  ding: [[1046.5, 0, .7], [1568, .09, .9]],
};
let audio = null;
let muted = localStorage.getItem("muted") === "1";

export function chime(kind) {
  if (muted) return;
  try {
    audio ||= new AudioContext();
    audio.resume();
    const t0 = audio.currentTime + .03;
    // everything goes through a soft echo: out -> delay <-> feedback
    const out = audio.createGain();
    const echo = audio.createDelay();
    const feedback = audio.createGain();
    out.gain.value = .16;
    echo.delayTime.value = .23;
    feedback.gain.value = .32;
    out.connect(audio.destination);
    out.connect(echo);
    echo.connect(feedback);
    feedback.connect(echo);
    echo.connect(audio.destination);
    for (const [freq, start, length] of CHIMES[kind]) {
      // each note is a sine plus a quiet triangle an octave up
      for (const [type, multiple, volume] of [["sine", 1, 1], ["triangle", 2.003, .18]]) {
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        osc.type = type;
        osc.frequency.value = freq * multiple;
        gain.gain.setValueAtTime(0, t0 + start);
        gain.gain.linearRampToValueAtTime(volume, t0 + start + .03);
        gain.gain.exponentialRampToValueAtTime(.0001, t0 + start + length);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t0 + start);
        osc.stop(t0 + start + length + .05);
      }
    }
  } catch {} // no audio is fine
}

// the speaker icon in the tray
function showVolume() {
  $("#volw").style.display = muted ? "none" : "";
  $("#volx").style.display = muted ? "" : "none";
}
showVolume();
$("#vol").onclick = () => {
  muted = !muted;
  localStorage.setItem("muted", muted ? "1" : "0");
  showVolume();
  if (!muted) chime("ding");
};
