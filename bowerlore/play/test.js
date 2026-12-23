// BowerLore's practice test maker, the same rules as the app (Model/PracticeTest.swift), made by bower_data.py.
// BowerTest(grade id) gives ten questions: { skill, code, prompt, answer }.
(() => {
  const n = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pick = a => a[n(0, a.length - 1)], coin = () => Math.random() < .5, div = (a, b) => Math.trunc(a / b), abs = Math.abs, max = Math.max, min = Math.min;
  function gcd(a, b) {
    let x = abs(a)
    let y = abs(b)
    while (y !== 0) {
      let t = x % y
      x = y
      y = t
    }
    return max(x, 1)
  }
  function frac(num, den) {
    let d = gcd(num, den)
    let a = div(num, d)
    let b = div(den, d)
    return b === 1 ? `${a}` : `${a}/${b}`
  }
  function dec(hundredths) {
    let whole = div(hundredths, 100)
    let part = hundredths % 100
    if (part === 0) { return `${whole}` }
    if (part % 10 === 0) { return `${whole}.${div(part, 10)}` }
    return `${whole}.${part < 10 ? `0` : ``}${part}`
  }
  function signed(v) {
    return v < 0 ? `−${-v}` : `${v}`
  }
  function plus(v, suffix="") {
    if (v === 0) { return `` }
    let size = abs(v)
    let body = (size === 1 && suffix.length > 0) ? suffix : `${size}${suffix}`
    return v < 0 ? ` − ${body}` : ` + ${body}`
  }
  function lead(v, suffix) {
    if (v === 1) { return suffix }
    if (v === -1) { return `−${suffix}` }
    return `${signed(v)}${suffix}`
  }
  const triples = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]];
  function complex(a, b) {
    if (b === 0) { return signed(a) }
    if (a === 0) { return lead(b, `i`) }
    return `${signed(a)}${plus(b, `i`)}`
  }
  function piTimes(num, den) {
    let d = gcd(num, den)
    let a = div(num, d)
    let b = div(den, d)
    let top = a === 1 ? `π` : `${a}π`
    return b === 1 ? top : `${top}/${b}`
  }
  function nonZero(a, b) {
    let v = n(a, b)
    return v === 0 ? 2 : v
  }
  function twoReds(code) {
    let r = n(2, 5)
    let b = n(2, 5)
    return [`Probability of two events`, code, `A bag holds ${r} red and ${b} blue marbles. You pick one, put it back, then pick again. What is the probability that both picks are red?`, frac(r * r, (r + b) * (r + b))]
  }
  function kindCount(lv) {
    switch (lv) {
    case 0: case 1: return 5
    case 2: case 4: case 5: return 6
    case 3: return 8
    case 6: case 7: case 8: return 7
    case 10: case 12: return 9
    default: return 8
    }
  }
  function draft(lv, kind) {
    switch (lv) {
    case 0: return kinder(kind)
    case 1: return grade1(kind)
    case 2: return grade2(kind)
    case 3: return grade3(kind)
    case 4: return grade4(kind)
    case 5: return grade5(kind)
    case 6: return grade6(kind)
    case 7: return grade7(kind)
    case 8: return grade8(kind)
    case 9: return algebra(kind)
    case 10: return geometry(kind)
    case 11: return algebra2(kind)
    default: return precalculus(kind)
    }
  }
  function bothSides(code) {
    let x = n(-8, 10)
    let a = n(4, 9)
    let c = n(1, (a - 1))
    let b = n(1, 20)
    let d = (a - c) * x + b
    return [`Equations with x on both sides`, code, `Solve: ${a}x + ${b} = ${lead(c, `x`)}${plus(d)}`, `x = ${signed(x)}`]
  }
  function kinder(k) {
    switch (k) {
    case 0: {
      let a = n(1, 18)
      return [`Counting on`, `K.CC`, `What number comes right after ${a}?`, `${a + 1}`]
    }
    case 1: {
      let a = n(1, 5)
      let b = n(1, 5)
      return [`Adding within 10`, `K.OA`, `${a} + ${b} = ?`, `${a + b}`]
    }
    case 2: {
      let a = n(3, 10)
      let b = n(1, (a - 1))
      return [`Taking away within 10`, `K.OA`, `${a} − ${b} = ?`, `${a - b}`]
    }
    case 3: {
      let a = n(1, 10)
      let b = n(1, 10)
      if (b === a) { b = a === 10 ? 9 : a + 1 }
      return [`Comparing numbers`, `K.CC`, `Which is more: ${a} or ${b}?`, `${max(a, b)}`]
    }
    default: {
      let a = n(1, 9)
      return [`Making ten`, `K.OA`, `${a} and what number make 10?`, `${10 - a}`]
    }
    }
  }
  function grade1(k) {
    switch (k) {
    case 0: {
      let a = n(5, 12)
      let b = n(2, 8)
      return [`Adding within 20`, `1.OA`, `${a} + ${b} = ?`, `${a + b}`]
    }
    case 1: {
      let a = n(8, 20)
      let b = n(1, min(9, a - 1))
      return [`Subtracting within 20`, `1.OA`, `${a} − ${b} = ?`, `${a - b}`]
    }
    case 2: {
      let a = n(2, 9)
      let b = n(2, 9)
      return [`Finding the missing number`, `1.OA`, `${a} + ? = ${a + b}`, `${b}`]
    }
    case 3: {
      let v = n(11, 99)
      return [`Tens and ones`, `1.NBT`, `How many tens and how many ones are in ${v}?`, `${div(v, 10)} tens and ${v % 10} ones`]
    }
    default: {
      let v = n(11, 89)
      let more = coin()
      return [`Ten more, ten less`, `1.NBT`, `What is 10 ${more ? `more` : `less`} than ${v}?`, `${more ? v + 10 : v - 10}`]
    }
    }
  }
  function grade2(k) {
    switch (k) {
    case 0: {
      let a = n(12, 58)
      let b = n(11, 39)
      return [`Adding within 100`, `2.NBT`, `${a} + ${b} = ?`, `${a + b}`]
    }
    case 1: {
      let a = n(40, 99)
      let b = n(11, 38)
      return [`Subtracting within 100`, `2.NBT`, `${a} − ${b} = ?`, `${a - b}`]
    }
    case 2: {
      let step = pick([2, 5, 10, 100])
      let s = step * n(1, 8)
      return [`Skip counting`, `2.NBT`, `Count by ${step}s. What comes next: ${s}, ${s + step}, ${s + 2 * step}, ?`, `${s + 3 * step}`]
    }
    case 3: {
      let a = n(12, 40)
      let b = n(5, 30)
      return [`Word problems`, `2.OA`, `A shelf holds ${a} books. ${b} more are added. How many books are on the shelf now?`, `${a + b} books`]
    }
    case 4: {
      let d = n(1, 6)
      let nk = n(1, 3)
      let p = n(1, 4)
      return [`Counting coins`, `2.MD`, `How many cents are ${d} dime${d === 1 ? `` : `s`}, ${nk} nickel${nk === 1 ? `` : `s`} and ${p} ${p === 1 ? `penny` : `pennies`} worth together?`, `${d * 10 + nk * 5 + p} cents`]
    }
    default: {
      let h = n(1, 9)
      let t = n(1, 9)
      let o = n(1, 9)
      return [`Place value`, `2.NBT`, `Write ${h * 100} + ${t * 10} + ${o} as one number.`, `${h * 100 + t * 10 + o}`]
    }
    }
  }
  function grade3(k) {
    switch (k) {
    case 0: {
      let a = n(2, 9)
      let b = n(2, 9)
      return [`Multiplication facts`, `3.OA`, `${a} × ${b} = ?`, `${a * b}`]
    }
    case 1: {
      let b = n(2, 9)
      let q = n(2, 9)
      return [`Division facts`, `3.OA`, `${b * q} ÷ ${b} = ?`, `${q}`]
    }
    case 2: {
      let r = n(3, 8)
      let c = n(3, 9)
      return [`Equal groups`, `3.OA`, `A garden has ${r} rows with ${c} plants in each row. How many plants are there in all?`, `${r * c} plants`]
    }
    case 3: {
      let v = n(11, 989)
      if (v % 10 === 0) { v += 3 }
      return [`Rounding to the nearest 10`, `3.NBT`, `Round ${v} to the nearest 10.`, `${div(v + 5, 10) * 10}`]
    }
    case 4: {
      let a = n(120, 560)
      let b = n(110, 430)
      return [`Adding within 1000`, `3.NBT`, `${a} + ${b} = ?`, `${a + b}`]
    }
    case 5: {
      let l = n(3, 12)
      let w = n(2, 9)
      return [`Perimeter`, `3.MD`, `A rectangle is ${l} cm long and ${w} cm wide. What is its perimeter?`, `${2 * (l + w)} cm`]
    }
    case 6: {
      let l = n(3, 12)
      let w = n(2, 9)
      return [`Area`, `3.MD`, `A rectangle is ${l} cm long and ${w} cm wide. What is its area?`, `${l * w} square cm`]
    }
    default: {
      let d = pick([3, 4, 6, 8])
      let a = n(1, (d - 1))
      let b = n(1, (d - 1))
      if (b === a) { b = a === 1 ? 2 : a - 1 }
      return [`Comparing fractions`, `3.NF`, `Which is larger: ${a}/${d} or ${b}/${d}?`, `${max(a, b)}/${d}`]
    }
    }
  }
  function grade4(k) {
    switch (k) {
    case 0: {
      let a = n(12, 98)
      let b = n(3, 9)
      return [`Multiplying by one digit`, `4.NBT`, `${a} × ${b} = ?`, `${a * b}`]
    }
    case 1: {
      let a = n(11, 39)
      let b = n(11, 29)
      return [`Multiplying two-digit numbers`, `4.NBT`, `${a} × ${b} = ?`, `${a * b}`]
    }
    case 2: {
      let d = n(3, 9)
      let q = n(11, 48)
      let r = n(0, (d - 1))
      return [`Division with remainders`, `4.NBT`, `${d * q + r} ÷ ${d} = ? Give the quotient and any remainder.`, r === 0 ? `${q}, without a remainder` : `${q} remainder ${r}`]
    }
    case 3: {
      let den = pick([2, 3, 4, 5, 6])
      let num = n(1, (den - 1))
      let m = n(2, 5)
      return [`Equivalent fractions`, `4.NF`, `Fill in the missing number: ${num}/${den} = ?/${den * m}`, `${num * m}`]
    }
    case 4: {
      let den = pick([5, 6, 8, 10, 12])
      let a = n(1, (den - 2))
      let b = n(1, (den - 1 - a))
      let plain = `${a + b}/${den}`
      let simple = frac(a + b, den)
      return [`Adding fractions`, `4.NF`, `${a}/${den} + ${b}/${den} = ?`, simple === plain ? plain : `${plain}, which is ${simple}`]
    }
    default: {
      let v = n(1050, 9949)
      if (v % 100 === 0) { v += 37 }
      return [`Rounding to the nearest 100`, `4.NBT`, `Round ${v} to the nearest 100.`, `${div(v + 50, 100) * 100}`]
    }
    }
  }
  function grade5(k) {
    switch (k) {
    case 0: {
      let a = n(105, 989)
      let b = n(105, 989)
      return [`Adding decimals`, `5.NBT`, `${dec(a)} + ${dec(b)} = ?`, dec(a + b)]
    }
    case 1: {
      let a = n(12, 989)
      if (a % 100 === 0) { a += 7 }
      let p = pick([10, 100, 1000])
      return [`Multiplying by powers of ten`, `5.NBT`, `${dec(a)} × ${p} = ?`, dec(a * p)]
    }
    case 2: {
      let pair = pick([[2, 3], [2, 5], [3, 4], [4, 5], [2, 7], [3, 5]])
      let a = n(1, (pair[0] - 1))
      let b = n(1, (pair[1] - 1))
      return [`Adding fractions with unlike denominators`, `5.NF`, `${a}/${pair[0]} + ${b}/${pair[1]} = ?`, frac(a * pair[1] + b * pair[0], pair[0] * pair[1])]
    }
    case 3: {
      let l = n(2, 9)
      let w = n(2, 8)
      let h = n(2, 6)
      return [`Volume`, `5.MD`, `A box is ${l} cm long, ${w} cm wide and ${h} cm tall. What is its volume?`, `${l * w * h} cubic cm`]
    }
    case 4: {
      let a = n(112, 498)
      let b = n(12, 39)
      return [`Multi-digit multiplication`, `5.NBT`, `${a} × ${b} = ?`, `${a * b}`]
    }
    default: {
      let a = n(2, 12)
      let b = n(2, 9)
      let c = n(2, 9)
      return [`Order of operations`, `5.OA`, `${a} + ${b} × ${c} = ?`, `${a + b * c}`]
    }
    }
  }
  function grade6(k) {
    switch (k) {
    case 0: {
      let a = n(2, 5)
      let b = n(2, 9)
      if (b === a) { b += 1 }
      let m = n(2, 8)
      return [`Ratios`, `6.RP`, `The ratio of cats to dogs is ${a} to ${b}. If there are ${a * m} cats, how many dogs are there?`, `${b * m} dogs`]
    }
    case 1: {
      let p = pick([10, 20, 25, 50, 75])
      let v = 20 * n(1, 15)
      return [`Percent of a number`, `6.RP`, `What is ${p}% of ${v}?`, `${v * p / 100}`]
    }
    case 2: {
      let a = n(1, 5)
      let b = n((a + 1), 7)
      let c = n(1, 4)
      let d = n((c + 1), 6)
      return [`Dividing fractions`, `6.NS`, `${frac(a, b)} ÷ ${frac(c, d)} = ?`, frac(a * d, b * c)]
    }
    case 3: {
      let m = n(2, 9)
      let c = n(1, 12)
      let x = n(2, 9)
      return [`Evaluating expressions`, `6.EE`, `Find the value of ${m}x + ${c} when x = ${x}.`, `${m * x + c}`]
    }
    case 4: {
      let x = n(2, 30)
      if (coin()) {
        let a = n(3, 20)
        return [`One-step equations`, `6.EE`, `Solve: x + ${a} = ${x + a}`, `x = ${x}`]
      }
      let m = n(2, 9)
      return [`One-step equations`, `6.EE`, `Solve: ${m}x = ${m * x}`, `x = ${x}`]
    }
    case 5: {
      let b = 2 * n(2, 9)
      let h = n(3, 12)
      return [`Area of a triangle`, `6.G`, `A triangle has a base of ${b} cm and a height of ${h} cm. What is its area?`, `${b * h / 2} square cm`]
    }
    default: {
      let a = n(4, 20)
      let b = n(4, 20)
      let c = n(4, 20)
      let s = a + b + c
      let d = 4 * n(1, 5) - (s % 4)
      return [`Mean`, `6.SP`, `Find the mean of ${a}, ${b}, ${c} and ${d}.`, `${(s + d) / 4}`]
    }
    }
  }
  function grade7(k) {
    switch (k) {
    case 0: {
      let a = n(-15, 15)
      let b = n(-15, (-1))
      if (coin()) {
        return [`Adding and subtracting negative numbers`, `7.NS`, `${signed(a)} + (${signed(b)}) = ?`, signed(a + b)]
      }
      return [`Adding and subtracting negative numbers`, `7.NS`, `${signed(a)} − (${signed(b)}) = ?`, signed(a - b)]
    }
    case 1: {
      let a = n(-12, (-2))
      let b = n(-9, 9)
      if (b === 0) { b = 3 }
      return [`Multiplying negative numbers`, `7.NS`, `(${signed(a)}) × (${signed(b)}) = ?`, signed(a * b)]
    }
    case 2: {
      let unit = n(2, 9)
      let a = n(2, 6)
      let c = n(7, 12)
      return [`Unit rates`, `7.RP`, `${a} notebooks cost \$${unit * a}. At the same price each, what do ${c} notebooks cost?`, `\$${unit * c}`]
    }
    case 3: {
      let price = 20 * n(1, 10)
      let d = pick([10, 20, 25, 50])
      return [`Percent discounts`, `7.RP`, `A coat costs \$${price}. It is ${d}% off. What is the sale price?`, `\$${price - price * d / 100}`]
    }
    case 4: {
      let m = n(2, 9)
      let x = n(-6, 12)
      let b = n(1, 15)
      return [`Two-step equations`, `7.EE`, `Solve: ${m}x + ${b} = ${signed(m * x + b)}`, `x = ${signed(x)}`]
    }
    case 5: {
      let r = n(1, 6)
      let b = n(1, 6)
      return [`Probability`, `7.SP`, `A bag holds ${r} red marble${r === 1 ? `` : `s`} and ${b} blue marble${b === 1 ? `` : `s`}. One marble is picked without looking. What is the probability that it is red?`, frac(r, r + b)]
    }
    default: {
      if (coin()) {
        let a = n(20, 160)
        return [`Angle pairs`, `7.G`, `Two angles are supplementary. One measures ${a}°. What does the other measure?`, `${180 - a}°`]
      }
      let a = n(10, 80)
      return [`Angle pairs`, `7.G`, `Two angles are complementary. One measures ${a}°. What does the other measure?`, `${90 - a}°`]
    }
    }
  }
  function grade8(k) {
    switch (k) {
    case 0: {
      return bothSides(`8.EE`)
    }
    case 1: {
      let x1 = n(-5, 5)
      let y1 = n(-9, 9)
      let m = n(-4, 4)
      if (m === 0) { m = 2 }
      let dx = n(1, 5)
      return [`Slope`, `8.EE`, `What is the slope of the line through (${signed(x1)}, ${signed(y1)}) and (${signed(x1 + dx)}, ${signed(y1 + m * dx)})?`, signed(m)]
    }
    case 2: {
      let base = pick([2, 3, 5, 10])
      let a = n(2, 7)
      let b = n(2, 7)
      return [`Laws of exponents`, `8.EE`, `Write ${base}^${a} × ${base}^${b} as a single power of ${base}.`, `${base}^${a + b}`]
    }
    case 3: {
      let r = n(2, 15)
      return [`Square roots`, `8.EE`, `What is the square root of ${r * r}?`, `${r}`]
    }
    case 4: {
      let t = pick(triples)
      let s = n(1, 4)
      return [`Pythagorean theorem`, `8.G`, `A right triangle has legs of ${t[0] * s} cm and ${t[1] * s} cm. How long is the hypotenuse?`, `${t[2] * s} cm`]
    }
    case 5: {
      let m = n(-6, 6)
      if (m === 0) { m = 4 }
      let b = n(-10, 10)
      let x = n(-5, 8)
      return [`Functions`, `8.F`, `If y = ${lead(m, `x`)}${plus(b)}, what is y when x = ${signed(x)}?`, `y = ${signed(m * x + b)}`]
    }
    default: {
      let d = n(11, 99)
      if (d % 10 === 0) { d += 3 }
      let e = n(2, 6)
      let value = d
      for (let i = 1; i < e; i++) { value *= 10 }
      return [`Scientific notation`, `8.EE`, `Write ${div(d, 10)}.${d % 10} × 10^${e} as an ordinary number.`, `${value}`]
    }
    }
  }
  function algebra(k) {
    switch (k) {
    case 0: {
      return bothSides(`A-REI`)
    }
    case 1: {
      let x = n(-5, 9)
      let y = n(-5, 9)
      return [`Systems of equations`, `A-REI`, `Solve the system: x + y = ${signed(x + y)} and x − y = ${signed(x - y)}`, `x = ${signed(x)}, y = ${signed(y)}`]
    }
    case 2: {
      let p = n(1, 9)
      let q = n(1, 9)
      return [`Factoring quadratics`, `A-SSE`, `Factor: x²${plus(p + q, `x`)}${plus(p * q)}`, `(x + ${p})(x + ${q})`]
    }
    case 3: {
      let a = n(1, 4)
      let b = n(-6, 6)
      let c = n(-9, 9)
      let x = n(-4, 5)
      return [`Evaluating functions`, `F-IF`, `If f(x) = ${lead(a, `x²`)}${plus(b, `x`)}${plus(c)}, find f(${signed(x)}).`, `${signed(a * x * x + b * x + c)}`]
    }
    case 4: {
      let m = n(-4, 4)
      if (m === 0) { m = 3 }
      let b = n(-9, 9)
      let x1 = n(-3, 3)
      let x2 = x1 + n(1, 4)
      return [`Writing the equation of a line`, `F-LE`, `Write the equation of the line through (${signed(x1)}, ${signed(m * x1 + b)}) and (${signed(x2)}, ${signed(m * x2 + b)}) in the form y = mx + b.`, `y = ${lead(m, `x`)}${plus(b)}`]
    }
    case 5: {
      let a = n(2, 6)
      let b = n(2, 5)
      return [`Power of a power`, `A-SSE`, `Simplify: (x^${a})^${b}`, `x^${a * b}`]
    }
    case 6: {
      let r = n(2, 13)
      return [`Solving x² = a number`, `A-REI`, `Solve: x² = ${r * r}`, `x = ${r} or x = −${r}`]
    }
    default: {
      let first = n(-5, 12)
      let d = n(2, 9)
      let term = n(8, 25)
      return [`Arithmetic sequences`, `F-BF`, `An arithmetic sequence starts at ${signed(first)} and goes up by ${d} each time. What is term number ${term}?`, `${signed(first + (term - 1) * d)}`]
    }
    }
  }
  function geometry(k) {
    switch (k) {
    case 0: {
      let a = n(25, 95)
      let b = n(20, (150 - a))
      return [`Angles in a triangle`, `G-CO`, `Two angles of a triangle measure ${a}° and ${b}°. What is the third angle?`, `${180 - a - b}°`]
    }
    case 1: {
      let sides = n(4, 10)
      return [`Angles in a polygon`, `G-CO`, `What is the sum of the interior angles of a polygon with ${sides} sides?`, `${(sides - 2) * 180}°`]
    }
    case 2: {
      let a = n(3, 9)
      let b = n(4, 12)
      if (b === a) { b += 1 }
      let m = n(2, 5)
      return [`Similar triangles`, `G-SRT`, `Two triangles are similar. Sides of ${a} cm and ${b} cm in the small triangle match sides of ${a * m} cm and ? cm in the large one. Find the missing side.`, `${b * m} cm`]
    }
    case 3: {
      let t = pick(triples)
      let s = n(1, 4)
      return [`Pythagorean theorem`, `G-SRT`, `A right triangle has a hypotenuse of ${t[2] * s} cm and one leg of ${t[0] * s} cm. How long is the other leg?`, `${t[1] * s} cm`]
    }
    case 4: {
      let t = pick(triples)
      let s = n(1, 3)
      let x1 = n(-6, 6)
      let y1 = n(-6, 6)
      return [`Distance between two points`, `G-GPE`, `How far apart are the points (${signed(x1)}, ${signed(y1)}) and (${signed(x1 + t[0] * s)}, ${signed(y1 + t[1] * s)})?`, `${t[2] * s} units`]
    }
    case 5: {
      let x1 = n(-9, 9)
      let y1 = n(-9, 9)
      let a = n(1, 6)
      let b = n(-6, 6)
      return [`Midpoint`, `G-GPE`, `What is the midpoint of the segment from (${signed(x1)}, ${signed(y1)}) to (${signed(x1 + 2 * a)}, ${signed(y1 + 2 * b)})?`, `(${signed(x1 + a)}, ${signed(y1 + b)})`]
    }
    case 6: {
      let r = n(2, 12)
      if (coin()) {
        return [`Circumference of a circle`, `G-C`, `A circle has a radius of ${r} cm. What is its circumference? Leave π in your answer.`, `${2 * r}π cm`]
      }
      return [`Area of a circle`, `G-GMD`, `A circle has a radius of ${r} cm. What is its area? Leave π in your answer.`, `${r * r}π square cm`]
    }
    case 7: {
      let r = n(2, 6)
      let h = n(3, 10)
      return [`Volume of a cylinder`, `G-GMD`, `A cylinder has a radius of ${r} cm and a height of ${h} cm. What is its volume? Leave π in your answer.`, `${r * r * h}π cubic cm`]
    }
    default: {
      return twoReds(`S-CP`)
    }
    }
  }
  function algebra2(k) {
    switch (k) {
    case 0: {
      let a = n(-9, 9)
      let b = nonZero(-9, 9)
      let c = n(-9, 9)
      let d = nonZero(-9, 9)
      return [`Adding complex numbers`, `N-CN`, `(${complex(a, b)}) + (${complex(c, d)}) = ?`, complex(a + c, b + d)]
    }
    case 1: {
      let a = nonZero(-5, 5)
      let b = nonZero(-5, 5)
      let c = nonZero(-5, 5)
      let d = nonZero(-5, 5)
      return [`Multiplying complex numbers`, `N-CN`, `Multiply: (${complex(a, b)})(${complex(c, d)})`, complex(a * c - b * d, a * d + b * c)]
    }
    case 2: {
      let e = n(2, 40)
      return [`Powers of i`, `N-CN`, `Simplify: i^${e}`, [`1`, `i`, `−1`, `−i`][e % 4]]
    }
    case 3: {
      let b = n(-6, 6)
      let c = n(-9, 9)
      let r = n(1, 5)
      return [`Remainder theorem`, `A-APR`, `What is the remainder when x²${plus(b, `x`)}${plus(c)} is divided by x − ${r}?`, signed(r * r + b * r + c)]
    }
    case 4: {
      let p = n(1, 9)
      let q = n(1, 9)
      return [`Zeros of a polynomial`, `A-APR`, `What are the zeros of f(x) = (x − ${p})(x + ${q})?`, `x = ${p} and x = −${q}`]
    }
    case 5: {
      let m = n(2, 9)
      let b = nonZero(-9, 9)
      return [`Inverse functions`, `F-BF`, `Find the inverse of f(x) = ${m}x${plus(b)}.`, `f⁻¹(x) = (x${plus(-b)})/${m}`]
    }
    case 6: {
      let deg = pick([30, 45, 60, 90, 120, 135, 150, 180, 270, 360])
      return [`Degrees and radians`, `F-TF`, `Convert ${deg}° to radians. Leave π in your answer.`, piTimes(deg, 180)]
    }
    default: {
      let m = n(50, 80)
      let s = n(2, 9)
      let z = n(1, 3)
      return [`Standard deviation`, `S-ID`, `Test scores have a mean of ${m} and a standard deviation of ${s}. How many standard deviations above the mean is a score of ${m + z * s}?`, `${z}`]
    }
    }
  }
  function precalculus(k) {
    switch (k) {
    case 0: {
      let a = n(-9, 9)
      let b = n(-9, 9)
      let c = n(-9, 9)
      let d = n(-9, 9)
      return [`Adding vectors`, `N-VM`, `⟨${signed(a)}, ${signed(b)}⟩ + ⟨${signed(c)}, ${signed(d)}⟩ = ?`, `⟨${signed(a + c)}, ${signed(b + d)}⟩`]
    }
    case 1: {
      let t = pick(triples)
      let s = n(1, 4)
      return [`Magnitude of a vector`, `N-VM`, `What is the magnitude of the vector ⟨${t[0] * s}, ${t[1] * s}⟩?`, `${t[2] * s}`]
    }
    case 2: {
      let m = n(2, 6)
      let a = n(-9, 9)
      let b = n(-9, 9)
      return [`Multiplying a vector by a number`, `N-VM`, `${m}⟨${signed(a)}, ${signed(b)}⟩ = ?`, `⟨${signed(m * a)}, ${signed(m * b)}⟩`]
    }
    case 3: {
      let a = n(-6, 6)
      let b = n(-6, 6)
      let c = n(-6, 6)
      let d = n(-6, 6)
      return [`Determinants`, `N-VM`, `Find the determinant of the 2 × 2 matrix with rows (${signed(a)}, ${signed(b)}) and (${signed(c)}, ${signed(d)}).`, signed(a * d - b * c)]
    }
    case 4: {
      let t = pick(triples)
      let s = n(1, 3)
      let sign = coin() ? 1 : -1
      return [`Modulus of a complex number`, `N-CN`, `What is the modulus (absolute value) of ${complex(t[0] * s, sign * t[1] * s)}?`, `${t[2] * s}`]
    }
    case 5: {
      let a = n(-9, 9)
      let b = nonZero(-9, 9)
      return [`Complex conjugates`, `N-CN`, `What is the complex conjugate of ${complex(a, b)}?`, complex(a, -b)]
    }
    case 6: {
      let fact = pick([[`sin 30°`, `1/2`], [`cos 60°`, `1/2`], [`sin 90°`, `1`], [`cos 0°`, `1`], [`cos 90°`, `0`], [`sin 0°`, `0`], [`tan 45°`, `1`], [`cos 180°`, `−1`], [`sin 270°`, `−1`], [`sin 150°`, `1/2`], [`cos 120°`, `−1/2`], [`tan 0°`, `0`]])
      return [`Exact trigonometric values`, `F-TF`, `What is the exact value of ${fact[0]}?`, fact[1]]
    }
    case 7: {
      let a = 4 * n(1, 6)
      let b = 4 * n(0, 3)
      let wins = n(1, 3)
      return [`Expected value`, `S-MD`, `A spinner has 4 equal sections. ${wins} of them pay \$${a} and the rest pay \$${b}. What is the expected payout of one spin?`, `\$${(wins * a + (4 - wins) * b) / 4}`]
    }
    default: {
      return twoReds(`S-CP`)
    }
    }
  }
  const level = id => id === 'k' ? 0 : Math.min(Math.max(+id || 0, 0), 12);
  window.BowerTest = (id, count = 10) => {
    const lv = level(id), kinds = kindCount(lv), order = [...Array(kinds).keys()];
    for (let i = kinds - 1; i > 0; i--) { const j = n(0, i); [order[i], order[j]] = [order[j], order[i]]; }
    return Array.from({ length: count }, (_, i) => { const [skill, code, prompt, answer] = draft(lv, order[i % kinds]); return { skill, code, prompt, answer }; });
  };
  window.BowerTest.level = level;
})();
