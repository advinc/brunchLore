// Takes personal details out of a question before it is posted, and again before a post is shown.
// It can't catch everything, so people see exactly what will be posted before they agree.

const list = (text) => new Set(text.split(" "));

const NAMES = list("aaron abby abigail adam adrian aisha alan alana albert alejandra alejandro alex alexa alexander alexandra alexis alfredo ali alice alicia alison allison alyssa amanda amber amelia amir amy ana andre andrea andres andrew andy angel angela angelica angelina anita ann anna anne annie anthony antonio ariana ariel arthur ashley audrey austin ava barbara beatriz becky ben benjamin bernard beth betty beverly bianca bob bobby bonnie brad bradley brandon brenda brendan brian brianna brittany brooke bruce bryan caleb cameron camila carl carla carlos carmen carol caroline carolyn carrie catherine cathy cecilia cesar charlene charles charlie charlotte chelsea cheryl chloe chris christian christina christine christopher cindy claire claudia cody colin connor corey courtney craig cristina crystal cynthia daisy dan dana daniel daniela danielle danny daphne darlene darren dave david dawn dean deborah debbie debra denise dennis derek desiree diana diane diego dmitri dominic don donald donna doris dorothy doug douglas dustin dylan eddie edgar eduardo edward edwin eileen elaine eleanor elena eli elias elijah elizabeth ella ellen emily emma enrique eric erica erik erika erin ernesto esmeralda esteban esther ethan eugene eva evan evelyn fatima felipe fernando fiona frances francisco frank fred gabriel gabriela gabrielle gary gavin george gerald gina gladys gloria greg gregory guillermo gustavo hannah harold harry hassan heather hector heidi helen henry holly howard hugo ian ibrahim isaac isabel isabella isaiah ivan jack jackie jackson jacob jacqueline jaime jake james jamie jan jane janet janice jared jasmine jason javier jay jean jeff jeffrey jen jenna jennifer jenny jeremy jerry jesse jessica jill jim jimmy joan joann joanna joe joel john johnny jon jonathan jordan jorge jose joseph josh joshua joyce juan juana juanita judith judy julia julian juliana julie julio justin karen karina karl kate katherine kathleen kathryn kathy katie kayla keith kelly ken kenneth kevin khalid kim kimberly kristen kristin kyle larry latoya laura lauren laurie lawrence leah lee leo leon leslie leticia liam lillian linda lindsay lisa logan lois lorena lori louis lucas lucia lucy luis luisa luke lydia lynn madison manuel marcia marco marcos marcus margaret maria mariana marie marilyn mario marisol marjorie marlene martha martin marvin mary matt matthew megan melanie melissa mercedes mia michael michele michelle miguel mike mildred miranda mohamed mohammed monica muhammad nancy naomi natalia natalie nathan neil nicholas nick nicolas nicole nina noah noemi norma olga olivia omar oscar pablo pam pamela patricia patrick patty paul paula pedro peggy pete peter philip phillip phyllis priya rachel rafael ralph ramon raquel raul rebecca ricardo richard rick ricky rita roberta roberto robert robin rodrigo roger ron ronald rosa rosemary roy ruben russell ruth ryan sabrina sally sam samantha samuel sandra sara sarah scott sean sergio seth shannon sharon shawn sheila shirley silvia simon sofia sonia sophia sophie stacy stephanie stephen steve steven stuart susan suzanne sylvia tamara tammy tanya tara taylor ted teresa terri terry thelma theresa thomas tiffany tim timothy tina todd tom tommy tony tracy travis trevor tyler valerie vanessa veronica vicki victor victoria vincent virginia vivian walter wanda wayne wendy william xavier yasmin yolanda yvonne zachary zoe");
/** Names that are also ordinary words. These count only with a capital letter. */
const MAYBE = list("carol christian josh amber angel april art autumn bill brad brook buddy chase chuck daisy dawn dean don drew faith frank gene ginger grace grant hope hunter iris ivy jack jasmine jay jimmy joy june ken lance mark mason may melody olive pat patty penny pete ray rich rick rob robin rose ruby sky sonny sterling stew sue summer trinity violet wade warren will");
/** People from history, whose names are what the question is about. */
const FAMOUS = list("austen bach barnum beethoven bell bonaparte carver chaplin churchill columbus curie darwin dickens disney douglass edison einstein ford franklin freud galileo gandhi hamilton hancock hemingway hitchcock houdini jefferson kellogg kennedy lincoln luther mandela marx mendel michelangelo monroe mozart newton nightingale nobel orwell parks pasteur picasso poe presley rembrandt revere roosevelt rousseau shakespeare shelley stalin tchaikovsky tesla tubman twain verne voltaire washington whitman wilde wright");
/** Kings, saints and the like: "Queen Victoria", "Henry VIII", "Joan of Arc". */
const GRAND = /\b(?:king|queen|prince|princess|emperor|empress|pope|saint|st\.?|czar|tsar|president)\s+$/i;
const GRANDER = /^\s+(?:[IVX]+\b|of\s+\p{Lu}|the\s+\p{Lu})/u;
const RELATION = "boss|boyfriend|girlfriend|husband|wife|spouse|fiancée?|partner|ex|mom|mother|dad|father|brother|sister|son|daughter|kid|baby|child|aunt|uncle|cousin|niece|nephew|grandma|grandpa|friend|roommate|neighbou?r|coworker|colleague|manager|teacher|professor|student|doctor|dentist|therapist|lawyer|landlord|tenant|client|coach|pastor|dog|cat";

const HIDDEN = "…";
const PATTERNS = [
  /\b(?:https?:\/\/|www\.)\S+/gi,
  /[^\s@]+@[^\s@]+\.[^\s@]+/g, // email
  /(?<!\w)@\w{2,}/g, // handle
  /\b\d{1,6}\s+(?:[A-Z][\w.]*\s+){1,3}(?:Street|St|Avenue|Ave|Road|Rd|Drive|Dr|Lane|Ln|Court|Ct|Boulevard|Blvd|Way|Place|Pl)\b\.?/g,
  /\+?\(?\d(?:[\s().-]*\d){6,}/g, // phone, card and ID numbers
  /\b\d{5,}\b/g, // ZIP codes and account numbers
];
const TITLED = /\b((?:[Mm]rs?|[Mm]s|[Mm]iss|[Mm]x|[Dd]r|[Pp]rof)\.?)\s+\p{Lu}[\p{L}'’-]+/gu;
const CALLED = /\b((?:[Nn]ame(?:['’]s| is)|named|called|[Ii]['’]?m|[Ii] am)\s+)\p{Lu}[\p{L}'’-]+(?:\s+\p{Lu}[\p{L}'’-]+)*/gu;
const RELATED = new RegExp(`\\b((?:[Mm]y|[Oo]ur|[Hh]is|[Hh]er|[Tt]heir)\\s+(?:\\p{L}+\\s+)?(?:${RELATION}),?\\s+)\\p{Lu}[\\p{L}'’-]+(?:\\s+\\p{Lu}[\\p{L}'’-]+)*`, "gu");

/** Subjects that are nobody's trivia. A question that says "I" or "my" next to one of these is never posted. */
const PRIVATE = /\b(suicid\w*|kill(?:ing)? (?:my|him|her|them)self|self.?harm\w*|overdos\w*|abus\w+|assault\w*|rap(?:e|ed|ist)|molest\w*|miscarr\w*|abortion|pregnan\w*|cancer|tumou?r|chemo\w*|hiv|std|diagnos\w*|depress\w+|bipolar|schizo\w*|rehab|relapse\w*|addict\w*|died|dying|passed away|funeral|affair|cheat(?:ed|ing) on|divorc\w*|custody|arrest\w*|convict\w*|probation|undocumented|immigration status|deport\w*|bankrupt\w*|password|passcode|social security|ssn|credit card)\b/i;
const SELF = /\b(i|i['’]?m|i['’]?ve|me|my|mine|we|our|us)\b/i;

/** The question with personal details removed, or "" when it is too private, or too little is left, to post. */
export function scrub(text) {
  let say = text.normalize("NFC").replace(/\s+/g, " ").trim();
  if (PRIVATE.test(say) && SELF.test(say)) return "";
  for (const pattern of PATTERNS) say = say.replace(pattern, HIDDEN);
  say = say.replace(TITLED, `$1 ${HIDDEN}`).replace(CALLED, `$1${HIDDEN}`).replace(RELATED, `$1${HIDDEN}`);
  // A first name, with any surname after it.
  say = say.replace(/(?<![\p{L}\p{N}])(\p{L}+)((?:\s+\p{Lu}[\p{L}-]+)*)/gu, (all, first, rest, at, whole) => {
    const low = first.toLowerCase();
    const capital = /^\p{Lu}/u.test(first);
    if (!(MAYBE.has(low) ? capital : NAMES.has(low))) return all;
    if (rest.toLowerCase().split(/\s+/).some((w) => FAMOUS.has(w))) return all;
    if (GRAND.test(whole.slice(0, at)) || GRANDER.test(whole.slice(at + first.length))) return all;
    return HIDDEN;
  });
  say = say.replace(/…(?:['’]s)?(?:[\s,.]*…(?:['’]s)?)*/g, HIDDEN).trim().slice(0, 200);
  const left = say.match(/\p{L}{3,}/gu) ?? [];
  return left.length >= 2 ? say : "";
}
