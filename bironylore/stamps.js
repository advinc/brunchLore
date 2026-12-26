// The art on the cards: each one is a painting, with a little engraving of the great it belongs to melting into it.
// art/list.js says who has an engraving, and art/scenes.js who has a painting.
import { ART } from "./art/list.js";
import { NAMES } from "./art/names.js";
import { SCENES } from "./art/scenes.js";

// Last names that are also everyday words or somebody else's first name.
const COMMON = new Set("More Foot James Adams Bacon Mill Kant Locke Behn Benn Russell Parker Franklin".split(" "));
const known = Object.entries(ART).map(([id, [name]]) => ({ id, name, last: name.split(" ").at(-1) }));
// The others only go by their whole name. Horace and Martial could be anybody.
const others = Object.entries(NAMES).map(([id, [name]]) => ({ id, name })).filter(({ id }) => id !== "horace" && id !== "martial");
const painted = Object.keys(SCENES).filter((id) => Object.hasOwn(ART, id));
const says = (text, name) => new RegExp(`(?<![\\p{L}])${name.replace(/[^\p{L}\s]/gu, ".")}(?![\\p{L}])`, "u").test(text);

/** Who goes on a card: the great it talks about, or else always the same one for the same words. */
export function pickGreat(text) {
  const named = known.find(({ name }) => says(text, name)) ?? known.find(({ last }) => last.length > 3 && !COMMON.has(last) && says(text, last))
    ?? others.find(({ name }) => says(text, name));
  if (named) return named.id;
  let hash = 0;
  for (const letter of text) hash = (hash * 31 + letter.codePointAt(0)) >>> 0;
  return painted[hash % painted.length];
}

export const hasStamp = (id) => Object.hasOwn(ART, id);
export const artUrl = (id) => new URL(`art/${id}.webp`, import.meta.url).href;

export const sceneUrl = (id) => (Object.hasOwn(SCENES, id) ? new URL(`art/scenes/${id}.webp`, import.meta.url).href : "");

const make = (tag, props, ...children) => { const node = Object.assign(document.createElement(tag), props); node.append(...children); return node; };

/** The line about a painting: what it is, who made it, and what it has to do with them. */
export function behind(id) {
  const { title, by, file, why } = SCENES[id];
  return make("p", { className: "behind" }, make("a", { href: file, target: "_blank", rel: "noopener", textContent: title }), `, ${by}. ${why}`);
}

/** The painting itself. The line about it says what it is, so it has no description of its own. */
export function paint(id) {
  const img = make("img", { className: "paint", src: sceneUrl(id), alt: "", loading: "lazy" });
  img.style.setProperty("--at", SCENES[id].at);
  return img;
}

/** Puts a great's painting at the top of a page, with its caption. */
export function hallArt(id) {
  const hall = document.querySelector(".hall");
  if (hall.dataset.art === id) return;
  hall.dataset.art = id;
  const img = paint(id);
  img.loading = "eager";
  hall.querySelector(".paint").replaceWith(img);
  hall.querySelector(".behind").replaceWith(behind(id));
}

/** Hangs a card in its great's painting, with their engraving. Without a painting it only gets the engraving. */
export function hang(card, id, options) {
  if (!Object.hasOwn(SCENES, id)) { card.querySelector(".row").before(stamp(id, options)); return card; }
  const sheet = make("div", { className: "sheet" }, stamp(id, options), ...card.childNodes);
  card.classList.add("art");
  card.replaceChildren(paint(id), sheet, behind(id));
  return card;
}

/** An engraving with a name. With `link` it leads to that person's story. Somebody without a picture gets their initial. */
export function stamp(id, { link = true, name = (ART[id] ?? NAMES[id])?.[0], years = (ART[id] ?? NAMES[id])?.[1] } = {}) {
  const face = hasStamp(id) ? make("img", { src: artUrl(id), alt: "", width: 360, height: 450, loading: "lazy" })
    : make("i", { ariaHidden: "true", textContent: name[0] });
  return make(link ? "a" : "div", link ? { className: "stamp", href: new URL(`greats/index.html#${id}`, import.meta.url).href } : { className: "stamp" },
    make("span", {}, face, make("b", { textContent: name }), make("small", { textContent: years })));
}
