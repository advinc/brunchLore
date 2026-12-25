// Shows the question cards one at a time, keeps the answers in this browser, and sends them when they're ready.
import { brief as form } from "../made.js";
import { hang, pickGreat } from "../stamps.js";
import { MAX, QUESTIONS, brief, missing } from "./questions.js";

const STORE = "bironylore.answers";

/** Draws into `box`. `who` is the subscriber's file name, which tells us whose answers they are without giving away their link. */
export function askInto(box, who, el) {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(STORE)) ?? {}; } catch { /* Start fresh. */ }
  const answers = saved.answers ?? {};
  let at = saved.sent ? "sent" : null;
  const save = (sent = false) => { try { localStorage.setItem(STORE, JSON.stringify({ answers, sent })); } catch { /* Not remembered. */ } };
  const button = (textContent, onclick, className = "") => el("button", { type: "button", textContent, onclick, className });

  function go(next) {
    at = next;
    draw();
    box.querySelector("h2").focus();
    box.scrollIntoView({ block: "start" });
  }

  function card(depth, title, ...body) {
    return hang(el("article", { className: "card" },
      el("div", { className: "row" }, el("span", { className: "chip", textContent: "Your turn" }), el("span", { className: "depth", textContent: depth })),
      el("h2", { textContent: title, tabIndex: -1 }), ...body), pickGreat(title));
  }

  function question(index) {
    const q = QUESTIONS[index];
    const answer = (answers[q.id] ??= { picks: [], text: "" });
    const picks = (q.options ?? []).map((option) => {
      const chip = button(option, () => {
        const on = !answer.picks.includes(option);
        const others = q.pick === "one" ? [] : answer.picks.filter((p) => p !== option);
        answer.picks = on ? [...others, option] : others;
        for (const other of picks) other.setAttribute("aria-pressed", answer.picks.includes(other.textContent));
        save();
      }, "pick");
      chip.setAttribute("aria-pressed", answer.picks.includes(option));
      return chip;
    });
    const text = el("textarea", { id: "answer", rows: 4, maxLength: MAX, value: answer.text, placeholder: q.placeholder ?? "" });
    text.oninput = () => { answer.text = text.value; save(); };
    const stop = el("p", { className: "stop" });
    stop.setAttribute("role", "alert");
    const next = () => {
      if (q.need && !answer.text.trim()) {
        stop.textContent = "We need this one. Even one sentence helps.";
        text.focus();
        return;
      }
      go(index + 1 < QUESTIONS.length ? index + 1 : "review");
    };
    return card(`${index + 1} of ${QUESTIONS.length}`, q.title,
      ...(picks.length ? [el("p", { className: "hint", textContent: q.pick === "one" ? "Tap one." : "Tap all that fit." }), el("div", { className: "acts" }, ...picks)] : []),
      el("label", { htmlFor: "answer", textContent: q.write }), text,
      el("ul", { className: "think" }, ...q.think.map((t) => el("li", { textContent: t }))),
      stop,
      el("div", { className: "acts steps" },
        button(index + 1 < QUESTIONS.length ? "Next" : "Look it over", next, "main"),
        index > 0 ? button("Back", () => go(index - 1)) : ""));
  }

  function review() {
    const note = el("p", { className: "stop" });
    note.setAttribute("role", "status");
    const send = button("Yes, start writing", async () => {
      if (missing(answers) >= 0) return go(missing(answers));
      send.disabled = true;
      note.textContent = "Sending…";
      try {
        // Google doesn't let a page read the form's reply, so this only fails when there's no connection.
        await fetch(form.post, { method: "POST", mode: "no-cors", body: new URLSearchParams({ [form.who]: who, [form.answers]: brief(answers) }) });
        save(true);
        go("sent");
      } catch {
        send.disabled = false;
        note.textContent = "Couldn't send that. Check your connection and try again.";
      }
    }, "main");
    return card("Last look", "Here's what we heard. Is it right?",
      el("p", { textContent: "This is what we write from, and we don't do rewrites. Did you leave out the good part? Tap an answer to add to it." }),
      el("ul", { className: "answers" }, ...QUESTIONS.map((q, i) => {
        const { picks = [], text = "" } = answers[q.id] ?? {};
        const edit = button("", () => go(i));
        edit.append(el("b", { textContent: q.title }), el("span", { textContent: [picks.join(", "), text.trim()].filter(Boolean).join(". ") || "Nothing yet" }));
        return el("li", {}, edit);
      })),
      note,
      el("div", { className: "acts steps" }, send, button("Back", () => go(QUESTIONS.length - 1))));
  }

  function draw() {
    const started = brief(answers) !== "";
    box.replaceChildren(
      at === "sent" ? card("Sent", "Got it. We're on it.",
        el("p", { textContent: "Your next set will be about this. Want something different for the set after that? Change your answers and send them again." }),
        el("div", { className: "acts steps" }, button("Change my answers", () => go(0))))
      : at === "review" ? review()
      : at === null ? card(`${QUESTIONS.length} questions`, "Tell us what you want",
        el("p", { textContent: "Tap what fits, then add the details only you know. Your answers are saved in this browser as you go." }),
        el("div", { className: "acts steps" }, button(started ? "Keep going" : "Start", () => go(started && missing(answers) < 0 ? "review" : 0), "main")))
      : question(at));
  }
  draw();
}

/** Whether there's anywhere to send answers. */
export const canAsk = Boolean(form);
