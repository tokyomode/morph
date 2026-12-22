'use strict';
const KEY='skin.v1',PKEY='skin.photos',$=s=>document.querySelector(s);
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch{return d}};
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const date=s=>new Date(s+'T12:00'),today=()=>iso(new Date()),add=(s,n)=>{const d=date(s);d.setDate(d.getDate()+n);return iso(d)};
const diff=(a,b)=>Math.round((date(a)-date(b))/864e5);
const fmt=(s,o={day:'numeric',month:'long'})=>date(s).toLocaleDateString('ru-RU',o);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const P=(id,name,kind,am,pm,vol,unit,dose,purpose,how)=>({id,name,kind,am,pm,vol,unit,dose,purpose,how,off:0,since:''});
const DEF=()=>({start:'',plan:[8,11,15,17,19,21,22,24,26,28],every:null,ov:{},pauses:[],done:{},notes:{},rem:{am:'08:00',pm:'22:00',on:true},
products:[P('wash','CeraVe Hydrating Cream-to-Foam Cleanser','wash',1,1,236,'мл',1.5,'Умывание','Вспенить на влажной коже, смыть тёплой водой.'),
P('az','Азелик 15%','treat',0,1,15,'г',.5,'Азелаиновая кислота','Тонким слоем на чистую сухую кожу вечером.'),
P('moist','CeraVe Moisturising Lotion','moist',1,1,236,'мл',1,'Увлажнение','Нанести на лицо после умывания.'),
P('spf','CeraVe SPF 50','spf',1,0,52,'мл',1.2,'Защита от солнца','Последним шагом утром, обновлять на солнце.')]});
let S=Object.assign(DEF(),load(KEY,{})),ph=load(PKEY,{}),tab='today',month=today().slice(0,7),seen=today(),cmp=[];
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));localStorage.setItem(PKEY,JSON.stringify(ph));return true}catch{alert('Память заполнена: сделайте экспорт и удалите часть фото.');return false}}
const num=d=>S.start?diff(d,S.start)+1:0;
const paused=d=>S.pauses.some(p=>d>=p.from&&(!p.to||d<p.to));
function planned(d){const n=num(d);if(n<1||paused(d))return false;if(d in S.ov)return S.ov[d];if(n<=28)return S.plan.includes(n);return !!S.every&&n>=S.every.from&&(n-S.every.from)%S.every.n==0}
const isAz=d=>planned(d)||!!S.done[d]?.pm_az;
const ORDER={wash:0,treat:1,moist:2,other:3,spf:4};
const steps=(d,slot)=>S.products.filter(p=>p[slot]&&(!p.added||d>=p.added)&&(!p.end||d<p.end)&&(p.kind!='treat'||isAz(d))).sort((a,b)=>ORDER[a.kind]-ORDER[b.kind]).map(p=>({p,k:slot+'_'+p.id}));
function stat(d){const a=[...steps(d,'am'),...steps(d,'pm')],n=a.filter(x=>S.done[d]?.[x.k]).length;return{n,t:a.length,full:a.length>0&&n==a.length}}
function range(){const a=[];if(S.start)for(let d=S.start;d<=today();d=add(d,1))a.push(d);return a}
function streak(){let d=today(),n=0;if(!stat(d).full)d=add(d,-1);while(num(d)>0&&stat(d).full){n++;d=add(d,-1)}return n}
const IC={check:'<path d="M20 6 9 17l-5-5"/>',today:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5"/>',cal:'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',prod:'<path d="M9 2h6v4H9zM7 10a4 4 0 0 1 2-4h6a4 4 0 0 1 2 4v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2z"/>',prog:'<path d="M3 3v18h18M7 16v-4M12 16V8M17 16v-7"/>',set:'<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'};
const ic=n=>`<svg viewBox="0 0 24 24">${IC[n]}</svg>`;
const btn=(a,t,v='')=>`<button data-a="${a}" data-v="${v}">${t}</button>`;
function list(d,slot){return steps(d,slot).map(({p,k},i)=>{const on=S.done[d]?.[k];return`<button class="step ${on?'on':''}" data-a="tick" data-v="${d}|${k}" ${d>today()?'disabled':''} aria-pressed="${!!on}"><span class="ck">${ic('check')}</span><span><b>${i+1}. ${esc(p.purpose)}</b><br><small>${esc(p.name)}</small></span></button>`}).join('')}
const V={
today(){const d=today(),s=stat(d),n=num(d),h=new Date().toTimeString().slice(0,5);
const due=S.rem.on&&['am','pm'].filter(x=>h>=S.rem[x]&&steps(d,x).some(y=>!S.done[d]?.[y.k]));
return`<div class="row"><div><small>${fmt(d,{weekday:'long',day:'numeric',month:'long'})}</small><h1>${n>0?'День '+n:'До старта '+(1-n)+' дн.'}</h1></div><button data-a="settings" aria-label="Настройки">${ic('set')}</button></div>
<div class="m">Дней полного ухода: ${range().filter(x=>stat(x).full).length} · сегодня ${s.n} из ${s.t}</div><div class="bar"><i style="width:${s.t?s.n/s.t*100:0}%"></i></div>
${due&&due.length?`<div class="card">Пора: ${due.map(x=>x=='am'?'утренний':'вечерний').join(' и ')} уход.</div>`:''}
${isAz(d)?'<div class="card"><b>Сегодня вечером необходимо нанести Азелик</b><div class="acts">'+btn('skip','Пропустить',d)+btn('pause','Раздражение: пауза')+'</div></div>':''}
${paused(d)?'<div class="card">Азелик на паузе<div class="acts">'+btn('pause','Возобновить')+'</div></div>':''}
${n>28&&!S.every?'<div class="card">28 дней пройдены. Пока только базовый уход.<div class="acts">'+btn('sched','Подтвердить расписание')+'</div></div>':''}
<div class="card"><h2>Утренний уход</h2>${list(d,'am')}</div><div class="card"><h2>Вечерний уход</h2>${list(d,'pm')}</div>`},
cal(){const f=month+'-01',w=(date(f).getDay()+6)%7,len=new Date(+month.slice(0,4),+month.slice(5),0).getDate();let c='<span></span>'.repeat(w);
for(let i=0;i<len;i++){const d=add(f,i),s=stat(d),az=isAz(d),past=num(d)>0&&d<today();
c+=`<button data-a="day" data-v="${d}" class="${az?'az':''} ${num(d)>0&&s.full?'full':s.n?'part':past?'miss':''} ${d==today()?'now':''}">${i+1}<span>${num(d)<1?'':s.full?'✓':az?'◆':'•'}</span></button>`}
return`<h1>Календарь</h1><div class="card"><div class="row">${btn('mon','‹',-1)}<b>${fmt(f,{month:'long',year:'numeric'})}</b>${btn('mon','›',1)}</div>
<div class="cal">${'Пн Вт Ср Чт Пт Сб Вс'.split(' ').map(x=>`<small>${x}</small>`).join('')}${c}</div></div>
<p class="m" style="margin-top:12px">• базовый уход, ◆ с Азеликом (светлее), ✓ выполнено, пунктир: частично, контур без фона: пропущено, белая рамка: сегодня.</p>`},
prod(){return`<h1>Средства</h1>${S.products.filter(p=>!p.end).map(p=>{const used=Object.values(S.done).reduce((a,o)=>a+Object.keys(o).filter(k=>k.slice(3)==p.id).length,0),left=Math.max(0,p.vol-(used-p.off)*p.dose);
return`<div class="card"><div class="row">${ph['p_'+p.id]?`<img src="${ph['p_'+p.id]}" width="56" alt="">`:''}<div class="grow"><b>${esc(p.name)}</b><br><small>${esc(p.purpose)} · ${p.vol} ${p.unit}</small></div></div>
<p class="m">${esc(p.how)}<br>Начато: ${p.since||S.start?fmt(p.since||S.start):'—'} · расход ${p.dose} ${p.unit}<br>Остаток ≈ ${+left.toFixed(1)} ${p.unit}</p><div class="bar"><i style="width:${Math.min(100,left/p.vol*100)}%"></i></div>
<div class="acts">${btn('buy','Новая упаковка',p.id)}${btn('edit','Изменить',p.id)}</div></div>`}).join('')}<div class="acts">${btn('edit','Добавить средство')}</div>`},
prog(){const r=range(),st=r.map(stat),n=st.reduce((a,s)=>a+s.n,0),t=st.reduce((a,s)=>a+s.t,0),days=Object.keys(ph).filter(k=>k[0]!='p').sort();
if(!days.includes(cmp[0]))cmp[0]=days[0];if(!days.includes(cmp[1]))cmp[1]=days.at(-1);
return`<h1>Прогресс</h1><div class="card">${[['Всего дней ухода',st.filter(s=>s.n).length],['Выполнено процедур',n],['Расписание выполнено',(t?Math.round(n/t*100):0)+'%'],['Текущая серия',streak()],['Применений Азелика',Object.values(S.done).filter(o=>o.pm_az).length]].map(x=>`<div class="row"><span class="m">${x[0]}</span><b>${x[1]}</b></div>`).join('')}</div>
<div class="card"><h2>Фотодневник</h2><label class="btn full">Добавить фото за сегодня<input type="file" accept="image/*" data-c="photo" data-v="${today()}" hidden></label>
${days.length?`<div class="two">${[0,1].map(i=>`<div><select class="full" data-c="cmp" data-v="${i}">${days.map(d=>`<option value="${d}" ${cmp[i]==d?'selected':''}>${fmt(d)}</option>`).join('')}</select><img src="${ph[cmp[i]]}" alt="Фото ${fmt(cmp[i])}">${btn('delph','Удалить',cmp[i])}</div>`).join('')}</div>`:'<p class="m">Фото остаются только на этом устройстве.</p>'}</div>
<div class="card"><h2>Наблюдения</h2>${btn('day','Записать за сегодня',today())}${Object.keys(S.notes).sort().reverse().slice(0,14).map(d=>{const o=S.notes[d];return`<p class="m">${fmt(d)}: ${OBS.filter(x=>o[x[0]]).map(x=>x[1]+' '+LV[o[x[0]]]).join(', ')} ${esc(o.text)}</p>`}).join('')}</div>`}};
const OBS=[['inf','Воспаления'],['red','Покраснения'],['dry','Сухость'],['irr','Раздражение'],['gen','Общее состояние']],LV=['—','слабо','умеренно','сильно'],GEN=['—','хорошее','среднее','плохое'];
function render(){$('#app').innerHTML=V[tab]();$('#nav').innerHTML=[['today','Сегодня'],['cal','Календарь'],['prod','Средства'],['prog','Прогресс']].map(([k,t])=>`<button data-a="tab" data-v="${k}" class="${tab==k?'sel':''}">${ic(k)}<br>${t}</button>`).join('')}
let view=null;const dlg=$('#dlg');
function sheet(fn){view=fn;const y=dlg.scrollTop;dlg.innerHTML=fn()+`<div class="acts">${btn('close','Закрыть')}</div>`;if(!dlg.open)dlg.showModal();dlg.scrollTop=y}
function day(d){return()=>{const o=S.notes[d]||{};return`<h2>${fmt(d)} ${num(d)>0?'· день '+num(d):''}</h2><h2>Утро</h2>${list(d,'am')}<h2>Вечер</h2>${list(d,'pm')}
<div class="acts">${num(d)>0&&!paused(d)?btn(planned(d)?'skip':'addaz',planned(d)?'Пропустить Азелик':'Добавить Азелик',d):''}</div>
${d<=today()?OBS.map(([k,t])=>`<label>${t}<select data-c="obs" data-v="${d}|${k}">${(k=='gen'?GEN:LV).map((x,i)=>`<option value="${i}" ${o[k]==i?'selected':''}>${x}</option>`).join('')}</select></label>`).join('')+`<textarea data-c="obs" data-v="${d}|text" placeholder="Заметка">${esc(o.text)}</textarea>`:''}`}}
const sched=()=>`<h2>Расписание</h2><label>Начало курса<input type="date" data-c="start" value="${S.start}"></label>
<p class="m">Дни с Азеликом (1–28), через запятую</p><input class="full" data-c="plan" value="${S.plan.join(', ')}">
<label>После 28-го дня<select data-c="every">${[[0,'только базовый'],[2,'через день'],[3,'раз в 3 дня'],[4,'раз в 4 дня'],[7,'раз в неделю']].map(([n,t])=>`<option value="${n}" ${(S.every?.n||0)==n?'selected':''}>${t}</option>`).join('')}</select></label>
<p class="m">Частота сама не растёт. Это личный план введения средства, а не медицинское назначение.</p><div class="acts">${btn('pause',paused(today())?'Возобновить Азелик':'Пауза Азелика')}</div>`;
const settings=()=>`<h2>Настройки</h2><label>Утро<input type="time" data-c="am" value="${S.rem.am}"></label><label>Вечер<input type="time" data-c="pm" value="${S.rem.pm}"></label><label>Напоминания<input type="checkbox" data-c="on" ${S.rem.on?'checked':''}></label>
<p class="m">Внутри приложения напоминание видно, только пока оно открыто. Фоновый push на iOS требует сервера, его тут нет. Для уведомлений экспортируйте 90 дней в Календарь, после изменений экспортируйте заново (старые события удалите).</p>
<div class="acts">${btn('ics','В календарь iPhone')}${btn('sched','Расписание')}${btn('prods','Средства')}${btn('export','Экспорт данных')}<label class="btn">Импорт<input type="file" accept=".json" data-c="import" hidden></label>${btn('install','Установить на экран')}${btn('reset','Сбросить прогресс')}</div>`;
function editor(id){const p=S.products.find(x=>x.id==id)||P('n'+Date.now(),'','other',1,0,100,'мл',1,'','');return()=>`<form id="pf" data-id="${p.id}">${[['name','Название'],['purpose','Назначение'],['how','Инструкция'],['vol','Объём'],['unit','Единица'],['dose','Расход за раз'],['since','Начато']].map(([k,t])=>`<label>${t}<input name="${k}" value="${esc(p[k])}" ${k=='since'?'type="date"':k=='vol'||k=='dose'?'type="number" step="any" min="0.01" required':k=='name'?'required':''}></label>`).join('')}
<label>Шаг<select name="kind">${[['wash','умывание'],['treat','Азелик (по расписанию)'],['moist','увлажнение'],['spf','SPF'],['other','другое']].map(([k,t])=>`<option value="${k}" ${p.kind==k?'selected':''}>${t}</option>`).join('')}</select></label>
<label>Утром<input type="checkbox" name="am" ${p.am?'checked':''}></label><label>Вечером<input type="checkbox" name="pm" ${p.pm?'checked':''}></label><label>Фото<input type="file" accept="image/*" data-c="photo" data-v="p_${p.id}"></label>
<div class="acts"><button>Сохранить</button>${S.products.some(x=>x.id==id)?btn('delp','Убрать',id):''}</div></form>`}
async function file(name,text,type){const f=new File([text],name,{type});if(navigator.canShare?.({files:[f]}))try{await navigator.share({files:[f]});return}catch(e){if(e.name=='AbortError')return}
const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=name;a.click()}
function ics(){if(!S.rem.on)return alert('Напоминания выключены.');const out=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//skin//ru'],stamp=new Date().toISOString().replace(/[-:]|\.\d+/g,'');
for(let i=0;i<90;i++){const d=add(today(),i);if(num(d)<1)continue;for(const s of['am','pm']){const t=d.replaceAll('-','')+'T'+S.rem[s].replace(':','')+'00';
out.push('BEGIN:VEVENT',`UID:${d}-${s}@skin`,'DTSTAMP:'+stamp,'DTSTART:'+t,'DURATION:PT10M','SUMMARY:'+(s=='am'?'Утренний уход':'Вечерний уход'+(planned(d)?' + нанести Азелик':'')),'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Уход за кожей','TRIGGER:PT0M','END:VALARM','END:VEVENT')}}
out.push('END:VCALENDAR');file('morph.ics',out.join('\r\n'),'text/calendar')}
function freeze(){for(const d of range())if(d<today())S.ov[d]=planned(d)}
const A={tab:v=>{tab=v;scrollTo(0,0)},mon:v=>{const d=date(month+'-01');d.setMonth(d.getMonth()+ +v);month=iso(d).slice(0,7)},
tick:v=>{const[d,k]=v.split('|'),o=S.done[d]||={};o[k]?delete o[k]:o[k]=1},
skip:d=>{S.ov[d]=false;delete S.done[d]?.pm_az},addaz:d=>{S.ov[d]=true},
pause:()=>{const t=today();if(paused(t))S.pauses.forEach(p=>{if(!p.to||p.to>t)p.to=t});else S.pauses.push({from:t})},
day:d=>sheet(day(d)),settings:()=>sheet(settings),sched:()=>sheet(sched),edit:id=>sheet(editor(id)),close:()=>dlg.close(),prods:()=>{dlg.close();tab='prod'},
buy:id=>{if(!confirm('Отметить новую упаковку?'))return;const p=S.products.find(x=>x.id==id);p.off=Object.values(S.done).reduce((a,o)=>a+Object.keys(o).filter(k=>k.slice(3)==id).length,0);p.since=today()},
delp:id=>{if(!confirm('Убрать средство из ухода?'))return;S.products.find(x=>x.id==id).end=today();dlg.close()},
delph:d=>{if(confirm('Удалить фото?'))delete ph[d]},
ics,export:()=>file(`morph-${today()}.json`,JSON.stringify({S,ph}),'application/json'),
install:()=>alert('Safari → «Поделиться» → «На экран Домой».'),
reset:()=>{if(!confirm('Удалить отметки, наблюдения и фото?'))return;S.done={};S.notes={};S.ov={};S.pauses=[];S.every=null;S.start='';S.products.forEach(p=>p.off=0);ph=Object.fromEntries(Object.entries(ph).filter(([k])=>k[0]=='p'));dlg.close();setTimeout(first)}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;e.preventDefault();view=dlg.open?view:null;A[b.dataset.a](b.dataset.v);save();render();if(dlg.open&&view)sheet(view)});
document.addEventListener('change',e=>{const el=e.target,c=el.dataset.c,v=el.value;if(!c)return;
if(c=='photo'){const f=el.files[0];if(!f)return;const i=new Image();i.onload=()=>{const k=Math.min(1,(el.dataset.v[0]=='p'?300:800)/Math.max(i.width,i.height)),cv=document.createElement('canvas');cv.width=i.width*k;cv.height=i.height*k;cv.getContext('2d').drawImage(i,0,0,cv.width,cv.height);const old=ph[el.dataset.v];ph[el.dataset.v]=cv.toDataURL('image/jpeg',.72);if(!save())old?ph[el.dataset.v]=old:delete ph[el.dataset.v];URL.revokeObjectURL(i.src);render()};i.src=URL.createObjectURL(f);return}
if(c=='import'){el.files[0].text().then(t=>{const j=JSON.parse(t);if(!j.S?.products||!j.S.done)throw 0;if(!confirm('Заменить текущие данные?'))return;S=Object.assign(DEF(),j.S);ph=j.ph||{};save();dlg.close();render()}).catch(()=>alert('Это не файл экспорта MORPH.'));return}
if(c=='cmp')cmp[el.dataset.v]=v;
if(c=='am'||c=='pm')S.rem[c]=v||S.rem[c];if(c=='on')S.rem.on=el.checked;
if(c=='start'&&v)S.start=v;
if(c=='plan'){freeze();S.plan=[...new Set(v.split(/\D+/).map(Number).filter(n=>n>0&&n<=28))].sort((a,b)=>a-b)}
if(c=='every'){freeze();S.every=+v?{n:+v,from:Math.max(29,num(today()))}:null}
if(c=='obs'){const[d,k]=el.dataset.v.split('|');(S.notes[d]||={})[k]=k=='text'?v:+v}
save();render()});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target;if(f.id=='first'){S.start=f.start.value}else{const id=f.dataset.id;let p=S.products.find(x=>x.id==id);if(!p){p=P(id);p.added=today();S.products.push(p)}
for(const k of['name','purpose','how','unit','since','kind'])p[k]=f[k].value;p.vol=+f.vol.value;p.dose=+f.dose.value;p.am=+f.am.checked;p.pm=+f.pm.checked}save();dlg.close();render()});
function first(){view=null;dlg.innerHTML=`<form id="first"><h2>Дата начала ухода</h2><input class="full" type="date" name="start" value="${today()}" required><div class="acts"><button class="full">Начать</button></div></form>`;dlg.showModal()}
dlg.addEventListener('cancel',e=>{if(!S.start)e.preventDefault()});
const tick=()=>{const t=today();if(t!=seen){seen=t;month=t.slice(0,7);if(dlg.open&&S.start)dlg.close();render()}else if(tab=='today'&&!dlg.open)render()};
setInterval(tick,30000);document.addEventListener('visibilitychange',()=>document.hidden||tick());
render();if(!S.start)first();
navigator.serviceWorker?.register('service-worker.js');navigator.storage?.persist?.();
