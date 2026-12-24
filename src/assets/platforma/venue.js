(() => {
  const film = document.querySelector('#pk-film');
  const control = film.nextElementSibling;
  function syncPlay() {
    control.hidden = false;
    control.setAttribute('aria-label', film.paused ? 'Воспроизвести видео' : 'Пауза');
    control.querySelector('path').setAttribute('d', film.paused
      ? 'M5 2L18 10 5 18Z' : 'M4 3H8V17H4ZM12 3H16V17H12Z');
  }
  film.addEventListener('play', syncPlay);
  film.addEventListener('pause', syncPlay);
  const play = () => film.play().catch(syncPlay);
  control.onclick = () => film.paused ? play() : film.pause();
  syncPlay();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData) play();

  const map = document.querySelector('.pk-vmap');
  const buttons = [...map.querySelectorAll('button')];
  const photoBox = document.querySelector('#pk-info .pk-media');
  const photo = photoBox.querySelector('img');
  const count = photoBox.querySelector('output');
  const [back, next] = photoBox.querySelectorAll('button');
  const [heading, facts, description, tags] = photoBox.nextElementSibling.children;
  const [badge, title] = heading.children;
  const zones = [
    {
      facts: facts.textContent, description: description.textContent,
      tags: [...tags.children].map(el => el.textContent),
      photos: [['hall', photo.alt], ['banquet', 'Банкет в Атриуме'], ['conference', 'Зал с рассадкой для конференции'], ['stage', 'Сцена и зрительный зал']]
    },
    {
      facts: 'На фото — зал «Венеция»',
      description: 'В малых залах можно провести встречу, мастер-класс или отдельную секцию конференции.',
      tags: ['Венеция', 'Студия', 'Аудитория'],
      photos: [['venice', 'Зал «Венеция» с фуршетными столами']]
    },
    {
      facts: 'Рядом с основным залом',
      description: 'Артисты и ведущие готовятся к выходу в отдельной комнате. Гости оставляют верхнюю одежду в гардеробе у входа.',
      tags: ['Гримёрка', 'Гардероб'],
      photos: [['makeup', 'Гримёрка с зеркалом и рабочими столами'], ['cloakroom', 'Стойка гардероба']]
    },
    {
      facts: 'Главный вход в здание',
      description: 'Поднимитесь по ступеням во дворе. У входа в зал можно поставить стойку регистрации и встретить гостей.',
      tags: ['Регистрация', 'Гардероб'],
      photos: [['door', 'Ступени и двери главного входа']]
    },
    {
      facts: 'Две беседки · до 15 гостей в каждой',
      description: 'Во дворе можно устроить барбекю, поставить бар или организовать зону отдыха на свежем воздухе.',
      tags: ['Мангал', 'Барбекю', 'Кейтеринг'],
      photos: [['gazebo', 'Беседка во дворе площадки'], ['grill', 'Приготовление блюд на мангале']]
    },
    {
      facts: 'Бесплатная · под охраной',
      description: 'Парковка для гостей и подрядчиков находится на территории. На фото — ориентир у КПП. На машине заезжайте с Люблинской улицы.',
      tags: ['Для гостей', 'Для подрядчиков'],
      photos: [['checkpoint', 'Ориентир у КПП и основной вход на территорию']]
    },
    {
      facts: 'На машине — только с Люблинской улицы',
      description: 'Адрес для навигатора — Москва, Егорьевский проезд, 2а, стр. 10. На фото — вход на территорию со стороны Егорьевского проезда для пеших гостей.',
      tags: ['Въезд с Люблинской', 'Вход с Егорьевского'],
      photos: [['gate', 'Пешеходный вход на территорию площадки']]
    }
  ];
  let active = 0, index = 0;
  function showPhoto(n) {
    const photos = zones[active].photos;
    index = (n + photos.length) % photos.length;
    const [file, alt] = photos[index];
    photo.src = 'assets/platforma/' + file + '.webp';
    photo.alt = alt;
    count.hidden = back.hidden = next.hidden = photos.length < 2;
    count.textContent = (index + 1) + ' / ' + photos.length;
  }
  back.onclick = () => showPhoto(index - 1);
  next.onclick = () => showPhoto(index + 1);
  buttons.forEach((button, i) => {
    button.setAttribute('aria-controls', 'pk-info');
    button.onclick = () => {
      active = i;
      const zone = zones[i];
      buttons.forEach((el, j) => el.setAttribute('aria-pressed', String(i === j)));
      badge.textContent = i + 1;
      badge.style.background = button.style.background;
      badge.style.color = button.style.color;
      title.textContent = button.querySelector('.pk-zn').textContent;
      facts.textContent = zone.facts;
      description.textContent = zone.description;
      tags.replaceChildren(...zone.tags.map(text => {
        const tag = document.createElement('span');
        tag.className = 'z8';
        tag.textContent = text;
        return tag;
      }));
      showPhoto(0);
      if (photoBox.getBoundingClientRect().top >= map.getBoundingClientRect().bottom) {
        const bottom = photoBox.getBoundingClientRect().bottom;
        const margin = 164;
        if (bottom > innerHeight - margin) {
          window.scrollBy({top: Math.min(bottom - innerHeight + margin, photoBox.getBoundingClientRect().top - 80),
            behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"});
        }
      }
    };
  });
})();
