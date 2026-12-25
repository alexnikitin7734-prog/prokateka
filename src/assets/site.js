(function () {
  'use strict';
  function toggle(button, value) { button.setAttribute('aria-pressed', value ? 'true' : 'false'); }
  function chosen(container, selector) { return Array.from(container.querySelectorAll(selector + '[aria-pressed="true"]')); }
  var builder = document.querySelector('[data-pk-event-builder]');
  if (builder) {
    var selector = '[data-pk-event-dir]';
    function update() {
      var selected = chosen(builder, selector);
      builder.querySelector('[data-pk-selection]').textContent = selected.length ? 'Выбрано направлений: ' + selected.length : 'Ничего не выбрано';
      var url = new URL('izbrannoe.html', location.href);
      if (selected.length) url.searchParams.set('directions', selected.map(function (b) { return b.dataset.pkEventDir; }).join(','));
      builder.querySelector('[data-pk-prepare]').href = url.href;
    }
    builder.addEventListener('click', function (e) {
      var button = e.target.closest(selector);
      if (button) toggle(button, button.getAttribute('aria-pressed') !== 'true');
      else if (e.target.closest('[data-pk-all]')) builder.querySelectorAll(selector).forEach(function (b) { toggle(b, true); });
      else if (e.target.closest('[data-pk-clear]')) builder.querySelectorAll(selector).forEach(function (b) { toggle(b, false); });
      else return;
      update();
    });
    update();
  }
  var agency = document.querySelector('[data-pk-agency]');
  if (agency) {
    agency.addEventListener('click', function (e) {
      var b = e.target.closest('[data-pk-agency-dir]');
      if (b) toggle(b, b.getAttribute('aria-pressed') !== 'true');
    });
    document.querySelectorAll('[data-pk-price]').forEach(function (a) {
      a.addEventListener('click', function () {
        var field = agency.elements.details;
        if (!field.value.trim()) field.value = 'Прошу прислать прайс для агентства.';
      });
    });
    agency.addEventListener('submit', function (e) {
      e.preventDefault();
      var phone = agency.elements.phone;
      phone.setCustomValidity(phone.value.replace(/\D/g, '').length < 10 ? 'Укажите телефон с кодом города или страны.' : '');
      if (!agency.reportValidity()) return;
      var lines = ['ТЗ от агентства с сайта Прокатеки'];
      [['agency','Агентство'],['name','Имя'],['phone','Телефон'],['email','Почта'],['date','Дата'],['city','Город'],['details','Описание']].forEach(function (pair) {
        var value = agency.elements[pair[0]].value.trim();
        if (value) lines.push(pair[1] + ': ' + value);
      });
      var dirs = chosen(agency, '[data-pk-agency-dir]').map(function (b) { return b.textContent.trim(); });
      if (dirs.length) lines.push('Направления: ' + dirs.join(', '));
      var url = 'https://wa.me/79264614264?text=' + encodeURIComponent(lines.join('\n'));
      var status = agency.querySelector('[data-pk-agency-status]');
      status.hidden = false; status.className = 'pk-handoff';
      status.textContent = 'Сообщение подготовлено, но ещё не отправлено. ';
      var link = document.createElement('a');
      link.href = url; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.textContent = 'Открыть WhatsApp';
      status.appendChild(link);
    });
    agency.elements.phone.addEventListener('input', function () { this.setCustomValidity(''); });
    function invalidate() { agency.querySelector('[data-pk-agency-status]').hidden = true; }
    agency.addEventListener('input', invalidate);
    agency.addEventListener('click', function (e) { if (e.target.closest('[data-pk-agency-dir]')) invalidate(); });
  }
})();
