// Tiny helpers used everywhere.
export const $ = (selector) => document.querySelector(selector);
export const $$ = (selector) => [...document.querySelectorAll(selector)];
export const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
export const isPhone = () => matchMedia("(max-width:700px)").matches;
