#!/usr/bin/env python3
"""Download public-domain portraits for the BoneLore Mathematicians page and store them in bonelore/img/people/.

BoneLore loads nothing from other sites, so the portraits ship with the app. For each person this asks Wikipedia
for the page's lead image, asks Wikimedia Commons for that file's license, and keeps it when Commons marks it
public domain, CC0, CC BY or CC BY-SA. The page shows each portrait's credit and license. It writes a small JPEG (240 px wide) and records the credit in bonelore/img/people/list.js.

Needs network access to en.wikipedia.org, commons.wikimedia.org and upload.wikimedia.org, plus Pillow.
Usage: python3 _tools/bonelore_portraits.py
"""
import io, json, re, sys, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent / 'bonelore'
OUT = ROOT / 'img' / 'people'
UA = {'User-Agent': 'BonelorePortraitTool/1.0 (https://brunchlore.com/bonelore/)'}

def get(url, tries=4):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code != 429 or i == tries - 1:
                raise
            time.sleep(20 * (i + 1))

def people():
    src = (ROOT / 'data-wonders.js').read_text()
    block = src[src.index('const PEOPLE'):src.index('const TIMELINE')]
    for m in re.finditer(r"\{ id: '([^']+)', name: '((?:[^'\\]|\\.)*)'.*?wp\('([^']+)'\)", block):
        yield m.group(1), m.group(2).replace("\\'", "'"), urllib.parse.unquote(m.group(3))

def file_name(src):
    path = urllib.parse.urlparse(src).path.split('/')
    if 'thumb' in path:  # .../thumb/f/f9/Name.jpg/3840px-Name.jpg
        return urllib.parse.unquote(path[-2])
    return urllib.parse.unquote(path[-1])

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    files = {}
    plist = list(people())
    q = 'https://en.wikipedia.org/w/api.php?' + urllib.parse.urlencode({'action': 'query', 'format': 'json', 'redirects': 1, 'prop': 'pageimages', 'piprop': 'name', 'titles': '|'.join(t for _, _, t in plist)})
    wres = json.loads(get(q))['query']
    alias = {}
    for k in ('normalized', 'redirects'):
        for n in wres.get(k, []):
            alias[n['to']] = alias.get(n['from'], n['from'])
    img_by = {alias.get(p['title'], p['title']).replace(' ', '_'): p.get('pageimage') for p in wres['pages'].values()}
    for pid, name, title in plist:
        f = img_by.get(title.replace(' ', '_'))
        if f:
            files[pid] = (name, f)
        else:
            print(f'- {name}: Wikipedia lists no lead image')
    time.sleep(3)
    # one Commons request for every file's license (Commons asks tools to keep requests few)
    q = 'https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode({'action': 'query', 'format': 'json', 'prop': 'imageinfo', 'iiprop': 'extmetadata|url', 'iiurlwidth': 480, 'titles': '|'.join('File:' + f for _, f in files.values())})
    res = json.loads(get(q))['query']
    norm = {n['to']: n['from'] for n in res.get('normalized', [])}
    by_title = {}
    for page in res['pages'].values():
        by_title[norm.get(page['title'], page['title'])] = page.get('imageinfo', [{}])[0]
    old = OUT / 'list.js'
    credits = json.loads(old.read_text().split('= ', 1)[1].rstrip().rstrip(';')) if old.exists() else {}
    for pid, (name, fname) in files.items():
        info = by_title.get('File:' + fname, {})
        meta = info.get('extmetadata', {})
        lic = (meta.get('LicenseShortName', {}).get('value') or '').strip()
        if not re.search(r'public domain|^pd|cc0|^cc by(-sa)? [0-9.]+$', lic, re.I):
            print(f'- {name}: skipped, license is "{lic}"'); continue
        try:
            dest = OUT / f'{pid}.jpg'
            if not dest.exists():
                url = (info.get('thumburl') or info['url']).replace('://thumb.wikimedia.org/', '://upload.wikimedia.org/')
                img = Image.open(io.BytesIO(get(url))).convert('RGB')
                img.thumbnail((240, 300))
                img.save(dest, 'JPEG', quality=82)
            artist = re.sub('<[^>]+>', '', meta.get('Artist', {}).get('value', '')).strip()
            artist = re.sub(r'^(.+?)\1$', r'\1', artist).replace('Unknown author', 'Unknown artist')
            credits[pid] = f'{artist or "Unknown"} · {lic} · Wikimedia Commons: {fname}'
            print(f'+ {name}: {lic}')
        except Exception as e:  # keep going; a missing portrait just shows initials
            print(f'! {name}: {e}', file=sys.stderr)
        time.sleep(1.5)
    (OUT / 'list.js').write_text('/* Portraits that ship with BoneLore, with their credits. Made by _tools/bonelore_portraits.py. */\nwindow.BL_PORTRAITS = ' + json.dumps(credits, ensure_ascii=False, indent=1) + ';\n')
    print(f'{len(credits)} portraits saved in {OUT}')

if __name__ == '__main__':
    main()
