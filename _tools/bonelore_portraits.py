#!/usr/bin/env python3
"""Download public-domain portraits for the Bonelore Mathematicians page and store them in bonelore/img/people/.

Bonelore loads nothing from other sites, so the portraits ship with the app. For each person this asks Wikipedia
for the page's lead image, asks Wikimedia Commons for that file's license, and keeps it only when Commons marks it
public domain. It writes a small JPEG (240 px wide) and records the credit in bonelore/img/people/list.js.

Needs network access to en.wikipedia.org, commons.wikimedia.org and upload.wikimedia.org, plus Pillow.
Usage: python3 _tools/bonelore_portraits.py
"""
import io, json, re, sys, urllib.parse, urllib.request
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent / 'bonelore'
OUT = ROOT / 'img' / 'people'
UA = {'User-Agent': 'BonelorePortraitTool/1.0 (https://brunchlore.com/bonelore/)'}

def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
        return r.read()

def people():
    src = (ROOT / 'data-wonders.js').read_text()
    block = src[src.index('const PEOPLE'):src.index('const TIMELINE')]
    for m in re.finditer(r"\{ id: '([^']+)', name: '((?:[^'\\]|\\.)*)'.*?wp\('([^']+)'\)", block):
        yield m.group(1), m.group(2).replace("\\'", "'"), urllib.parse.unquote(m.group(3))

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    credits = {}
    for pid, name, title in people():
        try:
            s = json.loads(get('https://en.wikipedia.org/api/rest_v1/page/summary/' + urllib.parse.quote(title)))
            src = (s.get('originalimage') or {}).get('source')
            if not src:
                print(f'- {name}: Wikipedia lists no lead image'); continue
            fname = urllib.parse.unquote(src.split('/')[-1])
            q = 'https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode({'action': 'query', 'format': 'json', 'prop': 'imageinfo', 'iiprop': 'extmetadata|url', 'iiurlwidth': 480, 'titles': 'File:' + fname})
            pages = json.loads(get(q))['query']['pages']
            info = next(iter(pages.values())).get('imageinfo', [{}])[0]
            meta = info.get('extmetadata', {})
            lic = (meta.get('LicenseShortName', {}).get('value') or '').strip()
            if not re.search(r'public domain|^pd|cc0', lic, re.I):
                print(f'- {name}: skipped, license is "{lic}"'); continue
            img = Image.open(io.BytesIO(get(info.get('thumburl') or info['url']))).convert('RGB')
            img.thumbnail((240, 300))
            img.save(OUT / f'{pid}.jpg', 'JPEG', quality=82)
            artist = re.sub('<[^>]+>', '', meta.get('Artist', {}).get('value', '')).strip()
            credits[pid] = f'{artist or "Unknown"} · {lic} · Wikimedia Commons: {fname}'
            print(f'+ {name}: {lic}')
        except Exception as e:  # keep going; a missing portrait just shows initials
            print(f'! {name}: {e}', file=sys.stderr)
    (OUT / 'list.js').write_text('/* Portraits that ship with Bonelore, with their credits. Made by _tools/bonelore_portraits.py. */\nwindow.BL_PORTRAITS = ' + json.dumps(credits, ensure_ascii=False, indent=1) + ';\n')
    print(f'{len(credits)} portraits saved in {OUT}')

if __name__ == '__main__':
    main()
