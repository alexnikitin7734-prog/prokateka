(() => {
  'use strict';
  const scenarios = [
  {
    "label": "Шатёр на природе",
    "note": "Шатёр ставим накануне: так к утру всё проверено, а в день события остаются мебель, декор и свет.",
    "steps": [
      [
        "Заезд и разгрузка",
        9,
        10,
        -1
      ],
      [
        "Монтаж шатра: каркас, тент, пол, стенки",
        10,
        17,
        -1
      ],
      [
        "Мебель, декор и свет",
        -6,
        -2
      ],
      [
        "Проверка и сдача площадки",
        -2,
        -1
      ],
      [
        "Событие",
        0,
        6
      ],
      [
        "Демонтаж мебели и декора",
        6,
        8
      ],
      [
        "Демонтаж шатра и вывоз",
        9,
        14,
        1
      ]
    ]
  },
  {
    "label": "Зал: мебель и казино",
    "note": "В зале всё решают подъезд и лифт: если этаж высокий, закладываем время на подъём.",
    "steps": [
      [
        "Заезд и подъём на этаж",
        -5,
        -4.5
      ],
      [
        "Расстановка мебели и столов казино",
        -4.5,
        -1.5
      ],
      [
        "Проверка, крупье на месте",
        -1.5,
        -0.5
      ],
      [
        "Событие",
        0,
        5
      ],
      [
        "Демонтаж",
        5,
        6.5
      ],
      [
        "Вывоз",
        6.5,
        7
      ]
    ]
  },
  {
    "label": "Интерактивы на улице",
    "note": "Аттракционам нужны электричество и ровная площадка — проверьте чек-лист ниже.",
    "steps": [
      [
        "Заезд и разгрузка",
        -3,
        -2.5
      ],
      [
        "Монтаж и подключение аттракционов",
        -2.5,
        -1
      ],
      [
        "Проверка и инструктаж персонала",
        -1,
        0
      ],
      [
        "Событие",
        0,
        6
      ],
      [
        "Демонтаж",
        6,
        7.5
      ],
      [
        "Вывоз",
        7.5,
        8
      ]
    ]
  }
];
  const checks = ["Электричество","Подъезд для грузовика","Ровная поверхность","Окно на монтаж","Этаж и лифт","Пропуск и человек на месте","Место для кейсов","Правила площадки"];
  const starts = [12,15,17,19];
  const clock = hour => String((Math.floor(hour)+24)%24).padStart(2,'0')+(hour%1?':30':':00');
  const days = ['Накануне','В день события','На следующий день'];
  function schedule({s,h}) {
    return scenarios[s].steps.map(([name,from,to,day])=>{
      const a = day ? day*24+from : starts[h]+from;
      const b = day ? day*24+to : starts[h]+to;
      return {name,day:days[1+Math.floor(a/24)],time:clock(a)+'–'+clock(b)+(Math.floor(a/24)!==Math.floor(b/24)?' (+1 день)':'')};
    });
  }
  function entry(params) {
    if(!params || !['s','h','mask'].every(k=>Number.isInteger(params[k])) ||
      !scenarios[params.s] || !starts[params.h] || params.mask<0 || params.mask>=2**checks.length)return null;
    const {s,h,mask}=params;
    const rows=[scenarios[s].label,'Начало в '+clock(starts[h])];
    const plan=schedule(params);
    rows.push('Заезд — '+plan[0].day.toLowerCase()+' в '+plan[0].time.slice(0,5));
    const known=checks.filter((_,i)=>mask & (1<<i));
    const left=checks.filter((_,i)=>!(mask & (1<<i)));
    if(known.length)rows.push('Есть информация — '+known.join(', '));
    if(left.length)rows.push('Уточнить — '+left.join(', '));
    return {id:'calc-delivery',n:'Чек-лист площадки',d:'Доставка и монтаж',params:{s,h,mask},
      s:rows.join(' · '),u:'dostavka-i-montazh.html#day',p:'favicon.svg'};
  }
  window.pkDelivery=entry;
  const day=document.querySelector('[data-delivery-day]');
  if(!day)return;
  const checklist=document.getElementById('check');
  const boxes=[...checklist.querySelectorAll('input[type=checkbox]')];
  const button=checklist.querySelector('[data-order]');
  const saved=()=>{
    try{return JSON.parse(localStorage.getItem('pk-cart')||'[]').find(x=>x.id==='calc-delivery');}
    catch{return null;}
  };
  const state=entry(saved()?.params)?.params||{s:0,h:2,mask:0};
  boxes.forEach((box,i)=>{
    box.checked=!!(state.mask & (1<<i));
    box.addEventListener('change',()=>{
      state.mask=boxes.reduce((m,b,i)=>m | (b.checked?1<<i:0),0);
      update();
    });
  });
  function update() {
    const n=boxes.filter(b=>b.checked).length;
    checklist.querySelector('progress').value=n;
    checklist.querySelector('[data-done]').textContent='Отмечено '+n+' из '+checks.length;
    checklist.querySelector('[data-summary]').textContent=scenarios[state.s].label+' · '+clock(starts[state.h]);
    const old=saved();
    button.textContent=old?(old.s===entry(state).s?'Перейти к заявке':'Обновить чек-лист в заявке'):'Добавить чек-лист к заявке';
    checklist.querySelector('[role=status]').textContent='';
  }
  function render() {
    day.querySelectorAll('[data-choice]').forEach(b=>b.setAttribute('aria-pressed',String(state[b.dataset.choice]===+b.value)));
    day.querySelector('[data-note]').textContent=scenarios[state.s].note;
    const list=day.querySelector('[data-plan]');
    list.replaceChildren();
    let last;
    for(const row of schedule(state)) {
      if(last!==row.day) {
        const heading=document.createElement('h3');
        heading.textContent=last=row.day;
        list.append(heading);
      }
      const line=document.createElement('div'), time=document.createElement('b'), task=document.createElement('span');
      time.textContent=row.time;
      task.textContent=row.name;
      line.append(time,task);
      if(row.name==='Событие')line.className='dl-event';
      list.append(line);
    }
    update();
  }
  day.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>{state[b.dataset.choice]=+b.value;render();});
  button.onclick=()=>{
    const item=entry(state);
    document.dispatchEvent(new CustomEvent('pk:calculation',{detail:item}));
    if(saved()?.s===item.s)location.assign('izbrannoe.html');
    else checklist.querySelector('[role=status]').textContent='Не удалось сохранить выбор. Разрешите хранение данных сайта.';
  };
  window.addEventListener('pageshow',render);
  render();

  const rain=document.getElementById('rain');
  const weather=rain.querySelectorAll('button');
  const scene=rain.querySelector('[role=img]');
  const pictures=[[["#141414","#2F5BEA","#A3C93A","#DDF1FA","#E8553A","#F5B700"],"3333333333333333333333333555533333333333333333333333333335555333333333333333333333333333555555333333333333333333333333333555533333333333331111111111113335555333333333331111111111111111333333333333331111111111111111111133333333330000000000000000000000003333333303333333333333333333333033333333033333333333333333333330333333330443344334433443344334403333333304433443344334433443344033332222222222222222222222222222222222222222222222222222222222222222"],[["#141414","#2F5BEA","#7E9C2B","#8A6A4A","#8A8A84","#B8C4CC","#D5DEFB"],"5555554444444555444444444455555555544444444444444444444444444555555444444444444444444444444445555155555515555551555555155555515555555515551111111111115555515555555515551111111111111111515555555515551111111111111111111155551515550000000000000000000000001555555501666616666166661666616055555551016666166661666616666160555151550166661666616666166661605155555503333333333333333333333055552211222222222222222222222222211222222222222222222222222222222222"]];
  const cards=[...rain.querySelectorAll('.z26')];
  const sunny=cards.map(c=>[c.querySelector('b').textContent,c.querySelector('.z38').textContent]);
  const wet=[
    ['Стенки и пол-подиум','Обсудим закрытый шатёр и настил с учётом покрытия площадки.'],
    ['Интерактивы под крышей','Согласуем, какие активности можно перенести в помещение.'],
    ['Освещение','Подберём свет для закрытой части площадки.'],
    sunny[3]
  ];
  weather.forEach((b,i)=>b.onclick=()=>{
    weather.forEach(el=>el.setAttribute('aria-pressed',String(el===b)));
    rain.querySelector('[data-weather-title]').textContent=i?'Если идёт дождь':'Что готовим заранее';
    const [palette,pixels]=pictures[i];
    scene.setAttribute('aria-label',i?'Дождь, шатёр закрыт':'Солнечный день, шатёр открыт');
    Array.from(scene.children).forEach((el,j)=>el.style.background=palette[parseInt(pixels[j],36)]);
    cards.forEach((card,j)=>{
      const [name,desc]=(i?wet:sunny)[j];
      card.querySelector('b').textContent=name;
      card.querySelector('.z38').textContent=desc;
    });
  });
})();