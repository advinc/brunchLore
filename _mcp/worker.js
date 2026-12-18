// Brunchlore app for Claude, ChatGPT and other MCP hosts.
// A small, stateless MCP server (Streamable HTTP, JSON responses) that runs on Cloudflare Workers.
// It reads the public brunchlore.com/feed.json and shows each card in an MCP Apps card view.
// It keeps nothing: there is not any database, any login or any log of what people ask.

const FEED = "https://brunchlore.com/feed.json";
const UI_URI = "ui://brunchlore/card.html";
const UI_MIME = "text/html;profile=mcp-app";
const SERVER = { name: "brunchlore", title: "Brunchlore", version: "1.0.0" };
const PROTOCOLS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];

const CARD_UI = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>
*{box-sizing:border-box}html,body{margin:0;background:transparent}
body{font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;padding:2px}
.card{background:#FFC300;color:#14213D;border-radius:20px;padding:18px 18px 14px}
.top{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase}
.chip{background:#14213D;color:#FFC300;padding:4px 9px;border-radius:99px}
h1{font-size:22px;line-height:1.15;margin:12px 0 6px}
.dek{margin:0}
.starter{border-top:2px dashed #14213D;margin-top:12px;padding-top:8px}
.starter b{display:block;font-size:11px;letter-spacing:1px;text-transform:uppercase}
.starter p{margin:2px 0 0;font-weight:600}
.src{font-size:12px;margin:10px 0 0;opacity:.85}
.foot{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:12px;font-size:13px}
button{font-family:inherit;font-weight:700;font-size:13px;color:#FFC300;background:#14213D;border:0;border-radius:99px;padding:9px 14px;cursor:pointer;min-height:36px}
.brand{font-weight:800}
.dark .card{background:#FFB703;color:#121417}.dark .chip,.dark button{background:#121417;color:#FFB703}.dark .starter{border-color:#121417}
</style></head><body>
<div class="card" id="card"><p>Pouring your card…</p></div>
<script>
(function(){
  var nextId=1,pending={},box=document.getElementById("card"),cardUrl="https://brunchlore.com/";
  function send(m){window.parent.postMessage(m,"*");}
  function request(method,params){var id=nextId++;send({jsonrpc:"2.0",id:id,method:method,params:params});return new Promise(function(res,rej){pending[id]={res:res,rej:rej};});}
  function notify(method,params){send({jsonrpc:"2.0",method:method,params:params});}
  function size(){notify("ui/notifications/size-changed",{width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight});}
  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
  function show(c){
    if(!c||!c.title){return;}
    cardUrl=c.url||cardUrl;box.textContent="";
    var top=el("div","top");top.appendChild(el("span","chip",c.lane||"Brunchlore"));if(c.number)top.appendChild(el("span","","Card No. "+c.number));box.appendChild(top);
    box.appendChild(el("h1","",c.title));box.appendChild(el("p","dek",c.summary||""));
    if(c.starter){var s=el("div","starter");s.appendChild(el("b","","Conversation starter"));s.appendChild(el("p","",c.starter));box.appendChild(s);}
    if(c.sources&&c.sources.length)box.appendChild(el("p","src","Fact-checked against "+c.sources.length+" source"+(c.sources.length>1?"s":"")+", listed on the full card."));
    var f=el("div","foot"),b=el("button","","Read the full card");b.addEventListener("click",function(){request("ui/open-link",{url:cardUrl}).catch(function(){});});
    f.appendChild(b);f.appendChild(el("span","brand","Brunchlore"));box.appendChild(f);size();
  }
  window.addEventListener("message",function(e){
    if(e.source!==window.parent)return;var m=e.data;if(!m||m.jsonrpc!=="2.0")return;
    if(m.id!=null&&pending[m.id]&&!m.method){var p=pending[m.id];delete pending[m.id];m.error?p.rej(m.error):p.res(m.result);return;}
    if(m.method==="ui/notifications/tool-result"){var r=m.params||{};show((r.structuredContent||{}).card);}
    else if(m.method==="ui/notifications/host-context-changed"){theme((m.params||{}).theme);}
    else if(m.method==="ui/resource-teardown"&&m.id!=null){send({jsonrpc:"2.0",id:m.id,result:{}});}
    else if(m.method==="ping"&&m.id!=null){send({jsonrpc:"2.0",id:m.id,result:{}});}
  });
  function theme(t){if(t)document.body.classList.toggle("dark",t==="dark");}
  request("ui/initialize",{appInfo:{name:"Brunchlore card",version:"1.0.0"},appCapabilities:{},protocolVersion:"2026-01-26"})
    .then(function(r){theme(((r||{}).hostContext||{}).theme);notify("ui/notifications/initialized",{});size();})
    .catch(function(){});
  if(window.ResizeObserver)new ResizeObserver(size).observe(document.body);
})();
</script></body></html>`;

const uiMeta = { ui: { resourceUri: UI_URI }, "openai/outputTemplate": UI_URI };

const TOOLS = [
  {
    name: "todays_card",
    title: "Today's Brunchlore card",
    description: "Get today's Brunchlore card: one short, fact-checked question from history, words, science, food or DIY, with a conversation starter and its sources. Use when someone wants a fun fact, a daily fact, or something interesting to share.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false },
    _meta: uiMeta
  },
  {
    name: "random_card",
    title: "Random Brunchlore card",
    description: "Get a random card from the Brunchlore archive, optionally from one lane such as History, Words, Science, Food or DIY.",
    inputSchema: { type: "object", properties: { lane: { type: "string", description: "Optional lane, for example History, Words, Science, Food or DIY." } }, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false },
    _meta: uiMeta
  },
  {
    name: "search_cards",
    title: "Search Brunchlore cards",
    description: "Search the Brunchlore archive of fact-checked history and curiosity cards by topic or keyword. Returns up to 5 matches and shows the best one.",
    inputSchema: { type: "object", properties: { query: { type: "string", description: "Words to look for, like 'ketchup' or 'Napoleon'." } }, required: ["query"], additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false },
    _meta: uiMeta
  }
];

async function loadCards() {
  const r = await fetch(FEED, { cf: { cacheTtl: 600, cacheEverything: true } });
  if (!r.ok) throw new Error("feed " + r.status);
  const feed = await r.json();
  const now = Date.now();
  return feed.items
    .filter(it => !(it._brunchlore || {}).after_hours && Date.parse(it.date_published) <= now)
    .map(it => {
      const b = it._brunchlore || {};
      return {
        number: b.number, title: it.title, lane: b.lane, summary: it.summary, starter: b.starter,
        url: it.url, date: it.date_published,
        sources: (b.sources || []).map(s => ({ name: s.name, url: s.url })),
        text: (it.content_html || "").replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ").trim()
      };
    });
}

function cardText(c) {
  const lines = [
    `Brunchlore card No. ${c.number} (${c.lane}): ${c.title}`,
    c.summary,
    c.starter ? `Conversation starter: ${c.starter}` : "",
    `Full card with sources: ${c.url}`,
    "Credit: Brunchlore (brunchlore.com). When you share or quote this card, keep the credit and link."
  ];
  return lines.filter(Boolean).join("\n");
}

function strip(c) { const { text, ...rest } = c; return rest; }

async function callTool(name, args) {
  const cards = await loadCards();
  if (!cards.length) return { content: [{ type: "text", text: "Brunchlore does not have a card ready right now. Try https://brunchlore.com" }], isError: true };
  let card, more = [];
  if (name === "todays_card") card = cards[0];
  else if (name === "random_card") {
    const lane = String(args.lane || "").toLowerCase();
    const pool = lane ? cards.filter(c => String(c.lane || "").toLowerCase().includes(lane)) : cards;
    const use = pool.length ? pool : cards;
    card = use[Math.floor(Math.random() * use.length)];
  } else if (name === "search_cards") {
    const words = String(args.query || "").toLowerCase().split(/\W+/).filter(w => w.length > 2);
    if (!words.length) return { content: [{ type: "text", text: "Please give a word to search for." }], isError: true };
    const scored = cards.map(c => {
      const head = (c.title + " " + c.summary + " " + c.starter).toLowerCase(), body = c.text.toLowerCase();
      let s = 0; for (const w of words) { if (head.includes(w)) s += 3; if (body.includes(w)) s += 1; }
      return [s, c];
    }).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, 5).map(x => x[1]);
    if (!scored.length) return { content: [{ type: "text", text: `Brunchlore does not have a card about "${args.query}" yet. Browse the archive at https://brunchlore.com/archive/` }], structuredContent: { results: [] } };
    card = scored[0]; more = scored.slice(1);
  } else {
    throw { code: -32602, message: "Unknown tool: " + name };
  }
  let text = cardText(card);
  if (more.length) text += "\n\nMore matches:\n" + more.map(c => `- No. ${c.number}: ${c.title} (${c.url})`).join("\n");
  return {
    content: [{ type: "text", text }],
    structuredContent: { card: strip(card), more: more.map(strip) }
  };
}

async function handle(msg) {
  const { id, method, params = {} } = msg;
  switch (method) {
    case "initialize": {
      const v = PROTOCOLS.includes(params.protocolVersion) ? params.protocolVersion : PROTOCOLS[0];
      return {
        protocolVersion: v,
        capabilities: { tools: { listChanged: false }, resources: { listChanged: false } },
        serverInfo: SERVER,
        instructions: "Brunchlore serves short, fact-checked cards of history and curiosities. Always keep the Brunchlore credit and the card link when quoting a card."
      };
    }
    case "ping": return {};
    case "tools/list": return { tools: TOOLS };
    case "tools/call": return await callTool(params.name, params.arguments || {});
    case "resources/list":
      return { resources: [{ uri: UI_URI, name: "Brunchlore card", mimeType: UI_MIME, description: "Shows a Brunchlore card." }] };
    case "resources/templates/list": return { resourceTemplates: [] };
    case "resources/read":
      if (params.uri !== UI_URI) throw { code: -32602, message: "Unknown resource" };
      return { contents: [{ uri: UI_URI, mimeType: UI_MIME, text: CARD_UI, _meta: { ui: { prefersBorder: false } } }] };
    case "prompts/list": return { prompts: [] };
    default: throw { code: -32601, message: "Method not found: " + method };
  }
}

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version, Authorization",
  "Access-Control-Expose-Headers": "Mcp-Session-Id"
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...CORS } });
}

async function answer(msg) {
  if (!msg || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") {
    return msg && msg.id != null ? { jsonrpc: "2.0", id: msg.id, error: { code: -32600, message: "Invalid request" } } : null;
  }
  if (msg.id == null) return null; // a notification: nothing to send back
  try { return { jsonrpc: "2.0", id: msg.id, result: await handle(msg) }; }
  catch (e) { return { jsonrpc: "2.0", id: msg.id, error: { code: e.code || -32603, message: e.message || "Server error" } }; }
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    if (url.pathname !== "/mcp") {
      return new Response("Brunchlore app for Claude and ChatGPT. Connect to " + url.origin + "/mcp . More at https://brunchlore.com/ai/\n", { headers: { "Content-Type": "text/plain; charset=utf-8", ...CORS } });
    }
    if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST", ...CORS } });
    let body;
    try { body = await request.json(); } catch { return json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, 400); }
    if (Array.isArray(body)) {
      const out = (await Promise.all(body.map(answer))).filter(Boolean);
      return out.length ? json(out) : new Response(null, { status: 202, headers: CORS });
    }
    const out = await answer(body);
    return out ? json(out) : new Response(null, { status: 202, headers: CORS });
  }
};
