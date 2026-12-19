const $=s=>document.querySelector(s)
const projects=[
 ['norden','Norden','Сервис бронирования домов',1,'#b1c2cf','Подберите дом по бюджету, добавьте завтрак и трансфер. Сохраните поездку в календарь.'],
 ['pulse','Pulse Studio','CRM для студии',2,'#b5caba','Перетащите заказ в «Оплачен» и проверьте выручку в обзоре. Список заказов можно выгрузить в CSV.'],
 ['atelier08','Atelier 08','Интернет-магазин мебели',1,'#cbb299','Задайте размеры комнаты, расставьте мебель на плане и добавьте весь комплект в корзину.'],
 ['atlas','Atlas Assistant','Конструктор сценария записи',3,'#acc4df','Пройдите запись в чате. Проверьте, как меняется доступность времени, и отмените запись в расписании.'],
 ['forma','Forma Coffee','Онлайн-меню кофейни',1,'#c7c69d','Соберите напиток, выберите время приготовления и скачайте чек. Повторите заказ в один клик.'],
 ['flow','Flow Lab','Оптовые заказы и обработка CSV',3,'#d7c6bd','Соберите поставку на 20 000 ₽ и скачайте заказ в Excel. На вкладке обработки можно загрузить свой CSV и удалить дубликаты.'],
 ['deploy','Deploy Console','Симулятор выпуска обновлений',2,'#858a87','Задайте нагрузку, подберите число реплик и попробуйте откат релиза. Все показатели моделируются в браузере.']
]
const groups=['Все','Сайты','Приложения','Автоматизация']
const services=[
 ['Сайты и магазины','От посадочной страницы до каталога с фильтрами, корзиной и оформлением заказа. Адаптирую интерфейс под телефон и компьютер.'],
 ['Веб-приложения','Личные кабинеты, CRM и панели управления на JavaScript и React. Настраиваю работу с API, поиск, отчёты и экспорт данных.'],
 ['Telegram-боты и автоматизация','Пишу ботов на Python для записи и приёма заявок. Связываю сервисы через API и автоматизирую обработку таблиц.'],
 ['Доработка и запуск','Исправляю вёрстку, формы и ошибки JavaScript. Настраиваю запуск приложений на VPS с Docker.']
]
const modal=$('#modal'),inside=$('#inside')
function show(html){
 inside.innerHTML=html
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
 $('.close').focus({preventScroll:true})
}
$('.close').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal)modal.close()}
function theme(){
 const root=document.documentElement
 root.dataset.mode=root.dataset.mode==='dark'?'light':'dark'
 try{localStorage.theme=root.dataset.mode}catch{}
}
$('#theme').onclick=theme
function menu(open){
 $('#nav').classList.toggle('open',open)
 $('#burger').setAttribute('aria-expanded',open)
 $('#burger').textContent=open?'×':'☰'
}
document.addEventListener('click',e=>menu(!!e.target.closest('#burger')&&!$('#nav').classList.contains('open')))
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})
function renderFilter(f){
 document.querySelectorAll('#filters button').forEach((el,i)=>el.setAttribute('aria-pressed',i===f))
 $('#grid').innerHTML=projects.filter(p=>!f||p[3]===f).map(([id,name,desc,,color])=>
 `<article class="card" data-id="${id}"><a href="${['norden','atelier08'].includes(id)?id+'/':'lab.html?project='+id}" aria-label="Открыть демо ${name}" class="shot" style="--color:${color}"><img loading="lazy" src="assets/${id}.webp?v=5" alt=""><span class="try">Открыть демо →</span></a><button class="detailsBtn" aria-label="Подробнее о проекте ${name}"><h3>${name}<b><svg class="up" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14"/></svg></b></h3><p>${desc}</p></button></article>`).join('')
}
$('#filters').innerHTML=groups.map(s=>'<button>'+s+'</button>').join('')
document.querySelectorAll('#filters button').forEach((el,i)=>el.onclick=()=>renderFilter(i))
renderFilter(0)
$('#grid').onclick=e=>{
 if(!e.target.closest('.detailsBtn'))return
 const id=e.target.closest('.card')?.dataset.id
 if(!id)return
 const [,name,desc,,,info]=projects.find(p=>p[0]===id)
 const url=['norden','atelier08'].includes(id)?id+'/':'lab.html?project='+id
 show(`<h2 id="title">${name}</h2><small>${desc} · Демопроект</small><img src="assets/${id}.webp?v=5" alt="Интерфейс ${name}"><p>${info}</p><div class="row"><a class="btn hot" href="${url}">Открыть демо <svg class="up" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14"/></svg></a><button class="btn line" id="similar">Хочу похожий проект</button></div>`)
 $('#similar').onclick=()=>brief(projects.find(p=>p[0]===id)[3],name)
}
$('#offers').innerHTML=services.map(([title,text],i)=>`<details><summary>${title}</summary><p>${text}</p><button class="link" data-talk="${i+1}">Обсудить задачу <svg class="up" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14"/></svg></button></details>`).join('')
document.querySelectorAll('[data-talk]').forEach(el=>el.onclick=()=>brief(Number(el.dataset.talk)))
let draft={kind:0,text:'',deadline:'',example:''}
function brief(kind,example=''){
 if(kind)Object.assign(draft,{kind,example})
 show(`<h2 id="title">Обсудить проект</h2><p>Соберите короткое сообщение или напишите мне сразу в Telegram.</p>
 <form><label for="type">Что нужно сделать?</label><select id="type"><option>Хочу посоветоваться</option>${services.map(s=>'<option>'+s[0]+'</option>').join('')}</select>
 <label for="task">Опишите задачу</label><textarea rows="4" id="task" required maxlength="2000" placeholder="Например, хочу принимать заказы с телефона и получать их в Excel"></textarea>
 <label for="deadline">Желаемый срок, если есть</label><input id="deadline" maxlength="80" placeholder="В течение месяца">
 <small id="example"></small><div class="row"><button class="btn hot">Подготовить сообщение →</button><a class="link" href="https://t.me/t3mlllis" target="_blank" rel="noopener">Telegram <svg class="up" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14"/></svg></a></div></form>`)
 $('#type').selectedIndex=draft.kind
 $('#task').value=draft.text
 $('#deadline').value=draft.deadline
 $('#example').textContent=draft.example?'Ориентир — '+draft.example:''
 $('form').oninput=e=>{
  draft.text=$('#task').value
  $('#task').setCustomValidity(draft.text.trim()?'':'Опишите задачу')
  draft.deadline=$('#deadline').value
  if(e.target.id==='type'){draft.kind=e.target.selectedIndex;draft.example='';$('#example').textContent=''}
 }
 $('form').onsubmit=e=>{
  e.preventDefault()
  const msg=['Артём, здравствуйте!',draft.kind?services[draft.kind-1][0]:'Хочу обсудить проект.',draft.example?'Понравился проект '+draft.example+'.':'',draft.text.trim(),draft.deadline.trim()?'Желаемый срок — '+draft.deadline.trim():'','Подскажите, сколько это будет стоить и когда сможете взяться?'].filter(Boolean).join('\n')
  show(`<h2 id="title">Заявка готова</h2><p>Откройте чат с @t3mlllis и проверьте текст перед отправкой. Если черновик не появился, скопируйте сообщение вручную.</p><textarea id="result" aria-label="Текст сообщения" rows="8" readonly></textarea><div class="row"><button id="copy" class="btn line">Скопировать</button><a id="sendTG" class="btn hot" href="https://t.me/t3mlllis" target="_blank" rel="noopener">Открыть Telegram <svg class="up" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14"/></svg></a><button class="link" id="edit">Изменить</button></div><small role="status" id="state"></small>`)
  $('#result').value=msg
  $('#sendTG').href+='?text='+encodeURIComponent(msg)
  $('#edit').onclick=()=>brief()
  $('#copy').onclick=async()=>{
   const state=$('#state')
   $('#result').select()
   try{await navigator.clipboard.writeText(msg);state.textContent='Скопировано. Вставьте текст в чат Telegram.'}catch{state.textContent='Текст выделен. Скопируйте его вручную.'}
  }
 }
}
$('#computer').onclick=()=>{
 show(`<h2 id="title">Терминал t3.</h2><div id="console"><div id="screen" aria-live="polite"></div><div id="keys"></div></div>`)
 const screen=$('#screen')
 function say(msg){screen.textContent='artem@t3 ~ $ '+msg}
 say('hello\nПривет! Выбери команду ниже.\nМожно открыть случайный проект или сменить тему.')
 const commands={skills:()=>say('skills\nИнтерфейсы → HTML, CSS, JS, React\nАвтоматизация → Python, API\nЗапуск → Linux, Docker, Git'),random:()=>{const cards=document.querySelectorAll('.card');cards[Math.floor(Math.random()*cards.length)].click()},theme:()=>{theme();say('theme\nТема изменена ☺')},contact:()=>brief()}
 for(const [cmd,run] of Object.entries(commands)){
  const key=document.createElement('button');key.textContent=cmd;key.onclick=run;$('#keys').append(key)
 }
}
