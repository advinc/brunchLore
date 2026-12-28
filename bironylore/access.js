// The accessibility settings of whoever is reading. The gallery looks the way it always does until somebody turns one on, on their
// device or here, and then every page follows. The rules, and where they come from, are in design/DESIGN.md under "Accessibility".
//
// Browsers tell a page about reduced motion, contrast and forced colors by themselves, and look.css answers those. The rest goes on
// <html> as classes: `big` for text at 1.2 times or more, `bolder`, `shapes` for buttons with an outline, `solid` for less see-through,
// and `calm` for somebody who stopped the movement here.
// The Apple app knows more than a page can. It sets ironyApp.access before the page loads, and calls ironyAccess() with the same when
// it changes: { size, bold, shapes, solid }, where `size` is 1 for the text size that every iPhone comes with (ios/BironyLore/Access.swift).
const root = document.documentElement;
const less = matchMedia("(prefers-reduced-motion: reduce)");
const KEY = "bironylore-calm";
const stored = () => { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } };

/** Used like the media query: whether things should hold still, because the device says so or because of the button on the page. */
export const still = { get matches() { return less.matches || root.classList.contains("calm"); } };
const moved = new Set();
/** Calls `run` when that changes. */
export const onStill = (run) => { moved.add(run); };
const tell = () => { for (const run of moved) run(); };

let size = 0;
/** Sets how big the words are. Everything written is measured in rem, so it all follows. */
function grow(times) {
  if (Math.abs(times - size) < 0.01) return;
  const first = !size;
  size = times;
  root.style.fontSize = times === 1 ? "" : `${times * 100}%`;
  fits();
  if (!first) dispatchEvent(new Event("resize")); // The paintings make room for the words again.
}
/** Counts a bigger font set in the browser, too. */
const fits = () => root.classList.toggle("big", parseFloat(getComputedStyle(root).fontSize) / 16 >= 1.2);

function follow({ size: times, bold, shapes, solid }) {
  if (times) grow(times);
  root.classList.toggle("bolder", Boolean(bold));
  root.classList.toggle("shapes", Boolean(shapes));
  root.classList.toggle("solid", Boolean(solid));
}

const clear = matchMedia("(prefers-reduced-transparency: reduce)");
if (globalThis.ironyApp?.access) {
  follow(globalThis.ironyApp.access);
  globalThis.ironyAccess = follow;
} else {
  root.classList.toggle("solid", clear.matches);
  clear.addEventListener("change", () => root.classList.toggle("solid", clear.matches));
  // On an iPhone or iPad this font is as big as the text size in Settings says, and 17 pixels to begin with. Macs have one too, but it
  // never changes there.
  if (navigator.maxTouchPoints > 0 && CSS.supports("font", "-apple-system-body")) {
    const probe = Object.assign(document.createElement("span"), { ariaHidden: "true", textContent: "M" });
    probe.style.cssText = "font:-apple-system-body;position:absolute;visibility:hidden;pointer-events:none";
    root.append(probe); // Not in the body, which hides everything it has while a painting is alone.
    const look = () => grow(parseFloat(getComputedStyle(probe).fontSize) / 17 || 1);
    look();
    new ResizeObserver(look).observe(probe);
  }
}
fits();

// The way to stop what moves by itself: the light that catches on things in the paintings, the globe and the sky behind it.
root.classList.toggle("calm", stored());
const button = Object.assign(document.createElement("button"), { type: "button", id: "calm" });
const say = () => { button.textContent = root.classList.contains("calm") ? "Let the pictures move" : "Stop the movement"; button.hidden = less.matches; };
button.onclick = () => {
  const on = root.classList.toggle("calm");
  try { if (on) localStorage.setItem(KEY, "1"); else localStorage.removeItem(KEY); } catch { /* It lasts until they leave. */ }
  say();
  tell();
};
less.addEventListener("change", () => { say(); tell(); });
say();
[...document.querySelectorAll(".legal")].at(-1)?.after(button);

// Somebody getting around by keyboard sees a line around the gallery when it has the keyboard's attention. A tap or a click never brings it.
addEventListener("keydown", () => document.documentElement.classList.add("keys"), true);
addEventListener("pointerdown", () => document.documentElement.classList.remove("keys"), true);
