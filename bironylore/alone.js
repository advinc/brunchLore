// The first thing anybody sees on a page: one whole painting in its frame, and not a word on the screen. Swipe or use the arrow
// keys for the next painting. A tap, a click, a scroll or any other key, and the painting settles into the page and the words come
// with it. The little gold picture in the corner, or Escape, goes back to just the painting from anywhere.
import { still } from "./access.js";
import { SCENES } from "./art/scenes.js";
import { SHOWS } from "./art/shows.js";
import { JUST } from "./cords.js";
import { hallArt } from "./stamps.js";
import { whole } from "./views.js";

const root = document.documentElement;
const wall = document.getElementById("alone");
const box = wall.querySelector(".alone-box");
const url = (id) => new URL(`art/whole/${id}.webp`, import.meta.url).href;
const nameOf = (id) => (id === "home" ? "The School of Athens, by Raphael" : SCENES[id] ? `${SCENES[id].title}, by ${SCENES[id].by}` : "A painting");

let now = wall.dataset.art; // The painting on the wall.
let shape = 1.5;
let told;
/** Settles once the words have come out, with the painting that was up, or right away if somebody came for something in particular. */
export const woken = new Promise((done) => { told = done; });

const frame = () => parseFloat(getComputedStyle(box, "::after").borderTopWidth) || 16;
const hall = document.querySelector(".hall");
// What the page says about itself: which paintings to swipe through, which one it has up, what to do when one is chosen,
// and where the painting goes when the words come.
const WALL = ["home", "plato", "sophocles", "aristotle", "epimenides", "hurston", "voltaire", "socrates"];
const page = {
  list: () => (WALL.includes(now) ? WALL : [now, ...WALL]),
  up: () => hall?.dataset.art ?? now,
  pick(id) { if (hall && !hall.matches(".world") && SCENES[id]) hallArt(id); },
  clear() {},
  place() {
    const hung = hall.querySelector(".hung");
    if (whole() && hung) { const box = hung.getBoundingClientRect(); return { box, tall: box.height - 2 * frame() }; }
    const art = hall.querySelector(".paint").getBoundingClientRect(), box = hall.getBoundingClientRect(); return { box, tall: art.height - frame() };
  },
};
const plain = { ...page };
/** With nothing to say, the page goes back to the wall it came with. */
export const tellAlone = (more = plain) => Object.assign(page, more);

/** The biggest the whole painting can hang, with a little wall around it. */
function hang() {
  const f = frame(), gap = Math.max(6, Math.min(innerWidth, innerHeight) * 0.018);
  const w = Math.min(innerWidth - 2 * (f + gap), (innerHeight - 2 * (f + gap)) * shape), h = w / shape;
  Object.assign(box.style, { width: `${w + 2 * f}px`, height: `${h + 2 * f}px`, left: `${(innerWidth - w) / 2 - f}px`, top: `${(innerHeight - h) / 2 - f}px` });
}

/** Hangs it at once. When the painting has only now arrived, or the screen has a new size, it shouldn't glide there. */
function hangNow() {
  box.style.transition = "none";
  hang();
  requestAnimationFrame(() => requestAnimationFrame(() => { box.style.transition = ""; }));
}

/** Says what's on the wall, for somebody who can't see it. A finger has two more buttons after it for turning, below. */
function describe() {
  const touch = matchMedia("(pointer:coarse)").matches;
  wall.setAttribute("aria-label", `${nameOf(now)}. ${SHOWS[now] ?? ""} ${touch ? "Opens the words." : "Press Enter for the words, or an arrow key for the next painting."}`);
}

/** Puts a painting up on the wall, once it has arrived. */
async function put(id, fresh) {
  now = id;
  describe();
  const img = Object.assign(new Image(), { src: url(id), alt: "", className: "coming", draggable: false });
  img.style.objectPosition = id === "home" ? "50% 60%" : SCENES[id]?.at ?? "50% 40%";
  if (fresh) box.replaceChildren();
  await img.decode().catch(() => {});
  if (now !== id) return;
  shape = img.naturalWidth / img.naturalHeight || shape;
  const old = [...box.children];
  box.append(img);
  if (root.classList.contains("waking")) return;
  hang();
  setTimeout(() => old.forEach((node) => node.remove()), 1200);
}
function turn(way) {
  const list = page.list(), at = (n) => list[(n + list.length) % list.length], n = list.indexOf(now) + way;
  put(at(n)); // After the last one comes the first.
  new Image().src = url(at(n + way));
}

/** The painting grows into its place on the page, and the page comes up around it. */
async function wake() {
  if (!root.classList.contains("alone") || root.classList.contains("waking")) return;
  scrollTo(0, 0);
  await page.pick(now);
  root.classList.add("waking");
  const { box: to, tall } = page.place();
  Object.assign(box.style, { left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px`, height: `${to.height}px` });
  box.style.setProperty("--art", `${tall}px`);
  setTimeout(() => {
    root.classList.add("woken");
    told(now); // Before the page is uncovered, so the welcome cards come up without a flash of it.
    setTimeout(() => {
      root.classList.remove("alone", "waking", "woken");
      (document.getElementById("rail") ?? document.getElementById("title"))?.focus({ preventScroll: true });
    }, still.matches ? 0 : 700);
  }, still.matches ? 0 : 1050);
}

/** Back to just the painting. */
export function alone() {
  const id = page.up();
  page.clear();
  box.style.removeProperty("--art");
  root.classList.add("alone");
  put(id, id !== now);
  hang();
  wall.focus({ preventScroll: true });
}

// Turning the paintings without a swipe or a keyboard's arrow keys, for VoiceOver, Voice Control and Switch Control. Nobody sees these
// two until they land on one, so the wall stays bare. What came up is said out loud.
const said = Object.assign(document.createElement("p"), { className: "unseen turned", role: "status" });
const turner = (way, name, d) => {
  const b = Object.assign(document.createElement("button"), { type: "button", className: `arrow turn ${way < 0 ? "before" : "after"}`, ariaLabel: name, innerHTML: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>` });
  b.onclick = () => { turn(way); said.textContent = `${nameOf(now)}. ${SHOWS[now] ?? ""}`; };
  return b;
};
wall.after(turner(1, "Next painting", "M9 3l7 9-7 9"), turner(-1, "Previous painting", "M15 3l-7 9 7 9"), said);

const just = Object.assign(document.createElement("button"), { type: "button", id: "just", className: "cord", title: "Just the painting", innerHTML: JUST, onclick: alone });
just.setAttribute("aria-label", "Just the painting");
document.body.append(just);
// Your own photos have a wall in the iPhone, iPad and Mac apps, and only there.
if (globalThis.ironyApp) document.querySelector(".menu")?.append(Object.assign(document.createElement("a"), { href: new URL("wall/index.html", import.meta.url).href, textContent: "Your wall" }));
addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !e.defaultPrevented && !document.querySelector("dialog[open]") && !root.classList.contains("alone")) alone();
});

if (location.hash.length > 1 || new URLSearchParams(location.search).has("say")) {
  root.classList.remove("alone");
  told();
} else {
  const first = box.querySelector("img");
  const ready = () => { shape = first.naturalWidth / first.naturalHeight || shape; hangNow(); };
  if (first.complete && first.naturalWidth) ready(); else first.addEventListener("load", ready, { once: true });
  hangNow();
  describe();
  wall.focus({ preventScroll: true });
}
// The widget and the reminder can send somebody to one story while the painting is up, and then the story comes first here too.
addEventListener("hashchange", () => {
  if (location.hash.length < 2 || !root.classList.contains("alone")) return;
  root.classList.remove("alone", "waking", "woken");
  told();
});
addEventListener("resize", () => { if (root.classList.contains("alone") && !root.classList.contains("waking")) hangNow(); });

/**
 * Hears a swipe on a trackpad. One swipe sends many small pushes, and the first ones often lean the wrong way, so they are added up
 * until it's clear where it goes. The glide after it doesn't count, but a new push does. `down` runs for a scroll, if there is one.
 */
export function onPush(node, side, down) {
  let x = 0, y = 0, last = 0, size = 0, done = 0;
  node.addEventListener("wheel", (e) => {
    const unit = e.deltaMode ? 16 : 1, dx = e.deltaX * unit, dy = e.deltaY * unit, push = Math.max(Math.abs(dx), Math.abs(dy)), time = e.timeStamp;
    if (down || Math.abs(dx) > Math.abs(dy)) e.preventDefault(); // Or the browser would go back a page.
    if (time - last > 180 || (done && time - done > 350 && push > size * 1.5 + 8)) x = y = done = 0;
    last = time;
    size = push;
    if (done) return;
    x += dx;
    y += dy;
    if (Math.abs(x) >= 30 && Math.abs(x) > Math.abs(y)) { done = time; side(x > 0 ? 1 : -1); }
    else if (down && Math.abs(y) >= 60 && Math.abs(y) > Math.abs(x) * 1.5) { done = time; down(); }
  }, { passive: false });
}

let from = null, swiped = false;
wall.addEventListener("pointerdown", (e) => { from = [e.clientX, e.clientY]; swiped = false; });
wall.addEventListener("pointerup", (e) => {
  if (!from) return;
  const dx = e.clientX - from[0], dy = e.clientY - from[1];
  from = null;
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) { swiped = true; turn(dx < 0 ? 1 : -1); }
  else if (Math.abs(dy) > 60) { swiped = true; wake(); }
});
wall.addEventListener("click", () => { if (!swiped) wake(); swiped = false; });
onPush(wall, turn, wake);
wall.addEventListener("keydown", (e) => {
  if (["Shift", "Control", "Alt", "Meta", "Tab", "Escape"].includes(e.key) || e.metaKey || e.ctrlKey) return;
  e.preventDefault();
  if (e.key === "ArrowRight") turn(1); else if (e.key === "ArrowLeft") turn(-1); else wake();
});
