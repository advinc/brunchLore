/* BoneLore content: subjects, videos, open books, research sites, calculator guides, science tools.
   Every link is a plain link. Nothing from these sites loads inside BoneLore. */
(function () {
  const KA = (p) => `https://www.khanacademy.org/${p}`;
  const YT = (handle, q) => `https://www.youtube.com/@${handle}/search?query=${encodeURIComponent(q)}`;

  /* Video sources. Each subject lists searches on free channels, so the links always lead to current videos. */
  const CHANNELS = {
    khan: { name: 'Khan Academy', handle: 'khanacademy' },
    leonard: { name: 'Professor Leonard', handle: 'ProfessorLeonard' },
    oct: { name: 'The Organic Chemistry Tutor', handle: 'TheOrganicChemistryTutor' },
    pjmt: { name: 'PatrickJMT', handle: 'patrickjmt' },
    b3: { name: '3Blue1Brown', handle: '3blue1brown' },
    bprp: { name: 'blackpenredpen', handle: 'blackpenredpen' },
    crash: { name: 'CrashCourse', handle: 'crashcourse' },
    mit: { name: 'MIT OpenCourseWare', handle: 'mitocw' },
  };

  const SUBJECTS = [
    { id: 'prealgebra', name: 'Pre-algebra', emoji: '➗', group: 'math', ka: KA('math/pre-algebra'),
      blurb: 'Fractions, decimals, percents, negative numbers and the order of operations.',
      topics: ['order-of-operations', 'fractions', 'percent', 'evaluate-expressions'],
      practice: ['arithmetic', 'percent', 'evaluate'],
      videos: [['khan', 'order of operations'], ['oct', 'fractions'], ['pjmt', 'percent word problems']] },
    { id: 'algebra1', name: 'Algebra 1', emoji: '𝑥', group: 'math', ka: KA('math/algebra'),
      blurb: 'Linear equations and inequalities, slope, systems, polynomials and factoring.',
      topics: ['linear-equations', 'linear-inequalities', 'slope', 'systems', 'polynomials', 'factoring', 'quadratic-equations'],
      practice: ['linear', 'inequality', 'system', 'expand', 'factor', 'quadratic'],
      videos: [['khan', 'solving linear equations'], ['oct', 'algebra 1 review'], ['pjmt', 'factoring trinomials']] },
    { id: 'geometry', name: 'Geometry', emoji: '📐', group: 'math', ka: KA('math/geometry'),
      blurb: 'Angles, triangles, the Pythagorean theorem, area, volume and proofs.',
      topics: [], tools: ['pythagoras', 'circle', 'distance'],
      videos: [['khan', 'pythagorean theorem'], ['oct', 'geometry review'], ['pjmt', 'area of a triangle']] },
    { id: 'algebra2', name: 'Algebra 2 / College algebra', emoji: '📈', group: 'math', ka: KA('math/algebra2'),
      blurb: 'Functions, polynomial and rational equations, radicals, exponentials and logarithms.',
      topics: ['polynomial-equations', 'rational-equations', 'radicals', 'exponential-equations', 'literal-equations'],
      practice: ['quadratic', 'cubic', 'exponential'],
      videos: [['leonard', 'college algebra'], ['oct', 'logarithms'], ['pjmt', 'rational equations']] },
    { id: 'trig', name: 'Trigonometry', emoji: '📏', group: 'math', ka: KA('math/trigonometry'),
      blurb: 'Right-triangle trig, the unit circle, identities and trig equations.',
      topics: ['trig-functions', 'trig-equations'], tools: ['righttri'],
      videos: [['khan', 'unit circle'], ['oct', 'trigonometry'], ['leonard', 'trigonometry']] },
    { id: 'precalc', name: 'Precalculus', emoji: '🔭', group: 'math', ka: KA('math/precalculus'),
      blurb: 'Functions and their graphs, exponential models, and a first look at limits.',
      topics: ['exponential-equations', 'trig-functions', 'polynomial-equations', 'limits'],
      practice: ['exponential', 'cubic'],
      videos: [['leonard', 'precalculus'], ['oct', 'precalculus'], ['khan', 'precalculus']] },
    { id: 'calc1', name: 'Calculus 1', emoji: '∂', group: 'math', ka: KA('math/calculus-1'),
      blurb: 'Limits, derivatives and their rules, and applications of derivatives.',
      topics: ['limits', 'derivatives', 'chain-rule', 'derivatives-trig', 'derivatives-exp'],
      practice: ['derivative'],
      ocw: ['MIT 18.01SC Single Variable Calculus', 'https://ocw.mit.edu/courses/18-01sc-single-variable-calculus-fall-2010/'],
      videos: [['leonard', 'calculus 1'], ['b3', 'essence of calculus'], ['oct', 'derivatives'], ['mit', '18.01']] },
    { id: 'calc2', name: 'Calculus 2', emoji: '∫', group: 'math', ka: KA('math/calculus-2'),
      blurb: 'Integrals, integration techniques, sequences and series.',
      topics: ['integrals', 'definite-integrals', 'integration-techniques'],
      practice: ['integral'],
      videos: [['leonard', 'calculus 2'], ['bprp', 'integration'], ['oct', 'integration by parts']] },
    { id: 'calc3', name: 'Calculus 3', emoji: '🌐', group: 'math', ka: KA('math/multivariable-calculus'),
      blurb: 'Vectors, partial derivatives, multiple integrals and vector calculus.',
      topics: [],
      videos: [['leonard', 'calculus 3'], ['khan', 'multivariable calculus'], ['mit', '18.02']] },
    { id: 'stats', name: 'Statistics', emoji: '📊', group: 'math', ka: KA('math/statistics-probability'),
      blurb: 'Describing data, probability, the normal distribution and regression.',
      topics: ['statistics', 'probability', 'normal', 'regression'], tools: ['stats'],
      videos: [['khan', 'standard deviation'], ['oct', 'statistics'], ['crash', 'statistics']] },
    { id: 'linalg', name: 'Linear algebra', emoji: '🔢', group: 'math', ka: KA('math/linear-algebra'),
      blurb: 'Systems of equations, matrices, vectors, determinants and eigenvalues.',
      topics: ['systems'], practice: ['system'],
      ocw: ['MIT 18.06 Linear Algebra (Gilbert Strang)', 'https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/'],
      videos: [['b3', 'essence of linear algebra'], ['mit', '18.06'], ['khan', 'linear algebra']] },
    { id: 'diffeq', name: 'Differential equations', emoji: '〰️', group: 'math', ka: KA('math/differential-equations'),
      blurb: 'Separable and linear equations, second-order equations and Laplace transforms.',
      topics: [],
      ocw: ['MIT 18.03SC Differential Equations', 'https://ocw.mit.edu/courses/18-03sc-differential-equations-fall-2011/'],
      videos: [['leonard', 'differential equations'], ['b3', 'differential equations'], ['mit', '18.03']] },
    { id: 'physics', name: 'Physics math', emoji: '🪐', group: 'science', ka: KA('science/physics'),
      blurb: 'Units, motion, forces, energy and circuits, with formula solvers that show every step.',
      topics: ['units', 'sig-figs', 'kinematics', 'forces', 'energy', 'circuits', 'density'],
      tools: ['speed', 'kin1', 'kin2', 'kin3', 'newton2', 'weight', 'ke', 'pe', 'ohm', 'power', 'density'],
      videos: [['crash', 'physics'], ['oct', 'physics kinematics'], ['khan', 'physics']] },
    { id: 'chemistry', name: 'Chemistry math', emoji: '⚗️', group: 'science', ka: KA('science/chemistry'),
      blurb: 'Molar mass, moles, stoichiometry, molarity, dilutions and gas laws.',
      topics: ['moles', 'stoichiometry', 'molarity', 'gases', 'units', 'sig-figs'],
      tools: ['molarmass', 'moles', 'molarity', 'dilution', 'idealgas', 'yield'],
      videos: [['oct', 'stoichiometry'], ['crash', 'chemistry'], ['khan', 'chemistry']] },
    { id: 'biology', name: 'Biology math', emoji: '🧬', group: 'science', ka: KA('science/biology'),
      blurb: 'Punnett squares, Hardy-Weinberg, population growth and lab dilutions.',
      topics: ['genetics', 'population-genetics', 'population-growth', 'molarity'],
      tools: ['punnett', 'hardyweinberg', 'expgrowth', 'logistic', 'magnification', 'dilution'],
      videos: [['crash', 'biology'], ['khan', 'hardy weinberg'], ['oct', 'punnett square']] },
  ];

  /* Free textbooks beyond OpenStax. "answers" says what the book itself provides. */
  const MORE_BOOKS = [
    { title: 'Active Calculus', by: 'Matt Boelkins and others', url: 'https://activecalculus.org/', subjects: ['calc1', 'calc2', 'calc3'], answers: 'Activities and exercises; companion books Active Prelude and Active Multi' },
    { title: 'CLP Calculus (UBC)', by: 'Joel Feldman, Andrew Rechnitzer, Elyse Yeager', url: 'https://personal.math.ubc.ca/~CLP/', subjects: ['calc1', 'calc2', 'calc3'], answers: 'Separate problem books with hints, answers and full solutions' },
    { title: 'Linear Algebra', by: 'Jim Hefferon', url: 'https://hefferon.net/linearalgebra/', subjects: ['linalg'], answers: 'Worked answers to every exercise' },
    { title: 'Notes on Diffy Qs', by: 'Jiří Lebl', url: 'https://www.jirka.org/diffyqs/', subjects: ['diffeq'], answers: 'Answers to exercises numbered 101 and up' },
    { title: 'Discrete Mathematics: An Open Introduction', by: 'Oscar Levin', url: 'https://discrete.openmathbooks.org/', subjects: ['linalg', 'prealgebra'], answers: 'Hints and solutions for many exercises' },
    { title: "Paul's Online Math Notes", by: 'Paul Dawkins, Lamar University', url: 'https://tutorial.math.lamar.edu/', subjects: ['algebra1', 'algebra2', 'calc1', 'calc2', 'calc3', 'diffeq'], answers: 'Practice problems with full worked solutions' },
    { title: 'OpenIntro Statistics', by: 'OpenIntro', url: 'https://www.openintro.org/book/os/', subjects: ['stats'], answers: 'Free PDF (choose $0); full solutions are for verified teachers' },
    { title: 'AIM Approved Textbooks', by: 'American Institute of Mathematics', url: 'https://textbooks.aimath.org/textbooks/approved-textbooks', subjects: ['*'], answers: 'A curated list of open math textbooks for every course' },
    { title: 'Open Textbook Library: Mathematics', by: 'University of Minnesota', url: 'https://open.umn.edu/opentextbooks/subjects/mathematics', subjects: ['*'], answers: 'Hundreds of reviewed open textbooks' },
    { title: 'LibreTexts Mathematics', by: 'LibreTexts', url: 'https://math.libretexts.org/', subjects: ['*'], answers: 'Open textbooks for every level, many with exercise answers' },
  ];

  /* The research page. */
  const RESEARCH = [
    { group: 'Tutors and homework help', items: [
      ['Schoolhouse.world', 'https://schoolhouse.world/', 'Free. Live small-group tutoring over video from trained volunteer tutors, started by Khan Academy\'s founder.'],
      ['UPchieve', 'https://upchieve.org/', 'Free. 24/7 online tutors for U.S. students in grades 8 to 12 from lower-income families.'],
      ['Khan Academy', 'https://www.khanacademy.org/', 'Free. Lessons and practice from counting to calculus, with hints on every problem.'],
      ['Tutor.com', 'https://www.tutor.com/', 'Live tutors online. Many public libraries and U.S. military families get it for free; ask your library.'],
      ['Brainfuse', 'https://www.brainfuse.com/', 'Live online tutors, free through many public libraries with a library card.'],
      ['Art of Problem Solving', 'https://artofproblemsolving.com/', 'Free forums and Alcumus practice for strong students; paid classes for math contests.'],
      ['Math Stack Exchange', 'https://math.stackexchange.com/', 'Free. Ask a math question and get answers from mathematicians. Show your own work first.'],
      ['Paul\'s Online Math Notes', 'https://tutorial.math.lamar.edu/', 'Free. Clear notes and worked problems for algebra and calculus, from Lamar University.'],
      ['Purplemath', 'https://www.purplemath.com/', 'Free. Friendly algebra lessons that explain the why.'],
      ['Wyzant', 'https://www.wyzant.com/', 'Paid. Find a private math tutor near you or online and compare prices and reviews.'],
      ['Varsity Tutors', 'https://www.varsitytutors.com/', 'Paid. One-on-one online tutoring in every math subject, plus some free classes.'],
      ['Mathnasium', 'https://www.mathnasium.com/', 'Paid. In-person math learning centers for kids in many countries.'],
      ['Kumon', 'https://www.kumon.com/', 'Paid. Daily worksheet practice at local centers, from early counting up.'],
    ] },
    { group: 'Writing, citing and research skills', items: [
      ['Purdue OWL', 'https://owl.purdue.edu/owl/purdue_owl.html', 'The Online Writing Lab: essays, research papers, APA and MLA citation, avoiding plagiarism.'],
      ['Excelsior OWL', 'https://owl.excelsior.edu/', 'Another free writing lab with videos and exercises on writing and citing.'],
      ['Zotero', 'https://www.zotero.org/', 'Free, open-source tool that collects your sources and builds the bibliography.'],
    ] },
    { group: 'Finding papers and books', items: [
      ['Google Scholar', 'https://scholar.google.com/', 'Search academic papers, theses and books. Look for the [PDF] links for free copies.'],
      ['CORE', 'https://core.ac.uk/', 'Millions of free, open-access research papers.'],
      ['DOAJ', 'https://doaj.org/', 'Directory of Open Access Journals: journals that are free to read.'],
      ['arXiv', 'https://arxiv.org/', 'Free preprints in math, physics, computer science and more.'],
      ['ERIC', 'https://eric.ed.gov/', 'Education research from the U.S. Department of Education.'],
      ['Internet Archive', 'https://archive.org/', 'Free books, old textbooks and the Wayback Machine.'],
      ['Project Gutenberg', 'https://www.gutenberg.org/', 'Free classic books, including old math and science texts.'],
      ['Library of Congress', 'https://www.loc.gov/', 'Free primary sources, books, maps and research guides.'],
    ] },
    { group: 'Math', items: [
      ['OpenStax', 'https://openstax.org/subjects/math', 'Free, peer-reviewed textbooks from Rice University. BoneLore links to these.'],
      ['LibreTexts Math', 'https://math.libretexts.org/', 'Open textbooks for every course.'],
      ['MIT OpenCourseWare', 'https://ocw.mit.edu/', 'Free MIT course materials, lecture videos, problem sets and exams with solutions.'],
      ['Khan Academy', 'https://www.khanacademy.org/math', 'Free lessons and practice from arithmetic to calculus.'],
      ["Paul's Online Math Notes", 'https://tutorial.math.lamar.edu/', 'Clear notes and worked problems for algebra through differential equations.'],
      ['Wolfram MathWorld', 'https://mathworld.wolfram.com/', 'An encyclopedia of math definitions and formulas.'],
      ['NIST Digital Library of Mathematical Functions', 'https://dlmf.nist.gov/', 'The reference for special functions and formulas.'],
      ['OEIS', 'https://oeis.org/', 'The On-Line Encyclopedia of Integer Sequences.'],
      ['Desmos', 'https://www.desmos.com/calculator', 'A free graphing calculator in your browser.'],
      ['GeoGebra', 'https://www.geogebra.org/calculator', 'Free graphing, geometry and CAS calculator.'],
    ] },
    { group: 'Physics', items: [
      ['HyperPhysics', 'http://hyperphysics.phy-astr.gsu.edu/hbase/index.html', 'Georgia State University\'s map of physics concepts and formulas.'],
      ['PhET Simulations', 'https://phet.colorado.edu/', 'Free interactive physics, chemistry, biology and math simulations from CU Boulder.'],
      ['The Physics Classroom', 'https://www.physicsclassroom.com/', 'Tutorials and practice for high school physics.'],
      ['NIST Fundamental Constants', 'https://physics.nist.gov/cuu/Constants/', 'Official values of physical constants.'],
    ] },
    { group: 'Chemistry', items: [
      ['PubChem', 'https://pubchem.ncbi.nlm.nih.gov/', 'Free chemistry database from the U.S. National Library of Medicine.'],
      ['NIST Chemistry WebBook', 'https://webbook.nist.gov/chemistry/', 'Thermochemical and spectral data for thousands of compounds.'],
      ['Chemistry LibreTexts', 'https://chem.libretexts.org/', 'Open chemistry textbooks for every level.'],
      ['Ptable', 'https://ptable.com/', 'An interactive periodic table.'],
    ] },
    { group: 'Biology', items: [
      ['NCBI Bookshelf', 'https://www.ncbi.nlm.nih.gov/books/', 'Free biology and medical textbooks.'],
      ['PubMed', 'https://pubmed.ncbi.nlm.nih.gov/', 'Search biomedical research abstracts.'],
      ['PubMed Central', 'https://www.ncbi.nlm.nih.gov/pmc/', 'Free full-text biomedical papers.'],
      ['Biology LibreTexts', 'https://bio.libretexts.org/', 'Open biology textbooks.'],
      ['HHMI BioInteractive', 'https://www.biointeractive.org/', 'Free biology videos, data activities and lessons.'],
      ['Learn.Genetics', 'https://learn.genetics.utah.edu/', 'University of Utah genetics lessons and simulations.'],
    ] },
  ];

  /* Graphing calculator guides. Keys are written like [2nd] [TRACE]. */
  const CALCULATORS = [
    { id: 'ti84', name: 'TI-84 Plus CE', note: 'Also works on the TI-84 Plus and TI-83 Plus, with small menu differences.', sections: [
      ['Getting around', [
        'Press [2nd] to use the blue (or yellow) label above a key, and [ALPHA] for the green letters.',
        'Use the [(-)] key for a negative number and the [−] key for subtraction. Mixing them up gives ERROR: SYNTAX.',
        'Press [MODE] to switch between RADIAN and DEGREE before any trig problem.',
        'Press [2nd] [ENTER] to bring back the last thing you typed, then fix it instead of retyping.',
        'For fractions, press [ALPHA] [Y=] and pick n/d. To turn a decimal answer into a fraction, press [MATH] and pick ►Frac.',
      ]],
      ['Graph a function', [
        'Press [Y=] and type the function next to Y1. Use [X,T,θ,n] for x.',
        'Press [GRAPH]. If you can\'t see it, press [ZOOM] and pick 6:ZStandard (a −10 to 10 window).',
        'Press [WINDOW] to set Xmin, Xmax, Ymin and Ymax yourself.',
        'Press [TRACE] and the left and right arrows to move along the curve and read points.',
      ]],
      ['Find zeros, maximums, minimums and intersections', [
        'Graph the function first, then press [2nd] [TRACE] to open CALC.',
        'Zero (x-intercept): choose 2:zero. Move the cursor left of the crossing and press [ENTER] (Left Bound), then right of it and [ENTER] (Right Bound), then [ENTER] again (Guess).',
        'Minimum or maximum: choose 3:minimum or 4:maximum and set the bounds the same way.',
        'Intersection of two graphs: put them in Y1 and Y2, choose 5:intersect, press [ENTER] for the first curve, [ENTER] for the second, then move near the crossing and press [ENTER].',
        'This is how you check any equation from BoneLore: put the left side in Y1, the right side in Y2, and find where they intersect.',
      ]],
      ['Tables', [
        'Press [2nd] [WINDOW] (TBLSET) to choose the starting x value and step size.',
        'Press [2nd] [GRAPH] (TABLE) to see x and y values side by side.',
      ]],
      ['Statistics and regression', [
        'Press [STAT], choose 1:Edit, and type your data in L1 (and L2 for paired data).',
        'Mean, median and standard deviation: [STAT], arrow right to CALC, choose 1:1-Var Stats, and pick L1.',
        'Line of best fit: [STAT], CALC, 4:LinReg(ax+b). To see r and r², turn STAT DIAGNOSTICS on in the [MODE] screen.',
        'Normal distribution: [2nd] [VARS] (DISTR), then 2:normalcdf( with lower bound, upper bound, mean and standard deviation.',
      ]],
      ['Calculus tools', [
        'Derivative at a point: [MATH], 8:nDeriv(. Or on a graph, [2nd] [TRACE], 6:dy/dx.',
        'Definite integral: [MATH], 9:fnInt(. Or on a graph, [2nd] [TRACE], 7:∫f(x)dx, then enter the lower and upper limits.',
      ]],
      ['Matrices and systems', [
        'Press [2nd] [x⁻¹] (MATRIX), arrow to EDIT, choose [A], set the size and type the augmented matrix.',
        'Back on the home screen, press [2nd] [x⁻¹], arrow to MATH, choose rref(, then insert [A] from the NAMES list. Each row gives one variable.',
      ]],
    ] },
    { id: 'nspire', name: 'TI-Nspire CX II', note: 'The CAS model can also solve and simplify symbolically.', sections: [
      ['Getting around', [
        'Press [home] and choose New, then add a Calculator page or a Graphs page.',
        'Press [menu] on any page to see what that page can do. [ctrl] [Z] undoes.',
        'Change radians and degrees in [home], Settings, Document Settings.',
      ]],
      ['Graph and analyze', [
        'On a Graphs page, type the function after f1(x)= and press [enter].',
        'Press [menu], Analyze Graph, and pick Zero, Minimum, Maximum or Intersection. Click a lower bound and an upper bound around the point.',
        'Press [menu], Window/Zoom to change the view.',
      ]],
      ['Solve equations', [
        'CAS: on a Calculator page, type solve(x^2-5x+6=0,x) and press [enter].',
        'Non-CAS: [menu], Algebra, Numerical Solve, or use nSolve(.',
        'Systems: [menu], Algebra, Solve System of Linear Equations.',
      ]],
      ['Statistics', [
        'Add a Lists & Spreadsheet page and name a column (for example, data).',
        '[menu], Statistics, Stat Calculations, One-Variable Statistics gives the mean, standard deviation and five-number summary.',
        '[menu], Statistics, Stat Calculations, Linear Regression (mx+b) for a line of best fit.',
      ]],
      ['Calculus', [
        'Press the template key (next to [book]) and choose the derivative or integral template, or type d/dx from the [menu], Calculus list.',
      ]],
    ] },
    { id: 'casio', name: 'Casio fx-9750GIII / fx-CG50', note: 'Menus are the same on both; the fx-CG50 has a color screen.', sections: [
      ['Getting around', [
        'Press [MENU] to pick an app: Run-Matrix for calculations, Graph, Table, Statistics and Equation.',
        'The [F1] to [F6] keys match the tabs along the bottom of the screen.',
        'Press [SHIFT] [MENU] (SET UP) to switch between radians and degrees.',
      ]],
      ['Graph and analyze', [
        '[MENU], Graph. Type the function in Y1 (use [X,θ,T] for x), then press [F6] DRAW.',
        'Press [SHIFT] [F5] (G-SOLV) and pick ROOT, MAX, MIN or INTSECT. Use the arrows to move between answers.',
        '[SHIFT] [F3] (V-WIN) sets the window.',
      ]],
      ['Solve equations', [
        '[MENU], Equation. Choose Simultaneous for systems or Polynomial for quadratics and cubics, set the size, enter the coefficients and press SOLVE.',
        'Equation, Solver handles one equation in one unknown.',
      ]],
      ['Statistics', [
        '[MENU], Statistics. Enter data in List 1.',
        'Press CALC, then 1-VAR for the mean and standard deviation, or REG for regressions.',
      ]],
    ] },
    { id: 'desmos', name: 'Desmos (free online)', note: 'Works in any browser at desmos.com/calculator. Allowed on many state tests.', sections: [
      ['Graph and analyze', [
        'Type y = 2x + 1 (or just 2x + 1) in a line on the left.',
        'Click the curve: gray dots appear at zeros, maximums, minimums and intersections. Click a dot to see its coordinates.',
        'To check an equation, type the left side on one line and the right side on the next. The answers are where the graphs cross.',
        'Type a letter you haven\'t defined, like y = ax^2, and click "add slider" to see how a changes the graph.',
      ]],
      ['Tables and regression', [
        'Click + and choose table. Type x₁ and y₁ values.',
        'On a new line, type y₁ ~ mx₁ + b for a line of best fit. Desmos shows m, b and r².',
      ]],
      ['Calculus', [
        'Define f(x) = x^3, then type f\'(x) to graph the derivative.',
        'Type ∫ (or "int") to get an integral template with limits.',
      ]],
    ] },
    { id: 'geogebra', name: 'GeoGebra (free online)', note: 'geogebra.org/calculator. The CAS app solves symbolically.', sections: [
      ['Graph and analyze', [
        'Type f(x) = x^2 - 4 in the Algebra input.',
        'Type Roots(f, -10, 10), Extremum(f), or Intersect(f, g) to find key points.',
      ]],
      ['Solve and simplify', [
        'Type Solve(x^2 - 5x + 6 = 0) or Solve({2x + 3y = 7, x - y = 1}, {x, y}).',
        'Derivative(f) and Integral(f, 0, 2) work too.',
      ]],
    ] },
  ];

  /* Science and geometry formula tools. solve[v] is a math.js expression for v. */
  const TOOLS = {
    speed: { name: 'Speed', subject: 'physics', topic: 'kinematics', tex: 'v = \\frac{d}{t}', vars: { v: ['speed', 'm/s'], d: ['distance', 'm'], t: ['time', 's'] }, solve: { v: 'd / t', d: 'v * t', t: 'd / v' } },
    kin1: { name: 'Velocity with constant acceleration', subject: 'physics', topic: 'kinematics', tex: 'v = v_0 + at', vars: { v: ['final velocity', 'm/s'], v0: ['initial velocity', 'm/s'], a: ['acceleration', 'm/s²'], t: ['time', 's'] }, solve: { v: 'v0 + a * t', v0: 'v - a * t', a: '(v - v0) / t', t: '(v - v0) / a' } },
    kin2: { name: 'Displacement with constant acceleration', subject: 'physics', topic: 'kinematics', tex: 'd = v_0 t + \\tfrac{1}{2} a t^2', vars: { d: ['displacement', 'm'], v0: ['initial velocity', 'm/s'], a: ['acceleration', 'm/s²'], t: ['time', 's'] }, solve: { d: 'v0 * t + 0.5 * a * t^2', v0: '(d - 0.5 * a * t^2) / t', a: '2 * (d - v0 * t) / t^2' } },
    kin3: { name: 'Velocity squared', subject: 'physics', topic: 'kinematics', tex: 'v^2 = v_0^2 + 2ad', vars: { v: ['final velocity', 'm/s'], v0: ['initial velocity', 'm/s'], a: ['acceleration', 'm/s²'], d: ['displacement', 'm'] }, solve: { v: 'sqrt(v0^2 + 2 * a * d)', v0: 'sqrt(v^2 - 2 * a * d)', a: '(v^2 - v0^2) / (2 * d)', d: '(v^2 - v0^2) / (2 * a)' } },
    newton2: { name: "Newton's second law", subject: 'physics', topic: 'forces', tex: 'F = ma', vars: { F: ['net force', 'N'], m: ['mass', 'kg'], a: ['acceleration', 'm/s²'] }, solve: { F: 'm * a', m: 'F / a', a: 'F / m' } },
    weight: { name: 'Weight', subject: 'physics', topic: 'forces', tex: 'W = mg,\\ g = 9.8\\ \\text{m/s}^2', vars: { W: ['weight', 'N'], m: ['mass', 'kg'] }, solve: { W: 'm * 9.8', m: 'W / 9.8' } },
    ke: { name: 'Kinetic energy', subject: 'physics', topic: 'energy', tex: 'KE = \\tfrac{1}{2} m v^2', vars: { KE: ['kinetic energy', 'J'], m: ['mass', 'kg'], v: ['speed', 'm/s'] }, solve: { KE: '0.5 * m * v^2', m: '2 * KE / v^2', v: 'sqrt(2 * KE / m)' } },
    pe: { name: 'Gravitational potential energy', subject: 'physics', topic: 'energy', tex: 'PE = mgh', vars: { PE: ['potential energy', 'J'], m: ['mass', 'kg'], h: ['height', 'm'] }, solve: { PE: 'm * 9.8 * h', m: 'PE / (9.8 * h)', h: 'PE / (9.8 * m)' } },
    ohm: { name: "Ohm's law", subject: 'physics', topic: 'circuits', tex: 'V = IR', vars: { V: ['voltage', 'V'], I: ['current', 'A'], R: ['resistance', 'Ω'] }, solve: { V: 'I * R', I: 'V / R', R: 'V / I' } },
    power: { name: 'Electric power', subject: 'physics', topic: 'circuits', tex: 'P = IV', vars: { P: ['power', 'W'], I: ['current', 'A'], V: ['voltage', 'V'] }, solve: { P: 'I * V', I: 'P / V', V: 'P / I' } },
    density: { name: 'Density', subject: 'physics', topic: 'density', tex: '\\rho = \\frac{m}{V}', vars: { rho: ['density', 'kg/m³ (or g/mL)'], m: ['mass', 'kg (or g)'], V: ['volume', 'm³ (or mL)'] }, solve: { rho: 'm / V', m: 'rho * V', V: 'm / rho' } },
    moles: { name: 'Moles from mass', subject: 'chemistry', topic: 'moles', tex: 'n = \\frac{m}{M}', vars: { n: ['amount', 'mol'], m: ['mass', 'g'], M: ['molar mass', 'g/mol'] }, solve: { n: 'm / M', m: 'n * M', M: 'm / n' } },
    molarity: { name: 'Molarity', subject: 'chemistry', topic: 'molarity', tex: 'M = \\frac{n}{V}', vars: { M: ['molarity', 'mol/L'], n: ['amount of solute', 'mol'], V: ['volume of solution', 'L'] }, solve: { M: 'n / V', n: 'M * V', V: 'n / M' } },
    dilution: { name: 'Dilution', subject: 'chemistry', topic: 'molarity', tex: 'C_1 V_1 = C_2 V_2', vars: { C1: ['starting concentration', 'M'], V1: ['starting volume', 'mL'], C2: ['final concentration', 'M'], V2: ['final volume', 'mL'] }, solve: { C1: 'C2 * V2 / V1', V1: 'C2 * V2 / C1', C2: 'C1 * V1 / V2', V2: 'C1 * V1 / C2' } },
    idealgas: { name: 'Ideal gas law', subject: 'chemistry', topic: 'gases', tex: 'PV = nRT,\\ R = 0.08206\\ \\tfrac{\\text{L·atm}}{\\text{mol·K}}', vars: { P: ['pressure', 'atm'], V: ['volume', 'L'], n: ['amount', 'mol'], T: ['temperature', 'K'] }, solve: { P: 'n * 0.08206 * T / V', V: 'n * 0.08206 * T / P', n: 'P * V / (0.08206 * T)', T: 'P * V / (n * 0.08206)' } },
    yield: { name: 'Percent yield', subject: 'chemistry', topic: 'stoichiometry', tex: '\\%\\,\\text{yield} = \\frac{\\text{actual}}{\\text{theoretical}} \\times 100', vars: { Y: ['percent yield', '%'], A: ['actual yield', 'g'], T: ['theoretical yield', 'g'] }, solve: { Y: 'A / T * 100', A: 'Y * T / 100', T: 'A / Y * 100' } },
    expgrowth: { name: 'Exponential growth', subject: 'biology', topic: 'population-growth', tex: 'N = N_0 e^{rt}', vars: { N: ['population at time t', 'individuals'], N0: ['starting population', 'individuals'], r: ['growth rate', 'per time unit'], t: ['time', 'time units'] }, solve: { N: 'N0 * e^(r * t)', N0: 'N / e^(r * t)', r: 'log(N / N0) / t', t: 'log(N / N0) / r' } },
    logistic: { name: 'Logistic growth rate', subject: 'biology', topic: 'population-growth', tex: '\\frac{dN}{dt} = rN\\frac{K - N}{K}', vars: { G: ['growth rate dN/dt', 'individuals per time'], r: ['intrinsic growth rate', 'per time'], N: ['population size', 'individuals'], K: ['carrying capacity', 'individuals'] }, solve: { G: 'r * N * (K - N) / K', r: 'G * K / (N * (K - N))' } },
    magnification: { name: 'Microscope magnification', subject: 'biology', topic: 'units', tex: '\\text{total} = \\text{objective} \\times \\text{eyepiece}', vars: { T: ['total magnification', '×'], O: ['objective lens', '×'], E: ['eyepiece (ocular) lens', '×'] }, solve: { T: 'O * E', O: 'T / E', E: 'T / O' } },
    pythagoras: { name: 'Pythagorean theorem', subject: 'geometry', topic: 'radicals', tex: 'a^2 + b^2 = c^2', vars: { a: ['leg a', ''], b: ['leg b', ''], c: ['hypotenuse c', ''] }, solve: { c: 'sqrt(a^2 + b^2)', a: 'sqrt(c^2 - b^2)', b: 'sqrt(c^2 - a^2)' } },
    circle: { name: 'Circle area and circumference', subject: 'geometry', topic: 'evaluate-expressions', tex: 'A = \\pi r^2,\\quad C = 2\\pi r', vars: { r: ['radius', ''], A: ['area', ''] }, solve: { A: 'pi * r^2', r: 'sqrt(A / pi)' } },
    distance: { name: 'Distance between two points', subject: 'geometry', topic: 'radicals', tex: 'd = \\sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}', vars: { d: ['distance', ''], x1: ['x₁', ''], y1: ['y₁', ''], x2: ['x₂', ''], y2: ['y₂', ''] }, solve: { d: 'sqrt((x2 - x1)^2 + (y2 - y1)^2)' } },
    righttri: { name: 'Right-triangle trig (SOH CAH TOA)', subject: 'trig', topic: 'trig-functions', tex: '\\sin\\theta = \\frac{\\text{opp}}{\\text{hyp}},\\ \\cos\\theta = \\frac{\\text{adj}}{\\text{hyp}},\\ \\tan\\theta = \\frac{\\text{opp}}{\\text{adj}}', vars: { opp: ['opposite side', ''], hyp: ['hypotenuse', ''], theta: ['angle θ', 'degrees'] }, solve: { opp: 'hyp * sin(theta deg)', hyp: 'opp / sin(theta deg)', theta: 'asin(opp / hyp) * 180 / pi' } },
  };

  /* Standard atomic weights (IUPAC, rounded) for the molar mass tool. */
  const ATOMIC = { H: 1.008, He: 4.0026, Li: 6.94, Be: 9.0122, B: 10.81, C: 12.011, N: 14.007, O: 15.999, F: 18.998, Ne: 20.180, Na: 22.990, Mg: 24.305, Al: 26.982, Si: 28.085, P: 30.974, S: 32.06, Cl: 35.45, Ar: 39.948, K: 39.098, Ca: 40.078, Sc: 44.956, Ti: 47.867, V: 50.942, Cr: 51.996, Mn: 54.938, Fe: 55.845, Co: 58.933, Ni: 58.693, Cu: 63.546, Zn: 65.38, Ga: 69.723, Ge: 72.630, As: 74.922, Se: 78.971, Br: 79.904, Kr: 83.798, Rb: 85.468, Sr: 87.62, Y: 88.906, Zr: 91.224, Mo: 95.95, Ag: 107.87, Cd: 112.41, Sn: 118.71, Sb: 121.76, I: 126.90, Xe: 131.29, Cs: 132.91, Ba: 137.33, W: 183.84, Pt: 195.08, Au: 196.97, Hg: 200.59, Pb: 207.2, Bi: 208.98, Rn: 222, Ra: 226, U: 238.03 };


  /* Watch feed: channels that teachers, education departments and math societies have recognised.
     Each entry says why it is on the list and links to the source. Videos open on YouTube; nothing is embedded. */
  const BONELORE_CHANNEL = ''; // set to the YouTube handle (without @) once BoneLore's channel is live
  const WATCH = [
    { id: 'khan', name: 'Khan Academy', groups: ['math', 'science'],
      why: 'Free lessons on every school math and science subject. Founder Sal Khan was named to the TIME 100 in 2012.',
      src: 'https://en.wikipedia.org/wiki/Sal_Khan', srcName: 'Wikipedia: Sal Khan' },
    { id: 'woo', name: 'Eddie Woo', search: 'Eddie Woo WooTube', subjects: ['prealgebra', 'algebra1', 'geometry', 'algebra2', 'trig', 'precalc', 'calc1', 'stats'],
      why: 'A Sydney high school math teacher who films his real lessons. Global Teacher Prize top 10 finalist and Australia\'s Local Hero, both in 2018.',
      src: 'https://www.sbs.com.au/news/article/sydney-maths-teacher-behind-wootube-in-worlds-top-10/10m5c0rwp', srcName: 'SBS News, 2018' },
    { id: 'leonard', name: 'Professor Leonard', subjects: ['prealgebra', 'algebra1', 'algebra2', 'precalc', 'calc1', 'calc2', 'calc3', 'stats', 'diffeq'],
      why: 'Full-length college lectures from a California math professor. Featured by the NSW Department of Education in "Maths teachers who became YouTube stars".',
      src: 'https://education.nsw.gov.au/teaching-and-learning/curriculum/mathematics/everyday-maths/careers/maths-teachers-who-became-youtube-stars', srcName: 'NSW Department of Education' },
    { id: 'krista', name: 'Krista King', search: 'Krista King math', subjects: ['algebra1', 'algebra2', 'precalc', 'calc1', 'calc2', 'calc3', 'stats', 'linalg', 'diffeq'],
      why: 'Short, clear worked examples from pre-algebra to calculus. Featured by the NSW Department of Education in the same list.',
      src: 'https://education.nsw.gov.au/teaching-and-learning/curriculum/mathematics/everyday-maths/careers/maths-teachers-who-became-youtube-stars', srcName: 'NSW Department of Education' },
    { id: 'b3', name: '3Blue1Brown', subjects: ['calc1', 'calc2', 'linalg', 'diffeq', 'stats', 'physics'],
      why: 'Animated explanations of why the math works. Its creator co-taught MIT\'s Introduction to Computational Thinking, and the videos have been featured in Quanta Magazine.',
      src: 'https://en.wikipedia.org/wiki/3Blue1Brown', srcName: 'Wikipedia: 3Blue1Brown' },
    { id: 'numberphile', name: 'Numberphile', groups: ['math'], fun: true,
      why: 'Mathematicians talking about numbers and puzzles. Creator Brady Haran won the 2024 Christopher Zeeman Medal for communicating mathematics.',
      src: 'https://www.lms.ac.uk/news/brady-haran-2024-christopher-zeeman-medal', srcName: 'London Mathematical Society' },
    { id: 'standup', name: 'Stand-up Maths', search: 'Stand-up Maths Matt Parker', groups: ['math'], fun: true,
      why: 'Matt Parker\'s funny, careful math videos. He won the 2020 Christopher Zeeman Medal, and the citation names this channel.',
      src: 'https://www.lms.ac.uk/news-entry/17072020-1434/matt-parker-awarded-2020-christopher-zeeman-medal', srcName: 'London Mathematical Society' },
    { id: 'mit', name: 'MIT OpenCourseWare', search: 'MIT OpenCourseWare', subjects: ['calc1', 'calc2', 'calc3', 'linalg', 'diffeq', 'stats', 'physics', 'chemistry', 'biology'],
      why: 'Real MIT lectures and recitations, published free by MIT.',
      src: 'https://ocw.mit.edu/', srcName: 'MIT OpenCourseWare' },
  ];
  const YTS = (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
  window.ML_CONTENT = { WATCH, BONELORE_CHANNEL, YTS, CHANNELS, SUBJECTS, MORE_BOOKS, RESEARCH, CALCULATORS, TOOLS, ATOMIC, YT, KA };
})();
