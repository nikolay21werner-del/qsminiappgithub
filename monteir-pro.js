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
 const head=el("header","mp-mast"), mark=el("div","mp-mark"),name=el("div","mp-name","MONTEIR");
 mark.append(art("mark"));name.append(el("span","","PRO"));const label=el("div","mp-brand");label.append(name,el("small","","ТВОРЧЕСКАЯ СТУДИЯ"));
 const profile=button("","mp-me",()=>nav("profile"));profile.setAttribute("aria-label","Профиль");profile.append(svg("user"));
 head.append(mark,label,profile);
 const galleryAll=()=>{nav("gallery");q('#view-gallery [data-mx-filter="all"]')?.click()};
 const carousel=el("section","mp-carousel");carousel.setAttribute("aria-label","Баннеры MONTEIR");carousel.setAttribute("aria-roledescription","карусель");
 const slides=[
  {id:"pro",art:"./assets/monteir-pro/suite.svg",caption:"MONTEIR / STUDIO",title:"Больше,",accent:"чем идея.",cta:"Создать своё",open:()=>showCreate()},
  {id:"winter",art:"./assets/monteir-holiday/express.webp",caption:"ЗИМНЯЯ КОЛЛЕКЦИЯ",title:"Северное",accent:"сияние",cta:"Открыть ёлку",open:()=>nav("winter-event")},
  {id:"look",art:"./assets/monteir-holiday/midnight.webp",caption:"СТУДИЯ ОБРАЗОВ",title:"Повтори",accent:"любимый кадр",cta:"В ленту",open:galleryAll},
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
 function path(title,desc,key,img,action){
  const n=button("","mp-flow-path",action);
  n.dataset.path=key;const text=el("span");
  text.append(el("strong","",title),el("small","",desc));n.append(art(img),text,arrow("mp-arrow"));return n;
 }
 paths.append(path("Создать своё","Фото, видео, музыка","create","suite",()=>showCreate()),
 path("Повторить образ","Найти шаблон в ленте","repeat","templates",galleryAll));
 const quick=el("div","mp-flow-quick");
 for(const [text,icon,action] of [
  ["Фото","star",()=>showCreate("photo")],["Видео","play",()=>showCreate("video")],["Музыка","wave",()=>showCreate("music")],["ИИ-чат","inf",()=>nav("chat")]
 ]){const b=button("","mp-flow-icon",action);b.append(svg(icon),el("span","",text));quick.append(b)}
 const work=el("div","mp-works");work.append(routeRow("Мои работы","Фото, видео, звук и категории","creations","case"),routeRow("Черновики","Вернуться к незаконченной идее","projects","list"));
 section.append(head,carousel,heading("С чего начнём?"),paths,quick,work);home.prepend(section);
 const studio=el("div","mp-studio"), status=el("p","mp-flow-note","В облачных режимах доступность и оценка проверяются до запуска.");
 const rows=el("div","mp-flow-sections");rows.setAttribute("aria-label","Разделы создания");
 const details=new Map();
 for(const group of groups){
   const item=el("details","mp-flow-group");item.dataset.category=group.id;
   const summary=el("summary"), icon=el("span","mp-tool-icon");icon.append(svg(group.icon));
   const words=el("span","mp-flow-title");words.append(el("strong","",group.title),el("small","",group.desc));
   summary.append(icon,words,arrow("mp-tool-arrow"));
   const list=el("div","mp-flow-actions");
   for(const action of group.actions)list.append(routeRow(...action));
   item.append(summary,list);rows.append(item);details.set(group.id,item);
   item.addEventListener("toggle",()=>{if(item.open)for(const other of details.values())if(other!==item)other.open=false});
 }
 studio.append(rows,status);
 q(".nx-subhead",create).after(studio);
 q(".nx-subhead h2",create).replaceChildren(document.createTextNode("Создать"));
 q(".nx-subhead p",create).textContent="MONTEIR PRO / С НУЛЯ";
 function showCreate(key){
  for(const entry of details.values())entry.open=false;
  nav("create");
  if(key){const item=details.get(key);item.open=true;item.querySelector("summary").focus({preventScroll:true});item.scrollIntoView({block:"nearest"})}
 }
 const mainCenter=q(".nx-tab-core");q("svg",mainCenter)?.replaceWith(art("mark"));
 mainCenter.setAttribute("aria-label","Создать");
 q('.nx-tabbar [data-go="gallery"] span').textContent="Лента";
 mainCenter.addEventListener("click",()=>{for(const entry of details.values())entry.open=false});
 document.body.classList.add("monteir-pro","monteir-suite","monteir-flow");
 requestAnimationFrame(()=>{
  for(const method of ["setHeaderColor","setBackgroundColor","setBottomBarColor"]){
   try{window.Telegram.WebApp[method]?.("#11101b");}catch{}
  }
 });
});
})();
