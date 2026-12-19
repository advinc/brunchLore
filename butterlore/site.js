// Butterlore pages: the time-of-day hello, the same as Home in the app.
(function () {
  var h = new Date().getHours();
  var hello, mood;
  if (h >= 5 && h < 12) { hello = "Good morning, chef"; }
  else if (h >= 12 && h < 17) { hello = "Good afternoon, chef"; }
  else if (h >= 17 && h < 22) { hello = "Good evening, chef"; }
  else { hello = "Late-night snack, chef?"; }
  if (h >= 5 && h < 11) { mood = "☕️🥞🍳"; }
  else if (h >= 11 && h < 15) { mood = "🥗🌮🍜"; }
  else if (h >= 15 && h < 22) { mood = "🍝🍷🔥"; }
  else { mood = "🍿🍪🌙"; }
  var a = document.getElementById("hello");
  if (a) a.textContent = hello;
  var b = document.getElementById("mood");
  if (b) b.textContent = mood;
})();
