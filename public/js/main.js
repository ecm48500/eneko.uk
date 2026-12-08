// eneko.uk: a radiologist's workstation from 2004.
// Each feature lives in its own file; importing it switches it on.
import { isPhone } from "./dom.js";
import "./sounds.js";
import { open } from "./windows.js";
import "./desktop.js";
import "./clock.js";
import { draw, slice, status } from "./pacs.js";
import "./mail.js";
import { menu, wave } from "./ronty.js";

open("w-pacs");
draw("SOFT TISSUE");
slice();
if (isPhone()) {
  status("Tap _ or ✕ to see the desktop");
  setTimeout(wave, 1400); // on a phone a bubble would cover the scan, so Rönty just waves
} else {
  setTimeout(menu, 900);
}
