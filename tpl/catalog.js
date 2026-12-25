(function () {
  var WA = '79264614264';
  var PAGE = 24;
  var KEY = 'pk-cart';

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '[]') || []; } catch (e) { return []; } }
  function save(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} paint(); }
  function has(id) { return load().some(function (x) { return x.id === id; }); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function getJSON(url, cb, fail) { fetch(url).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(cb).catch(function () { if (fail) fail(); }); }

  document.addEventListener('pk:calculation', function (e) {
    var entry = e.detail, cart = load();
    var index = cart.findIndex(function (x) { return x.id === entry.id; });
    if (index < 0) cart.push(entry); else cart[index] = entry;
    save(cart); fly();
  });
  function fly() {
    var f = document.querySelector('.pk-fly'); if (!f) return;
    var b = f.classList.contains('pk-flyA');
    f.classList.remove('pk-flyA', 'pk-flyB'); void f.offsetWidth; f.classList.add(b ? 'pk-flyB' : 'pk-flyA');
  }

  function paint() {
    var n = load().length;
    document.querySelectorAll('.pk-favtext').forEach(function (t) { var c = t.nextElementSibling; if (c) c.textContent = n; });
    document.querySelectorAll('a[href="izbrannoe.html"][aria-label^="Избранное"]').forEach(function (a) {
      a.setAttribute('aria-label', 'Избранное: ' + n);
      a.querySelectorAll('span').forEach(function (s) { if (/^\d+$/.test(s.textContent.trim())) s.textContent = n; });
    });
    document.querySelectorAll('[data-pc-fav]').forEach(function (b) {
      var on = has(b.getAttribute('data-pc-fav'));
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.textContent = on ? 'В избранном' : 'В избранное';
    });
    var item = document.querySelector('[data-pc-item]');
    if (item) {
      var on = has(item.getAttribute('data-pc-item')), btn = item.querySelector('[data-pc-add]');
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.textContent = on ? 'В избранном — открыть' : 'Добавить в избранное';
    }
    if (document.querySelector('[data-pc-favs]')) renderFavs();
  }

  function fromEl(el) {
    return { id: el.getAttribute('data-pc-fav') || el.getAttribute('data-pc-item'), n: el.getAttribute('data-n'), d: el.getAttribute('data-d'), u: el.getAttribute('data-u'), p: el.getAttribute('data-p'), q: 1 };
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-pc-fav]');
    if (b) {
      var id = b.getAttribute('data-pc-fav'), a = load();
      if (has(id)) save(a.filter(function (x) { return x.id !== id; }));
      else { a.push(fromEl(b)); save(a); fly(); }
      return;
    }
    var s = e.target.closest('button[aria-label="Поиск по каталогу"], [data-pk-catalog-search]');
    if (s) { e.preventDefault(); openSearch(s); }
  });

  // ---------------------------------------------------------------- раздел каталога
  var sec = document.querySelector('[data-pc-dir]');
  if (sec) {
    var grid = sec.querySelector('[data-pc-grid]'), more = sec.querySelector('[data-pc-more]'), count = sec.querySelector('[data-pc-count]');
    var data = null, list = [], shown = 0, badge = {}, cur = '';
    var dirName = sec.querySelector('.pc-h2').textContent.replace(/^Весь каталог:\s*/, '');
    dirName = dirName.charAt(0).toUpperCase() + dirName.slice(1);

    function plural(n) { var a = n % 10, b = n % 100; return a === 1 && b !== 11 ? 'позиция' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'позиции' : 'позиций'; }
    function card(c) {
      var pr = c[2], sub = c[3], pic = c[4], url = c[5], bd = cur ? badge[cur] : c[6].length ? badge[c[6][0]] : dirName;
      return '<article class="pc-card pk-lift"><a class="pc-card__pic" href="' + esc(url) + '" tabindex="-1"><img src="' + esc(pic) + '" alt="" loading="lazy" decoding="async"><span class="pc-badge"><i></i>' + esc(bd) + '</span></a>' +
        '<div class="pc-card__body"><h3 class="pc-card__t"><a href="' + esc(url) + '">' + esc(c[1]) + '</a></h3><div class="pc-card__foot"><div class="pc-card__price"><b>' + esc(pr) + '</b>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + '</div>' +
        '<button type="button" class="pc-fav" data-pc-fav="' + esc(c[0]) + '" data-n="' + esc(c[1]) + '" data-d="' + esc(dirName) + '" data-u="' + esc(url) + '" data-p="' + esc(pic) + '">В избранное</button></div></div></article>';
    }
    function show(n) {
      grid.insertAdjacentHTML('beforeend', list.slice(shown, shown + n).map(card).join(''));
      shown = Math.min(list.length, shown + n);
      more.hidden = shown >= list.length;
      paint();
    }
    // Быстрые переходы с первого экрана. ID штатных фильтров берём из текущего каталога.
    var jumps = Array.from(document.querySelectorAll('[data-pc-jump]'));
    var shortcuts = Object.create(null);
    var matches = {
      '@lounge': {groups:['Диваны','Кресла','Пуфы','Барные стойки']},
      '@arch': {name:/(?:^|[^а-яё])арк[аиу]|ширм/i},
      '@cloth': {name:/текстиль|скатерт/i},
      '@light': {groups:['Лампы и светильники'], name:/гирлянд/i},
      '@neon': {name:/неон|надпис/i},
      '@vr': {name:/\bvr\b|виртуальн/i},
      '@craft': {name:/роспись|гончар|глины|макраме|свеч|браслет|рукодел/i},
      '@flowers': {name:/букет|флорист/i},
      '@mic': {name:/микрофон/i},
      '@stage': {groups:['Сцены и подиумы','Световое оборудование']}
    };
    function showShortcut(key, filter) {
      var chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'pc-chip';
      chip.dataset.quick = '';
      chip.dataset.k = key;
      chip.textContent = filter.title;
      var total = document.createElement('span');
      total.textContent = filter.items.length;
      chip.append(total);
      sec.querySelector('.pc-chip').after(chip);
    }
    function activate(button) {
      var target = button.dataset.pcJump;
      var key = '';
      var rule = matches[target];
      if (rule) {
        key = target;
        shortcuts[key] = {
          title: button.textContent.trim(),
          items: data.items.filter(function (c) {
            return (rule.name && rule.name.test(c[1])) ||
              (rule.groups && c[6].some(function (id) { return rule.groups.includes(badge[id]); }));
          })
        };
      } else if (target !== '*') {
        var chip = data.chips.find(function (pair) { return pair[1].toLowerCase() === target.toLowerCase(); });
        if (chip) key = chip[0];
      }
      pick(key, true);
      history.replaceState(null, '', location.pathname + location.search + (key ? '#k' + key : '#' + sec.id));
    }
    jumps.forEach(function (b) {
      b.addEventListener('click', function () {
        var target = b.dataset.pcJump;
        if (target[0] === '!') {
          var field = document.querySelector('.pc-tool [data-field="' + target[1] + '"]');
          if (field) {
            field.querySelector('[data-pick="' + target.slice(2) + '"]').click();
            field.closest('section').scrollIntoView({block:'start'});
            return;
          }
        }
        ready(function () { activate(b); });
      });
    });
    function pick(k, scroll) {
      var quick = shortcuts[k];
      var previous = sec.querySelector("[data-quick]");
      if (previous) previous.remove();
      if (quick) showShortcut(k, quick);
      sec.querySelectorAll('.pc-chip').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-k') === k ? 'true' : 'false'); });
      cur = quick ? '' : k;
      list = quick ? quick.items : k ? data.items.filter(function (c) { return c[6].indexOf(k) > -1; }) : data.items;
      count.textContent = list.length + ' ' + plural(list.length);
      grid.innerHTML = ''; shown = 0; show(PAGE);
      var active = sec.querySelector('.pc-chip[aria-pressed="true"]');
      if (active) {
        var strip = active.parentElement;
        var left = active.getBoundingClientRect().left - strip.getBoundingClientRect().left;
        strip.scrollLeft += left + (active.offsetWidth - strip.clientWidth) / 2;
      }
      if (!list.length) count.textContent = 'Пока нет позиций. Выберите другой раздел или «Все».';
      if (scroll) sec.scrollIntoView({ block: 'start' });
    }
    var pending = null;
    function ready(cb) {
      if (data) return cb();
      if (pending) { pending = cb; return; }
      pending = cb;
      getJSON('assets/data/' + sec.getAttribute('data-pc-dir') + '.json', function (d) {
        data = d; d.chips.forEach(function (c) { badge[c[0]] = c[1]; }); list = d.items; shown = grid.children.length;
        var apply = pending;
        pending = null;
        apply();
      }, function () {
        pending = null;
        count.textContent = 'Не удалось загрузить каталог. Нажмите на фильтр ещё раз.';
        sec.scrollIntoView({block:'start'});
      });
    }
    sec.addEventListener('click', function (e) {
      var c = e.target.closest('.pc-chip');
      if (c) { var k = c.getAttribute('data-k'); ready(function () { pick(k); }); try { history.replaceState(null, '', k ? '#k' + k : location.pathname); } catch (x) {} }
      if (e.target.closest('[data-pc-more]')) ready(function () { show(PAGE); });
    });
    var m = /^#k(\d+|@[a-z]+)$/.exec(location.hash);
    if (m) ready(function () {
      if (m[1][0] === '@') {
        var jump = jumps.find(function (b) { return b.dataset.pcJump === m[1]; });
        if (jump) activate(jump);
      } else pick(m[1], true);
    });
  }

  // ---------------------------------------------------------------- карточка товара
  var item = document.querySelector('[data-pc-item]');
  if (item) {
    var main = item.querySelector('[data-pc-main]'), qty = item.querySelector('[data-pc-qty]'), date = item.querySelector('[data-pc-date]'), wa = item.querySelector('[data-pc-wa]');
    var price = item.querySelector('[data-pc-price]'), sub = item.querySelector('[data-pc-sub]');
    var gbox = item.querySelector('[data-pc-guests]'), guests = gbox ? +gbox.getAttribute('data-min') : 0;
    function rub(n) { return n.toLocaleString('ru-RU') + '\u00a0₽'; }
    function station() {
      if (!gbox) return;
      var bar = gbox.hasAttribute('data-bar');
      item.querySelectorAll('.pc-set[data-portion]').forEach(function (b) {
        var pr = rub(+b.getAttribute('data-fee') + +b.getAttribute('data-portion') * guests), su = bar ? '' : 'станция на ' + guests + ' чел';
        b.setAttribute('data-price', pr); b.setAttribute('data-sub', su);
        b.querySelector('em').textContent = pr + (su ? ' ' + su : '');
      });
      var s = item.querySelector('.pc-set[aria-pressed="true"]');
      if (s) { price.textContent = s.getAttribute('data-price'); sub.textContent = s.getAttribute('data-sub'); }
      gbox.querySelector('[data-pc-staff]').hidden = guests < +gbox.getAttribute('data-staff');
    }
    function set() {
      var s = item.querySelector('.pc-set[aria-pressed="true"]'), n = s ? s.getAttribute('data-name') : '';
      return gbox ? (n ? n + ' · ' : '') + guests + ' гостей' : n;
    }
    function q() { return Math.max(1, parseInt(qty.value, 10) || 1); }
    function upd() {
      var t = 'Здравствуйте! Интересует «' + item.getAttribute('data-n') + '» (' + item.getAttribute('data-d') + ')' + (set() ? ', ' + set() : '') + '.' + (gbox ? '' : '\nКоличество: ' + q()) +
        '\nДата: ' + (date.value ? date.value.split('-').reverse().join('.') : '') + (gbox ? '' : '\nГостей: ') + '\nГород: \n\nС сайта Прокатеки: ' + location.href.split('#')[0];
      wa.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(t);
      var a = load(), i = a.findIndex(function (x) { return x.id === item.getAttribute('data-pc-item'); });
      if (i > -1) { a[i].q = q(); a[i].s = set(); a[i].t = date.value; save(a); }
    }
    item.addEventListener('click', function (e) {
      var t = e.target.closest('.pc-thumb');
      if (t) { item.querySelectorAll('.pc-thumb').forEach(function (b) { b.setAttribute('aria-pressed', b === t ? 'true' : 'false'); }); main.src = t.getAttribute('data-src'); }
      var s = e.target.closest('.pc-set');
      if (s) {
        item.querySelectorAll('.pc-set').forEach(function (b) { b.setAttribute('aria-pressed', b === s ? 'true' : 'false'); });
        price.textContent = s.getAttribute('data-price'); sub.textContent = s.getAttribute('data-sub'); upd();
      }
      var g = e.target.closest('[data-g]');
      if (g) {
        guests = +g.getAttribute('data-g'); gbox.querySelector('[data-pc-g]').value = '';
        gbox.querySelectorAll('[data-g]').forEach(function (b) { b.setAttribute('aria-pressed', b === g ? 'true' : 'false'); });
        station(); upd();
      }
      var d = e.target.closest('[data-pc-q]');
      if (d) { qty.value = Math.max(1, q() + parseInt(d.getAttribute('data-pc-q'), 10)); upd(); }
      if (e.target.closest('[data-pc-add]')) {
        if (has(item.getAttribute('data-pc-item'))) { location.href = 'izbrannoe.html'; return; }
        var a = load(), x = fromEl(item); x.q = q(); x.s = set(); x.t = date.value; a.push(x); save(a); fly();
      }
    });
    qty.addEventListener('input', upd); date.addEventListener('change', upd);
    if (gbox) gbox.querySelector('[data-pc-g]').addEventListener('change', function () {
      var min = +gbox.getAttribute('data-min'), v = Math.max(min, parseInt(this.value, 10) || min);
      this.value = v; guests = v;
      gbox.querySelectorAll('[data-g]').forEach(function (b) { b.setAttribute('aria-pressed', +b.getAttribute('data-g') === v ? 'true' : 'false'); });
      station(); upd();
    });
    var saved = load().filter(function (x) { return x.id === item.getAttribute('data-pc-item'); })[0];
    if (saved) {
      qty.value = saved.q || 1; if (saved.t) date.value = saved.t;
      var sg = /(\d+) гостей$/.exec(saved.s || '');
      if (gbox && sg) { var gi = gbox.querySelector('[data-pc-g]'); gi.value = sg[1]; gi.dispatchEvent(new Event('change')); }
      var sn = (saved.s || '').replace(/( · )?\d+ гостей$/, '');
      item.querySelectorAll('.pc-set').forEach(function (b) { if (b.getAttribute('data-name') === sn) b.click(); });
    }
    upd();
  }

  // ---------------------------------------------------------------- поиск
  var idx = null, box = null, searchTrigger = null;
  function norm(s) { return String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^а-яa-z0-9]+/g, ' ').trim(); }
  function keyboard(s) {
    var from = "qwertyuiop[]asdfghjkl;'zxcvbnm,.", to = 'йцукенгшщзхъфывапролджэячсмитьбю';
    return s.toLowerCase().split('').map(function (c) { var i = from.indexOf(c); return i < 0 ? c : to[i]; }).join('');
  }
  function token(s) {
    if (/^стул(?:а|у|ом|е|ья|ьев|ьям|ьями|ьях)?$/.test(s)) return 'стул';
    if (/^стол(?:а|у|ом|е|ы|ов|ам|ами|ах)?$/.test(s)) return 'стол';
    if (/^микрофон(?:а|у|ом|е|ы|ов|ам|ами|ах)?$/.test(s)) return 'микрофон';
    if (/^шат(?:ер|р)/.test(s)) return 'шат';
    if (s === 'вр') return 'vr';
    if (/^диван/.test(s)) return 'диван';
    return s;
  }
  function searchRows(q) {
    var query = norm(q), words = query.split(/\s+/).filter(Boolean).map(token);
    var phrase = words.join(' ');
    function rank(row) {
      var name = norm(row[1]), category = norm(row[2]), n = name.split(' ').map(token).join(' '), d = category.split(' ').map(token).join(' ');
      if (!words.every(function (w) { return n.includes(w) || d.includes(w); })) return -1;
      // Для «стулья» начало «Стул …» важнее упоминания стула в середине названия.
      var prefix = name.indexOf(query) === 0 ? 35 : (n === phrase || n.startsWith(phrase + ' ')) ? 30 : 0;
      return (name === query ? 100 : 0) + prefix + words.reduce(function (score, w) {
        return score + (n.split(' ').includes(w) ? 15 : n.includes(w) ? 7 : 1);
      }, 0);
    }
    return idx.map(function (row, i) { return { row: row, score: rank(row), order: i }; }).filter(function (x) { return x.score >= 0; })
      .sort(function (a, b) { return b.score - a.score || a.order - b.order; }).map(function (x) { return x.row; });
  }
  function renderMatches(inp, out) {
    if (!idx) return;
    var q = inp.value.trim();
    if (!norm(q)) { out.innerHTML = '<div class="pc-search__hint">В каталоге ' + idx.length + ' позиций. Введите название или направление.</div>'; return; }
    var res = searchRows(q), corrected = '';
    if (!res.length && /^[a-z\s\[\];,.'0-9]+$/i.test(q)) {
      corrected = keyboard(q); if (norm(corrected)) res = searchRows(corrected);
    }
    out.innerHTML = res.length ? '<div class="pc-search__hint">' + (corrected ? 'Ищем: ' + esc(corrected) + ' · ' : '') + 'Найдено: ' + res.length + (res.length > 40 ? ' · показаны первые 40, уточните запрос' : '') + '</div>' + res.slice(0, 40).map(function (r) {
      return '<a class="pc-hit" href="' + esc(r[4]) + '"><img src="' + esc(r[3]) + '" alt="" loading="lazy"><span><b>' + esc(r[1]) + '</b><span>' + esc(r[2]) + ' · ' + esc(r[5]) + '</span></span></a>';
    }).join('') : '<div class="pc-search__hint">Ничего не нашли. Попробуйте другое слово или <a href="izbrannoe.html">оставьте заявку</a> — подберём сами.</div>';
  }
  function initLookup(form) {
    var input = form.querySelector('input'), list = form.querySelector('.pc-search__list');
    var wide = window.matchMedia('(min-width: 1280px)');
    function hint() {
      input.placeholder = wide.matches ? 'Поиск по каталогу — шатры, мебель, аттракционы' : 'Поиск по каталогу';
    }
    hint();
    wide.addEventListener('change', hint);
    var loading = false;
    function show() {
      list.hidden = false;
      if (idx) { renderMatches(input, list); return; }
      if (loading) return;
      loading = true;
      list.innerHTML = '<div class="pc-search__hint">Загружаем каталог…</div>';
      getJSON('assets/data/search.json', function (rows) {
        loading = false;
        idx = rows;
        renderMatches(input, list);
      }, function () {
        loading = false;
        list.innerHTML = '<div class="pc-search__hint">Не удалось загрузить каталог. <button type="button" data-retry>Повторить</button> или <a href="index.html#catalog">открыть каталог</a>.</div>';
      });
    }
    input.addEventListener('focus', show);
    input.addEventListener('click', function () { if (list.hidden) show(); });
    input.addEventListener('input', show);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      input.focus();
      show();
    });
    form.addEventListener('click', function (e) {
      if (e.target.closest('[data-retry]')) input.focus();
    });
    document.addEventListener('click', function (e) {
      if (!form.contains(e.target)) list.hidden = true;
    });
    form.addEventListener('focusout', function () {
      setTimeout(function () { if (!form.contains(document.activeElement)) list.hidden = true; }, 0);
    });
    form.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        input.focus();
        list.hidden = true;
      }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      if (list.hidden) show();
      var links = Array.from(list.querySelectorAll('.pc-hit'));
      var next = links.indexOf(e.target) + (e.key === 'ArrowDown' ? 1 : -1);
      if (next < 0) input.focus();
      else if (links[next]) links[next].focus();
    });
  }
  var lookup = document.querySelector('.pk-lookup');
  if (lookup) initLookup(lookup);

  function closeSearch() {
    if (!box || box.hidden) return;
    box.hidden = true;
    if (searchTrigger) { searchTrigger.setAttribute('aria-expanded', 'false'); searchTrigger.focus(); }
  }
  function openSearch(trigger) {
    searchTrigger = trigger;
    if (!box) {
      box = document.createElement('div');
      box.className = 'pc-search'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Поиск по каталогу'); box.setAttribute('aria-modal', 'true');
      box.innerHTML = '<div class="pc-search__box"><div class="pc-search__bar"><input type="search" placeholder="Что ищем? Шатёр, стулья, рулетка…" aria-label="Поиск"><button type="button" aria-label="Закрыть">✕</button></div><div class="pc-search__list" aria-live="polite"><div class="pc-search__hint">Загружаем каталог…</div></div></div>';
      document.body.appendChild(box);
      var inp = box.querySelector('input'), out = box.querySelector('.pc-search__list');
      function run() { renderMatches(inp, out); }
      function fetchIndex() {
        out.innerHTML = '<div class="pc-search__hint">Загружаем каталог…</div>';
        getJSON('assets/data/search.json', function (d) { idx = d; run(); }, function () {
          out.innerHTML = '<div class="pc-search__hint">Не удалось загрузить каталог. <button type="button" data-pk-search-retry>Повторить</button> или <a href="index.html#catalog">открыть каталог</a>.</div>';
        });
      }
      inp.addEventListener('input', run);
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var h = out.querySelector('.pc-hit'); if (h) location.href = h.href; } });
      box.addEventListener('click', function (e) { if (e.target === box || e.target.closest('[aria-label="Закрыть"]')) closeSearch(); if (e.target.closest('[data-pk-search-retry]')) fetchIndex(); });
      document.addEventListener('keydown', function (e) {
        if (box.hidden) return;
        if (e.key === 'Escape') closeSearch();
        if (e.key === 'Tab') {
          var focusable = box.querySelectorAll('input,button,a[href]'), first = focusable[0], last = focusable[focusable.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
      });
      fetchIndex();
    }
    box.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    box.querySelector('input').focus();
  }

  function plur(n, a, b, c) { var x = n % 10, y = n % 100; return x === 1 && y !== 11 ? a : x >= 2 && x <= 4 && (y < 12 || y > 14) ? b : c; }
  function renderFavs() {
    var a = load(), wrap = document.querySelector('[data-pc-favs]'), sum = document.querySelector('[data-pc-favsum]');
    var dirs = {};
    a.forEach(function (x) { (dirs[x.d] = dirs[x.d] || []).push(x); });
    var nd = Object.keys(dirs).length;
    if (sum) sum.textContent = a.length ? a.length + ' ' + plur(a.length, 'позиция', 'позиции', 'позиций') + ' · ' + nd + ' ' + plur(nd, 'направление', 'направления', 'направлений') : 'Пока пусто';
    var hasDirs = requestedDirs && requestedDirs.length;
    if (hasDirs && !a.length && sum) sum.textContent = 'Подберём оборудование по вашему запросу';
    wrap.hidden = !!hasDirs && !a.length;
    wrap.innerHTML = a.length ? Object.keys(dirs).map(function (d) {
      return '<div class="pc-favs"><b style="padding:10px 12px 4px;font-size:15px">' + esc(d) + '</b>' + dirs[d].map(function (x) {
        return '<div class="pc-favrow"><img src="' + esc(x.p) + '" alt=""><a href="' + esc(x.u) + '">' + esc(x.n) + (x.s ? '<small>' + esc(x.s) + '</small>' : '') + '</a>' + (x.params || /гостей$/.test(x.s || '') ? '' : '<span class="pc-q">≈ ' + (x.q || 1) + ' шт</span>') + '' +
          '<button type="button" data-pc-del="' + esc(x.id) + '" aria-label="Убрать из избранного: ' + esc(x.n) + '">✕</button></div>';
      }).join('') + '</div>';
    }).join('') : '<p style="margin:0;padding:12px;color:#B8B8B0;font-size:14px;line-height:1.5">Добавляйте позиции кнопкой «В избранное» в каталоге — они соберутся здесь списком для менеджера. <a href="index.html#catalog" style="color:#F5B700;font-weight:700">В каталог →</a></p>';
    if (window.pcMsg) window.pcMsg();
  }

  function contactFields(name, tel) {
    var fields = [name, tel];
    fields.forEach(function (field) {
      field.required = true;
      var error = document.createElement('span');
      error.className = 'pc-field-error';
      error.id = 'pc-error-' + field.type;
      error.setAttribute('role', 'alert');
      field.after(error);
      field.setAttribute('aria-describedby', error.id);
      field.addEventListener('input', function () {
        field.setAttribute('aria-invalid', 'false');
        error.textContent = '';
      });
    });
    return function () {
      var phone = tel.value.trim();
      var validPhone = /^\+?[\d ()-]+$/.test(phone) && /^\d{10,15}$/.test(phone.replace(/\D/g, ''));
      var errors = [name.value.trim() ? '' : 'Введите имя', validPhone ? '' : 'Проверьте телефон. Нужны от 10 до 15 цифр.'];
      fields.forEach(function (field, i) {
        field.setAttribute('aria-invalid', String(!!errors[i]));
        document.getElementById('pc-error-' + field.type).textContent = errors[i];
      });
      var first = errors.findIndex(Boolean);
      if (first >= 0) fields[first].focus();
      return first < 0;
    };
  }

  function copyText(text, done, failed) {
    if (!navigator.clipboard || !navigator.clipboard.writeText) return failed();
    navigator.clipboard.writeText(text).then(done, failed);
  }

  function preview(text, telegram) {
    var dialog = document.createElement('dialog');
    dialog.className = 'pc-draft';
    dialog.setAttribute('aria-labelledby', 'pc-draft-heading');
    dialog.innerHTML = '<h2 id="pc-draft-heading">Проверьте заявку</h2>' +
      '<p>Заявка ещё не отправлена. Откройте WhatsApp и нажмите «Отправить» в чате.</p>' +
      '<textarea readonly aria-label="Черновик заявки"></textarea>' +
      '<a target="_blank" rel="noopener noreferrer">Открыть WhatsApp ↗</a>' +
      '<button type="button" class="pc-copy">Скопировать заявку</button>' +
      '<p role="status">Если WhatsApp не открылся, скопируйте текст и отправьте его менеджеру вручную.</p>' +
      '<button type="button" class="pc-edit">Вернуться к форме</button>';
    var area = dialog.querySelector('textarea'), status = dialog.querySelector('[role=status]');
    area.value = text;
    dialog.querySelector('a').href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text);
    if (telegram) {
      dialog.querySelector('p').textContent = 'Скопируйте заявку, откройте Telegram и отправьте текст менеджеру в чате.';
      dialog.querySelector('a').href = 'https://t.me/+' + WA;
      dialog.querySelector('a').textContent = 'Открыть Telegram ↗';
      status.textContent = 'Текст нужно вставить в чат вручную.';
      dialog.querySelector('a').before(dialog.querySelector('.pc-copy'));
    }
    dialog.querySelector('.pc-copy').onclick = function () {
      copyText(text, function () { status.textContent = 'Текст скопирован. Вставьте его в чат с менеджером.'; },
        function () { area.focus(); area.select(); status.textContent = 'Текст выделен. Выберите «Копировать» в меню устройства.'; });
    };
    dialog.querySelector('.pc-edit').onclick = function () { dialog.close(); };
    dialog.onclose = function () { dialog.remove(); };
    document.body.appendChild(dialog);
    dialog.showModal();
  }

  var quick = document.querySelector('#form');
  if (quick && quick.querySelector('input[type=tel]')) {
    var client = quick.querySelector('input[type=text]'), phone = quick.querySelector('input[type=tel]');
    var validateQuick = contactFields(client, phone);
    var prepare = quick.querySelector('button');
    prepare.textContent = 'Подготовить заявку';
    prepare.onclick = function () {
      if (!validateQuick()) return;
      preview(['Заявка с сайта Прокатеки', 'Нужен расчёт — ' + document.querySelector('h1').textContent.trim(),
        'Имя: ' + client.value.trim(), 'Телефон: ' + phone.value.trim()].join('\n'));
    };
    quick.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.isComposing && e.target.matches('input')) {
        e.preventDefault();
        prepare.click();
      }
    });
  }

  var questions = [
    ['Формат', 'Какое событие планируете?', ['Корпоратив', 'Свадьба', 'День рождения', 'Выпускной', 'Детский праздник', 'Конференция', 'Другое']],
    ['Гостей', 'Сколько будет гостей?', ['до 30', '30–80', '80–150', '150–300', 'больше 300']],
    ['Где пройдёт', 'Где пройдёт событие?', ['В помещении', 'На улице', 'Пока не знаем']],
    ['Бюджет', 'На какой бюджет ориентируетесь?', ['до 150 тыс. ₽', '150–400 тыс. ₽', '400 тыс. – 1 млн ₽', 'больше 1 млн ₽', 'Пока не знаем']]
  ];
  var question = document.getElementById('pc-question');
  if (question) {
    var steps = document.getElementById('pc-steps'), choices = question.nextElementSibling;
    var previous = document.getElementById('pc-previous'), proceed = document.getElementById('pc-continue');
    var answers = [], step = 0;
    function renderStep(focus) {
      var review = step === questions.length, current = questions[step];
      steps.setAttribute('aria-label', 'Шаг ' + (step + 1) + ' из 5');
      steps.nextElementSibling.textContent = (step + 1) + ' / 5';
      Array.from(steps.children).forEach(function (bar, i) { bar.style.background = i <= step ? '#F5B700' : '#55554F'; });
      question.textContent = review ? 'Проверьте ответы' : current[1];
      choices.setAttribute('aria-label', question.textContent);
      choices.replaceChildren();
      (review ? questions : current[2]).forEach(function (entry, i) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'z3';
        if (review) {
          btn.textContent = entry[0] + ' · ' + entry[2][answers[i]] + ' ✎';
          btn.onclick = function () { step = i; renderStep(true); };
        } else {
          btn.setAttribute('aria-pressed', String(answers[step] === i));
          btn.innerHTML = '<span class="z6" aria-hidden="true"></span>';
          btn.append(entry);
          btn.onclick = function () {
            answers[step] = i;
            step = answers.length === questions.length ? questions.length : step + 1;
            renderStep(true);
          };
        }
        choices.append(btn);
      });
      previous.style.visibility = step ? 'visible' : 'hidden';
      proceed.hidden = !review;
      if (review) proceed.href = 'izbrannoe.html#pick=' + answers.join('.');
      if (focus) {
        question.focus({preventScroll:true});
        question.scrollIntoView({block:'nearest'});
      }
    }
    previous.onclick = function () { if (step) { step--; renderStep(true); } };
    renderStep(false);
  }

  var favs = document.querySelector('[data-pc-favs]');
  if (favs) {
    var groups = [].slice.call(document.querySelectorAll('[role="group"][aria-label]'));
    var on = document.querySelector('[role="group"] [aria-pressed="true"]'), off = document.querySelector('[role="group"] [aria-pressed="false"]');
    var cOn = on ? on.className : '', cOff = off ? off.className : '';
    function press(b, v) { b.setAttribute('aria-pressed', v ? 'true' : 'false'); b.className = v ? cOn : cOff; }
    groups.forEach(function (g) { g.querySelectorAll('[aria-pressed]').forEach(function (b) { press(b, false); }); });
    if (/^#pick=\d\.\d\.\d\.\d$/.test(location.hash)) {
      var picked = location.hash.slice(6).split('.');
      questions.forEach(function (q, i) {
        var group = groups.find(function (g) { return g.getAttribute('aria-label') === q[0]; });
        if (!group) return;
        var selected = Array.from(group.querySelectorAll('button')).find(function (b) {
          return b.textContent.trim().replace(/\s+/g, ' ') === q[2][picked[i]];
        });
        if (selected) press(selected, true);
      });
      history.replaceState(null, '', location.pathname + location.search);
    }
    function val(g) { return [].map.call(g.querySelectorAll('[aria-pressed="true"]'), function (b) { return b.textContent.trim(); }).join(', '); }
    function gv(name) { var g = groups.filter(function (x) { return x.getAttribute('aria-label') === name; })[0]; return g ? val(g) : ''; }
    function field(label) {
      var l = [].filter.call(document.querySelectorAll('label'), function (x) { return x.textContent.trim().indexOf(label) === 0; })[0];
      return l ? l.querySelector('input,textarea') : null;
    }
    var F = { date: field('Дата'), dur: field('Длительность'), addr: field('Адрес'), wish: field('Пожелания'), name: field('Имя'), tel: field('Телефон'), mail: field('Почта') };
    var messageBox = document.querySelector('[aria-label="Текст сообщения"]');
    var validateContacts = contactFields(F.name, F.tel);
    function v(el) { return el && el.value ? el.value.trim() : ''; }
    var directionNames = { 'interaktivy':'Интерактивы','arenda-mebeli':'Мебель','fan-kazino':'Фан-казино','kejtering':'Кейтеринг','arenda-shatrov':'Шатры','dekor':'Декор','master-klassy':'Мастер-классы','fotozony':'Фотозоны','zvuk-i-scena':'Звук и сцена','kvizy':'Квизы и тимбилдинг' };
    var requestedDirs = Array.from(new Set((new URLSearchParams(location.search).get('directions') || '').split(','))).filter(function (d) { return Object.prototype.hasOwnProperty.call(directionNames, d); });
    var directionsBox = document.querySelector('[data-order-directions]');
    function renderDirections() {
      if (!directionsBox) return;
      directionsBox.replaceChildren();
      directionsBox.hidden = !requestedDirs.length;
      requestedDirs.forEach(function (id) {
        var chip = document.createElement('button');
        chip.type = 'button';
        chip.textContent = directionNames[id] + '  ×';
        chip.setAttribute('aria-label', 'Убрать направление ' + directionNames[id]);
        chip.onclick = function () {
          requestedDirs = requestedDirs.filter(function (d) { return d !== id; });
          var url = new URL(location.href);
          if (requestedDirs.length) url.searchParams.set('directions', requestedDirs.join(','));
          else url.searchParams.delete('directions');
          history.replaceState(null, '', url.href);
          renderDirections();
          renderFavs();
        };
        directionsBox.append(chip);
      });
    }
    renderDirections();
    function msg() {
      var L = ['Заявка с сайта Прокатеки'];
      if (v(F.name) || v(F.tel)) L.push('Имя: ' + v(F.name) + (v(F.tel) ? ' · ' + v(F.tel) : '') + (v(F.mail) ? ' · ' + v(F.mail) : ''));
      if (gv('Где удобнее ответить')) L.push('Ответить: ' + gv('Где удобнее ответить'));
      var ev = [gv('Формат'), gv('Гостей') && 'гостей ' + gv('Гостей'), v(F.date) && v(F.date).split('-').reverse().join('.'), v(F.dur)].filter(Boolean);
      if (ev.length) L.push('Событие: ' + ev.join(' · '));
      var pl = [gv('Где пройдёт'), v(F.addr), gv('Когда можно начать монтаж') && 'монтаж: ' + gv('Когда можно начать монтаж'), gv('Заезд и разгрузка')].filter(Boolean);
      if (pl.length) L.push('Площадка: ' + pl.join(' · '));
      if (gv('Бюджет')) L.push('Бюджет: ' + gv('Бюджет'));
      if (gv('Что важно')) L.push('Важно: ' + gv('Что важно'));
      if (requestedDirs.length) L.push('Направления: ' + requestedDirs.map(function (d) { return directionNames[d]; }).join(', '));
      if (v(F.wish)) L.push('Пожелания: ' + v(F.wish));
      var a = load();
      if (a.length) { L.push('', 'Примерный список:'); a.forEach(function (x) { L.push('— ' + x.d + ': ' + x.n + (x.s ? ' (' + x.s + ')' : '') + (x.params || /гостей$/.test(x.s || '') ? '' : ' ≈ ' + (x.q || 1) + ' шт') + (x.t ? ', ' + x.t.split('-').reverse().join('.') : '')); }); }
      try { var src = JSON.parse(localStorage.getItem('pk-src') || 'null'); if (src) L.push('', 'Источник: ' + Object.keys(src).map(function (k) { return k + '=' + src[k]; }).join(' · ')); } catch (e) {}
      var t = L.join('\n');
      if (messageBox) messageBox.textContent = t;
      document.querySelectorAll('aside a[data-goal="contact_wa"]').forEach(function (x) { x.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(t); });
      return t;
    }
    window.pcMsg = msg;
    function copy(t, button) {
      copyText(t, function () {
        var old = button.textContent;
        button.textContent = 'Скопировано';
        setTimeout(function () { button.textContent = old; }, 1500);
      }, function () { window.prompt('Скопируйте текст вручную', t); });
    }
    var multi = { 'Что важно': 1 };
    document.addEventListener('click', function (e) {
      var d = e.target.closest('[data-pc-del]');
      if (d) { var id = d.getAttribute('data-pc-del'); save(load().filter(function (x) { return x.id !== id; })); return; }
      var b = e.target.closest('[role="group"] [aria-pressed]');
      if (b) {
        var g = b.closest('[role="group"]'), was = b.getAttribute('aria-pressed') === 'true';
        if (!multi[g.getAttribute('aria-label')]) g.querySelectorAll('[aria-pressed]').forEach(function (x) { press(x, false); });
        press(b, !was); msg(); return;
      }
      var btn = e.target.closest('button');
      if (!btn) return;
      var t = btn.textContent.trim();
      if (t === 'Скопировать текст') copy(msg(), btn);
      if (t === 'Поделиться подборкой') {
        var selection = load().map(function (x) { return x.params ? [x.id,x.params] : [x.id, x.q || 1, x.s || '', x.t || '']; });
        if (!selection.length && !requestedDirs.length) { btn.textContent = 'Сначала добавьте товары'; setTimeout(function () { btn.textContent = t; }, 2000); return; }
        var link = new URL(location.pathname, location.origin);
        if (requestedDirs.length) link.searchParams.set('directions', requestedDirs.join(','));
        if (selection.length) link.hash = 'fav2=' + encodeURIComponent(JSON.stringify(selection));
        var url = link.href;
        if (navigator.share) navigator.share({ title: 'Подборка Прокатеки', url: url }).catch(function () {}); else copy(url, btn);
      }
      if (btn.matches('[data-pc-prepare]') && validateContacts()) preview(msg(), gv('Где удобнее ответить') === 'Telegram');
    });
    document.querySelectorAll('aside a[data-goal="contact_tg"]').forEach(function (x) {
      x.addEventListener('click', function () {
        copyText(msg(), function () {}, function () { messageBox.scrollIntoView({block:'center'}); });
      });
    });
    Object.keys(F).forEach(function (k) { if (F[k]) F[k].addEventListener('input', msg); });
    function importSelection() {
      var hash = location.hash;
      if (!/^#fav2?=/.test(hash)) return;
      var notice = document.createElement('p');
      notice.setAttribute('role', 'status');
      favs.before(notice);
      var rows;
      try {
        rows = hash.startsWith('#fav2=') ? JSON.parse(decodeURIComponent(hash.slice(6))) :
          hash.slice(5).split(',').map(function (part) { return part.split('.'); });
        if (!Array.isArray(rows) || !rows.length) throw Error();
      } catch (e) { notice.textContent = 'Ссылка на подборку повреждена.'; return; }
      notice.textContent = 'Загружаем подборку…';
      fetch('assets/data/search.json').then(function (res) { return res.json(); }).then(function (data) {
        var by = new Map(data.map(function (r) { return [r[0], r]; }));
        var a = load(), original = a.length, skipped = 0;
        var ids = new Set(a.map(function (x) { return x.id; }));
        rows.forEach(function (row) {
          if (Array.isArray(row) && typeof row[0] === 'string' && row[0].startsWith('calc-') && window.pkCalculation) {
            var entry = window.pkCalculation(row[0], row[1]);
            if (!entry) skipped++;
            else if (!ids.has(entry.id)) { a.push(entry); ids.add(entry.id); }
            return;
          }
          if (!Array.isArray(row) || !by.has(row[0])) { skipped++; return; }
          var r = by.get(row[0]), q = Number(row[1] || 1);
          if (ids.has(r[0])) return;
          var option = typeof row[2] === 'string' ? row[2].replace(/[\r\n]/g, ' ').slice(0, 300) : '';
          var date = typeof row[3] === 'string' && /^\d{4}-\d\d-\d\d$/.test(row[3]) ? row[3] : '';
          a.push({ id: r[0], n: r[1], d: r[2], p: r[3], u: r[4], q: Number.isSafeInteger(q) && q > 0 ? q : 1, s: option, t: date });
          ids.add(r[0]);
        });
        save(a);
        notice.textContent = 'Добавлено позиций: ' + (a.length - original) + '. Уже выбранные товары сохранены.' +
          (skipped ? ' Не найдены в каталоге: ' + skipped + '.' : '');
        history.replaceState(null, '', location.pathname + location.search);
      }).catch(function () { notice.textContent = 'Не удалось загрузить подборку. Обновите страницу.'; });
    }
    importSelection();
  }

  paint();
})();
