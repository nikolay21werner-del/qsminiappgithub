(()=>{
"use strict";
const q=(s,root=document)=>root.querySelector(s);
const el=(tag,cls,s)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(s)n.textContent=s;return n};
const svg=(v)=>{const s=document.createElementNS("http://www.w3.org/2000/svg","svg"), u=document.createElementNS(s.namespaceURI,"use");s.setAttribute("class","nx-icon");s.setAttribute("aria-hidden","true");u.setAttribute("href","#i-"+v);s.append(u);return s};
const button=(caption,cls,go)=>{const b=el("button",cls,caption);b.type="button";b.addEventListener("click",go);return b};
const arrow=(cls)=>{const s=document.createElementNS("http://www.w3.org/2000/svg","svg"),p=document.createElementNS(s.namespaceURI,"path");s.setAttribute("class",cls);s.setAttribute("viewBox","0 0 16 16");s.setAttribute("aria-hidden","true");p.setAttribute("d","M4 12 12 4M5 4h7v7");p.setAttribute("fill","none");p.setAttribute("stroke","currentColor");p.setAttribute("stroke-width","1.45");p.setAttribute("stroke-linecap","round");p.setAttribute("stroke-linejoin","round");s.append(p);return s};
const groups=[
 {id:"photo",title:"Фото",desc:"По описанию или по своему фото",icon:"star",art:"photo",actions:[
  ["По описанию","Модели FLUX и формат", "image","star"],
  ["По своему фото","ИИ-редактирование по фотографиям","lab","layers","portrait"],
  ["Шаблоны образов","Подборки, готовые сюжеты и избранное","gallery","grid"]
 ]},
 {id:"video",title:"Видео",desc:"Ролики из текста, фото и референсов",icon:"play",art:"video",actions:[
  ["По описанию","Формат, длительность и качество","lab","play","textvideo"],
  ["По референсам","Добавь фото, короткое видео или звук","lab","layers","refvideo"],
  ["Движение из фото","Локальный ролик с эффектом камеры","studio-video","bolt"],
  ["Reels","Мастерская вертикальных видео","reels","play"]
 ]},
 {id:"music",title:"Музыка",desc:"Быстрый, простой и продвинутый режимы",icon:"wave",art:"sound",actions:[
  ["Создать музыку","Жанр, настроение, вокал и текст песни","studio-song-editor","wave"],
  ["Биты и лупы","Инструментальный WAV на устройстве","studio-beats","bolt"],
 ]},
 {id:"voice",title:"Звук",desc:"Текст в речь и прослушивание",icon:"mic",art:"sound",actions:[
  ["Озвучить текст","Голос устройства и скорость речи","voice","mic"],
 ]},
 {id:"tools",title:"Инструменты",desc:"Видеоподкаст, фон, размер и коллаж",icon:"cube",art:"erase",actions:[
  ["Видеоподкаст","Два фото, диалог и видеоролик на устройстве","studio-podcast","mic"],
  ["Убрать однотонный фон","Выбор оттенка и прозрачный PNG","studio-image-edit","star","key"],
  ["Размер и формат фото","Масштабирование, PNG или JPG","studio-image-edit","cube","resize"],
  ["Коллаж","До девяти фотографий","collage","grid"],
 ]},
 {id:"services",title:"Сервисы",desc:"Повторение образа и карта персонажа",icon:"layers",art:"templates",actions:[
  ["Повторить фото из Pinterest","Референс сцены, свои фото и параметры","studio-repeat-photo","layers"],
  ["Карта персонажа","Анфас, профиль и полный рост в одном JPG","studio-card","user"],
 ]},
 {id:"prompt",title:"Промт по фото",desc:"Черновик по свету, цвету и формату кадра",icon:"list",art:"ai",actions:[
  ["Собрать черновик","Русский или английский, без отправки фото","studio-prompt-photo","list"],
 ]},
];
const nav=route=>window.NexusUI.screen(route);
function go(route,sub){
 nav(route);
 if(route==="lab")q('[data-lab-mode="'+sub+'"]')?.click();
 if(route==="studio-image-edit")window.dispatchEvent(new CustomEvent("monteir:image-edit-mode",{detail:sub}));
}
const art=(variant)=>{const n=el("img","mp-art");n.src="./assets/monteir-pro/"+variant+".svg";n.alt="";n.decoding="async";return n};
function routeRow(title,detail,route,icon,sub){
 const b=button("","mp-tool",()=>go(route,sub));b.dataset.launch=route;if(sub)b.dataset.variant=sub;
 const label=el("span","mp-tool-label");label.append(el("strong","",title),el("small","",detail));
 const badge=el("span","mp-tool-icon");badge.append(svg(icon));
 b.append(badge,label,arrow("mp-tool-arrow"));return b;
}
window.addEventListener("monteir:aurora-ready",()=>{
 const home=q("#view-studio"), create=q("#view-create");
 if(!home||!create)return;
 const section=el("section","mp-home");
 const navigatorBar=()=>{
  const header=el("header","mr-top"), mark=el("b","mr-mark","M"),brand=el("span","mr-brand","MONTEIR");
  brand.append(el("em","","AI"));
  const homeKey=button("","mr-brand-button",()=>nav("studio"));homeKey.setAttribute("aria-label","MONTEIR AI: главная");homeKey.append(mark,brand);
  const items=el("div","mr-head-actions");
  for(const [text,aria,route] of [["🇷🇺 RU","Язык: русский","studio-language"],["?","Помощь","help"],["🎁","Подарок","winter-event"],["◇ —","Баланс","wallet"]]){
   const b=button(text,"mr-head-button",()=>nav(route));b.setAttribute("aria-label",aria);items.append(b);
  }
  header.append(homeKey,items);return header;
 };
 const head=navigatorBar();
 const carousel=el("section","mp-carousel");carousel.setAttribute("aria-label","Баннеры MONTEIR");carousel.setAttribute("aria-roledescription","карусель");
 const slides=[
  {id:"pro",art:"./assets/monteir-prism/winter-ribbon.webp",caption:"ЗИМНЯЯ СТУДИЯ",title:"Новый год",accent:"в MONTEIR",cta:"Открыть студию",open:()=>showCreate()},
  {id:"winter",art:"./assets/monteir-editorial/tree.webp",caption:"ЗИМНЯЯ АКЦИЯ",title:"Наряди ёлку",accent:"MONTEIR",cta:"Участвовать",open:()=>nav("winter-event")},
  {id:"wheel",art:"./assets/monteir-editorial/wheel.webp",caption:"КОЛЕСО ФОРТУНЫ",title:"Колесо",accent:"фортуны",cta:"Подробнее",open:()=>nav("studio-wheel")},
 ];
 const deck=el("div","mp-carousel-deck"), controls=el("div","mp-carousel-controls"), pager=el("div","mp-carousel-dots");
 const readout=el("span","mp-carousel-count");readout.setAttribute("aria-live","polite");
 const previous=button("","mp-carousel-arrow",()=>move(index-1));previous.setAttribute("aria-label","Предыдущий баннер");
 const next=button("","mp-carousel-arrow",()=>move(index+1));next.setAttribute("aria-label","Следующий баннер");
 const prevIcon=arrow("mp-carousel-chevron"),nextIcon=arrow("mp-carousel-chevron");previous.append(prevIcon);next.append(nextIcon);
 let index=0, down=null;
 const rendered=slides.map((slide,i)=>{
   const panel=el("article","mp-hero mp-carousel-slide");panel.dataset.slide=slide.id;panel.setAttribute("aria-label",slide.caption+" "+(i+1)+" из "+slides.length);
   const img=el("img","mp-art");img.src=slide.art;img.alt="";img.decoding="async"; if(i>0)img.loading="lazy";
   const copy=el("div","mp-hero-copy"), pill=el("div","mp-kicker",slide.caption);
   const title=el("h2");title.tabIndex=-1;title.append(document.createTextNode(slide.title),el("em","",slide.accent));
   const cta=button(slide.cta,"mp-primary",slide.open);cta.append(arrow("mp-cta-arrow"));
   copy.append(pill,title,cta);panel.append(img,copy);deck.append(panel);
   const dot=button("","mp-carousel-dot",()=>move(i));dot.setAttribute("aria-label",slide.caption);pager.append(dot);
   return [panel,dot];
 });
 function move(next){
   index=(next+slides.length)%slides.length;
   rendered.forEach(([panel,dot],i)=>{panel.hidden=i!==index;dot.setAttribute("aria-current",i===index?"true":"false")});
   readout.textContent=(index+1)+" / "+slides.length;
 }
 carousel.addEventListener("keydown",e=>{
  if(!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;e.preventDefault();
  move(e.key==="Home"?0:e.key==="End"?2:index+(e.key==="ArrowLeft"?-1:1));
 });
 deck.addEventListener("pointerdown",e=>{if(e.isPrimary&&!e.target.closest("button"))down=[e.pointerId,e.clientX,e.clientY]});
 deck.addEventListener("pointercancel",()=>{down=null});
 deck.addEventListener("pointerup",e=>{
  if(!down||down[0]!==e.pointerId){down=null;return}
  const dx=e.clientX-down[1],dy=e.clientY-down[2];down=null;
  if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.3)move(index+(dx<0?1:-1));
 });
 controls.append(previous,pager,next,readout);carousel.append(deck,controls);move(0);
 const heading=(t,m)=>{const bar=el("div","mp-section-head");bar.append(el("h3","",t));if(m)bar.append(el("small","",m));return bar};
 const paths=el("div","mp-flow-paths");
 function path(title,desc,key,badge,icon,action){
  const n=button("","mp-flow-path",action);
  n.dataset.path=key;const text=el("span"), top=el("span","mr-card-top");
  top.append(el("small","mr-path-kicker",badge),svg(icon));
  text.append(el("strong","",title),el("small","",desc));n.append(top,text);return n;
 }
 paths.append(path("Повторить видео","Выбери пример и добавь фото","repeat","Для новичков","play",()=>nav("studio-repeat-video")),
 path("Создать своё","Опиши идею для генерации","create","Своя идея","star",()=>showCreate()));
 const promos=el("div","mr-promos");
 promos.append(routeRow("Подарок под ёлкой","","winter-event","case"),routeRow("Колесо фортуны","","studio-wheel","inf"));
 const search=el("form","mr-search"), query=el("input");
 query.type="search";query.placeholder="Поиск по трендам";query.maxLength=60;query.setAttribute("aria-label","Поиск по трендам");
 const submit=el("button","","Найти");submit.type="submit";
 search.append(svg("grid"),query,submit);
 const feed=el("div","mr-feed"), empty=el("p","mp-count","Ничего не найдено");
 const feedPresets=[
  ["holiday-express","Северный экспресс","express"],
  ["holiday-midnight","Новогодняя полночь","midnight"],
  ["holiday-tree","У праздничной ёлки","tree"],
  ["holiday-letter","Письмо из зимы","letter"],
 ];
 function makePreset(variant,name,file){
  const b=button("","mr-tile",()=>{
   window.dispatchEvent(new CustomEvent("nexus:select-template",{detail:variant}));
  }), img=el("img");
  img.src="./assets/monteir-holiday/"+file+".webp";img.alt="";img.loading="lazy";
  b.append(img,el("span","",name));return b;
 }
 function showFeed(){
  const term=query.value.trim().toLowerCase().replaceAll("ё","е");
  const matches=feedPresets.filter(([,name])=>name.toLowerCase().replaceAll("ё","е").includes(term));
  feed.replaceChildren(...matches.map(p=>makePreset(...p)));
  empty.hidden=matches.length>0;
 }
 search.addEventListener("submit",e=>{e.preventDefault();showFeed()});
 query.addEventListener("input",showFeed);showFeed();
 section.append(head,carousel,heading("С чего начнём?"),paths,promos,search,feed,empty);home.prepend(section);
 const studio=el("div","mp-studio"), grid=el("div","mr-create-grid");
 const intro=button("","mr-create-banner",()=>nav("help"));
 intro.append(el("small","","MONTEIR AI"),el("strong","","Студия под рукой"),el("span","","Как создавать в Telegram"));
 const creationSearch=el("input","mr-create-query");
 creationSearch.type="search";creationSearch.maxLength=60;creationSearch.placeholder="Что хотите создать?";creationSearch.setAttribute("aria-label","Что хотите создать?");
 const pair=[
  ["image","Картинка","Создание и правка фото","photo","star",()=>nav("image")],
  ["video","Видео","Текст, фото, референсы","video","play",()=>openLab("textvideo")],
  ["voice","Звук","Речь и прослушивание","sound","mic",()=>nav("voice")],
  ["music","Музыка","Песни и мелодии","sound","wave",()=>nav("studio-song-editor")],
  ["tools","Инструменты","Улучшение и обработка","erase","cube",()=>nav("studio-ref-tools")],
  ["services","Сервисы","Шаблоны и астрология","templates","layers",()=>nav("studio-ref-services")],
 ];
 const recommended=[
  ["Промт по фото","Черновик по фото на устройстве","studio-prompt-photo","list"],
  ["FLUX.1 Schnell","Модель фото · доступность внутри","image","star"],
  ["Повторить фото из Pinterest","Фотография и референс","studio-repeat-photo","layers"],
  ["Карта персонажа","Анфас, профиль и полный рост","studio-card","user"],
  ["Видеоподкаст","Локальный ролик с репликами","studio-podcast","mic"],
  ["Биты и лупы","Инструментальный WAV","studio-beats","wave"],
 ];
 const shortcuts=el("div","mr-recommended"), recentBlock=el("div","mr-recent");
 let recent=[];const key="monteir-ref-recent";
 try{const x=JSON.parse(localStorage.getItem(key)||"[]");if(Array.isArray(x))recent=[...new Set(x.filter(id=>pair.some(p=>p[0]===id)))].slice(0,4)}catch{}
 function visit(id,open){
  recent=[id,...recent.filter(x=>x!==id)].slice(0,4);
  try{localStorage.setItem(key,JSON.stringify(recent))}catch{}
  paintRecent();open();
 }
 function paintRecent(){
  recentBlock.replaceChildren();
  recentBlock.hidden=!recent.length;
  if(recent.length){
   const b=el("div","mr-recent-buttons");
   for(const id of recent){const [,name,,,,open]=pair.find(p=>p[0]===id);b.append(button(name,"nx-shortcut",()=>visit(id,open)))}
   recentBlock.append(heading("Недавно использованные"),b);
  }
 }
 function paintCreate(){
  const term=creationSearch.value.trim().toLowerCase().replaceAll("ё","е");
  const matches=(a,b)=>[a,b].join(" ").toLowerCase().replaceAll("ё","е").includes(term);
  grid.replaceChildren();
  for(const [id,title,desc,,,open] of pair.filter(p=>matches(p[1],p[2]))){
   const b=button("","mr-create-tile",()=>visit(id,open));b.dataset.entry=id;
   const picture=el("img","mr-card-visual"),copy=el("span","mr-card-copy"), arrow=svg("arrow");
   picture.src="./assets/monteir-crystal/"+id+".webp";picture.alt="";picture.decoding="async";
   arrow.classList.add("mr-card-arrow");arrow.setAttribute("aria-hidden","true");
   copy.append(el("strong","",title),el("small","",desc));b.append(picture,arrow,copy);grid.append(b);
  }
  shortcuts.replaceChildren(...recommended.filter(t=>matches(t[0],t[1])).map(t=>routeRow(...t)));
  q(".mr-rec-heading",studio).hidden=!shortcuts.children.length;
  q(".mr-create-empty",studio).hidden=Boolean(grid.children.length||shortcuts.children.length);
  recentBlock.hidden=Boolean(term)||!recent.length;
 }
 creationSearch.addEventListener("input",paintCreate);
 const recHeading=heading("Рекомендуемые");recHeading.classList.add("mr-rec-heading");
 const placeholder=el("p","mr-create-empty mp-count","Ничего не найдено.");
 studio.append(navigatorBar(),intro,creationSearch,grid,recHeading,shortcuts,placeholder,recentBlock);
 create.prepend(studio);paintRecent();paintCreate();
 function showCreate(){creationSearch.value="";paintCreate();nav("create")}
 function openLab(mode){
  nav("lab");
  const control=q('[data-lab-mode="'+mode+'"]');if(!control.disabled)control.click();
 }
 function mountOptions(id,group){
  const panel=q("#"+id);if(!panel)return;
  const selector=el("details","mr-model-menu");selector.open=true;
  const list=el("div","mr-option-list");
  for(const action of group.actions)list.append(routeRow(...action));
  if(group.id==="tools"){
   for(const [title,detail] of [["ИИ-улучшение фото","Topaz не подключён"],["ИИ-улучшение видео","Topaz не подключён"]]){
    const b=el("div","mr-unavailable");b.append(el("strong","",title),el("small","",detail));list.append(b);
   }
  }
  selector.append(el("summary","","Модель или инструмент"),list);panel.replaceChildren(selector);
 }
 mountOptions("mr-tools",groups.find(g=>g.id==="tools"));
 mountOptions("mr-services",groups.find(g=>g.id==="services"));
 const wheel=q("#mr-wheel"), wheelArt=el("img","mp-art");
 wheelArt.src="./assets/monteir-editorial/wheel.webp";wheelArt.alt="";wheelArt.decoding="async";
 wheelArt.classList.add("mr-wheel-art");wheel.prepend(wheelArt);
 const repeat=q("#mr-repeat-video");
 const videoSamples=[
  ["holiday-express","Северный экспресс","express"],
  ["holiday-midnight","Зимняя полночь","midnight"]
 ];
 for(const item of videoSamples)repeat.append(makePreset(...item));
 const routeLabels={"image":"Изображение","lab":"Видео","gallery":"Лента","creations":"Генерации"};
 for(const [id,title] of Object.entries(routeLabels)){
  const h=q("#view-"+id+" .nx-subhead h2");if(h)h.textContent=title;
 }
 const lab=q("#view-lab"), videoSelect=el("div","mr-video-select");
 const model=el("details","mr-model-menu");model.append(el("summary","","Видео · настроенная модель"),el("p","mp-count","Модель используется только после подключения к генератору. Цены не скопированы со скриншотов."));
 const videoModes=el("div","mr-head-actions");
 for(const [label,mode] of [["Из текста","textvideo"],["Референсы","refvideo"]])videoModes.append(button(label,"nx-shortcut",()=>openLab(mode)));
  const frames=el("button","nx-shortcut","Кадры");frames.type="button";frames.disabled=true;frames.title="Первый и последний кадр не подключены";videoModes.insertBefore(frames,videoModes.lastElementChild);
 videoSelect.append(el("small","mp-count","Модель"),model,videoModes);
 q(".nx-subhead",lab).after(videoSelect);videoSelect.hidden=true;
 const modeHeader=q(".nx-subhead h2",lab);
 function syncLab(){
  const active=q('#view-lab [data-lab-mode][aria-pressed="true"]')?.dataset.labMode;
  videoSelect.hidden=!["textvideo","refvideo"].includes(active);
  modeHeader.textContent=({portrait:"Фото по фото",textimage:"Изображение",music:"Музыка",textvideo:"Видео",refvideo:"Видео"})[active]||"Генерация";
 }
 new MutationObserver(syncLab).observe(q('#view-lab .mx-filters'),{attributes:true,subtree:true,attributeFilter:["aria-pressed"]});
 window.addEventListener("nexus:route",e=>{if(e.detail==="lab")syncLab()});
 const photoForm=q("#nx-photo-text");
 const picTools=el("div","mr-picture-links");
 const tips=el("details","mr-model-menu");tips.append(el("summary","","Какое фото лучше загрузить?"),el("p","mp-count","Выбирай резкий снимок одного человека с хорошо видимым лицом, без сильных теней, фильтров и масок."));
 picTools.append(tips,button("Карта персонажа","nx-shortcut",()=>nav("studio-card")));
 photoForm?.insertBefore(picTools,q('label[for="nx-image-prompt"]'));
 const photoReference=q('#view-image [data-photo-mode="reference"]');
 photoReference?.addEventListener("click",e=>{e.stopImmediatePropagation();openLab("portrait")},true);
 const mainCenter=q(".nx-tab-core");const navMark=el("img","mp-art");navMark.src="./assets/monteir-prism/emblem.svg";navMark.alt="";q("svg",mainCenter)?.replaceWith(navMark);
 mainCenter.setAttribute("aria-label","Создать");
 q('.nx-tabbar [data-go="gallery"] span').textContent="Лента";
 q('.nx-tabbar [data-go="chat"] span').textContent="ИИ Чат";
 mainCenter.addEventListener("click",()=>{creationSearch.value="";paintCreate()});
 document.body.classList.add("monteir-pro","monteir-suite","monteir-flow","monteir-reference");
 requestAnimationFrame(()=>{
  for(const method of ["setHeaderColor","setBackgroundColor","setBottomBarColor"]){
   try{window.Telegram.WebApp[method]?.("#10192b");}catch{}
  }
 });
});
})();
