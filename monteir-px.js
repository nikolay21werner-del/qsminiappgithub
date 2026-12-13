(()=>{
"use strict";
const q=id=>document.getElementById(id);
const n=(tag,text="",cls="")=>{const x=document.createElement(tag);x.className=cls;x.textContent=text;return x};
const go=id=>window.NexusUI.screen(id);
function glyph(id){
 const ns="http://www.w3.org/2000/svg",s=document.createElementNS(ns,"svg"),u=document.createElementNS(ns,"use");s.setAttribute("class","nx-icon");s.setAttribute("aria-hidden","true");u.setAttribute("href","#i-"+id);s.append(u);return s;
}
function button(title,fn,cls="px-btn"){const x=n("button",title,cls);x.type="button";x.addEventListener("click",fn);return x}
const presets=()=>window.MonteirPresets;
function card(title,detail,icon,fn){
 const b=button("",fn,"px-card");const bubble=n("span","","px-symbol");bubble.append(glyph(icon));const copy=n("span");copy.append(n("strong",title),n("small",detail));b.append(bubble,copy,n("span","›","px-chevron"));return b;
}
const sections=[["Главная","studio","home","Подборки и быстрый старт"],["Лента","px-feed","grid","Публикации и подписки"],["Создать","create","star","Фото, видео, музыка и чат"],["Инструменты","studio-ref-tools","cube","Подготовка и обработка"],["История","px-history","list","Результаты и разборы"],["Профиль","profile","user","Референсы и настройки"],["Астрология","px-astro","star","Карты рождения и совместимость"],["Пополнить","wallet","case","Баланс и способы оплаты"],["Партнёрство","invite","inf","Приглашения"],["Помощь","help","list","Как пользоваться студией"],["Сменить раздел","px-worlds","layers","Нейросети или астрология"]];
const action=(route,mode)=>{go(route);if(mode)document.querySelector('[data-lab-mode="'+mode+'"]')?.click()};
const create=[["Фото","Своё описание или исходное фото","grid",()=>action("image")],["Видео","Из текста, фото и референсов","play",()=>action("lab","textvideo")],["Аудио","Музыка и вокал","wave",()=>action("studio-song-editor")],["Чат","Вопросы и тексты","inf",()=>action("chat")]];
function setTab(group,active){for(const b of group.children)b.setAttribute("aria-pressed",String(b===active))}
function renderHome(){
 const host=q("view-studio"), root=n("div","","px-home");root.id="px-main";
 const header=n("header","","px-top"), mark=n("b","M","px-brand-mark"), name=n("div","","px-brand");name.append(mark,n("strong","MONTEIR"),n("em","AI"));
 const menu=button("☰",()=>go("px-sections"),"px-round");menu.setAttribute("aria-label","Разделы");
 const balance=button("◇ Баланс",()=>go("wallet"),"px-gold-outline");header.append(menu,name,balance);
 const banners=[
 ["ВЫБЕРИ ОБРАЗ И ДОБАВЬ СВОЁ ФОТО","Студия шаблонов","К каталогу","tree.webp",()=>presets().catalog()],
 ["КАРТА РОЖДЕНИЯ И СОВМЕСТИМОСТЬ","Мир астрологии","Открыть","astrology",()=>go("px-astro")],
 ["СОЗДАЙ СВОЙ СЮЖЕТ","Твоя идея в кадре","Создать","express.webp",()=>go("create")]
 ];
 const deck=n("div","","px-deck"), dots=n("div","","px-dots"), slides=[], dotsList=[];
 const wide=matchMedia("(min-width:1000px)");
 let active=0, start=null;
 function shift(index){
  active=(index+banners.length)%banners.length;
  slides.forEach((s,i)=>s.hidden=!wide.matches&&i!==active);dotsList.forEach((d,i)=>d.setAttribute("aria-current",String(i===active)));
 }
 banners.forEach(([kicker,title,cta,art,open],i)=>{
  const panel=n("section","","px-banner");panel.dataset.art=art;
  if(art!=="astrology"){const im=n("img");im.alt="";im.src="./assets/monteir-holiday/"+art;panel.append(im)}
  else panel.append(n("span","✦","px-constellation"));
  const body=n("div","","px-hero-copy");body.append(n("small",kicker),n("h2",title),button(cta,open,"px-gold"));panel.append(body);
  deck.append(panel);slides.push(panel);
  const d=button("",()=>shift(i),"px-dot");d.setAttribute("aria-label","Баннер "+(i+1)+": "+title);dots.append(d);dotsList.push(d);
 });
 deck.addEventListener("touchstart",e=>{start=e.changedTouches[0]&&[e.changedTouches[0].clientX,e.changedTouches[0].clientY]},{passive:true});
 deck.addEventListener("touchend",e=>{const t=e.changedTouches[0];if(start&&t){const x=t.clientX-start[0],y=t.clientY-start[1];if(Math.abs(x)>46&&Math.abs(x)>1.3*Math.abs(y))shift(active+(x<0?1:-1));}start=null},{passive:true});wide.addEventListener("change",()=>shift(active));shift(0);
 const startGroup=n("div","","px-start");startGroup.append(card("По шаблону","Фото и готовое описание","grid",()=>presets().catalog()),card("С нуля","Свой промпт и модель","star",()=>go("create")),card("Инструменты","Доработка и референсы","cube",()=>go("studio-ref-tools")));
 const quick=n("div","","px-quick");quick.append(
  card("Создать фото","Описание или референс","grid",create[0][3]),card("Создать видео","Текст и референсы","play",create[1][3]),
  card("Создать аудио","Музыка и вокал","wave",create[2][3]),card("Инструменты","Фото и видео","cube",()=>go("studio-ref-tools")));
 const shelf=n("section","","px-shelf"), chips=n("div","","px-chips");
 const h=n("div","","px-shelf-head"), label=n("h3","В тренде"), count=n("small"), all=button("Смотреть все",()=>presets().catalog(current),"px-link"),
 rail=n("div","","px-rail");h.append(label,count,all);shelf.append(h,rail);
 let current="";
 function render(filter){
  current=filter;
  label.textContent=filter||"В тренде";
  const list=presets().list().filter(p=>!filter||p.cat===filter);
  count.textContent=list.length===1?"1 шаблон":list.length+" шаблона";
  rail.replaceChildren(...list.map(p=>{
   const b=button("",()=>presets().select(p.id),"px-tile");const im=n("img");im.src="./assets/monteir-holiday/"+p.id+".webp";im.alt="";im.loading="lazy";
   b.append(im,n("span",p.title));return b
  }));
 }
 for(const c of ["","Зима","Кино","Портреты"]){
  const b=button(c||"В тренде",()=>{setTab(chips,b);render(c)},"px-chip");b.setAttribute("aria-pressed",String(!c));chips.append(b);
 }
 render("");
 root.append(header,deck,dots,n("h3","С чего начать"),startGroup,quick,chips,shelf);host.prepend(root);
}
function panel(id,items){const root=q(id);root.replaceChildren(...items);return root}
function wire(){
 if(!presets())return;
 document.body.classList.add("px-enabled");
 renderHome();
 const studio=q("view-create"), row=n("div","","px-create");
 row.append(n("h3","Выбери формат"),n("p","Настрой модель и параметры до запуска.","px-muted"),...create.map(([title,detail,icon,open])=>card(title,detail,icon,open)));
 studio.querySelector(".nx-subhead")?.after(row);
 const nav=document.querySelector(".nx-tabbar");
 const bar=[["Главная","studio","home"],["Лента","px-feed","grid"],["Создать","create","star"],["История","px-history","list"],["Профиль","profile","user"]];
 nav.replaceChildren(...bar.map(([title,route,icon])=>{const b=n("button");b.type="button";b.dataset.go=route;b.append(glyph(icon),n("span",title));return b}));
 const rail=n("aside","","px-sidebar");rail.setAttribute("aria-label","Боковая навигация");
 rail.append(n("strong","MONTEIR AI","px-side-brand"),...sections.map(([title,route,icon,detail])=>{
  const b=card(title,detail,icon,()=>go(route));b.dataset.pxRoute=route;return b
 }));
 nav.before(rail);
 const pf=q("view-profile"),links=n("div","","px-profile-links");
 links.append(card("История","Работы и астрология","list",()=>go("px-history")),card("Раздел при запуске","Выбрать нейросети или астрологию","layers",()=>go("px-worlds")),card("Поддержка","Как пользоваться MONTEIR","list",()=>go("help")));pf.querySelector(".nx-subhead")?.after(links);
 const tools=q("mr-tools"),toolDeck=n("div","","px-content");
 if(tools){
  toolDeck.append(n("h3","Подготовить материал"),
   card("Промпт по фото","Локальный черновик по цвету, свету и кадру","list",()=>go("studio-prompt-photo")),
   card("Подготовить референс","Размер, формат и обработка однотонного фона","cube",()=>go("studio-image-edit")),
   card("Идея из Pinterest","Подготовить референс сцены и свои фото","grid",()=>go("studio-repeat-photo")),
   card("Карта персонажа","Анфас, профиль и полный рост вместе","user",()=>go("studio-card")),
   card("Оживить фото","Движение кадра на устройстве","play",()=>go("studio-video")),
   card("Озвучка","Текст и предпросмотр голоса","wave",()=>go("voice")),
   card("Коллаж","Собрать несколько фото на устройстве","layers",()=>go("collage")));
  tools.prepend(toolDeck);
 }
 panel("px-sections-ui",sections.map(([title,route,icon,detail])=>card(title,detail,icon,()=>go(route))));
 const pref="monteir-px-home-"+window.Telegram.WebApp.initDataUnsafe.user.id;
 const readPref=()=>{try{return localStorage.getItem(pref)}catch{return null}};
 const world=(route)=>{try{localStorage.setItem(pref,route)}catch{}go(route)};
 panel("px-worlds-ui",[
  card("Мир нейросетей","Генерация фото, видео, звука и чаты","grid",()=>world("studio")),
  card("Мир астрологии","Карта рождения и совместимость","star",()=>world("px-astro")),
  n("p","Выбор запоминается на этом устройстве. Его можно изменить в профиле.","px-muted")
 ]);
 const hist=n("div","","px-hist-target");
 panel("px-history-ui",[
  card("Нейросети","Фото, видео и музыка из этой студии","grid",()=>go("creations")),
  card("Астрология","Сохранённые локальные разборы","star",()=>{go("px-astro");window.MonteirAstro?.open("history")}),
  hist
 ]);
 const feedItems=n("div","","px-feed-state"), filters=n("div","","px-chips");
 const showFeed=(target)=>feedItems.replaceChildren(n("h3",target==="base"?"Публичная лента ещё не подключена":"Подписок пока нет"),n("p",target==="base"?"Сейчас работы доступны только вам. Посмотрите коллекцию своих шаблонов MONTEIR.":"На тестовой версии подписки на авторов не включены.","px-muted"),button("Открыть каталог",()=>presets().catalog(),"px-gold"));
 for(const [id,title] of [["base","Лента"],["follow","Подписки"]]){
  const b=button(title,()=>{setTab(filters,b);showFeed(id)},"px-chip");b.setAttribute("aria-pressed",String(id==="base"));filters.append(b)
 }
 panel("px-feed-ui",[filters,feedItems]);showFeed("base");
 const sync=(id)=>{for(const b of rail.querySelectorAll("[data-px-route]"))b.setAttribute("aria-current",b.dataset.pxRoute===id?"page":"false")};
 window.addEventListener("nexus:route",e=>sync(e.detail));
 const route=document.querySelector(".nx-view:not([hidden])")?.dataset.view;sync(route);
 if(route==="studio"&&!new URL(location.href).searchParams.has("screen")){
  if(!readPref())go("px-worlds");else if(readPref()==="px-astro")go("px-astro");
 }
}
window.addEventListener("monteir:aurora-ready",wire,{once:true});
})();
