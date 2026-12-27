"""يجلب ملفات PDF المرفقة بصفحة كل مادة ويحدّث public/sudan-feed.json"""
import json, urllib.request

FEED = 'public/sudan-feed.json'
API = 'https://www.almualm.com/wp-json/wp/v2/media'

def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)

with open(FEED, encoding='utf-8') as f:
    subjects = [x for x in json.load(f)['listings'] if not x.get('extra')]

books = {}
ids = [x['id'] for x in subjects]
for i in range(0, len(ids), 10):
    batch, page = ','.join(ids[i:i + 10]), 1
    while True:
        rows = get(f'{API}?parent={batch}&mime_type=application/pdf&per_page=100&page={page}'
                   '&orderby=id&order=asc&_fields=id,title,source_url,post')
        for m in rows:
            books.setdefault(str(m['post']), []).append(m)
        if len(rows) < 100:
            break
        page += 1
    print(f'{min(i + 10, len(ids))}/{len(ids)}')

out, total, skipped = [], 0, 0
for s in subjects:
    found = [m for m in books.get(s['id'], []) if len(m['source_url']) <= 500]
    skipped += len(books.get(s['id'], [])) - len(found)
    if not found:
        out.append(s)
        continue
    for n, m in enumerate(found):
        item = dict(s, url=m['source_url'])
        if len(found) > 1:
            item['title'] = f"{s['title']} ({n + 1})"
        if n:
            item.update(id=f"pdf-{m['id']}", extra=True)
        out.append(item)
        total += 1

if not total:
    raise SystemExit('لم يوجد أي PDF، لم يتغير الملف')
with open(FEED, 'w', encoding='utf-8') as f:
    json.dump({'listings': out}, f, ensure_ascii=False, indent=1)
missing = sum(1 for s in subjects if s['id'] not in books)
print(f'PDF: {total} | مواد بلا كتاب: {missing} | روابط طويلة متروكة: {skipped}')
