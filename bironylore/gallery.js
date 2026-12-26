// The gallery on the front page: paintings that fill the frame, swiped left and right. Scroll and the story comes up under the
// painting while it leans in. Click the left, middle or right of it and the curtain draws, with more to read. Some things in them can be tapped.
// The first painting is in index.html, with the box to ask in, and keeps its words under it so the page still scrolls. The things to tap were cut out of the paintings (art/gallery/o-NAME.webp).
import { tellAlone } from "./alone.js";
import { hangCurtain, part, third } from "./curtain.js";
import { fit, full, HEAD, onView, wholeUrl } from "./views.js";
import { door, onPlus, opened, paywall, plus } from "./gate.js";

const C = "https://commons.wikimedia.org/wiki/File:";
const W = "https://en.wikipedia.org/wiki/";
const G = "https://www.gutenberg.org/ebooks/";
// Each painting: its picture, its shape, the part to keep in view, and the things in it to tap.
// A spot is where it is and how big, as shares of the painting, then its cutout and what it is.
// `story` is what you scroll through, one part at a time: where to look (x, y, how close), the line, the rest, and the spot it belongs to.
// `sides` is what the curtain says when you click the left, the middle or the right of the painting.
const rooms = [
  {
    img: "home", shape: 1280 / 799, at: [0.5, 0.66], title: "Everybody showed up.",
    cap: `<a href="${C}%22The_School_of_Athens%22_by_Raffaello_Sanzio_da_Urbino.jpg">The School of Athens</a>, Raphael, 1509 to 1511`,
    from: [[`${W}The_School_of_Athens`, "The painting’s history, on Wikipedia"]],
    spots: [
      [0.4726, 0.5669, 0.0484, 0.1126, "hand", "Plato’s raised hand"],
      [0.4484, 0.8085, 0.1094, 0.1602, "man", "The man sulking on the steps"],
      [0.9035, 0.6858, 0.0508, 0.0951, "cap", "The face looking out at you"],
      [0.518, 0.199, 0.1109, 0.1176, "sky", "The windows in the dome"],
    ],
    story: [
      [0.4726, 0.62, 1.3, "Plato points at the sky.", "His student Aristotle, right beside him, holds a flat hand out over the ground. That face is believed to be Leonardo da Vinci’s.", 0],
      [0.4484, 0.8, 1.3, "The sulky one showed up late.", "He’s missing from Raphael’s full-size drawing. He’s believed to be Michelangelo, dressed as Heraclitus. A professor of vascular surgery studied his legs and found varicose veins.", 1],
      [0.9035, 0.68, 1.3, "Somebody’s looking at you.", "That’s Raphael. He painted himself in with the great minds, dressed as Apelles, the star painter of ancient Greece.", 2],
      [0.518, 0.2, 1.2, "The pope ordered this one.", "Julius II wanted it for his own rooms, and got a wall of Greek philosophers. Some think the building is shaped like a cross to help everybody get along.", 3],
    ],
    who: [
      ["Plato", "is in the middle on the left, old, gray and barefoot, pointing up. He’s carrying his own book."],
      ["Aristotle", "is beside him in gold trim and sandals. He brought his own book too."],
      ["Heraclitus", "is the one sulking on the steps, with a face believed to be Michelangelo’s."],
      ["Raphael", "is at the far right, looking out at you."],
      ["Everybody else", "is mostly a guess. Raphael left no list, and people have been arguing about it for five hundred years."],
    ],
    secret: ["It’s in your record collection.", [
      ["That’s not its name.", "Raphael never called it The School of Athens. The title came later."],
      ["He had help with the walls.", "The architect Bramante is said to have worked on the building. It looks a lot like the new St. Peter’s, which was his other job."],
      ["No perfect copies.", "The University of Virginia has a copy that’s four inches off on purpose. The Vatican wouldn’t allow one the same size."],
      ["Then it went platinum.", "Two of the figures are on the covers of Use Your Illusion I and II, by Guns N’ Roses."],
    ]],
  },
  {
    img: "socrates", shape: 1280 / 841, at: [0.6, 0.5], face: "socrates", alt: "Socrates on a bed, reaching for a cup of poison while his friends cry",
    title: "He asked too many questions.", intro: "Athens sentenced Socrates to drink poison. He kept teaching right up to the cup.",
    cap: `<a href="${C}David_-_The_Death_of_Socrates.jpg">The Death of Socrates</a>, Jacques-Louis David, 1787, The Met. Portrait: <a href="${C}Socrates_Louvre.jpg">marble head of Socrates</a>, photo by Eric Gaba (Sting), CC BY-SA 2.5`,
    from: [[`${G}1656`, "Plato’s Apology, free to read"], [`${G}1658`, "Plato’s Phaedo, free to read"], [`${W}The_Death_of_Socrates`, "The painting’s history, on Wikipedia"]],
    spots: [
      [0.525, 0.4685, 0.0703, 0.107, "cup", "The cup of poison"],
      [0.2691, 0.4881, 0.0836, 0.1225, "plato", "The old man at the foot of the bed"],
      [0.2094, 0.4209, 0.0688, 0.1237, "wife", "The woman waving from the stairs"],
      [0.645, 0.6159, 0.0727, 0.0999, "grip", "The hand on his leg"],
    ],
    story: [
      [0.6, 0.5, 1, "Athens had heard enough.", "In 399 BC a jury found Socrates guilty of corrupting the young and bringing in strange gods. He told them he was surprised it was so close. Thirty votes the other way and he would have walked."],
      [0.6, 0.42, 1.45, "Then he picked his own punishment.", "Asked what he deserved, he suggested free meals at the city’s table, like an Olympic champion. The jury went with poison."],
      [0.52, 0.5, 1.7, "He can’t watch.", "The young man with the cup covers his face. In Plato’s telling the whole room breaks down, and Socrates scolds them: “What is this strange outcry?”", 0],
      [0.24, 0.45, 1.9, "His wife is on the stairs.", "Xanthippe was sent home that morning, crying. Socrates said he sent the women away so nobody would make a scene. Then the men made one.", 2],
      [0.31, 0.55, 1.7, "That’s Plato, looking ancient.", "He was a young man then, and he wasn’t in the room. His own book says so: “Plato, if I am not mistaken, was ill.”", 1],
      [0.68, 0.56, 1.5, "The friend on his leg is Crito.", "He told Socrates there was no hurry. Socrates said he’d feel ridiculous saving a life that was already over. David signed his full name under Crito.", 3],
      [0.6, 0.5, 1, "Oh, it gets better:", "One of the Trudaine brothers, rich young Parisians, ordered this painting. Seven years after it was finished, the French Revolution executed them both."],
    ],
    who: [
      ["Socrates", "is the one in white, about 70 and still teaching. David made him fitter than the old statues do."],
      ["Plato", "sits at the foot of the bed, old and gray. He was really a young man, home sick."],
      ["Crito", "has a hand on his leg. He’s the old friend who kept looking for a way out."],
      ["Xanthippe", "is on the stairs behind them, looking back. She’s his wife, and she’s been sent home."],
      ["Apollodorus", "is at the far right, falling apart. Plato says he’d been weeping the whole time."],
    ],
    secret: ["The painter signed it twice.", [
      ["His initials", "are under Plato, who gave him the story and wasn’t there to see it."],
      ["His full name", "is under Crito, holding on to Socrates. That’s the one David is thought to have seen himself in."],
      ["It beat a rival.", "Pierre Peyron showed his own Death of Socrates at the same Paris show in 1787. Critics decided David’s was better."],
    ]],
  },
  {
    img: "shakespeare", shape: 1127 / 723, at: [0.3, 0.6], face: "shakespeare", alt: "Ophelia floating in a dark stream, holding flowers",
    title: "She got sick playing dead.", intro: "Shakespeare’s Ophelia drowns offstage. To paint it, Millais needed somebody to lie in the water.",
    cap: `<a href="${C}John_Everett_Millais_-_Ophelia_-_Google_Art_Project.jpg">Ophelia</a>, John Everett Millais, 1851 to 1852, Tate Britain. Portrait: <a href="${C}William_Shakespeare_by_John_Taylor,_edited.jpg">said to be Shakespeare</a>, attributed to John Taylor, about 1610`,
    from: [[`${W}Ophelia_(Millais)`, "The painting’s history, on Wikipedia"], [`${W}Lizzie_Siddal`, "Elizabeth Siddal, on Wikipedia"]],
    spots: [
      [0.4605, 0.5075, 0.087, 0.1521, "palm", "Her open hand"],
      [0.4002, 0.6874, 0.0657, 0.1024, "poppy", "The red poppy"],
      [0.6903, 0.4232, 0.0994, 0.1438, "roses", "The wild roses on the bank"],
      [0.0674, 0.1038, 0.1349, 0.1577, "twig", "The branches in the corner"],
    ],
    story: [
      [0.69, 0.42, 1.7, "The flies won.", "Millais painted the riverbank first, outdoors, up to eleven hours a day for five months. He wrote that Surrey’s flies were “more muscular” and loved human flesh, and that a murderer would be better off hanged.", 2],
      [0.6, 0.5, 1, "Then it snowed.", "So he had a little straw hut built and painted from inside it. He said it made him feel like Robinson Crusoe."],
      [0.46, 0.51, 1.8, "That river is a bathtub.", "Back in London, Elizabeth Siddall, 22, lay in the tub fully dressed, in winter. Lamps kept the water warm until they went out, and Millais was too busy painting to notice.", 0],
      [0.3, 0.55, 1.6, "The bill came later.", "She caught a bad cold. Her father sent Millais a letter demanding £50 for the doctor. Millais’s son says he settled for less."],
      [0.4, 0.69, 1.9, "Shakespeare never mentioned the poppy.", "The other flowers match the play. Millais added this one because poppies meant sleep and death. He put the spoiler in the bouquet.", 1],
      [0.09, 0.12, 1.8, "There’s a rat behind the frame.", "Millais painted a water vole swimming beside her. Visitors guessed hare, then rabbit, then dog or cat, so he painted it out. A sketch of it is still in one upper corner, hidden by the frame.", 3],
      [0.3, 0.55, 1, "Oh, it gets better:", "When it was first shown, The Times said it “makes us think of a dairymaid in a frolic.” Experts now value it at £30 million or more."],
    ],
    who: [
      ["Ophelia", "is out of her mind with grief. In Hamlet a willow branch breaks under her while she’s hanging flowers on it."],
      ["Nobody sees it.", "In the play her drowning happens offstage. The queen walks in and describes it."],
      ["Elizabeth Siddall", "is the one in the tub. She had been working in a hat shop when the painters found her."],
      ["She painted too.", "The critic John Ruskin later paid her £150 a year for everything she drew and painted."],
    ],
    secret: ["Her poems came back too.", [
      ["She married a painter.", "Dante Gabriel Rossetti put his only copy of some poems in her coffin, beside her head, when she died in 1862."],
      ["Then he wanted them back.", "Seven years later he had the coffin dug up. A doctor disinfected the book."],
      ["The spelling is his circle’s.", "She was born Siddall. She took up the version with one L in 1853."],
    ]],
  },
  {
    img: "voltaire", shape: 1280 / 842, at: [0.36, 0.55], face: "voltaire", alt: "A crowd in wigs and silk listening to a reading in a room hung with paintings",
    title: "An art gallery for a writing app. Is that ironic?", intro: "Yes. And it gets better.",
    cap: `<a href="${C}Salon_de_Madame_Geoffrin.jpg">In the Salon of Madame Geoffrin in 1755</a>, Lemonnier, 1812, Château de Malmaison. Portrait: <a href="${C}Nicolas_de_Largillière_-_Portrait_de_Voltaire_(1694-1778)_en_1718_-_P208_-_musée_Carnavalet_-_5_(cropped).jpg">Voltaire</a>, Nicolas de Largillière, 1718`,
    from: [[`${W}In_the_Salon_of_Madame_Geoffrin_in_1755`, "The painting"], [`${W}Marie_Th%C3%A9r%C3%A8se_Rodet_Geoffrin`, "Madame Geoffrin"], [`${W}Muses`, "The Muses"], [`${W}Montesquieu`, "Montesquieu"], [`${W}L%27Orphelin_de_la_Chine`, "The play"], [`${W}Voltaire`, "Voltaire"]],
    spots: [
      [0.3554, 0.2447, 0.1562, 0.1948, "picture", "The painting on the wall"],
      [0.3579, 0.6586, 0.0703, 0.1081, "pages", "The pages he’s reading"],
      [0.8032, 0.386, 0.0625, 0.1354, "candles", "The unlit candles"],
    ],
    story: [
      [0.36, 0.25, 1.7, "“Museum” means home of the Muses.", "There were nine. They covered epic poetry, history, music, dance, even astronomy. Painting and sculpture never got one. The gallery is named after the writers’ side.", 0],
      [0.36, 0.64, 1.7, "They all came to hear writing.", "He’s reading Voltaire’s play The Orphan of China out loud, in a room covered in paintings. An art gallery for writers. Paris already had one.", 1],
      [0.36, 0.55, 1, "The hostess never went to school.", "Madame Geoffrin wasn’t given an education, so she had the best minds in Paris over twice a week. Mondays were for artists. Wednesdays were for writers."],
      [0.8, 0.4, 1.7, "One guest had a good excuse.", "Montesquieu is in this crowd. He died in February 1755, and the play opened that August. It was painted 57 years later, so who was going to check?", 2],
      [0.36, 0.55, 1, "Oh, it gets better:", "The writer everybody came to hear couldn’t come. The king had banned Voltaire from Paris the year before, so he sent the play and stayed in Geneva."],
    ],
    who: [
      ["Madame Geoffrin", "is the hostess. She was up at five every morning and ran her dinners on a schedule."],
      ["Voltaire", "is there as a bust. The king had banned him from Paris."],
      ["Rousseau and Diderot", "are both in the crowd, along with Montesquieu, who had an excuse."],
      ["The composer Rameau", "is there too. So is Buffon, who wrote about every animal he could find."],
    ],
    secret: ["The party never happened like this.", [
      ["It’s a wish.", "Lemonnier painted it in 1812, looking back at the clever people from before the Revolution."],
      ["The play was borrowed.", "Voltaire built it on The Orphan of Zhao, a Chinese play about 500 years older."],
      ["He took a part.", "In 1763 Voltaire acted in it with some amateurs. He played Genghis Khan."],
    ]],
  },
];

const stage = document.getElementById("stage");
const hold = document.getElementById("hold");
const rail = document.getElementById("rail");
const [prev, next, caption, hint] = ["prev", "next", "caption", "hint"].map((id) => document.getElementById(id));
const across = matchMedia("(min-aspect-ratio:1/1)");
const still = matchMedia("(prefers-reduced-motion:reduce)");
const art = (name) => `art/${name}.webp`;
const WIDE = 1280; // The paintings are laid out this wide, then scaled.

// Everything in here is written above, never typed by anybody.
const spotHtml = ([x, y, w, h, name, what], j) => `<button type="button" class="spot" data-spot="${j}" aria-label="${what}" style="left:${x * 100}%;top:${y * 100}%;width:${w * 100}%;height:${h * 100}%;--d:${j * -1.7}s"><img src="${art(`gallery/o-${name}`)}" alt="" loading="lazy"></button>`;
const talk = `<div aria-live="polite"><div class="tale"></div><div class="turns"><button type="button" class="on">Look closer</button><button type="button" class="off" hidden>Just the art</button></div></div>`;
const telling = (head, text) => `<section class="telling"><div class="in"><h2>${head}</h2><p>${text}</p></div></section>`;
rail.insertAdjacentHTML("beforeend", rooms.slice(1).map((m) => `<section class="room reads"><div class="view"><div class="art-in"><img src="${art(`scenes/${m.img}`)}" alt="${m.alt}" loading="lazy"></div></div><img class="face" src="${art(`gallery/p-${m.face}`)}" alt="" loading="lazy">
<div class="reel" tabindex="0" role="group" aria-label="The story. Scroll to read."><section class="telling"></section>${telling(m.title, m.intro)}${m.story.map((s) => telling(s[3], s[4])).join("")}</div></section>`).join(""));
const els = [...rail.children];
els[0].querySelector(".title").insertAdjacentHTML("afterend", talk);
els.forEach((e, i) => {
  e.setAttribute("aria-label", `Painting ${i + 1} of ${rooms.length}`);
  const box = e.querySelector(".art-in");
  box.insertAdjacentHTML("beforeend", rooms[i].spots.map(spotHtml).join(""));
  Object.assign(box.style, { width: `${WIDE}px`, height: `${WIDE / rooms[i].shape}px` });
});
const views = els.map((e) => e.querySelector(".view"));
const wholes = views.map((view) => { // The whole painting, for the full gallery on phones.
  const img = Object.assign(new Image(), { className: "whole-one", alt: "" });
  img.addEventListener("load", () => measure());
  view.append(img);
  return img;
});
const boxes = els.map((e) => e.querySelector(".art-in"));
const reels = els.map((e) => e.querySelector(".reel"));
let here = 0; // The painting in the frame.
let open = -1; // The part of the first painting's story that is showing.
let [mx, my] = [0, 0];
const share = rooms.map(() => 0.69); // How much of the frame the painting keeps while you read.
const step = rooms.map(() => 0);
const hung = rooms.map(() => null); // How big each one hangs whole, in the full gallery on phones.
const seen = rooms.map(() => null); // Where each painting is hanging right now.

// ---- What is free ----------------------------------------------------------------
// Every painting, its title and its caption. The story of one is a story like any other: one a day, and the rest with Plus.

const address = (i) => `index.html#painting-${rooms[i].img}`;
const locked = (i) => !plus.seen(address(i));
/** Runs `then` once the story of painting `i` may be read. */
function unlock(i, then) {
  if (!locked(i)) return then();
  if (!plus.may(address(i))) return void paywall(then);
  opened(address(i));
  then();
}

// ---- The curtain ---------------------------------------------------------------

const links = (m) => { const p = document.createElement("p"); p.className = "behind"; p.append("Where the stories come from: ", ...m.from.flatMap(([href, textContent], n) => [n ? ", " : "", Object.assign(document.createElement("a"), { href, textContent, target: "_blank", rel: "noopener" })])); return p; };
const sides = [
  { name: "Who’s who", title: "Who’s who", body: () => [...rooms[here].who.map(part), links(rooms[here])] },
  { name: "The story", get title() { return rooms[here].title; }, body: () => [...rooms[here].story.map((s) => part([s[3], s[4]])), links(rooms[here])] },
  { name: "The secret", get title() { return rooms[here].secret[0]; }, body: () => [...rooms[here].secret[1].map(part), links(rooms[here])] },
];
const curtain = hangCurtain(hold, { sides, pull: () => unlock(here, () => curtain.open(1)), moved() {
  rail.inert = curtain.shown();
  hang();
} });

// ---- Hanging the paintings -------------------------------------------------------

/** Where painting `i` should hang: all of the frame at rest, the top of it while you read, and beside the curtain if you keep it. */
function aim(i) {
  const m = rooms[i], W = hold.clientWidth, all = hold.clientHeight, tall = WIDE / m.shape, on = curtain.shown();
  if (on && hold.classList.contains("keep")) {
    const f = frameWidth(), wide = across.matches, // The same rule as the curtain in look.css, or it would cover the painting.
      w = wide ? W * 0.58 : W, h = wide ? all : all * 0.36, s = Math.min((w - f) / WIDE, (h - f) / tall);
    return { x: f + (w - f - WIDE * s) / 2, y: f + (h - f - tall * s) / 2, s, h: all, p: 0, w: W, f: 0 };
  }
  const reel = reels[i], pos = reel && !on ? reel.scrollTop / reel.clientHeight : 0, p = Math.min(1, pos);
  const own = !on && hung[i], f = own ? frameWidth() : 0, w = own ? own.w : W;
  const h = on ? all : own ? own.h : reel ? all * (1 - (1 - share[i]) * p) : views[i].clientHeight;
  const look = on ? null : reel ? m.story[Math.round(pos) - 2] : m.story[open];
  const [x, y, close] = look ?? [...m.at, 1], s = Math.max(w / WIDE, h / tall) * 1.03 * close, far = (v, low) => Math.min(0, Math.max(low, v));
  return { x: f + far(w / 2 - x * WIDE * s + mx * -14, w - WIDE * s), y: f + far(h / 2 - y * tall * s + my * -10, h - tall * s), s, h, p, w, f };
}
const frameWidth = () => parseFloat(getComputedStyle(document.querySelector(".frame"), "::after").borderTopWidth) || 20;

let frame = 0;
/** Moves the painting toward where it should hang, a little on every frame, so it leans in instead of jumping. */
function draw() {
  const i = here, to = aim(i), now = (seen[i] ??= { ...to }), tall = WIDE / rooms[i].shape;
  let far = 0;
  for (const k in to) {
    const gap = to[k] - now[k];
    now[k] += gap * (still.matches || !"xys".includes(k) ? 1 : 0.075);
    far = Math.max(far, Math.abs(gap) * (k === "s" ? 900 : 1));
  }
  // It always covers its space, even while it is still catching up.
  if (!curtain.shown()) {
    now.s = Math.max(now.s, now.w / WIDE, now.h / tall);
    now.x = Math.min(now.f, Math.max(now.f + now.w - WIDE * now.s, now.x));
    now.y = Math.min(now.f, Math.max(now.f + now.h - tall * now.s, now.y));
  }
  boxes[i].style.transform = `translate(${now.x}px,${now.y}px) scale(${now.s})`;
  if (hung[i]) {
    const f = frameWidth(), low = Math.max(HEAD, (hold.clientHeight - hung[i].h - 2 * f) / 2); // In the middle of the wall, and up as they read.
    views[i].style.cssText = `width:${hung[i].w + 2 * f}px;height:${hung[i].h + 2 * f}px;top:${reels[i] ? low + (HEAD - low) * now.p : 0}px`;
    els[i].classList.toggle("leans", reels[i] ? now.p > 0.9 : open >= 0);
  } else views[i].style.cssText = reels[i] ? `height:${now.h}px` : "";
  if (reels[i]) els[i].style.setProperty("--p", now.p);
  frame = far > 0.3 ? requestAnimationFrame(draw) : 0;
}
const hang = () => { frame ||= requestAnimationFrame(draw); };

/** Gives the words the room they need, and the painting all the rest. */
function measure() {
  if (curtain.shown()) return hang();
  const small = full(), f = frameWidth(), hang1 = (i, tall) => { hung[i] = small ? fit(wholes[i].naturalWidth / wholes[i].naturalHeight || rooms[i].shape, hold.clientWidth - 12 - 2 * f, Math.max(170, tall)) : null; };
  if (small && !wholes[0].src) wholes.forEach((img, i) => { img.src = wholeUrl(rooms[i].img); });
  hang1(0, innerHeight * 0.5);
  views[0].style.cssText = small ? `width:${hung[0].w + 2 * f}px;height:${hung[0].h + 2 * f}px` : ""; // It decides how tall the wall is.
  const all = hold.clientHeight;
  if (!all) return;
  hold.style.setProperty("--full", `${all}px`); // So the frame keeps its size when the curtain draws.
  reels.forEach((reel, i) => {
    if (!reel) return;
    const need = Math.max(...[...reel.querySelectorAll(".in")].map((e) => e.offsetHeight)) + frameWidth() + 34;
    share[i] = Math.max(0.5, Math.min(0.72, 1 - need / all));
    hang1(i, all - HEAD - need - f);
    reel.style.setProperty("--line", `${small ? HEAD + hung[i].h + 2 * f : all * share[i]}px`);
    reel.scrollTop = step[i] * reel.clientHeight;
    if (i !== here) seen[i] = null;
  });
  // The ones beside it are ready before you swipe to them.
  const now = here;
  rooms.forEach((_, i) => { here = i; seen[i] ??= aim(i); cancelAnimationFrame(frame); draw(); });
  here = now;
  cancelAnimationFrame(frame);
  frame = 0;
  hang();
}

/** Shows part `j` of the first painting's story under it, or the box to ask in with -1. */
function tell(j) {
  open = j;
  const e = els[0], s = rooms[0].story[j];
  e.classList.toggle("has", Boolean(s));
  const line = (tag, textContent) => Object.assign(document.createElement(tag), { textContent });
  e.querySelector(".tale").replaceChildren(...(s ? [line("h2", s[3]), line("p", s[4])] : []));
  e.querySelector(".on").textContent = s ? "And then?" : "Look closer";
  if (locked(0)) e.querySelector(".on").append(" ", line("small", plus.left() ? "today’s free story" : "with Plus"));
  e.querySelector(".off").hidden = !s;
  hang();
}

// ---- Swiping, scrolling and clicking ------------------------------------------------

const at = () => rail.scrollLeft / rail.clientWidth;
const go = (i) => rail.scrollTo({ left: i * rail.clientWidth, behavior: still.matches ? "auto" : "smooth" });
function swiped() {
  const now = at(), i = Math.max(0, Math.min(rooms.length - 1, Math.round(now)));
  els.forEach((e, n) => e.style.setProperty("--o", Math.max(0, 1 - Math.abs(now - n) * 1.9).toFixed(3)));
  prev.disabled = i <= 0;
  next.disabled = i >= rooms.length - 1;
  if (i === here && caption.dataset.of === String(i)) return;
  arrived(i);
}
function arrived(i) {
  here = i;
  caption.dataset.of = i;
  caption.innerHTML = rooms[i].cap.replaceAll("<a ", `<a target="_blank" rel="noopener" `);
  const touch = matchMedia("(pointer:coarse)").matches;
  hint.textContent = `${i ? (touch ? "Swipe up for the story, or tap" : "Scroll for the story, or click") : (touch ? "Tap" : "Click")} the left, middle or right of the painting${!locked(i) ? "" : plus.left() ? ". It’s today’s free story" : ". Stories come with Plus"}`;
  hang();
}

const spotAt = (x, y) => document.elementsFromPoint(x, y).find((e) => e.classList.contains("spot"));
/** Goes to the part of the story about something in the painting. */
function show(i, j) {
  const n = rooms[i].story.findIndex((s) => s[5] === j);
  if (reels[i]) reels[i].scrollTo({ top: (n + 2) * reels[i].clientHeight, behavior: still.matches ? "auto" : "smooth" });
  else tell(open === n ? -1 : n);
}
rail.addEventListener("click", (event) => {
  const { target, clientX: x, clientY: y } = event, i = els.indexOf(target.closest(".room"));
  if (i < 0 || target.closest("a, form, .in, #ideas button:not([data-to])")) return;
  const button = target.closest("button") ?? spotAt(x, y);
  if (button?.dataset.spot) return unlock(i, () => show(i, Number(button.dataset.spot)));
  if (button?.dataset.to) return go(Number(button.dataset.to));
  if (button?.classList.contains("off")) { tell(-1); els[0].querySelector(".on").focus({ preventScroll: true }); return; }
  if (button?.classList.contains("on")) return unlock(0, () => tell((open + 1) % rooms[0].story.length));
  if (!button && y < views[i].getBoundingClientRect().bottom) unlock(i, () => curtain.open(third(hold.getBoundingClientRect(), x)));
});
reels.forEach((reel, i) => {
  if (!reel) return;
  const tellings = [...reel.children];
  reel.addEventListener("scroll", () => {
    step[i] = Math.round(reel.scrollTop / reel.clientHeight);
    tellings.forEach((e, n) => e.classList.toggle("now", n === step[i]));
    if (i === here) hang();
  }, { passive: true });
});
rail.addEventListener("scroll", swiped, { passive: true });
prev.onclick = () => go(here - 1);
next.onclick = () => go(here + 1);
hold.addEventListener("keydown", (event) => {
  if (event.target.closest("textarea") || curtain.shown()) return;
  const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
  if (by) { event.preventDefault(); go(Math.max(0, Math.min(rooms.length - 1, here + by))); }
  else if (event.key === "Enter" && event.target.matches(".reel")) unlock(here, () => curtain.open(1));
});

// With a mouse: the painting leans a little, the frame catches the light under the part you'd click, and things in the painting wake up.
const glints = [0, 1, 2].map((n) => { const e = Object.assign(document.createElement("i"), { className: "glint", ariaHidden: "true" }); e.style.left = `${(n * 2 + 1) * 100 / 6}%`; hold.append(e); return e; });
if (matchMedia("(hover:hover)").matches) {
  let lit = null;
  hold.addEventListener("pointermove", (event) => {
    if (curtain.shown()) return;
    if (!still.matches) { mx = (event.clientX / innerWidth) * 2 - 1; my = (event.clientY / innerHeight) * 2 - 1; hang(); }
    const over = event.clientY < views[here].getBoundingClientRect().bottom, spot = over ? spotAt(event.clientX, event.clientY) : null;
    glints.forEach((g, n) => g.classList.toggle("lit", over && !spot && n === third(hold.getBoundingClientRect(), event.clientX)));
    if (spot !== lit) { lit?.classList.remove("lit"); spot?.classList.add("lit"); lit = spot; }
  });
  hold.addEventListener("pointerleave", () => { lit?.classList.remove("lit"); lit = null; glints.forEach((g) => g.classList.remove("lit")); });
}


// While the paintings are alone on the wall, the page keeps up underneath.
tellAlone({
  list: () => rooms.map((m) => m.img),
  up: () => rooms[here].img,
  clear: () => { curtain.close(); hold.classList.remove("keep"); },
  pick(id) { rail.scrollTo({ left: rooms.findIndex((m) => m.img === id) * rail.clientWidth, behavior: "instant" }); swiped(); },
  place: () => (hung[here] ? { box: views[here].getBoundingClientRect(), tall: hung[here].h } : { box: hold.getBoundingClientRect(), tall: views[here].getBoundingClientRect().height - frameWidth() }),
});

/** Puts a door under the first words of each painting whose story hasn't been read, in place of the rest of it. */
function doors() {
  reels.forEach((reel, i) => {
    if (!reel) return;
    els[i].classList.toggle("shut", locked(i));
    reel.querySelector(".unread")?.remove();
    if (!locked(i)) return;
    const line = Object.assign(document.createElement("p"), { className: "unread" });
    line.append(door(address(i), "Read the story", () => reel.scrollTo({ top: 2 * reel.clientHeight, behavior: still.matches ? "auto" : "smooth" })));
    reel.querySelectorAll(".in")[0].append(line);
  });
  if (!locked(0) || open < 0) tell(open);
  arrived(here);
  measure();
}

swiped();
doors();
onPlus(doors);
onView(() => { curtain.close(); seen.fill(null); measure(); });
new ResizeObserver(measure).observe(hold);
document.fonts?.ready.then(measure);
