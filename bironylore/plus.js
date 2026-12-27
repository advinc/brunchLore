// The gallery is free, and so is one story a day. The rest is b'ironyLore Plus. This file only counts and checks; gate.js asks it and paywall.js draws.
//
// - A story is one card, one twist, one great, one lesson, one entry in a guidebook or one game with stories in it. Seeing the same one again
//   that day is free, and so is an answer that didn't fit. Paintings, captions, quizzes, free books and the museums are always free.
// - Only the day, the stories opened that day and who paid are kept, on this device. What people type is never part of it.
// - Someone who paid has a receipt code from Stripe (cs_…). The family's checker says if it is still paid. The storage keys are the ones
//   brunchlore.com/assets/lore-plus.js uses, so paying on the website unlocks this page too.
// - While `live` is false nobody is limited and nothing is for sale.
// - In the iPhone, iPad and Mac app and the Safari extension, `shop` (native.js) takes the place of all that: the App Store sells the plan and knows who paid.
export const PLUS = {
  live: true,
  free: 1,
  plans: [
    { id: "monthly", price: "$2.99", per: "a month", note: "Cancel any time", then: "every month", buy: "https://buy.stripe.com/4gMfZjapy8wDh2KfAq8so0o" },
    { id: "yearly", price: "$19.99", per: "a year", note: "About $1.67 a month", then: "every year", buy: "https://buy.stripe.com/cNiaEZgNW28f3bUewm8so0p" },
  ],
  checker: "https://lore-check.brunchlore.workers.dev/check",
  manage: "https://billing.stripe.com/p/login/9B6cN7gNWeV1fYG73U8so00",
};

const APP = "bironylore";
const PAID = `lore.plus.${APP}`;
// brunchlore.com sells a bundle that includes b'ironyLore. It counts here too, and is kept under a key of its own.
const BUNDLE = "bundle2";
const BUNDLE_PAID = `lore.plus.${BUNDLE}`;
const USES = `lore.uses.${APP}`;
const DAY = 864e5;

/** The code in an unlock link, or the code by itself. */
export const codeIn = (text) => /cs_(?:live|test)_[A-Za-z0-9]{10,250}/.exec(String(text ?? ""))?.[0] ?? "";

/** The date on this device, so the free story comes back at midnight here. */
const dayOf = (time) => {
  const d = new Date(time);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** The browser's storage. Asking for it is refused outright where cookies are blocked. */
const stored = () => { try { return globalThis.localStorage; } catch { return null; } };

export function makePlus({ config = PLUS, shop = null, storage = stored(), now = Date.now, get = globalThis.fetch } = {}) {
  const memory = {}; // For private browsing, where saving can fail.
  const read = (key) => { try { return JSON.parse(storage.getItem(key)) ?? memory[key] ?? null; } catch { return memory[key] ?? null; } };
  const write = (key, value) => { memory[key] = value; try { storage.setItem(key, JSON.stringify(value)); } catch { /* Kept until the page closes. */ } };
  const today = () => {
    const uses = read(USES);
    return uses?.day === dayOf(now()) && Array.isArray(uses.cards) ? uses : { day: dayOf(now()), cards: [] };
  };
  const active = () => (shop ? shop.member : [PAID, BUNDLE_PAID].some((key) => (read(key)?.until ?? 0) > now()));
  const limited = () => (shop ? shop.plans.length > 0 : config.live) && !active();

  async function check(code) {
    const response = await get(`${config.checker}?s=${encodeURIComponent(code)}`, { cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer" });
    if (!response.ok) throw new Error(`checker ${response.status}`);
    return response.json();
  }

  return {
    config, shop, active, limited,
    /** Free stories left today, or Infinity. */
    left: () => (limited() ? Math.max(0, config.free - today().cards.length) : Infinity),
    /** Whether a card is open already, without using up anything. */
    seen: (card) => !limited() || today().cards.includes(card),
    /** Whether a card can be shown. One already seen today always can. */
    may: (card) => !limited() || today().cards.includes(card) || today().cards.length < config.free,
    /** Counts a card as today's story. */
    count(card) {
      const uses = today();
      if (!limited() || uses.cards.includes(card)) return;
      write(USES, { day: uses.day, cards: [...uses.cards, card] });
    },
    /** Resolves to "on", "off" when the code isn't paid, or "offline" when that can't be checked. */
    async unlock(text) {
      const code = codeIn(text);
      if (!code) return "off";
      try {
        // The checker answers only the website, so the Chrome extension asks the person for access to it, once, when they paste their link.
        await globalThis.chrome?.permissions?.request({ origins: [`${new URL(config.checker).origin}/*`] });
        const answer = await check(code);
        if (!answer.active || ![APP, BUNDLE].includes(answer.app)) return "off";
        write(answer.app === BUNDLE ? BUNDLE_PAID : PAID, { code, until: answer.until, seen: now() });
        return "on";
      } catch { return "offline"; }
    },
    /** Once a day, makes sure the plan is still paid. Being offline never ends it early. */
    async refresh() {
      if (shop || !config.live) return;
      await Promise.all([[PAID, APP], [BUNDLE_PAID, BUNDLE]].map(async ([key, app]) => {
        const paid = read(key);
        if (!paid?.code || now() - (paid.seen ?? 0) < DAY) return;
        try {
          const answer = await check(paid.code);
          write(key, { code: paid.code, until: answer.active && answer.app === app ? answer.until : 0, seen: now() });
        } catch { /* Tries again on the next visit. */ }
      }));
    },
  };
}
