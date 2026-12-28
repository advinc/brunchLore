// What the iPhone, iPad and Mac app and the Safari extension add to these pages: the App Store's plan, a daily reminder and Apple's share sheet.
// On the website and in Chrome `native` is null and none of this runs.
//
// The app sets window.ironyApp = { post(message) } before the page loads (ios/BironyLore/Pages.swift) and calls window.ironyShop() with what
// the App Store sells: { member, plans: [{ id, price, per, note }], reminder: minutes after midnight or null,
// said, reminderSaid }. `said` is about the plan and `reminderSaid` about the reminder.
// The Safari extension can't sell anything itself, so it asks the app's own copy on this device and opens the app to pay.
const inSafari = globalThis.location?.protocol === "safari-web-extension:";

function safari() {
  const { runtime, tabs } = globalThis.browser;
  runtime.sendNativeMessage("com.brunchlore.bironylore", { type: "plus" }).then((shop) => globalThis.ironyShop?.(shop)).catch(() => {});
  document.documentElement.classList.add("popup");
  // The pop-up is small, so the other pages open in a tab.
  document.addEventListener("click", (event) => {
    const link = event.target.closest?.("a[href]");
    if (!link || link.protocol !== location.protocol || link.pathname === location.pathname) return;
    event.preventDefault();
    tabs.create({ url: link.href });
  }, true);
  return { extension: true, post: ({ type }) => { if (["buy", "restore", "manage"].includes(type)) tabs.create({ url: "bironylore://plus" }); } };
}

export const native = globalThis.ironyApp ?? (inSafari ? safari() : null);

/** What the App Store sells and whether it was bought. Until it answers, nothing is for sale and nobody is limited. */
export const shop = native && {
  member: false, plans: [], reminder: null, said: "", reminderSaid: "",
  extension: Boolean(native.extension),
  buy: (id) => native.post({ type: "buy", id }),
  restore: () => native.post({ type: "restore" }),
  manage: () => native.post({ type: "manage" }),
};

const watching = new Set();
/** Calls `run` whenever the App Store or the reminder changes. Returns how to stop. */
export function onShop(run) { watching.add(run); return () => watching.delete(run); }
if (native) globalThis.ironyShop = (news) => { Object.assign(shop, { said: "", reminderSaid: "" }, news); for (const run of [...watching]) run(shop); };
// The app may have told it before this page was listening, so ask once more.
if (native && !shop.extension) native.post({ type: "shop" });

const el = (tag, props, ...children) => { const node = Object.assign(document.createElement(tag), props); node.append(...children); return node; };

/** The reminder and the plan, for the bottom of the front page. */
export function drawDevice(box, paywall) {
  box.hidden = false;
  const draw = () => {
    const buttons = [];
    if (!shop.extension) {
      const on = shop.reminder !== null, minutes = shop.reminder ?? 540, two = (n) => String(n).padStart(2, "0");
      const time = el("input", { type: "time", value: `${two(Math.floor(minutes / 60))}:${two(minutes % 60)}`, ariaLabel: "Time for the daily reminder" });
      time.onchange = () => { const [h, m] = time.value.split(":").map(Number); if (time.value) native.post({ type: "remind", minutes: h * 60 + m }); };
      buttons.push(el("button", { type: "button", ariaPressed: String(on), textContent: on ? "Stop the daily reminder" : "Remind me once a day",
        onclick: () => native.post({ type: "remind", minutes: on ? null : minutes }) }), ...(on ? [time] : []));
    }
    if (shop.member) buttons.push(el("button", { type: "button", textContent: "Manage your plan", onclick: shop.manage }));
    else if (shop.plans.length) buttons.push(el("button", { type: "button", textContent: "See Plus", onclick: paywall }));
    if (shop.plans.length && !shop.member) buttons.push(el("button", { type: "button", textContent: "Restore a purchase", onclick: shop.restore }));
    box.querySelector(".acts").replaceChildren(...buttons);
    box.querySelector("[role=status]").textContent = shop.said || shop.reminderSaid;
  };
  onShop(draw);
  draw();
}
