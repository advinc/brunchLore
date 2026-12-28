import { allButton } from "./rail.js";

// The front page in the Compact view: everything under the paintings, folded into rows. Opening one closes the others, the way it works on
// the other BrunchLore sites. The parts of the page move into the rows and back, so what somebody typed or found stays where it is.
const $ = (sel) => document.querySelector(sel);
const make = (tag, props = {}, ...children) => { const node = Object.assign(document.createElement(tag), props); node.append(...children); return node; };

const ROWS = [
  { title: "Look it up", note: "Ketchup, Socrates, straw man", art: "home", parts: () => [$("#look")] },
  { title: "The greats", note: "History’s most ironic writers, comebacks and last words", art: "plato", parts: () => [$("#to-greats")] },
  { title: "Logic", note: "Ten short lessons, and a guide to bad arguments", art: "aristotle", parts: () => [$("#to-logic")] },
  { title: "Irony and paradoxes", note: "Settle the fight, or start one", art: "sophocles", parts: () => [$("#to-ironies")] },
  { title: "Play and museums", note: "Games, and the whole world on a globe", art: "hurston", parts: () => [$("#to-games")] },
  { title: "History is typing", note: "Good questions we haven’t cracked yet", art: "murasaki", parts: () => [$("#board")] },
  { title: "On this device", note: "A true story a day", art: "voltaire", parts: () => [$("#device")] },
  { title: "About b’ironyLore", note: "How it works, and keeping it on your phone", art: "voltaire", parts: () => [$(".about")] },
];

let rows, back = [];
/** Folds the page up, or lays it out again. */
export function fold(on) {
  if (on === Boolean(rows)) return;
  if (!on) {
    for (const [part, place] of back.reverse()) place.replaceWith(part);
    back = [];
    rows.remove();
    rows = null;
    return;
  }
  rows = make("section", { className: "rows wrap", ariaLabel: "The rest of the page" }, ...ROWS.map(({ title, note, art, parts }) => {
    const inside = make("div", { className: "in" });
    for (const part of parts()) {
      const place = document.createComment("");
      part.replaceWith(place);
      back.push([part, place]);
      inside.append(part);
    }
    const row = make("details", {}, make("summary", {}, make("img", { src: new URL(`art/scenes/${art}.webp`, import.meta.url).href, alt: "", loading: "lazy" }),
      make("span", {}, make("b", { textContent: title }), make("small", { textContent: note }))), inside);
    row.setAttribute("name", "one");
    return row;
  }));
  rows.prepend(make("p", { className: "folds" }, allButton(() => [...rows.querySelectorAll(":scope>details,.fold:not([hidden])")].filter((d) => !d.querySelector(":scope>.in>[hidden]:only-child")))));
  $("main").after(rows);
  show();
}

/** A link to something in a row opens that row first. */
function show() {
  const to = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
  const row = to && rows?.contains(to) && to.closest(".rows>details");
  if (!row) return;
  row.open = true;
  to.scrollIntoView();
}
addEventListener("hashchange", show);
// The same link a second time doesn't change the address, so it's heard here.
document.addEventListener("click", (event) => { if (event.target.closest?.('a[href^="#"]')?.hash === location.hash) show(); });
