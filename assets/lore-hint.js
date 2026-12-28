/* One time only: a small hand shows the Classic / Compact switch. Remembered in this browser (lore.hint) for every -Lore site.
   It never takes focus or covers a control for long: any tap, scroll or key, or a few seconds, puts it away. */
(() => {
  const KEY = 'lore.hint', view = document.querySelector('.bl-view');
  try { if (!view || localStorage.getItem(KEY)) return; } catch (e) { return; }
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const show = () => {
    if (document.hidden || document.querySelector('dialog[open]') || document.body.classList.contains('modal') || scrollY > 20) { setTimeout(show, 1500); return; }
    try { if (localStorage.getItem(KEY)) return; localStorage.setItem(KEY, '1'); } catch (e) { return; }
    const [classic, compact] = view.querySelectorAll('a'), v = view.getBoundingClientRect(), at = (a) => { const r = a.getBoundingClientRect(); return r.left + r.width / 2 - v.left; };
    const css = document.createElement('style');
    css.textContent = `.lh{position:absolute;z-index:2000;top:${v.bottom + scrollY - 6}px;left:${v.left}px;width:${v.width}px;pointer-events:none;transition:opacity .25s}.lh.out{opacity:0}
.lh svg{position:absolute;top:0;left:-14px;width:34px;height:38px;filter:drop-shadow(0 2px 4px rgba(0,0,0,.35));transform:translateX(${at(classic)}px)${still ? '' : ';animation:lhm 3.2s .35s cubic-bezier(.5,0,.2,1) both'}}
.lh p{position:absolute;top:44px;right:0;width:min(13.375rem,${v.right - 10}px);margin:0;padding:10px 14px;border-radius:16px;background:#1c1c1e;border:1px solid rgba(255,255,255,.3);color:#fff;font:600 .875rem/1.35 system-ui,sans-serif;text-align:left;box-shadow:0 6px 24px rgba(0,0,0,.28)${still ? '' : ';animation:lhp .3s both'}}
@keyframes lhm{0%{transform:translate(${at(compact)}px,14px);opacity:0}15%{transform:translate(${at(compact)}px,0);opacity:1}24%{transform:translate(${at(compact)}px,0) scale(.84)}33%,42%{transform:translate(${at(compact)}px,0)}72%{transform:translate(${at(classic)}px,0)}82%{transform:translate(${at(classic)}px,0) scale(.84)}92%,100%{transform:translate(${at(classic)}px,0)}}
@keyframes lhp{from{opacity:0;transform:translateY(8px)}}`;
    const box = document.createElement('div'); box.className = 'lh'; box.setAttribute('role', 'status');
    box.innerHTML = '<svg viewBox="0 0 34 38" aria-hidden="true"><path d="M12 3.500a3 3 0 0 1 6 0V15l1-.3c1.500-.4 2.700.2 3.200 1.300 1.700-.7 3.200-.1 3.700 1.300 2-.5 3.600.6 3.600 2.800v5.400c0 6-3.700 10-9.700 10h-1.600c-3.700 0-6.200-1.600-8-4.700L5 22.500c-.9-1.600-.5-3 .7-3.700 1.200-.7 2.600-.3 3.600 1l2.700 3.400z" fill="#fff" stroke="#1c1c1e" stroke-width="1.600" stroke-linejoin="round"/></svg><p>Pick your view: Classic looks like the app, Compact folds it all up.</p>';
    document.head.appendChild(css); document.body.appendChild(box);
    const kinds = ['pointerdown', 'keydown', 'scroll', 'resize', 'hashchange'];
    const away = () => { kinds.forEach((k) => removeEventListener(k, away, true)); clearTimeout(timer); box.classList.add('out'); setTimeout(() => { box.remove(); css.remove(); }, 260); };
    const timer = setTimeout(away, 7500); kinds.forEach((k) => addEventListener(k, away, { capture: true, passive: true }));
  };
  const soon = () => setTimeout(show, 1400);
  if (document.readyState === 'complete') soon(); else addEventListener('load', soon);
})();
