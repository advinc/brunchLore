import { onShop } from "./native.js";

// The page people see when today's free story is used up: a painting in a gold frame, with the plans under it.
const COMMONS = "https://commons.wikimedia.org/wiki/File:";
const WIKI = "https://en.wikipedia.org/wiki/";

// `at` and `phone` are the point of the painting to keep in view, across and down.
export const PAINTING = {
  file: "bar", ratio: 1280 / 956, at: [0.5, 0.18], phone: [0.5, 0], alt: "A barmaid with a tired stare behind a marble bar crowded with bottles and oranges",
  line: "Last call.", why: "In the mirror she's chatting with a customer. To your face, she's closing.",
  title: "A Bar at the Folies-Bergère", by: "Édouard Manet, 1882, Courtauld Gallery", picture: "Edouard_Manet,_A_Bar_at_the_Folies-Berg%C3%A8re.jpg", about: "A_Bar_at_the_Folies-Berg%C3%A8re",
};

const curly = (text) => text.replace(/'/g, "’");

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter(Boolean));
  return node;
}
const out = (href, textContent) => el("a", { href, target: "_blank", rel: "noopener", textContent });

/** Opens the paywall. `unlocked` runs once someone's plan is on. */
export function openPaywall(plus, { unlocked = () => {}, painting = PAINTING } = {}) {
  const { shop } = plus;
  const { manage } = plus.config, plans = shop ? shop.plans : plus.config.plans;
  const status = el("p", { className: "pay-said" });
  status.setAttribute("role", "status");
  const code = el("input", { type: "text", autocomplete: "off", spellcheck: false, placeholder: "Paste your unlock link" });
  code.setAttribute("aria-label", "Your unlock link");
  const form = el("form", { hidden: true }, code, el("button", { textContent: "Turn it on" }));
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (!code.value.trim()) { status.textContent = "Paste the link from your receipt first."; code.focus(); return; }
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
      el("p", {}, `${curly(painting.why)} That was today’s free story, and the next one comes at midnight. The gallery is always free. Or have every story:`),
      el("div", { className: "pay-plans" }, ...plans.map((plan) => {
        const link = shop ? el("button", { type: "button", onclick: () => shop.buy(plan.id) }) : out(plan.buy, "");
        link.append(el("b", { textContent: `${plan.price} ${plan.per}` }), el("span", { textContent: plan.note }));
        return link;
      })),
      shop ? el("p", { className: "pay-small" }, shop.extension ? "Paying opens the b’ironyLore app. " : "", "Every story, as many as you like. It’s charged to your Apple Account and renews until you cancel. Cancel in your App Store settings at least a day before it renews. ",
        out("https://www.apple.com/legal/internet-services/itunes/dev/stdeula/", "Terms"), " · ", out("https://brunchlore.com/privacy/#bironylore", "Privacy"))
      : el("p", { className: "pay-small" }, "Renews until you cancel. You pay on Stripe’s page, and sales tax may be added. This plan is for the website and browser extension; the App Store has its own. ",
        out("https://brunchlore.com/plus/", "Bundle it with BowerLore"), " · ",
        out("https://brunchlore.com/terms/#web-plans", "Terms"), " · ", out("https://brunchlore.com/privacy/#web-plans", "Privacy"), " · ", out(manage, "Manage or cancel")),
      form, status,
      el("div", { className: "pay-row" }, el("button", { type: "button", textContent: "I’ll wait until midnight", onclick: () => dialog.close() }), paid),
      el("p", { className: "pay-small" }, out(COMMONS + painting.picture, painting.title), `, ${painting.by}. `, out(WIKI + painting.about, "About it"))),
    el("div", { className: "pay-frame" }));
  dialog.setAttribute("aria-labelledby", "pay-title");

  // Keeps the painting covering its half of the frame, with its people in view. The words are all below it.
  const place = () => {
    const w = view.clientWidth, h = view.clientHeight, [x, y] = h > w ? painting.phone : painting.at;
    const height = Math.max(h, w / painting.ratio), width = height * painting.ratio;
    Object.assign(art.style, { width: `${width}px`, height: `${height}px`,
      left: `${Math.min(0, Math.max(w - width, w / 2 - x * width))}px`, top: `${Math.min(0, Math.max(h - height, h * 0.32 - y * height))}px` });
  };
  const watch = new ResizeObserver(place);
  watch.observe(view);
  const stop = onShop(({ member, said }) => { status.textContent = said; if (member) { dialog.close(); unlocked(); } });
  dialog.onclose = () => { stop(); watch.disconnect(); dialog.remove(); };
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}
