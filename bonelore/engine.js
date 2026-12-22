/* BoneLore step-by-step engine. Runs entirely in the browser with math.js; nothing is sent anywhere. */
(function (root) {
  'use strict';
  const M = root.math || (typeof require !== 'undefined' ? require('./lib/math.js') : null);
  const CONSTS = new Set(['pi', 'e', 'i', 'E', 'PI', 'Infinity', 'NaN', 'true', 'false', 'phi', 'tau']);

  /* ---------- small helpers ---------- */
  const EPS = 1e-9;
  const near = (a, b, tol = 1e-7) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
  const lcm = (a, b) => (a && b ? Math.abs(a * b) / gcd(a, b) : 0);
  const isInt = (x) => Math.abs(x - Math.round(x)) < 1e-9;

  // Turn a float into a fraction {n,d} when it is a "nice" rational, else null.
  function toFrac(x, maxDen = 10000) {
    if (!isFinite(x)) return null;
    if (isInt(x)) return { n: Math.round(x), d: 1 };
    let h1 = 1, h0 = 0, k1 = 0, k0 = 1, b = x;
    for (let i = 0; i < 30; i++) {
      const a = Math.floor(b);
      [h1, h0] = [a * h1 + h0, h1];
      [k1, k0] = [a * k1 + k0, k1];
      if (k1 > maxDen) return null;
      if (Math.abs(x - h1 / k1) < 1e-10 * Math.max(1, Math.abs(x))) return { n: h1, d: k1 };
      b = 1 / (b - a);
      if (!isFinite(b)) break;
    }
    return null;
  }
  // Number → TeX, exact fraction when possible.
  function nt(x, opts = {}) {
    if (typeof x !== 'number') return String(x);
    if (Math.abs(x) < 1e-12) x = 0;
    const f = toFrac(x);
    if (f) {
      if (f.d === 1) return String(f.n);
      const s = f.n < 0 ? '-' : '';
      return `${s}\\frac{${Math.abs(f.n)}}{${f.d}}`;
    }
    return fmtDec(x);
  }
  // Plain-text version of nt (for inputs and answers people type)
  function ns(x) {
    if (Math.abs(x) < 1e-12) x = 0;
    const f = toFrac(x);
    if (f) return f.d === 1 ? String(f.n) : `${f.n}/${f.d}`;
    return fmtDec(x);
  }
  function fmtDec(x) {
    if (!isFinite(x)) return x > 0 ? '\\infty' : (x < 0 ? '-\\infty' : '\\text{undefined}');
    const r = Number(x.toPrecision(8));
    return String(r).replace(/e\+?(-?\d+)/, '\\times 10^{$1}');
  }
  // Coefficient·var term in TeX: 1x → x, -1x → -x
  function term(c, v, first) {
    if (Math.abs(c) < 1e-12) return '';
    const sign = c < 0 ? '-' : (first ? '' : '+');
    const a = Math.abs(c);
    let coef = v && near(a, 1) ? '' : nt(a);
    return `${sign}${coef}${v || ''}`;
  }
  function polyTex(coeffs, v) { // coeffs[k] is the x^k coefficient
    let s = '', first = true;
    for (let k = coeffs.length - 1; k >= 0; k--) {
      const c = coeffs[k];
      if (Math.abs(c) < 1e-12) continue;
      const vv = k === 0 ? '' : (k === 1 ? v : `${v}^{${k}}`);
      s += term(c, vv, first); first = false;
    }
    return s || '0';
  }
  function linTex(a, v, b) { return polyTex([b, a], v); }

  function normalize(s) {
    return String(s)
      .replace(/[×·∙]/g, '*').replace(/÷/g, '/').replace(/[−–—]/g, '-')
      .replace(/²/g, '^2').replace(/³/g, '^3').replace(/√/g, 'sqrt').replace(/π/g, 'pi')
      .replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/\bln\(/g, 'log(')
      .replace(/(\d),(\d{3})(?!\d)/g, '$1$2') // 1,000 → 1000
      .trim();
  }
  const hasSym = (n) => { let f = false; n.traverse((k) => { if (k.isSymbolNode && !(k.name === 'pi' || k.name === 'e')) f = true; }); return f; };
  function texHandler(root) {
    return function (n, o) {
      if (n.isConstantNode) {
        const v = n.value;
        if (v && typeof v === 'object' && v.d !== undefined) { // Fraction
          const num = Number(v.s) * Number(v.n), den = Number(v.d);
          const t = den === 1 ? String(num) : `${num < 0 ? '-' : ''}\\frac{${Math.abs(num)}}{${den}}`;
          return num < 0 && n !== root ? `\\left(${t}\\right)` : t;
        }
        if (typeof v === 'number') { const t = fmtDec(v); return v < 0 && n !== root ? `\\left(${t}\\right)` : t; }
      }
      if (n.isOperatorNode && n.fn === 'multiply' && n.implicit) {
        const [a, b] = n.args;
        const sep = (!hasSym(a) && !hasSym(b.isParenthesisNode ? b.content : b)) || (b.isConstantNode) ? '\\cdot ' : '';
        const wrap = (k, first) => { let q = k; while (q.isParenthesisNode) q = q.content; const needs = q.isOperatorNode && (q.fn === 'add' || q.fn === 'subtract' || (q.fn === 'unaryMinus' && !first)); return needs ? `\\left(${q.toTex(o)}\\right)` : k.toTex(o); };
        return wrap(a, true) + sep + wrap(b, false);
      }
      if (n.isSymbolNode && n.name.length === 1 && !CONSTS.has(n.name)) return `{${n.name}}`;
    };
  }
  function tex(node) {
    try { const n = typeof node === 'string' ? M.parse(node) : node; return n.toTex({ parenthesis: 'auto', implicit: 'show', handler: texHandler(n) }); }
    catch (e) { return String(node); }
  }
  function texP(n) { const q = stripParen(n); return q.isOperatorNode && (q.fn === 'add' || q.fn === 'subtract' || q.fn === 'unaryMinus') ? `\\left(${tex(q)}\\right)` : tex(q); }
  // Make "12*x^3" print as 12x^3
  function pretty(node) {
    return node.transform((n) => {
      if (n.isOperatorNode && n.fn === 'multiply' && !n.implicit && n.args.length === 2) {
        const [a, b] = n.args;
        if (a.isConstantNode && hasSym(b) && !(b.isConstantNode)) return new M.OperatorNode('*', 'multiply', [a, b], true);
      }
      return n;
    });
  }
  function varsOf(node) {
    const s = new Set();
    node.traverse((n, path, parent) => {
      if (n.isSymbolNode && !CONSTS.has(n.name) && !(parent && parent.isFunctionNode && parent.fn === n)) s.add(n.name);
    });
    return [...s];
  }
  function f1(node, v) { const c = node.compile(); return (x) => { const sc = {}; sc[v] = x; const r = c.evaluate(sc); return typeof r === 'number' ? r : (r && r.re !== undefined && Math.abs(r.im) < 1e-12 ? r.re : NaN); }; }

  // Polynomial coefficients by interpolation, verified at random points. Returns null if not a polynomial of degree ≤ maxDeg.
  function polyCoeffs(node, v, maxDeg = 6) {
    const f = f1(node, v);
    for (let deg = 0; deg <= maxDeg; deg++) {
      const xs = Array.from({ length: deg + 1 }, (_, i) => 0.29 + 1.13 * i - 0.5 * deg);
      const ys = xs.map(f);
      if (ys.some((y) => !isFinite(y))) return null;
      // solve Vandermonde
      const A = xs.map((x) => Array.from({ length: deg + 1 }, (_, k) => Math.pow(x, k)));
      let c;
      try { c = M.lusolve(A, ys).map((r) => r[0]); } catch (e) { return null; }
      c = c.map((x) => (toFrac(x, 1000) ? (toFrac(x, 1000).n / toFrac(x, 1000).d) : x));
      const ok = [0.37, -1.91, 2.73, 5.13, -3.3].every((x) => {
        const p = c.reduce((s, ck, k) => s + ck * Math.pow(x, k), 0);
        return near(p, f(x), 1e-6);
      });
      if (ok) { while (c.length > 1 && Math.abs(c[c.length - 1]) < 1e-12) c.pop(); return c; }
    }
    return null;
  }
  const hasDenominatorVar = (node, v) => {
    let found = false;
    node.traverse((n) => { if (n.isOperatorNode && n.op === '/' && varsOf(n.args[1]).includes(v)) found = true; });
    return found;
  };

  /* ---------- result builder ---------- */
  function R(kind, topic, input) { return { kind, topic, input, steps: [], answer: null, answerText: null, note: null }; }
  function step(r, title, t, note) { r.steps.push({ title, tex: t, note: note || '' }); }

  /* ---------- arithmetic (order of operations) ---------- */
  function fracVal(node) { // exact value as math.fraction or null
    if (!node.isConstantNode) return null;
    const v = node.value;
    if (v && typeof v === 'object' && v.d !== undefined) return v;
    if (typeof v === 'number' && isFinite(v) && toFrac(v, 100000)) { const f = toFrac(v, 100000); return M.fraction(f.n, f.d); }
    return null;
  }
  function atomFrom(val) { // number or Fraction → ConstantNode
    if (typeof val === 'number') { const f = toFrac(val, 10000); if (f && f.d !== 1 && Math.abs(val) < 1e9 && String(val).length > 8) return new M.ConstantNode(M.fraction(f.n, f.d)); return new M.ConstantNode(f && f.d === 1 ? f.n : Number(val.toPrecision(12))); }
    if (Number(val.d) === 1) return new M.ConstantNode(Number(val.s) * Number(val.n));
    return new M.ConstantNode(val);
  }
  function isAtomic(n) { return n.isConstantNode && (typeof n.value === 'number' || (n.value && n.value.d !== undefined)); }
  function numVal(n) { const v = n.value; return typeof v === 'number' ? v : Number(v.s) * Number(v.n) / Number(v.d); }
  const OPNAME = { add: 'Add', subtract: 'Subtract', multiply: 'Multiply', divide: 'Divide', pow: 'Exponent', unaryMinus: 'Negate', mod: 'Remainder' };

  function arithmetic(input, node) {
    const r = R('arithmetic', 'order-of-operations', input);
    step(r, 'Start', tex(node), 'Order of operations: Parentheses, Exponents, Multiplication and Division (left to right), Addition and Subtraction (left to right).');
    let cur = node, guard = 0;
    while (!isAtomic(stripParen(cur)) && guard++ < 40) {
      let target = null, inParen = false;
      // post-order: first node whose args are all atomic
      const visit = (n, parenDepth) => {
        if (target) return;
        if (isAtomic(n)) return;
        if (n.isParenthesisNode) return visit(n.content, parenDepth + 1);
        const kids = n.args || [];
        kids.forEach((k) => visit(k, parenDepth));
        if (!target && (n.isOperatorNode || n.isFunctionNode) && kids.length && kids.every((k) => isAtomic(stripParen(k)))) { target = n; inParen = parenDepth > 0; }
      };
      // Left-to-right for same precedence: math.js already nests a-b+c as (a-b)+c, so post-order is correct.
      visit(cur, 0);
      if (!target) break;
      const args = target.args.map(stripParen);
      let val = null, exact = args.every((a) => fracVal(a));
      try {
        if (exact && target.isOperatorNode && ['add', 'subtract', 'multiply', 'divide', 'unaryMinus'].includes(target.fn)) {
          const fs = args.map(fracVal);
          if (target.fn === 'divide' && Number(fs[1].n) === 0) throw new Error('Division by zero');
          val = target.fn === 'unaryMinus' ? M.unaryMinus(fs[0]) : M[target.fn](fs[0], fs[1]);
        } else if (exact && target.fn === 'pow' && isInt(numVal(args[1])) && Math.abs(numVal(args[1])) <= 30) {
          val = M.pow(fracVal(args[0]), M.fraction(Math.round(numVal(args[1]))));
        } else {
          val = target.compile().evaluate();
          if (typeof val !== 'number') val = M.number(val);
        }
      } catch (e) { r.note = e.message; break; }
      if (typeof val === 'number' && !isFinite(val)) { r.note = 'This expression is undefined (for example, division by zero).'; break; }
      const quiet = (target.fn === 'unaryMinus' && args[0].isConstantNode) || (target.fn === 'divide' && args.every((a) => a.isConstantNode && isInt(numVal(a))) && !(isInt(numVal(args[0]) / numVal(args[1]))) && gcd(numVal(args[0]), numVal(args[1])) === 1);
      const name = target.isFunctionNode ? (target.fn.name === 'sqrt' ? 'Square root' : `Evaluate ${target.fn.name}`) : (OPNAME[target.fn] || 'Evaluate');
      const label = (inParen && target.isOperatorNode ? 'Inside parentheses: ' : '') + name.toLowerCase().replace(/^./, (c) => c.toUpperCase());
      const repl = atomFrom(val);
      const piece = `${tex(target)} = ${tex(repl)}`;
      const before = tex(cur);
      cur = cur.transform((n) => (n === target ? repl : n));
      cur = cur.transform((n) => (n.isParenthesisNode && isAtomic(n.content) ? n.content : n));
      if (!quiet && tex(cur) !== before) step(r, label, tex(cur), `\\(${piece}\\)`); // notes draw math only inside \( \)
    }
    const fin = stripParen(cur);
    if (isAtomic(fin)) {
      const v = numVal(fin);
      r.answer = tex(fin); r.answerText = ns(v);
      if (fin.value && fin.value.d !== undefined && Number(fin.value.n) > Number(fin.value.d)) { const w = Math.trunc(v), rem = Math.abs(v - w); r.answer += ` = ${w}\\tfrac{${Math.round(rem * Number(fin.value.d))}}{${Number(fin.value.d)}}`; }
      if (!isInt(v) && toFrac(v)) r.answer += ` \\approx ${fmtDec(v)}`;
      r.value = v;
    }
    r.check = { type: 'value', value: r.value };
    return r;
  }
  function stripParen(n) { return n.isParenthesisNode ? stripParen(n.content) : n; }

  /* ---------- simplify / expand / factor ---------- */
  function simplifyExpr(input, node, mode) {
    const r = R('simplify', 'polynomials', input);
    const vars = varsOf(node);
    step(r, 'Start', tex(node));
    let expanded = null;
    try { expanded = M.rationalize(node); } catch (e) { expanded = null; }
    if (vars.length === 1) {
      const v = vars[0];
      const c = hasDenominatorVar(node, v) ? null : polyCoeffs(node, v);
      if (c) {
        const before = tex(node), after = polyTex(c, v);
        if (/\(/.test(node.toString())) step(r, 'Distribute (expand the parentheses) and combine like terms', after, 'Multiply every term inside each set of parentheses, add terms with the same power of ' + v + ', and write powers from highest to lowest.');
        else step(r, 'Combine like terms', after, 'Add the coefficients of terms with the same power of ' + v + '.');
        r.answer = after; r.answerText = polyText(c, v);
        r.topic = mode === 'factor' ? 'factoring' : 'polynomials';
        if (mode === 'factor' || c.length === 3) {
          const fac = factorQuadratic(c, v);
          if (fac && mode === 'factor') { step(r, 'Factor', fac.tex, fac.note); r.answer = fac.tex; r.topic = 'factoring'; r.answerText = fac.tex.replace(/\\frac\{(\d+)\}\{(\d+)\}/g, '($1/$2)'); }
          else if (fac && mode !== 'expand' && !/\(/.test(node.toString())) { step(r, 'Factored form (optional)', fac.tex, fac.note); }
          else if (mode === 'factor') r.note = 'This polynomial does not factor over the rational numbers.';
        }
        if (c.length >= 2 && c.every(isInt)) {
          const g = c.reduce((a, b) => gcd(a, Math.round(b)), 0);
          if (g > 1 && c.length !== 3 && mode === 'factor') { const t = `${g}\\left(${polyTex(c.map((x) => x / g), v)}\\right)`; step(r, 'Factor out the greatest common factor', t); r.answer = t; }
        }
        r.check = { type: 'equiv', expr: node.toString(), vars };
        r.similar = { gen: mode === 'factor' ? 'factor' : 'expand' };
        return r;
      }
    }
    let s;
    try { s = M.simplify(node); } catch (e) { s = node; }
    if (expanded && expanded.toString() !== s.toString() && expanded.toString().length < s.toString().length * 1.5) step(r, 'Expand and combine', tex(expanded));
    step(r, 'Simplify', tex(s), 'Combine like terms and cancel common factors.');
    r.answer = tex(s); r.answerText = s.toString();
    r.check = { type: 'equiv', expr: node.toString(), vars };
    r.topic = vars.length ? 'polynomials' : 'order-of-operations';
    return r;
  }
  function polyText(c, v) {
    const parts = [];
    for (let k = c.length - 1; k >= 0; k--) {
      if (Math.abs(c[k]) < 1e-12) continue;
      const vv = k === 0 ? '' : k === 1 ? v : `${v}^${k}`;
      const a = Math.abs(c[k]);
      const coef = vv && near(a, 1) ? '' : ns(a) + (vv && !isInt(a) ? '*' : '');
      parts.push((c[k] < 0 ? '-' : (parts.length ? '+' : '')) + coef + vv);
    }
    return parts.join(' ').replace(/ \+/g, ' + ').replace(/ -/g, ' - ') || '0';
  }
  // ax^2+bx+c with rational roots → factored TeX
  function factorQuadratic(c, v) {
    if (c.length !== 3) return null;
    let [C, B, A] = c;
    if (![A, B, C].every((x) => toFrac(x))) return null;
    const D = B * B - 4 * A * C;
    if (D < 0) return null;
    const sd = Math.sqrt(D);
    if (!toFrac(sd) || !isInt(sd * 1e6) && !toFrac(sd)) return null;
    if (!near(Math.round(sd) ** 2, D) && !toFrac(sd)) return null;
    if (!toFrac(sd)) return null;
    const r1 = (-B + sd) / (2 * A), r2 = (-B - sd) / (2 * A);
    const f1 = toFrac(r1), f2 = toFrac(r2);
    if (!f1 || !f2) return null;
    // a(x - r1)(x - r2) = k(d1 x - n1)(d2 x - n2)
    const k = A / (f1.d * f2.d);
    const fac = (f) => `(${f.d === 1 ? '' : f.d}${v}${f.n === 0 ? '' : (f.n > 0 ? '-' : '+') + Math.abs(f.n)})`;
    let pre = near(k, 1) ? '' : near(k, -1) ? '-' : nt(k);
    let t;
    if (f1.n === f2.n && f1.d === f2.d) t = `${pre}${fac(f1)}^{2}`;
    else t = `${pre}${f1.n === 0 ? v : fac(f1)}${f2.n === 0 ? v : fac(f2)}`;
    let note = '';
    if (near(A, 1) && isInt(B) && isInt(C)) note = `Find two numbers that multiply to ${nt(C)} and add to ${nt(B)}: ${nt(-r1)} and ${nt(-r2)}.`;
    else if (isInt(A) && isInt(B) && isInt(C)) note = `AC method: find two numbers that multiply to a·c = ${nt(A * C)} and add to b = ${nt(B)}, then factor by grouping.`;
    return { tex: t, note, roots: [r1, r2] };
  }

  /* ---------- equations ---------- */
  function splitEq(s) {
    const m = s.match(/^(.*?)(<=|>=|=|<|>)(.*)$/);
    if (!m) return null;
    return { lhs: m[1].trim(), op: m[2], rhs: m[3].trim() };
  }
  const OPTEX = { '=': '=', '<': '<', '>': '>', '<=': '\\le', '>=': '\\ge' };
  const FLIP = { '<': '>', '>': '<', '<=': '>=', '>=': '<=', '=': '=' };

  function solveEquation(input, eq) {
    const L = M.parse(eq.lhs), Rn = M.parse(eq.rhs);
    const vars = [...new Set([...varsOf(L), ...varsOf(Rn)])];
    if (vars.length === 0) {
      const r = R('check', 'order-of-operations', input);
      const a = L.evaluate(), b = Rn.evaluate();
      const ok = { '=': near(a, b), '<': a < b, '>': a > b, '<=': a <= b + EPS, '>=': a >= b - EPS }[eq.op];
      step(r, 'Evaluate each side', `${nt(a)} ${OPTEX[eq.op]} ${nt(b)}`);
      r.answer = ok ? '\\text{True}' : '\\text{False}';
      return r;
    }
    if (vars.length > 1 || (eq.want && vars[0] !== undefined && eq.want !== vars[0])) {
      const r = R('formula', 'literal-equations', input);
      return solveForVar(r, L, Rn, vars, eq, eq.want);
    }
    const v = vars[0];
    const diff = new M.OperatorNode('-', 'subtract', [new M.ParenthesisNode(L), new M.ParenthesisNode(Rn)]);
    const denom = hasDenominatorVar(L, v) || hasDenominatorVar(Rn, v);
    const cL = denom ? null : polyCoeffs(L, v), cR = denom ? null : polyCoeffs(Rn, v);
    const startTex = `${tex(L)} ${OPTEX[eq.op]} ${tex(Rn)}`;
    if (cL && cR) {
      const deg = Math.max(cL.length, cR.length) - 1;
      if (deg <= 1) return linear(input, eq, L, Rn, v, cL, cR, startTex);
      if (eq.op !== '=') return numericSolve(input, diff, v, startTex, eq);
      const c = Array.from({ length: deg + 1 }, (_, k) => (cL[k] || 0) - (cR[k] || 0));
      if (deg === 2) return quadratic(input, c, v, startTex);
      return polynomial(input, c, v, startTex);
    }
    if (eq.op === '=') {
      const ex = exponential(input, L, Rn, v, startTex);
      if (ex) return ex;
      if (denom) { const ra = rational(input, L, Rn, v, startTex); if (ra) return ra; }
    }
    return numericSolve(input, diff, v, startTex, eq);
  }

  function linear(input, eq, L, Rn, v, cL, cR, startTex) {
    const ineq = eq.op !== '=';
    const r = R(ineq ? 'inequality' : 'linear', ineq ? 'linear-inequalities' : 'linear-equations', input);
    let [b1, a1] = [cL[0] || 0, cL[1] || 0], [b2, a2] = [cR[0] || 0, cR[1] || 0];
    let op = eq.op;
    step(r, 'Start', startTex, ineq ? 'Solve an inequality like an equation. The one difference: multiplying or dividing by a negative number flips the inequality sign.' : 'Goal: get ' + v + ' by itself on one side. Whatever you do to one side, do to the other.');
    const simplified = `${linTex(a1, v, b1)} ${OPTEX[op]} ${linTex(a2, v, b2)}`;
    const sq = (t) => t.replace(/\s|\\left|\\right|\\cdot|[{}~]/g, '');
    if (sq(simplified) !== sq(startTex)) step(r, 'Simplify each side', simplified, 'Distribute any parentheses and combine like terms on each side.');
    const dens = [a1, b1, a2, b2].map((x) => (toFrac(x) ? toFrac(x).d : 1));
    const L_ = dens.reduce(lcm, 1);
    if (L_ > 1 && L_ < 1000) {
      [a1, b1, a2, b2] = [a1, b1, a2, b2].map((x) => x * L_);
      step(r, `Clear the fractions: multiply both sides by ${L_}`, `${linTex(a1, v, b1)} ${OPTEX[op]} ${linTex(a2, v, b2)}`, `${L_} is the least common denominator.`);
    }
    if (Math.abs(a2) > EPS) {
      step(r, `${a2 > 0 ? 'Subtract' : 'Add'} ${term(Math.abs(a2), v, true)} ${a2 > 0 ? 'from' : 'to'} both sides`, `${linTex(a1 - a2, v, b1)} ${OPTEX[op]} ${nt(b2)}`, `This moves the ${v} terms to the left side.`);
      a1 -= a2; a2 = 0;
    }
    if (Math.abs(b1) > EPS) {
      step(r, `${b1 > 0 ? 'Subtract' : 'Add'} ${nt(Math.abs(b1))} ${b1 > 0 ? 'from' : 'to'} both sides`, `${linTex(a1, v, 0)} ${OPTEX[op]} ${nt(b2 - b1)}`, 'This moves the constant numbers to the right side.');
      b2 -= b1; b1 = 0;
    }
    if (Math.abs(a1) < EPS) {
      const ok = { '=': Math.abs(b2) < EPS, '<': 0 < b2, '>': 0 > b2, '<=': 0 <= b2, '>=': 0 >= b2 }[op];
      step(r, `The ${v} terms cancel`, `0 ${OPTEX[op]} ${nt(b2)}`, ok ? 'This is always true, so every real number is a solution.' : 'This is never true, so it does not have a solution.');
      r.answer = ok ? '\\text{All real numbers}' : '\\text{Does not have a solution}';
      r.answerText = ok ? 'all real numbers' : 'does not have a solution';
      r.similar = { gen: ineq ? 'inequality' : 'linear' };
      return r;
    }
    const sol = b2 / a1;
    if (!near(a1, 1)) {
      if (a1 < 0 && ineq) op = FLIP[op];
      step(r, `Divide both sides by ${nt(a1)}`, `${v} ${OPTEX[op]} ${nt(sol)}`, a1 < 0 && ineq ? 'You divided by a negative number, so flip the inequality sign.' : '');
    }
    if (ineq) {
      const interval = { '<': `(-\\infty, ${nt(sol)})`, '<=': `(-\\infty, ${nt(sol)}]`, '>': `(${nt(sol)}, \\infty)`, '>=': `[${nt(sol)}, \\infty)` }[op];
      step(r, 'Write the answer in interval notation', interval);
      r.answer = `${v} ${OPTEX[op]} ${nt(sol)}`; r.answerText = `${v} ${op} ${ns(sol)}`;
      r.check = { type: 'ineq', v, sol, op };
    } else {
      const lv = f1(L, v)(sol), rv = f1(Rn, v)(sol);
      step(r, `Check: put ${v} = ${nt(sol)} back into the original equation`, `${nt(lv)} = ${nt(rv)}\\ \\checkmark`, 'Both sides match, so the answer is right.');
      r.answer = `${v} = ${nt(sol)}`; r.answerText = `${v} = ${ns(sol)}`;
      r.check = { type: 'roots', v, roots: [sol] };
    }
    r.similar = { gen: ineq ? 'inequality' : 'linear' };
    return r;
  }

  function simplifyRadical(n) { // n>0 integer → [k, m] with sqrt(n) = k*sqrt(m)
    let k = 1, m = n;
    for (let p = 2; p * p <= m; p++) while (m % (p * p) === 0) { m /= p * p; k *= p; }
    return [k, m];
  }

  function quadratic(input, c, v, startTex) {
    const r = R('quadratic', 'quadratic-equations', input);
    step(r, 'Start', startTex);
    let [C, B, A] = c;
    const sq = (t) => t.replace(/\s|\\left|\\right|\\cdot|[{}~]/g, '');
    if (sq(`${polyTex(c, v)} = 0`) !== sq(startTex)) step(r, 'Move everything to one side (standard form)', `${polyTex(c, v)} = 0`, `Standard form is a${v}^2 + b${v} + c = 0.`);
    const dens = [A, B, C].map((x) => (toFrac(x) ? toFrac(x).d : 1)).reduce(lcm, 1);
    if (dens > 1 && dens < 1000) { [A, B, C] = [A, B, C].map((x) => x * dens); step(r, `Multiply both sides by ${dens} to clear fractions`, `${polyTex([C, B, A], v)} = 0`); }
    if (A < 0) { [A, B, C] = [-A, -B, -C]; step(r, 'Multiply both sides by -1 so the leading term is positive', `${polyTex([C, B, A], v)} = 0`); }
    if ([A, B, C].every(isInt)) {
      const g = [A, B, C].reduce((x, y) => gcd(x, Math.round(y)), 0);
      if (g > 1) { [A, B, C] = [A / g, B / g, C / g]; step(r, `Divide both sides by ${g}`, `${polyTex([C, B, A], v)} = 0`, `${g} divides every coefficient.`); }
    }
    let roots;
    if (Math.abs(C) < EPS) {
      step(r, `Factor out ${v}`, `${v}\\left(${linTex(A, v, B)}\\right) = 0`, `Every term has a ${v}.`);
      roots = [0, -B / A];
      step(r, 'Set each factor equal to zero', `${v} = 0 \\quad\\text{or}\\quad ${linTex(A, v, B)} = 0`, 'Zero product property: if a product is 0, one of the factors is 0.');
      step(r, 'Solve each equation', `${v} = 0 \\quad\\text{or}\\quad ${v} = ${nt(roots[1])}`);
    } else if (Math.abs(B) < EPS && -C / A >= 0) {
      const q = -C / A;
      step(r, `Isolate ${v}^2`, `${v}^{2} = ${nt(q)}`);
      const sq = Math.sqrt(q);
      let rad = nt(sq);
      if (!toFrac(sq) && toFrac(q)) { const f = toFrac(q); const [k, m] = simplifyRadical(f.n * f.d); rad = `\\frac{${k === 1 ? '' : k}\\sqrt{${m}}}{${f.d}}`.replace('\\frac{', f.d === 1 ? '' : '\\frac{').replace(/}{1}$/, ''); if (f.d === 1) rad = `${k === 1 ? '' : k}\\sqrt{${m}}`; }
      step(r, 'Take the square root of both sides (remember ±)', `${v} = \\pm ${rad}`, 'Square root property: both the positive and negative root work.');
      roots = [sq, -sq];
      r.answer = `${v} = \\pm ${rad}`; r.answerText = `${v} = ±${ns(sq)}`;
    } else {
      const fac = factorQuadratic([C, B, A], v);
      const D = B * B - 4 * A * C;
      if (fac) {
        step(r, 'Factor', `${fac.tex} = 0`, fac.note);
        step(r, 'Set each factor equal to zero and solve', `${v} = ${nt(fac.roots[0])} \\quad\\text{or}\\quad ${v} = ${nt(fac.roots[1])}`, 'Zero product property.');
        roots = fac.roots;
      } else {
        step(r, 'Use the quadratic formula', `${v} = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}, \\quad a = ${nt(A)},\\ b = ${nt(B)},\\ c = ${nt(C)}`, 'This expression doesn\'t factor nicely, so use the formula that always works.');
        step(r, 'Substitute', `${v} = \\frac{-(${nt(B)}) \\pm \\sqrt{(${nt(B)})^2 - 4(${nt(A)})(${nt(C)})}}{2(${nt(A)})}`);
        step(r, 'Find the discriminant b² − 4ac', `b^2 - 4ac = ${nt(D)}`, D > 0 ? 'Positive: two real solutions.' : D === 0 ? 'Zero: one repeated solution.' : 'Negative: it does not have real solutions, but it has two complex ones.');
        const allInt = [A, B, C].every(isInt);
        if (allInt) {
          const [k, m] = simplifyRadical(Math.abs(Math.round(D)));
          const g = gcd(gcd(Math.round(B), k), Math.round(2 * A));
          const nb = -B / g, nk = k / g, den = 2 * A / g;
          const iu = D < 0 ? 'i' : '';
          const radT = `${nk === 1 ? '' : nk}${m === 1 ? '' : `\\sqrt{${m}}`}${iu}` || '1';
          const top = `${nb === 0 ? '' : nt(nb)} \\pm ${radT}`;
          const t = den === 1 ? `${v} = ${top}` : `${v} = \\frac{${top}}{${nt(den)}}`;
          if (m !== Math.abs(D) || g > 1) step(r, 'Simplify the square root and reduce', t, m !== Math.abs(D) ? `\\(\\sqrt{${Math.abs(D)}} = ${m === 1 ? k : k + '\\sqrt{' + m + '}'}\\)` : '');
          r.answer = t;
          const radS = `${nk === 1 ? '' : nk}${m === 1 ? '' : `√${m}`}${iu}` || '1';
          r.answerText = `${v} = ${den === 1 ? '' : '('}${nb === 0 ? '' : ns(nb) + ' '}± ${radS}${den === 1 ? '' : ')/' + ns(den)}`;
        }
        if (D >= 0) {
          roots = [(-B + Math.sqrt(D)) / (2 * A), (-B - Math.sqrt(D)) / (2 * A)];
          step(r, 'Decimal approximations', `${v} \\approx ${fmtDec(roots[0])} \\quad\\text{or}\\quad ${v} \\approx ${fmtDec(roots[1])}`);
        } else {
          const re = -B / (2 * A), im = Math.sqrt(-D) / (2 * A);
          r.complex = true;
          step(r, 'Complex solutions', `${v} = ${fmtDec(re)} \\pm ${fmtDec(im)}i`);
          roots = [];
          if (!r.answerText) r.answerText = `${v} = ${ns(re)} ± ${fmtDec(im)}i`;
        }
      }
    }
    if (roots && roots.length) {
      const uniq = roots.filter((x, i) => roots.findIndex((y) => near(x, y)) === i);
      if (!r.answer) r.answer = uniq.map((x) => `${v} = ${nt(x)}`).join(' \\quad\\text{or}\\quad ');
      if (!r.answerText) r.answerText = uniq.map((x) => `${v} = ${ns(x)}`).join(' or ');
      r.check = { type: 'roots', v, roots: uniq };
    }
    r.similar = { gen: 'quadratic' };
    return r;
  }

  function polyEval(c, x) { return c.reduce((s, ck, k) => s + ck * Math.pow(x, k), 0); }
  function divisors(n) { n = Math.abs(Math.round(n)); const d = []; for (let i = 1; i <= Math.min(n, 2000); i++) if (n % i === 0) d.push(i); return d; }

  function polynomial(input, c, v, startTex) {
    const r = R('polynomial', 'polynomial-equations', input);
    step(r, 'Start', startTex);
    if (startTex.replace(/\s|\\left|\\right|\\cdot|[{}~]/g, '') !== `${polyTex(c, v)}=0`.replace(/[{}\s]/g, '')) step(r, 'Move everything to one side', `${polyTex(c, v)} = 0`);
    let cc = c.slice();
    const dens = cc.map((x) => (toFrac(x) ? toFrac(x).d : 1)).reduce(lcm, 1);
    if (dens > 1) cc = cc.map((x) => x * dens);
    const roots = [];
    let low = 0; while (Math.abs(cc[low]) < EPS && low < cc.length - 1) low++;
    if (low > 0) { roots.push(0); cc = cc.slice(low); step(r, `Factor out ${low === 1 ? v : v + '^{' + low + '}'}`, `${low === 1 ? v : v + '^{' + low + '}'}\\left(${polyTex(cc, v)}\\right) = 0`, `So ${v} = 0 is a solution.`); }
    if (cc.every(isInt) && cc.length > 3) {
      const p = divisors(cc[0]), q = divisors(cc[cc.length - 1]);
      const cands = [];
      p.forEach((a) => q.forEach((b) => { [a / b, -a / b].forEach((x) => { if (!cands.some((y) => near(x, y))) cands.push(x); }); }));
      if (cands.length <= 60) step(r, 'Rational root theorem: list possible rational roots ±p/q', cands.slice(0, 24).map(nt).join(',\\ ') + (cands.length > 24 ? ',\\ \\dots' : ''), `p divides the constant term (${nt(cc[0])}), q divides the leading coefficient (${nt(cc[cc.length - 1])}).`);
      let changed = true;
      while (cc.length > 3 && changed) {
        changed = false;
        for (const x of cands) {
          if (Math.abs(polyEval(cc, x)) < 1e-9) {
            // synthetic division
            const n = cc.length - 1, out = new Array(n).fill(0);
            let carry = cc[n];
            for (let k = n - 1; k >= 0; k--) { out[k] = carry; carry = cc[k] + carry * x; }
            step(r, `Test ${v} = ${nt(x)}: it gives 0, so divide it out (synthetic division)`, `\\left(${v} ${x < 0 ? '+' : '-'} ${nt(Math.abs(x))}\\right)\\left(${polyTex(out, v)}\\right) = 0`);
            roots.push(x); cc = out; changed = true; break;
          }
        }
      }
    }
    if (cc.length === 3) {
      const sub = quadratic(input, cc, v, `${polyTex(cc, v)} = 0`);
      step(r, 'Solve the remaining quadratic', `${polyTex(cc, v)} = 0`, 'Factor or use the quadratic formula:');
      sub.steps.slice(1).forEach((s) => r.steps.push(s));
      if (sub.check && sub.check.roots) roots.push(...sub.check.roots);
      if (sub.complex) r.note = 'The remaining quadratic has complex solutions.';
    } else if (cc.length === 2) {
      roots.push(-cc[0] / cc[1]);
    } else if (cc.length > 3) {
      const num = realRootsNumeric((x) => polyEval(cc, x));
      step(r, 'The rational roots are used up: find the rest numerically', num.length ? num.map((x) => `${v} \\approx ${fmtDec(x)}`).join(',\\ ') : '\\text{does not have more real roots}', 'BoneLore looks for sign changes and zooms in with Newton\'s method.');
      roots.push(...num);
    }
    const uniq = roots.filter((x, i) => roots.findIndex((y) => near(x, y)) === i).sort((a, b) => a - b);
    r.answer = uniq.length ? uniq.map((x) => `${v} = ${nt(x)}`).join(',\\quad ') : '\\text{Does not have real solutions}';
    r.answerText = uniq.map((x) => `${v} = ${ns(x)}`).join(', ');
    r.check = { type: 'roots', v, roots: uniq };
    r.similar = { gen: 'cubic' };
    return r;
  }

  function realRootsNumeric(f, lo = -100, hi = 100, n = 4000) {
    const roots = [];
    let px = lo, py = f(lo);
    const h = (hi - lo) / n;
    for (let i = 1; i <= n; i++) {
      const x = lo + i * h, y = f(x);
      if (!isFinite(y) || !isFinite(py)) { px = x; py = y; continue; }
      if (Math.abs(y) < 1e-12) { if (!roots.some((r) => near(r, x, 1e-6))) roots.push(x); }
      else if (py * y < 0 && Math.abs(y - py) < 1e6) {
        let a = px, b = x, fa = py;
        for (let k = 0; k < 80; k++) { const m = (a + b) / 2, fm = f(m); if (fa * fm <= 0) b = m; else { a = m; fa = fm; } }
        const root = (a + b) / 2;
        if (Math.abs(f(root)) < 1e-6 && !roots.some((r) => near(r, root, 1e-6))) roots.push(root);
      }
      px = x; py = y;
    }
    return roots.map((x) => (isInt(Math.round(x * 1e8) / 1e8) ? Math.round(x) : x));
  }

  function numericSolve(input, diff, v, startTex, eq) {
    const r = R('numeric', 'equations-other', input);
    const f = f1(diff, v);
    step(r, 'Start', startTex);
    step(r, 'Rewrite as one function equal to zero', `f(${v}) = ${tex(diff)} ${OPTEX[eq.op]} 0`, 'This equation isn\'t a polynomial, so BoneLore finds the answer numerically, the same way a graphing calculator\'s "zero" tool does.');
    const trig = /\b(sin|cos|tan|sec|csc|cot)\(/.test(diff.toString());
    const roots = trig ? realRootsNumeric(f, 0, 2 * Math.PI - 1e-9, 2000) : realRootsNumeric(f).slice(0, 10);
    if (trig) step(r, 'Trig functions repeat, so look at one full turn: 0 ≤ ' + v + ' < 2π', `0 \\le ${v} < 2\\pi`, 'Every other answer is one of these plus a multiple of 2π.');
    if (eq.op === '=') {
      step(r, 'Look for where the graph crosses zero, then zoom in', roots.length ? roots.map((x) => `${v} \\approx ${fmtDec(x)}`).join(',\\ ') : '\\text{Does not have real solutions between -100 and 100}', 'Each answer is accurate to about 8 digits. Graph both sides to see the crossing points.');
      r.answer = roots.length ? roots.map((x) => `${v} \\approx ${fmtDec(x)}`).join(',\\ ') + (trig ? ' \\ (+2\\pi k)' : '') : '\\text{BoneLore did not find a real solution}';
      r.answerText = roots.map((x) => `${v} ≈ ${fmtDec(x)}`).join(', ') + (trig ? ' (+ 2πk)' : '');
      r.periodic = trig;
      r.check = { type: 'roots', v, roots };
      if (trig) r.topic = 'trig-equations';
    } else {
      step(r, 'Find the boundary points', roots.length ? roots.map((x) => `${v} \\approx ${fmtDec(x)}`).join(',\\ ') : '\\text{none}');
      const pts = [-Infinity, ...roots, Infinity];
      const parts = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        const t = !isFinite(a) ? (isFinite(b) ? b - 1 : 0) : !isFinite(b) ? a + 1 : (a + b) / 2;
        const y = f(t);
        const ok = { '<': y < 0, '>': y > 0, '<=': y <= 0, '>=': y >= 0 }[eq.op];
        if (ok) parts.push(`${isFinite(a) ? (eq.op.includes('=') ? '[' : '(') + fmtDec(a) : '(-\\infty'}, ${isFinite(b) ? fmtDec(b) + (eq.op.includes('=') ? ']' : ')') : '\\infty)'}`);
      }
      step(r, 'Test a point in each interval', parts.join(' \\cup ') || '\\varnothing');
      r.answer = parts.join(' \\cup ') || '\\text{Does not have a solution}';
    }
    r.similar = null;
    return r;
  }

  // b^(linear) = c  or  k*b^(...) = c
  function exponential(input, L, Rn, v, startTex) {
    let side = L, other = Rn;
    if (!varsOf(L).includes(v)) { side = Rn; other = L; }
    if (varsOf(other).length) return null;
    let k = 1, pw = stripParen(side);
    if (pw.isOperatorNode && pw.fn === 'multiply' && !varsOf(pw.args[0]).length) { k = pw.args[0].evaluate(); pw = stripParen(pw.args[1]); }
    let base, ex;
    if (pw.isOperatorNode && pw.fn === 'pow' && !varsOf(pw.args[0]).length) { base = pw.args[0].evaluate(); ex = pw.args[1]; }
    else if (pw.isFunctionNode && pw.fn.name === 'exp') { base = Math.E; ex = pw.args[0]; }
    else return null;
    const ce = polyCoeffs(ex, v, 1);
    if (!ce || ce.length !== 2 || base <= 0 || base === 1) return null;
    const rhs = other.evaluate();
    const r = R('exponential', 'exponential-equations', input);
    step(r, 'Start', startTex);
    let target = rhs / k;
    if (!near(k, 1)) step(r, `Divide both sides by ${nt(k)}`, `${tex(pw)} = ${nt(target)}`);
    if (target <= 0) { step(r, 'An exponential is always positive', `${tex(pw)} > 0`, 'So it does not have a real solution.'); r.answer = '\\text{Does not have a real solution}'; return r; }
    const exT = tex(ex), bT = base === Math.E ? 'e' : nt(base);
    // exact when target is a power of base
    const p = Math.log(target) / Math.log(base);
    let rhsExp;
    if (toFrac(p) && toFrac(p).d <= 12) {
      step(r, `Write ${nt(target)} as a power of ${bT}`, `${bT}^{${exT}} = ${bT}^{${nt(p)}}`, 'Same base on both sides, so the exponents must be equal.');
      step(r, 'Set the exponents equal', `${exT} = ${nt(p)}`);
      rhsExp = p;
    } else {
      const lg = base === Math.E ? '\\ln' : '\\ln';
      step(r, 'Take the natural log of both sides', `${lg}\\left(${bT}^{${exT}}\\right) = ${lg}(${nt(target)})`);
      step(r, 'Bring the exponent down (power rule for logs)', base === Math.E ? `${exT} = \\ln(${nt(target)})` : `(${exT})\\ln(${bT}) = \\ln(${nt(target)})`);
      if (base !== Math.E) step(r, `Divide by ln(${bT})`, `${exT} = \\frac{\\ln(${nt(target)})}{\\ln(${bT})} \\approx ${fmtDec(p)}`);
      rhsExp = p;
    }
    const [b0, a0] = ce;
    const sol = (rhsExp - b0) / a0;
    if (!(near(a0, 1) && Math.abs(b0) < EPS)) step(r, `Solve for ${v}`, `${v} = ${nt(sol)}`);
    r.answer = `${v} = ${nt(sol)}`; r.answerText = `${v} = ${ns(sol)}`;
    r.check = { type: 'roots', v, roots: [sol] };
    r.similar = { gen: 'exponential' };
    return r;
  }

  // Rational equations: multiply through by the LCD, solve the polynomial, reject extraneous roots
  function rational(input, L, Rn, v, startTex) {
    const dens = [];
    [L, Rn].forEach((side) => side.traverse((n) => { if (n.isOperatorNode && n.op === '/' && varsOf(n.args[1]).includes(v)) dens.push(stripParen(n.args[1])); }));
    if (!dens.length || dens.length > 4) return null;
    const uniq = []; dens.forEach((d) => { if (!uniq.some((u) => u.toString() === d.toString())) uniq.push(d); });
    const lcd = uniq.map((d) => `(${d.toString()})`).join('*');
    const lcdN = M.parse(lcd);
    const prod = M.parse(`(${L.toString()} - (${Rn.toString()}))*${lcd}`);
    const c = polyCoeffs(prod, v);
    if (!c || c.length > 4) return null;
    const r = R('rational', 'rational-equations', input);
    step(r, 'Start', startTex);
    const excluded = realRootsNumeric(f1(lcdN, v), -100, 100, 2000);
    step(r, 'Note values that make a denominator zero', excluded.length ? `${v} \\ne ${excluded.map(nt).join(',\\ ')}` : '\\text{none}', 'These can never be solutions.');
    step(r, `Multiply both sides by the common denominator ${tex(lcdN)}`, `${polyTex(c, v)} = 0`, 'Every fraction cancels, leaving a polynomial equation.');
    let roots = [];
    if (c.length === 2) roots = [-c[0] / c[1]];
    else if (c.length === 3) { const q = quadratic(input, c, v, `${polyTex(c, v)} = 0`); q.steps.slice(1).forEach((s) => r.steps.push(s)); roots = (q.check && q.check.roots) || []; }
    else roots = realRootsNumeric((x) => polyEval(c, x));
    const good = roots.filter((x) => !excluded.some((e) => near(e, x)));
    const bad = roots.filter((x) => excluded.some((e) => near(e, x)));
    if (bad.length) step(r, 'Reject extraneous solutions', `${v} = ${bad.map(nt).join(', ')}\\ \\text{makes a denominator 0}`);
    r.answer = good.length ? good.map((x) => `${v} = ${nt(x)}`).join(' \\quad\\text{or}\\quad ') : '\\text{Does not have a solution}';
    r.answerText = good.map((x) => `${v} = ${ns(x)}`).join(' or ');
    r.check = { type: 'roots', v, roots: good };
    return r;
  }

  // Formula with several letters: solve for the chosen (or last-mentioned) variable when it appears linearly
  function solveForVar(r, L, Rn, vars, eq, want) {
    const lone = (n) => stripParen(n).isSymbolNode;
    const v = want || (vars.includes('x') ? 'x' : vars.includes('y') ? 'y' : lone(L) ? varsOf(Rn).slice(-1)[0] : lone(Rn) ? varsOf(L).slice(-1)[0] : vars[vars.length - 1]);
    const diff = M.parse(`(${L.toString()}) - (${Rn.toString()})`);
    step(r, 'Start', `${tex(L)} = ${tex(Rn)}`, `Solve for ${v}. Treat the other letters like numbers.`);
    try {
      const a = M.simplify(M.derivative(diff, v));
      if (varsOf(a).includes(v)) throw new Error('nonlinear');
      const zero = {}; zero[v] = 0;
      const b = M.simplify(diff.transform((n) => (n.isSymbolNode && n.name === v ? new M.ConstantNode(0) : n)));
      step(r, `Collect the ${v} terms on one side and everything else on the other`, `${tex(pretty(a))}\\,${v} = ${tex(pretty(M.simplify(new M.OperatorNode('-', 'unaryMinus', [b]))))}`);
      const sol = pretty(M.simplify(new M.OperatorNode('/', 'divide', [new M.OperatorNode('-', 'unaryMinus', [b]), a])));
      step(r, `Divide both sides by ${tex(pretty(a))}`, `${v} = ${tex(sol)}`);
      r.answer = `${v} = ${tex(sol)}`; r.answerText = `${v} = ${sol.toString()}`;
    } catch (e) {
      r.note = `BoneLore can rearrange formulas where ${v} appears to the first power. Try a numeric value for the other letters.`;
    }
    return r;
  }

  /* ---------- systems ---------- */
  function system(input, eqs) {
    const parsed = eqs.map((e) => { const s = splitEq(e); return { L: M.parse(s.lhs), R: M.parse(s.rhs) }; });
    const vars = [...new Set(parsed.flatMap((p) => [...varsOf(p.L), ...varsOf(p.R)]))].sort();
    const n = parsed.length;
    if (vars.length !== n || n < 2 || n > 4) return null;
    const rows = parsed.map((p) => {
      const c = M.parse(`(${p.L.toString()}) - (${p.R.toString()})`).compile();
      const at = (pt) => { const sc = {}; vars.forEach((v, i) => (sc[v] = pt[i])); return c.evaluate(sc); };
      const z = at(vars.map(() => 0));
      const coefs = vars.map((_, i) => at(vars.map((__, j) => (i === j ? 1 : 0))) - z);
      const test = vars.map(() => Math.random() * 7 - 3);
      if (!near(at(test), z + coefs.reduce((s, a, i) => s + a * test[i], 0))) throw new Error('nonlinear');
      return { a: coefs, b: -z };
    });
    const r = R('system', 'systems', input);
    const rowTex = (row) => `${row.a.map((a, i) => term(a, vars[i], i === 0 || row.a.slice(0, i).every((x) => Math.abs(x) < EPS))).join('')} = ${nt(row.b)}`;
    const sysTex = (rs) => `\\begin{cases} ${rs.map(rowTex).join(' \\\\ ')} \\end{cases}`;
    step(r, 'Start', `\\begin{cases} ${parsed.map((p) => `${tex(p.L)} = ${tex(p.R)}`).join(' \\\\ ')} \\end{cases}`);
    step(r, 'Write each equation in standard form', sysTex(rows), 'Variables on the left, numbers on the right.');
    if (n === 2) {
      const [r1, r2] = rows;
      const [x, y] = vars;
      const [a1, b1] = r1.a, [a2, b2] = r2.a, c1 = r1.b, c2 = r2.b;
      const det = a1 * b2 - a2 * b1;
      if (Math.abs(det) < EPS) {
        const consistent = near(a1 * c2, a2 * c1) && near(b1 * c2, b2 * c1);
        step(r, 'The equations have the same left side (up to a multiple)', sysTex(rows), consistent ? 'They describe the same line: infinitely many solutions.' : 'Parallel lines never cross, so the system does not have a solution.');
        r.answer = consistent ? '\\text{Infinitely many solutions}' : '\\text{Does not have a solution}';
        r.similar = { gen: 'system' };
        return r;
      }
      // Elimination of x
      const m = lcm(Math.round(Math.abs(a1)) || 1, Math.round(Math.abs(a2)) || 1);
      const k1 = isInt(a1) && isInt(a2) && a1 && a2 ? m / a1 : a2, k2 = isInt(a1) && isInt(a2) && a1 && a2 ? m / a2 : a1;
      const e1 = { a: [a1 * k1, b1 * k1], b: c1 * k1 }, e2 = { a: [a2 * k2, b2 * k2], b: c2 * k2 };
      if (!near(k1, 1) || !near(k2, 1)) step(r, `Multiply so the ${x} coefficients match`, sysTex([e1, e2]), `Equation 1 × ${nt(k1)}, equation 2 × ${nt(k2)}.`);
      const yc = e1.a[1] - e2.a[1], rc = e1.b - e2.b;
      step(r, `Subtract the equations to eliminate ${x}`, `${term(yc, y, true)} = ${nt(rc)}`);
      const ys = rc / yc;
      step(r, `Solve for ${y}`, `${y} = ${nt(ys)}`);
      const pick = Math.abs(a1) > EPS ? [a1, b1, c1] : [a2, b2, c2];
      step(r, `Substitute ${y} = ${nt(ys)} into an original equation`, `${term(pick[0], x, true)}${term(pick[1] * ys, '', false) || ''} = ${nt(pick[2])}`.replace('= ', '= '));
      const xs = (pick[2] - pick[1] * ys) / pick[0];
      step(r, `Solve for ${x}`, `${x} = ${nt(xs)}`);
      step(r, 'Check in both equations', `${nt(a1 * xs + b1 * ys)} = ${nt(c1)},\\quad ${nt(a2 * xs + b2 * ys)} = ${nt(c2)}\\ \\checkmark`);
      r.answer = `(${x}, ${y}) = (${nt(xs)}, ${nt(ys)})`; r.answerText = `${x} = ${ns(xs)}, ${y} = ${ns(ys)}`;
      r.check = { type: 'point', vars, values: [xs, ys] };
    } else {
      const A = rows.map((rw) => rw.a), b = rows.map((rw) => rw.b);
      let sol;
      try { sol = M.lusolve(A, b).map((x) => x[0]); } catch (e) { r.answer = '\\text{Does not have a unique solution}'; return r; }
      step(r, 'Write the augmented matrix', `\\left[\\begin{array}{${'r'.repeat(n)}|r} ${rows.map((rw) => rw.a.map(nt).join(' & ') + ' & ' + nt(rw.b)).join(' \\\\ ')} \\end{array}\\right]`);
      step(r, 'Use row operations (Gaussian elimination) to reach reduced row-echelon form', `\\left[\\begin{array}{${'r'.repeat(n)}|r} ${sol.map((s, i) => vars.map((_, j) => (i === j ? 1 : 0)).join(' & ') + ' & ' + nt(s)).join(' \\\\ ')} \\end{array}\\right]`, 'Each row now reads off one variable.');
      r.answer = vars.map((v, i) => `${v} = ${nt(sol[i])}`).join(',\\ ');
      r.answerText = vars.map((v, i) => `${v} = ${ns(sol[i])}`).join(', ');
      r.check = { type: 'point', vars, values: sol };
    }
    r.similar = { gen: 'system' };
    return r;
  }

  /* ---------- derivatives ---------- */
  function d(node, v) { return M.simplify(M.derivative(node, v)); }
  function isConstIn(node, v) { return !varsOf(node).includes(v); }
  function explainDerivative(node, v, out, depth) {
    node = stripParen(node);
    if (out.length > 14 || depth > 3) return;
    const D = (n) => `\\frac{d}{d${v}}\\left[${tex(n)}\\right]`;
    const res = (n) => tex(pretty(d(n, v)));
    if (isConstIn(node, v)) { if (depth === 0) out.push({ title: 'Constant rule', tex: `${D(node)} = 0`, note: 'The derivative of a constant is 0.' }); return; }
    if (node.isSymbolNode) return;
    if (node.isOperatorNode) {
      const [a, b] = node.args.map(stripParen);
      if ((node.fn === 'add' || node.fn === 'subtract')) {
        out.push({ title: node.fn === 'add' ? 'Sum rule: differentiate each term' : 'Difference rule: differentiate each term', tex: `${D(node)} = ${D(a)} ${node.fn === 'add' ? '+' : '-'} ${D(b)}` });
        [a, b].forEach((t) => explainDerivative(t, v, out, depth + 1));
        return;
      }
      if (node.fn === 'unaryMinus') return explainDerivative(a, v, out, depth);
      if (node.fn === 'multiply') {
        if (isConstIn(a, v) || isConstIn(b, v)) {
          const [k, f] = isConstIn(a, v) ? [a, b] : [b, a];
          out.push({ title: 'Constant multiple rule', tex: `${D(node)} = ${tex(k)}\\cdot ${D(f)}`, note: 'Pull the constant out front.' });
          return explainDerivative(f, v, out, depth + 1);
        }
        out.push({ title: 'Product rule', tex: `${D(node)} = ${D(a)}\\cdot ${texP(b)} + ${texP(a)}\\cdot ${D(b)}`, note: "(fg)' = f'g + fg'" });
        out.push({ title: 'Differentiate each factor', tex: `${D(a)} = ${res(a)},\\quad ${D(b)} = ${res(b)}` });
        return;
      }
      if (node.fn === 'divide') {
        if (isConstIn(b, v)) { out.push({ title: 'Constant multiple rule', tex: `${D(node)} = \\frac{1}{${tex(b)}}\\cdot ${D(a)}` }); return explainDerivative(a, v, out, depth + 1); }
        out.push({ title: 'Quotient rule', tex: `${D(node)} = \\frac{${D(a)}\\cdot ${texP(b)} - ${texP(a)}\\cdot ${D(b)}}{\\left(${tex(b)}\\right)^2}`, note: "(f/g)' = (f'g − fg') / g²  (\"low d-high minus high d-low, over low squared\")" });
        out.push({ title: 'Differentiate top and bottom', tex: `${D(a)} = ${res(a)},\\quad ${D(b)} = ${res(b)}` });
        return;
      }
      if (node.fn === 'pow') {
        if (isConstIn(b, v)) {
          const nexp = b.evaluate ? (() => { try { return b.evaluate(); } catch (e) { return null; } })() : null;
          const nT = tex(b);
          if (a.isSymbolNode && a.name === v) { out.push({ title: 'Power rule', tex: `${D(node)} = ${nT}${v}^{${nexp !== null ? nt(nexp - 1) : nT + '-1'}}`, note: 'Bring the exponent down and subtract 1 from it.' }); return; }
          out.push({ title: 'Chain rule with the power rule', tex: `${D(node)} = ${nT}\\left(${tex(a)}\\right)^{${nexp !== null ? nt(nexp - 1) : nT + '-1'}}\\cdot ${D(a)}`, note: 'Differentiate the outside (power) and multiply by the derivative of the inside.' });
          out.push({ title: 'Derivative of the inside', tex: `${D(a)} = ${res(a)}` });
          return;
        }
        if (isConstIn(a, v)) {
          const isE = a.isSymbolNode && a.name === 'e';
          out.push({ title: isE ? 'Exponential rule' : 'Exponential rule (base ' + tex(a) + ')', tex: `${D(node)} = ${tex(node)}${isE ? '' : `\\ln(${tex(a)})`}\\cdot ${D(b)}`, note: isE ? "e to a power is its own derivative; multiply by the inside's derivative (chain rule)." : "(a^u)' = a^u · ln(a) · u'" });
          if (!(b.isSymbolNode && b.name === v)) out.push({ title: 'Derivative of the exponent', tex: `${D(b)} = ${res(b)}` });
          return;
        }
        out.push({ title: 'Logarithmic differentiation', tex: `${D(node)} = ${res(node)}`, note: 'Variable in both base and exponent: take ln of both sides first.' });
        return;
      }
    }
    if (node.isFunctionNode) {
      const name = node.fn.name, u = stripParen(node.args[0]);
      const rules = { sin: '\\cos(u)', cos: '-\\sin(u)', tan: '\\sec^2(u)', log: '\\frac{1}{u}', exp: 'e^{u}', sqrt: '\\frac{1}{2\\sqrt{u}}', sec: '\\sec(u)\\tan(u)', csc: '-\\csc(u)\\cot(u)', cot: '-\\csc^2(u)', asin: '\\frac{1}{\\sqrt{1-u^2}}', acos: '-\\frac{1}{\\sqrt{1-u^2}}', atan: '\\frac{1}{1+u^2}' };
      if (rules[name] && node.args.length === 1) {
        const simple = u.isSymbolNode && u.name === v;
        const label = { log: 'ln', exp: 'e^u', sqrt: 'square root' }[name] || name;
        out.push({ title: simple ? `Derivative of ${label}` : `Chain rule: derivative of ${label}, times the derivative of the inside`, tex: `${D(node)} = ${rules[name].replace(/u/g, `{${tex(u)}}`)}${simple ? '' : `\\cdot ${D(u)}`}` });
        if (!simple) { out.push({ title: 'Derivative of the inside', tex: `${D(u)} = ${res(u)}` }); }
        return;
      }
    }
  }
  function derivative(input, exprStr, v) {
    const node = M.parse(exprStr);
    if (!v) { const vs = varsOf(node); v = vs.includes('x') ? 'x' : vs[0] || 'x'; }
    const r = R('derivative', 'derivatives', input);
    step(r, 'Start', `\\frac{d}{d${v}}\\left[${tex(node)}\\right]`);
    const out = [];
    explainDerivative(node, v, out, 0);
    out.forEach((s) => r.steps.push({ title: s.title, tex: s.tex, note: s.note || '' }));
    const raw = M.derivative(node, v);
    let ans = pretty(M.simplify(raw));
    const top = stripParen(node);
    if (top.isOperatorNode && top.fn === 'divide' && !isConstIn(top.args[1], v)) {
      const f = stripParen(top.args[0]), g = stripParen(top.args[1]);
      try {
        const numer = M.parse(`(${M.derivative(f, v).toString()})*(${g.toString()}) - (${f.toString()})*(${M.derivative(g, v).toString()})`);
        const pc = polyCoeffs(numer, v);
        const numT = pc ? polyText(pc, v) : M.simplify(numer).toString();
        step(r, 'Substitute and expand the top', `\\frac{${pc ? polyTex(pc, v) : tex(M.simplify(numer))}}{\\left(${tex(g)}\\right)^{2}}`);
        ans = pretty(M.parse(`(${numT.replace(/(\d)([a-z])/g, '$1*$2')}) / (${g.toString()})^2`));
      } catch (e) { /* keep simplify result */ }
    }
    step(r, 'Put it together and simplify', tex(ans));
    r.answer = `\\frac{d}{d${v}}\\left[${tex(node)}\\right] = ${tex(ans)}`; r.answerText = ans.toString().replace(/ \* /g, '*').replace(/\s*\^\s*/g, '^');
    r.topic = /sin|cos|tan/.test(exprStr) ? 'derivatives-trig' : /\b(e|exp|log)\b/.test(exprStr) ? 'derivatives-exp' : (out.some((s) => /Chain/.test(s.title)) ? 'chain-rule' : 'derivatives');
    r.check = { type: 'equiv', expr: ans.toString(), vars: [v] };
    r.similar = { gen: 'derivative' };
    return r;
  }

  /* ---------- integrals (antiderivatives of common forms) ---------- */
  function termsOf(node) {
    node = stripParen(node);
    if (node.isOperatorNode && node.fn === 'add') return [...termsOf(node.args[0]), ...termsOf(node.args[1])];
    if (node.isOperatorNode && node.fn === 'subtract') return [...termsOf(node.args[0]), ...termsOf(node.args[1]).map((t) => ({ k: -t.k, f: t.f }))];
    if (node.isOperatorNode && node.fn === 'unaryMinus') return termsOf(node.args[0]).map((t) => ({ k: -t.k, f: t.f }));
    return [{ k: 1, f: node }];
  }
  function splitConst(node, v) { // c * f
    node = stripParen(node);
    if (isConstIn(node, v)) return { c: node.evaluate(), f: null };
    if (node.isOperatorNode && node.fn === 'multiply') {
      const [a, b] = node.args.map(stripParen);
      if (isConstIn(a, v)) { const s = splitConst(b, v); return { c: a.evaluate() * s.c, f: s.f }; }
      if (isConstIn(b, v)) { const s = splitConst(a, v); return { c: b.evaluate() * s.c, f: s.f }; }
    }
    if (node.isOperatorNode && node.fn === 'divide' && isConstIn(node.args[1], v)) { const s = splitConst(node.args[0], v); return { c: s.c / node.args[1].evaluate(), f: s.f }; }
    if (node.isOperatorNode && node.fn === 'divide' && isConstIn(node.args[0], v)) { return { c: node.args[0].evaluate(), f: new M.OperatorNode('/', 'divide', [new M.ConstantNode(1), node.args[1]]) }; }
    if (node.isOperatorNode && node.fn === 'unaryMinus') { const s = splitConst(node.args[0], v); return { c: -s.c, f: s.f }; }
    return { c: 1, f: node };
  }
  function linearInside(u, v) { const c = polyCoeffs(u, v, 1); return c && c.length === 2 ? c : null; }
  function antiTerm(f, v) { // returns {tex, str, rule} for ∫ f dv, or null
    f = stripParen(f);
    if (f.isSymbolNode && f.name === v) return { tex: `\\frac{${v}^{2}}{2}`, str: `${v}^2/2`, rule: 'Power rule' };
    if (f.isOperatorNode && f.fn === 'pow' && stripParen(f.args[0]).isSymbolNode && stripParen(f.args[0]).name === v && isConstIn(f.args[1], v)) {
      const n = f.args[1].evaluate();
      if (near(n, -1)) return { tex: `\\ln\\left|${v}\\right|`, str: `log(abs(${v}))`, rule: 'Reciprocal rule' };
      return { tex: `\\frac{${v}^{${nt(n + 1)}}}{${nt(n + 1)}}`, str: `${v}^(${ns(n + 1)})/(${ns(n + 1)})`, rule: 'Power rule: add 1 to the exponent, divide by the new exponent' };
    }
    if (f.isFunctionNode && f.fn.name === 'sqrt' && stripParen(f.args[0]).isSymbolNode && stripParen(f.args[0]).name === v) return { tex: `\\frac{2}{3}${v}^{3/2}`, str: `2/3*${v}^(3/2)`, rule: 'Power rule (√x = x^(1/2))' };
    if (f.isOperatorNode && f.fn === 'divide' && isConstIn(f.args[0], v)) {
      const den = stripParen(f.args[1]);
      if (den.isSymbolNode && den.name === v) return { tex: `\\ln\\left|${v}\\right|`, str: `log(abs(${v}))`, rule: 'Reciprocal rule' };
      if (den.isOperatorNode && den.fn === 'pow' && stripParen(den.args[0]).isSymbolNode && isConstIn(den.args[1], v)) {
        const n = -den.args[1].evaluate();
        return { tex: `\\frac{${v}^{${nt(n + 1)}}}{${nt(n + 1)}}`, str: `${v}^(${ns(n + 1)})/(${ns(n + 1)})`, rule: 'Rewrite as a negative power, then the power rule' };
      }
    }
    // functions of a linear inside: sin(ax+b), cos, e^(ax+b), exp
    let fn = null, u = null;
    if (f.isFunctionNode && ['sin', 'cos', 'exp', 'sec'].includes(f.fn.name)) { fn = f.fn.name; u = stripParen(f.args[0]); }
    if (f.isOperatorNode && f.fn === 'pow' && stripParen(f.args[0]).isSymbolNode && stripParen(f.args[0]).name === 'e') { fn = 'exp'; u = stripParen(f.args[1]); }
    if (fn === 'sec' && f.isOperatorNode) fn = null;
    if (fn) {
      const lin = linearInside(u, v); if (!lin) return null;
      const a = lin[1]; const ut = tex(u), us = u.toString();
      const pre = near(a, 1) ? '' : `\\frac{1}{${nt(a)}}`;
      const preS = near(a, 1) ? '' : `1/(${ns(a)})*`;
      const sub = near(a, 1) ? '' : ` (u-substitution with u = ${us})`;
      if (fn === 'sin') return { tex: `-${pre}\\cos\\left(${ut}\\right)`, str: `-${preS}cos(${us})`, rule: 'The antiderivative of sin is −cos' + sub };
      if (fn === 'cos') return { tex: `${pre}\\sin\\left(${ut}\\right)`, str: `${preS}sin(${us})`, rule: 'The antiderivative of cos is sin' + sub };
      if (fn === 'exp') return { tex: `${pre}e^{${ut}}`, str: `${preS}exp(${us})`, rule: 'e^u is its own antiderivative' + sub };
    }
    if (f.isOperatorNode && f.fn === 'pow' && isConstIn(f.args[0], v) && stripParen(f.args[1]).isSymbolNode) {
      const b = f.args[0].evaluate();
      return { tex: `\\frac{${tex(f)}}{\\ln(${nt(b)})}`, str: `${f.toString()}/log(${b})`, rule: 'Exponential rule: ∫aˣ dx = aˣ/ln(a)' };
    }
    // polynomial in parentheses: expand first
    const pc = polyCoeffs(f, v);
    if (pc && pc.length > 1) {
      const parts = pc.map((c, k) => (Math.abs(c) < EPS ? null : { c: c / (k + 1), k: k + 1 })).filter(Boolean);
      return { tex: polyTex([0, ...pc.map((c, k) => c / (k + 1))], v), str: parts.map((p) => `${ns(p.c)}*${v}^${p.k}`).join(' + '), rule: 'Expand, then use the power rule on each term' };
    }
    return null;
  }
  function integral(input, exprStr, v, bounds) {
    const node = M.parse(exprStr);
    if (!v) { const vs = varsOf(node); v = vs.includes('x') ? 'x' : vs[0] || 'x'; }
    const r = R('integral', 'integrals', input);
    step(r, 'Start', bounds ? `\\int_{${nt(bounds[0])}}^{${nt(bounds[1])}} ${tex(node)}\\,d${v}` : `\\int ${tex(node)}\\,d${v}`);
    const terms = termsOf(node);
    if (terms.length > 1) step(r, 'Split into separate integrals (sum rule)', terms.map((t) => `${t.k < 0 ? '-' : '+'}\\int ${tex(t.f)}\\,d${v}`).join(' ').replace(/^\+/, ''));
    const texParts = [], strParts = [];
    for (const t of terms) {
      const { c, f } = splitConst(t.f, v);
      const k = c * t.k;
      if (!f) { texParts.push(term(k, v, !texParts.length)); strParts.push(`${ns(k)}*${v}`); step(r, 'Constant rule', `\\int ${nt(k)}\\,d${v} = ${term(k, v, true)}`); continue; }
      const a = antiTerm(f, v);
      if (!a) { r.note = `BoneLore can't integrate ${f.toString()} step by step yet. Try integration by parts or substitution (see the textbook links below).`; r.topic = 'integration-techniques'; return r; }
      let one; try { one = pretty(M.simplify(M.parse(`(${ns(k)})*(${a.str})`))); } catch (e) { one = null; }
      step(r, a.rule, `\\int ${near(k, 1) ? '' : near(k, -1) ? '-' : nt(k)}${tex(f)}\\,d${v} = ${one ? tex(one) : a.tex}`);
      texParts.push(`${texParts.length ? (k < 0 ? '-' : '+') : (k < 0 ? '-' : '')}${near(Math.abs(k), 1) ? '' : nt(Math.abs(k))}${a.tex.startsWith('-') && !near(Math.abs(k),1) ? '\\left(' + a.tex + '\\right)' : a.tex}`);
      strParts.push(`(${ns(k)})*(${a.str})`);
    }
    let F;
    try { F = pretty(M.simplify(M.parse(strParts.join(' + ')))); } catch (e) { F = M.parse(strParts.join(' + ')); }
    const FT = tex(F);
    // check by differentiating
    const ok = [0.7, 1.3, 2.1].every((x) => { const s = {}; s[v] = x; try { return near(M.derivative(F, v).evaluate(s), node.evaluate(s), 1e-5); } catch (e) { return true; } });
    if (bounds) {
      const Fv = (x) => { const s = {}; s[v] = x; return F.evaluate(s); };
      const val = Fv(bounds[1]) - Fv(bounds[0]);
      step(r, 'Antiderivative', `F(${v}) = ${FT}`);
      step(r, 'Fundamental theorem of calculus: F(b) − F(a)', `F(${nt(bounds[1])}) - F(${nt(bounds[0])}) = ${nt(Fv(bounds[1]))} - ${nt(Fv(bounds[0]))} = ${nt(val)}`);
      r.answer = nt(val); r.answerText = ns(val);
      r.topic = 'definite-integrals';
      r.check = { type: 'value', value: val };
    } else {
      step(r, 'Add the constant of integration', `${FT} + C`, ok ? 'Check: differentiating this gives back the original function. ✓' : '');
      r.answer = `${FT} + C`; r.answerText = `${F.toString().replace(/ \* /g, '*').replace(/\s*\^\s*/g, '^')} + C`;
      r.check = { type: 'antiderivative', integrand: node.toString(), v };
    }
    r.similar = { gen: 'integral' };
    return r;
  }

  /* ---------- percents ---------- */
  function percent(input) {
    const s = input.toLowerCase().replace(/,/g, '');
    let m;
    const r = R('percent', 'percent', input);
    if ((m = s.match(/(-?[\d.]+)\s*%\s*of\s*(-?[\d.]+)/)) && !/what/.test(s)) {
      const p = +m[1], n = +m[2];
      step(r, 'Change the percent to a decimal', `${p}\\% = \\frac{${p}}{100} = ${fmtDec(p / 100)}`, '"Percent" means "out of 100".');
      step(r, '"Of" means multiply', `${fmtDec(p / 100)} \\times ${fmtDec(n)} = ${fmtDec(p / 100 * n)}`);
      r.answer = fmtDec(p * n / 100); r.answerText = String(Number((p * n / 100).toPrecision(10)));
      r.check = { type: 'value', value: p * n / 100 };
    } else if ((m = s.match(/(-?[\d.]+)\s*is\s*what\s*(?:percent|%)\s*of\s*(-?[\d.]+)/))) {
      const a = +m[1], b = +m[2];
      step(r, 'Translate', `${a} = p \\times ${b}`, '"Is" means equals, "of" means multiply.');
      step(r, `Divide both sides by ${b}`, `p = \\frac{${a}}{${b}} = ${fmtDec(a / b)}`);
      step(r, 'Change the decimal to a percent (multiply by 100)', `${fmtDec(a / b)} = ${fmtDec(a / b * 100)}\\%`);
      r.answer = `${fmtDec(a / b * 100)}\\%`; r.answerText = `${Number((a / b * 100).toPrecision(10))}%`;
      r.check = { type: 'value', value: a / b * 100 };
    } else if ((m = s.match(/(-?[\d.]+)\s*is\s*(-?[\d.]+)\s*%\s*of\s*what/))) {
      const a = +m[1], p = +m[2];
      step(r, 'Translate', `${a} = ${fmtDec(p / 100)} \\times n`, '"Is" means equals, "of" means multiply.');
      step(r, `Divide both sides by ${fmtDec(p / 100)}`, `n = \\frac{${a}}{${fmtDec(p / 100)}} = ${fmtDec(a / (p / 100))}`);
      r.answer = fmtDec(a / (p / 100)); r.answerText = String(Number((a / (p / 100)).toPrecision(10)));
      r.check = { type: 'value', value: a / (p / 100) };
    } else if ((m = s.match(/percent (?:change|increase|decrease)\s*from\s*(-?[\d.]+)\s*to\s*(-?[\d.]+)/))) {
      const a = +m[1], b = +m[2];
      step(r, 'Percent change formula', `\\frac{\\text{new} - \\text{old}}{\\text{old}} \\times 100\\%`);
      step(r, 'Substitute', `\\frac{${b} - ${a}}{${a}} \\times 100\\% = \\frac{${fmtDec(b - a)}}{${a}} \\times 100\\%`);
      step(r, 'Compute', `${fmtDec((b - a) / a * 100)}\\%`, b > a ? 'Positive: an increase.' : 'Negative: a decrease.');
      r.answer = `${fmtDec((b - a) / a * 100)}\\%`; r.answerText = `${Number(((b - a) / a * 100).toPrecision(10))}%`;
      r.check = { type: 'value', value: (b - a) / a * 100 };
    } else return null;
    r.similar = { gen: 'percent' };
    return r;
  }

  /* ---------- main entry ---------- */
  function solve(raw) {
    const input = normalize(raw);
    if (!input) throw new Error('Type a problem first.');
    let s = input, m;
    const pct = /%/.test(s) || /percent/i.test(s) ? percent(s) : null;
    if (pct) return pct;
    // derivative
    if ((m = s.match(/^(?:find\s+)?(?:the\s+)?(?:derivative|differentiate|diff|d\/d([a-z]))\s*(?:of\s*)?(.*)$/i)) && !/^d\/d[a-z]\s*$/.test(s)) {
      let v = m[1]; let body = m[2];
      if ((m = s.match(/^diff\((.*),\s*([a-z])\)$/i))) { body = m[1]; v = m[2]; }
      body = body.replace(/\s*(with respect to|wrt)\s*([a-z])\s*$/i, (_, __, vv) => { v = vv; return ''; });
      body = body.replace(/^\[|\]$/g, '');
      return derivative(raw, body, v);
    }
    if ((m = s.match(/^(?:find\s+)?(?:the\s+)?(?:integral|integrate|antiderivative|∫)\s*(?:of\s*)?(?:from\s*(-?[\d.]+|pi)\s*to\s*(-?[\d.]+|pi)\s*(?:of\s*)?)?(.*?)$/i))) {
      let body = m[3], v = null, bounds = m[1] ? [M.evaluate(m[1]), M.evaluate(m[2])] : null;
      body = body.replace(/\s*d([a-z])\s*$/i, (_, vv) => { v = vv; return ''; });
      const fb = body.match(/^(.*?)\s*from\s*(-?[\d.]+|pi)\s*to\s*(-?[\d.]+|pi)$/i);
      if (fb) { body = fb[1].replace(/\s*d([a-z])\s*$/i, (_, vv) => { v = vv; return ''; }); bounds = [M.evaluate(fb[2]), M.evaluate(fb[3])]; }
      return integral(raw, body, v, bounds);
    }
    let mode = null, want = null;
    if ((m = s.match(/^solve\s+for\s+([a-zA-Z])\s*:?\s*(.*)$/i))) { want = m[1]; s = m[2]; }
    if ((m = s.match(/^(.*=.*?)\s+for\s+([a-zA-Z])$/i))) { want = m[2]; s = m[1]; }
    if ((m = s.match(/^(simplify|expand|factor|evaluate|calculate|compute|solve)\s*:?\s*(.*)$/i))) { mode = m[1].toLowerCase(); s = m[2]; }
    // "evaluate 2x+1 when x = 3" or "2x+1, x=3"
    if ((m = s.match(/^(.*?)(?:\s+(?:when|at|for|if)\s+|,\s*)([a-z])\s*=\s*(-?[\d./]+)$/i)) && !m[1].includes('=')) {
      const node = M.parse(m[1]); const sc = {}; sc[m[2]] = M.evaluate(m[3]);
      const val = M.evaluate(m[3]);
      const subbed = node.transform((n) => (n.isSymbolNode && n.name === m[2] ? atomFrom(typeof val === 'number' ? val : val) : n));
      const r = arithmetic(raw, subbed);
      r.steps[0].title = 'Now follow the order of operations';
      r.steps.unshift({ title: `Substitute ${m[2]} = ${m[3]}`, tex: `${tex(node)} \\;\\to\\; ${tex(subbed)}`, note: 'Replace every ' + m[2] + ' with the number. Negative numbers go in parentheses.' });
      r.topic = 'evaluate-expressions'; r.similar = { gen: 'evaluate' };
      return r;
    }
    const parts = s.split(/\s*(?:;|\n|,(?![^(]*\))|\band\b)\s*/).filter(Boolean);
    if (parts.length >= 2 && parts.every((p) => /=/.test(p))) {
      try { const r = system(raw, parts); if (r) return r; } catch (e) { /* fall through */ }
      throw new Error('BoneLore solves systems of 2 to 4 linear equations with the same number of variables.');
    }
    const eq = splitEq(s);
    if (eq) {
      if (!eq.lhs || !eq.rhs) throw new Error('Both sides of the equation need something on them.');
      eq.want = want;
      return solveEquation(raw, eq);
    }
    const node = M.parse(s);
    const vars = varsOf(node);
    if (!vars.length) { const r = arithmetic(raw, node); r.similar = { gen: 'arithmetic' }; return r; }
    return simplifyExpr(raw, node, mode === 'factor' ? 'factor' : mode === 'expand' ? 'expand' : null);
  }

  /* ---------- checking a learner's own line (side-by-side practice) ---------- */
  function checkLine(problem, line) {
    const out = { ok: false, done: false, msg: '' };
    let s = normalize(line);
    if (!s) return out;
    const c = problem.check || {};
    try {
      if (c.type === 'ineq') {
        const eq = splitEq(s);
        if (!eq || eq.op === '=') { out.msg = 'Keep the inequality sign in each step.'; return out; }
        const L = M.parse(eq.lhs), Rn = M.parse(eq.rhs);
        const truth = (x) => { const sc = {}; sc[c.v] = x; const p = L.evaluate(sc), q = Rn.evaluate(sc); return { '<': p < q - 1e-12, '>': p > q + 1e-12, '<=': p <= q + 1e-9, '>=': p >= q - 1e-9 }[eq.op]; };
        const want = (x) => ({ '<': x < c.sol - 1e-12, '>': x > c.sol + 1e-12, '<=': x <= c.sol + 1e-9, '>=': x >= c.sol - 1e-9 }[c.op]);
        const pts = [c.sol, c.sol - 0.5, c.sol + 0.5, c.sol - 7, c.sol + 7];
        out.ok = pts.every((x) => truth(x) === want(x));
        out.done = out.ok && eq.lhs.replace(/\s/g, '') === c.v && !varsOf(Rn).length;
        out.msg = out.ok ? (out.done ? 'Solved! That matches the answer.' : 'Good step. Same solution set.') : 'Not quite. Did you flip the sign when multiplying or dividing by a negative?';
        return out;
      }
      if (c.type === 'roots') {
        const pieces = s.split(/\s*(?:\bor\b|,|;)\s*/).filter(Boolean);
        const asVals = pieces.map((p) => p.replace(/\s/g, '').match(new RegExp(`^${c.v}=([^=]+)$`))).map((mm) => { if (!mm) return null; try { const val = M.evaluate(mm[1]); return typeof val === 'number' ? val : null; } catch (e) { return null; } });
        if (asVals.length && asVals.every((x) => x !== null)) {
          const good = asVals.filter((x) => c.roots.some((rr) => near(rr, x)));
          const uniqGood = c.roots.filter((rr) => good.some((x) => near(rr, x)));
          out.ok = good.length === asVals.length;
          out.done = out.ok && uniqGood.length === c.roots.length;
          out.msg = !out.ok ? 'At least one of those values doesn\'t work. Plug it back in to check.' : out.done ? (c.roots.length > 1 ? 'Solved! All the solutions are right.' : 'Solved! That matches the answer.') : `Right! That's ${uniqGood.length} of ${c.roots.length} solutions. Find the rest.`;
          return out;
        }
        const eq = splitEq(s);
        if (!eq) { out.msg = 'Write an equation (with an = sign).'; return out; }
        const L = M.parse(eq.lhs), Rn = M.parse(eq.rhs);
        const holds = (x) => { const sc = {}; sc[c.v] = x; const a = L.evaluate(sc), b = Rn.evaluate(sc); return near(Number(a), Number(b), 1e-6); };
        const allHold = c.roots.every(holds);
        const extra = [3.17, -2.41, 7.73].some((x) => !c.roots.some((rr) => near(rr, x)) && holds(x));
        if (allHold && !extra) { out.ok = true; out.msg = 'Good step. This equation still has the same solution.'; }
        else if (allHold) { out.ok = true; out.msg = 'True, but this step lost information (it is true for other values too). Try another move.'; }
        else out.msg = 'Not quite. This step changes the answer. Check signs and do the same thing to both sides.';
        return out;
      }
      if (c.type === 'point') {
        const vals = {}; s.split(/[,;]|\band\b/).forEach((p) => { const mm = p.replace(/\s/g, '').match(/^([a-z])=(.+)$/); if (mm) vals[mm[1]] = M.evaluate(mm[2]); });
        const got = c.vars.filter((v) => vals[v] !== undefined);
        if (!got.length) { out.msg = 'Type your values like x = 2, y = -1, or keep working on paper and enter one variable at a time.'; return out; }
        const right = got.every((v) => near(vals[v], c.values[c.vars.indexOf(v)]));
        out.ok = right; out.done = right && got.length === c.vars.length;
        out.msg = right ? (out.done ? 'Solved! Both values check out.' : 'Correct so far. Now find the other variable.') : 'That value doesn\'t satisfy both equations. Check your elimination step.';
        return out;
      }
      if (c.type === 'value') {
        const node = M.parse(s.replace(/^.*=\s*/, ''));
        const val = node.evaluate();
        out.ok = near(Number(val), c.value, 1e-6);
        out.done = out.ok && (node.isConstantNode || (node.isOperatorNode && node.fn === 'divide' && node.args.every((a) => a.isConstantNode)) || (node.isOperatorNode && node.fn === 'unaryMinus'));
        out.msg = out.ok ? (out.done ? 'Correct!' : 'Right value so far. Keep simplifying.') : 'That doesn\'t equal the original expression. Check the order of operations.';
        return out;
      }
      if (c.type === 'equiv') {
        const a = M.parse(c.expr), b = M.parse(s.replace(/^.*=\s*/, ''));
        const ok = [0.31, 1.7, -2.2, 3.9].every((x) => { const sc = {}; (c.vars || ['x']).forEach((v, i) => (sc[v] = x + i * 0.37)); return near(Number(a.evaluate(sc)), Number(b.evaluate(sc)), 1e-6); });
        out.ok = ok; out.done = ok && b.toString().length <= M.simplify(a).toString().length + 6;
        out.msg = ok ? (out.done ? 'Correct!' : 'Equivalent. Keep simplifying.') : 'Not equivalent. Look again at signs and exponents.';
        return out;
      }
      if (c.type === 'antiderivative') {
        const F = M.parse(s.replace(/\+\s*C\s*$/i, '').replace(/^.*=\s*/, ''));
        const f = M.parse(c.integrand);
        const dF = M.derivative(F, c.v);
        const ok = [0.6, 1.4, 2.3].every((x) => { const sc = {}; sc[c.v] = x; return near(dF.evaluate(sc), f.evaluate(sc), 1e-6); });
        out.ok = ok; out.done = ok;
        out.msg = ok ? (/\+\s*C\s*$/i.test(s) ? 'Correct! Its derivative is the original function.' : 'Correct! Don\'t forget + C.') : 'Differentiate your answer: it should give back the original function.';
        return out;
      }
    } catch (e) { out.msg = 'BoneLore couldn\'t read that. Use * for times, ^ for powers, sqrt() for roots.'; return out; }
    out.msg = 'Compare your step with the worked example.';
    return out;
  }

  /* ---------- similar-problem generators ---------- */
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const nz = (a, b) => { let x = 0; while (!x) x = rnd(a, b); return x; };
  const sgn = (n) => (n < 0 ? `- ${-n}` : `+ ${n}`);
  const co = (n, v) => (n === 1 ? v : n === -1 ? `-${v}` : `${n}${v}`);
  const GEN = {
    arithmetic: () => { const a = rnd(2, 9), b = rnd(2, 6), c = rnd(1, 9), d = rnd(2, 3), e = rnd(1, 5); return pick([`${a} + ${b} * (${c} - ${e})^${d}`, `(${a} + ${b}) * ${c} - ${e}^${d}`, `${a * b} / ${b} + ${c} * ${e} - ${d}^2`, `${a} - ${b} * ${c} + (${e} + ${d})^2`]); },
    evaluate: () => { const a = nz(-5, 5), b = rnd(1, 9), x = nz(-4, 4); return `${co(a, 'x')}^2 ${sgn(b)}x - 3 when x = ${x}`; },
    linear: () => { const x = nz(-9, 9), a = nz(-7, 9), c = nz(-5, 5); const b = nz(-12, 12), d = (a - c) * x + b; if (a === c || !d || Math.abs(a) === 1) return GEN.linear(); return pick([`${co(a, 'x')} ${sgn(b)} = ${co(c, 'x')} ${sgn(d)}`, `${a}(x ${sgn(b)}) = ${a * x + a * b}`, `${co(a, 'x')} ${sgn(b)} = ${a * x + b}`]); },
    inequality: () => { const x = nz(-8, 8), a = nz(-6, 6), b = nz(-10, 10); return `${co(a, 'x')} ${sgn(b)} ${pick(['<', '>', '<=', '>='])} ${a * x + b}`; },
    quadratic: () => { const r1 = nz(-8, 8), r2 = nz(-8, 8), a = pick([1, 1, 1, 2, 3]); const b = -a * (r1 + r2), c = a * r1 * r2; return `${co(a, 'x')}^2 ${b ? sgn(b) + 'x' : ''} ${c ? sgn(c) : ''} = 0`.replace(/\s+/g, ' '); },
    cubic: () => { const r = [nz(-4, 4), nz(-4, 4), nz(-4, 4)]; const c = M.multiply(1, 1); const b2 = -(r[0] + r[1] + r[2]), b1 = r[0] * r[1] + r[0] * r[2] + r[1] * r[2], b0 = -r[0] * r[1] * r[2]; return `x^3 ${b2 ? sgn(b2) + 'x^2' : ''} ${b1 ? sgn(b1) + 'x' : ''} ${b0 ? sgn(b0) : ''} = 0`.replace(/\s+/g, ' '); },
    system: () => { const x = nz(-6, 6), y = nz(-6, 6), a = nz(-4, 5), b = nz(-4, 5), c = nz(-4, 5), d = nz(-4, 5); if (a * d - b * c === 0) return GEN.system(); return `${co(a, 'x')} ${b < 0 ? '- ' + co(-b, 'y') : '+ ' + co(b, 'y')} = ${a * x + b * y}, ${co(c, 'x')} ${d < 0 ? '- ' + co(-d, 'y') : '+ ' + co(d, 'y')} = ${c * x + d * y}`; },
    expand: () => { const a = nz(-5, 5), b = nz(-5, 5), c = rnd(1, 3); return pick([`(x ${sgn(a)})(x ${sgn(b)})`, `${c}(x ${sgn(a)})^2`, `(${c}x ${sgn(a)})(x ${sgn(b)})`]); },
    factor: () => { const a = nz(-7, 7), b = nz(-7, 7); return `factor x^2 ${a + b ? sgn(a + b) + 'x' : ''} ${sgn(a * b)}`.replace(/\s+/g, ' '); },
    exponential: () => { const b = pick([2, 3, 5]), k = rnd(2, 4), a = pick([1, 2]), c = rnd(-3, 3); return `${b}^(${a === 1 ? '' : a}x ${sgn(c)}) = ${Math.pow(b, k)}`.replace('^( x', '^(x').replace('^(x + 0)', '^x'); },
    derivative: () => { const a = nz(-5, 6), n = rnd(2, 5), b = nz(-9, 9); return pick([`derivative of ${a}x^${n} ${sgn(b)}x - 7`, `derivative of x^${n} * sin(x)`, `derivative of (${a}x ${sgn(b)})^${n}`, `derivative of e^(${a}x)`, `derivative of (x^2 + 1)/(x ${sgn(b)})`, `derivative of ln(x^2 ${sgn(Math.abs(b))})`]); },
    integral: () => { const a = nz(-5, 6), n = rnd(2, 4), b = nz(-9, 9); return pick([`integral of ${co(a, 'x')}^${n} ${sgn(b)}x dx`, `integral of 3x^2 - ${Math.abs(a)}/x dx`, `integral of cos(${Math.abs(a)}x) dx`, `integral of e^(${Math.abs(a)}x) + x dx`, `integral from 0 to ${rnd(1, 4)} of ${co(a, 'x')} + ${Math.abs(b)} dx`]); },
    percent: () => pick([`${rnd(5, 95)}% of ${rnd(2, 40) * 10}`, `${rnd(2, 20) * 3} is what percent of ${rnd(5, 30) * 6}`, `percent change from ${rnd(20, 80)} to ${rnd(20, 120)}`]),
  };
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function similar(r, n = 3) {
    const g = r && r.similar && GEN[r.similar.gen];
    if (!g) return [];
    const seen = new Set([r.input]); const out = [];
    for (let i = 0; i < 30 && out.length < n; i++) { const p = g(); if (!seen.has(p)) { seen.add(p); try { solve(p); out.push(p); } catch (e) { /* skip */ } } }
    return out;
  }

  const api = { solve, checkLine, similar, GEN, normalize, tex, _toFrac: toFrac };
  if (typeof module !== 'undefined') module.exports = api; else root.BoneloreEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
