(function () {
  var WA = '79264614264';
  var PAGE = 24;
  var KEY = 'pk-cart';

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '[]') || []; } catch (e) { return []; } }
  function save(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} paint(); }
  function has(id) { return load().some(function (x) { return x.id === id; }); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function getJSON(url, cb) { fetch(url).then(function (r) { return r.json(); }).then(cb).catch(function () {}); }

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
    var s = e.target.closest('[aria-label="Поиск по каталогу"]');
    if (s) { e.preventDefault(); openSearch(); }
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
    function pick(k, scroll) {
      sec.querySelectorAll('.pc-chip').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-k') === k ? 'true' : 'false'); });
      cur = k;
      list = k ? data.items.filter(function (c) { return c[6].indexOf(k) > -1; }) : data.items;
      count.textContent = list.length + ' ' + plural(list.length);
      grid.innerHTML = ''; shown = 0; show(PAGE);
      if (scroll) sec.scrollIntoView({ block: 'start' });
    }
    function ready(cb) {
      if (data) return cb();
      getJSON('assets/data/' + sec.getAttribute('data-pc-dir') + '.json', function (d) {
        data = d; d.chips.forEach(function (c) { badge[c[0]] = c[1]; }); list = d.items; shown = grid.children.length; cb();
      });
    }
    sec.addEventListener('click', function (e) {
      var c = e.target.closest('.pc-chip');
      if (c) { var k = c.getAttribute('data-k'); ready(function () { pick(k); }); try { history.replaceState(null, '', k ? '#k' + k : location.pathname); } catch (x) {} }
      if (e.target.closest('[data-pc-more]')) ready(function () { show(PAGE); });
    });
    var m = /^#k(\d+)$/.exec(location.hash);
    if (m) ready(function () { pick(m[1], true); });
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
  var idx = null, box = null;
  function norm(s) { return s.toLowerCase().replace(/ё/g, 'е'); }
  function openSearch() {
    if (!box) {
      box = document.createElement('div');
      box.className = 'pc-search'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Поиск по каталогу');
      box.innerHTML = '<div class="pc-search__box"><div class="pc-search__bar"><input type="search" placeholder="Что ищем? Шатёр, стулья, рулетка…" aria-label="Поиск"><button type="button" aria-label="Закрыть">✕</button></div><div class="pc-search__list"><div class="pc-search__hint">Загружаем каталог…</div></div></div>';
      document.body.appendChild(box);
      var inp = box.querySelector('input'), out = box.querySelector('.pc-search__list');
      function run() {
        if (!idx) return;
        var w = norm(inp.value).split(/\s+/).filter(Boolean);
        if (!w.length) { out.innerHTML = '<div class="pc-search__hint">В каталоге ' + idx.length + ' позиций. Начните печатать название.</div>'; return; }
        var res = [];
        for (var i = 0; i < idx.length && res.length < 40; i++) {
          var n = idx[i]._n || (idx[i]._n = norm(idx[i][1]));
          if (w.every(function (x) { return n.indexOf(x) > -1; })) res.push(idx[i]);
        }
        out.innerHTML = res.length ? res.map(function (r) {
          return '<a class="pc-hit" href="' + esc(r[4]) + '"><img src="' + esc(r[3]) + '" alt="" loading="lazy"><span><b>' + esc(r[1]) + '</b><span>' + esc(r[2]) + ' · ' + esc(r[5]) + '</span></span></a>';
        }).join('') : '<div class="pc-search__hint">Ничего не нашли. Попробуйте другое слово или <a href="izbrannoe.html">оставьте заявку</a> — подберём сами.</div>';
      }
      inp.addEventListener('input', run);
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var h = out.querySelector('.pc-hit'); if (h) location.href = h.href; } });
      box.addEventListener('click', function (e) { if (e.target === box || e.target.closest('[aria-label="Закрыть"]')) box.hidden = true; });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && box) box.hidden = true; });
      getJSON('assets/data/search.json', function (d) { idx = d; run(); });
    }
    box.hidden = false;
    box.querySelector('input').focus();
  }

  // ---------------------------------------------------------------- избранное и заявка
  function plur(n, a, b, c) { var x = n % 10, y = n % 100; return x === 1 && y !== 11 ? a : x >= 2 && x <= 4 && (y < 12 || y > 14) ? b : c; }
  function renderFavs() {
    var a = load(), wrap = document.querySelector('[data-pc-favs]'), sum = document.querySelector('[data-pc-favsum]');
    var dirs = {};
    a.forEach(function (x) { (dirs[x.d] = dirs[x.d] || []).push(x); });
    var nd = Object.keys(dirs).length;
    if (sum) sum.textContent = a.length ? a.length + ' ' + plur(a.length, 'позиция', 'позиции', 'позиций') + ' · ' + nd + ' ' + plur(nd, 'направление', 'направления', 'направлений') : 'Пока пусто';
    wrap.innerHTML = a.length ? Object.keys(dirs).map(function (d) {
      return '<div class="pc-favs"><b style="padding:10px 12px 4px;font-size:15px">' + esc(d) + '</b>' + dirs[d].map(function (x) {
        return '<div class="pc-favrow"><img src="' + esc(x.p) + '" alt=""><a href="' + esc(x.u) + '">' + esc(x.n) + (x.s ? '<small>' + esc(x.s) + '</small>' : '') + '</a>' + (/гостей$/.test(x.s || '') ? '' : '<span class="pc-q">≈ ' + (x.q || 1) + ' шт</span>') + '' +
          '<button type="button" data-pc-del="' + esc(x.id) + '" aria-label="Убрать из избранного: ' + esc(x.n) + '">✕</button></div>';
      }).join('') + '</div>';
    }).join('') : '<p style="margin:0;padding:12px;color:#B8B8B0;font-size:14px;line-height:1.5">Добавляйте позиции кнопкой «В избранное» в каталоге — они соберутся здесь списком для менеджера. <a href="index.html#catalog" style="color:#F5B700;font-weight:700">В каталог →</a></p>';
    if (window.pcMsg) window.pcMsg();
  }

  var favs = document.querySelector('[data-pc-favs]');
  if (favs) {
    var groups = [].slice.call(document.querySelectorAll('[role="group"][aria-label]'));
    var on = document.querySelector('[role="group"] [aria-pressed="true"]'), off = document.querySelector('[role="group"] [aria-pressed="false"]');
    var cOn = on ? on.className : '', cOff = off ? off.className : '';
    function press(b, v) { b.setAttribute('aria-pressed', v ? 'true' : 'false'); b.className = v ? cOn : cOff; }
    groups.forEach(function (g) { g.querySelectorAll('[aria-pressed]').forEach(function (b) { press(b, false); }); });
    function val(g) { return [].map.call(g.querySelectorAll('[aria-pressed="true"]'), function (b) { return b.textContent.trim(); }).join(', '); }
    function gv(name) { var g = groups.filter(function (x) { return x.getAttribute('aria-label') === name; })[0]; return g ? val(g) : ''; }
    function field(label) {
      var l = [].filter.call(document.querySelectorAll('label'), function (x) { return x.textContent.trim().indexOf(label) === 0; })[0];
      return l ? l.querySelector('input,textarea') : null;
    }
    var F = { date: field('Дата'), dur: field('Длительность'), addr: field('Адрес'), wish: field('Пожелания'), name: field('Имя'), tel: field('Телефон'), mail: field('Почта') };
    var box = document.querySelector('[aria-label="Текст сообщения"]');
    var progress = [].filter.call(document.querySelectorAll('div'), function (x) { return /^Заполнено: \d+ из \d+$/.test(x.textContent.trim()); })[0];
    function v(el) { return el && el.value ? el.value.trim() : ''; }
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
      if (v(F.wish)) L.push('Пожелания: ' + v(F.wish));
      var a = load();
      if (a.length) { L.push('', 'Примерный список:'); a.forEach(function (x) { L.push('— ' + x.d + ': ' + x.n + (x.s ? ' (' + x.s + ')' : '') + (/гостей$/.test(x.s || '') ? '' : ' ≈ ' + (x.q || 1) + ' шт') + (x.t ? ', ' + x.t.split('-').reverse().join('.') : '')); }); }
      try { var src = JSON.parse(localStorage.getItem('pk-src') || 'null'); if (src) L.push('', 'Источник: ' + Object.keys(src).map(function (k) { return k + '=' + src[k]; }).join(' · ')); } catch (e) {}
      var t = L.join('\n');
      if (box) box.textContent = t;
      document.querySelectorAll('aside a[data-goal="contact_wa"]').forEach(function (x) { x.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(t); });
      if (progress) {
        var filled = groups.filter(function (g) { return val(g); }).length;
        progress.textContent = 'Заполнено: ' + filled + ' из ' + groups.length;
      }
      return t;
    }
    window.pcMsg = msg;
    function copy(t) { try { navigator.clipboard.writeText(t); } catch (e) {} }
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
      if (t === 'Скопировать текст') { copy(msg()); btn.textContent = 'Скопировано'; setTimeout(function () { btn.textContent = 'Скопировать текст'; }, 1500); }
      if (t === 'Поделиться подборкой') {
        var url = location.href.split('#')[0] + '#fav=' + load().map(function (x) { return x.id + '.' + (x.q || 1); }).join(',');
        if (navigator.share) navigator.share({ title: 'Подборка Прокатеки', url: url }).catch(function () {}); else { copy(url); btn.textContent = 'Ссылка скопирована'; }
      }
      if (t === 'Отправить заявку') {
        var bad = false;
        [F.name, F.tel].forEach(function (x) { if (x) { var ok = x === F.tel ? v(x).replace(/\D/g, '').length >= 10 : !!v(x); x.setAttribute('aria-invalid', ok ? 'false' : 'true'); if (!ok) bad = true; } });
        if (bad) { (v(F.name) ? F.tel : F.name).focus(); return; }
        if (window.ym && window.PK_YM) ym(window.PK_YM, 'reachGoal', 'lead_send');
        window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent(msg()), '_blank');
        location.href = 'spasibo.html';
      }
    });
    document.querySelectorAll('aside a[data-goal="contact_tg"]').forEach(function (x) { x.addEventListener('click', function () { copy(msg()); }); });
    Object.keys(F).forEach(function (k) { if (F[k]) F[k].addEventListener('input', msg); });
    var sh = /#fav=([\d.,]+)/.exec(location.hash);
    if (sh) getJSON('assets/data/search.json', function (d) {
      var by = {}; d.forEach(function (r) { by[r[0]] = r; });
      var a = load();
      sh[1].split(',').forEach(function (p) {
        var s = p.split('.'), r = by[s[0]];
        if (r && !a.some(function (x) { return x.id === r[0]; })) a.push({ id: r[0], n: r[1], d: r[2], p: r[3], u: r[4], q: parseInt(s[1], 10) || 1 });
      });
      save(a); try { history.replaceState(null, '', location.pathname); } catch (e) {}
    });
  }

  paint();
})();
