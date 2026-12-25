(() => {
  'use strict';
  const kits = [
  {
    "id": "calc-kit-wedding",
    "title": "Свадьба под открытым небом",
    "items": [
      [
        "Шатёр 10×15 со стенками",
        "tent"
      ],
      [
        "Круглые столы Ø 180 см и стулья «Кьявари»",
        "banquet"
      ],
      [
        "Свадебная арка и текстиль",
        "hall"
      ],
      [
        "Аттракционы и VR для гостей",
        "zones"
      ],
      [
        "Фотозона «Арка»",
        "one"
      ]
    ]
  },
  {
    "id": "calc-kit-party",
    "title": "Казино и бар",
    "items": [
      [
        "Рулетка и покер с крупье",
        "tables"
      ],
      [
        "Фирменная игровая валюта",
        "print"
      ],
      [
        "Выездной бар и бармены",
        "bar"
      ],
      [
        "Лаунж-зона и барные стулья",
        "lounge"
      ]
    ]
  },
  {
    "id": "calc-kit-corporate",
    "title": "Корпоратив под ключ",
    "items": [
      [
        "Шатёр для выездной части",
        "tent"
      ],
      [
        "Банкет с обслуживанием",
        "portions"
      ],
      [
        "VR-зона и фиджитал-игры",
        "zones"
      ],
      [
        "Пресс-стена с логотипом",
        "one"
      ],
      [
        "Лаунж-зона",
        "lounge"
      ]
    ]
  },
  {
    "id": "calc-kit-graduation",
    "title": "Выпускной",
    "items": [
      [
        "Шатёр 10×15 для танцпола",
        "tent"
      ],
      [
        "Неоновая фотозона",
        "one"
      ],
      [
        "Стол рулетки с крупье",
        "tables"
      ],
      [
        "Фиджитал-арена и аттракционы",
        "zones"
      ],
      [
        "Гирлянды и неон",
        "hall"
      ]
    ]
  },
  {
    "id": "calc-kit-kids",
    "title": "Детский праздник",
    "items": [
      [
        "Аттракционы: батут и аэрохоккей",
        "kids"
      ],
      [
        "Детский мастер-класс",
        "groups"
      ],
      [
        "Шары и тематический декор",
        "hall"
      ],
      [
        "Сезонная фотозона",
        "one"
      ]
    ]
  },
  {
    "id": "calc-kit-conference",
    "title": "Конференция",
    "items": [
      [
        "Складные стулья и президиум",
        "conf"
      ],
      [
        "Радиомикрофоны и пульт",
        "mics"
      ],
      [
        "Кофе-брейк",
        "portions"
      ]
    ]
  },
  {
    "id": "calc-kit-winter",
    "title": "Новогодняя ночь",
    "items": [
      [
        "Новогоднее оформление зала",
        "hall"
      ],
      [
        "Фан-казино с крупье",
        "tables"
      ],
      [
        "Фуршет и выездной бар",
        "buffet"
      ],
      [
        "Новогодняя фотозона",
        "one"
      ]
    ]
  }
];
  const counts = [50,100,150,200,300];
  function quantity(rule,g) {
    const n = per => Math.ceil(g/per);
    const unit = (v,one,few,many) => v+' '+(v%100>=11 && v%100<=14 ? many : v%10===1 ? one : v%10>=2 && v%10<=4 ? few : many);
    switch(rule) {
      case 'tent': return unit(n(75),'шатёр','шатра','шатров')+' 10×15 м';
      case 'banquet': return unit(n(10),'стол','стола','столов')+' · '+g+' стульев';
      case 'zones': return unit(n(70),'зона','зоны','зон');
      case 'kids': return unit(n(40),'аттракцион','аттракциона','аттракционов');
      case 'tables': return unit(n(30),'стол','стола','столов')+' с крупье';
      case 'print': return 'тираж на '+g;
      case 'bar': return g<=100?'1 стойка · 2 бармена':'2 стойки · 4 бармена';
      case 'lounge': return unit(n(30),'комплект','комплекта','комплектов');
      case 'portions': return g+' порций';
      case 'buffet': return g*12+' закусок';
      case 'conf': return g+' стульев · президиум';
      case 'mics': return g<=100?'2 микрофона':'4 микрофона';
      case 'groups': return unit(n(15),'группа','группы','групп');
      case 'hall': return 'на весь зал';
      case 'one': return '1 шт.';
    }
  }

  // Общая ссылка хранит только код комплекта, число гостей и маску выбранных позиций.
  function entry(id,params) {
    const kit=kits.find(k=>k.id===id);
    if(!kit || !counts.includes(params?.g) || !Number.isInteger(params.mask) ||
        params.mask<1 || params.mask>=2**kit.items.length) return null;
    const {g,mask}=params;
    const items=kit.items.filter((_,i)=>mask & (1<<i)).map(([label,rule])=>label+' — '+quantity(rule,g));
    return {id,n:kit.title,d:'Готовые решения',s:[g+' гостей',...items].join(' · '),
      u:'gotovye-resheniya.html#'+id,p:'favicon.svg',params:{g,mask}};
  }
  window.pkKit=entry;
  const root=document.querySelector('.kits');
  if(!root)return;
  const filters=root.querySelectorAll('[data-format]');
  const sizes=root.querySelectorAll('[data-guests]');
  const saved=id=>{
    try{return JSON.parse(localStorage.getItem('pk-cart')||'[]').find(x=>x.id===id);}
    catch{return null;}
  };
  const linked=saved(location.hash.slice(1));
  let guests=linked && entry(linked.id,linked.params)?linked.params.g:100;
  let format='Все';
  const cards=kits.map(kit=>{
    const card=document.getElementById(kit.id);
    const rows=[...card.querySelectorAll('li')];
    const btn=card.querySelector('.kit-action');
    const status=card.querySelector('[role=status]');
    const old=saved(kit.id);
    if(entry(kit.id,old?.params))rows.forEach((row,i)=>row.querySelector('input').checked=!!(old.params.mask & (1<<i)));
    const mask=()=>rows.reduce((v,row,i)=>v | (row.querySelector('input').checked?1<<i:0),0);
    function paint() {
      card.hidden=format!=='Все'&&!card.dataset.formats.split(' · ').includes(format);
      rows.forEach((row,i)=>{
        row.querySelector('b').textContent=quantity(kit.items[i][1],guests);
        row.classList.toggle('kit-off',!row.querySelector('input').checked);
      });
      card.querySelector('.z13').textContent='на '+guests+(kit.id==='calc-kit-conference'?' участников':' гостей');
      const current=saved(kit.id);
      const same=current?.params?.mask===mask() && current.params.g===guests;
      btn.disabled=!mask();
      btn.textContent=same?'Перейти к заявке':current?'Обновить комплект в заявке':'Добавить комплект в заявку';
      status.textContent=btn.disabled?'Выберите хотя бы одну позицию.':current&&!same?'В заявке сохранён другой состав или число гостей.':'';
    }
    card.addEventListener('change',paint);
    btn.addEventListener('click',()=>{
      const item=entry(kit.id,{g:guests,mask:mask()});
      if(!item)return;
      document.dispatchEvent(new CustomEvent('pk:calculation',{detail:item}));
      if(saved(kit.id)?.s===item.s)location.assign('izbrannoe.html');
      else status.textContent='Не удалось сохранить комплект. Разрешите хранение данных сайта.';
    });
    return paint;
  });
  function render() {
    filters.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.format===format)));
    sizes.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.guests===guests)));
    cards.forEach(paint=>paint());
  }
  filters.forEach(b=>b.addEventListener('click',()=>{format=b.dataset.format;render();}));
  sizes.forEach(b=>b.addEventListener('click',()=>{guests=+b.dataset.guests;render();}));
  window.addEventListener('pageshow',render);
  render();
})();
