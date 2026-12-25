// The gallery on the front page: paintings that fill the frame, swiped left and right, with things in them to tap.
// The first painting is in index.html, with the box to ask in. The things to tap were cut out of the paintings (art/gallery/o-NAME.webp).
const C = "https://commons.wikimedia.org/wiki/File:";
const W = "https://en.wikipedia.org/wiki/";
// Each painting: its picture, its shape, the part to keep in view, and its spots.
// A spot is where it is and how big, as shares of the painting, its cutout, what it is, then the headline, the story and the twist.
const rooms = [
  {
    img: "home", shape: 1280 / 799, at: [0.5, 0.66],
    spots: [
      [0.4726, 0.5669, 0.0484, 0.1126, "hand", "Plato’s raised hand",
        "Plato points at the sky.", "His student Aristotle, right beside him, holds a flat hand out over the ground.", "That face is believed to be Leonardo da Vinci’s."],
      [0.4484, 0.8085, 0.1094, 0.1602, "man", "The man sulking on the steps",
        "The sulky one showed up late.", "He’s missing from Raphael’s full-size drawing. He’s believed to be Michelangelo, dressed as Heraclitus.", "A professor of vascular surgery studied his legs and found varicose veins."],
      [0.9035, 0.6858, 0.0508, 0.0951, "cap", "The face looking out at you",
        "Somebody’s looking at you.", "That’s Raphael. He painted himself in with the great minds.", "He’s dressed as Apelles, the star painter of ancient Greece."],
      [0.518, 0.199, 0.1109, 0.1176, "sky", "The windows in the dome",
        "The pope ordered this one.", "Julius II wanted it for his own rooms, and got a wall of Greek philosophers.", "Some think the building is shaped like a cross to help everybody get along."],
    ],
  },
  {
    img: "socrates", shape: 1280 / 841, at: [0.6, 0.5], face: "socrates", alt: "Socrates on a bed, reaching for a cup of poison while his friends cry",
    title: "He asked too many questions.", story: "Athens sentenced Socrates to drink poison. He kept teaching right up to the cup.",
    cap: `<a href="${C}David_-_The_Death_of_Socrates.jpg">The Death of Socrates</a>, Jacques-Louis David, 1787, The Met. Portrait: <a href="${C}Socrates_Louvre.jpg">marble head of Socrates</a>, photo by Eric Gaba (Sting), CC BY-SA 2.5. <a href="${W}The_Death_of_Socrates">Where the stories come from</a>`,
    spots: [
      [0.525, 0.4685, 0.0703, 0.107, "cup", "The cup of poison",
        "He can’t watch.", "The young man handing over the poison covers his face and looks away.", "The only calm people here are the one dying and the one who wasn’t there."],
      [0.2691, 0.4881, 0.0836, 0.1225, "plato", "The old man at the foot of the bed",
        "That’s Plato, looking ancient.", "He was a young man when Socrates died, and he wasn’t in the room.", "David may have painted what an old Plato saw in his head as he wrote it down."],
      [0.2094, 0.4209, 0.0688, 0.1237, "wife", "The woman waving from the stairs",
        "His wife is on the stairs.", "Socrates had already sent Xanthippe away.", "She gets one look back, in the far corner of his most famous scene."],
      [0.645, 0.6159, 0.0727, 0.0999, "grip", "The hand on his leg",
        "The painter signed it twice.", "His initials are under Plato, who told the story. His full name is under Crito, who’s holding on to Socrates’ leg.", "He signed his name to the friend who wouldn’t let go."],
    ],
  },
  {
    img: "shakespeare", shape: 1127 / 723, at: [0.3, 0.6], face: "shakespeare", alt: "Ophelia floating in a dark stream, holding flowers",
    title: "She got sick playing dead.", story: "Shakespeare’s Ophelia drowns offstage. To paint it, Millais needed somebody to lie in the water.",
    cap: `<a href="${C}John_Everett_Millais_-_Ophelia_-_Google_Art_Project.jpg">Ophelia</a>, John Everett Millais, 1851 to 1852, Tate Britain. Portrait: <a href="${C}William_Shakespeare_by_John_Taylor,_edited.jpg">said to be Shakespeare</a>, attributed to John Taylor, about 1610. <a href="${W}Ophelia_(Millais)">Where the stories come from</a>`,
    spots: [
      [0.4605, 0.5075, 0.087, 0.1521, "palm", "Her open hand",
        "That river is a bathtub.", "Elizabeth Siddall, 22, lay in it fully dressed, in winter. Lamps kept the water warm until they went out, and Millais was too busy painting to notice.", "Her father sent him a letter demanding £50 for the doctor."],
      [0.4002, 0.6874, 0.0657, 0.1024, "poppy", "The red poppy",
        "Shakespeare never mentioned the poppy.", "The other flowers match the play. Millais added this one because poppies meant sleep and death.", "He put the spoiler in the bouquet."],
      [0.6903, 0.4232, 0.0994, 0.1438, "roses", "The wild roses on the bank",
        "The flies won.", "Millais painted the riverbank outdoors and wrote that Surrey’s flies were “more muscular” and loved human flesh.", "He said the job was a worse punishment for a murderer than hanging."],
      [0.0674, 0.1038, 0.1349, 0.1577, "twig", "The branches in the corner",
        "There’s a rat behind the frame.", "Millais painted a water vole swimming beside her. Visitors guessed hare, then rabbit, then dog or cat, so he painted it out.", "A sketch of it is still in one upper corner of the canvas, hidden by the frame."],
    ],
  },
  {
    img: "voltaire", shape: 1280 / 842, at: [0.36, 0.55], face: "voltaire", alt: "A crowd in wigs and silk listening to a reading in a room hung with paintings",
    title: "An art gallery for a writing app. Is that ironic?", story: "Yes. And it gets better.",
    cap: `<a href="${C}Salon_de_Madame_Geoffrin.jpg">In the Salon of Madame Geoffrin in 1755</a>, Lemonnier, 1812, Château de Malmaison. Portrait: <a href="${C}Nicolas_de_Largillière_-_Portrait_de_Voltaire_(1694-1778)_en_1718_-_P208_-_musée_Carnavalet_-_5_(cropped).jpg">Voltaire</a>, Nicolas de Largillière, 1718. Where the stories come from: <a href="${W}In_the_Salon_of_Madame_Geoffrin_in_1755">the painting</a>, <a href="${W}Muses">the Muses</a>, <a href="${W}Montesquieu">Montesquieu</a>, <a href="${W}L%27Orphelin_de_la_Chine">the play</a>`,
    spots: [
      [0.3554, 0.2447, 0.1562, 0.1948, "picture", "The painting on the wall",
        "“Museum” means home of the Muses.", "There were nine. They covered epic poetry, history, music, dance, even astronomy.", "Painting and sculpture never got one. The gallery is named after the writers’ side."],
      [0.3579, 0.6586, 0.0703, 0.1081, "pages", "The pages he’s reading",
        "They all came to hear writing.", "He’s reading Voltaire’s play The Orphan of China out loud, in a room covered in paintings.", "An art gallery for writers. Paris already had one."],
      [0.8032, 0.386, 0.0625, 0.1354, "candles", "The unlit candles",
        "One guest had a good excuse.", "Montesquieu is in this crowd. He died in February 1755, and the play opened that August.", "It was painted 57 years later, so who was going to check?"],
    ],
  },
];

const stage = document.getElementById("stage");
const rail = document.getElementById("rail");
const [prev, next] = ["prev", "next"].map((id) => document.getElementById(id));
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
const art = (name) => `art/${name}.webp`;

// Everything in here is written above, never typed by anybody.
const spotHtml = ([x, y, w, h, name, what], j) => `<button type="button" class="spot" data-spot="${j}" aria-expanded="false" aria-label="${what}" style="left:${x * 100}%;top:${y * 100}%;width:${w * 100}%;height:${h * 100}%;--d:${j * -1.7}s"><img src="${art(`gallery/o-${name}`)}" alt="" loading="lazy"></button>`;
const talk = `<div aria-live="polite"><div class="tale"></div><div class="turns"><button type="button" class="on">Look closer</button><button type="button" class="off" hidden>Just the art</button></div></div>`;
rail.insertAdjacentHTML("beforeend", rooms.slice(1).map((m) => `<section class="room"><div class="view"><div class="art-in"><img src="${art(`scenes/${m.img}`)}" alt="${m.alt}" loading="lazy"></div><img class="face" src="${art(`gallery/p-${m.face}`)}" alt="" loading="lazy"></div>
<div class="words"><h2 class="title">${m.title}</h2>${talk}<p class="behind">${m.cap.replaceAll("<a ", `<a target="_blank" rel="noopener" `)}</p></div></section>`).join(""));
const els = [...rail.children];
els[0].querySelector(".behind").insertAdjacentHTML("beforebegin", talk);
els.forEach((e, i) => {
  e.setAttribute("aria-label", `Painting ${i + 1} of ${rooms.length}`);
  e.querySelector(".art-in").insertAdjacentHTML("beforeend", rooms[i].spots.map(spotHtml).join(""));
});
const open = rooms.map(() => -1);
let [mx, my] = [0, 0];

/** Keeps the painting covering the window, with the chosen spot in clear view. */
function place(i) {
  const m = rooms[i], view = els[i].querySelector(".view"), box = els[i].querySelector(".art-in");
  const f = parseFloat(getComputedStyle(document.querySelector(".frame"), "::after").borderTopWidth) || 20;
  const w = view.clientWidth - 2 * f, h = view.clientHeight - 2 * f, wide = w > h, spot = m.spots[open[i]];
  const H = Math.max(h, w / m.shape) * 1.05 * (spot && wide ? 1.22 : 1), L = H * m.shape, [px, py] = spot ?? m.at;
  const x = Math.min(0, Math.max(w - L, w * (spot && wide ? 0.56 : 0.5) - px * L + mx * -14));
  const y = Math.min(0, Math.max(h - H, h * (spot ? 0.34 : 0.5) - py * H + my * -10));
  Object.assign(box.style, { width: `${L}px`, height: `${H}px`, transform: `translate(${f + x}px,${f + y}px)` });
}

/** Opens spot `j` of painting `i`, or none with -1. */
function tell(i, j) {
  open[i] = j;
  const m = rooms[i], e = els[i], spot = m.spots[j];
  e.classList.toggle("has", Boolean(spot));
  e.querySelectorAll(".spot").forEach((b, k) => b.setAttribute("aria-expanded", k === j));
  const line = (tag, textContent, className = "") => Object.assign(document.createElement(tag), { textContent, className });
  e.querySelector(".tale").replaceChildren(...(spot ? [line("h2", spot[6]), line("p", spot[7]), line("p", spot[8], "twist")] : m.story ? [line("p", m.story)] : []));
  e.querySelector(".on").textContent = spot ? "And then?" : "Look closer";
  e.querySelector(".off").hidden = !spot;
  place(i);
}

const at = () => rail.scrollLeft / rail.clientWidth;
const go = (i) => rail.scrollTo({ left: i * rail.clientWidth, behavior: calm ? "auto" : "smooth" });
function dim() {
  const now = at();
  els.forEach((e, i) => e.style.setProperty("--o", Math.max(0, 1 - Math.abs(now - i) * 1.9).toFixed(3)));
  prev.disabled = Math.round(now) <= 0;
  next.disabled = Math.round(now) >= rooms.length - 1;
}

rail.addEventListener("click", (event) => {
  const i = els.indexOf(event.target.closest(".room"));
  const button = event.target.closest("button");
  if (i < 0 || event.target.closest("a, form, #ideas button:not([data-to])")) return;
  if (!button) { if (event.target.closest(".view")) tell(i, -1); return; }
  if (button.dataset.spot) tell(i, open[i] === Number(button.dataset.spot) ? -1 : Number(button.dataset.spot));
  else if (button.dataset.to) go(Number(button.dataset.to));
  else if (button.classList.contains("off")) { tell(i, -1); els[i].querySelector(".on").focus({ preventScroll: true }); }
  else if (button.classList.contains("on")) tell(i, (open[i] + 1) % rooms[i].spots.length);
});
rail.addEventListener("scroll", dim, { passive: true });
prev.onclick = () => go(Math.round(at()) - 1);
next.onclick = () => go(Math.round(at()) + 1);
stage.addEventListener("keydown", (event) => {
  if (event.target.closest("textarea")) return;
  const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
  if (step) { event.preventDefault(); go(Math.max(0, Math.min(rooms.length - 1, Math.round(at()) + step))); }
  else if (event.key === "Escape") tell(Math.round(at()), -1);
});
// Lean around the frame with the mouse.
if (!calm && matchMedia("(hover:hover)").matches) stage.addEventListener("pointermove", (event) => {
  mx = (event.clientX / innerWidth) * 2 - 1;
  my = (event.clientY / innerHeight) * 2 - 1;
  place(Math.round(at()));
});
new ResizeObserver(() => rooms.forEach((_, i) => place(i))).observe(rail);
rooms.forEach((_, i) => tell(i, -1));
dim();
