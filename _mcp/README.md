# BrunchLore app for Claude and ChatGPT (MCP server)

This folder starts with an underscore, so the website never publishes it.

`worker.js` is a small MCP server with MCP Apps support. It has three tools
(`todays_card`, `random_card`, `search_cards`) and one card view
(`ui://brunchlore/card.html`). It reads https://brunchlore.com/feed.json, skips
After Hours cards and cards dated in the future, and keeps nothing.

## Put it online (one time, free)

1. Make a free Cloudflare account, ideally with the LLC's email.
2. In this folder run `npx wrangler login`, then `npx wrangler deploy`.
3. The server address is `https://brunchlore-mcp.<your-subdomain>.workers.dev/mcp`.
   Later you can point `mcp.brunchlore.com` at it (see `wrangler.toml`).

## Try it

- Claude: Settings > Connectors > Add custom connector, paste the `/mcp` address.
- ChatGPT: Settings > Apps > Advanced > Developer mode, then create an app with the `/mcp` address.

## List it in the directories

Submit under the LLC (not a personal name): Anthropic's connector directory and
OpenAI's app directory. Both ask for the server address, a privacy policy
(https://brunchlore.com/privacy/), a support contact (hello@brunchlore.com) and
screenshots. Public page: https://brunchlore.com/ai/

## Test locally

Save a copy of https://brunchlore.com/feed.json here as `feed.json`, then run `node test.mjs`.
