(() => {
  'use strict';
  // Исходные коэффициенты из Calc.dc.html и EventCalc.dc.html.
  const up = n => Math.ceil(n - 1e-9);
  const fmt = n => n.toLocaleString('ru-RU', {maximumFractionDigits: 2});
  const number = (label, initial, min, max, step = 1, unit = '', presets = []) =>
    ({label, initial, min, max, step, unit, presets});
  const choice = (label, options, initial = 0) => ({label, options, initial});
  const guests = number('Гостей', 100, 1, 3000, 10, '', [30, 50, 80, 100, 150, 200, 300]);
  const hours = (value, max = 24) => number('Продолжительность', value, 1, max, 1, 'ч');
  const place = choice('Площадка', ['В помещении', 'В шатре', 'На улице']);
  const formats = ['Банкет', 'Фуршет', 'Церемония', 'Конференция'];
  const zones = ['Сцена 6 × 4', 'Танцпол 6 × 6', 'Бар', 'Фотозона'];
  const extra = (last = zones[3]) => ({label:'Дополнительные зоны', multi:true, initial:0, options:[...zones.slice(0,3), last]});
  const areaFor = (g, format, mask = 0, last = 9) =>
    up(g * [2,1.4,1.2,1.2][format]) + [24,36,12,last].reduce((sum, a, i) => sum + (mask & 1 << i ? a : 0), 0);
  function tents(area) {
    const parts = [];
    let left = area, cover = 0;
    for (const [size, title] of [[150,'10 × 15'],[50,'5 × 10'],[25,'5 × 5'],[18,'3 × 6'],[9,'3 × 3']]) {
      const n = Math.floor(left / size) + (left % size > ({150:50,50:25,25:18,18:9,9:0})[size] ? 1 : 0);
      if (n) parts.push(n + ' шт. ' + title + ' м');
      cover += n * size;
      left = Math.max(0, area - cover);
    }
    return {cover, list:parts.join(', ')};
  }
  const textiles = ['Белый','Чёрный','Синий','Красный'];
  const cloth = choice('Цвет скатертей',textiles);
  const palette = ['#ffffff','#101012','#2556da','#d32432'];
  function banquet(g,color) {
    const n=up(g/10);
    return [['Стол круглый Ø 180 см · 10 мест',n],['Стул «Кьявари»',g],['Скатерть в пол · '+textiles[color].toLowerCase()+' цвет',n]];
  }
  function drawRoom(group,{g,f,color}) {
    const count=up(g/[10,9,12][f]);
    const cols=Math.min(count,Math.max(1,Math.ceil(Math.sqrt(count*2))));
    const rows=up(count/cols);
    const step=f===2?44:100;
    const marks=[];
    for(let i=0;i<Math.min(count,60);i++) {
      const row=Math.floor(i/cols),col=i%cols;
      const x=50+100*col+(cols-Math.min(cols,count-row*cols))*50, y=step*(row+0.5);
      if(f===2){
        for(let j=0;j<Math.min(12,g-i*12);j++)marks.push('<rect x="'+(x-47+8*j)+'" y="'+(y-4)+'" rx="1" width="6" height="8" fill="#ed6041"/>');
        continue;
      }
      marks.push('<circle cx="'+x+'" cy="'+y+'" r="'+(f?17:25)+'" fill="'+palette[color]+'" stroke="#999" stroke-width="1.5"/>');
      if(f)continue;
      for(let j=0;j<10;j++){
        const angle=(j*36-90)*Math.PI/180;
        marks.push('<rect x="'+(x+36*Math.cos(angle)-5)+'" y="'+(y+36*Math.sin(angle)-5)+'" width="10" height="10" rx="2" fill="'+(i*10+j<g?'#ff6746':'none')+'" stroke="'+(i*10+j<g?'#ff6746':'#aaa')+'"/>');
      }
    }
    const label=f===2?'Стулья в рядах по 12':f?'Коктейльные столы':'По 10 мест за столом';
    group.innerHTML='<svg role="img" aria-label="'+label+'" viewBox="0 0 '+(Math.min(count,60)===count?cols:Math.min(cols,60))*100+' '+Math.min(rows,up(60/cols))*step+'">'+marks.join('')+'</svg>';
    if(count>60)group.insertAdjacentHTML('beforeend','<small>Показаны первые 60 блоков</small>');
  }
  function furniture(g, f, color) {
    if (f === 1) return [['Высокие столы', up(g/9)], ['Чехлы', up(g/9)]];
    const rows = [['Стулья с запасом 5%', up(g*1.05)]];
    if (!f) return [...banquet(g,color),['Резерв стульев 5% (отдельно)',up(g*0.05)]];
    return rows;
  }
  function sound(g, a, p, f) {
    const k = [1,1.5,2][p];
    const byPeople = g * [3,6,10][f] * k, byArea = a * [4,10,15][f] * k;
    const kw = Math.max(0.3, Math.round(Math.max(byPeople,byArea)/100)/10);
    const kit = kw <= 1 || (!f && kw <= 3) ? 'Две колонки на стойках' : kw <= 3 ? 'Две колонки и сабвуфер' :
      kw <= 6 ? 'Четыре колонки и два сабвуфера' : 'Линейный массив и звукорежиссёр';
    return {kw, byPeople, byArea, kit};
  }
  function drinks(g,h,f,c) {
    const k = Math.max(0.6,Math.min(1.4,h/4.5)) * 1.12;
    const wine = g * k * (f === 2 ? 0.35 : [0.55,0.7,0.4][c]);
    const spirits = g * k * (f === 2 ? 0.1 : c === 2 ? 0.3 : f ? 0.25 : 0.2);
    return [['Вино, бутылки 0,75 л',up(wine/0.75)],['Крепкое, бутылки 0,5 л',up(spirits/0.5)],
      ['Вода',up(g*1.5)+' л'],['Соки и лимонады',up(g/2)+' л']];
  }
  const equipment = [['Комплект звука',1.5,1],['Прожектор',0.2,4],['Кофемашина',2.5,1],['Чайник',2,0],
    ['Надувной аттракцион',1.5,0],['Фотобудка',1,0],['Экран или проектор',0.5,0],['Электрическая пушка',6,0]];
  const powerFields = Object.fromEntries(equipment.map(([name,kw,n],i)=>['device'+i,number(name+' · '+fmt(kw)+' кВт',n,0,40)]));
  const result = (value, unit, rows, note = 'Расчёт предварительный. Уточним состав по вашей площадке.') =>
    ({value:typeof value === 'number' ? fmt(value) : value, unit, rows, note});
  const generatorNote = 'Мощность и пусковые токи проверяет электрик. Генератор размещают только снаружи, вдали от дверей, окон и вентиляции.';
  const counted = (n,stem) => stem+(n%100>=11&&n%100<=14?'':n%10===1?'а':n%10>=2&&n%10<=4?'ы':'');
  const workshops = [
    ["Научное шоу, Пряники и капкейки, Роспись шопперов","Научное шоу, Пицца-класс, Рисование на холстах","Научное шоу, Пицца-класс, Рисование на холстах"],
    ["Научное шоу, Свечи и мыло, Безалкогольные коктейли","Научное шоу, Гончарный круг, Безалкогольные коктейли","Научное шоу, Гончарный круг, Безалкогольные коктейли"],
    ["Безалкогольные коктейли, Свечи и мыло, Флорариум","Безалкогольные коктейли, Гончарный круг, Букет своими руками","Безалкогольные коктейли, Гончарный круг, Букет своими руками"],
    ["Пряники и капкейки, Роспись шопперов, Флорариум","Пицца-класс, Рисование на холстах, Букет своими руками","Пицца-класс, Рисование на холстах, Букет своими руками"]
  ];
  const games = [
    ['Батут-арена','Интерактивный пол','VR для детей','Лазерный тир','Интерактивная стена','Гигантские игры'],
    ['VR на 4 шлема','Фиджитал-арена','Лазерный тир','Интерактивный пол','Аэрохоккей','Механический бык'],
    ['VR на 4 шлема','Механический бык','Фиджитал-арена','VR-кресло','VR-квест','Лазерный тир']
  ];
  const tools = {
    'quiz-build': {
      title:'Квиз',page:'kvizy',
      fields:{
        g:number('Игроков',48,3,3000,7,'',[24,48,96,150]),
        d:choice('Длительность',['1 час','1,5 часа','2 часа'],1),
        t:choice('Тема',['Классика','Музыка','Кино и сериалы','Про компанию','Для детей','Шоу'])
      },
      calc({g,d}) {
        const n=Math.max(3,up(g/7)), low=Math.floor(g/n), high=up(g/n);
        return result(n,counted(n,'команд'),[
          ['Игроков в команде',low===high?low:low+'–'+high],['Раунды',[4,6,7][d]],
          ['Ведущий',n>12?'1 + помощник':1],['Бланки или планшеты',n],['Экран и проектор','1 комплект']
        ],'Подготовим вопросы по выбранной теме. Для ведущего понадобятся микрофон и колонки.');
      }
    },
    'master-pick': {
      title:'Мастер-классы',page:'master-klassy',
      fields:{g:number('Участников',30,1,3000,15,'',[15,30,60,100]),
        a:choice('Для кого',['Дети 5–9 лет','Подростки','Взрослые','Разные возрасты'],3),
        d:choice('Время',['30–45 минут','1–1,5 часа','2 часа'],1)},
      calc({g,a,d}) {
        const n=up(g/15);
        return result(n,counted(n,'групп'),[
          ['Ведущие',n],['Столы',n*2],['Наборы материалов',g],['На выбор',workshops[a][d]||'Подберём индивидуально']
        ],'Расчёт для одновременного занятия всех групп. Длительность выбранной программы уточним при заказе.');
      }
    },
    'inter-calc': {
      title:'Интерактивы',page:'interaktivy',
      fields:{g:guests,a:choice('Для кого',['Дети','Разные возрасты','Взрослые'],1)},
      calc({g,a}) {
        const n=up(g/70);
        return result(n,counted(n,'зон'),
          games[a].slice(0,n).map((name,i)=>['Зона '+(i+1),name]),
          n>6?'Показаны первые 6 зон. Остальные подберём по площадке и возрасту гостей.':'Состав и возрастные ограничения уточним при согласовании.');
      }
    },
    'casino-build': {
      title:'Фан-казино',page:'fan-kazino',
      fields:{r:number('Рулетка',1,0,4),p:number('Покер',2,0,4),b:number('Блэкджек',1,0,4),
        x:{multi:true,label:'Дополнения',initial:3,options:['Именная валюта','Ведущий и аукцион','Фотозона «Вегас»']}},
      calc({r,p,b}) {
        const n=r+p+b, seats=r*10+p*8+b*6;
        return result(seats,'мест'+(seats%10===2&&seats%100!==12?'а':''),[
          ['Столы',n],['Крупье',n],['Гостей за три смены',seats*3],['Площадь столов',(9*r+8*p+6*b)+' м²']
        ],n?'Игра на условные фишки. Проходы и фотозону учитываем отдельно.':'Добавьте хотя бы один стол.');
      }
    },
    'catering-calc': {
      title:'Кейтеринг',page:'kejtering',
      fields:{
        g:guests,f:choice('Формат',['Фуршет','Банкет','Кофе-брейк']),
        dur0:choice('Продолжительность',['1,5 часа','3 часа','5 часов'],1),
        dur1:choice('Продолжительность',['2 часа','4 часа','6 часов'],1),
        dur2:choice('Продолжительность',['30 минут','45 минут','2 × 30 минут'],1)
      },
      visible:(k,s)=>!k.startsWith('dur')||k==='dur'+s.f,
      calc(s) {
        const {g,f}=s, d=s['dur'+f];
        const note='Предварительный расчёт. Состав меню и объём порций согласуем с вами.';
        if(f===2)return result(g*[3,5,7][d],'шт. закусок',[
          ['На гостя',[3,5,7][d]+' шт.'],['Кофе и чай, чашек',g*[1,2,3][d]],['Бариста',up(g/50)]
        ],note);
        const drinks=fmt(g*(f?[0.7,1,1.4]:[0.5,0.8,1.2])[d])+' л';
        if(f===1){
          const grams=[900,1200,1500][d];
          return result(g*grams/1000,'кг еды',[
            ['На гостя',grams+' г'],['Горячее, порций',g],['Напитки',drinks],['Официанты',up(g/12)]
          ],note);
        }
        const pieces=[8,12,16][d];
        return result(g*pieces,'шт. закусок',[
          ['На гостя',pieces+' шт.'],['Напитки',drinks],['Официанты',up(g/30)],['Фуршетные линии',up(g/50)]
        ],note);
      }
    },
    'mebel-calc': {
      title:'Рассадка',fields:{g:guests,f:choice('Формат',['Банкет','Фуршет','Конференция']),color:cloth},
      visible:(k,s)=>k!=='color'||s.f!==2,
      calc({g,f,color}) {
        const rows=!f?banquet(g,color):f===1?
          [['Стол коктейльный',up(g/9)],['Чехлы · '+textiles[color].toLowerCase()+' цвет',up(g/9)],['Стол для фуршетной линии',up(g/50)],['Стулья для отдыха',up(g*0.3)]]:
          [['Стул складной',g],['Стол президиума',g>150?2:1],['Стол регистрации',1]];
        const empty=up(g/10)*10-g;
        const caption=['Банкет','Фуршет','Конференция'][f]+' на '+g+' '+(g%10===1&&g%100!==11?'гостя':'гостей');
        return result(caption,'',rows.map(([name,n])=>[name,n+' шт.']),
          (!f&&empty?'Свободных мест за последним столом — '+empty+'. ':'')+'Доставку и расстановку считаем индивидуально.');
      }
    },
    tent: {
      title:'Шатры', fields:{g:guests, f:choice('Формат',formats.slice(0,3)), x:extra()},
      calc({g,f,x}) {
        const a = areaFor(g,f,x), t = tents(a);
        const rows = [['Для гостей',areaFor(g,f)+' м²']];
        zones.forEach((z,i)=>{if (x & 1 << i) rows.push([z,'+ '+[24,36,12,9][i]+' м²']);});
        return result(a,'м²', [...rows,['Шатры',t.list],['Общая площадь шатров',t.cover+' м²']],
          'Оценка по площади. Расстановку, проходы и возможность соединения шатров проверит менеджер.');
      }
    },
    heat: {
      title:'Обогрев', fields:{area:number('Площадь',150,5,1000,25,'м²'), t:choice('На улице',['+5 °C','0 °C','−5 °C','−10 °C','−15 °C','−20 °C'],2),
        type:choice('Тип обогрева',['Электрический','Дизельный','Газовый · только на улице']),h:hours(6)},
      calc({area,t,type,h}) {
        const delta = 13+5*t, q = up(area*3*delta*3.5/860);
        if (type === 2) {
          const count = up(area/20);
          return result(count,'шт.',[['Открытая зона',area+' м²'],['Баллоны по 16 л на '+h+' ч',count*up(h/4)+' шт.']],
            'Грубая оценка для открытой площадки. Уличные газовые обогреватели нельзя использовать внутри закрытого шатра.');
        }
        const rate = type ? 0.1 : 1, unit = type ? ' л' : ' кВт·ч';
        return result(q,'кВт',[['Объём',area*3+' м³'],['Разница температур',delta+' °C'],['На '+h+' ч',fmt(q*rate*h)+unit],
          ['С запасом 10%',fmt(q*rate*h*1.1)+unit]],'Оценка теплопотерь. Монтаж, отвод продуктов сгорания и вентиляцию согласуйте со специалистом.');
      }, visible:(k,s)=>k!=='t'||s.type!==2
    },
    gen: {
      title:'Генератор',fields:{load:number('Суммарная нагрузка',10,1,300,1,'кВт',[3,5,10,20,40,60]),fuel:choice('Топливо',['Дизель','Бензин']),h:hours(6,48)},
      calc({load,fuel,h}) {
        const rate=load*(fuel?0.4:0.3);
        return result(up(load*1.25),'кВт',[['Нагрузка с запасом 25%',fmt(load*1.25)+' кВт'],['Расход за час',fmt(rate)+' л'],
          ['На '+h+' ч',fmt(rate*h)+' л'],['Топливо с запасом 10%',fmt(rate*h*1.1)+' л']],generatorNote);
      }
    },
    sound: {
      title:'Звук',fields:{g:guests,a:number('Площадь',150,1,5000,25,'м²'),p:place,f:choice('Программа',['Фон и тосты','Ведущий и танцы','Концерт','Конференция'],1)},
      calc({g,a,p,f}) {
        const s=sound(g,a,p,f===3?0:f);
        const stage=['Не требуется',g>100?'Подиум 4 × 2 м':'Не требуется',g>220?'8 × 6 м':'6 × 4 м','6 × 3 м'][f];
        return result(s.kw,'кВт',[['По гостям',fmt(s.byPeople)+' Вт'],['По площади',fmt(s.byArea)+' Вт'],['Комплект',s.kit],
          ['Микрофоны',f===3?Math.max(3,up(g/50)):f===2?4:2],['Сцена',stage]],
          'Оценка мощности акустики. Электропотребление комплекта уточняется отдельно.');
      }
    },
    seats: {
      title:'Мебель',fields:{g:guests,f:choice('Формат',formats),color:cloth},
      visible:(k,s)=>k!=='color'||s.f===0,
      calc({g,f,color}) {
        const rows=furniture(g,f,color);
        if (f<2) rows.push(['Столы фан-казино по желанию',up(g/30)]);
        return result(areaFor(g,f),'м²',rows,'Площадь включает проходы. Дополнительные зоны рассчитайте отдельно.');
      }
    },
    balls: {
      title:'Сухой бассейн',fields:{shape:choice('Форма',['Прямоугольный','Круглый']),l:number('Длина',200,50,1000,10,'см'),
        w:number('Ширина',200,50,1000,10,'см'),d:number('Диаметр бассейна',150,50,600,10,'см'),
        h:number('Высота слоя',30,10,80,5,'см'),ball:choice('Диаметр шарика',['6 см','7 см','8 см'],1)},
      visible:(k,s)=>k==='d'?!!s.shape:!['l','w'].includes(k)||!s.shape,
      calc({shape,l,w,d,h,ball}) {
        const v=(shape?Math.PI*d*d/4:l*w)*h, one=Math.PI*(ball+6)**3/6, n=Math.round(v*0.6/one/10)*10;
        return result(n,'шт.',[['Объём слоя',fmt(v/1000)+' л'],['Объём шарика',fmt(one)+' см³'],['С запасом 10%',fmt(Math.round(n*1.1/10)*10)+' шт.']]);
      }
    },
    all: {
      title:'Событие',fields:{g:guests,h:hours(5),f:choice('Формат',['Банкет','Фуршет','Конференция']),
        color:cloth,p:{...place,initial:1},t:choice('Погода',['Тепло','Около +5 °C','Около −5 °C']),x:extra('Фан-казино')},
      visible:(k,s)=>k==='color'?s.f===0:k!=='t'||s.p!==0,
      calc({g,h,f,p,t,x,color}) {
        const casino=up(g/30),a=areaFor(g,f,x,casino*6),tent=tents(a),cover=p===1?tent.cover:a;
        const rows=furniture(g,f,color);
        if(p===1) rows.unshift(['Шатры',tent.list],['Под крышей',cover+' м²']);
        if(x&8) rows.push(['Столы фан-казино',casino]);
        const s=sound(g,cover,p,f===2?0:1);
        rows.push(['Звук',fmt(s.kw)+' кВт']);
        if(p&&t) rows.push(['Обогрев',p===1?tools.heat.calc({area:cover,t:t===1?0:2,type:0,h}).value+' кВт тепла':'Уточнить по зонам']);
        if(p) {
          const load=Math.max(1,g*0.015)+1+(f===2?1:4.5)+(x&1?2:0);
          rows.push(['Базовая нагрузка',fmt(load)+' кВт'],['Генератор без обогрева',up(load*1.25)+' кВт']);
        }
        if(p===1) rows.push(['Прожекторы',up(cover/25)]);
        if(x&4) rows.push(...drinks(g,h,f,0));
        return result(a,'м²',rows,'Предварительный состав. Электрообогрев и дополнительное оборудование не входят в базовую нагрузку. Подключение согласуйте с электриком.');
      }
    },
    bar: {
      title:'Напитки',fields:{g:guests,h:hours(5,12),f:choice('Формат',['Банкет','Фуршет','Деловое событие']),
        c:choice('Предпочтения',['Смешанный набор','Больше вина','Больше крепкого','Без алкоголя'])},
      calc({g,h,f,c}) {
        const rows=drinks(g,h,f,c);
        return result(up(g*1.5)+up(g/2),'л без алкоголя',c===3?rows.slice(2):rows,c===3?'Вода и соки по числу гостей.':'Оценка закупки для взрослых. Для алкоголя учтена длительность и запас 12%.');
      }
    },
    power: {
      title:'Электричество',fields:{...powerFields,h:hours(6,48)},
      calc(s) {
        const load=Math.round(equipment.reduce((sum,e,i)=>sum+s['device'+i]*e[1],0)*10)/10;
        return result(load,'кВт',load?[['С запасом 25%',fmt(load*1.25)+' кВт'],['Генератор',up(load*1.25)+' кВт'],
          ['Дизель с запасом 10%',fmt(load*0.3*s.h*1.1)+' л']]:[['Нагрузка','Добавьте приборы']],generatorNote);
      }
    },
    lights: {
      title:'Прожекторы',fields:{l:number('Длина',15,3,60,1,'м'),w:number('Ширина',10,3,30,1,'м')},
      calc({l,w}) {return result(up(l*w/25),'шт.',[['Площадь шатра',l*w+' м²'],['Ориентир','1 на 25 м²']],
        'Предварительная оценка общего света. Яркость зависит от высоты подвеса и модели прожектора.');}
    }
  };

  function label(field,value) {
    if(field.multi) return field.options.filter((_,i)=>value & 1<<i).join(', ');
    return field.options ? field.options[value] : fmt(value)+(field.unit?' '+field.unit:'');
  }
  function restore(tool,values) {
    return Object.fromEntries(Object.entries(tool.fields).map(([k,f])=>{
      const v=values?.[k];
      const max=f.options?(f.multi?2**f.options.length-1:f.options.length-1):f.max;
      return [k,Number.isInteger(v)&&v>=(f.min??0)&&v<=max?v:f.initial];
    }));
  }
  function describe(tool,state,r) {
    const inputs=Object.entries(tool.fields).filter(([k,f])=>
      (!tool.visible||tool.visible(k,state))&&label(f,state[k])&&!(k.startsWith('device')&&!state[k])
    ).map(([k,f])=>f.label+' — '+label(f,state[k]));
    return inputs.join(' · ')+' → '+r.value+' '+r.unit+' · '+r.rows.map(row=>row.join(' — ')).join(' · ');
  }
  function entryFor(key,params) {
    if(key==='calc-delivery')return window.pkDelivery?.(params) || null;
    if(key.startsWith('calc-kit-'))return window.pkKit?.(key,params) || null;
    const id=key.slice(5);
    if(!Object.hasOwn(tools,id))return null;
    const tool=tools[id], state=restore(tool,params);
    const page=tool.page || (id==='mebel-calc'?'arenda-mebeli':['all','bar','power','lights'].includes(id)?'raschet-sobytiya':'kalkulyatory');
    return {id:key,n:tool.title,d:'Расчёты',s:describe(tool,state,tool.calc(state)),params:state,u:page+'.html#'+id,p:'favicon.svg'};
  }
  window.pkCalculation=entryFor;
  function mount(el) {
    const id=el.dataset.tool,tool=tools[id],key='calc-'+id;
    const saved=()=>{try{return JSON.parse(localStorage.getItem('pk-cart')||'[]').find(x=>x.id===key);}catch{return null;}};
    let state=restore(tool,saved()?.params);
    const fields=Object.entries(tool.fields);
    const button=(attr,text)=>'<button type="button" '+attr+'>'+text+'</button>';
    el.innerHTML='<div class="ct-inputs"></div><div class="ct-result">'+
      '<div class="ct-top"><strong>'+tool.title+'</strong>'+button('data-reset','Сбросить')+'</div>'+
      '<div aria-live="polite" aria-atomic="true"><div class="ct-number"></div><dl></dl></div>'+
      '<p class="ct-note"></p><div class="ct-actions">'+button('data-save','В избранное')+
      button('data-copy','Скопировать')+'</div><a href="izbrannoe.html">К заявке →</a><div role="status"></div></div>';
    const get=sel=>el.querySelector(sel);
    const status=get('[role=status]');
    const tabs=(items,attr)=>'<div class="ct-pills">'+items.map((x,i)=>button(attr+'="'+i+'"',x)).join('')+'</div>';
    get('.ct-inputs').innerHTML=fields.map(([k,f])=>{
      const controls=f.options?tabs(f.options,'data-pick'):
        '<div class="ct-step">'+button('data-step="-1" aria-label="'+f.label+' — уменьшить"','−')+
        '<input type="number" step="1" inputmode="numeric" min="'+f.min+'" max="'+f.max+'" aria-label="'+f.label+'" required>'+
        (f.unit?'<span>'+f.unit+'</span>':'')+button('data-step="1" aria-label="'+f.label+' — увеличить"','+')+'</div>'+
        (f.presets.length?tabs(f.presets,'data-preset'):'');
      return '<div class="ct-field" role="group" data-field="'+k+'" aria-label="'+f.label+'"><b>'+f.label+'</b>'+controls+'</div>';
    }).join('');
    if(id==='mebel-calc'){
      get('.ct-inputs').insertAdjacentHTML('afterbegin','<h2 class="u3">Рассчитаем посадку</h2><p>Для банкета берём один круглый стол Ø 180 см на 10 гостей и одну скатерть на каждый стол.</p>');
      get('.ct-number').insertAdjacentHTML('afterend','<div class="ct-room"></div>');
    }
    get('[data-field="color"]')?.querySelectorAll('button').forEach((btn,i)=>btn.style.setProperty('--swatch',palette[i]));
    if(id==='lights')get('.ct-inputs').insertAdjacentHTML('beforeend',tabs(['3 × 3','5 × 5','10 × 5','10 × 10','15 × 10'],'data-size'));
    const sizes=[[3,3],[5,5],[10,5],[10,10],[15,10]];
    let summary;
    function render() {

      for(const [k,f] of fields) {
        const group=get('[data-field="'+k+'"]'),v=state[k];
        group.hidden=!!tool.visible&&!tool.visible(k,state);
        const input=group.querySelector('input');
        if(input) {
          if(input!==document.activeElement||!input.validity.valid)input.value=v;
          input.disabled=group.hidden;
          group.querySelector('[data-step="-1"]').disabled=v<=f.min;
          group.querySelector('[data-step="1"]').disabled=v>=f.max;
        }
        group.querySelectorAll('[data-pick],[data-preset]').forEach(b=>{
          const i=Number(b.dataset.pick);
          b.setAttribute('aria-pressed',String(f.options?(f.multi?!!(v & 1<<i):v===i):f.presets[b.dataset.preset]===v));
        });
      }
      el.querySelectorAll('[data-size]').forEach((b,i)=>b.setAttribute('aria-pressed',String(sizes[i][0]===state.l&&sizes[i][1]===state.w)));
      const r=tool.calc(state);
      if(id==='mebel-calc'){
        drawRoom(get('.ct-room'),state);
        get('.ct-top strong').textContent=state.f===0?'10 мест за столом':state.f===1?'9 гостей на стол':'До 12 стульев в ряду';
        get('[data-field="color"] b').textContent=state.f===1?'Цвет чехлов':'Цвет скатертей';
      }
      get('.ct-number').innerHTML=r.value+' <small>'+r.unit+'</small>';
      get('dl').innerHTML=r.rows.map(([name,value])=>'<div><dt>'+name+'</dt><dd>'+value+'</dd></div>').join('');
      get('.ct-note').textContent=r.note;
      summary=describe(tool,state,r);
      const old=saved();
      get('[data-save]').textContent=old?(old.s===summary?'В избранном ✓':'Обновить расчёт'):'В избранное';
      get('[data-save]').disabled=!!(old?.s===summary || (['power','casino-build'].includes(id) && r.value==='0'));
      get('[data-copy]').disabled=false;
      status.textContent='';
    }
    function edit(input) {
      const k=input.closest('[data-field]').dataset.field;
      if(!input.validity.valid) {
        status.textContent='Введите целое число от '+input.min+' до '+input.max+'.';
        get('[data-save]').disabled=get('[data-copy]').disabled=true;
        get('.ct-number').textContent='—';get('dl').replaceChildren();get('.ct-note').textContent=status.textContent;
        return;
      }
      state[k]=input.valueAsNumber;
      render();
    }
    get('.ct-result a').addEventListener('click',e=>{
      const save=get('[data-save]');
      if(!save.disabled)save.click();
      if(get('[data-copy]').disabled||saved()?.s!==summary){
        e.preventDefault();
        if(id==='casino-build'&&get('.ct-number').textContent.startsWith('0 '))status.textContent='Добавьте хотя бы один стол.';
        if(id==='power'&&get('.ct-number').textContent.startsWith('0 '))status.textContent='Добавьте приборы для расчёта.';
        get('input:invalid')?.focus();
      }
    });
    el.addEventListener('input',e=>edit(e.target));
    el.addEventListener('click',async e=>{
      const b=e.target.closest('button');
      if(!b)return;
      const d=b.dataset;
      const k=b.closest('[data-field]')?.dataset.field,f=tool.fields[k];
      if('reset' in d) state=restore(tool);
      if('size' in d) [state.l,state.w]=sizes[d.size];
      if('step' in d)state[k]=Math.max(f.min,Math.min(f.max,state[k]+Number(d.step)*f.step));
      if('preset' in d)state[k]=f.presets[d.preset];
      if('pick' in d)state[k]=f.multi?state[k]^(1<<d.pick):Number(d.pick);
      if('copy' in d) {
        const text=tool.title+' · '+summary+'\n'+get('.ct-note').textContent;
        try {await navigator.clipboard.writeText(text);status.textContent='Расчёт скопирован.';}
        catch {window.prompt('Скопируйте расчёт вручную',text);}
        return;
      }
      if('save' in d) {
        const entry=entryFor(key,state);
        document.dispatchEvent(new CustomEvent('pk:calculation',{detail:entry}));
        render();
        status.textContent=saved()?.s===summary?'Параметры добавлены в заявку.':'Сохранить не удалось. Скопируйте расчёт.';
        return;
      }
      render();
    });
    render();
  }
  document.querySelectorAll('[data-tool]').forEach(mount);
})();
