// The little pictures that work the curtain, hung at the top of a frame instead of written out: one draws the curtain and opens
// it again, the other keeps the painting in view beside the words. What each one does is still said out loud and on hover.
const art = (paths) => `<svg viewBox="0 0 32 48" aria-hidden="true">${paths}</svg>`;
const PICTURE = '<path d="M5 15h22v19H5z"/><path d="M8 18h16v13H8z"/><path d="m8 29 5-6 4 4 3-3 4 4"/><path d="m11 15 5-7 5 7"/>';
const GLASSES = '<ellipse cx="9" cy="32" rx="6" ry="4.4"/><ellipse cx="23" cy="32" rx="6" ry="4.4"/><path d="m3 32 2.4-12h7.2L15 32M17 32l2.4-12h7.2L29 32M13 22h6M13.600 27h4.800M7 20v-3h4v3M21 20v-3h4v3"/>';
export const CORDS = {
  tassel: { pull: '<path d="M16 0v17"/><path d="M14.800 2l2.400 2.500M14.800 7l2.400 2.500M14.800 12l2.400 2.500"/><circle cx="16" cy="20" r="3.400"/><path d="M12 25h8M11.500 27.500h9M12.500 25c0-1 1.500-1.800 3.500-1.800s3.500.8 3.500 1.800"/><path d="M11.500 27.500 9.500 44M14 27.500 13 46M16 27.500V47M18 27.500 19 46M20.500 27.500 22.500 44M9.500 44c4 3.500 9 3.500 13 0"/>', keep: GLASSES },
  drapes: { pull: '<path d="M2 9h28M2 9v2M30 9v2"/><path d="M4 9c0 13-.5 20-1 29 3 1.500 5 .8 6.500-.5C9.500 32 8 29 7 27c5-4 8-10 8.500-18M28 9c0 13 .5 20 1 29-3 1.500-5 .8-6.500-.5C22.500 32 24 29 25 27c-5-4-8-10-8.500-18"/><path d="M8 9c0 7-1 12-3 16M12 9c-.5 6-3 11-6 15M24 9c0 7 1 12 3 16M20 9c.5 6 3 11 6 15"/>', keep: GLASSES },
  masks: { pull: '<path d="M3 10c5 2.500 11 2.500 16 0 1 9-1.500 17-8 20C4.500 27 2 19 3 10Z"/><path d="M6 16c1-1.300 2.700-1.300 3.700 0M12.300 16c1-1.300 2.700-1.300 3.700 0M6.500 21c2.500 4 6.500 4 9 0-3 1.300-6 1.300-9 0Z"/><path d="M20.500 18c3 .6 6 .2 8.500-1.200 1.500 8.500-1 16.500-6.500 20-4.200-1-7.500-3.800-9-7.300"/><path d="M19.500 24c.8 1 2 1 2.800 0M25 23.300c.8.800 1.800.6 2.500-.4M19.800 31.500c1.700-2.800 4.700-3.200 7-1"/>', keep: GLASSES },
};
export const JUST = art(PICTURE);
export const SWAP = art('<path d="M7 9h18v27H7z"/><path d="M10.500 12.500h11v11h-11z"/><path d="M10.500 27.500h11M10.500 31.500h7"/>');
const make = (className, onclick) => Object.assign(document.createElement("button"), { type: "button", className, onclick });

/** Hangs the two in `host`. `show(open, kept)` says how the curtain is now. */
export function hangCords(host, { pull, keep }) {
  const set = CORDS[new URLSearchParams(location.search).get("cord")] ?? CORDS[document.documentElement.dataset.cord] ?? CORDS.tassel;
  const box = Object.assign(document.createElement("div"), { className: "cords" });
  const a = make("cord pull", pull), b = make("cord keep-it", keep);
  a.innerHTML = art(set.pull);
  b.innerHTML = art(set.keep);
  box.append(b, a);
  host.append(box);
  const say = (node, words) => { node.title = words; node.setAttribute("aria-label", words); };
  const show = (open, kept) => {
    say(a, open ? "Open the curtain and see the painting" : "Draw the curtain and read");
    say(b, kept ? "Cover the painting" : "Keep the painting in view");
    b.setAttribute("aria-pressed", String(kept));
    b.hidden = !open;
  };
  show(false, false);
  return { show, remove: () => box.remove() };
}
