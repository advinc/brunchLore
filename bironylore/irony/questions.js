export const TYPES = { verbal: "Verbal", dramatic: "Dramatic", situational: "Situational", socratic: "Socratic", sarcasm: "Sarcasm", no: "Not ironic" };

// The first answer is the best one; any others are fair too.
export const QUESTIONS = [
  { ask: "The fire station burns down.", answers: ["situational"], why: "The one building you'd expect to be safe from fire is the one that wasn't." },
  { ask: "It rains on your wedding day.", answers: ["no"], why: "That's bad luck. If you're both weather forecasters and you picked the date, call us back." },
  { ask: "“Lovely weather,” she says, holding an umbrella that's inside out.", answers: ["verbal"], why: "She means the opposite, and she knows it. It isn't aimed at anybody, so it isn't sarcasm." },
  { ask: "We watched the killer hide in the closet. “At last,” says the hero, “I'm alone.”", answers: ["dramatic"], why: "You know something the hero doesn't. That's all it takes." },
  { ask: "You and your boss turn up in the same shirt.", answers: ["no"], why: "Two things matching is a coincidence. A painful one, but still." },
  { ask: "“Great parking,” you tell the driver who took up three spaces.", answers: ["sarcasm", "verbal"], why: "It's verbal irony with a target, and that makes it sarcasm." },
  { ask: "The class on being punctual starts forty minutes late.", answers: ["situational"], why: "It did the exact opposite of its one job." },
  { ask: "“I'm no expert,” says the expert. “Explain it to me.” Five questions later you've disagreed with yourself.", answers: ["socratic"], why: "They were playing dumb so you'd find the hole yourself. Check them for a beard." },
];
