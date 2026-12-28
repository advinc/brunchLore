// The three cards somebody sees the first time they open the app or the browser extension. The website shows a short welcome instead,
// which offers the same three and two more as a walkthrough, in the words and the order
// that BrothLore has. "Take the Walkthrough" at the bottom of the front page opens it again.
import { still } from "./access.js";
import { SCENES } from "./art/scenes.js";

const SEEN = "bironylore.welcome";
const C = "https://commons.wikimedia.org/wiki/File:";
const cards = (onPhone) => [
  { id: "home", at: "50% 55%", caption: { file: `${C}%22The_School_of_Athens%22_by_Raffaello_Sanzio_da_Urbino.jpg`, title: "The School of Athens", by: "Raphael, 1509 to 1511" }, toast: true,
    title: "Say what’s ironic.", say: "Finish the line “Hey chat, isn’t it ironic that…” with anything that happened to you." },
  { id: "socrates", at: "67% 50%", title: "Oh, the irony.", say: "Back comes a true story in a few lines, with the irony drawn out and a link to more. One a day is free." },
  { id: "voltaire", at: "37% 50%", title: "The art talks, too.",
    say: onPhone ? "Swipe up and a painting tells its story. Tap it and the curtain draws. There’s a new one every day on your widget and your wrist." : "Scroll and a painting tells its story. Click it and the curtain draws. Open it again whenever you miss the view." },
];

const TOUCH = "Swipe up and a painting tells its story. Tap it and the curtain draws. Swipe sideways for the next one.";
const HELLO = { title: "Welcome to b’ironyLore", say: "Tell it what’s ironic, and it answers with true history. The rest is an art gallery, free to wander." };
const el = (tag, props = {}, ...children) => { const node = Object.assign(document.createElement(tag), props); node.append(...children.filter(Boolean)); return node; };

const seen = (storage) => { try { if (storage.getItem(SEEN)) return true; storage.setItem(SEEN, "1"); return false; } catch { return true; } }; // Better never than every time.

/** Shows the cards once. `onPhone` says whether there is a widget and a watch to mention. */
export function welcome({ onPhone = false, storage = localStorage } = {}) {
  return seen(storage) ? null : open(cards(onPhone));
}

/** The website's welcome, once: what this is, a walkthrough, or straight in. `id` is the painting that was up when they tapped. */
export function hello({ id = "home", storage = localStorage } = {}) {
  return seen(storage) ? null : open([{ ...HELLO, id, hello: true }, ...tourCards()], true);
}

/** The walkthrough on its own, for whoever asks for it. */
export const tour = () => open(tourCards(), true);

function tourCards() {
  const all = cards(false);
  if (matchMedia("(pointer:coarse)").matches) all[2].say = TOUCH;
  return [...all,
    { id: "plato", title: "Meet the Greats", say: "History’s most ironic and philosophical writers, with free books. There’s a logic course, games and a globe of museums, too.", go: ["greats/index.html", "See the Greats"] },
    { id: "hurston", title: "Make It Yours", say: "Classic is the full gallery, and Compact folds it up. Want this again? Take the Walkthrough is at the bottom of the page." }];
}

/** Hangs the cards. On the website (`web`) each painting is whole, in its own frame. */
function open(all, web = false) {
  const steps = all.filter((card) => !card.hello).length;
  const dialog = el("dialog", { className: `pay welcome${web ? " whole" : ""}`, ariaLabel: "Welcome to b’ironyLore" });
  const rail = el("div", { className: "welcome-rail" }, ...all.map((card, i) => {
    const { file, title, by } = card.caption ?? SCENES[card.id] ?? cards()[0].caption;
    const step = i + 1 - (all.length - steps);
    const art = el("img", { className: "welcome-art", src: new URL(`art/${web ? "whole" : "scenes"}/${card.id}.webp`, import.meta.url).href, alt: "" });
    art.style.objectPosition = card.at ?? "";
    const next = el("button", { type: "button", className: "main", textContent: card.hello ? "Take the Walkthrough" : i < all.length - 1 ? "Next" : web ? "Start" : "Start asking",
      onclick: () => (i < all.length - 1 ? show(i + 1) : dialog.close()) });
    const before = web && step > 1 && el("button", { type: "button", textContent: "Back", onclick: () => show(i - 1) });
    const go = card.go && el("p", {}, el("a", { href: card.go[0], textContent: `${card.go[1]} ›` }));
    const skip = web && i < all.length - 1 && el("button", { type: "button", textContent: "Skip", onclick: () => dialog.close() });
    return el("section", { ariaLabel: card.hello ? "Welcome" : `${web ? "Step" : "Card"} ${step} of ${steps}` }, web ? el("div", { className: "welcome-hung" }, art) : art, el("div", { className: "welcome-words" },
      card.toast && el("img", { className: "toast", src: new URL("icons/toast.webp", import.meta.url).href, alt: "" }),
      el("h2", { tabIndex: -1, textContent: card.title }), el("p", {}, card.say), go,
      el("div", { className: "welcome-go" }, !card.hello && el("span", { textContent: `${web ? "Step " : ""}${step} of ${steps}` }), before, next, skip),
      el("p", { className: "behind" }, el("a", { href: file, target: "_blank", rel: "noopener", textContent: title }), `, ${by}`)));
  }));
  const show = (i) => {
    const calm = still.matches;
    rail.children[i].inert = false;
    rail.scrollTo({ left: i * rail.clientWidth, behavior: calm ? "auto" : "smooth" });
    rail.children[i].querySelector("h2").focus({ preventScroll: true });
  };
  if (web) dialog.onkeydown = ({ key }) => {
    const to = Math.round(rail.scrollLeft / rail.clientWidth) + (key === "ArrowRight" ? 1 : key === "ArrowLeft" ? -1 : NaN);
    if (rail.children[to]) show(to);
  };
  dialog.append(rail, web ? "" : el("div", { className: "pay-frame" }));
  dialog.onclose = () => {
    dialog.remove();
    if (web) document.getElementById(document.documentElement.classList.contains("alone") ? "alone" : "rail")?.focus({ preventScroll: true });
  };
  document.body.append(dialog);
  dialog.showModal();
  rail.querySelector("h2").focus({ preventScroll: true });
  // A screen reader or the Tab key stays on the card that shows, whether they swiped to it or pressed Next.
  if (web) {
    const watch = new IntersectionObserver((all) => { for (const { target, isIntersecting } of all) target.inert = !isIntersecting; }, { root: rail, threshold: 0.5 });
    for (const card of rail.children) watch.observe(card);
  }
  return dialog;
}
