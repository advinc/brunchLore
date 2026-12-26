// brunchlore.com on Cloudflare. Stores nothing and logs nothing.
// 1. /page.html answers directly, as it did on GitHub, without a redirect (the offline copies need that).
// 2. Sound and video can be asked for in parts, which Safari and BurrowLore's reading voice need.
const PIECE = 1024 * 1024;
let sizes;

export default {
  async fetch(request, env) {
    const url = new URL(request.url), path = decodeURI(url.pathname);
    const get = p => env.ASSETS.fetch(new Request(new URL(encodeURI(p), url), { method: request.method === 'HEAD' ? 'HEAD' : 'GET' }));
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
    if (path.endsWith('/index.html')) return get(path.slice(0, -10));
    if (path.endsWith('.html')) return get(path.slice(0, -5));
    if (!/\.(mp3|mp4|m4a|wav|pack)$/.test(path)) return env.ASSETS.fetch(request);

    sizes ||= await (await env.ASSETS.fetch(new URL('/_pieces/sizes.json', url))).json();
    const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('Range') || '');
    let size = sizes[path], small;
    if (!size || !range || request.method === 'HEAD') {
      const whole = await get(path);
      if (whole.status !== 200) return size && request.method === 'HEAD' ? new Response(null, { headers: head(path, size) }) : whole;   // voice.pack comes in parts only
      if (!range || request.method === 'HEAD') { const r = new Response(whole.body, whole); r.headers.set('Accept-Ranges', 'bytes'); return r; }
      small = await whole.arrayBuffer(); size = small.byteLength;
    }
    let [, from, to] = range;
    if (from === '' && to === '') return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
    if (from === '') { from = Math.max(0, size - to); to = size - 1; } else { from = +from; to = to === '' ? size - 1 : Math.min(+to, size - 1); }
    if (from > to) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
    const headers = head(path, to - from + 1); headers.set('Content-Range', `bytes ${from}-${to}/${size}`);
    if (small) return new Response(small.slice(from, to + 1), { status: 206, headers });

    const { readable, writable } = new FixedLengthStream(to - from + 1);
    (async () => {
      const w = writable.getWriter();
      try {
        for (let n = Math.floor(from / PIECE); n * PIECE <= to; n++) {
          const piece = new Uint8Array(await (await env.ASSETS.fetch(new URL(encodeURI(`/_pieces${path}/${n}`), url))).arrayBuffer());
          await w.write(piece.subarray(Math.max(0, from - n * PIECE), Math.min(PIECE, to + 1 - n * PIECE)));
        }
        await w.close();
      } catch (e) { await w.abort(e).catch(() => {}); }
    })();
    return new Response(readable, { status: 206, headers });
  }
};

function head(path, length) {
  const type = { mp3: 'audio/mpeg', mp4: 'video/mp4', m4a: 'audio/mp4', wav: 'audio/wav' }[path.split('.').pop()] || 'application/octet-stream';
  return new Headers({ 'Content-Type': type, 'Content-Length': length, 'Accept-Ranges': 'bytes', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'max-age=600' });
}
