#!/usr/bin/env python3
"""Writes the searchable gift list into white-elephant-gift-ideas.html from the app's gift-ideas.json.
   python3 scripts/build-gift-finder.py ../white-elephant/gift-ideas.json
Run it whenever the app's gift list changes. The page also loads the live list from the app, so gifts added in
/admin/gifts show up without running this."""
import html, json, re, sys
from urllib.parse import urlsplit, urlunsplit, parse_qsl, urlencode

TAG = 'stolenelephan-20'
PAGE = 'white-elephant-gift-ideas.html'
ORDER = ['Gag & Games', 'Kitchen & Cozy', 'Retro & Vintage', 'Desk & Office', 'Small Steals', 'Beauty & Self-Care', 'Art & Hobby',
         'Business Books', 'Page-Turning Books (Fiction)', 'Page-Turning Books (Non-Fiction)']

def tagged(url):
    """Same as the app's affiliateUrl: Amazon product links become /dp/ASIN?tag=..., other Amazon links get the tag."""
    p = urlsplit(url)
    if not re.search(r'(^|\.)amazon\.[a-z.]+$|(^|\.)amzn\.to$', p.hostname or ''):
        return url
    m = re.search(r'/(?:dp|gp/product|gp/aw/d)/([A-Z0-9]{10})(?=[/?]|$)', p.path, re.I)
    if m:
        return f'https://{p.hostname}/dp/{m.group(1)}?tag={TAG}'
    q = [(k, v) for k, v in parse_qsl(p.query, keep_blank_values=True) if k != 'tag'] + [('tag', TAG)]
    return urlunsplit((p.scheme, p.netloc, p.path, urlencode(q), ''))

e = lambda s: html.escape(str(s or ''), quote=True)

def card(x, i):
    words = ' '.join([x['title'], x.get('quip', ''), x.get('description', ''), x['category'], x.get('priceText', '')]).lower()
    buys = ''.join(
        f'<a class="buy{" amz" if l["store"] == "Amazon" else ""}" href="{e(tagged(l["url"]))}" target="_blank" rel="nofollow sponsored noopener">Buy on {e(l["store"])} →</a>'
        for l in x['links'])
    return (f'<article class="gcard" data-id="{e(x["id"])}" data-cat="{e(x["category"])}" data-price="{e(x.get("priceText", ""))}" '
            f'data-min="{x.get("min") if x.get("min") is not None else ""}" data-max="{x.get("max") if x.get("max") is not None else ""}" data-i="{i}" data-q="{e(words)}">'
            f'<div class="gart" aria-hidden="true">{e(x.get("art") or "🎁")}</div><div class="gbody">'
            f'<div class="gtop"><h3>{e(x["title"])}</h3><span class="price">{e(x.get("priceText", ""))}</span></div>'
            f'<p class="gcat">{e(x["category"])}</p>'
            + (f'<p class="quip">{e(x["quip"])}</p>' if x.get('quip') else '')
            + (f'<p class="desc">{e(x["description"])}</p>' if x.get('description') else '')
            + f'<div class="buyrow">{buys}</div></div></article>')

items = json.load(open(sys.argv[1]))['items']
cats = sorted({x['category'] for x in items}, key=lambda c: (ORDER.index(c) if c in ORDER else 99, c))
count = {c: sum(1 for x in items if x['category'] == c) for c in cats}
chips = '<button type="button" class="chip on" data-cat="" aria-pressed="true">All</button>' + ''.join(
    f'<button type="button" class="chip" data-cat="{e(c)}" aria-pressed="false">{e(c)} <span>{count[c]}</span></button>' for c in cats)
block = f'''<!-- gift-finder:start (built by scripts/build-gift-finder.py; the page adds gifts from the app's live list) -->
<section class="finder" id="finder" aria-labelledby="finder-h">
<h2 id="finder-h">Find a gift <span class="fcount">({len(items)} ideas)</span></h2>
<div class="ftools" hidden>
  <input type="search" id="f-q" placeholder="Search: mug, book, cat, coffee…" aria-label="Search gift ideas" autocomplete="off">
  <select id="f-price" aria-label="Budget"><option value="">Any budget</option><option>Under $10</option><option>$10–$25</option><option>$25–$50</option><option value="50+">$50 and up</option></select>
  <select id="f-sort" aria-label="Sort"><option value="price">Lowest price</option><option value="price-desc">Highest price</option><option value="az">Name A–Z</option><option value="cat">By shelf</option></select>
</div>
<div class="fchips" role="group" aria-label="Category" hidden>{chips}</div>
<p class="fstatus" aria-live="polite"></p>
<div class="ggrid" id="ggrid">
{chr(10).join(card(x, i) for i, x in enumerate(items))}
</div>
<p class="fnone" hidden>No gifts match that. <button type="button" class="fclear">Clear filters</button></p>
<p class="aff-note">Links to stores may be affiliate links: we may earn a commission, at no extra cost to you. As an Amazon Associate, we earn from qualifying purchases. Book links open Amazon's listing for that title, where you can pick hardcover, paperback or Kindle.</p>
</section>
<!-- gift-finder:end -->'''
s = open(PAGE).read()
if '<!-- gift-finder:start' in s:
    s = re.sub(r'<!-- gift-finder:start.*?<!-- gift-finder:end -->', lambda _m: block, s, flags=re.S)
else:
    a = '<main id="main">\n<div class="wrap">\n'
    assert s.count(a) == 1
    s = s.replace(a, a + block + '\n<h2 class="howpick">How we pick gifts, and what to skip</h2>\n')
if 'assets/gifts.js' not in s:
    s = s.replace('<script src="/assets/site.js" defer></script>', '<script src="/assets/site.js" defer></script>\n<script src="/assets/gifts.js" defer></script>')
open(PAGE, 'w').write(s)
print(f'{len(items)} gifts in {len(cats)} categories written to {PAGE}')
