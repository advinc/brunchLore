/* Bonelore Game: question makers from kindergarten to calculus, plus math trivia.
   Every question is made on your device. Nothing is sent anywhere. */
(function () {
  'use strict';
  // A small seeded random number maker, so the Daily challenge is the same for everyone on the same day.
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const mk = (R) => ({
    R,
    int: (a, b) => a + Math.floor(R() * (b - a + 1)),
    pick: (arr) => arr[Math.floor(R() * arr.length)],
    shuffle: (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
  });
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
  const frac = (n, d) => { const g = gcd(n, d) || 1; n /= g; d /= g; if (d < 0) { n = -n; d = -d; } return d === 1 ? String(n) : `${n}/${d}`; };
  const fracTex = (s) => (s.includes('/') ? (s.startsWith('-') ? '-' : '') + `\\tfrac{${s.replace('-', '').split('/')[0]}}{${s.split('/')[1]}}` : s);
  const sgn = (n) => (n < 0 ? `- ${-n}` : `+ ${n}`);

  const LEVELS = [
    { id: 0, short: 'K', name: 'Kindergarten', who: 'Ages 4 to 6', emoji: '🐣' },
    { id: 1, short: '1–2', name: 'Grades 1 and 2', who: 'Ages 6 to 8', emoji: '🐥' },
    { id: 2, short: '3–4', name: 'Grades 3 and 4', who: 'Ages 8 to 10', emoji: '🦊' },
    { id: 3, short: '5–6', name: 'Grades 5 and 6', who: 'Ages 10 to 12', emoji: '🦉' },
    { id: 4, short: '7–8', name: 'Grades 7 and 8', who: 'Middle school', emoji: '🐺' },
    { id: 5, short: 'HS', name: 'High school', who: 'Algebra and geometry', emoji: '🦅' },
    { id: 6, short: 'Calc', name: 'Precalculus and calculus', who: 'High school and college', emoji: '🐉' },
  ];

  const THINGS = ['🍎', '⭐', '🐟', '🌼', '🚗', '🐞', '🍪', '🎈'];
  // Each maker takes a helper `r` and returns { q, tex?, a, choices?, why? }.
  const MAKERS = [
    [ // Kindergarten
      (r) => { const n = r.int(2, 10), t = r.pick(THINGS); return { q: 'How many?', big: t.repeat(n), a: String(n) }; },
      (r) => { const a = r.int(0, 5), b = r.int(0, 5 - a); return { q: 'Add them up.', tex: `${a} + ${b}`, a: String(a + b), why: `${a} and ${b} more make ${a + b}.` }; },
      (r) => { const a = r.int(2, 6), b = r.int(1, a); return { q: 'Take away.', tex: `${a} - ${b}`, a: String(a - b) }; },
      (r) => { let a = r.int(1, 10), b = r.int(1, 10); while (b === a) b = r.int(1, 10); return { q: 'Which number is bigger?', a: String(Math.max(a, b)), choices: [String(a), String(b)] }; },
      (r) => { const s = r.pick([['triangle', 3, '🔺'], ['square', 4, '🟦'], ['pentagon', 5, '⬠'], ['hexagon', 6, '⬡']]); return { q: `How many sides does a ${s[0]} have?`, big: s[2], a: String(s[1]) }; },
      (r) => { const st = r.int(1, 6); return { q: 'What number comes next?', tex: `${st},\\ ${st + 1},\\ ${st + 2},\\ ?`, a: String(st + 3) }; },
      (r) => { const n = r.int(1, 9); return { q: 'What is one more?', tex: `${n} + 1`, a: String(n + 1) }; },
    ],
    [ // Grades 1–2
      (r) => { const a = r.int(5, 15), b = r.int(2, 20 - a > 2 ? 20 - a : 3); return { q: 'Add.', tex: `${a} + ${b}`, a: String(a + b) }; },
      (r) => { const a = r.int(10, 20), b = r.int(1, a); return { q: 'Subtract.', tex: `${a} - ${b}`, a: String(a - b) }; },
      (r) => { const a = r.int(11, 60), b = r.int(10, 39); return { q: 'Add.', tex: `${a} + ${b}`, a: String(a + b), why: 'Add the tens, then the ones.' }; },
      (r) => { const by = r.pick([2, 5, 10]), st = by * r.int(1, 6); return { q: `Skip count by ${by}s. What comes next?`, tex: `${st},\\ ${st + by},\\ ${st + 2 * by},\\ ?`, a: String(st + 3 * by) }; },
      (r) => { const n = r.int(12, 98); return { q: `How many tens are in ${n}?`, a: String(Math.floor(n / 10)), why: `${n} is ${Math.floor(n / 10)} tens and ${n % 10} ones.` }; },
      (r) => { const n = r.int(10, 99); return { q: `Is ${n} even or odd?`, a: n % 2 ? 'Odd' : 'Even', choices: ['Even', 'Odd'], why: `Look at the ones digit: ${n % 10}.` }; },
      (r) => { const q = r.int(0, 3), d = r.int(0, 4), n = r.int(0, 4); const parts = [q && `${q} quarter${q > 1 ? 's' : ''}`, d && `${d} dime${d > 1 ? 's' : ''}`, n && `${n} nickel${n > 1 ? 's' : ''}`].filter(Boolean); if (!parts.length) return { q: 'How many cents is 1 quarter?', a: '25' }; return { q: `How many cents: ${parts.join(', ')}?`, a: String(25 * q + 10 * d + 5 * n), why: 'Quarter 25¢, dime 10¢, nickel 5¢.' }; },
      (r) => { const n = r.int(3, 10); return { q: 'Double it.', tex: `${n} + ${n}`, a: String(2 * n) }; },
    ],
    [ // Grades 3–4
      (r) => { const a = r.int(2, 12), b = r.int(2, 12); return { q: 'Multiply.', tex: `${a} \\times ${b}`, a: String(a * b) }; },
      (r) => { const b = r.int(2, 12), c = r.int(2, 12); return { q: 'Divide.', tex: `${b * c} \\div ${b}`, a: String(c), why: `${b} × ${c} = ${b * c}.` }; },
      (r) => { const n = r.int(101, 989), to = r.pick([10, 100]); return { q: `Round ${n} to the nearest ${to}.`, a: String(Math.round(n / to) * to) }; },
      (r) => { const l = r.int(3, 15), w = r.int(2, 10); return { q: `A rectangle is ${l} long and ${w} wide. What is its perimeter?`, a: String(2 * (l + w)), why: `${l} + ${w} + ${l} + ${w} = ${2 * (l + w)}.` }; },
      (r) => { const l = r.int(3, 12), w = r.int(2, 9); return { q: `A rectangle is ${l} long and ${w} wide. What is its area?`, a: String(l * w), why: `Area = length × width = ${l * w} square units.` }; },
      (r) => { let a = r.int(2, 9), b = r.int(2, 9); while (b === a) b = r.int(2, 9); return { q: 'Which fraction is bigger?', a: `1/${Math.min(a, b)}`, choices: [`1/${a}`, `1/${b}`], why: 'Cutting a pizza into fewer pieces makes bigger pieces.' }; },
      (r) => { const a = r.int(120, 600), b = r.int(100, 399); return { q: 'Add.', tex: `${a} + ${b}`, a: String(a + b) }; },
      (r) => { const h = r.int(1, 4), m = r.pick([15, 30, 45]); return { q: `How many minutes are in ${h} hour${h > 1 ? 's' : ''} and ${m} minutes?`, a: String(60 * h + m) }; },
    ],
    [ // Grades 5–6
      (r) => { const d = r.pick([4, 5, 6, 8, 10, 12]), a = r.int(1, d - 1), b = r.int(1, d - 1); return { q: 'Add. Simplify if you can.', tex: `\\tfrac{${a}}{${d}} + \\tfrac{${b}}{${d}}`, a: frac(a + b, d), fr: true }; },
      (r) => { const [x, y] = r.pick([[2, 3], [2, 4], [3, 4], [2, 5], [3, 6]]); return { q: 'Add. Simplify if you can.', tex: `\\tfrac{1}{${x}} + \\tfrac{1}{${y}}`, a: frac(x + y, x * y), fr: true, why: `Use the common denominator ${x * y / gcd(x, y)}.` }; },
      (r) => { const a = r.int(11, 99) / 10, b = r.int(11, 99) / 10; return { q: 'Add.', tex: `${a} + ${b}`, a: String(+(a + b).toFixed(1)) }; },
      (r) => { const p = r.pick([10, 20, 25, 50, 75]), n = r.pick([20, 40, 60, 80, 120, 200]); return { q: `What is ${p}% of ${n}?`, a: String(p * n / 100) }; },
      (r) => { const a = r.int(2, 9), b = r.int(2, 6), c = r.int(2, 6); return { q: 'Order of operations.', tex: `${a} + ${b} \\times ${c}`, a: String(a + b * c), why: 'Multiply before you add.' }; },
      (r) => { const g = r.int(2, 9), a = g * r.int(2, 6), b = g * r.int(2, 6); return { q: `Greatest common factor of ${a} and ${b}?`, a: String(gcd(a, b)) }; },
      (r) => { const b = r.int(2, 5), e = r.int(2, b === 2 ? 6 : 3); return { q: 'Evaluate.', tex: `${b}^{${e}}`, a: String(b ** e) }; },
      (r) => { const a = r.int(-12, -1), b = r.int(1, 15); return { q: 'Add.', tex: `${a} + ${b}`, a: String(a + b) }; },
      (r) => { const b = r.int(3, 14), hh = 2 * r.int(2, 8); return { q: `A triangle has base ${b} and height ${hh}. What is its area?`, a: String(b * hh / 2), why: 'Area = ½ × base × height.' }; },
    ],
    [ // Grades 7–8
      (r) => { const a = r.int(2, 9), x = r.int(-6, 9), b = r.int(-15, 15); return { q: 'Solve for x.', tex: `${a}x ${sgn(b)} = ${a * x + b}`, a: String(x), why: `Undo the ${b >= 0 ? 'adding' : 'subtracting'}, then divide by ${a}.` }; },
      (r) => { const a = r.int(-9, 9) || 3, b = r.int(-9, 9) || -4; return { q: 'Multiply.', tex: `(${a}) \\times (${b})`, a: String(a * b) }; },
      (r) => { const a = r.int(2, 6), b = r.int(3, 9), k = r.int(2, 5); return { q: 'Solve the proportion.', tex: `\\frac{${a}}{${b}} = \\frac{x}{${b * k}}`, a: String(a * k) }; },
      (r) => { const [a, b, c] = r.pick([[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17], [9, 12, 15], [7, 24, 25]]); return { q: `A right triangle has legs ${a} and ${b}. How long is the hypotenuse?`, a: String(c), why: `${a}² + ${b}² = ${c * c} = ${c}².` }; },
      (r) => { const x1 = r.int(-4, 3), y1 = r.int(-5, 5), m = r.pick([-3, -2, -1, 1, 2, 3, 4]), dx = r.int(1, 4); return { q: `What is the slope of the line through (${x1}, ${y1}) and (${x1 + dx}, ${y1 + m * dx})?`, a: String(m), why: 'Slope = rise ÷ run.' }; },
      (r) => { const n = r.int(4, 15); return { q: 'Evaluate.', tex: `\\sqrt{${n * n}}`, a: String(n) }; },
      (r) => { const a = r.int(30, 90), b = r.int(20, 150 - a); return { q: `Two angles of a triangle are ${a}° and ${b}°. What is the third angle, in degrees?`, a: String(180 - a - b), why: 'The angles of a triangle add up to 180°.' }; },
      (r) => { const m = r.int(2, 9), e = r.int(3, 7); return { q: `Write ${m} × 10^${e} as a regular number. How many zeros does it have?`, a: String(e) }; },
    ],
    [ // High school
      (r) => { let p = r.int(1, 7), q = r.int(1, 7); return { q: 'Find the larger solution.', tex: `x^2 ${sgn(-(p + q)).replace('+ 0', '')}x + ${p * q} = 0`.replace('+ -', '- '), a: String(Math.max(p, q)), why: `It factors as (x − ${p})(x − ${q}) = 0.` }; },
      (r) => { const x = r.int(-3, 6), y = r.int(-3, 6); return { q: 'Solve the system. What is x?', tex: `\\begin{cases} x + y = ${x + y} \\\\ x - y = ${x - y} \\end{cases}`, a: String(x), why: 'Add the two equations: 2x = ' + 2 * x + '.' }; },
      (r) => { const a = r.int(2, 7), b = r.int(2, 7); return { q: 'Simplify. What is the exponent?', tex: `x^{${a}} \\cdot x^{${b}} = x^{?}`, a: String(a + b), why: 'Multiplying powers with the same base adds the exponents.' }; },
      (r) => { const n = r.int(5, 12); return { q: `What do the interior angles of a ${n}-sided polygon add up to, in degrees?`, a: String((n - 2) * 180), why: `(n − 2) × 180° = ${(n - 2) * 180}°.` }; },
      (r) => { const k = r.int(1, 4), [a, b] = r.pick([[3, 4], [4, 3], [5, 12], [12, 5]]), x1 = r.int(-3, 3), y1 = r.int(-3, 3); return { q: `Distance between (${x1}, ${y1}) and (${x1 + k * a}, ${y1 + k * b})?`, a: String(k * (a === 3 || a === 4 ? 5 : 13)) }; },
      (r) => { const a = r.int(1, 4), b = r.int(-5, 5), x = r.int(-3, 3); return { q: `If f(x) = ${a === 1 ? '' : a}x² ${sgn(b)}, what is f(${x})?`, a: String(a * x * x + b) }; },
      (r) => { const e = r.int(0, 6); return { q: 'Evaluate.', tex: `\\log_{10} ${10 ** e}`, a: String(e) }; },
      (r) => { const a = r.int(2, 5), b = r.int(1, 9); return { q: 'Solve for x.', tex: `|x - ${b}| = ${a}, \\; x > ${b}`, a: String(a + b) }; },
    ],
    [ // Precalculus and calculus
      (r) => { const a = r.int(1, 5), n = r.int(2, 4), c = r.int(1, 3); return { q: `If f(x) = ${a === 1 ? '' : a}x^${n}, what is f′(${c})?`, tex: `f(x) = ${a === 1 ? '' : a}x^{${n}}`, a: String(a * n * c ** (n - 1)), why: `f′(x) = ${a * n}x^${n - 1}.` }; },
      (r) => { const e = r.int(2, 8); return { q: 'Evaluate.', tex: `\\log_2 ${2 ** e}`, a: String(e) }; },
      (r) => { const t = r.pick([['\\sin 30^\\circ', '1/2'], ['\\cos 60^\\circ', '1/2'], ['\\sin 90^\\circ', '1'], ['\\cos 0^\\circ', '1'], ['\\tan 45^\\circ', '1'], ['\\cos 90^\\circ', '0'], ['\\sin 0^\\circ', '0'], ['\\cos 180^\\circ', '-1']]); return { q: 'Exact value?', tex: t[0], a: t[1], choices: r.shuffle(['1/2', '1', '0', '-1']).slice(0, 4) }; },
      (r) => { const a = r.int(1, 6); return { q: 'Find the limit.', tex: `\\lim_{x\\to ${a}} \\frac{x^2 - ${a * a}}{x - ${a}}`, a: String(2 * a), why: `Factor: (x − ${a})(x + ${a}) ÷ (x − ${a}) = x + ${a}.` }; },
      (r) => { const k = 2 * r.int(1, 4), b = r.int(1, 5); return { q: 'Evaluate.', tex: `\\int_0^{${b}} ${k}x\\,dx`, a: String(k * b * b / 2), why: `The antiderivative is ${k / 2 === 1 ? '' : k / 2}x².` }; },
      (r) => { const n = r.int(10, 100); return { q: `Add 1 + 2 + 3 + … + ${n}.`, a: String(n * (n + 1) / 2), why: 'n(n + 1) ÷ 2, the trick young Gauss used.' }; },
      (r) => { const n = r.int(2, 23); const v = ['1', 'i', '-1', '-i'][n % 4]; return { q: 'Simplify.', tex: `i^{${n}}`, a: v, choices: ['1', 'i', '-1', '-i'], why: 'Powers of i repeat every 4: i, −1, −i, 1.' }; },
      (r) => { const a = r.int(2, 6); return { q: 'Derivative at x = 0?', tex: `\\frac{d}{dx}\\, e^{${a}x}`, a: String(a), why: `The derivative is ${a}e^{${a}x}, and e⁰ = 1.` }; },
    ],
  ];

  // Trivia: true stories and facts. lv is the lowest level it suits.
  const TRIVIA = [
    { lv: 0, q: 'How many sides does a triangle have?', a: '3', w: ['4', '5', '6'] },
    { lv: 0, q: 'Which shape does not have any corners?', a: 'Circle', w: ['Square', 'Triangle', 'Rectangle'] },
    { lv: 0, q: 'How many legs does a spider have?', a: '8', w: ['6', '4', '10'] },
    { lv: 0, q: 'How many days are in a week?', a: '7', w: ['5', '6', '10'] },
    { lv: 1, q: 'How many cents make one dollar?', a: '100', w: ['10', '50', '1,000'] },
    { lv: 1, q: 'How many minutes are in one hour?', a: '60', w: ['100', '30', '24'] },
    { lv: 1, q: 'What do we call a shape with 6 sides?', a: 'Hexagon', w: ['Pentagon', 'Octagon', 'Heptagon'] },
    { lv: 1, q: 'A stop sign has how many sides?', a: '8', w: ['6', '5', '10'] },
    { lv: 2, q: 'Honeybees build their honeycomb out of which shape?', a: 'Hexagons', w: ['Squares', 'Triangles', 'Circles'], why: 'Hexagons fit together without gaps and use the least wax for the space they hold.' },
    { lv: 2, q: 'What is the only even prime number?', a: '2', w: ['4', '0', '8'] },
    { lv: 2, q: 'Bonelore is named after the Ishango bone. What might its notches be?', a: 'One of the oldest records of counting', w: ['A map of a river', 'A music score', 'A calendar of birthdays'], why: 'The bone is about 20,000 years old and is kept in Brussels.' },
    { lv: 2, q: 'The Roman numeral X stands for what number?', a: '10', w: ['5', '50', '100'] },
    { lv: 2, q: 'What number did ancient Babylonians count in groups of, giving us 60 minutes in an hour?', a: '60', w: ['10', '12', '100'] },
    { lv: 3, q: 'Who wrote the first rules for computing with zero?', a: 'Brahmagupta', w: ['Isaac Newton', 'Euclid', 'Archimedes'], why: 'In India, in the year 628.' },
    { lv: 3, q: 'The word "algebra" comes from a book by which mathematician?', a: 'Al-Khwarizmi', w: ['Pythagoras', 'Fibonacci', 'Descartes'], why: 'His book al-Jabr was written in Baghdad around 820.' },
    { lv: 3, q: 'Pi Day, the International Day of Mathematics, falls on which date?', a: 'March 14', w: ['April 1', 'January 3', 'July 22'], why: '3/14, like 3.14.' },
    { lv: 3, q: 'Which sequence goes 1, 1, 2, 3, 5, 8, 13…?', a: 'Fibonacci', w: ['Pascal', 'Prime numbers', 'Square numbers'] },
    { lv: 3, q: 'How many faces does a cube have?', a: '6', w: ['8', '12', '4'] },
    { lv: 3, q: 'What is the name for a number that can only be divided by 1 and itself?', a: 'Prime', w: ['Composite', 'Square', 'Even'] },
    { lv: 4, q: 'Which NASA mathematician did John Glenn ask to check the computer\'s orbit numbers?', a: 'Katherine Johnson', w: ['Ada Lovelace', 'Emmy Noether', 'Grace Hopper'] },
    { lv: 4, q: 'Who is often called the first computer programmer?', a: 'Ada Lovelace', w: ['Alan Turing', 'Charles Babbage', 'Sophie Germain'] },
    { lv: 4, q: 'About how many people must be in a room for a 50% chance that two share a birthday?', a: '23', w: ['183', '50', '365'] },
    { lv: 4, q: 'Which theorem says a² + b² = c²?', a: 'Pythagorean theorem', w: ['Fermat\'s Last Theorem', 'Euler\'s theorem', 'The binomial theorem'] },
    { lv: 4, q: 'Zu Chongzhi found which famous fraction for π about 1,500 years ago?', a: '355/113', w: ['22/7', '3/1', '314/100'] },
    { lv: 4, q: 'Which shape do sunflowers use to space their seeds: the golden ___?', a: 'Angle', w: ['Square', 'Circle', 'Triangle'], why: 'About 137.5° per seed.' },
    { lv: 5, q: 'Which number did Ramanujan call interesting because it is the smallest sum of two cubes in two different ways?', a: '1729', w: ['1000', '2025', '1089'] },
    { lv: 5, q: 'Who was the first woman to win the Fields Medal?', a: 'Maryam Mirzakhani', w: ['Emmy Noether', 'Sofia Kovalevskaya', 'Hypatia'] },
    { lv: 5, q: 'Fermat\'s Last Theorem was finally proved in the 1990s by whom?', a: 'Andrew Wiles', w: ['Terence Tao', 'Grigori Perelman', 'John Nash'] },
    { lv: 5, q: 'In V − E + F = 2, what does F count?', a: 'Faces', w: ['Formulas', 'Factors', 'Fractions'] },
    { lv: 5, q: 'Euler\'s identity joins e, i, π, 1 and which other number?', a: '0', w: ['2', 'φ', '−1'] },
    { lv: 5, q: 'Which mathematician gave us the x and y coordinate plane?', a: 'René Descartes', w: ['Blaise Pascal', 'Leonhard Euler', 'Euclid'] },
    { lv: 6, q: 'Who invented calculus at the same time as Isaac Newton?', a: 'Gottfried Leibniz', w: ['Carl Gauss', 'Leonhard Euler', 'Pierre de Fermat'] },
    { lv: 6, q: 'What does 1 + 1/4 + 1/9 + 1/16 + … add up to?', a: 'π²/6', w: ['2', 'e', 'π/4'], why: 'Euler solved this "Basel problem" in 1734.' },
    { lv: 6, q: 'Who proved that some infinities are bigger than others?', a: 'Georg Cantor', w: ['Kurt Gödel', 'Bernhard Riemann', 'David Hilbert'] },
    { lv: 6, q: 'Which unsolved problem about primes carries a million-dollar prize?', a: 'The Riemann hypothesis', w: ['The Collatz conjecture', 'Fermat\'s Last Theorem', 'The Four Color Theorem'] },
    { lv: 6, q: 'Noether\'s theorem links symmetry to what?', a: 'Conservation laws', w: ['Prime numbers', 'Fractals', 'Probability'] },
    { lv: 6, q: 'Who turned down both the Fields Medal and a million-dollar prize for proving the Poincaré conjecture?', a: 'Grigori Perelman', w: ['Andrew Wiles', 'Terence Tao', 'Paul Erdős'] },
  ];

  // Make wrong answers that look believable.
  function decoys(r, ans, n = 3) {
    const out = new Set();
    if (/^-?\d+$/.test(ans)) {
      const v = +ans, spread = Math.max(2, Math.round(Math.abs(v) * 0.2));
      const tries = [v + 1, v - 1, v + 10, v - 10, v * 2, v + spread, v - spread, v + 2, v - 2];
      r.shuffle(tries).forEach((t) => { if (out.size < n && t !== v && (v < 0 || t >= 0)) out.add(String(t)); });
      while (out.size < n) { const t = v + r.int(-9, 9); if (t !== v) out.add(String(t)); }
    } else if (/^-?\d+\/\d+$/.test(ans)) {
      const [a, b] = ans.split('/').map(Number); [`${a + 1}/${b}`, `${a}/${b + 1}`, `${b}/${a}`, `${a * 2}/${b}`, `${a}/${b * 2}`].forEach((t) => { if (out.size < n && t !== ans) out.add(t); });
    } else if (/^-?\d+\.\d+$/.test(ans)) {
      const v = +ans; [v + 0.1, v - 0.1, v + 1, v - 1, v * 10].forEach((t) => { if (out.size < n) out.add(String(+t.toFixed(2))); });
    }
    return [...out].slice(0, n);
  }

  // One question for a level. kind: 'problems', 'trivia' or 'both'.
  function question(level, r, kind = 'both') {
    const useTrivia = kind === 'trivia' || (kind === 'both' && r.R() < 0.3);
    if (useTrivia) {
      const pool = TRIVIA.filter((t) => t.lv <= level && t.lv >= Math.max(0, level - 2));
      const t = r.pick(pool.length ? pool : TRIVIA);
      return { q: t.q, a: t.a, choices: r.shuffle([t.a, ...t.w]), why: t.why, trivia: true };
    }
    const m = r.pick(MAKERS[level])(r);
    if (!m.choices) m.choices = r.shuffle([m.a, ...decoys(r, m.a)]);
    else if (!m.choices.includes(m.a)) m.choices = r.shuffle([m.a, ...m.choices.filter((c) => c !== m.a).slice(0, 3)]);
    if (m.fr) m.texChoices = true;
    return m;
  }

  // Target number puzzles: use every number once with + − × ÷ to reach the target.
  function target(level, r) {
    const count = level <= 1 ? 3 : 4, ops = level <= 1 ? ['+', '-'] : level <= 2 ? ['+', '-', '*'] : ['+', '-', '*', '/'];
    for (let tries = 0; tries < 200; tries++) {
      const nums = Array.from({ length: count }, () => r.int(1, level <= 1 ? 9 : 10));
      let expr = String(nums[0]), val = nums[0];
      for (let i = 1; i < count; i++) {
        const op = r.pick(ops), n = nums[i];
        if (op === '/' && (n === 0 || val % n !== 0)) { i--; if (tries++ > 150) break; continue; }
        const nv = op === '+' ? val + n : op === '-' ? val - n : op === '*' ? val * n : val / n;
        expr = (op === '*' || op === '/') && i > 1 ? `(${expr}) ${op === '*' ? '×' : '÷'} ${n}` : `${expr} ${{ '+': '+', '-': '−', '*': '×', '/': '÷' }[op]} ${n}`;
        val = nv;
      }
      if (Number.isInteger(val) && val > 0 && val <= (level <= 1 ? 20 : 100) && expr.split(/\d+/).length - 1 === count) return { nums: r.shuffle(nums), target: val, solution: expr, ops };
    }
    return { nums: [1, 2, 3, 4], target: 10, solution: '1 + 2 + 3 + 4', ops };
  }

  window.BL_GAME = { LEVELS, MAKERS, TRIVIA, question, target, rng, mk, fracTex };
})();
