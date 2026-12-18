import fs from "fs";
const feed = fs.readFileSync(process.argv[2] || "feed.json", "utf8");
globalThis.fetch = async () => new Response(feed, {status:200});
const w = (await import("./worker.js")).default;
async function rpc(body){const r=await w.fetch(new Request("https://x.dev/mcp",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)}));return [r.status, r.status==202?null:await r.json()];}
console.log(JSON.stringify(await rpc({jsonrpc:"2.0",id:1,method:"initialize",params:{protocolVersion:"2025-06-18",capabilities:{},clientInfo:{name:"t",version:"1"}}})).slice(0,200));
console.log(await rpc({jsonrpc:"2.0",method:"notifications/initialized"}));
console.log((await rpc({jsonrpc:"2.0",id:2,method:"tools/list"}))[1].result.tools.map(t=>t.name));
let r=(await rpc({jsonrpc:"2.0",id:3,method:"tools/call",params:{name:"todays_card",arguments:{}}}))[1];console.log(r.result.content[0].text);
r=(await rpc({jsonrpc:"2.0",id:4,method:"tools/call",params:{name:"search_cards",arguments:{query:"ketchup"}}}))[1];console.log(r.result.content[0].text.slice(0,400));
r=(await rpc({jsonrpc:"2.0",id:5,method:"tools/call",params:{name:"random_card",arguments:{lane:"Words"}}}))[1];console.log(r.result.content[0].text.split("\n")[0]);
r=(await rpc({jsonrpc:"2.0",id:6,method:"resources/read",params:{uri:"ui://brunchlore/card.html"}}))[1];console.log(r.result.contents[0].mimeType, r.result.contents[0].text.length);
console.log(JSON.stringify((await rpc({jsonrpc:"2.0",id:7,method:"bogus"}))[1]));
