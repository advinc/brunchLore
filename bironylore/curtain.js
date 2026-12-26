// The velvet curtain. It draws across a painting, which fades behind it, and the longer story comes up on it.
// Nothing covers a painting until somebody asks to read, and the small picture frame leaves it beside the words.
import { hangCords } from "./cords.js";

const make = (tag, props = {}, ...children) => { const node = Object.assign(document.createElement(tag), props); node.append(...children.filter(Boolean)); return node; };

/** One part of a story: a bold line, then the rest. */
export const part = ([lead, text]) => make("p", {}, make("b", { textContent: lead }), ` ${text}`);

/**
 * Hangs a curtain in `host`, the framed box. `sides` are the things to read, each { name, title, body }, where body() gives
 * the nodes to show, or a promise of them. `moved` is told whenever the curtain opens, closes or makes room for the painting.
 * `pull` takes the place of opening it when the tassel is pulled.
 */
export function hangCurtain(host, { sides, moved = () => {}, pull = null }) {
  const said = make("div", { className: "curtain-words", inert: true, tabIndex: -1 });
  const drapes = ["l", "r"].map((side) => make("i", { className: `drape ${side}`, ariaHidden: "true" }));
  host.append(...drapes, said);
  let from = null, now = -1;

  const button = (textContent, onclick) => make("button", { type: "button", textContent, onclick });
  async function open(i, { quick = shown(), focus = true } = {}) {
    if (!shown()) from = document.activeElement;
    now = i;
    const box = make("div", { className: "box" }), { title, body } = sides[i];
    box.style.setProperty("--wait", quick ? "0s" : "1.3s");
    host.classList.add("on");
    said.inert = false;
    const nodes = await body();
    if (now !== i) return; // They opened another one while this one was on its way.
    box.append(make("h2", { textContent: title }), ...nodes, sides.length > 1 && make("div", { className: "keys" },
      ...sides.map((side, n) => n !== i && button(side.name, () => open(n)))) || "");
    say();
    [...box.children].forEach((node, n) => node.style.setProperty("--n", n));
    said.replaceChildren(box);
    said.scrollTop = 0;
    moved();
    if (focus) said.focus({ preventScroll: true });
  }
  function close() {
    if (!shown()) return;
    now = -1;
    host.classList.remove("on");
    said.inert = true;
    say();
    moved();
    from?.focus?.({ preventScroll: true });
  }
  const shown = () => host.classList.contains("on");
  host.addEventListener("keydown", (event) => { if (event.key === "Escape" && shown()) { event.stopPropagation(); close(); } });
  const cords = hangCords(host, {
    pull: () => (shown() ? close() : pull ? pull() : open(sides.length > 1 ? 1 : 0)),
    keep: () => { host.classList.toggle("keep"); say(); moved(); },
  });
  const say = () => cords.show(shown(), host.classList.contains("keep"));
  const remove = () => { host.classList.remove("on", "keep"); [...drapes, said].forEach((node) => node.remove()); cords.remove(); };
  return { open, close, shown, words: said, remove };
}

/** Which part of a painting was clicked: 0 on the left, 1 in the middle, 2 on the right. */
export const third = (box, x) => Math.max(0, Math.min(2, Math.floor((x - box.left) / box.width * 3)));
