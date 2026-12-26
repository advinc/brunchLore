// The question cards a subscriber fills in. Change the wording here.
// pick: "one" or "many". think: nudges that help them remember details. need: they can't skip it.
export const QUESTIONS = [
  {
    id: "Use", title: "What are your cards for?", pick: "many",
    options: ["A show or a set", "A podcast or video", "Trivia night", "A class", "A toast or speech", "A birthday or wedding", "Something I'm writing", "My business", "Just for me", "Something else"],
    write: "Tell us about it",
    think: ["What is it called?", "Where and when does it happen?", "How will you use a card: read it out, print it, post it?"],
  },
  {
    id: "Audience", title: "Who's going to hear them?", pick: "many",
    options: ["Someone I love", "Friends and family", "Regulars", "Students", "Coworkers", "Clients", "Fans of the subject", "Total strangers"],
    write: "Describe them",
    think: ["How old are they?", "What do they already know about the subject?", "What do they always say, order, wear or lose?"],
  },
  {
    id: "Topic", title: "What should we dig into?", pick: "many", need: true,
    options: ["A name", "A hometown or place", "A job", "A hobby", "A family story", "Food or drink", "A person from history", "A time in history", "Words and sayings"],
    write: "Now get specific", placeholder: "Lighthouses on Lake Superior, and the people who kept them",
    think: ["“Lighthouses on Lake Superior” makes better cards than “the ocean.”", "Which part could you talk about for an hour?", "Name the places, people, years and things you want in there."],
  },
  {
    id: "Moment", title: "Tell us about one time",
    write: "One story that sums it up",
    think: ["Where were you, what was said, and what went wrong?", "Stuck? Look at an old photo, a letter or a souvenir first.", "Got another one? Put that in too. Several small stories beat one big one."],
  },
  {
    id: "Irony", title: "What's the irony you keep noticing?",
    write: "Hey chat, isn't it ironic that…", placeholder: "the lighthouse keeper was afraid of the dark",
    think: ["What does everybody get wrong about it?", "What do you always end up explaining?"],
  },
  {
    id: "Voice", title: "How should they sound?", pick: "many",
    options: ["Dry", "Petty", "Scandalous", "Silly", "Warm", "Smart but plain", "Clean enough for kids"],
    write: "Anything that nails it",
    think: ["A comedian, show or writer who sounds right", "A line you love, and why it works"],
  },
  {
    id: "Avoid", title: "What's off limits?", pick: "many",
    options: ["Exes", "Health", "Money", "Politics", "Religion", "Death", "Sex", "Swearing"],
    write: "Anything else",
    think: ["Is anything a sore spot for somebody who'll be there?", "Which facts does this crowd already know? We'll skip those."],
  },
  {
    id: "Sure", title: "How sure are you of the names and dates?", pick: "one",
    options: ["Certain", "Fairly sure", "Guessing"],
    write: "Spell out the names, places and dates that matter",
    think: ["We check the history. You know how your people spell their names."],
  },
  {
    id: "Extra", title: "Empty your brain here",
    write: "Anything we forgot to ask",
    think: ["A detail that seems too small to mention. Those make the best cards.", "A date we should know about. We can't promise one, but it helps."],
  },
];

export const MAX = 1500; // Letters in one answer.

/** The answers as plain text, for the person who writes the cards. */
export function brief(answers) {
  return QUESTIONS.map(({ id, title }) => {
    const { picks = [], text = "" } = answers[id] ?? {};
    const said = [picks.join(", "), text.trim()].filter(Boolean).join("\n");
    return said && `${title}\n${said}`;
  }).filter(Boolean).join("\n\n");
}

/** The first question that still needs an answer, or -1. */
export const missing = (answers) => QUESTIONS.findIndex((q) => q.need && !answers[q.id]?.text?.trim());
