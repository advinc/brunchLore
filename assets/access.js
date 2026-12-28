/* Shared by every page on brunchlore.com. Follows WCAG 2.2 and stores nothing.
   1. Adds a "Skip to the main part" link for keyboards and screen readers (2.4.1). It shows only while it has the focus.
   2. Marks what is chosen, and outlines plain buttons, when a device replaces the page's colors, as Windows contrast themes do (1.4.1, 1.4.11). */
(() => {
  const css = document.createElement('style');
  css.textContent = `.lx-skip{position:fixed!important;z-index:9999;left:12px;top:-200px;display:block;min-height:44px;margin:0;padding:11px 16px;border-radius:10px;background:#121417;color:#fff;font:700 1rem/1.4 system-ui,sans-serif;text-decoration:none}.lx-skip:focus{top:12px;outline:3px solid #fff;outline-offset:0;box-shadow:0 0 0 6px #121417}
.lx-to:focus{outline:none}
@media print{.lx-skip{display:none}}
@media(forced-colors:active){:is([aria-current]:not([aria-current=false]),[aria-pressed=true],[aria-selected=true],[aria-checked=true]):not(:focus-visible){outline:3px solid Highlight;outline-offset:-3px}:is(.btn,.tv-btn,.tv-choice,.promo-go,.tabbar,.lookswitch,.weather-pill,.bl-view):not(:focus-visible,[aria-pressed=true],[aria-current]){outline:1px solid ButtonBorder;outline-offset:-1px}.lx-skip:focus{outline-color:Highlight}}`;
  document.head.append(css);
  const start = () => {
    const main = () => [...document.querySelectorAll('main,[role=main]')].find(e => e.getClientRects().length) || document.querySelector('h1');
    if (document.querySelector('.skip,.lx-skip') || !main()) return;
    const a = document.createElement('a'), first = main();
    if (!first.id) first.id = 'lx-main';
    a.className = 'lx-skip'; a.href = '#' + first.id; a.textContent = 'Skip to the main part';
    // The apps read the address after #, so the link moves the focus itself and leaves the address alone.
    a.addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation();
      const to = main(); if (!to) return;
      if (!to.hasAttribute('tabindex')) { to.tabIndex = -1; to.classList.add('lx-to'); }
      to.focus();
    });
    document.body.prepend(a);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
