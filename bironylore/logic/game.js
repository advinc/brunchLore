import { families } from "./fallacies.js";
import { spotted } from "./spot.js";

const items = families.flatMap((f) => f.items);
const familyOf = (id) => families.find((f) => f.items.some((i) => i.id === id));

function shuffle(list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Pairs that overlap so much that either could be argued. They never appear together as choices.
const TWINS = [
  ["appeal-to-ignorance", "burden-of-proof"], ["hasty-generalization", "anecdotal-evidence"], ["post-hoc", "correlation-causation"],
  ["cherry-picking", "texas-sharpshooter"], ["genetic-fallacy", "guilt-by-association"], ["genetic-fallacy", "ad-hominem"], ["ad-hominem", "tu-quoque"],
  ["ad-hominem", "guilt-by-association"], ["undistributed-middle", "affirming-the-consequent"], ["red-herring", "tu-quoque"], ["red-herring", "appeal-to-emotion"],
  ["red-herring", "ad-hominem"], ["straw-man", "slippery-slope"], ["straw-man", "red-herring"], ["no-true-scotsman", "moving-the-goalposts"],
  ["appeal-to-authority", "anecdotal-evidence"], ["guilt-by-association", "undistributed-middle"], ["false-dilemma", "appeal-to-emotion"],
  ["texas-sharpshooter", "post-hoc"], ["hasty-generalization", "composition"], ["weak-analogy", "composition"], ["texas-sharpshooter", "correlation-causation"],
  ["begging-the-question", "no-true-scotsman"], ["begging-the-question", "loaded-question"], ["weak-analogy", "undistributed-middle"],
  ["false-dilemma", "nirvana-fallacy"], ["moving-the-goalposts", "motte-and-bailey"], ["guilt-by-association", "ad-hominem"],
  ["affirming-the-consequent", "denying-the-antecedent"], ["straw-man", "loaded-question"], ["texas-sharpshooter", "hasty-generalization"],
  ["false-dilemma", "slippery-slope"], ["bandwagon", "appeal-to-authority"], ["cherry-picking", "hasty-generalization"], ["cherry-picking", "anecdotal-evidence"],
  ["denying-the-antecedent", "false-dilemma"], ["straw-man", "false-dilemma"], ["post-hoc", "hasty-generalization"], ["correlation-causation", "affirming-the-consequent"],
  ["fallacy-fallacy", "genetic-fallacy"], ["fallacy-fallacy", "appeal-to-authority"], ["anecdotal-evidence", "correlation-causation"], ["anecdotal-evidence", "post-hoc"],
  ["fallacy-fallacy", "denying-the-antecedent"], ["red-herring", "weak-analogy"], ["undistributed-middle", "hasty-generalization"],
];
const twins = (id) => TWINS.flatMap(([a, b]) => (a === id ? [b] : b === id ? [a] : []));

/** Four choices: the answer, up to two from the same family, and the rest from anywhere. */
export function choices(id, not = []) {
  const barred = new Set([id, ...not, ...twins(id)]);
  const near = shuffle(familyOf(id).items).map((i) => i.id).filter((i) => !barred.has(i)).slice(0, 2);
  const far = shuffle(items).map((i) => i.id).filter((i) => !barred.has(i) && !near.includes(i));
  return shuffle([id, ...near, ...far].slice(0, 4));
}

/** Endless rounds: the real quotes first, then the guidebook's own examples, and around again. */
export function* makeRounds() {
  for (;;) {
    for (const round of shuffle(spotted)) yield { ...round, options: choices(round.id, round.not) };
    for (const { id, example, what } of shuffle(items)) yield { id, line: example, from: "From our guidebook", why: what, options: choices(id) };
  }
}
