import { STANDINGS } from "../lore.js";
import { SCENES } from "../art/scenes.js";
import { artUrl, behind, hallArt, hang, hasStamp, paint, sceneUrl, stamp } from "../stamps.js";
import { ERAS, booksLink, borrowLink, eraOf, filterPeople, matches, readRow, wikiLink } from "./find.js";

const page = document.getElementById("page");
const status = document.getElementById("status");
const LABELS = { ...STANDINGS, fake: "Fake quote" };
const KINDS = ["ironic", "sarcastic", "comedic", "philosophical"];
const STEP = 60;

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

/** Their painting, in a frame, with the line that says what it is. */
const painting = (id) => sceneUrl(id) && [el("div", { className: "painting" }, Object.assign(paint(id), { className: "" })), behind(id)];

function drawPerson(p) {
  return el("details", { className: "entry", id: p.id },
    el("summary", {}, thumb(p), el("h3", { textContent: p.name }), el("small", { textContent: `${p.years} · ${p.place}` })),
    el("div", { className: "in" }, el("div", { className: "row" }, chip(p.standing), el("small", { textContent: p.kinds.join(", ") })), inside(p), painting(p.id)));
}

function guest(people, focus) {
  const p = people[Math.floor(Math.random() * people.length)];
  const next = el("button", { type: "button", className: "main", textContent: "Meet somebody else" });
  const card = el("article", { className: "card", tabIndex: -1 },
    el("div", { className: "row" }, chip(p.standing), el("span", { className: "depth", textContent: p.years })),
    el("h2", { textContent: p.name }), inside(p), el("div", { className: "acts" }, next));
  next.onclick = () => { const other = guest(people.filter((q) => q !== p), true); card.replaceWith(other); other.focus({ preventScroll: true }); };
  if (focus) card.classList.add("new");
  return hang(card, p.id, { link: false, ...p });
}

function picker(label, options, onchange) {
  const select = el("select", { onchange }, options.map(([value, text]) => el("option", { value, textContent: text })));
  select.setAttribute("aria-label", label);
  return select;
}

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

async function greats(open) {
  const { people } = await get("people.json");
  const list = el("div");
  const count = el("p", { className: "count" });
  const kinds = new Set();
  const draw = () => {
    const found = filterPeople(people, { query: search.value.trim(), era: era.value, region: region.value, kinds: [...kinds] });
    count.textContent = found.length === people.length ? `${people.length} people, oldest first. Tap a name.`
      : found.length ? `${found.length} of ${people.length} people` : "Nobody fits. History is large, but it isn't that large.";
    list.replaceChildren(...ERAS.flatMap((e) => {
      const here = found.filter((p) => eraOf(p) === e.id);
      return here.length ? [el("section", { className: "fam" }, el("h2", { textContent: e.name }), el("p", { textContent: e.when }), here.map(drawPerson))] : [];
    }));
  };
  const search = searchBox("Find a name, a place or a donkey", later(draw));
  const era = picker("When", [["", "Any time"], ...ERAS.map((e) => [e.id, e.name])], draw);
  const region = picker("Where", [["", "Anywhere"], ...[...new Set(people.map((p) => p.region))].sort().map((r) => [r, r])], draw);
  const toggles = KINDS.map((kind) => {
    const button = el("button", { type: "button", textContent: kind[0].toUpperCase() + kind.slice(1), onclick: () => {
      if (!kinds.delete(kind)) kinds.add(kind);
      button.setAttribute("aria-pressed", kinds.has(kind));
      draw();
    } });
    button.setAttribute("aria-pressed", "false");
    return button;
  });
  draw();
  page.replaceChildren(el("h1", { textContent: "They started it" }),
    el("p", { className: "intro", textContent: "The most ironic, sarcastic, funny and thoughtful people who ever picked up a pen, from ancient Egypt to now. Each one comes with a story, a note on how far to trust it and, where there is one, a free book." }),
    open ? "" : guest(people), el("h2", { className: "all", textContent: "The guest list" }),
    search, el("div", { className: "filters" }, era, region, toggles), count, list);
}

// ---- Comebacks and last words --------------------------------------------------

function drawLine(e) {
  const card = el("article", { className: "card line", id: e.id },
    el("div", { className: "row" }, chip(e.standing), el("span", { className: "depth", textContent: e.when })),
    el("h3", { textContent: e.who }), el("p", { textContent: e.story }),
    el("blockquote", { textContent: /^\[/.test(e.line) ? e.line : `“${e.line}”` }),
    el("p", { className: "twist", textContent: e.after }),
    e.person && el("p", {}, link(`#${e.person}`, "More about them")), sourceLine(e.sources));
  return hasStamp(e.person) ? hang(card, e.person) : card;
}

/** A list of quotes that can be cut down to the real ones or the fakes. */
function quotes(entries) {
  const list = el("div", { className: "lines" }, entries.map(drawLine));
  const counts = [["", "All", entries.length], ["real", "Not fake", entries.filter((e) => e.standing !== "fake").length], ["fake", "Fake quotes", entries.filter((e) => e.standing === "fake").length]];
  const buttons = counts.filter(([, , n]) => n).map(([value, text, n]) => {
    const button = el("button", { type: "button", textContent: `${text} (${n})`, onclick: () => {
      for (const b of buttons) b.setAttribute("aria-pressed", b === button);
      for (const node of list.children) node.hidden = value && (value === "fake") !== (entries.find((e) => e.id === node.id).standing === "fake");
      status.textContent = `${n} shown`;
    } });
    button.setAttribute("aria-pressed", String(!value));
    return button;
  });
  return [el("div", { className: "filters" }, buttons), list];
}

async function comebacks() {
  const { comebacks: all } = await get("lines.json");
  page.replaceChildren(el("h1", { textContent: "The best comebacks in history" }),
    el("p", { className: "intro", textContent: "The French call it staircase wit: the perfect reply, thought of on the way out. These people thought of it in time. Some of them had help from later writers, so the fakes are marked." }),
    ...quotes(all));
}

async function lastWords() {
  const { last, graves } = await get("lines.json");
  page.replaceChildren(el("h1", { textContent: "Famous last words" }),
    el("p", { className: "intro", textContent: "Nobody gets to check their own. Most of these were written down by somebody else in the room, or somebody who wished they had been." }),
    ...quotes(last), el("h2", { className: "all", textContent: "Written in stone" }),
    el("p", { className: "intro", textContent: "Epitaphs, for people who planned ahead." }), ...quotes(graves));
}

// ---- The portrait wall -----------------------------------------------------------

async function stamps() {
  const [{ people }, credits] = await Promise.all([get("people.json"), get("../art/credits.json")]);
  const have = people.filter((p) => hasStamp(p.id));
  page.replaceChildren(el("h1", { textContent: "The portrait wall" }),
    el("p", { className: "intro", textContent: "This app wouldn’t exist without them. Here is everybody whose picture is free to use, oldest first. Tap one for the story." }),
    el("div", { className: "album" }, have.map((p) => stamp(p.id))),
    el("h2", { className: "all", textContent: "Where the pictures come from" }),
    el("p", {}, "Each one is a real portrait, statue or drawing. We cut it out and turned it into an engraving. Where the license says Share Alike, our version is shared under the same license."),
    el("ul", { className: "everyone" }, have.map((p) => {
      const { by, license, terms, file } = credits[p.id];
      return el("li", {}, el("div", {}, link(file, p.name), el("small", { textContent: by })), terms ? link(terms, license) : el("span", { textContent: license }));
    })),
    el("h2", { className: "all", textContent: "The paintings behind the cards" }),
    el("ul", { className: "everyone" }, Object.values(SCENES).map(({ title, by, why, file, license = "Public domain", terms }) =>
      el("li", {}, el("div", {}, link(file, title), el("small", { textContent: `${by}. ${why}` })), terms ? link(terms, license) : el("span", { textContent: license })))));
}

// ---- Every philosopher ---------------------------------------------------------

function drawRow(row) {
  return el("li", {}, el("div", {}, link(wikiLink(row), row.name), el("small", { textContent: [row.years, row.about].filter(Boolean).join(" · ") })),
    (row.gutenberg || row.great) && el("div", { className: "extras" },
      row.great && link(`#${row.great}`, "Their story"), row.gutenberg && link(booksLink(row.gutenberg), "Free books")));
}

async function everyone() {
  const rows = (await get("everyone.json")).map(readRow);
  const list = el("ul", { className: "everyone" });
  const count = el("p", { className: "count" });
  let found = rows, free = false;
  const add = () => {
    list.append(...found.slice(list.children.length, list.children.length + STEP).map(drawRow));
    more.hidden = list.children.length >= found.length;
  };
  const draw = () => {
    found = rows.filter((r) => (!free || r.gutenberg) && matches(`${r.name} ${r.years} ${r.about}`, search.value.trim()));
    count.textContent = found.length ? `${found.length.toLocaleString("en-US")} ${found.length === 1 ? "name" : "names"}, oldest first` : "Nobody by that name yet. Tell us who we missed.";
    list.replaceChildren();
    add();
  };
  const search = searchBox("Find a philosopher", later(draw));
  const more = el("button", { type: "button", textContent: "Show more", onclick: () => {
    const at = list.children.length;
    add();
    list.children[at]?.querySelector("a").focus();
  } });
  const books = el("button", { type: "button", textContent: "With free books", onclick: () => { free = !free; books.setAttribute("aria-pressed", free); draw(); } });
  books.setAttribute("aria-pressed", "false");
  page.replaceChildren(el("h1", { textContent: "Every philosopher we could find" }),
    el("p", { className: "intro", textContent: `${rows.length.toLocaleString("en-US")} thinkers and satirists, and counting. Names open their Wikipedia page. The ones with free books go straight to the shelf.` }),
    search, el("div", { className: "filters" }, books), count, list, more);
  draw();
}

// ---- Finding the way around ----------------------------------------------------

const TABS = { greats, comebacks, "last-words": lastWords, everyone, stamps };
// The painting at the top of each tab.
const ART = { greats: "plato", comebacks: "voltaire", "last-words": "socrates", everyone: "pythagoras", stamps: "plutarch" };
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
    if (tab !== current || !target || !document.getElementById(id)) await TABS[tab](target);
    current = tab;
    const title = page.querySelector("h1");
    if (title) document.getElementById("title").replaceChildren(title); // It goes on the painting.
    hallArt(ART[tab]);
    for (const a of document.querySelectorAll(".tabs a")) {
      if (a.hash === `#${tab}`) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    }
    const node = target && document.getElementById(target);
    if (node) {
      node.open = true;
      node.scrollIntoView();
      (node.querySelector("summary") ?? node).focus({ preventScroll: true });
    } else if (!first) {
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
