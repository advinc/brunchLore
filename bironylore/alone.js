// The first thing anybody sees on a page: one whole painting in its frame, and not a word on the screen. Swipe or use the arrow
// keys for the next painting. A tap, a click, a scroll or any other key, and the painting settles into the page and the words come
// with it. The little gold picture in the corner, or Escape, goes back to just the painting from anywhere.
import { SCENES } from "./art/scenes.js";
import { JUST } from "./cords.js";
import { full } from "./views.js";

const root = document.documentElement;
const wall = document.getElementById("alone");
const box = wall.querySelector(".alone-box");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const url = (id) => new URL(`art/whole/${id}.webp`, import.meta.url).href;
const nameOf = (id) => (id === "home" ? "The School of Athens, by Raphael" : SCENES[id] ? `${SCENES[id].title}, by ${SCENES[id].by}` : "A painting");

let now = wall.dataset.art; // The painting on the wall.
let shape = 1.5;
let told;
/** Settles once the words have come out, or right away if somebody came for something in particular. */
export const woken = new Promise((done) => { told = done; });

const frame = () => parseFloat(getComputedStyle(box, "::after").borderTopWidth) || 16;
const hall = document.querySelector(".hall");
// What the page says about itself: which paintings to swipe through, which one it has up, what to do when one is chosen,
// and where the painting goes when the words come.
const page = {
  list: () => [now],
  up: () => hall?.dataset.art ?? now,
  pick() {},
  clear() {},
  place() {
    const hung = hall.querySelector(".hung");
    if (full() && hung) { const box = hung.getBoundingClientRect(); return { box, tall: box.height - 2 * frame() }; }
    const art = hall.querySelector(".paint").getBoundingClientRect(), box = hall.getBoundingClientRect(); return { box, tall: art.height - frame() };
  },
};
export const tellAlone = (more) => Object.assign(page, more);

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

/** Puts a painting up on the wall, once it has arrived. */
async function put(id, fresh) {
  now = id;
  wall.setAttribute("aria-label", `${nameOf(id)}. Press Enter for the words, or an arrow key for the next painting.`);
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
  const list = page.list(), n = list.indexOf(now) + way;
  if (n >= 0 && n < list.length) put(list[n]);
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
    told(); // Before the page is uncovered, so the welcome cards come up without a flash of it.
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
  wall.focus({ preventScroll: true });
}
// The widget and the reminder can send somebody to one story while the painting is up, and then the story comes first here too.
addEventListener("hashchange", () => {
  if (location.hash.length < 2 || !root.classList.contains("alone")) return;
  root.classList.remove("alone", "waking", "woken");
  told();
});
addEventListener("resize", () => { if (root.classList.contains("alone") && !root.classList.contains("waking")) hangNow(); });

let from = null, swiped = false, rest = 0;
wall.addEventListener("pointerdown", (e) => { from = [e.clientX, e.clientY]; swiped = false; });
wall.addEventListener("pointerup", (e) => {
  if (!from) return;
  const dx = e.clientX - from[0], dy = e.clientY - from[1];
  from = null;
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) { swiped = true; turn(dx < 0 ? 1 : -1); }
  else if (Math.abs(dy) > 60) { swiped = true; wake(); }
});
wall.addEventListener("click", () => { if (!swiped) wake(); swiped = false; });
wall.addEventListener("wheel", (e) => {
  e.preventDefault();
  // One push on a trackpad sends many of these, so they count once until it rests.
  const rested = Date.now() - rest > 250;
  rest = Date.now();
  if (!rested) return;
  if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) turn(e.deltaX > 0 ? 1 : -1); else wake();
}, { passive: false });
wall.addEventListener("keydown", (e) => {
  if (["Shift", "Control", "Alt", "Meta", "Tab", "Escape"].includes(e.key) || e.metaKey || e.ctrlKey) return;
  e.preventDefault();
  if (e.key === "ArrowRight") turn(1); else if (e.key === "ArrowLeft") turn(-1); else wake();
});
