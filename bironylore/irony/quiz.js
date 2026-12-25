import { QUESTIONS, TYPES } from "./questions.js";

const play = document.getElementById("play");
const make = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
let at = 0;
let score = 0;

function ask(moved) {
  const { ask: text, answers, why } = QUESTIONS[at];
  const question = make("p", { className: "q", tabIndex: -1 }, text);
  const verdict = make("div", { role: "status" });
  const picks = make("div", { className: "picks" }, ...Object.entries(TYPES).map(([type, name]) => {
    const button = make("button", { type: "button" }, name);
    button.dataset.type = type;
    button.addEventListener("click", () => {
      const right = answers.includes(type);
      if (right) score += 1;
      for (const b of picks.children) {
        b.disabled = true;
        if (b.dataset.type === answers[0]) b.dataset.right = "";
      }
      if (!right) button.dataset.wrong = "";
      const next = make("button", { type: "button", className: "yolk" }, at + 1 < QUESTIONS.length ? "Next one" : "How did I do?");
      next.addEventListener("click", () => { at += 1; at < QUESTIONS.length ? ask(true) : finish(); });
      verdict.append(make("p", { className: "verdict" }, make("b", {}, right ? "Yes. " : `It's ${TYPES[answers[0]].toLowerCase()}. `), why));
      picks.after(verdict, next);
      next.focus({ preventScroll: true });
    });
    return button;
  }));
  play.replaceChildren(make("p", {}, `${at + 1} of ${QUESTIONS.length}`), question, picks, verdict);
  if (moved) question.focus({ preventScroll: true });
}

function finish() {
  const line = score === QUESTIONS.length ? "Perfect. You may now correct strangers."
    : score >= QUESTIONS.length / 2 ? "Good enough to start a fight at dinner."
    : "You came to an irony page and got irony wrong. That's situational.";
  const result = make("p", { className: "q", tabIndex: -1 }, `${score} of ${QUESTIONS.length}. ${line}`);
  const again = make("button", { type: "button", className: "yolk" }, "Play again");
  again.addEventListener("click", () => { at = 0; score = 0; ask(true); });
  play.replaceChildren(result, again);
  result.focus({ preventScroll: true });
}

ask(false);
