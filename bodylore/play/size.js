// Sets "big" on <html> when little fits on a line: the largest text sizes, page zoom or a very narrow window. access.css then stacks everything in one column.
(() => {
  const root = document.documentElement, fit = () => { const w = root.clientWidth || innerWidth, one = parseFloat(getComputedStyle(root).fontSize) || 16; root.classList.toggle('big', w / one < (w >= 760 ? 40 : 21.5)); };
  fit(); addEventListener('resize', fit); addEventListener('pageshow', fit); document.addEventListener('visibilitychange', fit);
})();
