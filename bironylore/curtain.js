// The velvet curtain. It draws across a painting, which fades behind it, and the longer story comes up on it.
// Nothing covers a painting until somebody asks to read, and "Keep the painting in view" leaves it beside the words.
const make = (tag, props = {}, ...children) => { const node = Object.assign(document.createElement(tag), props); node.append(...children.filter(Boolean)); return node; };

/** One part of a story: a bold line, then the rest. */
export const part = ([lead, text]) => make("p", {}, make("b", { textContent: lead }), ` ${text}`);

/**
 * Hangs a curtain in `host`, the framed box. `sides` are the things to read, each { name, title, body }, where body() gives
 * the nodes to show, or a promise of them. `moved` is told whenever the curtain opens, closes or makes room for the painting.
 */
export function hangCurtain(host, { sides, moved = () => {} }) {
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
    const keep = button(host.classList.contains("keep") ? "Cover the painting" : "Keep the painting in view", () => {
      const kept = host.classList.toggle("keep");
      keep.textContent = kept ? "Cover the painting" : "Keep the painting in view";
      moved();
    });
    host.classList.add("on");
    said.inert = false;
    const nodes = await body();
    if (now !== i) return; // They opened another one while this one was on its way.
    box.append(make("h2", { textContent: title }), ...nodes, make("div", { className: "keys" },
      ...sides.map((side, n) => n !== i && button(side.name, () => open(n))), keep, button("Open the curtain", close)));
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
    moved();
    from?.focus?.({ preventScroll: true });
  }
  const shown = () => host.classList.contains("on");
  host.addEventListener("keydown", (event) => { if (event.key === "Escape" && shown()) { event.stopPropagation(); close(); } });
  return { open, close, shown, words: said };
}

/** Which part of a painting was clicked: 0 on the left, 1 in the middle, 2 on the right. */
export const third = (box, x) => Math.max(0, Math.min(2, Math.floor((x - box.left) / box.width * 3)));

/**
 * Gives a framed card a curtain with the whole story on it. `body` gives the nodes. Returns the button that draws it, and the
 * painting draws it too. The card grows if the story needs more room than the painting and the short words leave.
 */
export function drapeCard(card, title, body, words = "The whole story") {
  const curtain = hangCurtain(card, { sides: [{ name: words, title, body }], moved() {
    card.style.minHeight = "";
    const box = curtain.words.firstElementChild;
    if (!curtain.shown() || !box) return;
    const under = card.classList.contains("keep") && innerWidth <= 700 ? card.querySelector(".paint").offsetHeight : 0; // There the words go under the painting.
    const need = box.offsetHeight + 100 + under;
    if (need > card.clientHeight) card.style.minHeight = `${need}px`;
  } });
  card.classList.add("opens");
  card.addEventListener("click", (event) => {
    const art = card.querySelector(".paint");
    if (!curtain.shown() && art && !event.target.closest("a, button") && event.clientY < art.getBoundingClientRect().bottom) curtain.open(0);
  });
  return make("button", { type: "button", className: "whole", textContent: words, onclick: () => curtain.open(0) });
}

/** The cards written out by hand on the irony and paradoxes pages: the short line stays under the painting, and the rest waits on the curtain. */
export function drapePage() {
  for (const card of document.querySelectorAll(".card.art")) {
    const say = card.querySelector(".sheet>.say"), rest = [...card.querySelectorAll(".sheet>.say~*")];
    if (!say || !rest.length) continue;
    const button = drapeCard(card, card.querySelector("h2").textContent, () => rest);
    say.after(make("div", { className: "acts" }, button));
    rest.forEach((node) => node.remove());
  }
}
