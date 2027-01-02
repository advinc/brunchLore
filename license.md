---
layout: default
title: BrunchLore for creators
permalink: /license/
description: "A creator plan for newsletters, trivia nights, classes and shows: reuse fact-checked BrunchLore history cards in your own work, with credit."
---
{% assign shop = site.data.plans %}
<section class="page plug" markdown="1">

# BrunchLore for creators

You write a newsletter, host a trivia night, teach a class or run a show. You need good material every week. BrunchLore makes a fact-checked history card every day, with real quotes from the period and the sources listed on each one.

A creator plan lets you reuse those cards in your own work, with credit to BrunchLore. Think of it like a radio station paying to play a song.

{% unless shop.open %}<p class="soon-banner"><b>Opening soon.</b> Plans are not on sale yet. Email <a href="mailto:hello@brunchlore.com?subject=Creator%20plan%20early%20list">hello@brunchlore.com</a> to join the early list, and you will hear first when they open.</p>{% endunless %}

## Pick a plan

<div class="plans">
{% for p in shop.plans %}<div class="plan" id="{{ p.id }}">
<h3>{{ p.name }}</h3>
<p><strong>{{ p.price }}</strong></p>
<ul>{% for i in p.includes %}<li>{{ i }}</li>{% endfor %}</ul>
{% if shop.open and p.buy != "" %}<p class="plan-terms">{{ p.renews }}</p>
<a class="promo-go" href="{{ p.buy }}" rel="noopener" aria-label="Buy this plan: {{ p.name }}, {{ p.price }}">Buy this plan</a>{% endif %}
</div>
{% endfor %}</div>

{% if shop.open %}You pay on Stripe's secure checkout page, not through Apple. The seller is Adventure, the company behind BrunchLore, so you may see either name at checkout, on your receipt and on your card statement. Your plan renews by itself until you cancel, and you can [cancel any time]({% if shop.manage != "" %}{{ shop.manage }}{% else %}mailto:hello@brunchlore.com?subject=Cancel%20my%20creator%20plan{% endif %}). By buying, you agree to our [terms](/terms/) and the plan rules below.{% endif %}

## What every plan includes

- Cards that are checked against university, museum, library and government sources, never a rumor mill
- Updates and corrections when a source changes
- A simple promise: we never sell anything about you. Stripe handles the payment, and [our privacy page](/privacy/#creator-plans) says what we can see

## The plan rules {#rules}

- **Credit us.** Put "From BrunchLore" beside anything you reuse, with a link to brunchlore.com where links work.
- **Use it in your own work.** You can shorten a card to fit, as long as the facts and quotes stay true to it. Please don't resell the cards or packs, or publish them as a collection of their own.
- **After you cancel,** your plan runs to the end of the time you paid for. Anything you already published can stay up. New reuse stops.
- **The facts.** We check every card, and we fix mistakes on the card itself. Pictures and quotes that belong to someone else stay theirs.
- **Photos and music.** The free ones we use, with their makers and licenses, are on [our credits page]({{ '/credits/' | relative_url }}).
- **Something wrong?** Email [hello@brunchlore.com](mailto:hello@brunchlore.com).

Host a trivia night? Try [ten free questions]({{ '/license/sample/' | relative_url }}) first.

Just want the card of the day on your site? That part is free. Grab the [free widget]({{ '/widget/' | relative_url }}).

</section>
