// A subscriber's private page. Their link opens it, and the cards are unlocked in the browser.
import "../access.js";
import { STANDINGS } from "../lore.js";
import { plan } from "../made.js";
import { askInto, canAsk } from "./ask.js";
import { hang, pickGreat } from "../stamps.js";
import { codeIn, nameFor, open } from "../vault.js";

const STORE = "bironylore.mine";
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const read = () => { try { return codeIn(localStorage.getItem(STORE)); } catch { return ""; } };

// Stripe sends them here with the code after "?s=". It moves behind "#", where browsers don't send it to any website.
const arrived = codeIn(location.search) || codeIn(location.hash);
const code = arrived || read();
if (arrived) {
  try { localStorage.setItem(STORE, code); } catch { /* Private browsing: the link still works. */ }
}
if (code) history.replaceState(null, "", `${location.pathname}#${code}`);

function drawCard(card, index) {
  const link = (s) => el("a", { href: s.url, target: "_blank", rel: "noopener", textContent: s.name });
  const sources = card.sources.filter((s) => /^https?:\/\//.test(s.url));
  return hang(el("article", { className: "card" },
    el("div", { className: "row" },
      el("span", { className: `chip ${card.standing}`, textContent: STANDINGS[card.standing] ?? STANDINGS.disputed }),
      el("span", { className: "depth", textContent: `Card ${index + 1}` })),
    el("h2", { textContent: card.title }),
    el("p", { textContent: card.story }),
    el("p", { className: "twist", textContent: card.twist }),
    el("ul", { className: "from" }, ...sources.map((s) => el("li", {}, link(s))))), pickGreat(`${card.title} ${card.story} ${card.twist}`));
}

async function show() {
  if (!code) {
    $("note").textContent = "This page opens with the private link you got after you paid. Open that link again to see your cards.";
    return;
  }
  $("keep").hidden = false;
  $("copy").onclick = async () => {
    try { await navigator.clipboard.writeText(location.href); $("copy").textContent = "Copied. Keep it somewhere safe."; }
    catch { $("copy").textContent = "Couldn't copy. Bookmark this page instead."; }
  };
  if (plan) $("manage").replaceChildren(el("a", { href: plan.manage, target: "_blank", rel: "noopener", textContent: "Manage or cancel your plan" }));
  const name = await nameFor(code);
  if (canAsk) askInto($("questions"), name, el);
  let packs;
  try {
    const res = await fetch(`/assets/made/${name}`, { cache: "no-cache" });
    if (res.status === 404) {
      $("title").textContent = "Welcome in";
      $("note").textContent = "Your cards will show up right here once they're made. Bookmark this page or copy your private link now, because it's the only way in.";
      return;
    }
    if (!res.ok) throw new Error(res.status);
    packs = await open(code, await res.arrayBuffer());
  } catch {
    $("note").textContent = "Couldn't open your cards. Try again in a moment.";
    return;
  }
  $("note").textContent = "Made for you, and only you have this link. Don't share it unless you want to share your cards.";
  // The newest month comes first.
  $("packs").replaceChildren(...packs.toReversed().map(({ month, cards }) =>
    el("section", {}, el("h3", { textContent: month }), el("div", {}, ...cards.map(drawCard)))));
}
show();
