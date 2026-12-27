#!/usr/bin/env python3
"""data/guests.csv (name,slug)  ->  guests.json  and  data/invitation_links.csv.

Usage:  python3 tools/build_guests.py https://YOUR-USER.github.io/YOUR-REPO
Slugs are made automatically from the name (accents removed) when the slug column is empty.
"""
import csv, json, re, sys, unicodedata, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
base = (sys.argv[1] if len(sys.argv) > 1 else 'https://YOUR-USER.github.io/YOUR-REPO').rstrip('/')

def slugify(name):
    s = unicodedata.normalize('NFD', name.replace('Đ', 'D').replace('đ', 'd'))
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn').lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')

guests, rows = {}, []
for r in csv.DictReader(open(root / 'data/guests.csv', encoding='utf-8-sig')):
    name = r['name'].strip()
    if not name: continue
    slug = (r.get('slug') or '').strip() or slugify(name)
    assert slug not in guests, 'duplicate slug: ' + slug
    guests[slug] = name; rows.append((name, slug))
(root / 'guests.json').write_text(json.dumps(guests, ensure_ascii=False, indent=1), encoding='utf-8')
with open(root / 'data/invitation_links.csv', 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.writer(f); w.writerow(['name', 'slug', 'link'])
    for name, slug in rows: w.writerow([name, slug, f'{base}/{slug}'])
print(f'{len(guests)} guests -> guests.json, data/invitation_links.csv  (links look like {base}/{rows[0][1]})')
