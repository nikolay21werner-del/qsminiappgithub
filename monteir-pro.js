(()=>{
"use strict";
const q=(s,root=document)=>root.querySelector(s);
const el=(tag,cls,s)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(s)n.textContent=s;return n};
const svg=(v)=>{const s=document.createElementNS("http://www.w3.org/2000/svg","svg"), u=document.createElementNS(s.namespaceURI,"use");s.setAttribute("class","nx-icon");s.setAttribute("aria-hidden","true");u.setAttribute("href","#i-"+v);s.append(u);return s};
const button=(caption,cls,go)=>{const b=el("button",cls,caption);b.type="button";b.addEventListener("click",go);return b};
const arrow=(cls)=>{const s=document.createElementNS("http://www.w3.org/2000/svg","svg"),p=document.createElementNS(s.namespaceURI,"path");s.setAttribute("class",cls);s.setAttribute("viewBox","0 0 16 16");s.setAttribute("aria-hidden","true");p.setAttribute("d","M4 12 12 4M5 4h7v7");p.setAttribute("fill","none");p.setAttribute("stroke","currentColor");p.setAttribute("stroke-width","1.45");p.setAttribute("stroke-linecap","round");p.setAttribute("stroke-linejoin","round");s.append(p);return s};
const groups=[
 ["photo","Фото и графика",[
  ["flux","Фото по описанию","Модель FLUX и формат изображения","image","star","ИИ","","фото картинка генерация текст"],
  ["portrait","Редактировать фото с ИИ","Фото и референсы","lab","layers","ИИ","portrait","заменить лицо образ человек повторить"],
  ["templates","Шаблоны образов","Подборки и готовые сюжеты","gallery","grid","Галерея","","повторить образ референс pinterest"],
  ["card","Карта персонажа","Три ракурса в одном JPG","studio-card","user","На устройстве"],
  ["collage","Коллаж 3×3","До девяти фото в одной композиции","collage","layers","На устройстве"],
  ["erase","Убрать однотонный фон","Выбрать цвет и сохранить прозрачный PNG","studio-image-edit","star","На устройстве","key","удаление фона хромакей прозрачность"],
  ["resize","Размер и формат фото","Масштаб и экспорт в PNG или JPG","studio-image-edit","cube","На устройстве","resize","апскейл увеличить уменьшить сжать"],
  ["labphoto","Расширенная генерация фото","Другие модели и оценка до запуска","lab","cube","ИИ","textimage"]
 ]],
 ["film","Видео и Reels",[
  ["motion","Движение из фото","Короткий ролик с эффектом камеры","studio-video","play","На устройстве","","оживить фото"],
  ["reels","Мастерская Reels","Ролики, сценарии и вертикальный формат","reels","layers","Студия"],
  ["textvideo","ИИ-видео из текста","Промпт, длительность и формат","lab","play","ИИ","textvideo"],
  ["refvideo","ИИ-видео по референсам","Фото, клип и звук как материалы","lab","cube","ИИ","refvideo"],
  ["materials","Медиатека","Подборки материалов и примеров","materials","grid","Галерея"]
 ]],
 ["sound","Музыка и голос",[
  ["beats","Биты и лупы","Темп, стиль и экспорт в WAV","studio-beats","wave","На устройстве","","g house хип-хоп музыка"],
  ["voice","Озвучка","Прослушивание системным голосом","voice","mic","На устройстве","","tts текст речь"],
  ["music","ИИ-музыка","Параметры трека и статус подключения","music","wave","ИИ","","песня мелодия вокал suno"],
  ["labmusic","Расширенная генерация музыки","Запрос, слова песни и оценка","lab","wave","ИИ","music"]
 ]],
 ["assistant","ИИ и помощники",[
  ["chat","ИИ-чат","Тексты, идеи и ответы","chat","inf","ИИ"],
  ["agents","Ассистенты","Собрать помощника под свою задачу","agents","user","Студия"],
  ["code","Код","Помощь с программированием","code","code","ИИ"],
  ["tools","Инструменты помощника","Дополнительные сценарии MONTEIR","tools","cube","Студия"]
 ]],
 ["work","Проекты и аккаунт",[
  ["works","Мои работы","Сохранённые файлы, категории и корзина","creations","case","Личное"],
  ["drafts","Черновики","Идеи и настройки незаконченных работ","projects","list","Личное"],
  ["profile","Профиль","Профиль, аккаунт и вкладка партнёрства","profile","user","Личное"],
  ["settings","Настройки","Параметры и память помощника","settings","settings","Личное"],
  ["invite","Приглашения","Поделиться MONTEIR с друзьями","invite","arrow","Личное"],
  ["wallet","Подписка и баланс","Экран проекта; покупки отключены","wallet","crown","Отключено"],
  ["winter","Зимняя ёлка","Праздничные задания и обои","winter-event","snow","Коллекция"],
  ["help","Помощь","Справка по работе со студией","help","list","Справка"]
 ]]
];
const all=groups.flatMap(([group,,items])=>items.map(([id,title,detail,route,icon,badge,sub,keywords])=>({group,id,title,detail,route,icon,badge,sub,keywords})));
const find=(id)=>all.find(t=>t.id===id);
const normalize=(t)=>t.toLowerCase().replaceAll("ё","е").trim();
const navigate=(route)=>window.NexusUI.screen(route);
function openTool(t){
 navigate(t.route);
 if(t.route==="lab")q('[data-lab-mode="'+t.sub+'"]')?.click();
 if(t.route==="studio-image-edit")window.dispatchEvent(new CustomEvent("monteir:image-edit-mode",{detail:t.sub}));
}
const art=(variant)=>{const n=el("img","mp-art");n.src="./assets/monteir-pro/"+variant+".svg";n.alt="";n.decoding="async";return n};
const cardVariant={photo:"photo",film:"video",sound:"sound",assistant:"ai",work:"photo"};
function row(t,onOpen){
 const b=button("","mp-tool",()=>onOpen(t));b.dataset.tool=t.id;b.dataset.family=t.group;
 const label=el("span","mp-tool-label");label.append(el("strong","",t.title),el("small","",t.detail));
 const badge=el("span","mp-tool-icon");badge.append(svg(t.icon));
 b.append(badge,label,arrow("mp-tool-arrow"));return b;
}
window.addEventListener("monteir:aurora-ready",()=>{
 const home=q("#view-studio"), create=q("#view-create");
 if(!home||!create)return;
 const uid=window.Telegram.WebApp.initDataUnsafe?.user?.id;
 const prefix="monteir-pro-suite-"+uid+"-";
 const read=(key)=>{
  try{const values=JSON.parse(localStorage.getItem(prefix+key)||"[]");return Array.isArray(values)?[...new Set(values.filter(id=>typeof id==="string"&&find(id)))].slice(0,all.length):[]}catch{return []}
 };
 const write=(key,values)=>{try{localStorage.setItem(prefix+key,JSON.stringify(values));return true}catch{return false}};
 let favorites=new Set(read("favorites")), recent=read("recent"), filter="all";
 const section=el("section","mp-home");
 const head=el("header","mp-mast"), mark=el("div","mp-mark"),name=el("div","mp-name","MONTEIR");
 mark.append(art("mark"));name.append(el("span","","PRO"));const label=el("div","mp-brand");label.append(name,el("small","","ТВОРЧЕСКАЯ СТУДИЯ"));
 const profile=button("","mp-me",()=>navigate("profile"));profile.setAttribute("aria-label","Профиль");profile.append(svg("user"));
 head.append(mark,label,profile);
 const hero=el("section","mp-hero"), copy=el("div","mp-hero-copy"), pill=el("div","mp-kicker","MONTEIR / STUDIO");
 const title=el("h2","");title.tabIndex=-1;title.append(document.createTextNode("Больше,"),el("em","","чем идея."));
 const start=button("Все инструменты","mp-primary",()=>browse());start.append(arrow("mp-cta-arrow"));
 copy.append(pill,title,el("p","","От первого кадра до готовой работы."),start);
 hero.append(art("suite"),copy,el("span","mp-hud","M / PRO"));
 const heading=(t,m)=>{const bar=el("div","mp-section-head");bar.append(el("h3","",t));if(m)bar.append(el("small","",m));return bar};
 const titlebar=heading("Быстрый старт","ПОДБОРКА");
 const grid=el("div","mp-grid mp-launchers");
 function startTool(id,teaser){
  const t=find(id), c=button("","mp-card",()=>launch(t));c.dataset.family=t.group;
  const text=el("span","mp-card-copy");text.append(el("strong","",teaser),el("small","",t.badge));
  const icon=el("span","mp-card-icon");icon.append(svg(t.icon));
  c.append(art(["templates","erase"].includes(t.id)?t.id:cardVariant[t.group]),icon,arrow("mp-arrow"),text);return c;
 }
 [["flux","Создать фото"],["motion","Оживить кадр"],["beats","Собрать бит"],["chat","Начать чат"],["templates","Найти образ"],["erase","Убрать фон"]].forEach(([id,t])=>grid.append(startTool(id,t)));
 const work=el("div","mp-works");work.append(row(find("works"),launch),row(find("winter"),launch));
 const recentPanel=el("section","mp-recent"), recentList=el("div","mp-recents");recentPanel.append(heading("Недавно открывали"),recentList);
 section.append(head,hero,titlebar,grid,recentPanel,heading("Рабочее пространство"),work);home.prepend(section);
 const search=el("input","mp-query");search.type="search";search.placeholder="Например, убрать фон…";search.maxLength=80;
 const searchLabel=el("label","mp-search","Поиск по инструментам");searchLabel.append(search);
 const chips=el("div","mp-facets");chips.setAttribute("role","group");chips.setAttribute("aria-label","Фильтр каталога");
 const filters=[["all","Все"],["starred","Избранное"],["local","На устройстве"]];
 const chipButtons=filters.map(([id,label])=>{
  const b=button(label,"mp-facet",()=>{filter=id;render()});chips.append(b);return [id,b];
 });
 const studio=el("div","mp-studio"), intro=el("div","mp-catalog-intro");
 intro.append(el("small","","КАТАЛОГ"),el("strong","","Начни с задачи."),el("p","","Локальные инструменты не тратят токены. Доступность облачных моделей проверяется в их формах."));
 const counter=el("p","mp-count");counter.setAttribute("role","status");
 const result=el("div","mp-result");
 const favoritesHint=el("p","mp-count");favoritesHint.setAttribute("role","status");
 studio.append(intro,searchLabel,chips,counter,result,favoritesHint);
 q(".nx-subhead",create).after(studio);
 q(".nx-subhead h2",create).replaceChildren(document.createTextNode("Инструменты"));
 q(".nx-subhead p",create).textContent="MONTEIR PRO / СТУДИЯ";
 function browse(){search.value="";filter="all";render();navigate("create")}
 function launch(t){
  recent=[t.id,...recent.filter(id=>id!==t.id)].slice(0,6);write("recent",recent);renderRecent();openTool(t);
 }
 function renderRecent(){
  recentPanel.hidden=!recent.length;
  recentList.replaceChildren(...recent.map(id=>button(find(id).title,"mp-recent-button",()=>launch(find(id)))));
 }
 function render(restore){
  const words=normalize(search.value).split(/\s+/).filter(Boolean);
  const items=all.filter(t=>(filter==="all"||(filter==="starred"&&favorites.has(t.id))||(filter==="local"&&t.badge==="На устройстве"))
   && words.every(w=>normalize(t.title+" "+t.detail+" "+(t.keywords||"")).includes(w)));
  chipButtons.forEach(([id,b])=>b.setAttribute("aria-pressed",String(filter===id)));
  counter.textContent=items.length===all.length?"В каталоге: "+all.length:"Найдено: "+items.length;
  result.replaceChildren();
  if(!items.length){result.append(el("p","mp-empty",filter==="starred"&&!words.length?"Отмечай нужные инструменты звёздочкой.":"Не нашли совпадений. Попробуй другое слово."));return}
  for(const [id,title] of groups){
   const subset=items.filter(t=>t.group===id);if(!subset.length)continue;
   const group=el("section","mp-catalog-group");group.dataset.family=id;
   const bar=heading(title,String(subset.length).padStart(2,"0"));
   group.append(bar);
   for(const t of subset){
    const wrapper=el("div","mp-catalog-row");
    const open=row(t,launch), tag=el("span","mp-availability",t.badge);
    open.querySelector(".mp-tool-label").append(tag);
    const star=button("","mp-favorite",()=>{
     if(favorites.has(t.id))favorites.delete(t.id);else favorites.add(t.id);
     favoritesHint.textContent=write("favorites",[...favorites])?"":"Избранное не удаётся сохранить на этом устройстве.";
     render(t.id);
    });
    star.append(svg("star"));star.dataset.favorite=t.id;
    star.setAttribute("aria-pressed",String(favorites.has(t.id)));
    star.setAttribute("aria-label","В избранном: "+t.title);
    wrapper.append(open,star);group.append(wrapper);
   }
   result.append(group);
  }
  if(restore)q('[data-favorite="'+restore+'"]',result)?.focus({preventScroll:true});
 }
 search.addEventListener("input",()=>render());
 render();renderRecent();
 q(".nx-tab-core svg")?.replaceWith(art("mark"));
 document.body.classList.add("monteir-pro","monteir-suite");
 requestAnimationFrame(()=>{
  for(const method of ["setHeaderColor","setBackgroundColor","setBottomBarColor"]){
   try{window.Telegram.WebApp[method]?.("#11101b");}catch{}
  }
 });
});
})();
