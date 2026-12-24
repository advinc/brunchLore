// The question cards a subscriber fills in. Change the wording here.
// pick: "one" or "many". think: nudges that help them remember details. need: they can't skip it.
export const QUESTIONS = [
  {
    id: "Use", title: "What are your cards for?", pick: "many",
    options: ["A show or a set", "A podcast or video", "Trivia night", "A class", "A toast or speech", "Something I'm writing", "My business", "Just for me"],
    write: "Tell us about it",
    think: ["What is it called?", "Where and when does it happen?", "How will you use a card: read it out, print it, post it?"],
  },
  {
    id: "Audience", title: "Who's going to hear them?", pick: "many",
    options: ["Friends and family", "Regulars", "Students", "Coworkers", "Clients", "Fans of the subject", "Total strangers"],
    write: "Describe them",
    think: ["How old are they?", "What do they already know about the subject?", "What made them laugh or gasp last time?"],
  },
  {
    id: "Topic", title: "What should your cards be about?", pick: "many", need: true,
    options: ["A place", "A job", "A hobby", "Food or drink", "A person from history", "A time in history", "Words and names", "An object"],
    write: "Now get specific", placeholder: "Lighthouses on Lake Superior, and the people who kept them",
    think: ["“Lighthouses on Lake Superior” gets better cards than “the ocean.”", "Which part could you talk about for an hour?", "Name the places, people, years and things you want in there."],
  },
  {
    id: "Irony", title: "What's the irony you keep noticing?",
    write: "Hey chat, isn't it ironic that…", placeholder: "the lighthouse keeper was afraid of the dark",
    think: ["What does everybody get wrong about it?", "What do you always end up explaining?", "What story about it do you tell at parties?"],
  },
  {
    id: "Voice", title: "How should they sound?", pick: "many",
    options: ["Dry", "Silly", "Sharp", "Warm", "Scandalous", "Smart but plain", "Clean enough for kids"],
    write: "Anything that nails it",
    think: ["A comedian, show or writer who sounds right", "A line you love, and why it works"],
  },
  {
    id: "Avoid", title: "What should we stay away from?", pick: "many",
    options: ["Politics", "Religion", "Death", "Sex", "Swearing", "Illness", "War"],
    write: "Anything else",
    think: ["Is there a subject your audience is tired of?", "Is anything a sore spot for somebody who'll be there?"],
  },
  {
    id: "Known", title: "What have you already used?",
    write: "Facts and stories we shouldn't repeat",
    think: ["The one everybody already knows", "Anything you've told this crowd before", "Books or shows you already borrowed from"],
  },
  {
    id: "Extra", title: "What did we forget to ask?",
    write: "Anything that would help",
    think: ["A date we should know about. We can't promise one, but it helps.", "A detail that seems too small to mention. Those make the best cards."],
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
