import { onShop } from "./native.js";

// The page people see when today's free answers are used up: a painting in a gold frame, with the plans written into it.
const COMMONS = "https://commons.wikimedia.org/wiki/File:";
const WIKI = "https://en.wikipedia.org/wiki/";

// `at` and `phone` are the point of the painting to keep in view, across and down.
export const PAINTINGS = [
  { file: "bar", ratio: 1280 / 956, at: [0.5, 0.3], phone: [0.5, 0], alt: "A barmaid with a tired stare behind a marble bar crowded with bottles and oranges",
    line: "Last call.", why: "In the mirror she's chatting with a customer. To your face, she's closing.",
    title: "A Bar at the Folies-Bergère", by: "Édouard Manet, 1882, Courtauld Gallery", picture: "Edouard_Manet,_A_Bar_at_the_Folies-Berg%C3%A8re.jpg", about: "A_Bar_at_the_Folies-Berg%C3%A8re" },
  { file: "cards", ratio: 1280 / 920, at: [0.5, 0.3], phone: [0.3, 0], alt: "Two cheats and a boy playing cards. One cheat hides cards behind his back",
    line: "You're out of cards. He isn't.", why: "This painting about hidden cards vanished in the 1890s and turned up in 1987.",
    title: "The Cardsharps", by: "Caravaggio, about 1596, Kimbell Art Museum", picture: "Caravaggio_-_The_Cardsharps_(1596-97)_Kimbell_Art_Museum.jpg", about: "Cardsharps_(Caravaggio)" },
  { file: "money", ratio: 1280 / 1347, at: [0.5, 0.36], phone: [0.5, 0], alt: "A man weighing coins while his wife looks up from her prayer book to watch",
    line: "She was praying. Then she heard coins.", why: "The prayer book is still open, and so is the shop.",
    title: "The Moneylender and His Wife", by: "Quentin Metsys, 1514, Louvre", picture: "Le_pr%C3%AAteur_et_sa_femme_-_Quentin_Metsys_-_Mus%C3%A9e_du_Louvre_Peintures_INV_1444_%3B_MR_821.jpg", about: "The_Money_Changer_and_His_Wife" },
];
/** A different painting each day. */
export const todays = (time = Date.now()) => PAINTINGS[Math.floor(time / 864e5) % PAINTINGS.length];

const curly = (text) => text.replace(/'/g, "’");

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter(Boolean));
  return node;
}
const out = (href, textContent) => el("a", { href, target: "_blank", rel: "noopener", textContent });

/** Opens the paywall. `unlocked` runs once someone's plan is on. */
export function openPaywall(plus, { unlocked = () => {}, painting = todays() } = {}) {
  const { shop } = plus;
  const { manage, free } = plus.config, plans = shop ? shop.plans : plus.config.plans;
  const status = el("p", { className: "pay-said" });
  status.setAttribute("role", "status");
  const code = el("input", { type: "text", autocomplete: "off", spellcheck: false, placeholder: "Paste your unlock link" });
  code.setAttribute("aria-label", "Your unlock link");
  const form = el("form", { hidden: true }, code, el("button", { textContent: "Turn it on" }));
  form.onsubmit = async (event) => {
    event.preventDefault();
    status.textContent = "Checking…";
    const result = await plus.unlock(code.value);
    if (result === "on") { dialog.close(); unlocked(); return; }
    status.textContent = result === "offline" ? "Couldn’t check that right now. Try again in a minute."
      : "That link isn’t active. Check that you copied all of it, or email hello@brunchlore.com.";
  };
  const paid = el("button", { type: "button", textContent: shop ? "Restore a purchase" : "Already paid?" });
  if (!shop) paid.setAttribute("aria-expanded", "false");
  paid.onclick = shop ? shop.restore : () => { form.hidden = !form.hidden; paid.setAttribute("aria-expanded", String(!form.hidden)); if (!form.hidden) code.focus(); };

  const art = el("img", { src: new URL(`pay/${painting.file}.webp`, import.meta.url).href, alt: painting.alt });
  const view = el("div", { className: "pay-view" }, art);
  const dialog = el("dialog", { className: "pay" }, view,
    el("div", { className: "pay-words" },
      el("h2", { id: "pay-title", tabIndex: -1, autofocus: true, textContent: curly(painting.line) }),
      el("p", {}, `${curly(painting.why)} You’ve had your ${free} free answers today, and ${free} more arrive at midnight. Or stay as long as you like:`),
      el("div", { className: "pay-plans" }, ...plans.map((plan) => {
        const link = shop ? el("button", { type: "button", onclick: () => shop.buy(plan.id) }) : out(plan.buy, "");
        link.append(el("b", { textContent: `${plan.price} ${plan.per}` }), el("span", { textContent: plan.note }));
        return link;
      })),
      shop ? el("p", { className: "pay-small" }, shop.extension ? "Paying opens the b’ironyLore app. " : "", "Unlimited answers. It’s charged to your Apple Account and renews until you cancel. Cancel in your App Store settings at least a day before it renews. ",
        out("https://www.apple.com/legal/internet-services/itunes/dev/stdeula/", "Terms"), " · ", out("https://brunchlore.com/privacy/#bironylore", "Privacy"))
      : el("p", { className: "pay-small" }, "Renews until you cancel. You pay on Stripe’s page, and sales tax may be added. This plan is for the website and browser extension; the App Store has its own. ",
        out("https://brunchlore.com/terms/#web-plans", "Terms"), " · ", out("https://brunchlore.com/privacy/#web-plans", "Privacy"), " · ", out(manage, "Manage or cancel")),
      form, status,
      el("div", { className: "pay-row" }, el("button", { type: "button", textContent: "I’ll wait until midnight", onclick: () => dialog.close() }), paid),
      el("p", { className: "pay-small" }, out(COMMONS + painting.picture, painting.title), `, ${painting.by}. `, out(WIKI + painting.about, "About it"))),
    el("div", { className: "pay-frame" }));
  dialog.setAttribute("aria-labelledby", "pay-title");

  // Keeps the painting covering the frame, with its people in view above the words.
  const place = () => {
    const w = view.clientWidth, h = view.clientHeight, tall = h > w, [x, y] = tall ? painting.phone : painting.at;
    const height = Math.max(tall ? h * 0.62 : h, w / painting.ratio) * 1.02, width = height * painting.ratio;
    Object.assign(art.style, { width: `${width}px`, height: `${height}px`,
      left: `${Math.min(0, Math.max(w - width, w / 2 - x * width))}px`, top: `${tall ? 0 : Math.min(0, Math.max(h - height, h * 0.32 - y * height))}px` });
  };
  const watch = new ResizeObserver(place);
  watch.observe(view);
  const stop = onShop(({ member, said }) => { status.textContent = said; if (member) { dialog.close(); unlocked(); } });
  dialog.onclose = () => { stop(); watch.disconnect(); dialog.remove(); };
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}
