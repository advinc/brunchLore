"""Build bonelore/data-books.js: OpenStax tables of contents + topic -> textbook section links.

Run from the repo root after making /tmp/os/toc.json with the OpenStax collection files
(github.com/openstax/osbooks-*). Every section link is built from OpenStax's own collection
files, so the URLs match openstax.org exactly.
"""
import json, sys

TOC = json.load(open(sys.argv[1] if len(sys.argv) > 1 else '/tmp/os/toc.json'))
toc = {b['slug']: b for b in TOC}

BOOKS = [
  # slug, short, subject keys, answers note
  ('prealgebra-2e', 'Prealgebra 2e', ['prealgebra']),
  ('elementary-algebra-2e', 'Elementary Algebra 2e', ['algebra1']),
  ('intermediate-algebra-2e', 'Intermediate Algebra 2e', ['algebra2']),
  ('college-algebra-2e', 'College Algebra 2e', ['algebra2', 'precalc']),
  ('algebra-and-trigonometry-2e', 'Algebra and Trigonometry 2e', ['algebra2', 'trig']),
  ('precalculus-2e', 'Precalculus 2e', ['precalc', 'trig']),
  ('calculus-volume-1', 'Calculus Volume 1', ['calc1']),
  ('calculus-volume-2', 'Calculus Volume 2', ['calc2']),
  ('calculus-volume-3', 'Calculus Volume 3', ['calc3']),
  ('introductory-statistics-2e', 'Introductory Statistics 2e', ['stats']),
  ('college-physics-2e', 'College Physics 2e', ['physics']),
  ('university-physics-volume-1', 'University Physics Volume 1', ['physics']),
  ('chemistry-2e', 'Chemistry 2e', ['chemistry']),
  ('biology-2e', 'Biology 2e', ['biology']),
]

TOPICS = {
  'order-of-operations': ('Order of operations', [('prealgebra-2e', '2.2'), ('elementary-algebra-2e', '1.1')]),
  'evaluate-expressions': ('Evaluating expressions', [('prealgebra-2e', '2.2'), ('elementary-algebra-2e', '1.1')]),
  'fractions': ('Fractions', [('prealgebra-2e', '4.2'), ('prealgebra-2e', '4.5'), ('elementary-algebra-2e', '1.5')]),
  'percent': ('Percents', [('prealgebra-2e', '6.1'), ('prealgebra-2e', '6.2'), ('elementary-algebra-2e', '3.2')]),
  'linear-equations': ('Linear equations', [('elementary-algebra-2e', '2.3'), ('elementary-algebra-2e', '2.4'), ('elementary-algebra-2e', '2.5'), ('college-algebra-2e', '2.2')]),
  'linear-inequalities': ('Linear inequalities', [('elementary-algebra-2e', '2.7'), ('intermediate-algebra-2e', '2.5'), ('college-algebra-2e', '2.7')]),
  'literal-equations': ('Solving a formula for a variable', [('elementary-algebra-2e', '2.6'), ('intermediate-algebra-2e', '2.3')]),
  'slope': ('Slope and lines', [('elementary-algebra-2e', '4.4'), ('elementary-algebra-2e', '4.5'), ('elementary-algebra-2e', '4.6')]),
  'systems': ('Systems of equations', [('elementary-algebra-2e', '5.2'), ('elementary-algebra-2e', '5.3'), ('intermediate-algebra-2e', '4.4'), ('college-algebra-2e', '7.6')]),
  'polynomials': ('Polynomials', [('elementary-algebra-2e', '6.1'), ('elementary-algebra-2e', '6.3'), ('elementary-algebra-2e', '6.4'), ('college-algebra-2e', '1.4')]),
  'factoring': ('Factoring', [('elementary-algebra-2e', '7.2'), ('elementary-algebra-2e', '7.3'), ('elementary-algebra-2e', '7.5'), ('college-algebra-2e', '1.5')]),
  'quadratic-equations': ('Quadratic equations', [('elementary-algebra-2e', '10.1'), ('elementary-algebra-2e', '10.3'), ('intermediate-algebra-2e', '9.3'), ('college-algebra-2e', '2.5')]),
  'polynomial-equations': ('Polynomial equations', [('intermediate-algebra-2e', '6.5'), ('college-algebra-2e', '5.4'), ('college-algebra-2e', '5.5')]),
  'rational-equations': ('Rational equations', [('elementary-algebra-2e', '8.6'), ('intermediate-algebra-2e', '7.4'), ('college-algebra-2e', '2.6')]),
  'radicals': ('Radicals', [('elementary-algebra-2e', '9.2'), ('intermediate-algebra-2e', '8.2'), ('college-algebra-2e', '1.3')]),
  'exponential-equations': ('Exponential and log equations', [('intermediate-algebra-2e', '10.5'), ('college-algebra-2e', '6.6'), ('precalculus-2e', '4.6')]),
  'equations-other': ('Other equations', [('college-algebra-2e', '2.6'), ('precalculus-2e', '4.6')]),
  'trig-equations': ('Trig equations', [('algebra-and-trigonometry-2e', '9.5'), ('precalculus-2e', '7.5')]),
  'trig-functions': ('Trig functions', [('algebra-and-trigonometry-2e', '7.2'), ('algebra-and-trigonometry-2e', '7.3'), ('precalculus-2e', '5.2')]),
  'limits': ('Limits', [('calculus-volume-1', '2.2'), ('calculus-volume-1', '2.3')]),
  'derivatives': ('Derivatives', [('calculus-volume-1', '3.2'), ('calculus-volume-1', '3.3')]),
  'derivatives-trig': ('Derivatives of trig functions', [('calculus-volume-1', '3.5'), ('calculus-volume-1', '3.3')]),
  'derivatives-exp': ('Derivatives of exponentials and logs', [('calculus-volume-1', '3.9'), ('calculus-volume-1', '3.6')]),
  'chain-rule': ('The chain rule', [('calculus-volume-1', '3.6'), ('calculus-volume-1', '3.3')]),
  'integrals': ('Antiderivatives and integrals', [('calculus-volume-1', '4.10'), ('calculus-volume-1', '5.4')]),
  'definite-integrals': ('Definite integrals', [('calculus-volume-1', '5.2'), ('calculus-volume-1', '5.3')]),
  'integration-techniques': ('Integration techniques', [('calculus-volume-1', '5.5'), ('calculus-volume-2', '3.1'), ('calculus-volume-2', '3.2'), ('calculus-volume-2', '3.4')]),
  'statistics': ('Mean, median and spread', [('introductory-statistics-2e', '2.5'), ('introductory-statistics-2e', '2.7')]),
  'probability': ('Probability', [('introductory-statistics-2e', '3.3'), ('introductory-statistics-2e', '3.6')]),
  'normal': ('The normal distribution', [('introductory-statistics-2e', '6.1'), ('introductory-statistics-2e', '6.2')]),
  'regression': ('Linear regression', [('introductory-statistics-2e', '12.3')]),
  'units': ('Units and conversions', [('university-physics-volume-1', '1.3'), ('chemistry-2e', '1.6'), ('college-physics-2e', '1.2')]),
  'sig-figs': ('Significant figures', [('university-physics-volume-1', '1.6'), ('chemistry-2e', '1.5')]),
  'kinematics': ('Motion with constant acceleration', [('university-physics-volume-1', '3.4'), ('university-physics-volume-1', '3.5'), ('college-physics-2e', '2.5')]),
  'forces': ("Newton's second law", [('university-physics-volume-1', '5.3'), ('university-physics-volume-1', '6.1'), ('college-physics-2e', '4.3')]),
  'energy': ('Work and energy', [('university-physics-volume-1', '7.2'), ('university-physics-volume-1', '8.3')]),
  'circuits': ("Ohm's law and circuits", [('college-physics-2e', '20.2')]),
  'density': ('Density and pressure', [('university-physics-volume-1', '14.1')]),
  'moles': ('Moles and molar mass', [('chemistry-2e', '3.1')]),
  'stoichiometry': ('Stoichiometry', [('chemistry-2e', '4.3'), ('chemistry-2e', '4.4')]),
  'molarity': ('Molarity and dilution', [('chemistry-2e', '3.3')]),
  'gases': ('The ideal gas law', [('chemistry-2e', '9.2')]),
  'genetics': ('Mendelian genetics', [('biology-2e', '12.1'), ('biology-2e', '12.3')]),
  'population-genetics': ('Population genetics (Hardy-Weinberg)', [('biology-2e', '19.2')]),
  'population-growth': ('Population growth', [('biology-2e', '45.3'), ('precalculus-2e', '4.7')]),
}

def find(slug, num):
    for c in toc[slug]['chapters']:
        for s in c['s']:
            if s['n'] == num:
                return c['n'], s
    raise SystemExit(f'Missing {slug} {num}')

books = []
for slug, short, subj in BOOKS:
    b = toc[slug]
    books.append({'slug': slug, 'title': b['title'], 'short': short, 'subjects': subj,
                  'chapters': [{'n': c['n'], 't': c['t'], 's': [[s['n'], s['t'], s['u']] for s in c['s'] if s['n']]} for c in b['chapters']]})
topics = {}
for key, (name, refs) in TOPICS.items():
    out = []
    for slug, num in refs:
        ch, s = find(slug, num)
        out.append({'book': slug, 'n': s['n'], 't': s['t'], 'u': s['u'], 'ch': ch})
    topics[key] = {'name': name, 'sections': out}
    print(key.ljust(24), ' | '.join(f"{o['book'][:12]} {o['n']} {o['t']}" for o in out))

with open('bonelore/data-books.js', 'w') as f:
    f.write('/* Generated by _tools/bonelore_build.py from OpenStax collection files. Do not edit by hand. */\n')
    f.write('window.ML_BOOKS = ' + json.dumps(books, ensure_ascii=False, separators=(',', ':')) + ';\n')
    f.write('window.ML_TOPICS = ' + json.dumps(topics, ensure_ascii=False, separators=(',', ':')) + ';\n')
