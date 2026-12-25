import { STANDINGS } from "../lore.js";
import { canShare, sharePicture } from "../share.js";
import { hallArt, hang, pickGreat } from "../stamps.js";
import { lessons, exam, PASS } from "./lessons.js";
import { families } from "./fallacies.js";
import { biases } from "./biases.js";
import { rhetoric } from "./rhetoric.js";
import { lessonReading, shelf } from "./books.js";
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

const heading = (title, ...intro) => [el("h1", { textContent: title }), ...intro.map((textContent) => el("p", { className: "intro", textContent }))];

// ---- The course ------------------------------------------------------------------

function courseView() {
  const finished = lessons.filter((_, i) => progress.lessons[i + 1]).length;
  const row = (href, num, title, note, state) => el("li", {}, el("a", { href },
    el("span", { className: "num", textContent: num }), el("span", {}, el("b", { textContent: title }), note), el("span", { className: "done", textContent: state })));
  return [
    ...heading("Free logic course", "Ten short lessons on how to be right, and how to spot people who aren't. Each takes about five minutes, or two if you pick the short version. No math, no sign-up, no homework."),
    el("p", { className: "intro", textContent: finished ? `${finished} of ${lessons.length} lessons done.` : "Start anywhere, but lesson 1 is a good place." }),
    el("ol", { className: "lessons" },
      lessons.map(({ title, hook }, i) => row(`#lesson-${i + 1}`, String(i + 1), title, hook, progress.lessons[i + 1] ? "Done" : "")),
      row("#exam", "?", "The final exam", `Twelve questions. ${PASS} right earns the diploma.`, progress.exam >= PASS ? "Passed" : progress.exam ? `Best: ${progress.exam}` : "")),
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
  const lesson = lessons[n - 1];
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
      el("h2", { textContent: "Oh, it gets better:" }),
      el("p", { textContent: story }), el("p", { className: "twist", textContent: twist }),
      el("div", { className: "acts" }, link(source.url, source.name), also && link(also.url, also.name))), pickGreat(`${story} ${twist}`)),
    el("h2", { textContent: "Your turn" }),
    el("div", { className: "quiz" }, lesson.quiz.map((q) => drawQuestion(q, null, answered))),
    el("h2", { textContent: "Read more, free" }),
    el("ul", { className: "links" }, lessonReading[n - 1].map(([book, part, url]) => el("li", {}, link(url, `${book}: ${part}`)))),
    el("div", { className: "row2" },
      n < lessons.length ? link(`#lesson-${n + 1}`, `Next: ${lessons[n].title}`, "pill main") : link("#exam", "Take the final exam", "pill main"),
      n > 1 && link(`#lesson-${n - 1}`, "Back one", "pill")),
  ];
}

function examView() {
  let score = 0;
  let left = exam.length;
  const result = el("div");
  const answered = (right) => {
    score += right;
    left -= 1;
    if (left) return;
    progress.exam = Math.max(progress.exam, score);
    save();
    result.replaceChildren(drawResult(score));
    status.textContent += ` That's ${score} out of ${exam.length}.`;
    result.scrollIntoView({ block: "nearest" });
  };
  return [
    link("#course", "← All lessons", "crumb"),
    ...heading("The final exam", `Twelve questions. Get ${PASS} right and you graduate. You can take it as often as you like, which is more than Socrates got.`),
    el("div", { className: "quiz" }, exam.map((q, i) => drawQuestion(q, `${i + 1}. ${q.q}`, answered,
      () => el("p", { className: "why" }, link(`#lesson-${q.lesson}`, `From lesson ${q.lesson}: ${lessons[q.lesson - 1].title}`))))),
    result,
  ];
}

function drawResult(score) {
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
      : `You need ${PASS}. Each answer above says which lesson to look at again.` }),
    el("div", { className: "acts" }, share, again)), "aristotle");
}

// ---- The guidebooks ----------------------------------------------------------------

const pair = (name, text) => text && [el("dt", { textContent: name }), el("dd", { textContent: text })];

function drawEntry(item) {
  const { id, name, aka, what, example, from, say, fair, fix, job, lore, more } = item;
  const box = el("details", { className: "entry", id: `entry-${id}` },
    el("summary", {}, el("h3", { textContent: name }), aka && el("small", { textContent: aka })),
    el("div", { className: "in" },
      el("p", { textContent: what }),
      el("p", { className: "eg" }, example, from && el("cite", { textContent: from })),
      el("dl", {}, [pair("What to say", say), pair("When it's fair", fair), pair("What helps", fix), pair("Why it works", job)].filter(Boolean).map((p) => el("div", {}, p))),
      lore && drawLore(lore),
      more && el("p", {}, link(more.href, more.text))));
  // The address follows what is open, so an entry can be linked to.
  box.querySelector("summary").addEventListener("click", () => { if (!box.open) history.replaceState(null, "", `#${id}`); });
  return box;
}

function guideView(groups, intro, label, more) {
  const nothing = el("p", { className: "intro", textContent: "Nothing by that name. Try a plainer word.", hidden: true });
  const parts = groups.map(({ name, note, items }) => {
    const entries = items.map((item) => ({ node: drawEntry(item), text: words(item) }));
    return { entries, node: el("section", { className: "part fam" }, el("h2", { textContent: name }), el("p", { textContent: note }), entries.map((e) => e.node)) };
  });
  const box = el("input", { type: "search", className: "find", placeholder: label, autocomplete: "off" });
  box.setAttribute("aria-label", label);
  box.oninput = () => {
    const want = plain(box.value).split(" ").filter(Boolean);
    let found = 0;
    for (const { entries, node } of parts) {
      for (const e of entries) e.node.hidden = !want.every((w) => e.text.includes(w));
      const shown = entries.filter((e) => !e.node.hidden).length;
      node.hidden = shown === 0;
      found += shown;
    }
    nothing.hidden = found > 0;
    status.textContent = want.length ? `${found} found` : "";
  };
  return [...intro, box, nothing, el("div", {}, parts.map((p) => p.node)), more];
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

function booksView() {
  return [
    ...heading("Free books", "Every one of these is free to read. We wrote the course ourselves, and these are where to go when you want the whole meal."),
    shelf.map(({ name, books }) => el("section", { className: "part" }, el("h2", { textContent: name }),
      books.map(({ title, by, note, terms, url }) => el("div", { className: "book" }, link(url, title), el("p", { textContent: `${by}. ${note}` }), el("small", { textContent: terms }))))),
  ];
}

// ---- Which page to show ---------------------------------------------------------------------

const guides = {
  fallacies: { title: "Fallacies", groups: families, view: () => guideView(families,
    heading("The fallacy guidebook", `${allFallacies.length} bad arguments, named and shamed. Each comes with something to say back, and the times when it's perfectly fair.`),
    "Find a fallacy, or what they said", el("div", { className: "row2", style: "margin-top:34px" }, link("#spot", "Play Spot the fallacy", "pill main"))) },
  biases: { title: "Mind tricks", groups: biases, view: () => guideView(biases,
    heading("Mind tricks", "Cognitive biases, or why smart people believe silly things. Fallacies are what goes wrong in the argument. These go wrong before you open your mouth."), "Find a mind trick") },
  rhetoric: { title: "Rhetoric", groups: rhetoric, view: () => guideView(rhetoric,
    heading("How to win an argument", "Rhetoric is making a point land. Logic makes sure that it deserves to. Learn both, and use this half kindly."), "Find a figure of speech") },
};
const views = {
  course: { title: "Free logic course", view: courseView },
  exam: { title: "The final exam", tab: "course", view: examView },
  spot: { title: "Spot the fallacy", view: spotView },
  books: { title: "Free books", view: booksView },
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

// The painting at the top of each tab.
const ART = { course: "aristotle", fallacies: "democritus", biases: "heraclitus", rhetoric: "epimenides", spot: "twain", books: "plato" };

let first = true;
function show() {
  const { tab, title, view, entry } = route();
  document.title = `${title} · b'ironyLore`;
  for (const a of document.querySelectorAll(".tabs a")) {
    if (a.hash === `#${tab}`) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  }
  status.textContent = "";
  hallArt(ART[tab]);
  page.replaceChildren(...view().flat().filter(Boolean));
  document.getElementById("title").replaceChildren(page.querySelector("h1")); // The title goes on the painting.
  const open = entry && document.getElementById(`entry-${entry}`);
  if (open) open.open = true;
  if (open) open.scrollIntoView(); else scrollTo(0, 0);
  if (!first) (open ? open.querySelector("summary") : page).focus({ preventScroll: true });
  first = false;
}
addEventListener("hashchange", show);
show();
