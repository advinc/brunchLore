import { rail } from "../rail.js";
import { still } from "../access.js";
import { curl } from "../deck.js";
import { door, plus } from "../gate.js";
import { STANDINGS } from "../lore.js";
import { canShare, sharePicture } from "../share.js";
import { hallArt, hang, pickGreat } from "../stamps.js";
import { CHATS, DUELS, LIES, TOASTS, VERDICTS } from "./sets.js";
import { findName, findPlace, roundOf, toastText, yearOf } from "./rules.js";

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.flat().filter((c) => c || c === 0).map((c) => (typeof c === "string" ? curl(c) : c)));
  return node;
};
const button = (text, onclick, className = "") => el("button", { type: "button", className, onclick }, text);
const link = (href, text) => el("a", { href, target: "_blank", rel: "noopener" }, text);
const get = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.json(); };
const read = (key) => { try { const kept = JSON.parse(localStorage.getItem(key)); return Array.isArray(kept) ? kept : []; } catch { return []; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Works until the page closes. */ } };
const shuffle = (list) => list.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x);

/** Puts new content in a game and moves the keyboard and screen reader to it. */
function show(box, ...content) {
  box.replaceChildren(...content.flat().filter(Boolean));
  for (const card of box.querySelectorAll(".card")) hang(card, pickGreat([...card.children].map((part) => part.textContent).join(" "))); // Every card is a painting.
  const first = box.querySelector("[data-first]");
  if (first) { first.tabIndex = -1; first.focus({ preventScroll: true }); }
}
const first = (node) => { node.dataset.first = ""; return node; };
const chip = (standing) => el("span", { className: `chip ${standing ?? "record"}` }, STANDINGS[standing ?? "record"]);
const story = ({ title, story, twist, standing, source, more }) => el("article", { className: "card" },
  el("div", { className: "row" }, chip(standing), more && el("span", { className: "depth" }, more)),
  first(el("h2", {}, title)), el("p", {}, story), twist && el("p", { className: "twist" }, twist),
  source && el("p", { className: "read" }, link(source, "See the source")));
function shareButton(headline, twist) {
  if (!canShare) return null;
  const share = button("Share picture", async () => {
    share.disabled = true;
    try { await sharePicture({ headline, twist: curl(twist) }); } catch { share.textContent = "Couldn't share"; }
    share.disabled = false;
  });
  return share;
}
function copyButton(text) {
  const copy = button("Copy", async () => {
    try { await navigator.clipboard.writeText(text()); copy.textContent = "Copied"; } catch { copy.textContent = "Couldn't copy"; }
  });
  return copy;
}

let house;
/** The app's own cards, by id. */
const cards = async () => (house ??= new Map((await get("../house.json")).items.map((i) => [i.id, i])));
let lore;
const names = async () => (lore ??= await get("lore.json"));

const GAMES = {
  // ---- The irony verdict ----
  verdict(box) {
    const start = () => show(box, first(el("h3", {}, "What happened?")), el("div", { className: "picks" }, VERDICTS.map((v) => button(v.say, () => second(v)))));
    const second = (v) => show(box, first(el("h3", {}, v.ask)), el("div", { className: "picks" }, v.picks.map((p) => button(p.say, () => rule(p)))));
    const rule = (p) => show(box, el("article", { className: "card" }, el("div", { className: "row" }, el("span", { className: "depth" }, "The court finds")),
      first(el("h2", {}, p.ruling)), el("p", {}, p.why), el("p", { className: "read" }, el("a", { href: `../irony/index.html#${p.page}` }, "Read the law on this"))),
    el("div", { className: "acts" }, button("Judge something else", start, "main"), shareButton(p.ruling, p.why)));
    start();
  },

  // ---- Name lore ----
  names(box) {
    const answer = el("div", { role: "status" });
    const input = el("input", { type: "text", id: "nameBox", maxLength: 60, autocomplete: "off", placeholder: "Vanessa, Fido, Bourbon Street" });
    const form = el("form", { className: "line" }, el("label", { htmlFor: "nameBox" }, "A name, a pet or a street"), input, el("button", { className: "main" }, "Tell me"));
    form.onsubmit = async (event) => {
      event.preventDefault();
      const all = (await names()).names, hit = findName(all, input.value);
      if (!input.value.trim()) return;
      show(answer, hit ? story({ ...hit, title: hit.name }) : el("p", {}, first(el("b", {}, "That one's not in the book yet. ")), "Try one of these:"),
        !hit && el("div", { className: "picks" }, shuffle(all).slice(0, 5).map((n) => button(n.name, () => { input.value = n.name; form.requestSubmit(); }))));
    };
    show(box, form, answer);
  },

  // ---- Irony or lie ----
  async lie(box) {
    const all = [...(await cards()).values()].filter((c) => (c._brunchlore.standing ?? "record") === "record");
    let score = 0, played = 0, truths = shuffle(all), lies = shuffle(LIES);
    const next = () => {
      if (truths.length < 2 || !lies.length) { truths = shuffle(all); lies = shuffle(LIES); }
      const round = roundOf(truths.splice(0, 2), lies.pop(), shuffle);
      const list = el("div", { className: "three" }, round.map((r) => {
        const pick = button("This is the lie", () => {
          played += 1;
          if (r.lie) score += 1;
          show(box, first(el("h3", {}, r.lie ? "Caught it." : "Fooled you.")), el("div", { className: "three" }, round.map((x) => el("article", { className: "card" },
            el("div", { className: "row" }, x.lie ? el("span", { className: "chip fake" }, "We made this up") : chip("record")),
            el("h2", {}, x.title), el("p", {}, x.lie ? "None of it happened. We wrote it for this game." : x.twist), !x.lie && el("p", { className: "read" }, link(x.source, "See the source"))))),
          el("div", { className: "acts" }, button("Another three", next, "main"), el("span", {}, `${score} of ${played} caught`)));
        });
        return el("article", { className: "card" }, el("h2", {}, r.title), el("p", {}, r.story), el("div", { className: "acts" }, pick));
      }));
      show(box, first(el("h3", {}, "Two of these happened. Which one is the lie?")), list);
    };
    next();
  },

  // ---- Comeback duel ----
  async duel(box) {
    const { comebacks } = await get("../greats/lines.json");
    let deck = shuffle(DUELS);
    const next = () => {
      if (!deck.length) deck = shuffle(DUELS);
      const duel = deck.pop(), said = [];
      const turn = () => {
        const player = said.length + 1;
        const input = el("textarea", { id: "comeback", maxLength: 160, rows: 2 });
        const form = el("form", { className: "line" }, el("label", { htmlFor: "comeback" }, `Player ${player}, your comeback`), input, el("button", { className: "main" }, "That's my answer"));
        form.onsubmit = (event) => {
          event.preventDefault();
          if (!input.value.trim()) return input.focus();
          said.push(input.value.trim());
          if (said.length < 2) show(box, first(el("h3", {}, "Pass the phone.")), el("p", {}, "Player 2, don't ask what they wrote."), button("I'm Player 2", turn, "main"));
          else vote();
        };
        show(box, first(el("h3", {}, duel.setup)), form);
      };
      const vote = () => {
        const order = shuffle([0, 1]);
        show(box, first(el("h3", {}, "Read them out loud. The room picks.")), el("p", {}, duel.setup),
          el("div", { className: "picks tall" }, order.map((i) => button(`“${said[i]}”`, () => reveal(i)))));
      };
      const reveal = (won) => {
        const real = comebacks.find((c) => c.id === duel.line);
        show(box, first(el("h3", {}, `Player ${won + 1} wins the room.`)), el("p", {}, "Now here's what history said:"),
          el("article", { className: "card" }, el("div", { className: "row" }, chip(real.standing), el("span", { className: "depth" }, real.when)),
            el("h2", {}, `“${real.line}”`), el("p", {}, `${real.who}. ${real.story}`), el("p", { className: "twist" }, real.after),
            el("p", { className: "read" }, link(real.sources[0].url, "See the source"))),
          el("div", { className: "acts" }, button("Another round", next, "main")));
      };
      turn();
    };
    next();
  },

  // ---- Toast mode ----
  async toast(box) {
    const deck = await cards();
    const start = () => show(box, first(el("h3", {}, "What are we toasting?")), el("div", { className: "picks" }, TOASTS.map((t) => button(t.name, () => who(t)))));
    const who = (t) => {
      const inputs = t.names.map((label, i) => el("input", { type: "text", id: `toast${i}`, maxLength: 40, autocomplete: "off" }));
      const form = el("form", { className: "line" }, t.names.flatMap((label, i) => [el("label", { htmlFor: `toast${i}` }, label), inputs[i]]), el("button", { className: "main" }, "Write the toast"));
      form.onsubmit = (event) => { event.preventDefault(); pour(t, 0, inputs.map((i) => i.value.trim())); };
      show(box, first(el("h3", {}, t.name)), form);
    };
    const pour = (t, at, people) => {
      const toast = t.toasts[at], card = deck.get(toast.card), text = toastText(toast, card, people);
      show(box, el("article", { className: "card" }, el("div", { className: "row" }, chip(card._brunchlore.standing), el("span", { className: "depth" }, "Raise a glass")),
        text.map((line, i) => (i ? el("p", {}, line) : first(el("h2", {}, line)))), el("p", { className: "read" }, link(card.url, "See the source"))),
      el("div", { className: "acts" }, button("Pour me another", () => pour(t, (at + 1) % t.toasts.length, people), "main"), copyButton(() => curl(text.join("\n\n"))), button("Start over", start)));
    };
    start();
  },

  // ---- Historical group chat ----
  chat(box) {
    const start = () => show(box, first(el("h3", {}, "Whose phone are we reading?")), el("div", { className: "picks" }, CHATS.map((c) => button(`${c.name}, ${c.when}`, () => open(c)))));
    const open = (c) => {
      const list = el("ol", { className: "texts" });
      const calm = still.matches;
      const all = c.texts.map(([who, text], i) => {
        const node = el("li", { className: `t${who}` }, el("b", {}, c.people[who]), el("span", {}, text));
        if (!calm) node.style.animationDelay = `${i * 0.7}s`;
        return node;
      });
      list.append(...all);
      const others = CHATS[(CHATS.indexOf(c) + 1) % CHATS.length];
      show(box, first(el("h3", {}, c.name)), el("p", {}, `${c.when}. The texts are made up. What happened is below.`), list,
        el("article", { className: "card" }, el("div", { className: "row" }, chip(c.standing)), el("h2", {}, c.standing === "record" ? "What really happened" : "What the old books say"), el("p", {}, c.truth), el("p", { className: "read" }, link(c.source, "See the source"))),
        el("div", { className: "acts" }, button(`Read ${others.name}`, () => open(others), "main"), button("All the chats", start)));
    };
    start();
  },

  // ---- Irony passport ----
  async passport(box) {
    const { places } = await names(), KEY = "bironylore.passport";
    const book = el("ul", { className: "stamps" }), count = el("p"), answer = el("div", { role: "status" });
    const draw = () => {
      const have = read(KEY).filter((n) => places.some((p) => p.name === n));
      count.textContent = have.length === places.length ? "Every stamp. You've been everywhere, and none of it was where you thought." : `${have.length} of ${places.length} stamps`;
      book.replaceChildren(...have.map((n) => { const p = places.find((x) => x.name === n); return el("li", {}, button(p.place, () => show(answer, story({ ...p, title: p.name, more: p.place })))); }));
    };
    const input = el("input", { type: "text", id: "placeBox", maxLength: 60, autocomplete: "off", placeholder: "Vienna, ketchup, London" });
    const form = el("form", { className: "line" }, el("label", { htmlFor: "placeBox" }, "A city or a dish"), input, el("button", { className: "main" }, "Stamp it"));
    form.onsubmit = (event) => {
      event.preventDefault();
      if (!input.value.trim()) return;
      const p = findPlace(places, input.value), have = read(KEY);
      if (p && !have.includes(p.name)) write(KEY, [...have, p.name]);
      const left = places.filter((x) => !read(KEY).includes(x.name));
      show(answer, p ? story({ ...p, title: p.name, more: `Stamped: ${p.place}` }) : el("p", {}, first(el("b", {}, "We don't have an office there yet. ")), "The border is open at:"),
        !p && el("div", { className: "picks" }, shuffle(left).slice(0, 5).map((x) => button(x.name, () => { input.value = x.name; form.requestSubmit(); }))));
      draw();
    };
    draw();
    show(box, form, answer, count, book);
  },

  // ---- Your year in irony ----
  year(box) {
    const KEY = "bironylore.year", now = new Date();
    const draw = () => {
      const kept = read(KEY), year = yearOf({ chats: read("bironylore.v1"), kept, year: now.getFullYear() });
      const input = el("textarea", { id: "moment", maxLength: 200, rows: 2, placeholder: "I missed the seminar on being on time" });
      const form = el("form", { className: "line" }, el("label", { htmlFor: "moment" }, "Something ironic that happened to you"), input, el("button", { className: "main" }, "Keep it"));
      form.onsubmit = (event) => {
        event.preventDefault();
        if (!input.value.trim()) return;
        write(KEY, [...read(KEY), { say: input.value.trim(), at: Date.now() }]);
        draw();
        box.querySelector("textarea").focus();
      };
      const line = `${year.moments.length} ironic ${year.moments.length === 1 ? "moment" : "moments"}, ${year.twists} ${year.twists === 1 ? "twist" : "twists"} told.`;
      show(box, form, el("h3", {}, `Your ${now.getFullYear()}`),
        year.moments.length ? el("p", {}, line) : el("p", {}, "Nothing yet. Either a calm year or a very ironic one."),
        year.moments.length > 0 && el("ul", { className: "moments" }, year.moments.map((m) => el("li", {}, el("span", {}, m.say),
          m.kept && button("Remove", () => { write(KEY, read(KEY).filter((k) => k.at !== m.at)); draw(); })))),
        year.moments.length > 0 && el("div", { className: "acts" }, shareButton(`My ${now.getFullYear()} in irony`, `${line} The best one: ${year.moments[0].say}`)),
        el("p", { className: "small" }, "It adds what you ask in the box, and what you keep here. All of it stays on this device."));
    };
    draw();
  },
};

// The verdict and your own year have none of our stories in them, so they're always free. Any other game is a story.
const FREE = ["verdict", "year"];

// The painting at the top of each game.
const ART = { verdict: "socrates", names: "shakespeare", lie: "democritus", duel: "aeschylus", toast: "plato", chat: "voltaire", passport: "plutarch", year: "murasaki" };

// One game at a time. The address says which, so each can be linked to.
async function open() {
  const id = location.hash.slice(1), game = Object.hasOwn(GAMES, id) ? id : "";
  $("shelf").hidden = Boolean(game);
  for (const section of document.querySelectorAll("section.game")) section.hidden = section.id !== `game-${game}`;
  const head = $(game ? `game-${game}` : "shelf");
  $("title").replaceChildren(...[...head.children].filter((node) => node.matches("h1, h1 + p")).map((node) => node.cloneNode(true)));
  hallArt(ART[game] ?? "hurston");
  if (!game) return;
  scrollTo(0, 0);
  const box = $(`game-${game}`).querySelector(".box");
  const address = `play/index.html#${game}`;
  if (!FREE.includes(game) && !plus.seen(address)) return box.replaceChildren(el("p", { className: "unread" }, door(address, "Play it", open)));
  try { await GAMES[game](box); } catch { box.replaceChildren("Couldn't load this one. Try again in a moment."); }
}
addEventListener("hashchange", open);
open();
document.querySelector("#shelf .of").append(...rail(document.querySelector("#shelf .line-up"), "Games"));
