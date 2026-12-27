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
      // A long decimal is always close to some fraction with a big bottom number, so the bigger the bottom, the closer the match has to be.
      const err = Math.abs(x - h1 / k1);
      if (err < 1e-10 * Math.max(1, Math.abs(x)) && err * k1 * k1 < 1e-5) return { n: h1, d: k1 };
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
    if (Math.abs(x) < 1e15 && Math.abs(x) >= 1 && isInt(x)) return String(Math.round(x)); // whole numbers are written out in full
    const whole = Math.abs(x) >= 1e15 ? 0 : String(Math.trunc(Math.abs(x))).length;
    const r = Number(x.toPrecision(Math.min(15, Math.max(8, whole + 2))));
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

  /* ---------- reading what people type ---------- */
  // Signs and symbols only: the same problem, written with the characters math.js reads.
  function clean(s) {
    return String(s)
      .replace(/[×·∙]/g, '*').replace(/÷/g, '/').replace(/[−–—]/g, '-')
      .replace(/⁻¹/g, '^-1').replace(/²/g, '^2').replace(/³/g, '^3').replace(/⁴/g, '^4').replace(/π/g, 'pi')
      .replace(/(\d)?\s*([½⅓⅔¼¾⅕⅛])/g, (_, w, f) => (w ? `(${w}+${VULGAR[f]})` : `(${VULGAR[f]})`))
      .replace(/√\s*\(/g, 'sqrt(').replace(/√\s*(\d+(?:\.\d+)?|[a-zA-Z])/g, 'sqrt($1)').replace(/√/g, 'sqrt')
      .replace(/≤|⩽|=</g, '<=').replace(/≥|⩾|=>/g, '>=').replace(/\*\*/g, '^').replace(/==+/g, '=')
      .replace(/(^|[^\d.])(\d{1,3}(?:,\d{3})+)(?!\d)/g, (all, a, n, at, whole) => (insideCall(whole, at + a.length) ? all : a + n.replace(/,/g, ''))) // 1,000 → 1000
      .trim();
  }
  const VULGAR = { '½': '1/2', '⅓': '1/3', '⅔': '2/3', '¼': '1/4', '¾': '3/4', '⅕': '1/5', '⅛': '1/8' };
  function insideCall(str, at) { // is this spot inside the parentheses of a function such as gcd(12, 180)?
    let depth = 0;
    for (let i = at - 1; i >= 0; i--) { if (str[i] === ')') depth++; else if (str[i] === '(') { if (depth) depth--; else return /[A-Za-z0-9]$/.test(str.slice(0, i)); } }
    return false;
  }
  function closeAt(str, open) { let d = 0; for (let i = open; i < str.length; i++) { if (str[i] === '(') d++; else if (str[i] === ')' && --d === 0) return i; } return -1; }
  const FNS = 'arcsin|arccos|arctan|asin|acos|atan|sinh|cosh|tanh|sin|cos|tan|sec|csc|cot|log10|log2|log|ln|sqrt|cbrt|exp|abs';
  const FNSET = new Set(FNS.split('|'));
  const FNNAME = { ln: 'log', arcsin: 'asin', arccos: 'acos', arctan: 'atan' };
  const SMALLWORDS = new Set(['of', 'is', 'at', 'if', 'to', 'in', 'for', 'and', 'or', 'the', 'when', 'wrt', 'mod', 'not', 'xor', 'as', 'by', 'per', 'two', 'six', 'ten', 'one', 'how', 'are', 'off', 'was', 'has', 'let', 'its', 'deg', 'rad', 'from']);
  const UNITS = new Set(['cm', 'mm', 'km', 'kg', 'mg', 'ft', 'lb', 'oz', 'ml', 'mi', 'yd', 'min', 'hr', 'mph']);
  function normalize(raw) {
    let s = clean(raw);
    s = s.replace(/\$\s*(?=[\d.])/g, '');
    s = s.replace(new RegExp(`(^|[^A-Za-z])(${FNS})\\s*\\|([^|]+)\\|`, 'gi'), '$1$2(abs($3))').replace(/\|([^|]+)\|/g, 'abs($1)');
    s = s.replace(/(^|[^\w.])0(?=[a-zA-Z])/g, '$10*'); // 0x is a zero times x, not computer notation
    s = s.replace(/(^|[^\w.)^/])(\d+)\s+(\d+)\/(\d+)(?![\d.\w])/g, '$1($2+$3/$4)'); // 3 1/2 is three and a half
    s = s.replace(/(\d+(?:\.\d+)?)\s*(?:°|deg(?:rees?)?\b)/gi, '($1*pi/180)');
    // sin^2(x) and sin^-1(x), then functions typed without parentheses: ln x, sin 30, sinx
    s = s.replace(/(^|[^A-Za-z])(sin|cos|tan)\s*\^\s*(?:\(\s*-1\s*\)|-1)\s*/gi, '$1a$2');
    const arg = '([\\d.]*(?:pi(?:\\/\\d+)?|[a-zA-Z])?(?:\\^\\d+)?)';
    const powered = new RegExp(`(^|[^A-Za-z])(sin|cos|tan|sec|csc|cot|log|ln)\\s*\\^\\s*(\\d+)\\s*(?:(?=\\()|(?=[\\d.a-zA-Z])${arg}(?![A-Za-z0-9(]))`, 'i');
    for (let k = 0, m; k < 8 && (m = s.match(powered)); k++) {
      const from = m.index + m[1].length, after = m.index + m[0].length;
      if (m[4] !== undefined) { s = `${s.slice(0, from)}${m[2]}(${m[4]})^${m[3]}${s.slice(after)}`; continue; }
      const end = closeAt(s, after); if (end < 0) break;
      s = `${s.slice(0, from)}${m[2]}${s.slice(after, end + 1)}^${m[3]}${s.slice(end + 1)}`;
    }
    s = s.replace(new RegExp(`(^|[^A-Za-z])(${FNS})\\s*(?=[\\d.a-zA-Z])${arg}(?![A-Za-z0-9(])`, 'gi'), (all, a, f, x) => (x ? `${a}${f}(${x})` : all));
    const calculus = /integra|deriv|differen|diff\(|d\/d|∫/i.test(s), equation = /[=<>]/.test(s), defines = /^[fgh]\s*\(\s*[a-z]\s*\)\s*=/.test(s);
    if (defines) return s.trim();
    // letters side by side are multiplied: xy is x times y, and x(x + 2) is x times (x + 2)
    s = s.replace(/(\d+\.?\d*(?:[eE][+-]?\d+(?!\w))?|\.\d+)|([A-Za-z_]+\d*)(\s*\()?/g, (all, num, t, p) => {
      if (num !== undefined) return all;
      const lc = t.toLowerCase(), open = p || '';
      if (FNSET.has(lc)) return (FNNAME[lc] || lc) + open;
      if (lc === 'pi') return open ? '(pi)(' : 'pi';
      if (t.length === 1) return open ? `(${t})(` : t;
      if (typeof M[t] === 'function' || CONSTS.has(t) || (SMALLWORDS.has(lc) && !(lc === 'at' && equation && !/\bat\s+[a-z]\s*=/i.test(s))) || (UNITS.has(lc) && !equation) || (calculus && /^d[a-z]$/.test(t))) return all;
      const parts = /^pi[a-z]$/i.test(t) ? ['pi', t[2]] : /^[A-Za-z]{2,3}$/.test(t) ? [...t] : null;
      if (!parts) return all;
      if (open) parts[parts.length - 1] = `(${parts[parts.length - 1]})`;
      return parts.join(' ') + (open ? '(' : '');
    });
    for (let k = 0, was = ''; k < 9 && was !== s; k++) { was = s; s = s.replace(/(^|[^A-Za-z0-9_])([A-Za-z]|pi)\s*\(/g, '$1($2)('); } // so x y (x + 1) is a product too
    return s.trim();
  }
  const parse = (str) => M.parse(normalize(str)); // for text that was put together from pieces, where x (x + 2) must stay a product
  // Everyday wording → the short forms the solver reads.
  function plainWords(s) {
    s = s.replace(/^\s*\d+\)\s*/, '').replace(/^\s*(?:please\s+)?(?:what(?:'|’)?s|what\s+is|what\s+does|find|work\s+out)\s+(?=[^a-z]|[a-z]\b|sqrt|sin|cos|tan|log|the\s+(?:square|deriv|integ)|deriv|integ|(?:gcd|lcm)\()/i, '');
    s = s.replace(/[\s.?;]+$/, '').replace(/\s*=\s*\??$/, (x) => (/[=]/.test(s.slice(0, -x.length)) || hasLetter(s) ? x : ''));
    s = s.replace(/\bequals?\b/gi, '=').replace(/\bdivided\s+by\b/gi, '/').replace(/\b(?:times|multiplied\s+by)\b/gi, '*').replace(/\bplus\b/gi, '+').replace(/\bminus\b/gi, '-')
      .replace(/\s+squared\b/gi, '^2').replace(/\s+cubed\b/gi, '^3').replace(/\b(?:the\s+)?square\s+root\s+of\s+(\d+(?:\.\d+)?|[a-z]\b)/gi, 'sqrt($1)').replace(/\b(?:the\s+)?square\s+root\s+of\s*\(/gi, 'sqrt(');
    s = s.replace(/^(.*[=<>].*?),?\s+solve(?:\s+for\s+([a-zA-Z]))?$/i, (_, eq, v) => (v ? `solve for ${v}: ${eq}` : eq));
    return s.trim();
  }
  const hasLetter = (s) => s.replace(new RegExp(FNS + '|pi|mod|gcd|lcm', 'gi'), '').replace(/\d[eE][+-]?\d/g, '').match(/[a-zA-Z]/) !== null;
  const hasSym = (n) => { let f = false; n.traverse((k) => { if (k.isSymbolNode && !(k.name === 'pi' || k.name === 'e')) f = true; }); return f; };
  function texHandler(root) {
    return function (n, o) {
      if (n.isConstantNode) {
        const v = n.value;
        if (v && typeof v === 'object' && v.d !== undefined) { // Fraction
          const num = Number(v.s) * Number(v.n), sign = num < 0 ? '-' : '';
          const t = Number(v.d) === 1 ? `${sign}${v.n}` : `${sign}\\frac{${v.n}}{${v.d}}`;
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
    try { const n = typeof node === 'string' ? parse(node) : node; return n.toTex({ parenthesis: 'auto', implicit: 'show', handler: texHandler(n) }); }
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
    if (!node) throw new Error('Part of this problem is missing. Check for a sign without a number after it.');
    const s = new Set();
    node.traverse((n, path, parent) => {
      if (n.isSymbolNode && !CONSTS.has(n.name) && !(parent && parent.isFunctionNode && parent.fn === n)) s.add(n.name);
    });
    return [...s];
  }
  // An odd root of a negative number is real: the cube root of -8 is -2. math.js gives a complex number for (-8)^(1/3) instead.
  const oddPow = (b, n, d) => (b < 0 ? (n % 2 ? -1 : 1) * Math.pow(-b, n / d) : Math.pow(b, n / d));
  const realSqrt = (x) => (typeof x === 'number' && x >= 0 ? Math.sqrt(x) : NaN);
  function realRoots(node) {
    return node.transform((n) => {
      if (n.isFunctionNode && n.fn.name === 'sqrt' && varsOf(n).length) return new M.FunctionNode('realSqrt', n.args.map(realRoots));
      if (!(n.isOperatorNode && n.fn === 'pow') || !varsOf(n.args[0]).length || varsOf(n.args[1]).length) return n;
      let e; try { e = n.args[1].compile().evaluate(); } catch (x) { return n; }
      const f = typeof e === 'number' && !isInt(e) ? toFrac(e, 99) : null;
      return f && f.d % 2 === 1 ? new M.FunctionNode('oddPow', [realRoots(n.args[0]), new M.ConstantNode(f.n), new M.ConstantNode(f.d)]) : n;
    });
  }
  const asReal = (r) => (typeof r === 'number' ? r : (r && r.re !== undefined && Math.abs(r.im) < 1e-12 ? r.re : NaN));
  function f1(node, v) { const c = realRoots(node).compile(); return (x) => { const sc = { oddPow, realSqrt }; sc[v] = x; return asReal(c.evaluate(sc)); }; }
  function evalReal(text, scope) { return asReal(realRoots(parse(text)).compile().evaluate({ oddPow, realSqrt, ...(scope || {}) })); }

  // A polynomial in one or more letters, multiplied out exactly: { "2,1": 3 } is 3x^2·y for vars [x, y]. Null when it is not a polynomial.
  const MAXTERMS = 600;
  function mpoly(node, vars) {
    const zero = vars.map(() => 0).join(',');
    const clip = (a) => { const big = Math.max(...Object.values(a).map(Math.abs), 0); Object.keys(a).forEach((k) => { if (Math.abs(a[k]) <= 1e-13 * big) delete a[k]; }); return a; };
    const add = (a, b, m) => { const o = { ...a }; Object.keys(b).forEach((k) => { const t = (o[k] || 0) + m * b[k], size = Math.max(Math.abs(o[k] || 0), Math.abs(b[k])); if (Math.abs(t) <= 1e-13 * size) delete o[k]; else o[k] = t; }); return o; };
    const mul = (a, b) => {
      const o = {};
      for (const i of Object.keys(a)) for (const j of Object.keys(b)) { const J = j.split(','), k = i.split(',').map((e, n) => +e + +J[n]).join(','); o[k] = (o[k] || 0) + a[i] * b[j]; }
      return Object.keys(o).length > MAXTERMS ? null : clip(o);
    };
    const go = (n) => {
      if (n.isParenthesisNode) return go(n.content);
      if (!varsOf(n).length) { let c; try { c = n.compile().evaluate(); } catch (e) { return null; } if (typeof c !== 'number' || !isFinite(c)) return null; return c === 0 ? {} : { [zero]: c }; }
      if (n.isSymbolNode) { const i = vars.indexOf(n.name); return i < 0 ? null : { [vars.map((_, k) => (k === i ? 1 : 0)).join(',')]: 1 }; }
      if (!n.isOperatorNode || !['add', 'subtract', 'multiply', 'divide', 'pow', 'unaryMinus', 'unaryPlus'].includes(n.fn)) return null;
      if (n.fn === 'pow') {
        if (varsOf(n.args[1]).length) return null;
        let e; try { e = n.args[1].compile().evaluate(); } catch (x) { return null; }
        if (typeof e !== 'number' || e < 0 || e > 40 || !isInt(e)) return null;
        const b = go(n.args[0]); if (!b) return null;
        let o = { [zero]: 1 };
        for (let i = 0; i < Math.round(e); i++) { o = mul(o, b); if (!o) return null; }
        return o;
      }
      const a = go(n.args[0]); if (!a) return null;
      if (n.fn === 'unaryMinus') return add({}, a, -1);
      if (n.fn === 'unaryPlus') return a;
      if (n.fn === 'divide') { if (varsOf(n.args[1]).length) return null; const b = go(n.args[1]); if (!b || !b[zero]) return null; Object.keys(a).forEach((k) => { a[k] /= b[zero]; }); return a; }
      const b = go(n.args[1]); if (!b) return null;
      if (n.fn === 'add') return add(a, b, 1);
      if (n.fn === 'subtract') return add(a, b, -1);
      if (n.fn === 'multiply') return mul(a, b);
      return null;
    };
    const out = go(node);
    if (!out) return null;
    Object.keys(out).forEach((k) => { const f = toFrac(out[k], 1000); if (f) out[k] = f.n / f.d; });
    return out;
  }
  const trim = (c) => { const o = c.slice(); while (o.length > 1 && Math.abs(o[o.length - 1]) < 1e-12) o.pop(); return o; };
  function toArray(mp) { const o = [0]; Object.keys(mp).forEach((k) => { while (o.length <= +k) o.push(0); o[+k] = mp[k]; }); return trim(o); }
  // Coefficients of a polynomial in one letter, lowest power first. Null when it is not a polynomial of degree ≤ maxDeg.
  function polyCoeffs(node, v, maxDeg = 20) {
    if (varsOf(node).some((x) => x !== v)) return null;
    let mp = mpoly(node, [v]);
    if (!mp && !tooBigToExpand(node)) { try { mp = mpoly(M.simplify(node), [v]); } catch (e) { mp = null; } }
    if (!mp) { // sin(x)^2 + cos(x)^2 is just 1
      let calls = false; node.traverse((n) => { if (n.isFunctionNode) calls = true; });
      const f = calls ? f1(node, v) : null, at = f ? [0.37, -1.91, 2.73, 5.13, -3.3, 0.81].map(f) : [];
      if (!at.length || !at.every((y) => isFinite(y) && Math.abs(y - at[0]) <= 1e-12 * Math.max(1, Math.abs(y)))) return null;
      return [snap(at[0])];
    }
    const c = toArray(mp);
    return c.length - 1 > maxDeg ? null : c;
  }
  // math.js can take minutes to multiply out a high power, so BoneLore never asks it to.
  function tooBigToExpand(node) { let big = false; node.traverse((n) => { if (n.isOperatorNode && n.fn === 'pow' && !stripParen(n.args[0]).isSymbolNode && varsOf(n.args[0]).length && !(n.args[1].isConstantNode && n.args[1].value <= 3)) big = true; }); return big; }
  const pMul = (a, b) => { const o = new Array(a.length + b.length - 1).fill(0); a.forEach((x, i) => b.forEach((y, j) => { o[i + j] += x * y; })); return o; };
  const pAdd = (a, b, m) => trim(Array.from({ length: Math.max(a.length, b.length) }, (_, k) => { const x = a[k] || 0, y = m * (b[k] || 0), t = x + y; return Math.abs(t) <= 1e-13 * Math.max(Math.abs(x), Math.abs(y)) ? 0 : t; }));
  // One polynomial over another, in one letter: { n, d }. Null when it has anything else in it.
  function toRational(node, v) {
    const go = (n) => {
      if (n.isParenthesisNode) return go(n.content);
      const c = mpoly(n, [v]); if (c) return { n: toArray(c), d: [1] };
      if (!n.isOperatorNode) return null;
      const a = go(n.args[0]); if (!a) return null;
      if (n.fn === 'unaryMinus') return { n: a.n.map((x) => -x), d: a.d };
      if (n.fn === 'pow') {
        let e; try { e = varsOf(n.args[1]).length ? null : n.args[1].compile().evaluate(); } catch (x) { e = null; }
        if (typeof e !== 'number' || !isInt(e) || Math.abs(e) > 8) return null;
        let o = { n: [1], d: [1] }; const b = e < 0 ? { n: a.d, d: a.n } : a;
        for (let i = 0; i < Math.abs(Math.round(e)); i++) o = { n: pMul(o.n, b.n), d: pMul(o.d, b.d) };
        return o;
      }
      const b = n.args[1] && go(n.args[1]); if (!b) return null;
      if (n.fn === 'multiply') return { n: pMul(a.n, b.n), d: pMul(a.d, b.d) };
      if (n.fn === 'divide') return trim(b.n).every((x) => x === 0) ? null : { n: pMul(a.n, b.d), d: pMul(a.d, b.n) };
      if (n.fn === 'add' || n.fn === 'subtract') return { n: pAdd(pMul(a.n, b.d), pMul(b.n, a.d), n.fn === 'add' ? 1 : -1), d: pMul(a.d, b.d) };
      return null;
    };
    const o = go(node);
    return o && o.n.length < 30 && o.d.length < 30 ? { n: trim(o.n), d: trim(o.d) } : null;
  }
  const varsOfText = (str) => varsOf(parse(str));
  // Exact long division: a / b when nothing is left over, else null.
  function pDivExact(a, b) {
    a = trim(a).slice(); b = trim(b);
    if (a.length < b.length) return null;
    const size = Math.max(...a.map(Math.abs)), q = new Array(a.length - b.length + 1).fill(0);
    for (let k = q.length - 1; k >= 0; k--) { q[k] = a[k + b.length - 1] / b[b.length - 1]; b.forEach((x, j) => { a[k + j] -= q[k] * x; }); }
    if (a.some((x) => Math.abs(x) > 1e-9 * size)) return null;
    return trim(q.map((x) => { const f = toFrac(x, 1000); return f ? f.n / f.d : x; }));
  }
  // Every real root of a polynomial, however large: between two turning points it can cross zero only once.
  function polyRoots(c) {
    c = trim(c);
    if (c.length < 2) return [];
    if (c.length === 2) return [snap(-c[0] / c[1])];
    const n = c.length - 1, size = (x) => c.reduce((t, ck, k) => t + Math.abs(ck) * Math.pow(Math.abs(x), k), 0);
    const turns = polyRoots(c.slice(1).map((ck, k) => ck * (k + 1)));
    const B = 1 + Math.max(...c.slice(0, n).map((x) => Math.abs(x / c[n])));
    const pts = [-B, ...turns, B], found = [];
    const add = (x) => { x = snap(x); if (!found.some((y) => Math.abs(x - y) <= 1e-6 * Math.max(1e-3, Math.abs(x)))) found.push(x); };
    turns.forEach((x) => { if (Math.abs(polyEval(c, x)) <= 1e-12 * size(x)) add(x); });
    for (let i = 0; i < pts.length - 1; i++) {
      let a = pts[i], b = pts[i + 1], fa = polyEval(c, a); const fb = polyEval(c, b);
      if (found.some((y) => y === a || y === b) && fa * fb >= 0) continue;
      if (fa * fb < 0) { for (let k = 0; k < 200 && b - a > 0; k++) { const m = (a + b) / 2; if (m === a || m === b) break; const fm = polyEval(c, m); if (fa * fm <= 0) b = m; else { a = m; fa = fm; } } add((a + b) / 2); }
    }
    return found.sort((x, y) => x - y);
  }
  const snap = (x) => { const r = Math.round(x); return Math.abs(x - r) <= 1e-10 * Math.max(1, Math.abs(x)) ? r + 0 : x; };
  const hasDenominatorVar = (node, v) => {
    let found = false;
    node.traverse((n) => { if (n.isOperatorNode && n.op === '/' && varsOf(n.args[1]).includes(v)) found = true; });
    return found;
  };

  /* ---------- result builder ---------- */
  function R(kind, topic, input) { return { kind, topic, input, steps: [], answer: null, answerText: null, note: null }; }
  // Step titles are plain words, so any drawn math in them is turned back into typed math: \frac{1}{2} is 1/2.
  function plainTitle(t) {
    if (!/[\\{]/.test(t)) return t;
    for (let k = 0; k < 6; k++) t = t.replace(/\\frac\{((?:[^{}]|\{[^{}]*\})*)\}\{((?:[^{}]|\{[^{}]*\})*)\}/g, (_, a, b) => { const w = (x) => (/^[\w.{}]+$/.test(x) ? x : `(${x})`); return `${w(a)}/${w(b)}`; });
    return t.replace(/\\left|\\right/g, '').replace(/\\cdot\s*/g, '·').replace(/\\pi/g, 'π').replace(/\\times\s*/g, '×').replace(/\\([a-z]+)\s*/g, '$1').replace(/[{}]/g, '').replace(/\s{2,}/g, ' ');
  }
  function step(r, title, t, note) { r.steps.push({ title: plainTitle(title), tex: t, note: note || '' }); }

  /* ---------- arithmetic (order of operations) ---------- */
  // Exact fraction for a number, or null. `rough` holds the values that were already rounded (roots, π, logs), which must not be passed off as exact.
  function fracVal(node, rough) {
    if (!node.isConstantNode) return null;
    const v = node.value;
    if (v && typeof v === 'object' && v.d !== undefined) return v;
    if (typeof v !== 'number' || !isFinite(v) || (rough && rough.has(v))) return null;
    if (Number.isInteger(v)) return Math.abs(v) < 1e15 ? M.fraction(v) : null;
    const t = String(v);
    return /e/.test(t) ? null : M.fraction(t);
  }
  function atomFrom(val) { // number or Fraction → ConstantNode
    if (typeof val === 'number') return new M.ConstantNode(val);
    if (Number(val.d) === 1 && Math.abs(Number(val.n)) < 1e15) return new M.ConstantNode(Number(val.s) * Number(val.n));
    return new M.ConstantNode(val);
  }
  function isAtomic(n) { return n.isConstantNode && (typeof n.value === 'number' || (n.value && n.value.d !== undefined)); }
  function numVal(n) { const v = n.value; return typeof v === 'number' ? v : Number(v.s) * Number(v.n) / Number(v.d); }
  const OPNAME = { add: 'Add', subtract: 'Subtract', multiply: 'Multiply', divide: 'Divide', pow: 'Exponent', unaryMinus: 'Negate', mod: 'Remainder' };

  const KNOWN = { pi: ['π', Math.PI, '\\pi'], e: ['e', Math.E, 'e'], tau: ['τ', 2 * Math.PI, '\\tau'], phi: ['φ', (1 + Math.sqrt(5)) / 2, '\\varphi'] };
  const digits = (f) => Math.max(String(f.n).length, String(f.d).length);
  // How many decimal places a fraction needs, or null when its decimal never ends.
  function places(d) { let k = 0, t = Number(d), two = 0, five = 0; while (t % 2 === 0) { t /= 2; two++; } while (t % 5 === 0) { t /= 5; five++; } k = Math.max(two, five); return t === 1 ? k : null; }
  function plainMath(m) {
    if (/Division by zero/i.test(m)) return 'Dividing by 0 is undefined, so this does not have an answer.';
    if (/non-negative/i.test(m)) return 'A factorial works only for 0 and the positive whole numbers.';
    if (/Undefined function (\w+)/i.test(m)) return `BoneLore does not know "${m.match(/Undefined function (\w+)/i)[1]}" as a function.`;
    return 'BoneLore can\'t work this one out. Try numbers with the signs + - * / ^ and sqrt().';
  }
  function complexTex(z) { const f = (x) => nt(Math.abs(x - Math.round(x)) < 1e-12 ? Math.round(x) : x), im = Math.abs(z.im), part = `${near(im, 1) ? '' : f(im)}i`; return Math.abs(z.re) < 1e-12 ? `${z.im < 0 ? '-' : ''}${part}` : `${f(z.re)} ${z.im < 0 ? '-' : '+'} ${part}`; }
  // A number whose square is a simple fraction can be written with a root sign: 0.7071… is √2/2.
  function rootForm(v) {
    const f = toFrac(v * v, 1000); if (!f || f.n > 1e9 || f.n < 1) return null;
    let [k, m] = simplifyRadical(f.n * f.d), d = f.d; if (m === 1) return null;
    const g = gcd(k, d); k /= g; d /= g;
    const top = `${k === 1 ? '' : k}\\sqrt{${m}}`;
    return (v < 0 ? '-' : '') + (d === 1 ? top : `\\frac{${top}}{${d}}`);
  }

  function arithmetic(input, node) {
    const r = R('arithmetic', 'order-of-operations', input);
    step(r, 'Start', tex(node), 'Order of operations: Parentheses, Exponents, Multiplication and Division (left to right), Addition and Subtraction (left to right).');
    const undefinedAnswer = (note) => { r.answer = '\\text{Undefined}'; r.answerText = 'undefined'; r.note = note; r.check = null; return r; };
    const names = new Set(), calls = new Set(); let decimal = false;
    node.traverse((n, path, parent) => { if (n.isSymbolNode && !(parent && parent.isFunctionNode && path === 'fn')) names.add(n.name); if (n.isFunctionNode) calls.add(n.fn.name); if (n.isConstantNode && typeof n.value === 'number' && !Number.isInteger(n.value)) decimal = true; });
    // An odd root of a negative number is a real number: (-8)^(1/3) = -2.
    const top = stripParen(node);
    let whole;
    try { whole = node.compile().evaluate(); } catch (e) { return undefinedAnswer(plainMath(e.message)); }
    if (whole && typeof whole === 'object' && whole.re !== undefined && whole.im !== undefined) {
      if (top.isOperatorNode && top.fn === 'pow' && !names.has('i')) {
        const b = top.args[0].compile().evaluate(), x = top.args[1].compile().evaluate(), f = typeof x === 'number' && toFrac(x, 99);
        if (typeof b === 'number' && f && f.d % 2 === 1) {
          const v = snap(Math.pow(-b, x) * (f.n % 2 === 0 ? 1 : -1));
          step(r, 'Take the odd root', nt(v), 'An odd root of a negative number is negative.');
          r.answer = nt(v); r.answerText = ns(v); r.value = v; r.check = null; return r;
        }
      }
      if (Math.abs(whole.im) < 1e-12) whole = whole.re;
      if (typeof whole === 'number' || names.has('i')) {
        const t = typeof whole === 'number' ? nt(whole) : complexTex(whole);
        step(r, 'Combine, using i² = -1', t); r.answer = t; r.answerText = t.replace(/\\frac\{(\d+)\}\{(\d+)\}/g, '$1/$2'); r.check = null; return r;
      }
      const t = complexTex(whole);
      r.answer = '\\text{Not a real number}'; r.answerText = 'not a real number'; r.check = null;
      r.note = 'An even root of a negative number is not a real number.';
      step(r, 'With complex numbers, where i² = -1', t);
      return r;
    }
    if (typeof whole === 'bigint' || (whole && whole.isBigNumber)) whole = Number(whole);
    if (whole && whole.isFraction) whole = Number(whole.s) * Number(whole.n) / Number(whole.d);
    if (typeof whole === 'boolean') { r.answer = whole ? '\\text{True}' : '\\text{False}'; r.answerText = String(whole); r.check = null; return r; }
    if (typeof whole !== 'number') throw new Error('BoneLore can\'t work with that yet. Try numbers and letters with the signs + - * / ^ and =.');
    if (/^(sin|cos|tan|sec|csc|cot)$/.test([...calls].find((c) => /^(sin|cos|tan|sec|csc|cot)$/.test(c)) || '') && !names.has('pi')) {
      let deg = false; node.traverse((n) => { if (n.isFunctionNode && /^(sin|cos|tan|sec|csc|cot)$/.test(n.fn.name)) { const a = stripParen(n.args[0]); if (a.isConstantNode && Number.isInteger(a.value) && Math.abs(a.value) >= 10) deg = true; } });
      if (deg) r.note = 'This answer is in radians. For degrees, add the word deg, such as sin(30 deg).';
    }
    const rough = new Set();
    let cur = node;
    [...names].filter((n) => KNOWN[n]).forEach((n) => {
      const [label, value, t] = KNOWN[n]; rough.add(value);
      cur = cur.transform((k) => (k.isSymbolNode && k.name === n ? new M.ConstantNode(value) : k));
      if (!(top.isSymbolNode)) step(r, `Use ${label} ≈ ${fmtDec(value)}`, tex(cur), `\\(${t}\\) goes on forever, so the decimals below are rounded.`);
    });
    const LIMIT = 40; let done = 0, trouble = null;
    while (!isAtomic(stripParen(cur)) && done++ < 2000) {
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
      const args = target.args.map(stripParen), fs = args.map((a) => fracVal(a, rough)), exact = fs.every(Boolean);
      let val = null;
      try {
        if (target.fn === 'divide' && numVal(args[1]) === 0) throw new Error('Division by zero');
        const px = target.fn === 'pow' ? numVal(args[1]) : 0;
        if (target.fn === 'pow' && numVal(args[0]) === 0 && px < 0) throw new Error('Division by zero');
        if (exact && target.isOperatorNode && ['add', 'subtract', 'multiply', 'divide', 'unaryMinus'].includes(target.fn)) val = target.fn === 'unaryMinus' ? M.unaryMinus(fs[0]) : M[target.fn](fs[0], fs[1]);
        else if (exact && target.fn === 'pow' && Number.isInteger(px) && Math.abs(px) * digits(fs[0]) <= 60) val = M.pow(fs[0], M.fraction(px));
        else if (target.isOperatorNode && target.fn === 'factorial' && exact && Number.isInteger(numVal(args[0])) && numVal(args[0]) >= 0 && numVal(args[0]) <= 25) { let f = 1n; for (let k = 2; k <= numVal(args[0]); k++) f *= BigInt(k); val = M.fraction(f); }
        if (val !== null && digits(val) > 30) val = Number(val.s) * Number(val.n) / Number(val.d);
        if (val === null) {
          val = target.compile().evaluate();
          if (typeof val !== 'number') val = M.number(val);
          if (/^(tan|sec|csc|cot)$/.test(target.fn.name || '') && Math.abs(val) > 1e14) return undefinedAnswer(`${target.fn.name} is undefined at that angle.`);
        }
      } catch (e) { trouble = plainMath(e.message); break; }
      if (typeof val === 'number') {
        if (!isFinite(val)) { trouble = Number.isNaN(val) ? plainMath('Division by zero') : (/log/.test(target.fn.name || '') ? 'The logarithm of 0 is undefined.' : 'This number is too big for BoneLore to write out.'); break; }
        // A rounded result that lands on a whole number or a simple fraction (√2·√2, cos π, sin π/6) is that number.
        const w = Math.round(val), sums = !target.isOperatorNode || ['add', 'subtract'].includes(target.fn);
        if (Math.abs(val) < 1e13 && Math.abs(val - w) <= 1e-13 * Math.max(1, Math.abs(val)) && (w !== 0 || val === 0 || sums)) val = w + 0;
        else { const f = Math.abs(val) < 1e13 ? toFrac(val, 1000) : null; if (f && Math.abs(val - f.n / f.d) <= 4e-16 * Math.max(1, Math.abs(val)) && f.d <= 100) val = M.fraction(f.n, f.d); else rough.add(val); }
      }
      const quiet = (target.fn === 'unaryMinus' && args[0].isConstantNode) || (target.fn === 'divide' && args.every((a) => a.isConstantNode && isInt(numVal(a))) && !(isInt(numVal(args[0]) / numVal(args[1]))) && gcd(numVal(args[0]), numVal(args[1])) === 1);
      const name = target.isFunctionNode ? (target.fn.name === 'sqrt' ? 'Square root' : `Evaluate ${target.fn.name}`) : (OPNAME[target.fn] || 'Evaluate');
      const label = (inParen && target.isOperatorNode ? 'Inside parentheses: ' : '') + name.toLowerCase().replace(/^./, (c) => c.toUpperCase());
      const repl = atomFrom(val), show = r.steps.length < LIMIT, before = show && tex(cur), isRough = typeof val === 'number' && rough.has(val);
      cur = cur.transform((n) => (n === target ? repl : n));
      cur = cur.transform((n) => (n.isParenthesisNode && isAtomic(n.content) ? n.content : n));
      if (show && !quiet && tex(cur) !== before) step(r, label, tex(cur), `\\(${tex(target)} ${isRough ? '\\approx' : '='} ${tex(repl)}\\)`); // notes draw math only inside \( \)
    }
    if (trouble) return undefinedAnswer(trouble);
    const fin = stripParen(cur);
    if (!isAtomic(fin)) throw new Error('BoneLore can\'t work with that yet. Try numbers and letters with the signs + - * / ^ and =.');
    if (r.steps.length >= LIMIT) step(r, 'Keep going the same way, left to right', tex(fin));
    const v = numVal(fin), isF = fin.value && fin.value.d !== undefined;
    const pi = names.has('pi') && v !== 0 && !names.has('e') ? toFrac(v / Math.PI, 1000) : null;
    if (isF && Number(fin.value.d) !== 1) {
      const n = Number(fin.value.n), d = Number(fin.value.d), pl = places(d), sign = v < 0 ? '-' : '';
      const full = pl !== null && pl <= 12 && Math.abs(v) < 1e4 * 10 ** (12 - pl) ? sign + (/e/.test(String(Number(Math.abs(v).toFixed(pl)))) ? fmtDec(Math.abs(v)) : String(Number(Math.abs(v).toFixed(pl)))) : null; // the decimal in full, when it ends
      if (d <= 10000 && n <= 1e9 && !(decimal && full && (d > 100 || n > 1000))) {
        r.answer = tex(fin); r.answerText = `${sign}${n}/${d}`;
        if (n > d && d <= 1000) r.answer += ` = ${sign}${Math.floor(n / d)}\\tfrac{${n % d}}{${d}}`;
        r.answer += full && full.replace(/\D/g, '').length <= 10 ? ` = ${full}` : ` \\approx ${fmtDec(v)}`;
      } else { r.answer = full || `\\approx ${fmtDec(v)}`; r.answerText = full || fmtDec(v); }
    } else if (pi && pi.d <= 360) {
      const t = `${pi.n < 0 ? '-' : ''}${pi.d === 1 ? `${Math.abs(pi.n) === 1 ? '' : Math.abs(pi.n)}\\pi` : `\\frac{${Math.abs(pi.n) === 1 ? '' : Math.abs(pi.n)}\\pi}{${pi.d}}`}`;
      r.answer = `${t} \\approx ${fmtDec(v)}`; r.answerText = fmtDec(v);
    } else if (typeof fin.value === 'number' && rough.has(fin.value)) {
      const root = [...calls].every((c) => c === 'sqrt') && !names.size ? rootForm(v) : null;
      const alone = top.isSymbolNode && KNOWN[top.name] ? KNOWN[top.name][2] : null;
      r.answer = `${root || alone || ''} \\approx ${fmtDec(v)}`.trim(); r.answerText = fmtDec(v);
    } else { r.answer = tex(fin); r.answerText = isF ? `${v < 0 ? '-' : ''}${fin.value.n}` : ns(v); }
    r.value = v;
    r.check = { type: 'value', value: v };
    return r;
  }
  function stripParen(n) { return n.isParenthesisNode ? stripParen(n.content) : n; }

  /* ---------- simplify / expand / factor ---------- */
  function simplifyExpr(input, node, mode) {
    const r = R('simplify', 'polynomials', input);
    const vars = varsOf(node).sort();
    step(r, 'Start', tex(node));
    const grouped = /\(/.test(node.toString());
    if (vars.length === 1) {
      const v = vars[0];
      const c = hasDenominatorVar(node, v) ? null : polyCoeffs(node, v, 40);
      if (c) {
        const after = polyTex(c, v);
        if (grouped) step(r, 'Distribute (expand the parentheses) and combine like terms', after, 'Multiply every term inside each set of parentheses, add terms with the same power of ' + v + ', and write powers from highest to lowest.');
        else step(r, 'Combine like terms', after, 'Add the coefficients of terms with the same power of ' + v + '.');
        r.answer = after; r.answerText = polyText(c, v);
        r.topic = mode === 'factor' ? 'factoring' : 'polynomials';
        r.check = { type: 'equiv', expr: node.toString(), vars, form: mode === 'factor' ? 'factor' : 'expand' };
        if (mode === 'factor') factorSteps(r, c, v);
        else if (c.length === 3 && mode !== 'expand' && !grouped) { const fac = factorQuadratic(c, v); if (fac) step(r, 'Factored form (optional)', fac.tex, fac.note); }
        r.similar = { gen: mode === 'factor' ? 'factor' : 'expand' };
        return r;
      }
    }
    const mp = vars.length > 1 ? mpoly(node, vars) : null;
    if (mp) {
      const after = mpolyTex(mp, vars), sq = (t) => t.replace(/[\s{}]|\\left|\\right|\\cdot/g, '');
      if (sq(after) !== sq(tex(node))) step(r, grouped ? 'Distribute (expand the parentheses) and combine like terms' : 'Combine like terms', after, 'Add the coefficients of terms with exactly the same letters and powers.');
      r.answer = after; r.answerText = mpolyText(mp, vars);
      r.check = { type: 'equiv', expr: node.toString(), vars, form: mode === 'factor' ? 'factor' : 'expand' };
      if (mode === 'factor') factorMany(r, mp, vars);
      return r;
    }
    let s, expanded = null;
    if (!tooBigToExpand(node)) { try { expanded = M.rationalize(node); } catch (e) { expanded = null; } }
    try { s = M.simplify(node); } catch (e) { s = node; }
    if (expanded && expanded.toString() !== s.toString() && expanded.toString().length < s.toString().length * 1.5) step(r, 'Expand and combine', tex(expanded));
    step(r, 'Simplify', tex(s), 'Combine like terms and cancel common factors.');
    r.answer = tex(s); r.answerText = s.toString();
    r.check = { type: 'equiv', expr: node.toString(), vars };
    r.topic = vars.length ? 'polynomials' : 'order-of-operations';
    return r;
  }
  // Terms of a many-letter polynomial, highest total power first: x^2 + 2xy + y^2
  function mpolyTerms(mp, vars) {
    const pow = (k) => k.split(',').map(Number), deg = (k) => pow(k).reduce((a, b) => a + b, 0);
    return Object.keys(mp).sort((a, b) => deg(b) - deg(a) || pow(b).reduce((d, e, i) => d || e - pow(a)[i], 0)).map((k) => ({ c: mp[k], p: pow(k) }));
  }
  const monoTex = (p, vars) => p.map((e, i) => (e === 0 ? '' : e === 1 ? vars[i] : `${vars[i]}^{${e}}`)).join('');
  const monoText = (p, vars) => p.map((e, i) => (e === 0 ? '' : e === 1 ? vars[i] : `${vars[i]}^${e}`)).filter(Boolean).join('*');
  function mpolyTex(mp, vars) { return mpolyTerms(mp, vars).map((t, i) => term(t.c, monoTex(t.p, vars), i === 0)).join('') || '0'; }
  function mpolyText(mp, vars) {
    return mpolyTerms(mp, vars).map((t, i) => { const m = monoText(t.p, vars), a = Math.abs(t.c); return `${t.c < 0 ? (i ? ' - ' : '-') : (i ? ' + ' : '')}${m && near(a, 1) ? '' : ns(a) + (m ? '*' : '')}${m}`; }).join('') || '0';
  }
  const plainTex = (t) => t.replace(/\\frac\{(\d+)\}\{(\d+)\}/g, '($1/$2)').replace(/\\left|\\right/g, '').replace(/\{(\d+)\}/g, '$1').replace(/[{}]/g, '');
  // Pull out everything with rational roots. Gives { k, low, factors: [[coeffs, times]…] }, or null when a coefficient is not a fraction.
  function factorParts(c) {
    let cc = trim(c);
    if (cc.length < 2 || !cc.every((x) => toFrac(x))) return null;
    const den = cc.map((x) => toFrac(x).d).reduce(lcm, 1); cc = cc.map((x) => Math.round(x * den));
    let low = 0; while (cc[low] === 0) low++;
    cc = cc.slice(low);
    let g = cc.reduce((a, b) => gcd(a, b), 0); if (cc[cc.length - 1] < 0) g = -g;
    cc = cc.map((x) => x / g);
    const factors = [], put = (f) => { const same = factors.find((o) => o[0].length === f.length && o[0].every((x, i) => near(x, f[i]))); if (same) same[1]++; else factors.push([f, 1]); };
    if (cc.length > 2) {
      for (const root of polyRoots(cc)) {
        const f = toFrac(root, 1000); if (!f) continue;
        const lin = [-f.n, f.d];
        for (let q; cc.length > 1 && (q = pDivExact(cc, lin)); cc = q) put(lin);
      }
    }
    // what is left can still be a quadratic in x^2, such as x^4 + 5x^2 + 6
    if (cc.length === 5 && cc[1] === 0 && cc[3] === 0) { const f = factorQuadratic([cc[0], cc[2], cc[4]], 'u'); if (f) { f.roots.forEach((u) => { const q = toFrac(u); put([-q.n, 0, q.d]); }); cc = [1]; } }
    if (cc.length > 1) put(cc.map((x) => Math.round(x)));
    else if (Math.abs(cc[0]) !== 1) g *= cc[0]; else g *= cc[0];
    return { k: g / den, low, factors, left: cc.length - 1 };
  }
  function factorSteps(r, c, v) {
    const none = (t) => { r.note = t; r.check = { ...r.check, form: 'expand' }; };
    if (c.length < 2) { r.check = { ...r.check, form: null }; return; }
    if (c.length === 3) {
      const fac = factorQuadratic(c, v);
      if (fac) { step(r, 'Factor', fac.tex, fac.note); r.answer = fac.tex; r.answerText = plainTex(fac.tex); return; }
    }
    const f = factorParts(c);
    const parts = f ? f.factors.length + (f.low ? 1 : 0) : 0, single = f && parts === 1 && (f.low ? f.low === 1 && !f.factors.length : f.factors[0][1] === 1);
    if (!f || (single && near(Math.abs(f.k), 1))) return none(c.length === 2 ? 'This is already as simple as it gets: it does not have a common factor to take out.' : f && f.left > 3 ? 'BoneLore did not find a factor with rational numbers.' : 'This polynomial does not factor over the rational numbers.');
    const one = (x) => `\\left(${polyTex(x[0], v)}\\right)${x[1] > 1 ? `^{${x[1]}}` : ''}`;
    const pre = near(f.k, 1) ? '' : near(f.k, -1) ? '-' : nt(f.k), mono = f.low ? (f.low === 1 ? v : `${v}^{${f.low}}`) : '';
    const whole = `${pre}${mono}${f.factors.map(one).join('')}`;
    if ((pre && pre !== '-') || mono) {
      const inside = trim(c).slice(f.low).map((x) => x / f.k);
      if (inside.length > 1) step(r, 'Factor out the greatest common factor', `${pre}${mono}\\left(${polyTex(inside, v)}\\right)`);
    }
    if (f.factors.length > 1 || (f.factors[0] && f.factors[0][1] > 1)) step(r, 'Factor', whole, 'A number that makes the polynomial 0 gives a factor: if x = 2 works, (x - 2) divides it.'.replace(/x/g, v));
    r.answer = whole; r.answerText = plainTex(whole);
  }
  // Two or more letters: take out what every term shares, then factor what is left when all its terms have the same total power.
  function factorMany(r, mp, vars) {
    const ts = mpolyTerms(mp, vars), low = vars.map((_, i) => Math.min(...ts.map((t) => t.p[i])));
    if (!ts.length || !ts.every((t) => toFrac(t.c))) return;
    const den = ts.map((t) => toFrac(t.c).d).reduce(lcm, 1); let g = ts.map((t) => Math.round(t.c * den)).reduce((a, b) => gcd(a, b), 0); if (ts[0].c < 0) g = -g;
    const k = g / den, rest = {}; ts.forEach((t) => { rest[t.p.map((e, i) => e - low[i]).join(',')] = t.c / k; });
    const used = vars.map((_, i) => i).filter((i) => ts.some((t) => t.p[i] - low[i] > 0)), degs = ts.map((t) => t.p.reduce((a, e, i) => a + e - low[i], 0));
    const pre = near(k, 1) ? '' : near(k, -1) ? '-' : nt(k), mono = monoTex(low, vars), head = pre + mono;
    let body = ts.length > 1 ? `\\left(${mpolyTex(rest, vars)}\\right)` : '', did = false;
    if (head && head !== '-' && ts.length > 1) { step(r, 'Factor out the greatest common factor', head + body); did = true; }
    if (ts.length > 1 && used.length === 2 && degs.every((d) => d === degs[0])) {
      const [a, b] = used, c = new Array(degs[0] + 1).fill(0); Object.keys(rest).forEach((key) => { c[+key.split(',')[a]] = rest[key]; });
      const f = factorParts(c);
      if (f && f.factors.reduce((t, x) => t + x[1], 0) > 1) {
        const back = (x) => { const o = {}, n = x.length - 1; x.forEach((ck, e) => { if (ck) o[vars.map((_, i) => (i === a ? e : i === b ? n - e : 0)).join(',')] = ck; }); return mpolyTex(o, vars); };
        body = f.factors.map((x) => `\\left(${back(x[0])}\\right)${x[1] > 1 ? `^{${x[1]}}` : ''}`).join('');
        step(r, 'Factor', head + body, 'Treat one letter as the variable and the other as a number, and factor as usual.'); did = true;
      }
    }
    r.topic = 'factoring';
    if (did) { r.answer = head + body; r.answerText = plainTex(r.answer); } else { r.note = 'BoneLore did not find a factor with rational numbers.'; r.check = { ...r.check, form: null }; }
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
    const L = parse(eq.lhs), Rn = parse(eq.rhs);
    const vars = [...new Set([...varsOf(L), ...varsOf(Rn)])];
    if (vars.length === 0) {
      const r = R('check', 'order-of-operations', input);
      const a = L.evaluate(), b = Rn.evaluate();
      if (typeof a !== 'number' || typeof b !== 'number' || !isFinite(a) || !isFinite(b)) throw new Error('One side of this is undefined or is not a real number, so the two sides can\'t be compared.');
      const ok = { '=': near(a, b), '<': a < b, '>': a > b, '<=': a <= b + EPS, '>=': a >= b - EPS }[eq.op];
      step(r, 'Evaluate each side', `${nt(a)} ${OPTEX[eq.op]} ${nt(b)}`);
      r.answer = ok ? '\\text{True}' : '\\text{False}'; r.answerText = ok ? 'true' : 'false';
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
      const c = pAdd(cL, cR, -1);
      if (c.length <= 2) return linear(input, eq, L, Rn, v, c, [0], startTex, deg); // the higher powers cancel
      if (eq.op !== '=') return inequality(input, L, Rn, v, startTex, [[diff, eq.op]]);
      if (c.length === 3) return quadratic(input, c, v, startTex);
      return polynomial(input, c, v, startTex);
    }
    if (eq.op !== '=') return inequality(input, L, Rn, v, startTex, [[diff, eq.op]]);
    if (eq.op === '=') {
      const ex = exponential(input, L, Rn, v, startTex);
      if (ex) return ex;
      if (denom) { const ra = rational(input, L, Rn, v, startTex); if (ra) return ra; }
    }
    return numericSolve(input, diff, v, startTex, eq);
  }

  function linear(input, eq, L, Rn, v, cL, cR, startTex, cancelled) {
    const ineq = eq.op !== '=';
    const r = R(ineq ? 'inequality' : 'linear', ineq ? 'linear-inequalities' : 'linear-equations', input);
    let [b1, a1] = [cL[0] || 0, cL[1] || 0], [b2, a2] = [cR[0] || 0, cR[1] || 0];
    let op = eq.op;
    step(r, 'Start', startTex, ineq ? 'Solve an inequality like an equation. The one difference: multiplying or dividing by a negative number flips the inequality sign.' : 'Goal: get ' + v + ' by itself on one side. Whatever you do to one side, do to the other.');
    const simplified = `${linTex(a1, v, b1)} ${OPTEX[op]} ${linTex(a2, v, b2)}`;
    const sq = (t) => t.replace(/\s|\\left|\\right|\\cdot|[{}~]/g, '');
    if (cancelled) step(r, 'Expand, then move everything to one side', simplified, `The ${v}^${cancelled} terms are the same on both sides, so they cancel.`);
    else if (sq(simplified) !== sq(startTex)) step(r, 'Simplify each side', simplified, 'Distribute any parentheses and combine like terms on each side.');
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
      if (!toFrac(sq) && toFrac(q)) { const f = toFrac(q); let [k, m] = simplifyRadical(f.n * f.d), d = f.d; const g = gcd(k, d); k /= g; d /= g; rad = `${k === 1 ? '' : k}\\sqrt{${m}}`; if (d !== 1) rad = `\\frac{${rad}}{${d}}`; }
      step(r, 'Take the square root of both sides (remember ±)', `${v} = \\pm ${rad}`, 'Square root property: both the positive and negative root work.');
      roots = [sq, -sq];
      if (sq) { r.answer = `${v} = \\pm ${rad}`; r.answerText = `${v} = ±${ns(sq)}`; }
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
          // subtracting two nearly equal numbers loses digits, so get the small root from the big one: their product is c/a
          if (Math.abs(C) > EPS && B * B > 1e4 * Math.abs(4 * A * C)) { const k = Math.abs(roots[0]) > Math.abs(roots[1]) ? 1 : 0; roots[k] = C / (A * roots[1 - k]); }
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
    if (dens > 1) cc = cc.map((x) => (isInt(x * dens) ? Math.round(x * dens) : x * dens));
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
          if (Math.abs(polyEval(cc, x)) <= 1e-9 + 1e-14 * cc.reduce((t, ck, k) => t + Math.abs(ck) * Math.pow(Math.abs(x), k), 0)) {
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
      const num = polyRoots(cc);
      step(r, 'The rational roots are used up: find the rest numerically', num.length ? num.map((x) => `${v} \\approx ${fmtDec(x)}`).join(',\\ ') : '\\text{does not have more real roots}', 'Between two turning points a polynomial can cross zero only once, so BoneLore checks every stretch and zooms in.');
      roots.push(...num);
    }
    const uniq = roots.filter((x, i) => roots.findIndex((y) => near(x, y)) === i).sort((a, b) => a - b);
    r.answer = uniq.length ? uniq.map((x) => `${v} ${toFrac(x) ? '=' : '\\approx'} ${nt(x)}`).join(',\\quad ') : '\\text{Does not have real solutions}';
    r.answerText = uniq.map((x) => `${v} ${toFrac(x) ? '=' : '≈'} ${ns(x)}`).join(', ') || 'does not have real solutions';
    r.check = { type: 'roots', v, roots: uniq };
    r.similar = { gen: 'cubic' };
    return r;
  }

  // Where two sides meet, for anything that is not a polynomial. Looks closely near 0 and in ever longer steps out to a billion.
  // Gives the crossing points, the breaks (places where a side stops being defined or jumps), and whether the sides agree along a whole stretch.
  let WIDE = null;
  function wideGrid() {
    if (WIDE) return WIDE;
    const pos = []; for (let x = 1e-9; x < 0.05; x *= 1.15) pos.push(x);
    for (let i = 1; i <= 2000; i++) pos.push(i / 20);
    for (let x = 101; x < 1.1e9; x *= 1.02) pos.push(x);
    WIDE = [...pos.map((x) => -x).reverse(), 0, ...pos]; return WIDE;
  }
  function scan(L, Rt, grid) {
    const num = (x) => { const a = L(x), b = Rt(x); return { x, a, b, y: a - b, s: Math.max(Math.abs(a), Math.abs(b)) }; };
    const zero = (p) => p.y === 0 || Math.abs(p.y) <= 1e-13 * p.s;
    const pts = grid.map(num), roots = [], breaks = []; let same = false;
    const nice = (x) => { // the exact spot when a tidy number works just as well
      const at = num(x), tries = [Math.round(x), Math.round(x * 12) / 12, Math.round(x * 100) / 100, Math.round(x * 24 / Math.PI) * Math.PI / 24];
      for (const t of tries) if (Math.abs(t - x) <= 1e-6 * Math.max(1, Math.abs(x))) { const p = num(t); if (isFinite(p.y) && Math.abs(p.y) <= Math.max(Math.abs(at.y), 4e-16 * p.s, 3e-16)) return t + 0; }
      return x;
    };
    const add = (list, x) => { x = nice(x); if (!list.some((y) => Math.abs(x - y) <= 1e-7 * Math.max(1e-4, Math.abs(x)))) list.push(x); };
    const halve = (a, b, left) => { for (let k = 0; k < 200; k++) { const m = (a + b) / 2; if (m === a || m === b) break; if (left(m)) a = m; else b = m; } return [a, b]; };
    // Equal at several spots in a row: a real shared stretch, as in |x| = x, starts sharply. Two curves that only creep together, as in 1 - 2^-x = 1, do not count.
    const flat = (o) => !!o && isFinite(o.y) && zero(o);
    for (let i = 0; i < pts.length; i++) {
      if (!flat(pts[i])) continue;
      let j = i; while (flat(pts[j + 1])) j++;
      if (j === i) { add(roots, pts[i].x); continue; }
      const sharp = (o) => !o || !isFinite(o.y) || Math.abs(o.y) > 1e-9 * Math.max(1e-12, o.s);
      if (pts.slice(i, j + 1).some((o) => Math.abs(o.x) < 1e4) && sharp(pts[Math.max(0, i - 3)] === pts[i] ? null : i ? pts[Math.max(0, i - 3)] : null) && sharp(j < pts.length - 1 ? pts[Math.min(pts.length - 1, j + 3)] : null)) {
        same = true;
        if (i && isFinite(pts[i - 1].y)) add(breaks, halve(pts[i - 1].x, pts[i].x, (m) => !flat(num(m)))[1]);
        if (pts[j + 1] && isFinite(pts[j + 1].y)) add(breaks, halve(pts[j].x, pts[j + 1].x, (m) => flat(num(m)))[0]);
      }
      i = j;
    }
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[i + 1];
      if (!q) continue;
      if (isFinite(p.y) !== isFinite(q.y)) { // a side stops being a number here
        const fin = isFinite(p.y) ? p : q; if (fin.s > 1e200) continue; // only too big to write, not undefined
        const okP = isFinite(p.y), [a, b] = halve(p.x, q.x, (m) => isFinite(num(m).y) === okP), edge = num(okP ? a : b);
        if (edge.s > 1e200) continue;
        add(breaks, okP ? a : b);
        if (Math.abs(edge.y) <= 1e-7 * Math.max(1e-3, edge.s)) { const x = nice(edge.x); if (isFinite(num(x).y)) add(roots, x); }
        else if (edge.y * fin.y < 0) { const [c, d] = okP ? [p.x, a] : [b, q.x], up = num(c).y > 0; add(roots, halve(c, d, (m) => (num(m).y > 0) === up)[0]); } // crosses between the edge and the next spot
        continue;
      }
      if (!isFinite(p.y)) { if (p.y !== p.y) continue; continue; }
      if (zero(p) || zero(q)) continue;
      if (p.y * q.y < 0) {
        const [a, b] = halve(p.x, q.x, (m) => { const y = num(m).y; return p.y > 0 ? y > 0 : y < 0; });
        const m = num(a), n = num(b), best = Math.abs(m.y) < Math.abs(n.y) || !isFinite(n.y) ? m : n;
        if (Math.abs(best.y) <= 1e-6 * Math.max(1e-3, best.s) && best.s < 1e12 * Math.max(1, p.s, q.s)) add(roots, best.x); else add(breaks, best.x);
        continue;
      }
      // touching without crossing, such as cos(x) = 1
      const o = pts[i - 1];
      if (o && isFinite(o.y) && o.y * p.y > 0 && Math.abs(p.y) <= Math.abs(o.y) && Math.abs(p.y) <= Math.abs(q.y) && Math.abs(p.y) < 0.2 * Math.max(1, p.s)) {
        let a = o.x, b = q.x; const g = (Math.sqrt(5) - 1) / 2, at = (x) => { const y = Math.abs(num(x).y); return Number.isNaN(y) ? Infinity : y; };
        for (let k = 0; k < 120 && b - a > 1e-12 * Math.max(1, Math.abs(a)); k++) { const u = b - g * (b - a), w = a + g * (b - a); if (at(u) <= at(w)) b = w; else a = u; }
        const m = num(nice((a + b) / 2)); if (Math.abs(m.y) <= 1e-13 * Math.max(1, m.s)) add(roots, m.x);
      }
    }
    const up = (x, y) => x - y;
    return { roots: roots.sort(up), breaks: breaks.sort(up), same };
  }
  const TRIG = /\b(sin|cos|tan|sec|csc|cot)\(/;
  // How far along x a trig equation repeats, or null when it does not.
  function period(f) {
    const xs = [0.3712, 1.9183, 2.7341, 4.4429, 5.8017], many = [['2\\pi', '2π', 2 * Math.PI], ['4\\pi', '4π', 4 * Math.PI], ['6\\pi', '6π', 6 * Math.PI], ['8\\pi', '8π', 8 * Math.PI], ['12\\pi', '12π', 12 * Math.PI]];
    for (let k = 1; k <= 60; k++) many.push([String(k), String(k), k]);
    const hit = many.find(([, , P]) => xs.every((x) => { const a = f(x), b = f(x + P); return (!isFinite(a) && !isFinite(b)) || Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a)); }));
    return hit ? { tex: hit[0], text: hit[1], P: hit[2] } : null;
  }
  const ap = (x) => (toFrac(x) ? '=' : '\\approx'), apS = (x) => (toFrac(x) ? '=' : '≈');

  function numericSolve(input, diff, v, startTex, eq) {
    const r = R('numeric', 'equations-other', input);
    const f = f1(diff, v), [Lf, Rf] = diff.args.map((k) => f1(k, v));
    step(r, 'Start', startTex);
    step(r, 'Rewrite as one function equal to zero', `f(${v}) = ${tex(diff)} ${OPTEX[eq.op]} 0`, 'This equation isn\'t a polynomial, so BoneLore finds the answer numerically, the same way a graphing calculator\'s "zero" tool does.');
    const trig = TRIG.test(diff.toString()), turn = trig ? period(f) : null;
    const grid = turn ? Array.from({ length: 2401 }, (_, i) => -turn.P / 800 + i * turn.P * 1.0025 / 2400) : trig ? Array.from({ length: 8001 }, (_, i) => (i - 4000) / 40) : wideGrid();
    const found = scan(Lf, Rf, grid);
    let roots = turn ? found.roots.filter((x) => x > -1e-9 && x < turn.P - 1e-7).map((x) => (Math.abs(x) < 1e-9 ? 0 : x)) : found.roots;
    if (found.same) return inequality(input, null, null, v, startTex, [[diff, '=']]); // equal along a whole stretch
    const all = roots.length; if (all > 10) roots = roots.slice().sort((a, b) => Math.abs(a) - Math.abs(b)).slice(0, 10).sort((a, b) => a - b);
    const list = roots.map((x) => `${v} ${ap(x)} ${nt(x)}`).join(',\\ '), add = turn && all ? ` \\ (+${turn.P === 1 ? '' : turn.tex + ' '}k)` : '';
    if (turn) step(r, `The pattern repeats, so look at one full turn: 0 ≤ ${v} < ${turn.text}`, `0 \\le ${v} < ${turn.tex}`, `Every other answer is one of these plus a multiple of ${turn.text}.`);
    step(r, 'Look for where the graph crosses or touches zero, then zoom in', all ? list : '\\text{Does not cross or touch zero}', 'Each answer is accurate to about 8 digits. Graph both sides to see the crossing points.');
    r.answer = all ? list + add : '\\text{BoneLore did not find a real solution}';
    r.answerText = all ? roots.map((x) => `${v} ${apS(x)} ${ns(x)}`).join(', ') + (add ? ` (+ ${turn.P === 1 ? '' : turn.text}k)` : '') : 'BoneLore did not find a real solution';
    if (all > 10) r.note = `This has more answers. These are the ten closest to 0.`;
    r.periodic = !!turn;
    if (all) r.check = { type: 'roots', v, roots };
    if (trig) r.topic = 'trig-equations';
    r.similar = null;
    return r;
  }

  // Inequalities that are not a straight line: find where the sides meet or break, then test each stretch and each of those points.
  function inequality(input, L, Rn, v, startTex, parts) {
    const r = R('numeric', 'equations-other', input);
    step(r, 'Start', startTex);
    const fs = parts.map(([d, op]) => ({ f: f1(d, v), sides: d.args.map((k) => f1(k, v)), op, q: toRational(d, v), trig: TRIG.test(d.toString()), node: d }));
    const holds = (x) => fs.every(({ f, sides, op }) => { let y = f(x); if (!isFinite(y)) return false; const s = Math.max(...sides.map((g) => Math.abs(g(x)))); if (Math.abs(y) <= 1e-9 * Math.max(1e-6, s)) y = 0; return { '=': y === 0, '<': y < 0, '>': y > 0, '<=': y <= 0, '>=': y >= 0 }[op]; });
    const turn = fs.some((o) => o.trig) ? period((x) => fs.reduce((t, o) => t + o.f(x), 0)) : null;
    let marks = [], holes = [];
    fs.forEach((o) => {
      if (o.q) { marks.push(...polyRoots(o.q.n)); holes.push(...polyRoots(o.q.d)); return; }
      const g = turn ? Array.from({ length: 2401 }, (_, i) => -turn.P / 800 + i * turn.P * 1.0025 / 2400) : o.trig ? Array.from({ length: 8001 }, (_, i) => (i - 4000) / 40) : wideGrid();
      const s = scan(o.sides[0], o.sides[1], g); marks.push(...s.roots, ...s.breaks.map((x) => { const t = toFrac(x); return t ? t.n / t.d : x; }));
    });
    // log(x) has values right next to 0, but it runs off to -∞ there, so 0 itself is left out
    const runsOff = (x) => fs.some((o) => !o.q && [1, -1].some((side) => { const h = Math.max(1, Math.abs(x)), a = o.f(x + side * 1e-12 * h), b = o.f(x + side * 1e-9 * h); return isFinite(a) && isFinite(b) && Math.abs(a - b) > 1; }));
    const lo = turn ? 0 : -Infinity, hi = turn ? turn.P : Infinity;
    const pts = [...marks, ...holes].filter((x) => x >= lo - 1e-9 && x <= hi + 1e-9).sort((a, b) => a - b).filter((x, i, all) => !i || Math.abs(x - all[i - 1]) > 1e-9 * Math.max(1, Math.abs(x)));
    if (turn) { if (!pts.length || Math.abs(pts[0]) > 1e-9) pts.unshift(0); if (Math.abs(pts[pts.length - 1] - turn.P) > 1e-7) pts.push(turn.P); }
    const isHole = (x) => holes.some((h) => near(h, x, 1e-9)) || runsOff(x) || !fs.every((o) => isFinite(o.f(x)));
    if (turn) step(r, `The pattern repeats, so look at one full turn: 0 ≤ ${v} < ${turn.text}`, `0 \\le ${v} < ${turn.tex}`, `The same answer repeats every ${turn.text}.`);
    step(r, 'Find the boundary points', pts.length ? pts.map((x) => `${v} ${ap(x)} ${nt(x)}`).join(',\\ ') : '\\text{none}', 'These are the places where the two sides are equal, or where a side does not have a value.');
    // stretches and points in order: (-∞, p0) p0 (p0, p1) p1 …
    const cells = [];
    const edges = turn ? pts : [-Infinity, ...pts, Infinity];
    for (let i = 0; i < edges.length; i++) {
      const a = edges[i], b = edges[i + 1];
      if (isFinite(a) && !(turn && i === edges.length - 1)) cells.push({ a, b: a, ok: !isHole(a) && holds(a) });
      if (b === undefined) break;
      const size = Math.max(1, Math.abs(isFinite(a) ? a : isFinite(b) ? b : 1)) * 0.5;
      const t = !isFinite(a) ? (isFinite(b) ? b - size : 0.123) : !isFinite(b) ? a + size : (a + b) / 2;
      cells.push({ a, b, open: true, ok: holds(t) });
    }
    const out = [];
    cells.forEach((c) => {
      const last = out[out.length - 1];
      if (!c.ok) { if (last) last.done = true; return; }
      if (last && !last.done) { last.b = c.b; last.shutB = !c.open; } else out.push({ a: c.a, b: c.b, shutA: !c.open, shutB: !c.open });
    });
    const end = (x) => (x === -Infinity ? '-\\infty' : x === Infinity ? '\\infty' : turn && near(x, turn.P) ? turn.tex : nt(x)), endS = (x) => (x === -Infinity ? '-∞' : x === Infinity ? '∞' : turn && near(x, turn.P) ? turn.text : ns(x));
    const write = (e) => (o) => (o.a === o.b ? (e === end ? `\\{${e(o.a)}\\}` : `{${e(o.a)}}`) : `${o.shutA ? '[' : '('}${e(o.a)}, ${e(o.b)}${o.shutB ? ']' : ')'}`);
    const t = out.map(write(end)).join(' \\cup '), all = out.length === 1 && out[0].a === -Infinity && out[0].b === Infinity;
    step(r, 'Test a number in each stretch, and each boundary point', t || '\\varnothing');
    r.answer = !out.length ? '\\text{Does not have a solution}' : t + (turn ? ` \\ (+${turn.P === 1 ? '' : turn.tex + ' '}k)` : '');
    r.answerText = !out.length ? 'does not have a solution' : all ? 'all real numbers' : out.map(write(endS)).join(' or ') + (turn ? ` (+ ${turn.P === 1 ? '' : turn.text}k)` : '');
    r.similar = null;
    return r;
  }

  // 1 < 2x + 3 <= 9
  function between(input, m, want) {
    let [, a, o1, mid, o2, b] = m;
    if (o1[0] !== o2[0]) throw new Error('Both signs need to point the same way, as in 1 < x < 5.');
    const A = parse(a), B = parse(b), X = parse(mid), vs = [...new Set([A, X, B].flatMap(varsOf))];
    if (!vs.length) { const val = [A, X, B].map((n) => n.evaluate()), cmp = (x, o, y) => ({ '<': x < y, '>': x > y, '<=': x <= y, '>=': x >= y }[o]); const r = R('check', 'order-of-operations', input), ok = cmp(val[0], o1, val[1]) && cmp(val[1], o2, val[2]); step(r, 'Evaluate each part', `${nt(val[0])} ${OPTEX[o1]} ${nt(val[1])} ${OPTEX[o2]} ${nt(val[2])}`); r.answer = ok ? '\\text{True}' : '\\text{False}'; r.answerText = ok ? 'true' : 'false'; return r; }
    if (vs.length > 1) throw new Error('BoneLore solves this kind of inequality when it has one letter.');
    const v = want || vs[0], start = `${tex(A)} ${OPTEX[o1]} ${tex(X)} ${OPTEX[o2]} ${tex(B)}`, c = polyCoeffs(X, v, 1);
    const minus = (p, q) => new M.OperatorNode('-', 'subtract', [new M.ParenthesisNode(p), new M.ParenthesisNode(q)]);
    if (!c || c.length !== 2 || varsOf(A).length || varsOf(B).length) return inequality(input, A, B, v, start, [[minus(A, X), o1], [minus(X, B), o2]]);
    const r = R('numeric', 'linear-inequalities', input);
    step(r, 'Start', start, 'This is two inequalities at once. Whatever you do to the middle, do to both ends.');
    let lo = A.evaluate(), hi = B.evaluate(); const [k, s] = c;
    if (Math.abs(k) > EPS) { lo -= k; hi -= k; step(r, `${k > 0 ? 'Subtract' : 'Add'} ${nt(Math.abs(k))} ${k > 0 ? 'from' : 'to'} all three parts`, `${nt(lo)} ${OPTEX[o1]} ${linTex(s, v, 0)} ${OPTEX[o2]} ${nt(hi)}`); }
    if (!near(s, 1)) { lo /= s; hi /= s; if (s < 0) { o1 = FLIP[o1]; o2 = FLIP[o2]; } step(r, `Divide all three parts by ${nt(s)}`, `${nt(lo)} ${OPTEX[o1]} ${v} ${OPTEX[o2]} ${nt(hi)}`, s < 0 ? 'You divided by a negative number, so flip both signs.' : ''); }
    if (o1[0] === '>') { [lo, hi] = [hi, lo]; [o1, o2] = [FLIP[o2], FLIP[o1]]; step(r, 'Write it with the smaller number first', `${nt(lo)} ${OPTEX[o1]} ${v} ${OPTEX[o2]} ${nt(hi)}`); }
    if (lo > hi || (near(lo, hi) && (o1 + o2) !== '<=<=')) { r.answer = '\\text{Does not have a solution}'; r.answerText = 'does not have a solution'; return r; }
    step(r, 'Write the answer in interval notation', `${o1 === '<=' ? '[' : '('}${nt(lo)}, ${nt(hi)}${o2 === '<=' ? ']' : ')'}`);
    r.answer = `${nt(lo)} ${OPTEX[o1]} ${v} ${OPTEX[o2]} ${nt(hi)}`; r.answerText = `${ns(lo)} ${o1} ${v} ${o2} ${ns(hi)}`;
    r.similar = { gen: 'inequality' };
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
    if (target <= 0) { step(r, 'An exponential is always positive', `${tex(pw)} > 0`, 'So it does not have a real solution.'); r.answer = '\\text{Does not have a real solution}'; r.answerText = 'does not have a real solution'; return r; }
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
    const lcdN = parse(lcd);
    const q = toRational(new M.OperatorNode('-', 'subtract', [L, Rn]), v), lcdC = polyCoeffs(lcdN, v);
    const c = q && lcdC && (q.n.every((x) => x === 0) ? [0] : pDivExact(pMul(q.n, lcdC), q.d));
    if (!c) return null;
    const r = R('rational', 'rational-equations', input);
    step(r, 'Start', startTex);
    const excluded = polyRoots(lcdC);
    step(r, 'Note values that make a denominator zero', excluded.length ? `${v} \\ne ${excluded.map(nt).join(',\\ ')}` : '\\text{none}', 'These can never be solutions.');
    step(r, `Multiply both sides by the common denominator ${tex(lcdN)}`, `${polyTex(c, v)} = 0`, 'Every fraction cancels, leaving a polynomial equation.');
    let roots = [];
    if (c.length === 1 && Math.abs(c[0]) < EPS) {
      const but = excluded.map(nt).join(',\\ ');
      r.answer = `\\text{All real numbers}${but ? `\\text{ except } ${but}` : ''}`; r.answerText = `all real numbers${excluded.length ? ' except ' + excluded.map(ns).join(', ') : ''}`;
      return r;
    }
    if (c.length === 2) { roots = [-c[0] / c[1]]; step(r, `Solve for ${v}`, `${v} = ${nt(roots[0])}`); }
    else if (c.length === 3) { const q = quadratic(input, c, v, `${polyTex(c, v)} = 0`); q.steps.slice(1).forEach((s) => r.steps.push(s)); roots = (q.check && q.check.roots) || []; }
    else if (c.length > 3) { const p = polynomial(input, c, v, `${polyTex(c, v)} = 0`); p.steps.slice(1).forEach((s) => r.steps.push(s)); roots = p.check.roots; }
    const good = roots.filter((x) => !excluded.some((e) => near(e, x)));
    const bad = roots.filter((x) => excluded.some((e) => near(e, x)));
    if (bad.length) step(r, 'Reject extraneous solutions', `${v} = ${bad.map(nt).join(', ')}\\ \\text{makes a denominator 0}`);
    r.answer = good.length ? good.map((x) => `${v} ${ap(x)} ${nt(x)}`).join(' \\quad\\text{or}\\quad ') : '\\text{Does not have a solution}';
    r.answerText = good.map((x) => `${v} ${apS(x)} ${ns(x)}`).join(' or ') || 'does not have a solution';
    if (good.length) r.check = { type: 'roots', v, roots: good };
    return r;
  }

  // Formula with several letters: solve for the chosen (or last-mentioned) variable when it appears linearly
  function solveForVar(r, L, Rn, vars, eq, want) {
    const lone = (n) => stripParen(n).isSymbolNode;
    const v = want || (vars.includes('x') ? 'x' : vars.includes('y') ? 'y' : lone(L) ? varsOf(Rn).slice(-1)[0] : lone(Rn) ? varsOf(L).slice(-1)[0] : vars[vars.length - 1]);
    const diff = parse(`(${L.toString()}) - (${Rn.toString()})`);
    step(r, 'Start', `${tex(L)} ${OPTEX[eq.op]} ${tex(Rn)}`, `Solve for ${v}. Treat the other letters like numbers.`);
    try {
      const a = M.simplify(M.derivative(diff, v));
      if (varsOf(a).includes(v) || near(Number(a.isConstantNode ? a.value : 1), 0)) throw new Error('nonlinear');
      let op = eq.op;
      if (op !== '=') { // the sign only stays or flips for certain when the number in front is known
        if (varsOf(a).length) { r.note = `BoneLore can't tell which way the sign points here, because ${a.toString()} could be positive or negative.`; return r; }
        if (a.evaluate() < 0) op = FLIP[op];
      }
      const zero = {}; zero[v] = 0;
      const b = M.simplify(diff.transform((n) => (n.isSymbolNode && n.name === v ? new M.ConstantNode(0) : n)));
      step(r, `Collect the ${v} terms on one side and everything else on the other`, `${tex(pretty(a))}\\,${v} ${OPTEX[eq.op]} ${tex(pretty(M.simplify(new M.OperatorNode('-', 'unaryMinus', [b]))))}`);
      const sol = pretty(M.simplify(new M.OperatorNode('/', 'divide', [new M.OperatorNode('-', 'unaryMinus', [b]), a])));
      step(r, `Divide both sides by ${tex(pretty(a))}`, `${v} ${OPTEX[op]} ${tex(sol)}`, op !== eq.op ? 'You divided by a negative number, so flip the inequality sign.' : '');
      r.answer = `${v} ${OPTEX[op]} ${tex(sol)}`; r.answerText = `${v} ${op} ${sol.toString()}`;
    } catch (e) {
      r.note = `BoneLore can rearrange formulas where ${v} appears to the first power. Try a numeric value for the other letters.`;
    }
    return r;
  }

  /* ---------- systems ---------- */
  function system(input, eqs) {
    const parsed = eqs.map((e) => { const s = splitEq(e); return { L: parse(s.lhs), R: parse(s.rhs) }; });
    const vars = [...new Set(parsed.flatMap((p) => [...varsOf(p.L), ...varsOf(p.R)]))].sort();
    const n = parsed.length;
    if (vars.length !== n || n < 2 || n > 4) return null;
    const rows = parsed.map((p) => {
      const c = parse(`(${p.L.toString()}) - (${p.R.toString()})`).compile();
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
        r.answer = consistent ? '\\text{Infinitely many solutions}' : '\\text{Does not have a solution}'; r.answerText = consistent ? 'infinitely many solutions' : 'does not have a solution';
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
      step(r, 'Write the augmented matrix', `\\left[\\begin{array}{${'r'.repeat(n)}|r} ${rows.map((rw) => rw.a.map(nt).join(' & ') + ' & ' + nt(rw.b)).join(' \\\\ ')} \\end{array}\\right]`);
      const m = A.map((row, i) => [...row, b[i]]), size = Math.max(...m.flat().map(Math.abs)); let rank = 0;
      for (let col = 0; col < n && rank < n; col++) {
        let best = rank; for (let i = rank; i < n; i++) if (Math.abs(m[i][col]) > Math.abs(m[best][col])) best = i;
        if (Math.abs(m[best][col]) <= 1e-10 * size) continue;
        [m[rank], m[best]] = [m[best], m[rank]]; const p = m[rank][col]; m[rank] = m[rank].map((x) => x / p);
        m.forEach((row, i) => { if (i !== rank) { const f = row[col]; m[i] = row.map((x, j) => x - f * m[rank][j]); } });
        rank++;
      }
      if (rank < n) {
        const clash = m.slice(rank).some((row) => Math.abs(row[n]) > 1e-9 * size);
        step(r, 'Use row operations (Gaussian elimination)', clash ? `0 = ${nt(m.slice(rank).find((row) => Math.abs(row[n]) > 1e-9 * size)[n])}` : '0 = 0', clash ? 'One row turns into something false, so the system does not have a solution.' : 'One equation is made from the others, so it does not add anything new: infinitely many solutions.');
        r.answer = clash ? '\\text{Does not have a solution}' : '\\text{Infinitely many solutions}'; r.answerText = clash ? 'does not have a solution' : 'infinitely many solutions';
        r.similar = { gen: 'system' };
        return r;
      }
      const sol = m.map((row) => snap(row[n]));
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
    const node = parse(exprStr);
    if (!v) { const vs = varsOf(node); v = vs.includes('x') ? 'x' : vs[0] || 'x'; }
    const r = R('derivative', 'derivatives', input);
    step(r, 'Start', `\\frac{d}{d${v}}\\left[${tex(node)}\\right]`);
    const out = [];
    explainDerivative(node, v, out, 0);
    out.forEach((s) => r.steps.push({ title: plainTitle(s.title), tex: s.tex, note: s.note || '' }));
    const raw = M.derivative(node, v);
    let ans = pretty(M.simplify(raw));
    const top = stripParen(node);
    if (top.isOperatorNode && top.fn === 'divide' && !isConstIn(top.args[1], v)) {
      const f = stripParen(top.args[0]), g = stripParen(top.args[1]);
      try {
        const numer = parse(`(${M.derivative(f, v).toString()})*(${g.toString()}) - (${f.toString()})*(${M.derivative(g, v).toString()})`);
        const pc = polyCoeffs(numer, v);
        const numT = pc ? polyText(pc, v) : M.simplify(numer).toString();
        step(r, 'Substitute and expand the top', `\\frac{${pc ? polyTex(pc, v) : tex(M.simplify(numer))}}{\\left(${tex(g)}\\right)^{2}}`);
        ans = pretty(parse(`(${numT.replace(/(\d)([a-z])/g, '$1*$2')}) / (${g.toString()})^2`));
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
    // a power of a straight line: (2x + 1)^10, 1/(x + 1), 1/(x + 1)^2
    let base = null, pw = null;
    if (f.isOperatorNode && f.fn === 'pow' && isConstIn(f.args[1], v)) { base = stripParen(f.args[0]); pw = f.args[1].evaluate(); }
    else if (f.isOperatorNode && f.fn === 'divide' && isConstIn(f.args[0], v)) { const q = stripParen(f.args[1]); if (q.isOperatorNode && q.fn === 'pow' && isConstIn(q.args[1], v)) { base = stripParen(q.args[0]); pw = -q.args[1].evaluate(); } else { base = q; pw = -1; } }
    const line = base && !(isInt(pw) && pw > 0 && pw <= 3) ? linearInside(base, v) : null;
    if (line && typeof pw === 'number') {
      const a = line[1], u = tex(base), sub = `u-substitution with u = ${base.toString()}`;
      if (near(pw, -1)) return { tex: `${near(a, 1) ? '' : `\\frac{1}{${nt(a)}}`}\\ln\\left|${u}\\right|`, str: `1/(${ns(a)})*log(abs(${base.toString()}))`, rule: `Reciprocal rule (${sub})` };
      const m = pw + 1; return { tex: `\\frac{\\left(${u}\\right)^{${nt(m)}}}{${nt(a * m)}}`, str: `(${base.toString()})^(${ns(m)})/(${ns(a * m)})`, rule: `Power rule (${sub})` };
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
    const node = parse(exprStr);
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
      let one; try { one = pretty(M.simplify(parse(`(${ns(k)})*(${a.str})`))); } catch (e) { one = null; }
      step(r, a.rule, `\\int ${near(k, 1) ? '' : near(k, -1) ? '-' : nt(k)}${tex(f)}\\,d${v} = ${one ? tex(one) : a.tex}`);
      texParts.push(`${texParts.length ? (k < 0 ? '-' : '+') : (k < 0 ? '-' : '')}${near(Math.abs(k), 1) ? '' : nt(Math.abs(k))}${a.tex.startsWith('-') && !near(Math.abs(k),1) ? '\\left(' + a.tex + '\\right)' : a.tex}`);
      strParts.push(`(${ns(k)})*(${a.str})`);
    }
    let F;
    try { F = pretty(M.simplify(parse(strParts.join(' + ')))); } catch (e) { F = parse(strParts.join(' + ')); }
    const FT = tex(F);
    // check by differentiating
    const ok = [0.7, 1.3, 2.1].every((x) => { const s = {}; s[v] = x; try { return near(M.derivative(F, v).evaluate(s), node.evaluate(s), 1e-5); } catch (e) { return true; } });
    if (bounds) {
      // The rule F(b) − F(a) only works when the function has a value the whole way from a to b.
      const lo = Math.min(...bounds), hi = Math.max(...bounds), q = toRational(node, v), g = f1(node, v), wide = Math.max(1, hi - lo) * 1e-9;
      const bad = q ? polyRoots(q.d).filter((x) => x >= lo - wide && x <= hi + wide && !isFinite(g(x))) : [];
      if (bad.length) {
        step(r, `Look for breaks between ${nt(lo)} and ${nt(hi)}`, bad.map((x) => `${v} = ${nt(x)}`).join(',\\ '), 'The function shoots off to infinity there, so F(b) − F(a) does not give the area.');
        r.answer = '\\text{Diverges}'; r.answerText = 'diverges'; r.note = `This integral does not have a value, because the function is undefined at ${v} = ${bad.map(ns).join(', ')}.`; r.topic = 'definite-integrals'; r.similar = { gen: 'integral' };
        return r;
      }
      const Fv = (x) => { const s = {}; s[v] = x; return F.evaluate(s); };
      const val = Fv(bounds[1]) - Fv(bounds[0]);
      if (typeof val !== 'number' || !isFinite(val)) { r.note = `The function or its antiderivative does not have a real value on all of ${ns(lo)} to ${ns(hi)}.`; r.topic = 'definite-integrals'; return r; }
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
    const s = input.toLowerCase().replace(/,/g, '').replace(/\$\s*(?=[\d.])/g, '').replace(/(\d)\s*percent\b/g, '$1%')
      .replace(/(?:what is\s+)?(-?[\d.]+)\s+as an?\s+percent(?:age)?\s+of\s+(-?[\d.]+)/, '$1 is what percent of $2')
      .replace(/what\s+percent(?:age)?\s+of\s+(-?[\d.]+)\s+is\s+(-?[\d.]+)/, '$2 is what percent of $1')
      .replace(/(-?[\d.]+)\s*%\s*of\s+what(?:\s+number)?\s+is\s+(-?[\d.]+)/, '$2 is $1% of what')
      .replace(/^\s*what(?:'|’)?s\s+|^\s*(?:what\s+is|find|calculate)\s+(?=-?[\d.]+\s*%\s*of)/, '');
    const byZero = (why) => { r.answer = '\\text{Undefined}'; r.answerText = 'undefined'; r.note = why; return r; };
    let m;
    const r = R('percent', 'percent', input);
    if ((m = s.match(/^\s*(-?[\d.]+)\s*%\s*of\s*(-?[\d.]+)\s*(?:=\s*\??)?[\s.?]*$/)) && !/what/.test(s)) {
      const p = +m[1], n = +m[2];
      step(r, 'Change the percent to a decimal', `${p}\\% = \\frac{${p}}{100} = ${fmtDec(p / 100)}`, '"Percent" means "out of 100".');
      step(r, '"Of" means multiply', `${fmtDec(p / 100)} \\times ${fmtDec(n)} = ${fmtDec(p / 100 * n)}`);
      r.answer = fmtDec(p * n / 100); r.answerText = String(Number((p * n / 100).toPrecision(10)));
      r.check = { type: 'value', value: p * n / 100, unit: '' };
    } else if ((m = s.match(/(-?[\d.]+)\s*is\s*what\s*(?:percent|%)\s*of\s*(-?[\d.]+)/))) {
      const a = +m[1], b = +m[2];
      if (b === 0) return byZero('A percent of 0 is always 0, so this does not have an answer.');
      step(r, 'Translate', `${a} = p \\times ${b}`, '"Is" means equals, "of" means multiply.');
      step(r, `Divide both sides by ${b}`, `p = \\frac{${a}}{${b}} = ${fmtDec(a / b)}`);
      step(r, 'Change the decimal to a percent (multiply by 100)', `${fmtDec(a / b)} = ${fmtDec(a / b * 100)}\\%`);
      r.answer = `${fmtDec(a / b * 100)}\\%`; r.answerText = `${Number((a / b * 100).toPrecision(10))}%`;
      r.check = { type: 'value', value: a / b * 100, unit: '%' };
    } else if ((m = s.match(/(-?[\d.]+)\s*is\s*(-?[\d.]+)\s*%\s*of\s*what/))) {
      const a = +m[1], p = +m[2];
      if (p === 0) return byZero('0% of any number is 0, so this does not have an answer.');
      step(r, 'Translate', `${a} = ${fmtDec(p / 100)} \\times n`, '"Is" means equals, "of" means multiply.');
      step(r, `Divide both sides by ${fmtDec(p / 100)}`, `n = \\frac{${a}}{${fmtDec(p / 100)}} = ${fmtDec(a / (p / 100))}`);
      r.answer = fmtDec(a / (p / 100)); r.answerText = String(Number((a / (p / 100)).toPrecision(10)));
      r.check = { type: 'value', value: a / (p / 100), unit: '' };
    } else if ((m = s.match(/percent (?:change|increase|decrease)\s*from\s*(-?[\d.]+)\s*to\s*(-?[\d.]+)/))) {
      const a = +m[1], b = +m[2];
      if (a === 0) return byZero('Percent change compares with the starting number, and dividing by 0 is undefined.');
      step(r, 'Percent change formula', `\\frac{\\text{new} - \\text{old}}{\\text{old}} \\times 100\\%`);
      step(r, 'Substitute', `\\frac{${b} - ${a}}{${a}} \\times 100\\% = \\frac{${fmtDec(b - a)}}{${a}} \\times 100\\%`);
      step(r, 'Compute', `${fmtDec((b - a) / a * 100)}\\%`, b > a ? 'Positive: an increase.' : 'Negative: a decrease.');
      r.answer = `${fmtDec((b - a) / a * 100)}\\%`; r.answerText = `${Number(((b - a) / a * 100).toPrecision(10))}%`;
      r.check = { type: 'value', value: (b - a) / a * 100, unit: '%' };
    } else return null;
    r.similar = { gen: 'percent' };
    return r;
  }

  /* ---------- main entry ---------- */
  const NEEDS = 'Type a problem after the word, such as "factor x^2 + 5x + 6" or "derivative of x^3".';
  const isWord = (t) => /^[A-Za-z]{2,}$/.test(t) && !FNSET.has(t.toLowerCase()) && !CONSTS.has(t) && M[t] === undefined;
  // Words the solver does not know get a plain message. Counting things (5 apples + 3 apples) still works.
  function checkWords(s) {
    if (/[A-Za-z)]\.[A-Za-z]|["'{}\[\]]/.test(s)) throw new Error('Use numbers, single letters such as x, and signs such as + - * / ^ ( ) and =.');
    const bad = (s.match(/\d*\s*[A-Za-z]{2,}\d*/g) || []).filter((t) => isWord(t.replace(/^\d*\s*/, '')));
    if (!bad.length) return;
    const names = [...new Set(bad.map((t) => t.replace(/^\d*\s*/, '')))];
    if (names.length === 1 && bad.every((t) => /^\d/.test(t)) && !SMALLWORDS.has(names[0].toLowerCase())) return;
    throw new Error(`BoneLore does not know the word "${names[0]}". Use numbers, single letters such as x, and signs such as + - * / ^ and =.`);
  }
  // 50% + 25% is 75%, and 50 + 10% is 50 plus 10% of it, the way pocket calculators work.
  function percentSigns(s) {
    if (!/%/.test(s)) return s;
    const pc = '(\\d+(?:\\.\\d+)?|\\.\\d+)\\s*%';
    s = s.replace(new RegExp(`${pc}\\s*of\\s+(?=[\\d.(])`, 'gi'), '($1/100)*');
    s = s.replace(new RegExp(`^${pc}\\s*off\\s*(?:of\\s*)?(\\d+(?:\\.\\d+)?)$`, 'i'), '$2 - $1%').replace(new RegExp(`${pc}\\s*x\\s*(?=\\d)`, 'gi'), '$1% * ');
    if (new RegExp(`^\\s*-?${pc}(?:\\s*[-+]|\\s*$)`).test(s)) return s.replace(new RegExp(pc, 'g'), '($1/100)');
    const m = s.match(new RegExp(`^([^%()]*[-+]\\s*${pc})\\s*([-+].*)$`));
    return m && !/%/.test(m[3]) ? `(${m[1]}) ${m[3]}` : s;
  }

  function solve(raw) {
    let s = plainWords(clean(raw));
    if (!s) throw new Error('Type a problem first.');
    if (/≠|!=/.test(s)) throw new Error('BoneLore solves problems with = < > ≤ or ≥, but not with ≠ yet.');
    const pct = /%/.test(s) || /percent/i.test(s) ? percent(s) : null;
    if (pct) { pct.input = raw; return pct; }
    // On its own in an equation, i is a letter like any other: 2i + 3 = 7
    const loneI = /[=<>]/.test(s) && !/[a-hj-zA-Z]/.test(s.replace(/^solve\s*(for\s+i\s*)?:?/i, '')) && /i/.test(s);
    if (loneI) CONSTS.delete('i');
    try { return route(raw, s); }
    catch (e) { throw /Unexpected type of argument|is not a function; its value|shape mismatch|No access to property|Cannot convert|Undefined function|not supported|Invalid left hand side/.test(e.message) ? new Error('Try one problem at a time, with numbers, single letters such as x, and signs such as + - * / ^ and =.') : e; }
    finally { CONSTS.add('i'); }
  }
  function route(raw, s) {
    let m;
    // derivative
    if ((m = s.match(/^(?:find\s+)?(?:the\s+)?(second\s+)?(?:derivative|differentiate|diff|d\/d([a-z]))\s*(?:of\s*)?(.*)$/i)) && !/^d\/d[a-z]\s*$/.test(s)) {
      const twice = m[1]; let v = m[2], body = m[3], at = null;
      if ((m = s.match(/^diff\((.*),\s*([a-z])\)$/i))) { body = m[1]; v = m[2]; }
      body = body.replace(/\s*(with respect to|wrt)\s*([a-z])\s*$/i, (_, __, vv) => { v = vv; return ''; });
      body = body.replace(/\s*(?:at|when|for)\s+([a-z])\s*=\s*([^=]+)$/i, (_, vv, x) => { v = v || vv; at = x; return ''; });
      body = normalize(body.replace(/^\[|\]$/g, ''));
      if (!body) throw new Error(NEEDS);
      checkWords(body);
      let r = derivative(raw, body, v);
      if (twice) { const two = derivative(raw, r.answerText, v); two.steps.unshift(...r.steps.map((x, i) => (i ? x : { ...x, title: 'Start with the first derivative' }))); r = two; r.kind = 'second'; r.check = null; }
      if (at !== null) {
        const vv = v || varsOfText(body)[0] || 'x', x = parse(at).evaluate(), y = parse(r.answerText).evaluate({ [vv]: x });
        if (typeof y !== 'number' || !isFinite(y)) throw new Error(`The derivative does not have a real value at ${vv} = ${at}.`);
        step(r, `Put ${vv} = ${nt(x)} into the derivative`, nt(y)); r.answer = `f'(${nt(x)}) ${ap(y)} ${nt(y)}`; r.answerText = ns(y); r.kind = 'slope'; r.check = null;
      }
      return r;
    }
    if (/^(?:find\s+)?(?:the\s+)?(?:integral|integrate|antiderivative|∫)/i.test(s)) {
      const B = '(-?(?:\\d+(?:\\.\\d+)?|\\.\\d+)?\\s*\\*?\\s*(?:pi|e)?(?:\\s*\\/\\s*\\d+)?)';
      m = s.match(new RegExp(`^(?:find\\s+)?(?:the\\s+)?(?:integral|integrate|antiderivative|∫)\\s*(?:of\\s*)?(?:from\\s*${B}\\s*to\\s*${B}\\s*(?:of\\s+|\\s))?(.*?)$`, 'i'));
      let body = m[3], v = null; const num = (t) => { const x = parse(t).evaluate(); if (typeof x !== 'number') throw new Error('Type the two ends of the integral as numbers.'); return x; };
      let bounds = m[1] && m[2] ? [num(m[1]), num(m[2])] : null;
      body = body.replace(/^of\s+/i, '').replace(/\s*d([a-z])\s*$/i, (_, vv) => { v = vv; return ''; });
      const fb = body.match(new RegExp(`^(.*?)\\s*from\\s*${B}\\s*to\\s*${B}$`, 'i'));
      if (fb && fb[2] && fb[3]) { body = fb[1].replace(/\s*d([a-z])\s*$/i, (_, vv) => { v = vv; return ''; }); bounds = [num(fb[2]), num(fb[3])]; }
      body = normalize(body);
      if (!body) throw new Error(NEEDS);
      checkWords(body);
      return integral(raw, body, v, bounds);
    }
    let mode = null, want = null;
    if ((m = s.match(/^solve\s+for\s+([a-zA-Z])\s*[:,]?\s*(.*)$/i))) { want = m[1]; s = m[2]; }
    if ((m = s.match(/^(.*[=<>].*?)\s+for\s+([a-zA-Z])$/i))) { want = m[2]; s = m[1]; }
    if ((m = s.match(/^(simplify|expand|factor|evaluate|calculate|compute|solve)\b\s*:?\s*(.*)$/i))) { mode = m[1].toLowerCase(); s = m[2]; }
    if (!s) throw new Error(NEEDS);
    if (/^[fgh]\s*\(\s*[a-z]\s*\)\s*=/.test(s)) throw new Error('This names a function, so there is nothing to solve yet. Type the right side alone, or "derivative of" and then the right side.');
    if ((m = s.match(/^([\w.]+)\s*:\s*([\w.]+)\s*=\s*([\w.]+)\s*:\s*([\w.]+)$/))) s = `(${m[1]})/(${m[2]}) = (${m[3]})/(${m[4]})`; // 3:4 = x:8
    s = normalize(percentSigns(s));
    const done = (r) => { r.src = s; return r; }; // the problem as the solver read it, for the working-backward check and the graph
    // "evaluate 2x+1 when x = 3", "2x+1, x=3" or "x^2 + y when x = 2, y = 3"
    const value = '[a-zA-Z]\\s*=\\s*[^=<>,]+?';
    if ((m = s.match(new RegExp(`^([^=<>]*?)(?:\\s+(?:when|at|for|if)\\s+|,\\s*)(${value}(?:\\s*(?:,|and)\\s*${value})*)$`, 'i'))) && m[1]) {
      checkWords(m[1]);
      const node = parse(m[1]), given = m[2].split(/\s*(?:,|\band\b)\s*/i).map((p) => p.split('=').map((t) => t.trim()));
      let subbed = node;
      given.forEach(([v, t]) => { const val = parse(t), k = val.evaluate(); if (typeof k !== 'number' || !isFinite(k)) throw new Error(`BoneLore needs a number for ${v}.`); const put = varsOf(val).length || /pi|e/.test(t) ? val : atomFrom(isInt(k) ? Math.round(k) : toFrac(k) && /\//.test(t) ? M.fraction(toFrac(k).n, toFrac(k).d) : k); subbed = subbed.transform((n) => (n.isSymbolNode && n.name === v ? (put.isConstantNode ? put : new M.ParenthesisNode(put)) : n)); });
      const say = given.map(([v, t]) => `${v} = ${t}`).join(' and '), left = varsOf(subbed).length;
      const r = left ? simplifyExpr(raw, subbed, null) : arithmetic(raw, subbed);
      r.steps[0].title = left ? 'Now simplify' : 'Now follow the order of operations';
      r.steps.unshift({ title: `Substitute ${say}`, tex: `${tex(node)} \\;\\to\\; ${tex(subbed)}`, note: `Replace every ${given.map((g) => g[0]).join(' and ')} with the number. Negative numbers go in parentheses.` });
      r.topic = 'evaluate-expressions'; r.similar = { gen: 'evaluate' };
      return r;
    }
    if (/\bor\b/.test(s) && /=/.test(s)) throw new Error('This already lists the answers. Type one equation to solve, such as x^2 - 5x + 6 = 0.');
    const parts = s.split(/\s*(?:;|\n|,(?![^(]*\))|\band\b)\s*/).filter(Boolean);
    if (parts.length >= 2 && parts.every((p) => /=/.test(p))) {
      parts.forEach(checkWords);
      try { const r = system(raw, parts); if (r) return done(r); } catch (e) { /* fall through */ }
      throw new Error('BoneLore solves systems of 2 to 4 linear equations with the same number of variables.');
    }
    checkWords(s);
    if ((m = s.match(/^([^<>=]+)(<=|>=|<|>)([^<>=]+)(<=|>=|<|>)([^<>=]+)$/))) return done(between(raw, m, want));
    const eq = splitEq(s);
    if (eq) {
      if (!eq.lhs || !eq.rhs) throw new Error('Both sides of the equation need something on them.');
      if (/[=<>]/.test(eq.rhs)) throw new Error('Type one equation at a time, with one = sign. Put a comma between the equations of a system.');
      eq.want = want;
      return done(solveEquation(raw, eq));
    }
    const node = parse(s);
    const vars = varsOf(node);
    if (!vars.length) {
      const r = arithmetic(raw, node); r.similar = { gen: 'arithmetic' };
      if (mode === 'factor' && r.value !== undefined) primeFactors(r);
      if (/^\s*[\d.]+\s*%(?:\s*[-+]\s*[\d.]+\s*%)+\s*$/.test(clean(raw)) && r.value !== undefined) r.answer += ` = ${fmtDec(r.value * 100)}\\%`;
      return done(r);
    }
    return done(simplifyExpr(raw, node, mode === 'factor' ? 'factor' : mode === 'expand' ? 'expand' : null));
  }
  function primeFactors(r) { // factor 12 → 2^2 · 3
    let n = r.value; const out = []; if (!Number.isInteger(n) || n < 2 || n > 1e12) return;
    for (let p = 2; p * p <= n; p++) { let k = 0; while (n % p === 0) { n /= p; k++; } if (k) out.push(k > 1 ? `${p}^{${k}}` : `${p}`); }
    if (n > 1) out.push(String(n));
    if (out.length === 1 && !/\^/.test(out[0])) { r.note = `${r.value} is a prime number: only 1 and ${r.value} divide it.`; return; }
    step(r, 'Divide by prime numbers until only primes are left', `${r.value} = ${out.join(' \\cdot ')}`); r.answer = out.join(' \\cdot '); r.answerText = out.join(' * ').replace(/[{}]/g, ''); r.check = null; r.topic = 'factoring';
  }

  // Did the learner finish? A factored answer is a product with every piece as small as it goes; an expanded one is a plain sum of different powers.
  function isFactored(node, original, vars) {
    const pieces = (n) => { n = stripParen(n); if (n.isOperatorNode && n.fn === 'multiply') return n.args.flatMap(pieces); if (n.isOperatorNode && n.fn === 'unaryMinus') return pieces(n.args[0]); if (n.isOperatorNode && n.fn === 'pow' && !varsOf(n.args[1]).length) return pieces(n.args[0]); return [n]; };
    const mine = pieces(node).filter((n) => varsOf(n).length);
    if (!vars || vars.length !== 1) return mine.length > 1 || node.fn === 'pow';
    const whole = polyCoeffs(original, vars[0]), f = whole && factorParts(whole);
    if (!f) return mine.length > 1;
    const biggest = Math.max(f.low ? 1 : 0, ...f.factors.map((x) => x[0].length - 1));
    return mine.every((n) => { const c = polyCoeffs(n, vars[0]); if (!c || c.length - 1 > biggest) return false; const g = c.every(isInt) ? c.reduce((x, y) => gcd(x, Math.round(y)), 0) : 1; return g <= 1 && !(c.length > 2 && Math.abs(c[0]) < EPS); });
  }
  function isExpanded(node, vars) {
    const terms = (n) => { n = stripParen(n); return n.isOperatorNode && ['add', 'subtract'].includes(n.fn) ? n.args.flatMap(terms) : n.isOperatorNode && n.fn === 'unaryMinus' ? terms(n.args[0]) : [n]; };
    const seen = new Set();
    return terms(node).every((t) => { let sum = false; t.traverse((n) => { if (n.isOperatorNode && ['add', 'subtract'].includes(n.fn)) sum = true; }); const mp = mpoly(t, vars || ['x']); if (sum || !mp) return false; const k = Object.keys(mp).join(); if (seen.has(k)) return false; seen.add(k); return true; });
  }

  /* ---------- checking a learner's own line (side-by-side practice) ---------- */
  function checkLine(problem, line) {
    const out = { ok: false, done: false, msg: '' };
    const c = problem.check || {}, names = c.vars || (c.v ? [c.v] : []);
    let s = clean(line);
    if (names.length && names.every((v) => v !== v.toUpperCase()) && !names.some((v) => new RegExp(`(^|[^a-z])${v}([^a-z]|$)`).test(s))) s = names.reduce((t, v) => t.replace(new RegExp(`(^|[^A-Za-z])${v.toUpperCase()}(?![A-Za-z])`, 'g'), `$1${v}`), s); // X = 5 is x = 5
    if (c.unit !== undefined) s = s.replace(/\s*percent$/i, '%').replace(/\$/g, '');
    s = normalize(s);
    if (!s) return out;
    try {
      if (c.type === 'ineq') {
        const eq = splitEq(s);
        if (!eq || eq.op === '=') { out.msg = 'Keep the inequality sign in each step.'; return out; }
        const L = parse(eq.lhs), Rn = parse(eq.rhs);
        const truth = (x) => { const sc = {}; sc[c.v] = x; const p = L.evaluate(sc), q = Rn.evaluate(sc); return { '<': p < q - 1e-12, '>': p > q + 1e-12, '<=': p <= q + 1e-9, '>=': p >= q - 1e-9 }[eq.op]; };
        const want = (x) => ({ '<': x < c.sol - 1e-12, '>': x > c.sol + 1e-12, '<=': x <= c.sol + 1e-9, '>=': x >= c.sol - 1e-9 }[c.op]);
        const pts = [c.sol, c.sol - 0.5, c.sol + 0.5, c.sol - 7, c.sol + 7];
        out.ok = pts.every((x) => truth(x) === want(x));
        out.done = out.ok && eq.lhs.replace(/\s/g, '') === c.v && !varsOf(Rn).length;
        out.msg = out.ok ? (out.done ? 'Solved! That matches the answer.' : 'Good step. Same solution set.') : 'Not quite. Did you flip the sign when multiplying or dividing by a negative?';
        return out;
      }
      if (c.type === 'roots') {
        const both = (t) => (/±|\+\/-|\+-/.test(t) ? [t.replace(/±|\+\/-|\+-/, /=\s*(?:±|\+\/-|\+-)/.test(t) ? '' : '+'), t.replace(/±|\+\/-|\+-/, '-')] : [t]);
        const pieces = s.split(/\s*(?:\bor\b|\band\b|,|;)\s*/).filter(Boolean).flatMap(both).map((t, i, all) => (i && !/=/.test(t) && all[0].includes('=') ? `${c.v}=${t}` : t));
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
        const L = parse(eq.lhs), Rn = parse(eq.rhs);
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
        let text = s.replace(/^.*=\s*/, ''), sign = false;
        if (c.unit !== undefined && /%$/.test(text)) { sign = true; text = text.slice(0, -1).trim(); }
        const node = parse(text);
        const val = node.evaluate();
        if (sign && c.unit === '') { out.msg = near(Number(val), c.value, 1e-6) ? 'Right number, but this answer is an amount, not a percent. Leave off the % sign.' : 'That doesn\'t match. Turn the percent into a decimal, then multiply.'; return out; }
        out.ok = near(Number(val), c.value, 1e-6);
        const plain = (n) => { n = stripParen(n); return n.isConstantNode || (n.isOperatorNode && n.fn === 'unaryMinus' && plain(n.args[0])); };
        const top = stripParen(node), fraction = (n) => n.isOperatorNode && n.fn === 'divide' && n.args.every(plain);
        out.done = out.ok && (plain(top) || fraction(top) || (top.isOperatorNode && top.fn === 'unaryMinus' && fraction(stripParen(top.args[0]))));
        out.msg = out.ok ? (out.done ? 'Correct!' : 'Right value so far. Keep simplifying.') : c.unit !== undefined ? 'That doesn\'t match. Check which number is the whole and which is the part.' : 'That doesn\'t equal the original expression. Check the order of operations.';
        const dec = text.match(/^-?\d*\.(\d+)$/);
        if (!out.ok && dec && !near(c.value, Number(c.value.toFixed(4)), 1e-12) && Math.abs(Number(text) - c.value) <= 0.5 * 10 ** -dec[1].length * (1 + 1e-9)) { out.ok = out.done = true; out.msg = `Correct! That is rounded to ${dec[1].length} decimal place${dec[1].length > 1 ? 's' : ''}.`; }
        if (!out.ok && c.unit === '%' && !sign && near(Number(val) * 100, c.value, 1e-4)) { out.ok = true; out.msg = 'Right as a decimal or fraction. Now multiply by 100 to write it as a percent.'; }
        return out;
      }
      if (c.type === 'equiv') {
        const a = parse(c.expr), b = parse(s.replace(/^.*=\s*/, ''));
        const real = (z) => (typeof z === 'number' ? z : NaN);
        const seen = [0.31, 1.7, -2.2, 3.9, 2.6].map((x) => { const sc = {}; (c.vars || ['x']).forEach((v, i) => (sc[v] = x + i * 0.37)); return [real(a.evaluate(sc)), real(b.evaluate(sc))]; }).filter(([x, y]) => isFinite(x) || isFinite(y));
        const ok = seen.length > 1 && seen.every(([x, y]) => near(x, y, 1e-6));
        const shape = c.form === 'factor' ? isFactored(b, a, c.vars) : c.form === 'expand' ? isExpanded(b, c.vars) : null;
        out.ok = ok; out.done = ok && (shape === null ? b.toString().length <= M.simplify(a).toString().length + 6 : shape);
        out.msg = ok ? (out.done ? 'Correct!' : c.form === 'factor' ? 'Equal, but not fully factored yet. Write it as things multiplied together.' : c.form === 'expand' ? 'Equal so far. Multiply out every parenthesis and combine like terms.' : 'Equivalent. Keep simplifying.') : 'Not equivalent. Look again at signs and exponents.';
        return out;
      }
      if (c.type === 'antiderivative') {
        const F = parse(s.replace(/\+\s*C\s*$/i, '').replace(/^.*=\s*/, ''));
        const f = parse(c.integrand);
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

  const api = { solve, checkLine, similar, GEN, normalize, clean, evalReal, tex, _toFrac: toFrac };
  if (typeof module !== 'undefined') module.exports = api; else root.BoneloreEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
