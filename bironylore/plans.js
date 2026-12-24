// What Plus costs. While `plans` is empty nothing is for sale: people get their free better answer a day and no offer.
// Each plan is a Stripe payment link, such as { price: "$1.99", per: "a month", buy: "https://buy.stripe.com/..." }.
// The same plans go in brunchLore's assets/lore-plus.js, which shows the unlock link after someone pays.
// Ready in Stripe, but the links are switched off there until launch:
//   { price: "$12.99", per: "a month", buy: "https://buy.stripe.com/aFa7sNdBKfZ54fY5ZQ8so0i" },
//   { price: "$129.99", per: "a year", buy: "https://buy.stripe.com/cNi00lgNW14bfYG1JA8so0j" },
export const plans = [];
export const answersAMonth = 200; // PLUS_ANSWERS_A_MONTH in wrangler.toml
export const manage = "https://billing.stripe.com/p/login/9B6cN7gNWeV1fYG73U8so00";
