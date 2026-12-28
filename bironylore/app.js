import { system, loreMessages, checkPrompt, readCheck, cleanSources, isLore, STANDINGS, MAX_TURNS, MAX_SAY } from "./lore.js";
import { feed, spare } from "./config.js";
import { asTurn, brief, curl, makeDeck, trimSay } from "./deck.js";
import { drawDevice, native, onShop, shop } from "./native.js";
import { loadPages } from "./pages.js";
import { canPost, loadPosts, offer, once, postable } from "./board.js";
import { plan } from "./made.js";
import { onPlus, opened, paywall, plus } from "./gate.js";
import { addAsks, makeSearch } from "./search.js";
import { canShare, sharePicture } from "./share.js";
import { hang, pickGreat } from "./stamps.js";
import { allButton, rail } from "./rail.js";
import { woken } from "./alone.js";
import { hello, tour, welcome } from "./welcome.js";

// Somebody who came for one story, from the widget or the address bar, gets it first. The welcome waits for the next time.
const cameFor = location.hash.length > 1;

const STORE = "bironylore.v1";
const $ = (id) => document.getElementById(id);

/** Builds an element. Text always goes in as text, never as markup. */
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter(Boolean));
  return node;
}

// ---- Where replies come from -------------------------------------------------

const read = async (url, options) => (await fetch(url, options)).json();
/** The newest cards. Some networks block a website or never answer, so after four seconds the spare ones do. */
const freshCards = () => (spare ? read(feed, { signal: AbortSignal.timeout(4000) }).then((got) => (got.items?.length ? got : read(spare)), () => read(spare)) : read(feed));

let cards;
/** Every free card, fetched once. The featured ones carry the common question they answer. */
function loadCards() {
  cards ??= Promise.all([read("./house.json"), freshCards(), read("./featured.json"), read("./summaries.json")])
    .then(([house, brunch, featured, summaries]) => ({ items: addAsks([...house.items, ...brief(brunch.items, summaries)], featured), featured }))
    .catch((error) => { cards = null; throw error; }); // So the next try asks again.
  return cards;
}

/** Deals from BrunchLore's fact-checked cards. */
function viaDeck() {
  let deal;
  return {
    async tell(say, turns) {
      deal ??= makeDeck(await loadCards());
      const turn = deal(say, turns.map((t) => t.card?.url));
      if (!turn) throw new Error("That's the whole deck. Come back tomorrow for a new card.");
      return turn;
    },
  };
}

/** When the page is a Claude artifact it asks Claude, through the viewer's own account. */
function viaArtifact(sample) {
  return {
    tell(say, turns) {
      const [first, ...rest] = loreMessages(say, turns);
      return sample.json([{ role: "user", content: `${system}\n\n${first.content}` }, ...rest], { cache: false });
    },
    async check(turn) {
      if (!(await sample.limits()).webSearch) throw new Error("Web search isn't available here.");
      const { text, sources } = await sample(checkPrompt(turn), { webSearch: true });
      return { ...readCheck(text), sources: cleanSources(sources) };
    },
  };
}

const inArtifact = Boolean(window.claude?.use);
const deck = viaDeck();
let artifact;
async function askArtifact() {
  const sample = await window.claude.use("sample");
  if (!sample) throw new Error("This preview can't reach Claude from here. Open it while signed in to Claude.");
  return viaArtifact(sample);
}
async function lore() {
  if (inArtifact) return (artifact ??= await askArtifact());
  return deck;
}

function explain(error) {
  if (error.code === "not_granted") return "The preview needs your OK to ask Claude. Send it again to get the prompt.";
  if (error.code === "rate_limited") return "Too much lore at once. Give it a minute.";
  if (error.code || error instanceof TypeError || !error.message) return "Couldn't reach the lore. Try again in a moment.";
  return error.message;
}

// ---- Saved chats -------------------------------------------------------------

let chats = [];
const justAsked = new Set(); // Chats started since the page opened.
try {
  const saved = JSON.parse(localStorage.getItem(STORE));
  if (Array.isArray(saved)) chats = saved.filter((c) => typeof c?.say === "string" && c.turns?.length && c.turns.every(isLore));
} catch { /* Private browsing or old data: start fresh. */ }

function save() {
  const done = chats.filter((c) => c.turns.length).slice(0, 50)
    .map(({ say, at, posted, turns }) => ({ say, at, posted: posted === "yes" ? posted : undefined, turns: turns.map(({ checking, checkError, ...turn }) => turn) }));
  try { localStorage.setItem(STORE, JSON.stringify(done)); } catch { /* Still works, just not remembered. */ }
}

// ---- The free story and Plus -----------------------------------------------------

/** The line under the box: whether today's free story is still there, once there is a limit. */
function drawLeft() {
  const left = plus.left();
  $("left").hidden = $("oneFree").hidden = left === Infinity;
  if (left === Infinity) return;
  $("oneFree").textContent = left ? "Opening one uses today’s free story." : "You’ve had today’s free story. The next one comes at midnight.";
  $("left").replaceChildren(left ? "One free story today. " : "You’ve had today’s free story. ",
    el("button", { type: "button", textContent: "See Plus", onclick: () => paywall() }));
}
onPlus(drawLeft);
drawLeft();
// "See Plus" in the Safari extension opens the app here.
if (shop && location.hash === "#plus") {
  history.replaceState(null, "", location.pathname);
  const stop = onShop(({ member, plans }) => { if (!plans.length) return; stop(); if (!member) paywall(); });
}
if (native) drawDevice($("device"), () => paywall());

// ---- Drawing -----------------------------------------------------------------

const LINES = ["Oh, the irony:", "The irony continues:", "Oh, we're not done:"];

function headline(turn, index) {
  if (turn.stray) return "Stumped. But this one's good:";
  if (index === MAX_TURNS - 1) return "Last one, I promise:";
  return LINES[index] ?? "And still more irony:";
}

function drawReceipt(turn) {
  if (turn.checking) return el("p", { className: "receipt", textContent: "Printing the receipts…" });
  if (turn.checkError) return el("p", { className: "receipt", textContent: turn.checkError });
  if (!turn.check) return null;
  const { verdict, note, sources } = turn.check;
  return el("div", { className: "receipt" },
    el("h3", { textContent: verdict[0] + verdict.slice(1).toLowerCase() }),
    el("p", { textContent: note }),
    sources.length > 0 && el("ul", {}, ...sources.map((s) =>
      el("li", {}, el("a", { href: s.url, target: "_blank", rel: "noopener", textContent: s.title })))));
}

const link = (url, textContent) => el("a", { href: url, target: "_blank", rel: "noopener", textContent });

function drawTurn(chat, turn, index) {
  const head = chat.today ? turn.card.title : headline(turn, index);
  const copy = el("button", { type: "button", textContent: "Copy" });
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(`${chat.today ? "" : `Isn't it ironic that ${chat.say}\n\n`}${head} ${turn.story} ${turn.kicker}\n\nb'ironyLore`);
      copy.textContent = "Copied";
    } catch { copy.textContent = "Couldn't copy"; }
  };
  const share = canShare && el("button", { type: "button", textContent: "Share picture" });
  if (share) share.onclick = async () => {
    share.disabled = true;
    try { await sharePicture({ headline: head, twist: turn.kicker, great }); } catch { share.textContent = "Couldn't share"; }
    share.disabled = false;
  };
  const check = !turn.check && !turn.card && inArtifact && el("button", {
    type: "button", textContent: "Check the receipts", disabled: Boolean(turn.checking), onclick: () => checkTurn(chat, turn),
  });
  const fresh = turn === newest;
  const great = pickGreat(`${head} ${turn.story} ${turn.kicker}`);
  return hang(el("article", { className: fresh ? "card new" : "card", tabIndex: -1 },
    el("div", { className: "row" },
      el("span", { className: `chip ${turn.standing}`, textContent: STANDINGS[turn.standing] }),
      el("span", { className: "depth", textContent: chat.today ? "Today’s lore" : `Twist ${index + 1}` })),
    el("h2", { textContent: head }),
    el("p", { textContent: turn.story }),
    el("p", { className: "twist", textContent: turn.kicker }),
    el("div", { className: "acts" },
      turn.card && el("a", { href: turn.card.url, target: "_blank", rel: "noopener", textContent: turn.card.house ? "See the source" : "Read the whole story" }), check, copy, share),
    drawReceipt(turn)), great);
}

/** The offer to post a question no card fits. */
function drawOffer(chat) {
  const redraw = () => {
    save();
    draw();
    drawBoard();
    const note = offer(chat, () => {})?.note;
    if (note) $("status").textContent = note;
  };
  const found = !chat.busy && offer(chat, redraw);
  if (!found) return null;
  return el("div", { className: "offer" },
    found.note && el("p", { className: "note", textContent: found.note }),
    found.action && el("button", { type: "button", textContent: found.action, onclick: found.run }));
}

function drawChat(chat) {
  const told = chat.turns.length;
  const more = !chat.busy && told < MAX_TURNS;
  const button = (textContent) => {
    const node = el("button", { type: "button", className: "main", textContent, onclick: () => (plus.left() ? ask(chat) : paywall(() => ask(chat))) });
    if (!plus.left()) node.append(" ", el("small", { textContent: "with Plus" }));
    return node;
  };
  return el("section", { className: "chat" },
    el("p", { className: "said", textContent: `Hey chat, isn’t it ironic that ${curl(chat.say)}` }),
    told > 0 && el("div", { className: "wall" }, ...chat.turns.map((turn, i) => drawTurn(chat, turn, i))),
    el("div", { className: "after" },
      drawOffer(chat),
      chat.busy && el("p", { className: "note", textContent: "Digging through the archives…" }),
      chat.error && el("p", { className: "note", textContent: chat.error }),
      el("div", { className: "acts" },
        more && button(chat.error ? "Try again" : "Wait, more irony"),
        !chat.busy && el("button", { type: "button", textContent: "Remove", onclick: () => remove(chat) })),
      plan && chat === chats[0] && !chat.busy && told > 0 && drawMadeForYou()));
}

/** Under the newest chat, while there is a plan to buy. */
const drawMadeForYou = () => el("p", { className: "small" }, "Want cards made just for you? ",
  el("a", { href: "#made", textContent: "See how it works" }));

let newest = null;
const lookingAt = new WeakMap();
function draw() {
  // Each question's twists hang side by side. Drawing them again keeps the one you were looking at.
  for (const node of $("chats").children) lookingAt.set(node.chat, node.querySelector(".wall")?.scrollLeft);
  $("chats").replaceChildren(...chats.map((chat) => Object.assign(drawChat(chat), { chat })));
  for (const node of $("chats").children) if (lookingAt.get(node.chat)) node.querySelector(".wall").scrollLeft = lookingAt.get(node.chat);
  $("example").hidden = chats.length > 0;
  $("send").disabled = chats.some((c) => c.busy);
  if (!newest) return;
  // Redrawing removed the button they pressed, so move on to the card it dealt.
  const card = document.querySelector(".card.new");
  card.focus({ preventScroll: true });
  card.scrollIntoView({ block: "start", inline: "start" });
  newest = null; // Only its first drawing drops in.
}

// ---- Look it up ----------------------------------------------------------------

const PAGE = 8;
let library; // { find, featured }, once the cards are here.
let shown = PAGE;

function drawHit(item) {
  const { starter, standing, sources = [] } = item._brunchlore;
  const hit = el("details", { className: "hit" }, el("summary", {}, el("span", {}, curl(item.ask ?? item.title), item.kind && el("small", { textContent: item.kind }))));
  // Most are never opened, so the answer is only built when one is.
  const id = item.page ?? item.url;
  hit.firstChild.addEventListener("click", (event) => {
    if (hit.open || plus.may(id)) return;
    event.preventDefault();
    paywall(() => { hit.open = true; });
  });
  hit.addEventListener("toggle", () => {
    opened(id);
    hit.append(el("div", { className: "answer" },
      standing && el("span", { className: `chip ${standing}`, textContent: { ...STANDINGS, fake: "Fake quote" }[standing] }),
      el("p", { textContent: curl(item.summary) }),
      el("p", { className: "twist", textContent: curl(starter) }),
      sources.length > 0 && el("h3", { textContent: "The receipts" }),
      sources.length > 0 && el("ul", {}, ...sources.map((s) => el("li", {}, link(s.url, s.name)))),
      item.page ? el("p", {}, el("a", { href: item.page, textContent: "Open the whole thing" }))
        : !item._brunchlore.house && el("p", {}, link(item.url, "Read the whole story"))));
  }, { once: true });
  return hit;
}

function drawHits() {
  if (!library) return;
  const text = $("q").value.trim();
  const { hits, fixed } = text ? library.find(text) : { hits: library.featured, fixed: [] };
  const count = `${hits.length} ${hits.length === 1 ? "card" : "cards"}`;
  // The starter questions wait folded until they're asked for. A search always shows.
  const open = Boolean(text) || $("starters").getAttribute("aria-expanded") === "true";
  $("starters").hidden = Boolean(text);
  $("hits").hidden = !open;
  $("found").textContent = !text ? ""
    : !hits.length ? "No card on that yet."
    : fixed.length ? `${count}, guessing you meant “${fixed.join(" ")}”` : count;
  $("hits").replaceChildren(...hits.slice(0, shown).map(drawHit));
  $("moreHits").hidden = !open || hits.length > 0 && hits.length <= shown;
  $("moreHits").textContent = hits.length ? "Show more" : "Ask it anyway";
  $("moreHits").onclick = () => {
    if (hits.length) {
      const next = shown;
      shown += PAGE;
      drawHits();
      $("hits").children[next].firstChild.focus();
    } else {
      // The answer lands at the top, with the offer to post the question.
      submit(text);
      $("ask").scrollIntoView();
    }
  };
}

async function openLibrary() {
  if (library) return;
  try {
    const [{ items, featured }, pages] = await Promise.all([loadCards(), loadPages()]);
    library = { find: makeSearch([...items, ...pages]), featured: featured.map(({ card }) => items.find((i) => i.url === card)).filter(Boolean) };
    drawHits();
  } catch { $("found").textContent = "Couldn't load the cards. Try again in a moment."; }
}

$("starters").onclick = () => {
  $("starters").setAttribute("aria-expanded", $("starters").getAttribute("aria-expanded") !== "true");
  shown = PAGE;
  drawHits();
};
$("look").hidden = inArtifact; // The preview can't fetch the cards.
$("q").oninput = () => { shown = PAGE; library ? drawHits() : openLibrary(); };
$("find").onsubmit = (event) => { event.preventDefault(); $("q").blur(); openLibrary(); };
new IntersectionObserver(([entry], observer) => {
  if (!entry.isIntersecting) return;
  observer.disconnect();
  openLibrary();
}, { rootMargin: "400px" }).observe($("look"));

// The rows of paintings, one for each topic, and one button for everything that's folded.
for (const set of document.querySelectorAll("#rooms .set")) { const name = set.querySelector("h3"); name.append(...rail(set.querySelector(".line-up"), name.textContent)); }
$("folds").append(allButton(() => [...document.querySelectorAll(".fold:not([hidden])")].filter((fold) => !fold.closest(".rows"))));

// ---- History is typing… --------------------------------------------------------

let posts = [];
function drawBoard() {
  if (!canPost) return;
  // Google takes a few minutes to pass a post on, so people see their own right away.
  const mine = chats.filter((c) => c.posted === "yes" && justAsked.has(c)).map((c) => postable(c.say));
  const all = once([...mine, ...posts]);
  $("posts").replaceChildren(...all.map((say) => el("li", { textContent: say })));
  $("quiet").hidden = all.length > 0;
  $("questions").hidden = !all.length;
  if (mine.length) $("questions").open = true;
}

if (canPost) {
  $("board").hidden = false;
  drawBoard();
  // Nothing is asked of Google until they scroll this far.
  new IntersectionObserver(async ([entry], observer) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    try { posts = await loadPosts(); } catch {
      $("quiet").replaceChildren("Couldn't load the questions here. ",
        el("a", { href: "https://brunchlore.com/bironylore/#board", target: "_blank", rel: "noopener", textContent: "See them on brunchlore.com" }));
    }
    drawBoard();
  }).observe($("board"));
}

// ---- Doing things ------------------------------------------------------------

async function ask(chat) {
  if (chat.busy) return;
  chat.busy = true;
  chat.error = "";
  draw();
  try {
    const turn = await (await lore()).tell(chat.say, chat.turns);
    if (!isLore(turn)) throw new Error("No good lore on that one. Try saying it another way.");
    // One that fits is today's free story, and so is every twist after it.
    if (turn.card && (chat.turns.length || !turn.miss)) opened(turn.card.url);
    chat.turns.push(turn);
    newest = turn;
    $("stage").classList.toggle("better", chat.turns.length % 2 === 0);
    $("status").textContent = `${turn.story} ${turn.kicker}`;
  } catch (error) {
    chat.error = explain(error);
    $("status").textContent = chat.error;
  }
  chat.busy = false;
  save();
  draw();
  drawLeft();
}

async function checkTurn(chat, turn) {
  turn.checking = true;
  turn.checkError = "";
  draw();
  try {
    turn.check = await (await lore()).check(turn);
  } catch (error) {
    turn.checkError = explain(error);
  }
  turn.checking = false;
  save();
  draw();
}

function remove(chat) {
  chats = chats.filter((c) => c !== chat);
  save();
  draw();
}

function submit(text) {
  const say = trimSay(text);
  if ($("send").disabled) return;
  if (!say) return void $("say").focus();
  if (!plus.left()) return void paywall(() => submit(text)); // What they typed stays in the box.
  const chat = { say, at: Date.now(), turns: [] };
  justAsked.add(chat);
  chats.unshift(chat);
  $("say").value = "";
  return ask(chat).then(() => chat);
}

$("ask").onsubmit = (event) => { event.preventDefault(); submit($("say").value); };
$("say").onkeydown = (event) => {
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) { event.preventDefault(); submit($("say").value); }
};
for (const button of document.querySelectorAll("#ideas button:not([data-to])")) button.onclick = () => submit(button.textContent);

// Text shared to the installed app waits in the box, so nothing is sent until they say so.
const shared = new URLSearchParams(location.search).get("say");
if (shared) $("say").value = shared.slice(0, MAX_SAY);

draw();

// The iPhone app links to "#ask=…" when its card didn't fit, so the offer to post shows right away. It never posts by itself.
// The question is after the "#" so that it isn't sent to the website, and it's cleared so a reload doesn't ask again.
async function askFromLink() {
  if (!location.hash.startsWith("#ask=")) return;
  const [, text] = location.hash.split(/=(.*)/s);
  history.replaceState(null, "", location.pathname + location.search);
  let say = "";
  try { say = decodeURIComponent(text).slice(0, MAX_SAY); } catch { return; } // A broken link just opens the page.
  const chat = await submit(say);
  if (!chat?.turns[0]?.card) return;
  chat.turns[0].miss = true;
  save();
  draw();
}
addEventListener("hashchange", askFromLink);
askFromLink();

// The widget, the watch and the reminder open "#today=" with the address of the day's card. It's that day's free story.
async function openToday() {
  if (!location.hash.startsWith("#today=")) return;
  let url = "";
  try { url = decodeURIComponent(location.hash.slice(7)); } catch { /* A broken link just opens the page. */ }
  history.replaceState(null, "", location.pathname + location.search);
  const item = (await loadCards()).items.find((i) => i.url === url);
  if (!item) return;
  if (!plus.may(url)) return void paywall(() => tellToday(item));
  opened(url);
  tellToday(item);
}
function tellToday(item) {
  const card = drawTurn({ today: true }, asTurn(item), 0);
  $("today").replaceChildren(card);
  card.scrollIntoView();
  card.focus({ preventScroll: true });
}
addEventListener("hashchange", openToday);
openToday();

if (plan) {
  $("made").hidden = false;
  $("madeCount").textContent = `${plan.cards} cards a month`;
  $("madeBuy").textContent = `Subscribe for ${plan.price} a month`;
  $("madeBuy").href = plan.buy;
}

// ---- Installing, and running somewhere other than a website ---------------------

const inExtension = location.protocol === "chrome-extension:";
document.documentElement.classList.toggle("app", inExtension || Boolean(native));
if ((inExtension || native) && !cameFor) woken.then(() => welcome({ onPhone: Boolean(native?.phone) }));
// The website's welcome waits until somebody taps the painting, so the page still opens on only the painting.
if (!inExtension && !native) {
  if (!cameFor) woken.then((id) => hello({ id }));
  const around = () => { if (location.hash !== "#walkthrough") return; history.replaceState(null, "", location.pathname + location.search); tour(); };
  addEventListener("hashchange", around);
  around();
}
if (native && !native.extension) {
  // The app keeps its own painting up until the first one here can be seen.
  const first = document.querySelector(".alone #alone img, #stage img");
  Promise.resolve(first?.decode?.()).catch(() => {}).then(() => requestAnimationFrame(() => requestAnimationFrame(() => native.post({ type: "drawn" }))));
}
if (!inArtifact) {
  $("how").textContent = `It answers from BrunchLore's fact-checked cards, each with its sources. What you type stays on your device${canPost ? ", unless you agree to post a question" : ""}.`;
}
if (!window.claude && !inExtension && !native && "serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");

// Phones keep this somewhere else than computers do. An iPad says it's a Mac, but a Mac has no touch screen.
if (/Android/.test(navigator.userAgent)) $("installHow").textContent = "In Chrome, tap the three dots, then “Install and create shortcut”, then “Install”. It gets its own icon, and it’s free.";
else if (/iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) {
  $("installHow").textContent = "In Safari, tap the Page Menu button, then Share, then “Add to Home Screen”. Keep “Open as Web App” on and tap Add. If you already see the Share button, start there. It gets its own icon, and it’s free.";
}
addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  $("install").hidden = false;
  $("installHow").textContent = "It gets its own icon and window, and it's free.";
  $("install").onclick = () => event.prompt();
});
addEventListener("appinstalled", () => { $("install").hidden = true; $("installHow").textContent = "It's installed. Look for the jam toast."; });
