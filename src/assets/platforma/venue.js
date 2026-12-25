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
  let wantsPlay = !matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData;
  let inView = !('IntersectionObserver' in window);
  function updatePlayback() {
    if (!wantsPlay || !inView || document.hidden) {
      film.pause();
    } else if (film.paused) {
      film.play().catch(syncPlay);
    }
  }
  control.onclick = () => {
    wantsPlay = film.paused;
    updatePlayback();
  };
  syncPlay();
  document.addEventListener('visibilitychange', updatePlayback);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      updatePlayback();
    }).observe(film);
  } else {
    updatePlayback();
  }

  const map = document.querySelector('.pk-vmap');
  const buttons = [...map.querySelectorAll('button')];
  const photoBox = document.querySelector('#pk-info .pk-media');
  const photo = photoBox.querySelector('img');
  const count = photoBox.querySelector('output');
  const [expand, back, next] = photoBox.querySelectorAll('button');
  const viewer = document.querySelector('#pk-viewer');
  const large = viewer.querySelector('img');
  const caption = viewer.querySelector('span');
  const previousLarge = back.cloneNode(true);
  const nextLarge = next.cloneNode(true);
  caption.before(previousLarge);
  caption.after(nextLarge);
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
  function updateViewer() {
    large.src = photo.src;
    large.alt = caption.textContent = photo.alt;
    viewer.querySelector('strong').textContent = title.textContent;
    viewer.querySelector('output').textContent = count.hidden ? '' : count.textContent;
    previousLarge.hidden = nextLarge.hidden = count.hidden;
  }
  if (viewer.showModal) {
    expand.hidden = false;
    expand.onclick = () => {
      updateViewer();
      viewer.showModal();
    };
    viewer.querySelector('header button').onclick = () => viewer.close();
    viewer.addEventListener('close', () => expand.focus({preventScroll:true}));
    photo.onclick = event => {
      if (!viewer.open && !dragged && (!event.pointerType || event.pointerType === 'mouse')) expand.click();
    };
  }
  function showPhoto(n) {
    const photos = zones[active].photos;
    index = (n + photos.length) % photos.length;
    const [file, alt] = photos[index];
    photo.src = 'assets/platforma/' + file + '.webp';
    photo.alt = alt;
    count.hidden = back.hidden = next.hidden = photos.length < 2;
    photoBox.tabIndex = photos.length > 1 ? 0 : -1;
    count.textContent = (index + 1) + ' / ' + photos.length;
    if (viewer.open) updateViewer();
  }
  back.onclick = previousLarge.onclick = () => showPhoto(index - 1);
  next.onclick = nextLarge.onclick = () => showPhoto(index + 1);
  function onArrow(event) {
    if (event.altKey || event.ctrlKey || event.metaKey || zones[active].photos.length < 2) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    showPhoto(index + (event.key === 'ArrowRight' ? 1 : -1));
  }
  photoBox.addEventListener('keydown', onArrow);
  viewer.addEventListener('keydown', onArrow);
  let swipe, dragged = false;
  function startSwipe(event) {
    dragged = false;
    if (event.pointerType === 'mouse') return;
    swipe = event.isPrimary ? { id: event.pointerId, x: event.clientX, y: event.clientY } : null;
  }
  function endSwipe(event) {
    if (swipe?.id !== event.pointerId) return;
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    swipe = null;
    dragged = Math.hypot(dx, dy) > 10;
    if (!dragged && event.currentTarget === photo) expand.click();
    if (zones[active].photos.length > 1 && Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      showPhoto(index + (dx < 0 ? 1 : -1));
    }
  }
  for (const image of [photo, large]) {
    image.addEventListener('pointerdown', startSwipe);
    image.addEventListener('pointercancel', () => { swipe = null; });
    image.addEventListener('pointerup', endSwipe);
  }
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
