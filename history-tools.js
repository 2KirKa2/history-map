function initHistoryTools(app){
  var map=app.map;
  var panel=document.createElement('section');
  var style=document.createElement('style');
  style.textContent='#toolsOpen{position:absolute;top:66px;left:8px;z-index:806;background:var(--panel)}#extraPanel{position:absolute;top:112px;left:8px;z-index:890;width:min(380px,calc(100% - 16px));max-height:calc(100% - 160px);overflow:auto;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:12px;box-shadow:var(--shadow)}#extraPanel h3{margin:0;font:700 18px var(--f-head)}#extraPanel p{margin:8px 0}#extraPanel .toolgrid{display:grid;grid-template-columns:1fr 1fr;gap:6px}#extraPanel button{min-height:36px}#extraPanel input[type=range]{width:100%;accent-color:var(--accent)}#extraPanel img{max-width:100%}#extraPanel .toolhead{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}#extraPanel .toolresult{display:grid;gap:6px;margin-top:8px}#extraPanel .toolresult button{text-align:left}#extraPanel .toolphoto{position:relative;overflow:hidden;background:var(--soft);aspect-ratio:4/3;border-radius:8px}#extraPanel .toolphoto img,#extraPanel .toolphoto video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}#extraPanel .toolphoto video{object-fit:cover}#extraPanel textarea{width:100%}#extraPanel .toolscene{height:210px;display:grid;place-items:center;perspective:500px;background:var(--soft);overflow:hidden;border-radius:8px}#extraPanel .toolcube{position:relative;transform-style:preserve-3d;transform:rotateX(-18deg) rotateY(-32deg);transition:transform .15s}#extraPanel .toolface{position:absolute;border:1px solid #62584c;background:#c0a789;backface-visibility:hidden}#extraPanel .toolface img{width:100%;height:100%;object-fit:fill}';
  document.head.appendChild(style);
  var openBtn=document.createElement('button');
  openBtn.id='toolsOpen';openBtn.className='btn ghost';openBtn.type='button';openBtn.textContent='Инструменты';
  panel.id='extraPanel';panel.hidden=true;panel.setAttribute('aria-label','Инструменты истории');
  document.querySelector('.stage').append(openBtn,panel);
  var routeLayer=null,boundaryLayer=null,offlineLayer=null,stream=null,viewId=0;
  var streetData=[
    ['Москва','Тверская улица','улица Горького','Возвращено историческое название в 1990–1993 годах.','https://base.garant.ru/309618/53f89421bbdaf741eb2d1ecc4ddb4c33/'],
    ['Москва','Лубянская площадь','площадь Дзержинского','Возвращено историческое название в 1990–1993 годах.','https://base.garant.ru/309618/53f89421bbdaf741eb2d1ecc4ddb4c33/'],
    ['Санкт-Петербург','Невский проспект','проспект 25 Октября','Октябрь 1918 — 13 января 1944.','https://toponimika.spb.ru/cat/nevskij-pr.html'],
    ['Санкт-Петербург','Дворцовая площадь','площадь Урицкого','Историческое название возвращено 13 января 1944 года.','https://p118.spb.ru/novye-nazvaniya-ulicy-i-ploschadi-nosili-do13-yanvarya-1944/'],
    ['Санкт-Петербург','Садовая улица','улица 3 Июля','Историческое название возвращено 13 января 1944 года.','https://p118.spb.ru/novye-nazvaniya-ulicy-i-ploschadi-nosili-do13-yanvarya-1944/'],
    ['Санкт-Петербург','Исаакиевская площадь','площадь Воровского','Историческое название возвращено 13 января 1944 года.','https://p118.spb.ru/novye-nazvaniya-ulicy-i-ploschadi-nosili-do13-yanvarya-1944/']
  ];
  function q(id){return panel.querySelector('#'+id)}
  function h(x){return app.esc(x==null?'':x)}
  function norm(x){return String(x||'').toLowerCase().replace(/ё/g,'е').replace(/[.,]/g,' ').replace(/\s+/g,' ').trim()}
  function btn(label,fn,box){var b=document.createElement('button');b.type='button';b.className='btn ghost';b.textContent=label;b.onclick=fn;(box||q('toolBody')).appendChild(b);return b}
  function stopCamera(){if(stream){stream.getTracks().forEach(function(t){t.stop()});stream=null}}
  function close(){viewId++;stopCamera();panel.hidden=true;openBtn.setAttribute('aria-expanded','false')}
  function page(title,html){
    viewId++;stopCamera();panel.hidden=false;openBtn.setAttribute('aria-expanded','true');
    panel.innerHTML='<div class="toolhead"><button id="toolBack" class="linkbtn" type="button">‹ Меню</button><h3>'+h(title)+'</h3><button id="toolClose" class="linkbtn" type="button" aria-label="Закрыть инструменты">✕</button></div><div id="toolBody">'+html+'</div>';
    q('toolBack').onclick=menu;q('toolClose').onclick=close;
  }
  function menu(){
    page('Инструменты','<div class="toolgrid" id="toolMenu"></div>');
    var items=[['Машина времени',time],['Тогда и сейчас',compare],['Утраченные здания',lost],['История по адресу',address],['Маршруты',routes],['История улиц',streets],['Офлайн',offline],['Хронология',chronology],['3D-эскиз',model],['Народный архив',archive],['Камера и архив',camera],['Исторические границы',boundaries]];
    for(let item of items)btn(item[0],item[1],q('toolMenu'));
  }
  openBtn.onclick=function(){panel.hidden?menu():close()};
  window.addEventListener('keydown',function(e){if(e.key==='Escape')close()});
  document.addEventListener('visibilitychange',function(){if(document.hidden)stopCamera()});
  function needMap(){if(!app.offline)return true;alert('Для этого инструмента нужна библиотека карты.');return false}
  function time(){
    if(!needMap())return;
    var opts=app.timeOptions();
    if(!opts.length){page('Машина времени','<p>Для этой территории нет доступных выпусков.</p>');return}
    var index=opts.findIndex(function(x){return x.value===app.historyChoice()});if(index<0)index=opts.length-1;
    page('Машина времени','<p id="timeLabel"></p><input id="timeSlider" aria-label="Выпуск карты" type="range" min="0" max="'+(opts.length-1)+'" step="1" value="'+index+'"><div class="toolgrid"><button class="btn ghost" id="timePrev">Раньше</button><button class="btn ghost" id="timeNext">Позже</button></div><p class="note">Только доступные выпуски для текущей области. Дата выпуска не всегда равна дате съёмки.</p>');
    function choose(i,apply){i=Math.max(0,Math.min(opts.length-1,i));q('timeSlider').value=i;q('timeLabel').textContent=opts[i].label;if(apply)app.chooseTime(opts[i].value)}
    q('timeSlider').oninput=function(){choose(Number(this.value),false)};
    q('timeSlider').onchange=function(){choose(Number(this.value),true)};
    q('timePrev').onclick=function(){choose(Number(q('timeSlider').value)-1,true)};
    q('timeNext').onclick=function(){choose(Number(q('timeSlider').value)+1,true)};
    choose(index,false);
  }
  function lost(){
    page('Утраченные здания','<p>Показать объекты, отмеченные в каталоге как утраченные.</p><div class="toolgrid" id="lostBtns"></div>');
    btn('Только утраченные',function(){app.lostOnly(true);close()},q('lostBtns'));
    btn('Все состояния',function(){app.lostOnly(false);close()},q('lostBtns'));
  }
  function placePicker(title,fn){
    var selected=app.selected();if(selected){fn(selected);return}
    page(title,'<label class="field">Найти объект<input id="placeQuery" placeholder="Название или город"></label><div class="toolresult" id="placeResults"></div>');
    function show(){
      var s=norm(q('placeQuery').value),box=q('placeResults');box.innerHTML='';
      var found=app.places().filter(function(p){return !s||norm([p.name,p.locality,p.district,p.address].join(' ')).includes(s)}).slice(0,20);
      for(let p of found)btn(p.name+' · '+(p.locality||p.district||''),function(){fn(p)},box);
      if(!found.length)box.textContent='Нет совпадений.';
    }
    q('placeQuery').oninput=show;show();
  }
  function photoList(place){return app.photos(place).filter(function(p){return p&&p.src&&!/^data:image\/svg/i.test(p.src)})}
  function photosSelect(photos,id){return '<select id="'+id+'">'+photos.map(function(p,i){return '<option value="'+i+'">'+h((p.y||'Без даты')+' · '+(p.cap||'Фото'))+'</option>'}).join('')+'</select>'}
  function setPhoto(img,p){img.onerror=function(){if(p.alternateSrc&&img.src!==p.alternateSrc){img.src=p.alternateSrc;return}img.onerror=null;img.removeAttribute('src');img.alt='Снимок недоступен'};img.src=app.src(p)}
  function credit(p){return p.credit&&/^https:\/\//.test(p.credit)?'<a href="'+h(p.credit)+'">'+h(p.cap||'Источник')+'</a>':h(p.cap||'Автор не указан')}
  function compare(){placePicker('Тогда и сейчас',comparePlace)}
  function comparePlace(place){
    var photos=photoList(place),old=photos.filter(function(p){return p.k==='archive'}),modern=photos.filter(function(p){return p.k==='modern'});
    if(!old.length||!modern.length){
      page('Тогда и сейчас','<p>'+h(place.name)+'</p><p>Нужны архивный и современный снимки одного объекта.</p><p class="note">Можно добавить своё фото или поискать изображения в открытом архиве в карточке места.</p>');
      btn('Открыть карточку',function(){close();app.openPlace(place.id)});
      btn('Найти в архиве',async function(){var id=viewId;q('toolBody').append(' Поиск…');try{await app.loadPhotos(place);if(id===viewId)comparePlace(place)}catch(e){if(id===viewId)q('toolBody').append(' Архив недоступен.')}});
      return;
    }
    page('Тогда и сейчас','<p>'+h(place.name)+'</p><label class="field">Архив'+photosSelect(old,'oldPhoto')+'</label><label class="field">Современное фото'+photosSelect(modern,'newPhoto')+'</label><div class="toolphoto"><img id="newImg" alt="Современный снимок"><img id="oldImg" alt="Архивный снимок"></div><input id="photoSplit" type="range" min="0" max="100" value="50" aria-label="Доля архивного снимка"><p class="note" id="photoCredit"></p><p class="note">Ракурс и масштаб могут различаться.</p>');
    function update(){var a=old[Number(q('oldPhoto').value)],b=modern[Number(q('newPhoto').value)];setPhoto(q('oldImg'),a);setPhoto(q('newImg'),b);q('photoCredit').innerHTML=credit(a)+' · '+credit(b)}
    q('oldPhoto').onchange=update;q('newPhoto').onchange=update;
    q('photoSplit').oninput=function(){q('oldImg').style.clipPath='inset(0 '+(100-Number(this.value))+'% 0 0)'};
    q('photoSplit').oninput();update();
  }
  function address(){
    page('История по адресу','<form id="addressForm"><label class="field">Город, улица, номер дома<input id="addressText" required placeholder="Москва, Тверская, 10"></label><button class="btn" type="submit">Найти в каталоге</button></form><div class="toolresult" id="addressResults"></div><p class="note">Если сведений о доме нет, можно найти адрес на современной карте. История соседних зданий не является историей этого дома.</p>');
    q('addressForm').onsubmit=function(e){
      e.preventDefault();var text=q('addressText').value.trim(),tokens=norm(text).split(' ').filter(function(t){return !['улица','ул','дом','д','город','г','проспект','пр'].includes(t)});
      var box=q('addressResults');box.innerHTML='';
      var found=app.places().filter(function(p){var value=norm([p.name,p.address,p.locality,p.district].join(' '));return tokens.length&&tokens.every(function(t){return value.split(' ').includes(t)||(!/^\d+$/.test(t)&&value.includes(t))})}).slice(0,30);
      for(let p of found)btn(p.name+' · '+(p.address||'Адрес уточняется'),function(){close();app.openPlace(p.id)},box);
      if(!found.length)box.textContent='Точного совпадения в каталоге нет.';
      var link=document.createElement('a');link.textContent='Поиск адреса на OpenStreetMap ↗';link.href='https://www.openstreetmap.org/search?query='+encodeURIComponent(text);box.appendChild(link);
      var matches=streetData.filter(function(s){return tokens.some(function(t){return t.length>3&&norm(s.join(' ')).includes(t)})});
      for(var s of matches){var p=document.createElement('p');p.textContent=s[0]+': '+s[1]+' — '+s[2]+'. '+s[3];box.appendChild(p)}
    };
  }
  function streets(){
    page('История улиц','<label class="field">Город или старое название<input id="streetSearch" placeholder="Например, Горького"></label><div class="toolresult" id="streetResults"></div><p class="note">Начальный справочник. Дополнительные названия можно искать в исторической карте.</p><a href="https://www.openhistoricalmap.org/">OpenHistoricalMap ↗</a>');
    function show(){var s=norm(q('streetSearch').value);q('streetResults').innerHTML=streetData.filter(function(x){return norm(x.slice(0,4).join(' ')).includes(s)}).map(function(x){return '<div><strong>'+h(x[1])+'</strong><p>'+h(x[0]+' · '+x[2]+'. '+x[3])+'</p><a href="'+h(x[4])+'">Источник</a></div>'}).join('')||'Названия не найдены.'}
    q('streetSearch').oninput=show;show();
  }
  function clearLayer(layer){if(layer&&map.hasLayer(layer))map.removeLayer(layer)}
  function routes(){
    if(!needMap())return;
    page('Исторические маршруты','<label class="field">Число остановок<input id="stopCount" type="number" min="2" max="10" value="5"></label><p class="note">Подбор ближайших мест в пределах 5 км от центра карты. Линии показывают порядок посещения, не пешеходные дороги.</p><div class="toolgrid" id="routeBtns"></div><div class="toolresult" id="routeResults"></div>');
    btn('Составить',function(){
      var count=Math.max(2,Math.min(10,Number(q('stopCount').value)||5)),center=map.getCenter(),remaining=app.places().filter(function(p){return p.ll&&map.distance(center,p.ll)<=5000});
      var points=[],last=center;while(remaining.length&&points.length<count){remaining.sort(function(a,b){return map.distance(last,a.ll)-map.distance(last,b.ll)});var p=remaining.shift();points.push(p);last=p.ll}
      clearLayer(routeLayer);routeLayer=L.layerGroup().addTo(map);
      var box=q('routeResults');box.innerHTML='';
      if(points.length<2){box.textContent='Мало объектов поблизости. Приблизьте другой район.';return}
      var distance=0;
      for(let i=0;i<points.length;i++){
        let p=points[i];L.circleMarker(p.ll,{radius:10,color:'#1f5f5b',fillColor:'#ffffff',fillOpacity:1}).bindTooltip(String(i+1),{permanent:true,direction:'center'}).addTo(routeLayer).on('click',function(){close();app.openPlace(p.id)});
        btn((i+1)+'. '+p.name,function(){close();app.openPlace(p.id)},box);
        if(i){distance+=map.distance(points[i-1].ll,p.ll);var link=document.createElement('a');link.textContent='Пешком от предыдущей остановки ↗';link.href='https://www.google.com/maps/dir/?api=1&origin='+points[i-1].ll.join(',')+'&destination='+p.ll.join(',')+'&travelmode=walking';box.appendChild(link)}
      }
      L.polyline(points.map(function(p){return p.ll}),{color:'#1f5f5b',dashArray:'6 6',weight:4}).addTo(routeLayer);
      var summary=document.createElement('p');summary.textContent='По прямой: '+(distance/1000).toFixed(1)+' км. Реальный путь длиннее.';box.prepend(summary);
      map.fitBounds(points.map(function(p){return p.ll}),{padding:[35,35],maxZoom:16});
    },q('routeBtns'));
    btn('Убрать маршрут',function(){clearLayer(routeLayer);routeLayer=null;q('routeResults').innerHTML=''},q('routeBtns'));
  }
  function chronology(){
    page('Хронология','<label class="field">Год<input id="chronYear" type="number" min="800" max="2100" value="'+new Date().getFullYear()+'"></label><label class="check"><input id="chronFilter" type="checkbox" '+(app.yearFilter()!=null?'checked':'')+'> Скрыть объекты, появившиеся позже</label><p class="note">Год появления не подтверждает, что объект сохранился до выбранного времени.</p><div class="toolgrid" id="chronBtns"></div><div class="toolresult" id="chronResults"></div>');
    if(app.yearFilter()!=null)q('chronYear').value=app.yearFilter();
    function show(){
      var y=Number(q('chronYear').value);if(!Number.isInteger(y)||y<800||y>2100)return;
      app.filterYear(q('chronFilter').checked?y:null);var selected=app.selected(),places=selected?[selected]:app.places().filter(function(p){return app.offline||p.ll&&map.getBounds().contains(p.ll)});
      var events=[];
      for(var p of places){for(var s of (p.sections||[])){var match=String(s[0]).match(/\b\d{3,4}\b/);if(match&&Number(match[0])<=y)events.push({y:Number(match[0]),title:s[0],text:s[1],p:p})}if(!(p.sections||[]).length&&p.year&&p.year<=y)events.push({y:p.year,title:p.year,text:p.desc,p:p})}
      events.sort(function(a,b){return b.y-a.y});var box=q('chronResults');box.innerHTML='';
      for(let event of events.slice(0,35)){var d=document.createElement('div');d.innerHTML='<strong>'+h(event.title)+' · '+h(event.p.name)+'</strong><p>'+h(event.text||'')+'</p>';btn('К объекту',function(){close();app.openPlace(event.p.id)},d);box.appendChild(d)}
      if(!events.length)box.textContent='Нет датированных записей в выбранной области.';
    }
    q('chronYear').onchange=show;q('chronFilter').onchange=show;
    btn('Обновить',show,q('chronBtns'));btn('Сбросить год',function(){q('chronFilter').checked=false;show()},q('chronBtns'));show();
  }
  function model(){placePicker('3D-эскиз',modelPlace)}
  function modelPlace(place){
    page('3D-эскиз','<p>'+h(place.name)+'</p><p class="note">Условный объём здания по введённым размерам. Это не историческая реконструкция и не обмер.</p><div class="toolscene"><div id="cube" class="toolcube"></div></div><label class="field">Ширина (м)<input id="modelW" type="range" min="4" max="60" value="20"></label><label class="field">Высота (м)<input id="modelH" type="range" min="4" max="60" value="15"></label><label class="field">Глубина (м)<input id="modelD" type="range" min="4" max="60" value="16"></label><label class="field">Поворот<input id="modelR" type="range" min="-180" max="180" value="-32"></label><p id="modelSize" class="note"></p>');
    function update(){
      var w=Number(q('modelW').value),height=Number(q('modelH').value),d=Number(q('modelD').value),scale=150/Math.max(w,height,d),x=w*scale,y=height*scale,z=d*scale,c=q('cube');
      c.style.width=x+'px';c.style.height=y+'px';c.style.transform='rotateX(-18deg) rotateY('+q('modelR').value+'deg)';c.innerHTML='';
      function face(width,height,transform,left,top,color){var el=document.createElement('div');el.className='toolface';el.style.cssText='width:'+width+'px;height:'+height+'px;left:'+left+'px;top:'+top+'px;transform:'+transform+';background:'+color;c.appendChild(el)}
      face(x,y,'translateZ('+z/2+'px)',0,0,'#c7ab89');
      face(x,y,'rotateY(180deg) translateZ('+z/2+'px)',0,0,'#b49a7a');
      face(z,y,'rotateY(90deg) translateZ('+x/2+'px)',(x-z)/2,0,'#a5896e');
      face(z,y,'rotateY(-90deg) translateZ('+x/2+'px)',(x-z)/2,0,'#a5896e');
      face(x,z,'rotateX(90deg) translateZ('+y/2+'px)',0,(y-z)/2,'#766858');
      q('modelSize').textContent=w+' × '+height+' × '+d+' м (введённые размеры)';
    }
    for(var id of ['modelW','modelH','modelD','modelR'])q(id).oninput=update;update();
  }
  function camera(){placePicker('Камера и архив',cameraPlace)}
  function cameraPlace(place){
    var photos=photoList(place).filter(function(p){return p.k==='archive'});
    if(!photos.length){page('Камера и архив','<p>Для наложения нужен архивный снимок.</p>');btn('Открыть карточку',function(){close();app.openPlace(place.id)});return}
    page('Камера и архив','<label class="field">Архивный снимок'+photosSelect(photos,'arPhoto')+'</label><div class="toolphoto"><video id="arVideo" autoplay playsinline muted hidden></video><img id="arCurrent" alt="Современное фото" hidden><img id="arOld" alt="Архивный снимок"></div><label class="field">Прозрачность<input id="arOpacity" type="range" min="0" max="100" value="50"></label><label class="field">Масштаб архива<input id="arScale" type="range" min="50" max="200" value="100"></label><div class="toolgrid" id="arBtns"></div><label class="field">Или выбрать современный снимок<input id="arFile" type="file" accept="image/*" capture="environment"></label><p class="note" id="arStatus">Совместите ракурс вручную. Камера и фото не отправляются на сервер.</p><p class="note" id="arCredit"></p>');
    function photo(){var p=photos[Number(q('arPhoto').value)];setPhoto(q('arOld'),p);q('arCredit').innerHTML=credit(p)}
    function adjust(){q('arOld').style.opacity=Number(q('arOpacity').value)/100;q('arOld').style.transform='scale('+(Number(q('arScale').value)/100)+')'}
    q('arPhoto').onchange=photo;q('arOpacity').oninput=adjust;q('arScale').oninput=adjust;photo();adjust();
    btn('Включить камеру',async function(){
      stopCamera();var id=viewId;
      try{if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw Error('camera');var s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
        if(id!==viewId||panel.hidden||document.hidden){s.getTracks().forEach(function(t){t.stop()});return}
        stopCamera();stream=s;q('arVideo').hidden=false;q('arCurrent').hidden=true;q('arVideo').srcObject=s;q('arStatus').textContent='Камера включена. Совместите изображение вручную.';
      }catch(e){if(id===viewId)q('arStatus').textContent='Камера недоступна. Разрешите доступ или выберите снимок.'}
    },q('arBtns'));
    btn('Выключить',function(){stopCamera();q('arVideo').hidden=true;q('arStatus').textContent='Камера выключена.'},q('arBtns'));
    q('arFile').onchange=function(){var f=this.files[0],id=viewId;if(!f)return;stopCamera();app.shrink(f,function(data){if(id!==viewId||!data)return;q('arVideo').hidden=true;q('arCurrent').hidden=false;q('arCurrent').src=data})};
  }
  function readFile(file){return new Promise(function(resolve,reject){var reader=new FileReader();reader.onload=function(){resolve(reader.result)};reader.onerror=reject;reader.readAsDataURL(file)})}
  function offline(){
    page('Офлайн','<p>Каталог и личные записи уже доступны в APK без интернета. Можно сохранить отдельный снимок с открытой лицензией или собственную карту с координатами.</p><div class="toolgrid" id="offlineBtns"></div><h4>Собственная карта</h4><form id="offlineForm"><label class="field">Изображение до 2 МБ<input id="offlineFile" type="file" accept="image/png,image/jpeg,image/webp" required></label><label class="field">Границы (юг, запад, север, восток)<input id="offlineBounds" placeholder="55.70,37.50,55.80,37.70" required></label><label class="field">Название и источник<input id="offlineName" required maxlength="200"></label><button class="btn" type="submit">Сохранить карту</button></form><p id="offlineStatus" class="note">Не скачивает массово тайлы Esri или OpenStreetMap.</p>');
    btn('Сохранить фото',offlinePhoto,q('offlineBtns'));
    btn('Показать карту',showOffline,q('offlineBtns'));
    btn('Убрать карту',function(){hideOffline();app.normalMap()},q('offlineBtns'));
    btn('Удалить карту',function(){if(confirm('Удалить сохранённую карту?')){hideOffline();localStorage.removeItem('hm_offline_map');app.normalMap();q('offlineStatus').textContent='Карта удалена.'}},q('offlineBtns'));
    q('offlineForm').onsubmit=async function(e){
      e.preventDefault();var file=q('offlineFile').files[0],bounds=q('offlineBounds').value.split(',').map(function(x){return Number(x.trim())}),name=q('offlineName').value.trim(),id=viewId;
      if(!file||file.size>2000000||!/^image\/(png|jpeg|webp)$/.test(file.type)||bounds.length!==4||!bounds.every(Number.isFinite)||bounds[0]>=bounds[2]||bounds[1]>=bounds[3]||bounds[0]<-85||bounds[2]>85||bounds[1]<-180||bounds[3]>180||!name){q('offlineStatus').textContent='Проверьте размер, формат, координаты и название.';return}
      try{var data=await readFile(file);localStorage.setItem('hm_offline_map',JSON.stringify({data:data,bounds:bounds,name:name}));if(id===viewId){q('offlineStatus').textContent='Карта сохранена.';showOffline()}}catch(err){if(id===viewId)q('offlineStatus').textContent='Недостаточно места или файл не прочитан.'}
    };
  }
  function hideOffline(){clearLayer(offlineLayer);offlineLayer=null}
  function showOffline(){
    if(!needMap())return;
    var saved;try{saved=JSON.parse(localStorage.getItem('hm_offline_map')||'null')}catch(e){}
    if(!saved){alert('Сначала сохраните собственную карту.');return}
    app.normalMap();app.removeBase();hideOffline();
    var b=[[saved.bounds[0],saved.bounds[1]],[saved.bounds[2],saved.bounds[3]]];
    offlineLayer=L.imageOverlay(saved.data,b).addTo(map);map.fitBounds(b);app.offlineCredit(saved.name);close();
  }
  function offlinePhoto(){placePicker('Сохранить фото',function(place){
    var photos=photoList(place);
    page('Сохранить фото','<p>'+h(place.name)+'</p><p class="note">Сохраняйте только собственные снимки или изображения с разрешающей лицензией. Автор и источник сохраняются в карточке.</p>'+(photos.length?'<label class="field">Снимок'+photosSelect(photos,'offlinePhotoSelect')+'</label>':'<p>Нет доступных фотографий.</p>')+'<p class="note" id="savePhotoStatus"></p>');
    if(!photos.length)return;
    btn('Сохранить на устройстве',async function(){
      var p=photos[Number(q('offlinePhotoSelect').value)],id=viewId;
      if(/^data:image\/(jpeg|png|webp)/.test(p.src)){q('savePhotoStatus').textContent='Личный снимок уже хранится на устройстве.';return}
      if(!/creativecommons\.org|public.domain|CC BY|CC0|PDM/i.test((p.license||'')+' '+(p.cap||''))){q('savePhotoStatus').textContent='Разрешающая лицензия не указана.';return}
      q('savePhotoStatus').textContent='Загрузка…';
      try{var r=await fetch(p.alternateSrc||p.src);if(!r.ok)throw Error('network');var blob=await r.blob();if(blob.size>1200000||!/^image\/(jpeg|png|webp)$/.test(blob.type))throw Error('size');var data=await readFile(blob);if(!app.savePhoto(p,data,place.id))throw Error('space');if(id===viewId)q('savePhotoStatus').textContent='Фото сохранено.'}catch(e){if(id===viewId)q('savePhotoStatus').textContent='Не удалось сохранить: сеть, размер снимка или место на устройстве.'}
    });
  })}
  function archive(){
    page('Народный архив','<p>Добавьте место, снимки и воспоминания. Личные записи хранятся на устройстве. Для публикации можно отправить материал на проверку через GitHub.</p><div class="toolgrid" id="archiveBtns"></div><p><a href="https://github.com/2KirKa2/history-map/issues/new?title=%D0%9D%D0%BE%D0%B2%D1%8B%D0%B9%20%D0%B8%D1%81%D1%82%D0%BE%D1%80%D0%B8%D1%87%D0%B5%D1%81%D0%BA%D0%B8%D0%B9%20%D0%BE%D0%B1%D1%8A%D0%B5%D0%BA%D1%82">Предложить материал в общий каталог ↗</a></p><p class="note">Прикрепите источник, год, место и фото, если имеете право его публиковать. Публикация не автоматическая.</p><div id="archiveData"></div>');
    btn('Добавить место',function(){close();app.addPlace()},q('archiveBtns'));
    btn('Экспорт записей',function(){var data=JSON.stringify(app.exportArchive()),box=q('archiveData');box.innerHTML='<label class="field">Резервная копия<textarea id="archiveText" rows="5" readonly></textarea></label>';q('archiveText').value=data;btn('Копировать',function(){q('archiveText').select();if(navigator.clipboard)navigator.clipboard.writeText(data).catch(function(){});else document.execCommand('copy')},box);var a=document.createElement('a');a.textContent='Скачать JSON';a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.download='mapsstoried-archive.json';box.appendChild(a)},q('archiveBtns'));
    btn('Импорт записей',function(){var box=q('archiveData');box.innerHTML='<label class="field">Файл резервной копии<input id="archiveFile" type="file" accept=".json,application/json"></label><label class="field">Или вставьте JSON<textarea id="archiveImport" rows="4"></textarea></label><p class="note" id="archiveStatus"></p>';q('archiveFile').onchange=function(){var f=this.files[0];if(!f||f.size>4000000)return;var r=new FileReader();r.onload=function(){if(q('archiveImport'))q('archiveImport').value=r.result};r.readAsText(f)};btn('Объединить',function(){try{var n=app.importArchive(JSON.parse(q('archiveImport').value));q('archiveStatus').textContent='Добавлено мест: '+n+'. Существующие записи не удалены.'}catch(e){q('archiveStatus').textContent='Неверный формат или недостаточно места.'}},box)},q('archiveBtns'));
  }
  function boundaries(){
    if(!needMap())return;
    page('Исторические границы','<label class="field">Год<input id="borderYear" type="number" min="800" max="2100" value="1914"></label><p class="note">OpenHistoricalMap: только границы с датами в текущей области. Покрытие неполное; отсутствие линии не означает отсутствие границы.</p><div class="toolgrid" id="borderBtns"></div><p id="borderStatus" class="note"></p><a href="https://www.openhistoricalmap.org/">Источник и лицензии OpenHistoricalMap ↗</a><hr><label class="field">Импорт исторических границ (GeoJSON)<input id="borderFile" type="file" accept=".json,.geojson,application/json"></label>');
    btn('Загрузить границы',async function(){
      var y=Number(q('borderYear').value),b=map.getBounds(),id=viewId;
      if(!Number.isInteger(y)||y<800||y>2100){q('borderStatus').textContent='Укажите год.';return}
      if(map.getZoom()<7||b.getEast()-b.getWest()>15||b.getNorth()-b.getSouth()>12){q('borderStatus').textContent='Приблизьте город или регион.';return}
      q('borderStatus').textContent='Загрузка…';
      var bbox=[b.getSouth(),b.getWest(),b.getNorth(),b.getEast()].map(function(v){return v.toFixed(5)}).join(',');
      var filter='["boundary"="administrative"]["start_date"](if:t["start_date"]<"'+(y+1)+'"&&(!is_tag("end_date")||t["end_date"]>="'+y+'"))';
      var query='[out:json][timeout:20];(relation('+bbox+')'+filter+';way('+bbox+')'+filter+';);out geom('+bbox+');';
      try{var c=new AbortController(),timer=setTimeout(function(){c.abort()},25000),r;try{r=await fetch('https://overpass-api.openhistoricalmap.org/api/interpreter?data='+encodeURIComponent(query),{signal:c.signal})}finally{clearTimeout(timer)}
        if(!r.ok)throw Error('server');var data=await r.json();if(id!==viewId)return;
        clearLayer(boundaryLayer);boundaryLayer=L.layerGroup().addTo(map);var n=0;
        function line(points,tags){var segment=[];function flush(){if(segment.length>1){L.polyline(segment,{color:'#9c4a24',weight:3,dashArray:'6 4'}).bindTooltip(h((tags.name||'Историческая граница')+' · '+(tags.start_date||'')+' – '+(tags.end_date||''))).addTo(boundaryLayer);n++}segment=[]}
          for(var p of points||[]){if(p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon))segment.push([p.lat,p.lon]);else flush()}flush()}
        for(var e of (data.elements||[]).slice(0,500)){if(e.geometry)line(e.geometry,e.tags||{});for(var m of e.members||[]){if(m.geometry)line(m.geometry,e.tags||{})}}
        q('borderStatus').textContent=n?'Показано фрагментов: '+n+'. Источник: OpenHistoricalMap.':'В источнике нет датированных границ для этой области.';
      }catch(e){if(id===viewId)q('borderStatus').textContent='Источник не ответил. Можно импортировать GeoJSON.'}
    },q('borderBtns'));
    btn('Убрать границы',function(){clearLayer(boundaryLayer);boundaryLayer=null;q('borderStatus').textContent='Слой скрыт.'},q('borderBtns'));
    q('borderFile').onchange=function(){var file=this.files[0],id=viewId;if(!file||file.size>3000000){q('borderStatus').textContent='Файл должен быть не больше 3 МБ.';return}var reader=new FileReader();reader.onload=function(){if(id!==viewId)return;try{var data=JSON.parse(reader.result),y=Number(q('borderYear').value);var layer=L.geoJSON(data,{style:{color:'#9c4a24',weight:3,fillOpacity:.08},filter:function(f){var p=f.properties||{},start=Number(String(p.start_date||p.start||'').slice(0,4)),end=Number(String(p.end_date||p.end||'').slice(0,4));return (!start||start<=y)&&(!end||end>=y)},onEachFeature:function(f,l){var p=f.properties||{};l.bindTooltip(h((p.name||'Пользовательская граница')+' · '+(p.start_date||p.start||'дата не указана')))}});clearLayer(boundaryLayer);boundaryLayer=layer.addTo(map);if(layer.getBounds().isValid())map.fitBounds(layer.getBounds(),{maxZoom:14});q('borderStatus').textContent='Показан пользовательский слой. Проверьте датировку и источник.'}catch(e){q('borderStatus').textContent='Не удалось прочитать GeoJSON.'}};reader.readAsText(file)};
  }
  return {close:close,hideOffline:hideOffline,comparePlace:comparePlace,cameraPlace:cameraPlace,modelPlace:modelPlace};
}
