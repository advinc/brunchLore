/* Puts the moving Hubble sky behind the page, with a button that stops and starts it. Motion also stops for people who ask their device for less. */
(() => {
  const root = document.documentElement, KEY = 'bodylore.sky'; let still = false;
  try { still = localStorage.getItem(KEY) === 'still'; } catch (e) {}
  root.classList.add('cosmos'); root.classList.toggle('still', still);
  const sky = document.createElement('div'); sky.id = 'cosmos'; sky.setAttribute('aria-hidden', 'true'); sky.innerHTML = '<i class="far"></i><i class="mid"></i><i class="near"></i>';
  document.body.prepend(sky);
  const foot = document.querySelector('.legal,.opfoot'); if (!foot) return;
  const b = document.createElement('button'); b.type = 'button'; b.className = 'skyb';
  const say = () => { b.textContent = still ? 'Start the moving sky' : 'Stop the moving sky'; };
  b.addEventListener('click', () => { still = !still; root.classList.toggle('still', still); say(); try { localStorage.setItem(KEY, still ? 'still' : 'moving'); } catch (e) {} });
  say(); foot.append(document.createTextNode(' '), b);
})();
