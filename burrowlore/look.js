// BurrowLore's Little and Big looks, the same as the switch on the app's home screen.
// Little is the day sky over the rose garden; Big is the night sky with the moon and the stars.
// Tapping the sun brings the night and tapping the moon brings the morning, as in the app.
// The choice is kept in this browser only (localStorage), and nothing is sent anywhere.
(() => {
  const root = document.documentElement;
  const little = document.getElementById("look-little"), big = document.getElementById("look-big");
  function show(night, keep = true) {
    root.classList.toggle("big", night);
    little.setAttribute("aria-pressed", String(!night));
    big.setAttribute("aria-pressed", String(night));
    document.querySelector('meta[name="theme-color"]').content = night ? "#060A20" : "#2668BC";
    if (keep) try { localStorage.setItem("burrowlore.look", night ? "big" : "little"); } catch (e) {}
  }
  let saved = null;
  try { saved = localStorage.getItem("burrowlore.look"); } catch (e) {}
  show(saved === "big", false);
  little.addEventListener("click", () => show(false));
  big.addEventListener("click", () => show(true));
  document.getElementById("sun").addEventListener("click", () => show(true));
  document.getElementById("moon").addEventListener("click", () => show(false));
})();
