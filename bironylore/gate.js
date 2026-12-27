// One free story a day, on every page. The paintings, their captions, the quizzes and the free books are never behind this.
// A story is known by its address, the same one "Look it up" uses, so one that was opened today stays open everywhere until midnight.
import { onShop, shop } from "./native.js";
import { openPaywall } from "./paywall.js";
import { makePlus } from "./plus.js";

export const plus = makePlus({ shop });

const watching = new Set();
/** Calls `run` whenever a story was opened or a plan began or ended. Returns how to stop. */
export function onPlus(run) { watching.add(run); return () => watching.delete(run); }
const tell = () => { for (const run of [...watching]) run(); };
onShop(tell);
plus.refresh().then(tell);
// Somebody who left the page open overnight comes back to a new free story.
let had = plus.left();
globalThis.document?.addEventListener("visibilitychange", () => { if (plus.left() !== had) tell(); });
watching.add(() => { had = plus.left(); });

/** Counts a story as read. */
export function opened(story) { plus.count(story); tell(); }

/** Opens the page with the plans. `then` runs once a plan is on. */
export const paywall = (then = () => {}) => openPaywall(plus, { unlocked() { tell(); then(); } });

/** The button in front of a story. It says whether this would be today's free one, and read() runs once it may be read. */
export function door(story, words, read) {
  const button = Object.assign(document.createElement("button"), { type: "button", className: "door", textContent: words });
  button.append(" ", Object.assign(document.createElement("small"), { textContent: plus.left() ? "today’s free story" : "with Plus" }));
  button.onclick = () => {
    if (!plus.may(story)) return void paywall(read);
    opened(story);
    read();
  };
  return button;
}
