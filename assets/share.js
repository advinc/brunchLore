/* Share button: uses the phone's own share sheet, or copies the link. It does not load third-party share widgets.
   Only buttons with a data-title share the page; the ones that copy a key have their own script. */
document.querySelectorAll("button.share[data-title]").forEach(function (b) {
  b.addEventListener("click", function () {
    var data = { title: b.dataset.title, text: b.dataset.text, url: location.href };
    if (navigator.share) { navigator.share(data).catch(function () {}); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(function () { b.textContent = "Link copied"; });
  });
});
