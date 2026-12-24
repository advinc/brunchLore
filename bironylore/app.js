import { system, loreMessages, checkPrompt, readCheck, cleanSources, isLore, STANDINGS, MAX_TURNS, MAX_SAY } from "./lore.js";
import { feed } from "./config.js";
import { makeDeck } from "./deck.js";
import { canPost, loadPosts, offer, once, postable } from "./board.js";
import { canShare, sharePicture } from "./share.js";

const STORE = "bironylore.v1";
const $ = (id) => document.getElementById(id);

/** Builds an element. Text always goes in as text, never as markup. */
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter(Boolean));
  return node;
}

// ---- Where replies come from -------------------------------------------------

/** Deals from BrunchLore's fact-checked cards. */
function viaDeck() {
  let deal;
  return {
    async tell(say, turns) {
      if (!deal) {
        const [house, cards] = await Promise.all(["./house.json", feed].map(async (url) => (await fetch(url)).json()));
        deal = makeDeck({ items: [...house.items, ...cards.items] });
      }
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
  if (error.code === "rate_limited") return "Too much gossip at once. Give it a minute.";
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
    .map(({ say, posted, turns }) => ({ say, posted: posted === "yes" ? posted : undefined, turns: turns.map(({ checking, checkError, ...turn }) => turn) }));
  try { localStorage.setItem(STORE, JSON.stringify(done)); } catch { /* Still works, just not remembered. */ }
}

// ---- Drawing -----------------------------------------------------------------

const LINES = ["Oh, it gets better:", "It gets even better:", "Oh, we're not done:"];

function headline(turn, index) {
  if (turn.stray) return "Stumped. But this one's good:";
  if (index === MAX_TURNS - 1) return "Last one, I promise:";
  return LINES[index] ?? "And it gets better:";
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

function drawTurn(chat, turn, index) {
  const copy = el("button", { type: "button", textContent: "Copy" });
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(`Isn't it ironic that ${chat.say}\n\n${headline(turn, index)} ${turn.story} ${turn.kicker}\n\nb'ironyLore`);
      copy.textContent = "Copied";
    } catch { copy.textContent = "Couldn't copy"; }
  };
  const share = canShare && el("button", { type: "button", textContent: "Share picture" });
  if (share) share.onclick = async (event) => {
    const color = getComputedStyle(event.target.closest(".card")).backgroundColor;
    share.disabled = true;
    try { await sharePicture({ headline: headline(turn, index), twist: turn.kicker, color }); } catch { share.textContent = "Couldn't share"; }
    share.disabled = false;
  };
  const check = !turn.check && !turn.card && inArtifact && el("button", {
    type: "button", textContent: "Check the receipts", disabled: Boolean(turn.checking), onclick: () => checkTurn(chat, turn),
  });
  const fresh = turn === newest;
  return el("article", { className: fresh ? "card new" : "card", tabIndex: -1 },
    el("div", { className: "row" },
      el("span", { className: `chip ${turn.standing}`, textContent: STANDINGS[turn.standing] }),
      el("span", { className: "depth", textContent: `Twist ${index + 1}` })),
    el("h2", { textContent: headline(turn, index) }),
    el("p", { textContent: turn.story }),
    el("p", { className: "twist", textContent: turn.kicker }),
    el("div", { className: "acts" },
      turn.card && el("a", { href: turn.card.url, target: "_blank", rel: "noopener", textContent: turn.card.house ? "See the source" : "Read the BrunchLore card" }), check, copy, share),
    drawReceipt(turn));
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
  const button = (textContent) => el("button", { type: "button", className: "main", textContent, onclick: () => ask(chat) });
  return el("section", { className: "chat" },
    el("p", { className: "said", textContent: `Hey chat, isn't it ironic that ${chat.say}` }),
    ...chat.turns.map((turn, i) => drawTurn(chat, turn, i)),
    el("div", { className: "after" },
      drawOffer(chat),
      chat.busy && el("p", { className: "note", textContent: "Digging through the archives…" }),
      chat.error && el("p", { className: "note", textContent: chat.error }),
      el("div", { className: "acts" },
        more && button(chat.error ? "Try again" : "Wait, it gets better"),
        !chat.busy && el("button", { type: "button", textContent: "Remove", onclick: () => remove(chat) })),
      !chat.busy && told > 0 && drawMadeForYou(chat)));
}

/** Answers made for one person are worked out with them by email. Their own mail app opens, and nothing goes until they send it. */
function drawMadeForYou(chat) {
  const body = `Isn't it ironic that ${chat.say}\n\nWhat I'd like made for me: `;
  return el("p", { className: "small" }, "Want one made just for you? ",
    el("a", { href: `mailto:hello@brunchlore.com?subject=${encodeURIComponent("Made for me: b'ironyLore")}&body=${encodeURIComponent(body)}`, textContent: "Email us" }),
    " and we'll work it out together.");
}

let newest = null;
function draw() {
  $("chats").replaceChildren(...chats.map(drawChat));
  $("example").hidden = chats.length > 0;
  $("send").disabled = chats.some((c) => c.busy);
  if (!newest) return;
  // Redrawing removed the button they pressed, so move on to the card it dealt.
  const card = document.querySelector(".card.new");
  card.focus({ preventScroll: true });
  card.scrollIntoView({ block: "nearest" });
  newest = null; // Only its first drawing drops in.
}

// ---- History is typing… --------------------------------------------------------

const FEW = 12;
let posts = [];
let showAll = false;
function drawBoard() {
  if (!canPost) return;
  // Google takes a few minutes to pass a post on, so people see their own right away.
  const mine = chats.filter((c) => c.posted === "yes" && justAsked.has(c)).map((c) => postable(c.say));
  const all = once([...mine, ...posts]);
  $("posts").replaceChildren(...(showAll ? all : all.slice(0, FEW)).map((say) => el("li", { textContent: say })));
  $("quiet").hidden = all.length > 0;
  $("allPosts").hidden = showAll || all.length <= FEW;
}

if (canPost) {
  $("board").hidden = false;
  $("allPosts").onclick = () => { showAll = true; drawBoard(); };
  drawBoard();
  // Nothing is asked of Google until they scroll this far.
  new IntersectionObserver(async ([entry], observer) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    try { posts = await loadPosts(); } catch { $("quiet").textContent = "Couldn't load the questions. Try again later."; }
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

/** People may type the whole question; the app already supplies the start of it. */
export function trimSay(text) {
  return text.trim().replace(/^(hey,? ?chat[,.!]?\s*)?((isn['’]?t|is|ain['’]?t) it ironic( that|,)?\s+)?/i, "").replace(/\s*\?+$/, "").trim();
}

function submit(text) {
  const say = trimSay(text);
  if (!say || $("send").disabled) return;
  const chat = { say, turns: [] };
  justAsked.add(chat);
  chats.unshift(chat);
  $("say").value = "";
  return ask(chat).then(() => chat);
}

$("ask").onsubmit = (event) => { event.preventDefault(); submit($("say").value); };
$("say").onkeydown = (event) => {
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) { event.preventDefault(); submit($("say").value); }
};
for (const button of document.querySelectorAll("#ideas button")) button.onclick = () => submit(button.textContent);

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

// ---- Installing, and running somewhere other than a website ---------------------

const inExtension = location.protocol === "chrome-extension:";
document.documentElement.classList.toggle("app", inExtension);
if (!inArtifact) {
  $("how").textContent = `It answers from BrunchLore's fact-checked cards, each with its sources. What you type stays on your device${canPost ? ", unless you agree to post a question" : ""}.`;
}
if (!window.claude && !inExtension && "serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");

addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  $("install").hidden = false;
  $("installHow").textContent = "It gets its own icon and window, and it's free.";
  $("install").onclick = () => event.prompt();
});
addEventListener("appinstalled", () => { $("install").hidden = true; $("installHow").textContent = "It's installed. Look for the egg glasses."; });
