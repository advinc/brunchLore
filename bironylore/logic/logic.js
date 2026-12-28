import { STANDINGS } from "../lore.js";
import { canShare, sharePicture } from "../share.js";
import { hallArt, hang, pickGreat } from "../stamps.js";
import { lessons, exam, PASS } from "./lessons.js";
import { families } from "./fallacies.js";
import { biases } from "./biases.js";
import { rhetoric } from "./rhetoric.js";
import { lessonReading, shelf } from "./books.js";
import "../alone.js";
import { allButton } from "../rail.js";
import { door, plus } from "../gate.js";
import { hangRooms } from "../rooms.js";
import { makeRounds } from "./game.js";

const STORE = "bironylore.logic.v1";
const page = document.getElementById("page");
const status = document.getElementById("status");

/** Builds an element. Text always goes in as text, never as markup. */
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.flat().filter(Boolean));
  return node;
}

/** Turns **bold** into bold. */
const rich = (text) => text.split("**").map((part, i) => (i % 2 ? el("strong", { textContent: part }) : part));

/** A link. Other websites open in a new tab, so they never replace the app in the Chrome side panel. */
function link(href, textContent, className = "") {
  const node = el("a", { href, textContent, className });
  if (/^https:/.test(href)) Object.assign(node, { target: "_blank", rel: "noopener" });
  return node;
}

// ---- Progress, kept on this device ---------------------------------------------

let progress = { lessons: {}, exam: 0, streak: 0, quick: false };
try {
  const saved = JSON.parse(localStorage.getItem(STORE));
  if (saved?.lessons && typeof saved.lessons === "object") progress = { ...progress, ...saved };
} catch { /* Private browsing or old data: start fresh. */ }
function save() {
  try { localStorage.setItem(STORE, JSON.stringify(progress)); } catch { /* Still works, just not remembered. */ }
}

// ---- Shared pieces -------------------------------------------------------------

function drawLore({ standing, story, twist, source }) {
  return el("div", { className: "lore" },
    el("span", { className: `chip ${standing}`, textContent: STANDINGS[standing] }),
    el("p", { textContent: story }), twist && el("p", { textContent: twist }),
    el("p", {}, link(source.url, source.name)));
}

/** One multiple choice question. Answers once, says why, then calls done(true or false). */
function drawQuestion({ q, options, answer, why }, title, done, extra) {
  const box = el("fieldset", {}, el("legend", {}, title ?? q));
  const buttons = options.map((text, i) => el("button", { type: "button", className: "pick", onclick: () => choose(i) }, el("span", { textContent: text })));
  function choose(i) {
    const right = i === answer;
    buttons.forEach((b, n) => {
      b.disabled = true;
      if (n === answer) { b.classList.add("right"); b.append(el("mark", { textContent: right ? "Yes" : "This one" })); }
      else if (n === i) { b.classList.add("wrong"); b.append(el("mark", { textContent: "Not quite" })); }
    });
    const reply = el("p", { className: "why", tabIndex: -1 }, el("strong", { textContent: right ? "Right. " : "Not quite. " }), why);
    box.append(reply, ...(extra ? [extra()] : []));
    reply.focus({ preventScroll: true }); // The button they pressed is off now, so keep the keyboard here.
    status.textContent = `${right ? "Right." : `Not quite. It's “${options[answer]}”.`} ${why}`;
    done?.(right);
  }
  box.append(...buttons);
  return box;
}

/** Questions one at a time. The next one comes when this one is answered. */
function oneByOne(list, draw, done) {
  const box = el("div", { className: "quiz" });
  function show(i, moved) {
    const question = draw(list[i], i, (right) => {
      done(right, list[i]);
      if (i + 1 < list.length) setTimeout(() => box.append(el("button", { type: "button", className: "main", textContent: "Next question", onclick: () => show(i + 1, true) })));
    });
    box.replaceChildren(el("p", { className: "depth", textContent: `${i + 1} of ${list.length}` }), question);
    if (moved) { question.tabIndex = -1; question.focus({ preventScroll: true }); }
  }
  show(0);
  return box;
}

const heading = (title, ...intro) => [el("h1", { textContent: title }), ...intro.map((textContent) => el("p", { className: "intro", textContent }))];

// ---- The course ------------------------------------------------------------------

function courseView() {
  const finished = lessons.filter((_, i) => progress.lessons[i + 1]).length;
  const row = (href, num, title, note, state) => el("li", {}, el("details", {}, el("summary", {},
    el("span", { className: "num", textContent: num }), el("b", { textContent: title }), el("span", { className: "done", textContent: state })),
    el("p", {}, note), el("p", {}, link(href, num === "?" ? "Take the exam" : `Go to lesson ${num}`, "pill main"))));
  const list = el("ol", { className: "lessons" },
    lessons.map(({ title, hook }, i) => row(`#lesson-${i + 1}`, String(i + 1), title, hook, progress.lessons[i + 1] ? "Done" : "")),
    row("#exam", "?", "The final exam", `Twelve questions. ${PASS} right earns the diploma.`, progress.exam >= PASS ? "Passed" : progress.exam ? `Best: ${progress.exam}` : ""));
  return [
    ...heading("Logic course", "Ten short lessons on how to be right, and how to spot people who aren't. Each takes about five minutes, or two if you pick the short version. The math and the homework stayed home."),
    el("p", { className: "intro", textContent: finished ? `${finished} of ${lessons.length} lessons done.` : "Start anywhere, but lesson 1 is a good place." }),
    el("p", { className: "folds" }, allButton(() => list.querySelectorAll("details"))), list,
  ];
}

function drawBlock(block) {
  if (typeof block === "string") return el("p", {}, rich(block));
  return el("div", { className: "proof" }, block.name && el("small", { textContent: block.name }),
    block.argument.map((textContent) => el("p", { textContent })), el("p", { className: "so", textContent: block.so }));
}

/** The lesson's text, with a switch between the full and the short version. The choice is kept for the next lesson. */
function drawText({ body, quick }) {
  const text = el("div", { className: "text" });
  const button = (textContent, short) => el("button", { type: "button", textContent, onclick: () => { progress.quick = short; save(); fill(); } });
  const full = button("Full version", false);
  const short = button("Short version", true);
  function fill() {
    full.setAttribute("aria-pressed", String(!progress.quick));
    short.setAttribute("aria-pressed", String(Boolean(progress.quick)));
    text.replaceChildren(...(progress.quick ? quick : body).map(drawBlock));
  }
  fill();
  const pick = el("div", { className: "length" }, full, short);
  pick.setAttribute("role", "group");
  pick.setAttribute("aria-label", "How much to read");
  return [pick, text];
}

function lessonView(n) {
  const lesson = lessons[n - 1], address = `logic/index.html#lesson-${n}`;
  if (!plus.seen(address)) return [link("#course", "← All lessons", "crumb"), ...heading(lesson.title, lesson.hook), el("p", { className: "unread" }, door(address, "Take the lesson", show))];
  let left = lesson.quiz.length;
  const answered = () => {
    left -= 1;
    if (left) return;
    progress.lessons[n] = true;
    save();
    status.textContent += ` Lesson ${n} is done.`;
  };
  const { standing, story, twist, source, also } = lesson.lore;
  return [
    link("#course", "← All lessons", "crumb"),
    ...heading(lesson.title, lesson.hook),
    ...drawText(lesson),
    lesson.more && el("ul", { className: "links" }, lesson.more.map(({ text, href }) => el("li", {}, link(href, text)))),
    hang(el("article", { className: "card" },
      el("div", { className: "row" }, el("span", { className: `chip ${standing}`, textContent: STANDINGS[standing] }), el("span", { className: "depth", textContent: `Lesson ${n}` })),
      el("h2", { textContent: "Oh, the irony:" }),
      el("p", { textContent: story }), el("p", { className: "twist", textContent: twist }),
      el("div", { className: "acts" }, link(source.url, source.name), also && link(also.url, also.name))), pickGreat(`${story} ${twist}`)),
    el("h2", { textContent: "Your turn" }),
    oneByOne(lesson.quiz, (q, i, done) => drawQuestion(q, null, done), answered),
    el("details", { className: "fold" }, el("summary", { textContent: "Read more, free" }),
      el("ul", { className: "links" }, lessonReading[n - 1].map(([book, part, url]) => el("li", {}, link(url, `${book}: ${part}`))))),
    el("div", { className: "row2" },
      n < lessons.length ? link(`#lesson-${n + 1}`, `Next: ${lessons[n].title}`, "pill main") : link("#exam", "Take the final exam", "pill main"),
      n > 1 && link(`#lesson-${n - 1}`, "Back one", "pill")),
  ];
}

function examView() {
  let score = 0;
  let left = exam.length;
  const missed = new Set(); // The lessons to look at again.
  const result = el("div");
  const answered = (right, q) => {
    score += right;
    left -= 1;
    if (!right) missed.add(q.lesson);
    if (left) return;
    progress.exam = Math.max(progress.exam, score);
    save();
    result.replaceChildren(drawResult(score, [...missed].sort((a, b) => a - b)));
    status.textContent += ` That's ${score} out of ${exam.length}.`;
    result.scrollIntoView({ block: "nearest" });
  };
  return [
    link("#course", "← All lessons", "crumb"),
    ...heading("The final exam", `Twelve questions. Get ${PASS} right and you graduate. You can take it as often as you like, which is more than Socrates got.`),
    oneByOne(exam, (q, i, done) => drawQuestion(q, null, done,
      () => el("p", { className: "why" }, link(`#lesson-${q.lesson}`, `From lesson ${q.lesson}: ${lessons[q.lesson - 1].title}`))), answered),
    result,
  ];
}

function drawResult(score, missed) {
  const passed = score >= PASS;
  const again = el("button", { type: "button", className: passed ? "" : "main", textContent: "Take it again", onclick: show });
  const share = passed && canShare && el("button", { type: "button", className: "main", textContent: "Share the diploma" });
  if (share) share.onclick = async () => {
    share.disabled = true;
    try {
      await sharePicture({ headline: "Officially logical:", twist: `I passed the b'ironyLore logic course with ${score} out of ${exam.length}. Argue with me carefully.`, great: "aristotle" });
    } catch { share.textContent = "Couldn't share"; }
    share.disabled = false;
  };
  return hang(el("article", { className: "card" },
    el("div", { className: "row" }, el("span", { className: "chip", textContent: passed ? "Diploma" : "Not yet" }), el("span", { className: "depth", textContent: `${score} out of ${exam.length}` })),
    el("h2", { textContent: passed ? "Officially logical" : "So close to insufferable" }),
    el("p", { className: "twist", textContent: passed
      ? "You may now correct people at brunch. You won't, because lesson 9 was about charity."
      : `You need ${PASS}. Here is what to look at again.` }),
    missed.length > 0 && el("ul", { className: "links" }, missed.map((n) => el("li", {}, link(`#lesson-${n}`, `Lesson ${n}: ${lessons[n - 1].title}`)))),
    el("div", { className: "acts" }, share, again)), "aristotle");
}

// ---- The guidebooks ----------------------------------------------------------------

const pair = (name, text) => text && [el("dt", { textContent: name }), el("dd", { textContent: text })];

function drawEntry({ aka, what, example, from, say, fair, fix, job, lore, more }) {
  return el("div", { className: "in" },
    aka && el("p", { className: "depth", textContent: aka }),
    el("p", { textContent: what }),
    el("p", { className: "eg" }, example, from && el("cite", { textContent: from })),
    el("dl", {}, [pair("What to say", say), pair("When it's fair", fair), pair("What helps", fix), pair("Why it works", job)].filter(Boolean).map((p) => el("div", {}, p))),
    lore && drawLore(lore),
    more && el("p", {}, link(more.href, more.text)));
}

// Each group in a guidebook is a room with its own painting.
const FALLACY_ART = ["democritus", "aristotle", "cervantes", "twain", "lewis-carroll", "epimenides"];
let rooms;
const TRICK_ART = ["heraclitus", "twain", "austen", "cervantes"];
const RHETORIC_ART = ["epimenides", "shakespeare", "voltaire", "aeschylus", "socrates"];
const BOOK_ART = ["plato", "murasaki", "plutarch"];
function roomsView(groups, arts, intro, label, home, more, draw = drawEntry) {
  const story = draw === drawEntry && "logic"; // The free books stay free.
  const tile = (item) => ({ id: item.id, name: item.name, note: item.aka });
  const all = groups.flatMap((g) => g.items);
  rooms = hangRooms(document.querySelector(".hall"), {
    label: "Rooms", home, story,
    rooms: groups.map(({ name, note, items }, i) => ({ id: name, name, note, art: arts[i], groups: [{ items: items.map(tile) }] })),
    body(id) { const item = all.find((it) => it.id === id); return { title: item.name, nodes: [draw(item)] }; },
  });
  const box = el("input", { type: "search", className: "find", placeholder: label, autocomplete: "off" });
  box.setAttribute("aria-label", label);
  box.oninput = () => {
    const want = plain(box.value).split(" ").filter(Boolean);
    if (!want.length) return rooms.find(null);
    const fits = (item) => want.every((w) => words(item).includes(w));
    const found = groups.map(({ name, items }) => ({ name, items: items.filter(fits).map(tile) })).filter((g) => g.items.length);
    rooms.find(found, found.length ? `${all.filter(fits).length} found` : "Nothing by that name. Try a plainer word.");
  };
  const [title, ...rest] = intro;
  return [title, rooms.doors, rooms.set, el("div", { className: "seek" }, box, more), ...rest];
}
const plain = (text) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const words = ({ name, aka = "", what, example }) => plain(`${name} ${aka} ${what} ${example}`);

// ---- Spot the fallacy ----------------------------------------------------------------

const allFallacies = families.flatMap((f) => f.items);

function spotView() {
  const rounds = makeRounds();
  let streak = 0;
  let score = 0;
  const board = el("div", { className: "quiz" });
  const tally = el("p", { className: "intro" });
  const count = () => { tally.textContent = `${score} right. Streak: ${streak}. Best streak: ${progress.streak}.`; };
  function next(focus) {
    const { value: round } = rounds.next();
    const name = (id) => allFallacies.find((f) => f.id === id).name;
    const title = el("span", {}, el("span", { className: "quote", style: "display:block", textContent: round.line }), el("small", { textContent: round.from }));
    const question = drawQuestion({ options: round.options.map(name), answer: round.options.indexOf(round.id), why: round.why }, title, (right) => {
      score += right;
      streak = right ? streak + 1 : 0;
      progress.streak = Math.max(progress.streak, streak);
      save();
      count();
    }, () => el("div", {},
      el("p", { className: "why" }, round.source && link(round.source.url, round.source.name), round.source && " · ", link(`#${round.id}`, `More about ${name(round.id)}`)),
      el("div", { className: "row2" }, el("button", { type: "button", className: "main", textContent: "Next one", onclick: () => next(true) }))));
    board.replaceChildren(question);
    if (focus) { question.tabIndex = -1; question.focus({ preventScroll: true }); question.scrollIntoView({ block: "nearest" }); }
  }
  next(false);
  count();
  return [...heading("Spot the fallacy", "Real old ads, speeches and books first. Then ours, for as long as you can stand it."), tally, board];
}

// ---- Free books --------------------------------------------------------------------------

const bookRooms = shelf.map(({ name, books }, i) => ({ name, note: `${books.length} to read`, items: books.map((b, n) => ({ ...b, id: `book-${i + 1}-${n + 1}`, name: b.title, aka: b.by, what: b.note, example: "" })) }));
const drawBook = ({ by, note, terms, url }) => el("div", { className: "in" }, el("p", { className: "depth", textContent: by }), el("p", { textContent: note }),
  el("p", {}, link(url, "Read it free", "main")), el("p", { className: "behind", textContent: terms }));

// ---- Which page to show ---------------------------------------------------------------------

const guides = {
  fallacies: { title: "Fallacies", groups: families, view: () => roomsView(families, FALLACY_ART,
    heading("The fallacy guidebook", `${allFallacies.length} bad arguments, named and shamed. Each comes with something to say back, and the times when it's perfectly fair.`),
    "Find a fallacy, or what they said", "fallacies", el("div", { className: "row2" }, link("#spot", "Play Spot the fallacy", "pill main"))) },
  biases: { title: "Mind tricks", groups: biases, view: () => roomsView(biases, TRICK_ART,
    heading("Mind tricks", "Cognitive biases, or why smart people believe silly things. Fallacies are what goes wrong in the argument. These go wrong before you open your mouth."), "Find a mind trick", "biases") },
  rhetoric: { title: "Rhetoric", groups: rhetoric, view: () => roomsView(rhetoric, RHETORIC_ART,
    heading("How to win an argument", "Rhetoric is making a point land. Logic makes sure that it deserves to. Learn both, and use this half kindly."), "Find a figure of speech", "rhetoric") },
  books: { title: "Free books", groups: bookRooms, view: () => roomsView(bookRooms, BOOK_ART,
    heading("Free books", "Every one of these is free to read. We wrote the course ourselves, and these are where to go when you want the whole meal."), "Find a book", "books", null, drawBook) },
};
const views = {
  course: { title: "Logic course", view: courseView },
  exam: { title: "The final exam", tab: "course", view: examView },
  spot: { title: "Spot the fallacy", view: spotView },
  ...guides,
};

/** Works out the page from the address: a tab, "lesson-4", or an entry in a guidebook such as "straw-man". */
function route() {
  const name = location.hash.slice(1);
  if (Object.hasOwn(views, name)) return { tab: name, ...views[name] };
  const n = Number(name.match(/^lesson-(\d+)$/)?.[1]);
  if (lessons[n - 1]) return { tab: "course", title: lessons[n - 1].title, view: () => lessonView(n) };
  for (const [tab, guide] of Object.entries(guides)) {
    if (guide.groups.some((g) => g.items.some((i) => i.id === name))) return { tab, ...guide, entry: name };
  }
  return { tab: "course", ...views.course };
}

// The painting at the top of the tabs that have no rooms.
const ART = { course: "aristotle", spot: "twain" };

let first = true, now = "";
function show() {
  const { tab, title, view, entry } = route();
  document.title = `${title} · b'ironyLore`;
  for (const a of document.querySelectorAll(".tabs a")) {
    if (a.hash === `#${tab}`) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  }
  status.textContent = "";
  if (rooms && now === tab) { if (entry) rooms.open(entry); else rooms.close(); return; }
  rooms?.remove();
  rooms = null;
  now = tab;
  const parts = view().flat().filter(Boolean);
  if (!rooms) hallArt(ART[tab]);
  page.replaceChildren(...parts);
  document.getElementById("title").replaceChildren(page.querySelector("h1")); // The title goes on the painting.
  if (rooms && entry) rooms.open(entry); else scrollTo(0, 0);
  if (!first && !entry) page.focus({ preventScroll: true });
  first = false;
}
addEventListener("hashchange", show);
show();
