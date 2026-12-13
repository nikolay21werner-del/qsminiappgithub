(()=>{
"use strict";
const signs=["Овен","Телец","Близнецы","Рак","Лев","Дева","Весы","Скорпион","Стрелец","Козерог","Водолей","Рыбы"];
const symbols=["♈","♉","♊","♋","♌","♍","♎","♏","♐","♑","♒","♓"];
const themes=[
 "выбрать одну задачу и сделать первый шаг","заметить, что даёт ощущение устойчивости","уточнить то, о чём давно не спросили",
 "найти время на спокойный разговор","показать близким то, чем хочется поделиться","упростить один запутанный план",
 "найти решение, в котором обе стороны услышаны","назвать то, что вам по-настоящему важно","попробовать новый подход вместо привычного",
 "расставить приоритеты, не пытаясь успеть всё","проверить необычную идею на простом примере","оставить немного времени без ожиданий"];
const cities={
  moscow:["Москва","Europe/Moscow",55.7558,37.6176],
  petersburg:["Санкт-Петербург","Europe/Moscow",59.9343,30.3351],
  novosib:["Новосибирск","Asia/Novosibirsk",55.0302,82.9204],
  kras:["Красноярск","Asia/Krasnoyarsk",56.0106,92.8526],
  borzya:["Борзя","Asia/Chita",50.3833,116.5167],
  magadan:["Магадан","Asia/Magadan",59.5610,150.8301],
  ekat:["Екатеринбург","Asia/Yekaterinburg",56.8389,60.6057],
  kazan:["Казань","Europe/Moscow",55.7961,49.1064],
  vladi:["Владивосток","Asia/Vladivostok",43.1155,131.8855],
  irkutsk:["Иркутск","Asia/Irkutsk",52.2869,104.3050]
};
const q=id=>document.getElementById(id);
const e=(tag,text="",cls="")=>{const el=document.createElement(tag);el.className=cls;el.textContent=text;return el};
const b=(text,on,cls="px-btn")=>{const a=e("button",text,cls);a.type="button";a.addEventListener("click",on);return a};
const note=txt=>e("p",txt,"px-muted");
const live=()=>{const p=note("");p.setAttribute("role","status");return p};
const rad=Math.PI/180,norm=x=>(x%360+360)%360,sign=x=>Math.floor(norm(x)/30);
const fmt=x=>symbols[sign(x)]+" "+signs[sign(x)]+" · "+(Math.floor((norm(x)%30)*10)/10).toFixed(1)+"°";
let root,key,loading,screen,stamp=0;
const read=(tag,d)=>{try{return JSON.parse(localStorage.getItem(key+tag)||"null")??d}catch{return d}};
const write=(tag,val)=>{try{localStorage.setItem(key+tag,JSON.stringify(val));return true}catch{return false}};
function astro(){
 if(window.Astronomy)return Promise.resolve(window.Astronomy);
 if(!loading)loading=new Promise((ok,no)=>{
  const s=e("script");s.src="./assets/astro/astronomy-2.1.19.min.js";s.onload=()=>window.Astronomy?ok(window.Astronomy):no(Error("Модуль расчёта не загрузился."));
  s.onerror=()=>no(Error("Модуль расчёта не загрузился."));document.head.append(s);
 }).catch(err=>{loading=null;throw err});
 return loading;
}
function dateInCity(d,city){
 if(!Object.hasOwn(cities,city)||!/^\d{4}-\d{2}-\d{2}$/.test(d.date)||!/^\d{2}:\d{2}$/.test(d.time))throw Error("Укажи дату, время и город рождения.");
 const [y,m,day,h,min]=d.date.split("-").concat(d.time.split(":")).map(Number);
 if(y<1900||y>new Date().getFullYear()||h>23||min>59)throw Error("Укажи дату рождения с 1900 года и корректное время.");
 const target=Date.UTC(y,m-1,day,h,min), check=new Date(target);
 if(check.getUTCDate()!==day||check.getUTCMonth()!==m-1)throw Error("Проверь дату рождения.");
 const f=new Intl.DateTimeFormat("en-GB",{timeZone:cities[city][1],year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
 const local=t=>{const x=Object.fromEntries(f.formatToParts(t).map(p=>[p.type,+p.value]));return Date.UTC(x.year,x.month-1,x.day,x.hour,x.minute)};
 const offsets=new Set([-2,-1,0,1,2].map(n=>{const t=target+n*864e5;return local(t)-t}));
 const candidates=[...offsets].map(o=>target-o).filter(t=>local(t)===target);
 if(candidates.length!==1)throw Error("Это время неоднозначно из-за перевода часов. Выбери другое точное время.");
 if(candidates[0]>Date.now())throw Error("Дата рождения не может быть в будущем.");
 return new Date(candidates[0]);
}
function calc(A,d){
 const t=dateInCity(d,d.city), c=cities[d.city], lat=c[2]*rad, the=(A.SiderealTime(t)*15+c[3])*rad, eps=23.4393*rad;
 const asc=norm(Math.atan2(-Math.cos(the),Math.sin(the)*Math.cos(eps)+Math.tan(lat)*Math.sin(eps))/rad+180);
 const positions={"Солнце":A.SunPosition(t).elon,"Луна":A.EclipticGeoMoon(t).lon};
 for(const [ru,id] of [["Меркурий","Mercury"],["Венера","Venus"],["Марс","Mars"],["Юпитер","Jupiter"],["Сатурн","Saturn"]])positions[ru]=A.Ecliptic(A.GeoVector(A.Body[id],t,true)).elon;
 return {positions,asc};
}
function item(label,value){const row=e("div","","px-astro-row");row.append(e("span",label),e("b",value));return row}
function card(title,detail,on){
 const t=b("",on,"px-card");const box=e("span");box.append(e("strong",title),e("small",detail));t.append(e("span","✦","px-symbol"),box,e("span","›","px-chevron"));return t;
}
function field(name,input){const l=e("label",name);l.append(input);return l}
function fillForm(form,d={}){
 const date=e("input","","nx-input"),time=e("input","","nx-input"),city=e("select","","nx-input");
 date.type="date";date.min="1900-01-01";date.max=new Date().toISOString().slice(0,10);date.required=true;date.value=d.date||"";
 time.type="time";time.required=true;time.value=d.time||"";
 const o=e("option","Выбрать город");o.value="";city.append(o);city.required=true;
 for(const [id,data] of Object.entries(cities)){const o=e("option",data[0]);o.value=id;city.append(o)}
 city.value=Object.hasOwn(cities,d.city)?d.city:"";
 form.append(field("Дата рождения",date),field("Местное время рождения",time),field("Город рождения",city));
 return ()=>({date:date.value,time:time.value,city:city.value});
}
const headings={home:"Астрология",natal:"Натальная карта",pair:"Совместимость",horoscope:"Гороскоп",question:"Вопрос звёздам",profile:"Данные рождения",history:"Мои разборы"};
function prep(kind){
 screen=kind;stamp++;
 q("view-px-astro").querySelector("h2").textContent=headings[kind];
 const ui=e("div","","px-astro-card");
 if(kind==="home"){root.replaceChildren(ui);return ui}
 root.replaceChildren(b("‹ Все разборы",()=>open("home")),ui);return ui;
}
function saved(label,summary){
 const msg=live(), control=b("Сохранить в мои разборы",()=>{
  const old=read("log",[]).filter(a=>a&&typeof a.text==="string").slice(0,11);
  const ok=write("log",[{title:label,text:summary,at:new Date().toLocaleDateString("ru-RU")},...old]);
  msg.textContent=ok?"Сохранено только на этом устройстве.":"Не удалось сохранить.";control.disabled=ok;
 },"px-gold");return [control,msg];
}
function chart(kind,ui){
 const self=read("profile",{}), f=e("form"), result=e("div","","px-result"), msg=live();
 const a=fillForm(f,self);
 let other;
 if(kind==="pair"){f.append(e("h3","Второй человек"));other=fillForm(f)}
 const submit=e("button",kind==="pair"?"Сравнить карты":"Рассчитать карту","px-gold");submit.type="submit";
 f.append(submit,msg);ui.append(f,result);
 f.addEventListener("submit",async ev=>{
  ev.preventDefault();const token=++stamp, first=a(), second=other?.();
  submit.disabled=true;msg.textContent="Рассчитываем на устройстве…";result.replaceChildren();
  try{
   const A=await astro(), x=calc(A,first);
   if(token!==stamp)return;
   if(second){
    const y=calc(A,second), rows=[];
    for(const body of ["Солнце","Луна","Венера","Марс"]){const delta=norm(x.positions[body]-y.positions[body]);rows.push(item(body,fmt(x.positions[body])+" / "+fmt(y.positions[body])));if(body==="Венера")rows.push(item("Угол между Венерами",Math.min(delta,360-delta).toFixed(1)+"°"));}
    result.append(e("h3","Две карты рядом"),...rows,note("Это сравнение положений планет, а не оценка отношений."),...saved("Совместимость",rows.map(r=>[...r.children].map(c=>c.textContent).join(": ")).join("\n")));
   }else{
    const positions={...x.positions,"Асцендент (прибл.)":x.asc,"VII дом (целые знаки)":norm(30*(sign(x.asc)+6))};
    const rows=Object.entries(positions).map(([k,v])=>item(k,k.startsWith("VII")?signs[sign(v)]:fmt(v)));
    result.append(e("h3","Положения на момент рождения"),...rows,note("Тропический зодиак. Асцендент рассчитан по координатам центра города; дома по целым знакам."),...saved("Натальная карта",rows.map(r=>[...r.children].map(c=>c.textContent).join(": ")).join("\n")));
   }
   msg.textContent="Готово. Данные не отправлялись.";
  }catch(err){msg.textContent=err.message}finally{submit.disabled=false}
 });
}
function open(kind){
 if(!root||!Object.hasOwn(headings,kind))return;const ui=prep(kind);
 if(kind==="home"){
  const top=e("div","","px-astro-cover");top.append(e("span","☾","px-symbol"),e("h3","Время и место рождения"),note("Рассчитай карту или сравни положения планет у двух людей."));
  ui.append(top,card("Мой профиль",read("profile",null)?"Данные сохранены на устройстве":"Добавь дату, время и место",()=>open("profile")),
  card("Мои разборы","Сохранённые результаты",()=>open("history")),e("h3","Разборы"),
  card("Натальная карта","Положения планет, асцендент и VII дом",()=>open("natal")),card("Совместимость","Сравнить две карты",()=>open("pair")),
  card("Гороскоп","День, неделя или месяц",()=>open("horoscope")),card("Вопрос звёздам","Подготовить вопрос по своей карте",()=>open("question")),
  note("Астрология не научный прогноз. Расчёты и вводимые данные остаются на устройстве."));return;
 }
 if(kind==="natal"||kind==="pair"){chart(kind,ui);return}
 if(kind==="profile"){
  const f=e("form"),get=fillForm(f,read("profile",{})),msg=live(),save=e("button","Сохранить профиль","px-gold");save.type="submit";
  f.append(save,b("Удалить данные профиля",()=>{if(write("profile",null))open("profile");else msg.textContent="Не удалось изменить профиль."}),msg);
  f.addEventListener("submit",ev=>{ev.preventDefault();try{const d=get();dateInCity(d,d.city);msg.textContent=write("profile",d)?"Данные сохранены на этом устройстве.":"Не удалось сохранить профиль."}catch(err){msg.textContent=err.message}});
  ui.append(note("Сохранение необязательно. Список городов пока ограничен."),f);return;
 }
 if(kind==="history"){
  const history=read("log",[]);
  if(!history.length)ui.append(note("Здесь появятся карты и сравнения, которые ты сохранишь вручную."));
  history.forEach(h=>{const g=e("details");g.append(e("summary",h.title+" · "+h.at),...h.text.split("\n").map(t=>note(t)));ui.append(g)});
  if(history.length)ui.append(b("Очистить мои разборы",()=>{
   const confirm=e("div");confirm.append(note("Удалить все сохранённые разборы с этого устройства?"),b("Удалить",()=>{if(write("log",[]))open("history");else confirm.append(note("Не удалось удалить разборы."))}),b("Отмена",()=>confirm.remove()));ui.append(confirm)
  }));
  return;
 }
 if(kind==="horoscope"){
  const groups=e("div","","px-chips"),periods=e("div","","px-chips"),result=live();let s=0,p=0;
  const show=()=>{result.textContent=["Сегодня","На этой неделе","В этом месяце"][p]+" попробуй "+themes[s]+". Это повод для размышления, не предсказание."};
  function chips(host,names,on){names.forEach((v,i)=>{const a=b(v,()=>{[...host.children].forEach(x=>x.setAttribute("aria-pressed",String(x===a)));on(i);show()},"px-chip");a.setAttribute("aria-pressed",String(i===0));host.append(a)})}
  chips(groups,signs.map((s,i)=>symbols[i]+" "+s),i=>s=i);chips(periods,["День","Неделя","Месяц"],i=>p=i);ui.append(groups,periods,result);show();return;
 }
 if(kind==="question"){
  const d=read("profile",null);
  if(!d){ui.append(note("Сначала заполни данные рождения. В чат уйдут только позиции карты, если ты сам отправишь вопрос."),b("Заполнить профиль",()=>open("profile")));return}
  const inp=e("textarea","","nx-input");inp.maxLength=220;inp.placeholder="Например: что обсудить с партнёром?";const msg=live();
  const go=b("Подготовить вопрос для ИИ-чата",async()=>{
   if(!inp.value.trim()){msg.textContent="Напиши свой вопрос.";return}
   const token=++stamp;go.disabled=true;
   try{
    const {positions,asc}=calc(await astro(),d);
    if(token===stamp&&screen==="question")window.NexusUI.openChat("Как развлекательная астрология, без предсказаний. Карта: Солнце "+signs[sign(positions["Солнце"])]+", Луна "+signs[sign(positions["Луна"])]+", асцендент "+signs[sign(asc)]+". Вопрос: "+inp.value.trim());
   }catch(err){msg.textContent=err.message}finally{go.disabled=false}
  },"px-gold");ui.append(field("Твой вопрос",inp),note("Откроется черновик. Для ответа потребуется доступ к ИИ-чату; автоматически ничего не отправится."),go,msg);
 }
}
window.addEventListener("monteir:aurora-ready",()=>{
 const uid=window.Telegram?.WebApp?.initDataUnsafe?.user?.id;
 if(!Number.isSafeInteger(uid))return;root=q("px-astro-ui");if(!root)return;
 key="monteir-astrology-v1-"+uid;window.MonteirAstro=Object.freeze({open});open("home");
 window.addEventListener("nexus:route",ev=>{if(ev.detail!=="px-astro")stamp++;else open("home")});
},{once:true});
})();
