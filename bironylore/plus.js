// Better answers: one free a day, more with Plus. The reply service does the counting; this remembers who's asking.
// The unlock is kept the way brunchlore.com/plus/ saves it, so paying there unlocks the app here.

const UNLOCK = "lore.plus.bironylore";
const VISITOR = "bironylore.visitor";
const FREE_DAY = "bironylore.freeday";

const read = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key, value) => { try { value === null ? localStorage.removeItem(key) : localStorage.setItem(key, value); } catch { /* Private browsing: not remembered. */ } };
const today = () => new Date().toLocaleDateString("en-CA");

/** The receipt code in an unlock link, or "". */
export const codeIn = (text) => /cs_(?:live|test)_[A-Za-z0-9]{10,250}/.exec(text ?? "")?.[0] ?? "";

export function unlockCode() {
  try { return codeIn(JSON.parse(read(UNLOCK))?.code); } catch { return ""; }
}
export const saveUnlock = (code, until) => write(UNLOCK, JSON.stringify({ code, until, seen: Date.now() }));
export const forgetUnlock = () => write(UNLOCK, null);

let visitor;
/** What goes with a request: the unlock code, or a random number that means nothing outside this app. */
export function who() {
  const code = unlockCode();
  if (code) return { authorization: `Bearer ${code}` };
  visitor ??= read(VISITOR) ?? crypto.randomUUID();
  write(VISITOR, visitor);
  return { "x-visitor": visitor };
}

let left = null;
/** Notes what the reply service said is left. */
export function noteUse(allowance) {
  if (!allowance) return;
  if (allowance.plus) left = allowance.left;
  else write(FREE_DAY, today());
}
export const noteFreeUsed = () => write(FREE_DAY, today());

/** One line about what the next better answer takes. */
export function allowanceLine() {
  if (unlockCode()) return left === null ? "Better answers are on with Plus." : `${left} better answers left this month.`;
  return read(FREE_DAY) === today() ? "You've had today's free better answer." : "One better answer a day is free.";
}
