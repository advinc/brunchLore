---
layout: default
title: Free BrunchLore widget
permalink: /widget/
description: "Put a free, self-updating BrunchLore card on your blog, newsletter page, library site or classroom page. You do not need an account."
---
<section class="page plug" markdown="1">

# Put today's card on your site

Add a fresh BrunchLore card to your blog, newsletter page, library site or classroom page. It updates itself every day, it is free, and you do not need an account.

<div class="brunchlore-card"></div>
<script src="{{ '/embed/brunchlore.js' | relative_url }}" async></script>

## Copy and paste this

<pre class="code" id="code-basic">&lt;div class="brunchlore-card"&gt;&lt;/div&gt;
&lt;script src="https://brunchlore.com/embed/brunchlore.js" async&gt;&lt;/script&gt;</pre>
<button class="share copy" type="button" data-copy="code-basic">Copy the code</button>

Paste it wherever your site lets you add HTML: a WordPress "Custom HTML" block, a Squarespace "Code" block, a Wix "Embed" element, or your own page.

## Make it yours

Add any of these to the `div` line:

- `data-pick="random"` shows a random card from the archive instead of today's.
- `data-lane="History"` keeps it to one subject. Try History, Science, Words, Food, DIY or Nature.
- `data-size="compact"` shows only the title and the conversation starter.
- `data-colors="yolk"` locks one palette: `yolk`, `blue`, `berry` or `owl`. Leave it out and the colors follow your reader's clock, just like BrunchLore.

Example: `<div class="brunchlore-card" data-pick="random" data-size="compact"></div>`

## The fine print, kept short

- **Free to use** on any site, personal or business.
- **Keep the BrunchLore link** on the card. That link is the only thing we ask for.
- **All ages.** The widget never shows After Hours cards.
- **Private.** The widget does not use cookies, ads or trackers, and it does not collect anything about your readers.

Want to reuse our cards in your own newsletter, trivia night or lesson plans? See [BrunchLore for creators]({{ '/license/' | relative_url }}).

</section>
<script>
document.addEventListener("click", function (e) {
  var b = e.target.closest("[data-copy]"); if (!b) return;
  var t = document.getElementById(b.getAttribute("data-copy")).textContent;
  navigator.clipboard.writeText(t).then(function () { var o = b.textContent; b.textContent = "Copied!"; setTimeout(function () { b.textContent = o; }, 1600); });
});
</script>
