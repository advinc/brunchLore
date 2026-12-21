/* BoneLore Crossroads: where this knowledge comes from. Every outside source the app uses, with its licence.
   Shown at #crossroads. Plain links only; nothing from these sites loads inside BoneLore. */
(function () {
  'use strict';
  const CC = {
    'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/',
    'CC BY 3.0': 'https://creativecommons.org/licenses/by/3.0/',
    'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/',
    'CC BY-SA 3.0': 'https://creativecommons.org/licenses/by-sa/3.0/',
    'CC0': 'https://creativecommons.org/publicdomain/zero/1.0/',
    'Public domain': 'https://creativecommons.org/publicdomain/mark/1.0/',
  };
  const KATEX_MIT = `The MIT License (MIT)

Copyright (c) 2013-2020 Khan Academy and other contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`;

  const GROUPS = [
    { title: 'Content and facts', items: [
      { name: 'OpenStax, Rice University', url: 'https://openstax.org/',
        use: 'Free textbooks. BoneLore links each problem to the matching chapter and section, using the books\u2019 own titles and page names.',
        licence: 'Creative Commons; each book shows its own licence (most are CC BY 4.0)', licenceUrl: 'https://openstax.org/license' },
      { name: 'Wikipedia', url: 'https://en.wikipedia.org/',
        use: 'Read-more links for the patterns, equations, mathematicians and history timeline in Wonders.',
        licence: 'CC BY-SA 4.0', licenceUrl: CC['CC BY-SA 4.0'] },
      { name: 'Encyclopaedia Britannica', url: 'https://www.britannica.com/',
        use: 'A \u201cBritannica\u201d link on every mathematician in Wonders.', licence: 'Linked only' },
      { name: 'MacTutor History of Mathematics, University of St Andrews', url: 'https://mathshistory.st-andrews.ac.uk/',
        use: 'Listed with other encyclopedias, archives and libraries under \u201cWhere to read more\u201d in Wonders.', licence: 'Linked only' },
      { name: 'IUPAC standard atomic weights (CIAAW)', url: 'https://www.ciaaw.org/atomic-weights.htm',
        use: 'Rounded atomic weights for the molar mass tool in Subjects.', licence: 'Scientific facts' },
      { name: 'Khan Academy, MIT OpenCourseWare and free YouTube channels', url: 'https://www.khanacademy.org/',
        use: 'Watch links search Khan Academy, Professor Leonard, The Organic Chemistry Tutor, PatrickJMT, 3Blue1Brown, blackpenredpen, CrashCourse and MIT OpenCourseWare. They open outside BoneLore.',
        licence: 'Linked only' },
      { name: 'Free research library', url: '#research',
        use: 'The Research page lists free sites for writing, citing, papers and science (for example NIST, PubChem, LibreTexts, arXiv). BoneLore links to them and does not copy them.',
        licence: 'Linked only', inside: true },
    ] },
    { title: 'Pictures', portraits: true, items: [
      { name: 'Wikimedia Commons', url: 'https://commons.wikimedia.org/',
        use: 'Portraits of mathematicians in Wonders. Each one is captioned under the picture; the full list is below.',
        licence: 'Public domain, CC0, CC BY 3.0, CC BY 4.0 or CC BY-SA 4.0, as listed for each picture' },
      { name: 'Drawn in BoneLore', use: 'Every pattern and graph is drawn on your device by BoneLore itself.' },
    ] },
    { title: 'Data and services', items: [
      { name: 'brunchlore.com', url: 'https://brunchlore.com/bonelore/',
        use: 'The math wonders, book lists, videos, research links and calculator guides can update from brunchlore.com/bonelore/data/ between app versions.' },
      { name: 'Apple Game Center', url: 'https://developer.apple.com/game-center/',
        use: 'Achievements and leaderboards, only when you sign in to Game Center.' },
      { name: 'Apple App Store', url: 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/',
        use: 'The Game Night Pass subscription, through Apple\u2019s own sheet.' },
    ] },
    { title: 'Open-source code', items: [
      { name: 'KaTeX', url: 'https://katex.org/',
        use: 'Draws the math in every step, answer and equation, with its own fonts.',
        licence: 'MIT License', licenceUrl: 'https://github.com/KaTeX/KaTeX/blob/main/LICENSE', notice: KATEX_MIT },
      { name: 'math.js', url: 'https://mathjs.org/',
        use: 'Works out numbers, graphs and checks for the solver and calculators.',
        licence: 'Apache License 2.0', licenceUrl: 'https://www.apache.org/licenses/LICENSE-2.0',
        notice: 'math.js, Copyright (C) Jos de Jong and contributors. Licensed under the Apache License, Version 2.0. A copy of the licence ships with BoneLore in lib/LICENSE-mathjs.txt.' },
    ] },
    { title: 'On-device AI', items: [
      { name: 'Apple Vision text recognition', url: 'https://developer.apple.com/documentation/vision/recognizing-text-in-images',
        use: '\u201cPhoto of homework\u201d reads printed or handwritten problems. It runs on your device; the photo is not uploaded.' },
    ] },
  ];

  function el(tag, cls, ...kids) {
    const e = document.createElement(tag); if (cls) e.className = cls;
    kids.forEach((k) => { if (k != null) e.append(k.nodeType ? k : document.createTextNode(k)); });
    return e;
  }
  function link(href, text, inside) {
    const a = el('a', null, text); a.href = href;
    if (!inside) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    return a;
  }
  function licenceLine(it) {
    if (!it.licence) return null;
    return el('div', 'small muted', 'Licence: ', it.licenceUrl ? link(it.licenceUrl, it.licence) : it.licence);
  }
  function portraitList() {
    const P = window.BL_PORTRAITS || {}, ul = el('ul', 'links');
    const people = ((window.BL_WONDERS || {}).PEOPLE || []), nameOf = (id) => (people.find((p) => p.id === id) || {}).name || id;
    Object.keys(P).sort().forEach((id) => {
      const parts = P[id].split(' \u00b7 '), file = (parts[2] || '').replace(/^Wikimedia Commons: /, ''), lic = parts[1] || '';
      const li = el('li', null, el('div', 'small', el('b', null, nameOf(id)), ' \u00b7 ', parts[0] || ''));
      const bits = el('div', 'small muted');
      if (file) bits.append(link('https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(file), 'Wikimedia Commons: ' + file));
      if (lic) bits.append(' \u00b7 ', CC[lic] ? link(CC[lic], lic) : lic);
      li.append(bits); ul.append(li);
    });
    return el('details', 'sub', el('summary', null, `Every portrait and its credit (${Object.keys(P).length})`), ul);
  }
  let built = false;
  function build() {
    const box = document.getElementById('crossOut'); if (!box || built) return; built = true;
    GROUPS.forEach((g) => {
      const ul = el('ul', 'links');
      g.items.forEach((it) => {
        const li = el('li', null, it.url ? link(it.url, it.name, it.inside) : el('b', null, it.name), el('div', 'd', it.use), licenceLine(it));
        if (it.notice) li.append(el('details', 'sub', el('summary', null, 'Licence notice'), el('pre', 'crossnotice', it.notice)));
        ul.append(li);
      });
      const card = el('div', 'card', el('h3', null, g.title), ul);
      card.firstChild.style.marginTop = '0';
      if (g.portraits) card.append(portraitList());
      box.append(card);
    });
    box.append(el('p', 'small muted', 'Some content updates from brunchlore.com.'));
  }
  window.BoneloreCrossroads = { show: build };
})();
