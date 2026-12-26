// The irony and paradoxes pages as a gallery: one painting at a time, one line under it, and the whole story on the curtain.
// The cards are written out in the page, so without JavaScript they're all still there to read.
import { hangRooms } from "./rooms.js";

const jump = document.querySelector(".jump");
const cards = [...document.querySelectorAll(".card[id]")].map((card) => {
  const say = card.querySelector(".say"), title = card.querySelector("h2");
  return { id: card.id, card, say, title, name: jump.querySelector(`[href="#${card.id}"]`)?.textContent ?? title.textContent, row: card.querySelector(".row"),
    rest: [...card.querySelectorAll(".say~*")].filter((node) => !node.matches(".behind, .stamp")), art: card.querySelector(".paint")?.getAttribute("src").match(/([a-z-]+)\.webp/)[1] ?? card.dataset.art };
});
const rooms = hangRooms(document.querySelector(".hall"), {
  label: "On this page", story: location.pathname.split("/").at(-2),
  rooms: cards.map((c) => ({ id: c.id, name: c.name, art: c.art, groups: [{ items: [{ id: c.id, name: c.name, art: c.art }] }], view: () => [c.row, c.title, c.say] })),
  body(id) { const c = cards.find((x) => x.id === id); return { title: c.title.textContent, nodes: c.rest }; },
});
for (const { card } of cards) card.remove();
jump.replaceWith(rooms.doors, rooms.set);

function route() {
  const id = location.hash.slice(1);
  if (cards.some((c) => c.id === id)) rooms.open(id);
}
addEventListener("hashchange", route);
route();
