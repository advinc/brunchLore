// "History is typing…": questions no card fits, posted where everyone can see them until they get a card.
// Posts go through a Google Form into a Google Sheet, and the page reads them back from there.
import * as config from "./config.js";
import { native } from "./native.js";
import { scrub } from "./scrub.js";

const board = config.board; // Missing or null: the section is hidden, and the app never offers to post.
export const canPost = Boolean(board);

/** Words that keep a post off the page. Anyone can send to the form, so this runs on what comes back too. */
const RUDE = /\b(?:\w*fuck\w*|\w*shit\w*|bitch\w*|cunt\w*|dick(?:head|s)?|cock(?:s|sucker\w*)?|pussy|pussies|whore\w*|slut\w*|asshole\w*|bastards?|wank\w*|porn\w*|nudes?|sex\w*|penis\w*|vagina\w*|nigg\w+|fag(?:s|got\w*)?|dyke\w*|trann(?:y|ies)|retard\w*|kikes?|spics?|chinks?|gooks?|wetback\w*|raghead\w*|nazis?|hitler|pedo\w*|paedo\w*|terrorist\w*)\b/i;

/** The words that may be shown to everyone, or "" when they can't be. */
export function postable(text) {
  const say = scrub(text);
  return RUDE.test(say) ? "" : say;
}

/** Reads the second column of a CSV with a header row: the question, after its time. Newest first, once each. */
export function readPosts(csv) {
  const rows = [[""]];
  for (const [part, quoted] of csv.matchAll(/"((?:[^"]|"")*)"|\r?\n|,|[^",\r\n]+/g)) {
    if (part === ",") rows.at(-1).push("");
    else if (/^\r?\n$/.test(part)) rows.push([""]);
    else rows.at(-1).push(rows.at(-1).pop() + (quoted === undefined ? part : quoted.replaceAll('""', '"')));
  }
  return once(rows.slice(1).reverse().map((row) => postable(row[1] ?? "")));
}

const key = (say) => say.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
/** Leaves out blanks and repeats. */
export function once(posts) {
  const seen = new Set();
  return posts.filter((say) => say && !seen.has(key(say)) && seen.add(key(say)));
}

export async function loadPosts() {
  const res = await fetch(board.read);
  if (!res.ok) throw new Error("Couldn't load the questions.");
  return readPosts(await res.text());
}

/** Google doesn't let a page read the form's answer, so this only fails when there's no connection. */
async function send(say) {
  await fetch(board.post, { method: "POST", mode: "no-cors", body: new URLSearchParams({ [board.field]: say }) });
}

/** What to show under a chat, or null: { note, action, run }. */
export function offer(chat, redraw) {
  const [turn] = chat.turns;
  if (!turn?.card || !(canPost || native)) return null;
  // In Apple's apps the posting happens on the website, which shows the words again before anything is sent.
  if (!canPost) return !turn.miss ? { action: "Doesn't fit?", run: () => { turn.miss = true; redraw(); } } : {
    note: "No card fits that yet. Want us to look into it? You can post it on brunchlore.com. You'll see it there before anything is posted.",
    action: "Take it to the website",
    run: () => open(`https://brunchlore.com/bironylore/#ask=${encodeURIComponent(chat.say)}`, "_blank"),
  };
  if (chat.posted === "sending") return { note: "Posting…" };
  if (chat.posted === "yes") return { note: "Posted. It's under “History is typing…” until it gets a card. Everyone else sees it in a few minutes." };
  if (!turn.miss) return { action: "Doesn't fit?", run: () => { turn.miss = true; redraw(); } };
  const say = postable(chat.say);
  if (!say) return { note: "No card fits that yet, and it isn't one we can post." };
  const post = async () => {
    chat.posted = "sending";
    redraw();
    try { await send(say); chat.posted = "yes"; } catch { chat.posted = "failed"; }
    redraw();
  };
  if (chat.posted === "failed") return { note: "Couldn't post that. Check your connection.", action: "Try again", run: post };
  return {
    note: `No card fits that yet. Want to post it on brunchlore.com, so we can look into it? Everyone will see this, without your name: “${say}”. If you're under 13, ask a grown-up first.`,
    action: "I agree, post it",
    run: post,
  };
}
