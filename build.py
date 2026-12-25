# Сборка сайта Прокатеки: страницы из src/ + каталог из фида Аренды Плюс -> dist/
#   python build.py feed.json      — из скачанного файла
#   python build.py                — скачать фид (FEED_URL и FEED_KEY в окружении)
# SITE_URL  — адрес сайта для sitemap/canonical; пока не задан, сайт закрыт от поисковиков.
import os, re, sys, json, html, shutil, urllib.request, urllib.parse, datetime

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC, TPL, OUT = ROOT + '/src', ROOT + '/tpl', ROOT + '/dist'
SITE_URL = os.environ.get('SITE_URL', '').rstrip('/')
WA = '79264614264'
FIRST = 24  # карточек в разметке раздела, остальные подгружает catalog.js

# Направления сайта -> категории фида. Порядок = приоритет, если товар попал в несколько.
DIRS = [
    dict(page='arenda-shatrov', name='Шатры', color='#2F5BEA', tint='#E7ECFC', roots=['63168'], section='catalog'),
    dict(page='arenda-mebeli', name='Мебель', color='#E8553A', tint='#FCE6E0', roots=['63148'], skip=['102690'], section='mebel-catalog'),
    dict(page='fan-kazino', name='Фан-казино', color='#23B5D3', tint='#E0F4F9', roots=['63133'], section='casino-catalog'),
    dict(page='kejtering', name='Кейтеринг', color='#141414', tint='#EDEDE8', roots=['63141'], section='catering-catalog'),
    dict(page='dekor', name='Декор', color='#F07FB0', tint='#FDE9F2', roots=['70605'], section='decor-catalog'),
    dict(page='master-klassy', name='Мастер-классы', color='#7A4FE0', tint='#EFE9FC', roots=['62427'], section='master-catalog'),
    dict(page='fotozony', name='Фотозоны', color='#A3C93A', tint='#F1F7E1', roots=['63139'], section='photo-catalog'),
    dict(page='zvuk-i-scena', name='Звук и сцена', color='#F5B700', tint='#FDF4D6', roots=['101279', '79190', '102810', '102785', '102694'], section='sound-catalog'),
    dict(page='interaktivy', name='Интерактивы', color='#12A36B', tint='#E3F5EC', roots=['102454'], section='inter-catalog'),
    dict(page='kvizy', name='Квизы и тимбилдинг', color='#B5179E', tint='#F8E3F3', roots=['90756'], section='quiz-catalog'),
]

def esc(s): return html.escape(str(s), quote=True)

def load_feed():
    if len(sys.argv) > 1:
        return json.load(open(sys.argv[1], encoding='utf-8'))
    env = lambda k: os.environ[k].strip().lstrip(chr(0xFEFF))
    req = urllib.request.Request(env('FEED_URL'), headers={'X-Feed-Key': env('FEED_KEY'), 'Accept-Encoding': 'identity'})
    return json.loads(urllib.request.urlopen(req, timeout=300).read().decode('utf-8'))

TR = dict(zip('абвгдеёжзийклмнопрстуфхцчшщъыьэюя', ['a','b','v','g','d','e','e','zh','z','i','j','k','l','m','n','o','p','r','s','t','u','f','h','c','ch','sh','shh','','y','','e','yu','ya']))
def slug(s):
    s = ''.join(TR.get(c, c) for c in s.lower())
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')[:60].strip('-')

def money(v): return '{:,}'.format(int(round(v))).replace(',', ' ') + ' ₽'

def unit(t, n):
    if t == 'days': return 'за сутки' if n <= 1 else 'за %d сут.' % n
    if t == 'hours' and n: return 'за %d ч' % n
    return ''

def price_of(p):
    """(текст цены, подпись) для карточки"""
    if p['price'] is None or p['price'] < 0: return 'По запросу', ''
    sub = ''
    st = p.get('station')
    if st: return 'от ' + money(p['price']), '' if st['bar'] else 'станция на %d чел' % st['guests_min']
    s = [x for x in p['sets'] if not x.get('on_request')]
    if s: sub = unit(s[0]['time_unit'], s[0]['min_time'])
    return ('от ' if p['price_from'] else '') + money(p['price']), sub

# из описаний убираем контакты и упоминания Аренды Плюс
BAD = re.compile(r'\+7|8\s?\(?495|495\)?\s?\d|@|https?://|www\.|Аренда\s*Плюс|arenda|по телефону|на почту|нашей компании|наш(ем|его)? сайт', re.I)
def clean_desc(t):
    t = re.sub(r'\s+', ' ', html.unescape(t or '')).strip()
    m = re.match(r'^[^.!?]{3,90}?[а-яёa-z0-9»)]\s+(?=[А-ЯЁ][а-яё])', t)  # заголовок без точки в начале описания
    if m and re.search(r'аренд|прокат|мероприят|заказ', m.group(0), re.I): t = t[m.end():]
    parts = re.split(r'(?<=[.!?])\s+(?=[А-ЯЁA-Z«"])', t)
    return [x for x in parts if x and not BAD.search(x)]

def paragraphs(sent, size=3):
    return [' '.join(sent[i:i + size]) for i in range(0, len(sent), size)]

def wa_link(text): return 'https://wa.me/%s?text=%s' % (WA, urllib.parse.quote(text))

# ---------------------------------------------------------------- данные
feed = load_feed()
cats = {c['id']: c for c in feed['categories']}
kids = {}
for c in feed['categories']: kids.setdefault(c.get('parent_id'), []).append(c['id'])
def desc_of(cid):
    out, st = set(), [cid]
    while st:
        x = st.pop(); out.add(x); st += kids.get(x, [])
    return out

for d in DIRS:
    d['chips'] = []
    chip_ids = d['roots'] if len(d['roots']) > 1 else [k for k in kids.get(d['roots'][0], []) if k not in d.get('skip', [])]
    for cid in chip_ids: d['chips'].append(dict(id=cid, name=cats[cid]['name'], all=desc_of(cid), items=[]))
    d['all'] = set().union(*[desc_of(r) for r in d['roots']])
    d['items'] = []

items = {}
for p in feed['products']:
    pc = set(p['category_ids'])
    home = None
    for d in DIRS:
        if not pc & d['all']: continue
        chips = [ch['id'] for ch in d['chips'] if pc & ch['all']]
        d['items'].append((p, chips))
        if home is None: home = (d, chips)
    if home:
        p['_dir'], p['_chips'] = home
        p['_url'] = 'p/%s-%s.html' % (p['id'], slug(p['name']))
        items[p['id']] = p
for d in DIRS:
    rank = {c['id']: i for i, c in enumerate(d['chips'])}
    d['items'].sort(key=lambda x: (not x[0]['available'], not x[1], min([rank[c] for c in x[1]] or [99]), x[0]['price'] < 0))
    cnt = {}
    for p, ch in d['items']:
        for c in ch: cnt[c] = cnt.get(c, 0) + 1
    d['chips'] = [dict(c, n=cnt[c['id']]) for c in d['chips'] if cnt.get(c['id'])]
    print('%-16s %5d товаров, %2d подразделов' % (d['page'], len(d['items']), len(d['chips'])))
print('страниц товаров:', len(items), 'из', len(feed['products']))

# ---------------------------------------------------------------- сборка
if os.path.exists(OUT): shutil.rmtree(OUT)
shutil.copytree(SRC, OUT)
for f in ('catalog.css', 'catalog.js'): shutil.copy(TPL + '/' + f, OUT + '/assets/' + f)
os.makedirs(OUT + '/assets/data'); os.makedirs(OUT + '/p')
VER = datetime.datetime.now().strftime('%y%m%d%H%M')
HEAD_ADD = '<link rel="stylesheet" href="assets/catalog.css?v=%s"><link rel="stylesheet" href="assets/site.css?v=%s">' % (VER, VER)
BODY_ADD = '<script src="assets/catalog.js?v=%s" defer></script><script src="assets/site.js?v=%s" defer></script>' % (VER, VER)
if not SITE_URL: HEAD_ADD += '<meta name="robots" content="noindex, nofollow">'

def chip_name(d, cid):
    for c in d['chips']:
        if c['id'] == cid: return c['name']
    return ''

def card_data(p, d, chips):
    pr, sub = price_of(p)
    return [p['id'], p['name'], pr, sub, p['pictures'][0] if p['pictures'] else '', p['_url'], chips]

def card_html(c, d):
    pid, name, pr, sub, pic, url, chips = c
    badge = chip_name(d, chips[0]) if chips else d['name']
    return ('<article class="pc-card pk-lift">'
            '<a class="pc-card__pic" href="%s" tabindex="-1"><img src="%s" alt="" loading="lazy" decoding="async"><span class="pc-badge"><i></i>%s</span></a>'
            '<div class="pc-card__body"><h3 class="pc-card__t"><a href="%s">%s</a></h3>'
            '<div class="pc-card__foot"><div class="pc-card__price"><b>%s</b>%s</div>'
            '<button type="button" class="pc-fav" data-pc-fav="%s" data-n="%s" data-d="%s" data-u="%s" data-p="%s">В избранное</button></div></div></article>'
            ) % (esc(url), esc(pic), esc(badge), esc(url), esc(name), esc(pr), ('<span>%s</span>' % esc(sub)) if sub else '',
                 esc(pid), esc(name), esc(d['name']), esc(url), esc(pic))

def plural(n, a, b, c):
    n10, n100 = n % 10, n % 100
    return a if n10 == 1 and n100 != 11 else b if 2 <= n10 <= 4 and not 12 <= n100 <= 14 else c

def catalog_section(d, sid):
    data = [card_data(p, d, ch) for p, ch in d['items']]
    json.dump(dict(chips=[[c['id'], c['name']] for c in d['chips']], items=data), open(OUT + '/assets/data/%s.json' % d['page'], 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    n = len(data)
    chips = '<button type="button" class="pc-chip" aria-pressed="true" data-k="">Все<span>%d</span></button>' % n
    chips += ''.join('<button type="button" class="pc-chip" aria-pressed="false" data-k="%s">%s<span>%d</span></button>' % (c['id'], esc(c['name']), c['n']) for c in d['chips'])
    cards = ''.join(card_html(c, d) for c in data[:FIRST])
    return ('<section id="%s" class="pc-cat" style="--pc:%s;--pt:%s" data-pc-dir="%s">'
            '<div class="pc-cat__head"><h2 class="pc-h2">Весь каталог: %s</h2><div class="pc-cat__count" data-pc-count>%d %s</div></div>'
            '<div class="pc-chips" role="group" aria-label="Подраздел">%s</div>'
            '<div class="pc-grid" data-pc-grid>%s</div>'
            '<button type="button" class="pc-more" data-pc-more%s>Показать ещё</button></section>'
            ) % (sid, d['color'], d['tint'], d['page'], esc(d['name'].lower()), n, plural(n, 'позиция', 'позиции', 'позиций'), chips, cards, '' if n > FIRST else ' hidden')

def finish(h):
    # Один плоский знак во всех шапках, подвалах и карточках товаров.
    h = re.sub(r'(<span style="[^"]*?)(border-radius: [0-9]+px;)([^"]*">\s*[ПРОКАТ]\s*</span>)', r'\1border-radius: 0;\3', h)
    # Keep the pixel magnifier supplied by each page.
    h = re.sub(r'<button[^>]*aria-label="Поиск по каталогу"[^>]*>(.*?)</button>',
               lambda m: '<form class="pk-lookup" role="search">' + m[1] +
               '<input type="search" aria-label="Поиск по каталогу" placeholder="Поиск по каталогу" '
               'aria-controls="pk-results" autocomplete="off">'
               '<button type="submit">Найти</button>'
               '<div class="pc-search__list" id="pk-results" aria-live="polite" hidden></div></form>',
               h, flags=re.S)
    h = h.replace('</head>', HEAD_ADD + '</head>', 1)
    return h.replace('</body>', BODY_ADD + '</body>', 1)

def section_span(h, sid):
    s = h.find('<section id="%s"' % sid)
    depth, i = 0, s
    while True:
        o, c = h.find('<section', i + 1), h.find('</section>', i + 1)
        if o != -1 and o < c: depth += 1; i = o
        elif depth: depth -= 1; i = c
        else: return s, c + len('</section>')

# страницы направлений
for d in DIRS:
    f = OUT + '/%s.html' % d['page']
    h = open(f, encoding='utf-8').read()
    if 'section' in d:
        s, e = section_span(h, d['section'])
        h = h[:s] + catalog_section(d, d['section']) + h[e:]
    else:
        i = h.find('<section id="%s"' % d['before'])
        h = h[:i] + catalog_section(d, 'catalog') + h[i:]
    open(f, 'w', encoding='utf-8').write(h)

# избранное: вместо демо-списка — настоящий из браузера
f = OUT + '/izbrannoe.html'
h = open(f, encoding='utf-8').read()
s = h.find('<aside'); s = h.find('<div class="z13">', s)
e = h.find('<div style="display: flex; flex-direction: column; gap: 10px; padding: 14px; border-radius: 14px; background: #1F1F1C', s)
h = h[:s] + '<div data-pc-favs></div>\n' + h[e:]
h = h.replace('14 позиций · 5 направлений</div>', '</div>', 1).replace('color: #B8B8B0">14 позиций', 'color: #B8B8B0" data-pc-favsum>14 позиций', 1)
h = re.sub(r'(<div style="font-size: 14px; color: #B8B8B0")>(</div>)', r'\1 data-pc-favsum>\2', h, count=1)
open(f, 'w', encoding='utf-8').write(h)

# все страницы из src: свои css/js
for fn in os.listdir(OUT):
    if fn.endswith('.html'):
        f = OUT + '/' + fn
        h = open(f, encoding='utf-8').read()
        if SITE_URL and fn != '404.html':
            h = h.replace('content="assets/og.jpg"', 'content="%s/assets/og.jpg"' % SITE_URL)
        open(f, 'w', encoding='utf-8').write(finish(h))

# поиск
json.dump([[p['id'], p['name'], p['_dir']['name'], p['pictures'][0] if p['pictures'] else '', p['_url'], price_of(p)[0]] for p in items.values()],
          open(OUT + '/assets/data/search.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

# ---------------------------------------------------------------- страницы товаров
T = open(SRC + '/poziciya.html', encoding='utf-8').read()
a = T.find('<span class="pk-fly')
a = T.find('\n', a) + 1
b = T.find('<footer')
b = T.rfind('\n', 0, b) + 1
TOP, BOTTOM = T[:a], T[b:]
TOP = TOP.replace('<head>', '<head><base href="../">', 1)
TOP = re.sub(r'<link rel="canonical"[^>]*>', '', TOP)

def item_page(p):
    d, chips = p['_dir'], p['_chips']
    name, pid = p['name'], p['id']
    sent = clean_desc(p['description'])
    lead = sent[0] if sent else ''
    if len(lead) > 220: lead = lead[:217].rsplit(' ', 1)[0] + '…'
    pr, sub = price_of(p)
    pics = p['pictures'] or ['']
    title = '%s — аренда на мероприятие | Прокатека' % name
    meta = '%s в аренду на мероприятие: %s. Доставка и монтаж по Москве и России.' % (name, pr.lower() if pr != 'По запросу' else 'цена по запросу')
    h = TOP
    h = re.sub(r'<title>[^<]*</title>', '<title>%s</title>' % esc(title), h, count=1)
    h = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="%s">' % esc(meta), h, count=1)
    h = re.sub(r'<meta property="og:title" content="[^"]*">', '<meta property="og:title" content="%s">' % esc(title), h, count=1)
    h = re.sub(r'<meta property="og:description" content="[^"]*">', '<meta property="og:description" content="%s">' % esc(meta), h, count=1)
    h = re.sub(r'<meta property="og:image" content="[^"]*">', '<meta property="og:image" content="%s">' % esc(pics[0]), h, count=1)
    if SITE_URL:
        h = h.replace('</head>', '<link rel="canonical" href="%s/%s">' % (SITE_URL, p['_url']) + '</head>', 1)
    ld = {'@context': 'https://schema.org', '@type': 'Product', 'name': name, 'image': pics[:5], 'description': ' '.join(sent)[:500],
          'brand': {'@type': 'Brand', 'name': 'Прокатека'}}
    if p['price'] > 0:
        ld['offers'] = {'@type': 'Offer', 'price': p['price'], 'priceCurrency': 'RUB', 'availability': 'https://schema.org/InStock'}
    h = h.replace('</head>', '<script type="application/ld+json">%s</script></head>' % json.dumps(ld, ensure_ascii=False).replace('</', '<\\/'), 1)

    crumbs = '<a href="index.html">Главная</a> / <a href="%s.html">%s</a>' % (d['page'], esc(d['name']))
    if chips: crumbs += ' / <a href="%s.html#k%s">%s</a>' % (d['page'], chips[0], esc(chip_name(d, chips[0])))
    thumbs = '<div class="pc-thumbs">%s</div>' % ''.join('<button type="button" class="pc-thumb" aria-pressed="%s" data-src="%s"><img src="%s" alt="" loading="lazy"></button>' % ('true' if i == 0 else 'false', esc(u), esc(u)) for i, u in enumerate(pics[:8])) if len(pics) > 1 else ''
    tags = ''.join('<span class="pc-tag"><i style="background:%s"></i>%s</span>' % (esc(c['hex'] or '#ccc'), esc(c['name'])) for c in p['colors'][:6])
    sets = ''
    real = [s for s in p['sets'] if s.get('name')]
    if real:
        btn = []
        for i, s in enumerate(real[:12]):
            if s.get('price') and not s.get('on_request'):
                sp = ('от ' if s.get('is_from') else '') + money(s['price'])
                su = unit(s['time_unit'], s['min_time'])
                if s.get('price_postfix'): su = (su + ' · ' if su else '') + 'за ' + s['price_postfix'].rstrip('.')
            elif s.get('price_buy') and not s.get('on_request_buy'):  # кейтеринг: аренды нет, только «купить»
                sp = ('от ' if s.get('is_from_buy') else '') + money(s['price_buy'])
                su = s.get('price_buy_postfix') or ''
            else:
                sp, su = 'по запросу', ''
            sta = ' data-portion="%d" data-fee="%d"' % (s['station']['portion_price'], s['station']['fee']) if s.get('station') else ''
            btn.append('<button type="button" class="pc-set" aria-pressed="%s" data-name="%s" data-price="%s" data-sub="%s"%s><b>%s</b>%s<em>%s</em></button>' % (
                'true' if i == 0 else 'false', esc(s['name']), esc(sp), esc(su), sta, esc(s['name']),
                ('<span>%s</span>' % esc(s['subtitle'])) if s.get('subtitle') else '', esc(sp + (' ' + su if su else ''))))
        sets = '<div class="pc-label">Комплектация</div><div class="pc-sets">%s</div>' % ''.join(btn)
        st = p.get('station')
        if st:
            sets += ('<div class="pc-guests" data-pc-guests data-min="%d" data-staff="%d"%s><span class="pc-label">%s</span><div class="pc-chips">%s'
                     '<input type="number" min="%d" placeholder="своё" inputmode="numeric" aria-label="Своё число гостей" data-pc-g></div>'
                     '<p class="pc-note" data-pc-staff hidden>От %d гостей на станцию выходит больше персонала — рассчитаем его отдельно.</p></div>') % (
                st['guests_min'], st['staff_from'], ' data-bar' if st['bar'] else '', 'Сколько гостей' if st['bar'] else 'Сколько гостей — по порции на каждого',
                ''.join('<button type="button" class="pc-chip" aria-pressed="%s" data-g="%d">%d</button>' % ('true' if g == st['guests_min'] else 'false', g, g) for g in st['guests_options']),
                st['guests_min'], st['staff_from'])
        s0 = real[0]
        if s0.get('price') and not s0.get('on_request'):
            pr = ('от ' if s0.get('is_from') else '') + money(s0['price'])
            sub = unit(s0['time_unit'], s0['min_time'])
        elif s0.get('price_buy') and not s0.get('on_request_buy'):
            pr = ('от ' if s0.get('is_from_buy') else '') + money(s0['price_buy'])
            sub = s0.get('price_buy_postfix') or ''
    groups = {}
    for x in p['params']:
        if x.get('value') in (None, ''): continue
        groups.setdefault(x.get('group') or '', []).append(x)
    params = ''
    for g, rows in groups.items():
        params += ('<div class="pc-pgroup">%s</div>' % esc(g)) if g and len(groups) > 1 else ''
        params += ''.join('<div class="pc-prow"><dt>%s</dt><dd>%s%s</dd></div>' % (esc(x['name']), esc(x['value']), (' ' + esc(x['unit'])) if x.get('unit') else '') for x in rows)
    desc = ''.join('<p>%s</p>' % esc(x) for x in paragraphs(sent[1:] if len(sent) > 1 else sent))
    wa = 'Здравствуйте! Интересует «%s» (%s).\nДата: \nГостей: \nГород: \n\nС сайта Прокатеки' % (name, d['name'])
    same = [x for x, ch in d['items'] if x['id'] != pid and chips and chips[0] in ch][:4] or [x for x, _ in d['items'] if x['id'] != pid][:4]
    similar = ''.join(card_html(card_data(x, d, x['_chips'] if x.get('_dir') is d else []), d) for x in same)
    info = ''
    st = p.get('station')
    if st and st.get('included'):
        info += '<section class="pc-wrap pc-inc"><h2 class="pc-h2">В %s включено</h2><div class="pc-inc__grid">%s</div></section>' % (
            'бар' if st['bar'] else 'станцию', ''.join('<div class="pc-inc__item"><b>%s</b><span>%s</span></div>' % (esc(x['title']), esc(x['text'])) for x in st['included']))
    if params or desc:
        info += '<section class="pc-wrap pc-info">%s%s</section>' % (
            ('<div><h2 class="pc-h2">Характеристики</h2><dl class="pc-params">%s</dl></div>' % params) if params else '',
            ('<div><h2 class="pc-h2">Описание</h2><div class="pc-desc">%s</div></div>' % desc) if desc else '')
    main = (
        '<div class="pc-crumbs">%s</div>'
        '<section class="pc-item" style="--pc:%s;--pt:%s" data-pc-item="%s" data-n="%s" data-d="%s" data-u="%s" data-p="%s">'
        '<div class="pc-gal"><div class="pc-gal__main"><img src="%s" alt="%s" data-pc-main></div>%s</div>'
        '<div class="pc-buy"><h1 class="pc-h1">%s</h1>%s%s'
        '<div class="pc-box"><div class="pc-price"><b data-pc-price>%s</b><span data-pc-sub>%s</span></div>%s'
        '<div class="pc-row"><label class="pc-field"><span class="pc-label">Дата события</span><input type="date" data-pc-date></label>'
        '<div class="pc-field"%s><span class="pc-label">Количество</span><div class="pc-qty"><button type="button" data-pc-q="-1" aria-label="Меньше">−</button><input type="number" min="1" value="1" inputmode="numeric" data-pc-qty aria-label="Количество"><button type="button" data-pc-q="1" aria-label="Больше">+</button></div></div></div>'
        '<div class="pc-actions"><button type="button" class="pc-btn pc-btn--main" data-pc-add>Добавить в избранное</button>'
        '<a class="pc-btn" data-goal="contact_wa" data-pc-wa href="%s" target="_blank" rel="noopener">Спросить в WhatsApp</a></div>'
        '<p class="pc-note">Доставку, монтаж и демонтаж считаем индивидуально — они зависят от площадки и даты.</p></div></div></section>'
        '%s'
        '<section class="pc-wrap"><div class="pc-cat__head"><h2 class="pc-h2">Похожие позиции</h2><a class="pc-link" href="%s.html">Весь раздел «%s» →</a></div><div class="pc-grid">%s</div></section>\n'
    ) % (crumbs, d['color'], d['tint'], esc(pid), esc(name), esc(d['name']), esc(p['_url']), esc(pics[0]),
         esc(pics[0]), esc(name), thumbs, esc(name),
         ('<p class="pc-lead">%s</p>' % esc(lead)) if lead else '', ('<div class="pc-tags">%s</div>' % tags) if tags else '',
         esc(pr), esc(sub), sets, ' hidden' if st else '', esc(wa_link(wa)), info, d['page'], esc(d['name']), similar)
    return finish(h + main + BOTTOM)

for p in items.values():
    open(OUT + '/' + p['_url'], 'w', encoding='utf-8').write(item_page(p))

# ---------------------------------------------------------------- robots / sitemap
if SITE_URL:
    today = datetime.date.today().isoformat()
    urls = [SITE_URL + '/'] + ['%s/%s' % (SITE_URL, f) for f in sorted(os.listdir(OUT)) if f.endswith('.html') and f not in ('index.html', '404.html', 'spasibo.html', 'izbrannoe.html', 'poziciya.html')]
    urls += ['%s/%s' % (SITE_URL, p['_url']) for p in items.values()]
    open(OUT + '/sitemap.xml', 'w', encoding='utf-8').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n%s</urlset>\n' % ''.join('<url><loc>%s</loc><lastmod>%s</lastmod></url>\n' % (esc(u), today) for u in urls))
    open(OUT + '/robots.txt', 'w', encoding='utf-8').write('User-agent: *\nDisallow: /izbrannoe.html\nDisallow: /*?utm_\nAllow: /\n\nSitemap: %s/sitemap.xml\n' % SITE_URL)
else:
    open(OUT + '/robots.txt', 'w', encoding='utf-8').write('User-agent: *\nDisallow: /\n')
    os.remove(OUT + '/sitemap.xml')
open(OUT + '/.nojekyll', 'w').close()
print('готово:', OUT)
