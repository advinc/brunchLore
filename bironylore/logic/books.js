// Free textbooks and classics to go further with. We link to them and copy nothing from them.
// The OpenStax books are for noncommercial use only, so never paste from them: b'ironyLore has a paid plan.

const vc = "https://human.libretexts.org/Bookshelves/Philosophy/Logic_and_Reasoning/Introduction_to_Logic_and_Critical_Thinking_2e_(van_Cleave)/";
const one = `${vc}01%3A_Reconstructing_and_Analyzing_Arguments/`;
const two = `${vc}02%3A_Formal_Methods_of_Evaluating_Arguments/`;
const three = `${vc}03%3A_Evaluating_Inductive_Arguments_and_Probabilistic_and_Statistical_Fallacies/`;
const four = `${vc}04%3A_Informal_Fallacies/`;
const forallx = "https://forallx.openlogicproject.org/html/";
const gutenberg = (n) => `https://www.gutenberg.org/ebooks/${n}`;

const VC = "Van Cleave";
const FX = "forall x: Calgary";
const PG = "Project Gutenberg";

/** What to read after each lesson, in order. */
export const lessonReading = [
  [[VC, "1.1 What is an argument?", `${one}1.01%3A_What_is_an_Argument`], [VC, "1.3 Arguments and explanations", `${one}1.03%3A_Arguments_vs._Explanations`], [FX, "1 Arguments", `${forallx}Ch1.html`]],
  [[VC, "1.6 Validity", `${one}1.06%3A_Validity`], [VC, "1.7 Soundness", `${one}1.07%3A_Soundness`], [PG, "Lewis Carroll, Symbolic Logic", gutenberg(28696)]],
  [[VC, "2.14 Categorical logic", `${two}2.14%3A_Categorical_Logic`], [VC, "2.17 Checking syllogisms with Venn circles", `${two}2.17%3A_Venn_Validity_for_Categorical_Syllogisms`], [PG, "Lewis Carroll, The Game of Logic", gutenberg(4763)]],
  [[VC, "2.7 Conditionals", `${two}2.07%3A_Conditionals`], [FX, "5 Connectives", `${forallx}Ch5.html`]],
  [[VC, "2.3 Negation and disjunction", `${two}2.03%3A_Negation_and_Disjunction`], [VC, "2.5 “Not both” and “neither nor”", `${two}2.05%3A_Not_Both_and_Neither_Nor`], [PG, "George Boole, The Laws of Thought", gutenberg(15114)]],
  [[VC, "3.1 Inductive arguments", `${three}3.01%3A_Inductive_Arguments_and_Statistical_Generalizations`], [VC, "3.2 Inference to the best explanation", `${three}3.02%3A_Inference_to_the_Best_Explanation_and_the_Seven_Explanatory_Virtues`], [PG, "John Venn, The Logic of Chance", gutenberg(57359)]],
  [["Knachel", "Fundamental Methods of Logic, chapter 5", "https://wisconsin.pressbooks.pub/logicfundamentals/"], [PG, "John Stuart Mill, A System of Logic", gutenberg(27942)]],
  [[VC, "2.10 Tautologies and contradictions", `${two}2.10%3A_Tautologies_Contradictions_and_Contingent_Statements`], [FX, "3 Other logical notions", `${forallx}Ch3.html`]],
  [[VC, "1.12 Evaluating a real-life argument", `${one}1.12%3A_Evaluating_a_Real-Life_Argument`], [PG, "George Jacob Holyoake, A Logic of Facts", gutenberg(36801)]],
  [[VC, "4.1 Formal and informal fallacies", `${four}4.01%3A_Formal_vs._Informal_Fallacies`], ["OpenStax", "5.5 Informal fallacies", "https://openstax.org/books/introduction-philosophy/pages/5-5-informal-fallacies"], [PG, "Arthur Schopenhauer, The Art of Controversy", gutenberg(10731)]],
];

export const shelf = [
  { name: "Free textbooks", books: [
    { title: "Introduction to Logic and Critical Thinking", by: "Matthew Van Cleave", note: "The friendliest place to go next. It matches this course nearly lesson for lesson.", terms: "CC BY 4.0", url: vc },
    { title: "forall x: Calgary", by: "P. D. Magnus, Tim Button, Richard Zach and others", note: "For when you want the symbols, the proofs and the full workout.", terms: "CC BY 4.0", url: "https://forallx.openlogicproject.org/" },
    { title: "Fundamental Methods of Logic", by: "Matthew Knachel", note: "Good on fallacies, causes and probability.", terms: "CC BY 4.0", url: "https://wisconsin.pressbooks.pub/logicfundamentals/" },
    { title: "Introduction to Philosophy", by: "OpenStax", note: "Logic as one stop on the grand tour.", terms: "CC BY-NC-SA 4.0", url: "https://openstax.org/books/introduction-philosophy/pages/preface" },
  ] },
  { name: "For mind tricks and rhetoric", books: [
    { title: "Psychology 2e, 7.3 Problem Solving", by: "OpenStax", note: "Why we guess the way we do, with a handy table of biases.", terms: "CC BY-NC-SA 4.0", url: "https://openstax.org/books/psychology-2e/pages/7-3-problem-solving" },
    { title: "Extraordinary Popular Delusions and the Madness of Crowds", by: "Charles Mackay", note: "Whole countries losing their heads, told with relish in the 1800s. Project Gutenberg.", terms: "Public domain in the USA", url: gutenberg(24518) },
    { title: "The Commons: Tools for Reading, Writing, and Rhetoric", by: "Jill Parrott and Dominic Ashby", note: "An open college textbook on reading and writing for an audience.", terms: "Creative Commons, see the book", url: "https://manifold.open.umn.edu/projects/the-commons" },
    { title: "The Art of Public Speaking", by: "J. Berg Esenwein and Dale Carnegie", note: "For saying it out loud. Project Gutenberg.", terms: "Public domain in the USA", url: gutenberg(16317) },
  ] },
  { name: "Old and free, at Project Gutenberg", books: [
    { title: "The Game of Logic", by: "Lewis Carroll", note: "Logic as a board game, with cakes in the examples.", terms: "Public domain in the USA", url: gutenberg(4763) },
    { title: "Symbolic Logic", by: "Lewis Carroll", note: "The serious one, by his standards.", terms: "Public domain in the USA", url: gutenberg(28696) },
    { title: "The Art of Controversy", by: "Arthur Schopenhauer", note: "How to win while wrong. Read it as a field guide to other people.", terms: "Public domain in the USA", url: gutenberg(10731) },
    { title: "A System of Logic", by: "John Stuart Mill", note: "Where many of today's rules for finding causes were written down.", terms: "Public domain in the USA", url: gutenberg(27942) },
    { title: "First Notions of Logic", by: "Augustus De Morgan", note: "He's the one with the laws in lesson 5.", terms: "Public domain in the USA", url: gutenberg(67017) },
    { title: "The Problems of Philosophy", by: "Bertrand Russell", note: "Short, clear, and the home of the unlucky chicken.", terms: "Public domain in the USA", url: gutenberg(5827) },
    { title: "Apology", by: "Plato", note: "Socrates on trial, making everything worse for himself.", terms: "Public domain in the USA", url: gutenberg(1656) },
    { title: "More books about logic", by: "Project Gutenberg", note: "The whole shelf.", terms: "Free to read", url: "https://www.gutenberg.org/ebooks/subject/1975" },
  ] },
];
