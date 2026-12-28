// Two ways to see a painting on a phone. The full gallery hangs it whole in its own frame, with the words on the wall under it.
// The closer view fills a tall frame with part of it, with the words inside. A small gold icon goes from one to the other, and the
// phone remembers which. Wider screens only have the one view, so there's no icon. There, a tall painting always hangs whole in a
// tall frame of its own, since a wide one would cut most of it away.
import { TALL } from "./art/tall.js";
import { SHOWS } from "./art/shows.js";
import { SWAP } from "./cords.js";

const root = document.documentElement;
/** Asks for the width itself: during a resize, Safari and the Apple app still give a media query's old answer. */
const small = () => innerWidth <= 700;
const KEY = "bironylore-view";
const stored = () => { try { return localStorage.getItem(KEY); } catch { return null; } };

/** The wall above a painting, where the icons hang. */
export const HEAD = 66;
export const full = () => small() && root.classList.contains("full");
const hall = document.querySelector(".hall[data-art]:not(.world)");
const upright = () => Boolean(hall) && !small() && TALL.has(hall.dataset.art);
/** Whether the painting on this page hangs whole in a frame of its own shape. */
export const whole = () => full() || upright();
const told = [];
/** Calls `then` when somebody picks the other view, and when the screen gets a new size. */
export const onView = (then) => { told.push(then); };
const tell = () => told.forEach((then) => then());

/** How big a painting of this shape hangs: the whole of it, as wide as there's room for and no taller than `tall`. */
export function fit(shape, room, tall) {
  const w = Math.min(room, tall * shape);
  return { w, h: w / shape };
}
export const wholeUrl = (id) => new URL(`art/whole/${id}.webp`, import.meta.url).href;

root.classList.toggle("full", stored() !== "close");

if (hall) {
  const img = Object.assign(new Image(), { alt: "", draggable: false });
  const hung = Object.assign(document.createElement("div"), { className: "hung" });
  hung.append(img);
  hall.prepend(hung);
  const size = () => {
    if (!whole()) return;
    const f = parseFloat(getComputedStyle(hung, "::after").borderTopWidth) || 13;
    const { w, h } = fit(img.naturalWidth / img.naturalHeight || 1.5, innerWidth - 12 - 2 * f, innerHeight * (full() ? 0.56 : 0.66));
    Object.assign(hung.style, { width: `${w + 2 * f}px`, height: `${h + 2 * f}px` });
    hall.style.setProperty("--hung", `${h + 2 * f}px`);
  };
  const put = () => { hall.querySelector(".paint").alt = img.alt = SHOWS[hall.dataset.art] ?? ""; hall.classList.toggle("upright", upright()); if (whole() && img.src !== wholeUrl(hall.dataset.art)) img.src = wholeUrl(hall.dataset.art); size(); };
  img.addEventListener("load", size);
  new MutationObserver(put).observe(hall, { attributeFilter: ["data-art"] });
  onView(put);
  put();
}

if (hall || document.getElementById("hold")) {
  const swap = Object.assign(document.createElement("button"), { type: "button", id: "swap", className: "cord", innerHTML: SWAP });
  const say = () => { swap.title = root.classList.contains("full") ? "See it closer" : "See the whole painting"; swap.setAttribute("aria-label", swap.title); };
  swap.onclick = () => {
    const on = root.classList.toggle("full");
    try { localStorage.setItem(KEY, on ? "full" : "close"); } catch { /* It lasts until they leave. */ }
    say();
    tell();
  };
  say();
  document.body.append(swap);
}
addEventListener("resize", tell);
