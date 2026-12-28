// Two rules that every BrunchLore site keeps. The cards of one topic sit in one row that scrolls sideways, so a card never ends up alone on a
// second line. And every long list starts folded, with one button that opens or closes all of it.
import { still } from "./access.js";

/** The arrows for a row that scrolls sideways. They hide when everything fits. A finger, a trackpad and the Tab key move the row too. */
export function rail(list, name) {
  const slide = (way, sign, words) => {
    const b = Object.assign(document.createElement("button"), { type: "button", className: "slide", textContent: sign, onclick: () => list.scrollBy({ left: way * list.clientWidth * 0.8, behavior: still.matches ? "auto" : "smooth" }) });
    b.setAttribute("aria-label", `${words} in ${name}`);
    return b;
  };
  const sides = [slide(-1, "‹", "Back"), slide(1, "›", "More")];
  const check = () => {
    const over = list.scrollWidth - list.clientWidth > 4;
    sides[0].hidden = sides[1].hidden = !over;
    sides[0].disabled = list.scrollLeft < 4;
    sides[1].disabled = list.scrollLeft > list.scrollWidth - list.clientWidth - 4;
  };
  list.addEventListener("scroll", check, { passive: true });
  new ResizeObserver(check).observe(list);
  return sides;
}

/** "Expand all", or "Collapse all" once everything is open. `folds()` gives the <details> it works on. */
export function allButton(folds) {
  const b = Object.assign(document.createElement("button"), { type: "button", className: "all" });
  const open = () => { const all = [...folds()]; return all.length > 0 && all.every((d) => d.open); };
  const say = () => { b.textContent = open() ? "Collapse all" : "Expand all"; };
  b.onclick = () => {
    const on = !open();
    for (const d of folds()) {
      if (d.name) { d.dataset.one = d.name; d.name = ""; } // Folds that close each other can't all be open.
      d.open = on;
      if (!on && d.dataset.one) d.name = d.dataset.one;
    }
    say();
  };
  // Hears every fold on the page, also the ones that come later. A button that has left the page stops listening.
  const hear = () => { if (b.isConnected) say(); else if (b.dataset.up) document.removeEventListener("toggle", hear, true); };
  document.addEventListener("toggle", hear, true);
  new Promise(requestAnimationFrame).then(() => { b.dataset.up = "1"; });
  say();
  return b;
}
