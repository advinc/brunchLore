// The three cards somebody sees the first time they open the app or the browser extension. The website goes straight to the gallery.
import { SCENES } from "./art/scenes.js";

const SEEN = "bironylore.welcome";
const C = "https://commons.wikimedia.org/wiki/File:";
const cards = (onPhone) => [
  { id: "home", at: "50% 55%", caption: { file: `${C}%22The_School_of_Athens%22_by_Raffaello_Sanzio_da_Urbino.jpg`, title: "The School of Athens", by: "Raphael, 1509 to 1511" }, toast: true,
    title: "Say what’s ironic.", say: "Finish the line “Hey chat, isn’t it ironic that…” with anything that happened to you." },
  { id: "socrates", at: "67% 50%", title: "Oh, it gets better.", say: "Back comes a true story in a few lines, with the irony drawn out and a link to more. Swipe for another twist, up to six." },
  { id: "voltaire", at: "37% 50%", title: "The art talks, too.",
    say: onPhone ? "Swipe up and a painting tells its story. Tap it and the curtain draws. There’s a new one every day on your widget and your wrist." : "Scroll and a painting tells its story. Click it and the curtain draws. Open it again whenever you miss the view." },
];

const el = (tag, props = {}, ...children) => { const node = Object.assign(document.createElement(tag), props); node.append(...children.filter(Boolean)); return node; };

/** Shows the cards once. `onPhone` says whether there is a widget and a watch to mention. */
export function welcome({ onPhone = false, storage = localStorage } = {}) {
  try { if (storage.getItem(SEEN)) return null; storage.setItem(SEEN, "1"); } catch { return null; } // Better never than every time.
  const all = cards(onPhone);
  const dialog = el("dialog", { className: "pay welcome", ariaLabel: "Welcome to b’ironyLore" });
  const rail = el("div", { className: "welcome-rail" }, ...all.map((card, i) => {
    const { file, title, by } = card.caption ?? SCENES[card.id];
    const art = el("img", { className: "welcome-art", src: new URL(`art/scenes/${card.id}.webp`, import.meta.url).href, alt: "" });
    art.style.objectPosition = card.at;
    const next = el("button", { type: "button", className: "main", textContent: i < all.length - 1 ? "Next" : "Start asking",
      onclick: () => (i < all.length - 1 ? show(i + 1) : dialog.close()) });
    return el("section", { ariaLabel: `Card ${i + 1} of ${all.length}` }, art, el("div", { className: "welcome-words" },
      card.toast && el("img", { className: "toast", src: new URL("icons/toast.webp", import.meta.url).href, alt: "" }),
      el("h2", { tabIndex: -1, textContent: card.title }), el("p", {}, card.say),
      el("div", { className: "welcome-go" }, el("span", { textContent: `${i + 1} of ${all.length}` }), next),
      el("p", { className: "behind" }, el("a", { href: file, target: "_blank", rel: "noopener", textContent: title }), `, ${by}`)));
  }));
  const show = (i) => {
    const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
    rail.scrollTo({ left: i * rail.clientWidth, behavior: calm ? "auto" : "smooth" });
    rail.children[i].querySelector("h2").focus({ preventScroll: true });
  };
  dialog.append(rail, el("div", { className: "pay-frame" }));
  dialog.onclose = () => dialog.remove();
  document.body.append(dialog);
  dialog.showModal();
  rail.querySelector("h2").focus({ preventScroll: true });
  return dialog;
}
