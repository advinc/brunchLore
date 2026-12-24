// Locks a subscriber's cards so that only their own link opens them. Used by the private page and by scripts/seal.js.
// The link holds the Stripe checkout code that only the buyer and our Stripe account have. The file's name and its key
// both come from that code, so the locked file can sit on a public website.

/** The checkout code in a link, or "". */
export const codeIn = (text) => /cs_(?:live|test)_[A-Za-z0-9]{40,250}/.exec(text ?? "")?.[0] ?? "";

const bytes = (text) => new TextEncoder().encode(text);

async function derive(code, use) {
  const base = await crypto.subtle.importKey("raw", bytes(code), "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: bytes("bironylore made for you"), info: bytes(use) }, base, 256));
}
const keyFor = async (code) => crypto.subtle.importKey("raw", await derive(code, "key"), "AES-GCM", false, ["encrypt", "decrypt"]);

/** What the file is called. It gives away nothing about the code. */
export const nameFor = async (code) => `${[...(await derive(code, "name"))].slice(0, 16).map((b) => b.toString(16).padStart(2, "0")).join("")}.bin`;

export async function seal(code, value) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const locked = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await keyFor(code), bytes(JSON.stringify(value))));
  const file = new Uint8Array(iv.length + locked.length);
  file.set(iv);
  file.set(locked, iv.length);
  return file;
}

export async function open(code, file) {
  const all = new Uint8Array(file);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: all.slice(0, 12) }, await keyFor(code), all.slice(12))));
}
