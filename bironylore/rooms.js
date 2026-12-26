// A page of rooms. The frame at the top holds one room's painting, and under it are only the names that belong to that room.
// Tap a name and the curtain draws with their story, and their own painting behind it if they have one.
import { tellAlone } from "./alone.js";
import { hangCurtain } from "./curtain.js";
import { behind, hallArt, sceneUrl } from "./stamps.js";

const make = (tag, props = {}, ...children) => { const node = Object.assign(document.createElement(tag), props); node.append(...children.flat().filter(Boolean)); return node; };
const status = document.getElementById("status");
const still = matchMedia("(prefers-reduced-motion: reduce)");

/**
 * `rooms` are { id, name, note, art, groups }, a group is { name, items } and an item { id, name, note, face, art }.
 * `body(id)` gives { title, nodes } for the curtain. A page without it has no curtain. `home` is the address of the page with the
 * curtain open, or nothing. A room can have a `view()` of its own instead of its names, and then the arrows go through every room.
 */
export function hangRooms(hall, { rooms, body, home, label }) {
  let at = 0, id = "", order = [], found = null;
  hall.classList.add("rooms-hall", "framed");

  const curtain = !body ? { shown: () => false, open() {}, close() {}, remove() {} } : hangCurtain(hall, {
    sides: [{ get title() { return body(id).title; }, body() {
      const art = own(id);
      return [...body(id).nodes, art && behind(art)].filter(Boolean);
    } }],
    moved() {
      hall.style.minHeight = "";
      const box = curtain.words.firstElementChild;
      if (curtain.shown() && box) {
        const under = hall.classList.contains("keep") && innerWidth <= 700 ? hall.querySelector(".paint").offsetHeight : 0;
        hall.style.minHeight = `${Math.max(hall.offsetHeight, box.offsetHeight + 130 + under)}px`;
      } else if (!curtain.shown()) {
        history.replaceState(null, "", home ? `#${home}` : location.pathname + location.search);
        hang(rooms[at].art);
      }
      label2();
    },
  });
  const all = rooms.flatMap((r, n) => (r.groups ?? []).flatMap((g) => g.items.map((item) => ({ ...item, room: n }))));
  const own = (who) => { const art = all.find((i) => i.id === who)?.art; return art && sceneUrl(art) ? art : ""; };

  function hang(art) {
    if (hall.dataset.art === art) return;
    hallArt(art);
    hall.querySelector(".paint").classList.add("in");
  }

  const doors = make("nav", { className: "doors" }, rooms.map((r, n) => make("button", { type: "button", textContent: r.name, onclick: () => enter(n) })));
  doors.setAttribute("aria-label", label);
  const set = make("section", { className: "set" });

  const tile = (item) => make("li", {}, make("button", { type: "button", id: `at-${item.id}`, onclick: () => open(item.id) }, item.face, make("b", { textContent: item.name }), item.note && make("small", { textContent: item.note })));
  function row({ name, items }) {
    const list = make("ul", { className: items[0].face ? "line-up" : "line-up plain" }, items.map(tile));
    if (!name) return [list];
    const slide = (way, sign, words) => {
      const b = make("button", { type: "button", className: "slide", textContent: sign, onclick: () => list.scrollBy({ left: way * list.clientWidth * 0.8, behavior: still.matches ? "auto" : "smooth" }) });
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
    return [make("h3", {}, name, make("small", { textContent: items.length }), ...sides), list];
  }
  function draw(groups, note) {
    order = groups.flatMap((g) => g.items.map((i) => i.id));
    set.replaceChildren(make("p", { textContent: note }), ...groups.flatMap(row));
  }

  /** Goes to a room: its painting, and its names. */
  function enter(n, { quiet = false } = {}) {
    at = (n + rooms.length) % rooms.length;
    found = null;
    [...doors.children].forEach((b, i) => b.setAttribute("aria-pressed", String(i === at)));
    const door = doors.children[at];
    doors.scrollTo({ left: door.offsetLeft - doors.clientWidth / 2 + door.offsetWidth / 2, behavior: quiet || still.matches ? "auto" : "smooth" });
    if (curtain.shown()) curtain.close(); else hang(rooms[at].art);
    if (rooms[at].view) {
      order = all.map((item) => item.id);
      set.replaceChildren(...[rooms[at].view()].flat());
    } else draw(rooms[at].groups, rooms[at].note);
    if (!quiet) status.textContent = [rooms[at].name, rooms[at].note].filter(Boolean).join(". ");
  }

  /** Draws the curtain with one person's or one thing's story. */
  function open(who) {
    const item = all.find((i) => i.id === who);
    if (!item || !body) return;
    if (!found && item.room !== at) enter(item.room, { quiet: true });
    else if (found && !order.includes(who)) enter(item.room, { quiet: true });
    id = who;
    history.replaceState(null, "", `#${who}`);
    hang(own(who) || rooms[item.room].art);
    curtain.open(0);
    if (hall.getBoundingClientRect().top < -20 || hall.getBoundingClientRect().bottom < innerHeight * 0.5) hall.scrollIntoView({ behavior: still.matches ? "auto" : "smooth" });
  }

  // The arrows and a swipe go to the next painting, or with the curtain drawn to the next story.
  const step = (way) => {
    if (curtain.shown()) open(order[(order.indexOf(id) + way + order.length) % order.length]); else enter(at + way);
  };
  const arrow = (className, d, way) => {
    const b = make("button", { type: "button", className: `arrow ${className}`, onclick: () => step(way) });
    b.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${d}"/></svg>`;
    return b;
  };
  const back = arrow("back", "M10.500 2 4.500 8l6 6", -1), next = arrow("on-to", "M5.500 2l6 6-6 6", 1);
  const label2 = () => {
    const what = curtain.shown() ? "story" : "painting";
    back.setAttribute("aria-label", `The ${what} before`);
    next.setAttribute("aria-label", `The next ${what}`);
  };
  hall.append(back, next);

  let from = null;
  const down = (e) => { from = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; };
  const up = (e) => {
    if (!from) return;
    const dx = e.changedTouches[0].clientX - from[0], dy = e.changedTouches[0].clientY - from[1];
    from = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.6) step(dx < 0 ? 1 : -1);
  };
  // Tapping the painting, or the tassel, reads about somebody in the room.
  const tap = (e) => {
    if (!body || !e.target.closest(".paint") || curtain.shown()) return;
    open(rooms[at].view ? rooms[at].groups[0].items[0].id : id && order.includes(id) ? id : order[0]);
  };
  hall.addEventListener("touchstart", down, { passive: true });
  hall.addEventListener("touchend", up, { passive: true });
  hall.addEventListener("click", tap);

  id = all[0]?.id;
  tellAlone({
    list: () => rooms.map((r) => r.art),
    clear() { curtain.close(); hall.classList.remove("keep"); },
    pick(art) { const n = rooms.findIndex((r) => r.art === art); if (n >= 0 && n !== at) enter(n, { quiet: true }); else hang(rooms[at].art); },
  });
  enter(0, { quiet: true });
  label2();
  return {
    doors, set, open,
    close: () => curtain.close(),
    /** Shows what a search found instead of the room, or the room again with null. */
    find(groups, note) {
      if (!groups) return found && enter(at, { quiet: true });
      found = groups;
      [...doors.children].forEach((b) => b.setAttribute("aria-pressed", "false"));
      draw(groups, note);
      status.textContent = note;
    },
    remove() {
      tellAlone({ list: () => [hall.dataset.art], clear() {}, pick() {} });
      curtain.remove();
      back.remove();
      next.remove();
      hall.style.minHeight = "";
      hall.classList.remove("rooms-hall", "framed");
      hall.removeEventListener("touchstart", down);
      hall.removeEventListener("touchend", up);
      hall.removeEventListener("click", tap);
    },
  };
}
