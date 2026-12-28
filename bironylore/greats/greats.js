import { STANDINGS } from "../lore.js";
import { SCENES } from "../art/scenes.js";
import { artUrl, behind, hallArt, hasStamp, sceneUrl, stamp } from "../stamps.js";
import { allButton, rail } from "../rail.js";
import { hangRooms } from "../rooms.js";
import { ERAS, bornIn, bookLink, booksLink, borrowLink, eraOf, filterPeople, matches, plain, readRow, wikiLink } from "./find.js";

const page = document.getElementById("page");
const status = document.getElementById("status");
const LABELS = { ...STANDINGS, fake: "Fake quote" };
const KINDS = ["ironic", "sarcastic", "comedic", "philosophical"];

/** Builds an element. Text always goes in as text, never as markup. */
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.flat().filter(Boolean));
  return node;
}

/** A link. Other websites open in a new tab, so they never replace the app in the Chrome side panel. */
function link(href, textContent, className = "") {
  const node = el("a", { href, textContent, className });
  if (/^https:/.test(href)) Object.assign(node, { target: "_blank", rel: "noopener" });
  return node;
}

const files = {};
/** A data file, fetched once and only when a tab needs it. */
function get(name) {
  files[name] ??= fetch(name).then((r) => { if (!r.ok) throw new Error(`${name}: ${r.status}`); return r.json(); })
    .catch((error) => { delete files[name]; throw error; });
  return files[name];
}

const chip = (standing) => el("span", { className: `chip ${standing}`, textContent: LABELS[standing] });
const sourceLine = (sources) => el("p", { className: "from" }, "Source: ", sources.flatMap(({ name, url }, i) => [i ? ", " : "", link(url, name)]));

// ---- The greats ----------------------------------------------------------------

function reading(p) {
  const rows = [];
  if (p.read) rows.push(el("li", {}, link(p.read.url, `Read ${p.read.title} free`), p.read.note && el("span", { textContent: ` ${p.read.note}` })));
  if (p.more) rows.push(el("li", {}, link(p.more, "All their free books")));
  if (!p.read && !p.more && p.born > 1860) rows.push(el("li", {}, link(borrowLink(p.name), "Borrow their books"), el("span", { textContent: " still in copyright, so try a library" })));
  if (p.deeper) rows.push(el("li", {}, link(p.deeper, "Go deeper"), el("span", { textContent: " Stanford's free philosophy encyclopedia" })));
  return rows.length && el("ul", { className: "links" }, rows);
}

const inside = (p) => [el("p", { textContent: p.story }), el("p", { className: "twist", textContent: p.twist }), reading(p), sourceLine(p.sources)];

/** The little picture by a name. It leaves the page out of it: the name is right there. */
const thumb = (p) => (hasStamp(p.id) ? el("img", { className: "thumb", src: artUrl(p.id), alt: "", width: 48, height: 60, loading: "lazy" })
  : el("i", { className: "thumb", ariaHidden: "true", textContent: p.name[0] }));

/** Waits for a pause in typing. */
function later(run, ms = 120) {
  let timer;
  return () => { clearTimeout(timer); timer = setTimeout(run, ms); };
}

function searchBox(label, oninput) {
  const box = el("input", { type: "search", className: "find", placeholder: label, oninput, autocomplete: "off", spellcheck: false });
  box.setAttribute("aria-label", label);
  return box;
}

// Each time in history is a room with its own painting, and the people in it stand together by where they lived.
const ERA_ART = { ancient: "plato", medieval: "rumi", early: "shakespeare", modern: "voltaire", recent: "hurston" };
const REGIONS = ["Europe", "Middle East", "Africa", "South Asia", "East Asia", "Americas"];
const tile = (p) => ({ id: p.id, name: p.name, note: p.years, face: thumb(p), art: p.id });
let rooms;

async function greats() {
  const { people } = await get("people.json");
  const byRegion = (found) => REGIONS.map((name) => ({ name, items: found.filter((p) => p.region === name).map(tile) })).filter((g) => g.items.length);
  const kinds = new Set();
  const search = searchBox("Find a name, a place or a donkey", later(() => find()));
  const find = () => {
    const query = search.value.trim();
    if (!query && !kinds.size) return rooms.find(null);
    const found = filterPeople(people, { query, kinds: [...kinds] });
    rooms.find(ERAS.map((e) => ({ name: e.name, items: found.filter((p) => eraOf(p) === e.id).map(tile) })).filter((g) => g.items.length),
      found.length ? `${found.length} of ${people.length} people` : "Nobody fits. History is large, but it isn't that large.");
  };
  const toggles = KINDS.map((kind) => {
    const button = el("button", { type: "button", textContent: kind[0].toUpperCase() + kind.slice(1), onclick: () => {
      if (!kinds.delete(kind)) kinds.add(kind);
      button.setAttribute("aria-pressed", kinds.has(kind));
      find();
    } });
    button.setAttribute("aria-pressed", "false");
    return button;
  });
  rooms = hangRooms(document.querySelector(".hall"), {
    label: "When they lived", story: "greats",
    rooms: ERAS.map((e) => {
      const here = people.filter((p) => eraOf(p) === e.id);
      return { id: e.id, name: e.name, note: `${here.length} people, ${e.when}`, art: ERA_ART[e.id], groups: byRegion(here) };
    }),
    body(id) {
      const p = people.find((q) => q.id === id);
      return { title: p.name, nodes: [el("div", { className: "row" }, chip(p.standing), el("span", { className: "depth", textContent: `${p.years} · ${p.place}` }), el("span", { className: "depth", textContent: p.kinds.join(", ") })), ...inside(p).filter(Boolean)] };
    },
  });
  const anybody = el("button", { type: "button", className: "main", textContent: "Meet somebody", onclick: () => rooms.open(people[Math.floor(Math.random() * people.length)].id) });
  page.replaceChildren(el("h1", { textContent: "They started it" }), rooms.doors, rooms.set,
    el("div", { className: "seek" }, search, el("div", { className: "filters" }, toggles, anybody)),
    el("p", { className: "intro", textContent: "The most ironic, sarcastic, funny and thoughtful people who ever picked up a pen, from ancient Egypt to now. Each one comes with a story, a note on how far to trust it and, where there is one, a free book." }));
}

// ---- Comebacks and last words --------------------------------------------------

const quoted = (e) => [el("div", { className: "row" }, chip(e.standing), el("span", { className: "depth", textContent: e.when })),
  el("p", { textContent: e.story }), el("blockquote", { textContent: /^\[/.test(e.line) ? e.line : `“${e.line}”` }),
  el("p", { className: "twist", textContent: e.after }), e.person && el("p", {}, link(`#${e.person}`, "More about them")), sourceLine(e.sources)].filter(Boolean);

/** Quotes in rooms: how far to trust them, and anything else in `more`. */
function quoteRooms(entries, arts, home, more = []) {
  const tile = (e) => ({ id: e.id, name: e.who, note: e.when, face: thumb({ id: e.person ?? "", name: e.who.replace(/^The /, "") }), art: e.person });
  const some = (n) => `${n} ${n === 1 ? "quote" : "quotes"}`;
  const sure = [["record", "They really said it"], ["disputed", "Historians argue"], ["gossip", "Rumor has it"], ["fake", "They never said it"]]
    .map(([id, name]) => ({ id, name, items: entries.filter((e) => e.standing === id) }));
  const all = [...entries, ...more.flatMap((m) => m.items)];
  rooms = hangRooms(document.querySelector(".hall"), {
    label: "How far to trust them", home, story: "greats",
    rooms: [...sure, ...more].filter((r) => r.items.length).map(({ id, name, note, items }, i) => ({ id, name, note: note ?? some(items.length), art: arts[i], groups: [{ items: items.map(tile) }] })),
    body(id) { const e = all.find((x) => x.id === id); return { title: e.who, nodes: quoted(e) }; },
  });
  return [rooms.doors, rooms.set];
}

async function comebacks() {
  const { comebacks: all } = await get("lines.json");
  page.replaceChildren(el("h1", { textContent: "The best comebacks in history" }), ...quoteRooms(all, ["voltaire", "socrates", "twain", "lewis-carroll"], "comebacks"),
    el("p", { className: "intro", textContent: "The French call it staircase wit: the perfect reply, thought of on the way out. These people thought of it in time. Some of them had help from later writers, so the fakes are marked." }));
}

async function lastWords() {
  const { last, graves } = await get("lines.json");
  page.replaceChildren(el("h1", { textContent: "Famous last words" }),
    ...quoteRooms(last, ["socrates", "sophocles", "aeschylus", "cervantes", "plutarch"], "last-words", [{ id: "stone", name: "Written in stone", note: "Epitaphs, for people who planned ahead", items: graves }]),
    el("p", { className: "intro", textContent: "Nobody gets to check their own. Most of these were written down by somebody else in the room, or somebody who wished they had been." }));
}

// ---- The portrait wall -----------------------------------------------------------

async function stamps() {
  const [{ people }, credits] = await Promise.all([get("people.json"), get("../art/credits.json")]);
  const have = people.filter((p) => hasStamp(p.id));
  page.replaceChildren(el("h1", { textContent: "The portrait wall" }),
    el("p", { className: "intro", textContent: "This app wouldn’t exist without them. Here is everybody whose picture is free to use, oldest first. Tap one for the story." }),
    el("div", { className: "set" }, ERAS.map((e) => [e, have.filter((p) => eraOf(p) === e.id)]).filter(([, here]) => here.length).flatMap(([e, here]) => {
      const row = el("div", { className: "line-up faces" }, here.map((p) => stamp(p.id)));
      return [el("h3", { ariaLevel: "2" }, e.name, el("small", { textContent: here.length }), rail(row, e.name)), row];
    })),
    el("p", { className: "folds" }, allButton(() => page.querySelectorAll(".fold"))),
    fold("Where the pictures come from", el("p", {}, "Each one is a real portrait, statue or drawing. We cut it out and turned it into an engraving. Where the license says Share Alike, our version is shared under the same license."),
    el("ul", { className: "everyone" }, have.map((p) => {
      const { by, license, terms, file } = credits[p.id];
      return el("li", {}, el("div", {}, link(file, p.name), el("small", { textContent: by })), terms ? link(terms, license) : el("span", { textContent: license }));
    }))),
    fold("The paintings behind the cards", el("ul", { className: "everyone" }, Object.values(SCENES).map(({ title, by, why, file, license = "Public domain", terms }) =>
      el("li", {}, el("div", {}, link(file, title), el("small", { textContent: `${by}. ${why}` })), terms ? link(terms, license) : el("span", { textContent: license }))))));
}
const fold = (title, ...inside) => el("details", { className: "fold" }, el("summary", { textContent: title }), ...inside);

// ---- Every philosopher ---------------------------------------------------------

function drawRow(row) {
  return el("li", {}, el("div", {}, link(wikiLink(row), row.name), el("small", { textContent: [row.years, row.about].filter(Boolean).join(" · ") })),
    (row.gutenberg || row.great) && el("div", { className: "extras" },
      row.great && link(`#${row.great}`, "Their story"), row.gutenberg && link(booksLink(row.gutenberg), "Free books")));
}

/** Splits the long list into the same times in history. It's in order already, so each row only has to say when a time begins. */
function byEra(rows) {
  const parts = ERAS.map((e) => ({ ...e, rows: [] })), undated = { id: "undated", name: "Nobody wrote it down", when: "dates unknown", rows: [] };
  let n = 0;
  for (const row of rows) {
    const born = bornIn(row.years);
    if (born === null) { (row.years ? parts[n] : undated).rows.push(row); continue; }
    while (n < ERAS.length - 1 && born >= ERAS[n + 1].from) n += 1;
    parts[n].rows.push(row);
  }
  return [...parts, undated].filter((p) => p.rows.length);
}

const nth = (n) => `${n}${[, "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? "th"}`;
/** The names of each century, in the order they come. A name without a year goes by its first letter. */
function byCentury(rows) {
  const parts = new Map();
  for (const row of rows) {
    const born = bornIn(row.years);
    const name = born === null ? row.years || plain(row.name)[0].toUpperCase() : born < 0 ? `${nth(Math.ceil(-born / 100))} century BC` : `${nth(Math.floor(born / 100) + 1)} century`;
    parts.set(name, [...(parts.get(name) ?? []), row]);
  }
  return [...parts];
}

async function everyone() {
  const rows = (await get("everyone.json")).map(readRow);
  const say = (n) => `${n.toLocaleString("en-US")} ${n === 1 ? "name" : "names"}`;
  /** Names, folded by century. Each fold is filled the first time it opens. */
  const some = (found, note) => {
    const folds = byCentury(found).map(([name, here]) => {
      const node = el("details", { className: "fold" }, el("summary", {}, el("span", {}, name, el("small", { textContent: say(here.length) }))));
      node.addEventListener("toggle", () => { if (node.open && !node.querySelector("ul")) node.append(el("ul", { className: "everyone" }, here.map(drawRow))); });
      return node;
    });
    return [el("p", { textContent: note }), folds.length > 0 && el("p", { className: "folds" }, allButton(() => folds)), ...folds].filter(Boolean);
  };
  let free = false;
  const arts = ["pythagoras", "rumi", "shakespeare", "voltaire", "hurston", "zhuangzi"];
  rooms = hangRooms(document.querySelector(".hall"), {
    label: "When they lived",
    rooms: byEra(rows).map((e, i) => ({ id: e.id, name: e.name, art: arts[i], view: () => some(e.rows, `${say(e.rows.length)}, ${e.when}`) })),
  });
  const found = el("section", { className: "set" });
  const draw = () => {
    const query = search.value.trim(), on = free || Boolean(query);
    rooms.set.hidden = on;
    found.hidden = !on;
    if (!on) return;
    const fits = rows.filter((r) => (!free || r.gutenberg) && matches(`${r.name} ${r.years} ${r.about}`, query));
    found.replaceChildren(...some(fits, fits.length ? `${say(fits.length)}, oldest first` : "Nobody by that name yet. Tell us who we missed."));
  };
  const search = searchBox("Find a philosopher", later(draw));
  const books = el("button", { type: "button", textContent: "With free books", onclick: () => { free = !free; books.setAttribute("aria-pressed", free); draw(); } });
  books.setAttribute("aria-pressed", "false");
  rooms.doors.addEventListener("click", () => { search.value = ""; free = false; books.setAttribute("aria-pressed", "false"); draw(); });
  page.replaceChildren(el("h1", { textContent: "Every philosopher we could find" }), rooms.doors,
    el("div", { className: "seek" }, search, el("div", { className: "filters" }, books)), found, rooms.set,
    el("p", { className: "intro", textContent: `${rows.length.toLocaleString("en-US")} thinkers and satirists, and counting. Names open their Wikipedia page. The ones with free books go straight to the shelf.` }));
  draw();
}

// ---- The reading list ----------------------------------------------------------

/** One book: its author's painting, and under it the title, the author, and what's ironic about it. The whole tile opens the book. */
const bookTile = (b) => el("li", { className: "tile", id: b.id },
  el("img", { className: "paint", src: sceneUrl(b.person), alt: "", loading: "lazy", style: `--at:${SCENES[b.person].at}` }),
  el("a", { href: bookLink(b), target: "_blank", rel: "noopener" }, el("b", { textContent: b.title }), el("span", { className: "by", textContent: `${b.author}, ${b.when}` }), b.why,
    el("span", { className: "get", textContent: b.free ? ["Read it free", b.note].filter(Boolean).join(", ") : "Find it at a library" })),
  behind(b.person));

async function readingList() {
  const [{ books }, { people }] = await Promise.all([get("books.json"), get("people.json")]);
  const born = new Map(people.map((p) => [p.id, p]));
  const some = (n) => `${n} ${n === 1 ? "book" : "books"}`;
  /** Books of one time, or the ones that were found, in one row. */
  const shelf = (list, note) => {
    const tiles = el("ul", { className: "books line-up tiles" }, list.map(bookTile));
    return [el("p", { className: "of" }, note, rail(tiles, "these books")), tiles];
  };
  const arts = { ancient: "sophocles", medieval: "chaucer", early: "cervantes", modern: "austen", recent: "kafka" };
  let free = false;
  rooms = hangRooms(document.querySelector(".hall"), {
    label: "When the author lived",
    rooms: ERAS.map((e) => ({ ...e, books: books.filter((b) => eraOf(born.get(b.person)) === e.id) }))
      .map((e) => ({ id: e.id, name: e.name, art: arts[e.id], view: () => shelf(e.books, `${some(e.books.length)} by authors born ${e.when.replace("born ", "")}`) })),
  });
  const found = el("section", { className: "set" });
  const draw = () => {
    const query = search.value.trim(), on = free || Boolean(query);
    rooms.set.hidden = on;
    found.hidden = !on;
    if (!on) return;
    const fits = books.filter((b) => (!free || b.free) && matches(`${b.title} ${b.author} ${b.when} ${b.why}`, query));
    found.replaceChildren(...shelf(fits, fits.length ? `${some(fits.length)}, oldest first` : "That one isn’t on the list yet. Tell us what we missed."));
  };
  const search = searchBox("Find a title or an author", later(draw));
  const only = el("button", { type: "button", textContent: "Free to read", onclick: () => { free = !free; only.setAttribute("aria-pressed", free); draw(); } });
  only.setAttribute("aria-pressed", "false");
  rooms.doors.addEventListener("click", () => { search.value = ""; free = false; only.setAttribute("aria-pressed", "false"); draw(); });
  page.replaceChildren(el("h1", { textContent: "The reading list" }), rooms.doors,
    el("div", { className: "seek" }, search, el("div", { className: "filters" }, only)), found, rooms.set,
    el("p", { className: "intro", textContent: `${books.length} books by authors who were famous for their irony. The old ones are free to read. The rest are at a library.` }));
  draw();
}

// ---- Finding the way around ----------------------------------------------------

const TABS = { greats, "reading-list": readingList, comebacks, "last-words": lastWords, everyone, stamps };
let current = "";

/** Which tab something lives on, so every person and quote has its own address. */
async function tabOf(id) {
  if (!id) return "greats";
  if (Object.hasOwn(TABS, id)) return id;
  if ((await get("people.json")).people.some((p) => p.id === id)) return "greats";
  const lines = await get("lines.json");
  return lines.comebacks.some((e) => e.id === id) ? "comebacks" : [...lines.last, ...lines.graves].some((e) => e.id === id) ? "last-words" : "greats";
}

async function route() {
  const id = decodeURIComponent(location.hash.slice(1));
  const first = !current;
  try {
    const tab = await tabOf(id);
    const target = id !== tab && id;
    if (tab !== current) { rooms?.remove(); rooms = null; await TABS[tab](); }
    current = tab;
    const title = page.querySelector("h1");
    if (title) document.getElementById("title").replaceChildren(title); // It goes on the painting.
    if (rooms) { if (target) rooms.open(target); else rooms.close(); } else hallArt("plutarch");
    for (const a of document.querySelectorAll(".tabs a")) {
      if (a.hash === `#${tab}`) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    }
    if (!first && !target) {
      scrollTo(0, 0);
      page.focus({ preventScroll: true });
    }
  } catch {
    current = "";
    page.replaceChildren(el("p", { className: "intro", textContent: "The guest list didn't load. Check your connection and try again." }),
      el("button", { type: "button", className: "main", textContent: "Try again", onclick: route }));
  }
}

addEventListener("hashchange", route);
route();
