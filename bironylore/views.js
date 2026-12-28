// Classic and Compact, the two views that every BrunchLore site has, with the same two words to switch and one shared memory of the pick.
// Classic is the full gallery: on a phone the painting hangs whole in its own frame, with the words on the wall under it.
// Compact is the closer view: on a phone part of the painting fills a tall frame, with the words inside. On every screen it folds the
// rest of the front page into rows that open one at a time (compact.js). The inner pages look the same in both on a wide screen, so
// they only have the switch on a phone. On a wide screen a tall painting always hangs whole in a tall frame of its own.
import { TALL } from "./art/tall.js";
import { SHOWS } from "./art/shows.js";
import { fold } from "./compact.js";

const root = document.documentElement;
/** Asks for the width itself: during a resize, Safari and the Apple app still give a media query's old answer. */
const small = () => innerWidth <= 700;
const KEY = "lore.view"; // The same one as the other BrunchLore sites, so a pick there counts here too.
const stored = () => { try { return localStorage.getItem(KEY) ?? (localStorage.getItem("bironylore-view") === "close" ? "compact" : null); } catch { return null; } };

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

root.classList.toggle("full", stored() !== "compact");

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

const front = document.getElementById("hold");
if (hall || front) {
  const pick = Object.assign(document.createElement("div"), { className: "views", role: "group", ariaLabel: "Page layout" });
  const say = () => {
    const full = root.classList.contains("full");
    [...pick.children].forEach((b, i) => b.setAttribute("aria-pressed", String(full === !i)));
    if (front) fold(!full);
  };
  pick.append(...["Classic", "Compact"].map((textContent, i) => Object.assign(document.createElement("button"), { type: "button", textContent, onclick() {
    root.classList.toggle("full", !i);
    try { localStorage.setItem(KEY, i ? "compact" : "classic"); } catch { /* It lasts until they leave. */ }
    say();
    tell();
  } })));
  say();
  document.querySelector(".top").append(pick);
}
addEventListener("resize", tell);
