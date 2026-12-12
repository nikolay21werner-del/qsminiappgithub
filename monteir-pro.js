(()=>{
"use strict";
const q=(s,root=document)=>root.querySelector(s);
const el=(tag,cls,s)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(s)n.textContent=s;return n};
const svg=(v)=>{const s=document.createElementNS("http://www.w3.org/2000/svg","svg"), u=document.createElementNS(s.namespaceURI,"use");s.setAttribute("class","nx-icon");s.setAttribute("aria-hidden","true");u.setAttribute("href","#i-"+v);s.append(u);return s};
const button=(caption,cls,go)=>{const b=el("button",cls,caption);b.type="button";b.addEventListener("click",go);return b};
const arrow=(cls)=>{const s=document.createElementNS("http://www.w3.org/2000/svg","svg"),p=document.createElementNS(s.namespaceURI,"path");s.setAttribute("class",cls);s.setAttribute("viewBox","0 0 16 16");s.setAttribute("aria-hidden","true");p.setAttribute("d","M4 12 12 4M5 4h7v7");p.setAttribute("fill","none");p.setAttribute("stroke","currentColor");p.setAttribute("stroke-width","1.45");p.setAttribute("stroke-linecap","round");p.setAttribute("stroke-linejoin","round");s.append(p);return s};
const modes=[
 {key:"photo",title:"Фото",detail:"Кадры и образы",icon:"star",tools:[["Фото по описанию","Фото-модели FLUX и выбор формата","image","star"],["Шаблоны образов","Подборки и готовые сюжеты","gallery","grid"],["Карта персонажа","Три ракурса в одном JPG","studio-card","user"],["Коллаж","До девяти фото на устройстве","collage","layers"],["ИИ-редактирование фото","Загрузка референсов и статус подключения","lab","cube","portrait"]]},
 {key:"video",title:"Видео",detail:"Ролики и движение",icon:"play",tools:[["Движение из фото","Короткий ролик с эффектом камеры","studio-video","play"],["Мастерская Reels","Сценарии, видео и референсы","reels","layers"],["ИИ-видео","Модели, параметры и статус подключения","lab","cube","textvideo"]]},
 {key:"sound",title:"Звук",detail:"Биты и голоса",icon:"wave",tools:[["Биты и лупы","Темп, стиль и экспорт в WAV","studio-beats","wave"],["Озвучка","Прослушивание системным голосом","voice","wave"],["ИИ-музыка","Параметры трека и статус подключения","music","star"]]},
 {key:"ai",title:"ИИ",detail:"Чат и помощники",icon:"inf",tools:[["ИИ-чат","Тексты, идеи и ответы","chat","inf"],["Ассистенты","Собрать помощника под свою задачу","agents","user"],["Код","Помощь с программированием","code","cube"],["Все инструменты","Дополнительные сценарии MONTEIR","tools","grid"]]}
];
const navigate=(route)=>window.NexusUI.screen(route);
function openTool(route,sub){
 navigate(route);
 if(sub)q('[data-lab-mode="'+sub+'"]')?.click();
}
const art=(variant)=>{const n=el("img","mp-art");n.src="./assets/monteir-pro/"+variant+".svg";n.alt="";n.decoding="async";return n};
function row(tool){
 const [title,detail,route,icon,sub]=tool;
 const b=button("","mp-tool",()=>openTool(route,sub));
 const label=el("span","mp-tool-label");label.append(el("strong","",title),el("small","",detail));
 const badge=el("span","mp-tool-icon");badge.append(svg(icon));
 b.append(badge,label,arrow("mp-tool-arrow"));return b;
}
window.addEventListener("monteir:aurora-ready",()=>{
 const home=q("#view-studio"), create=q("#view-create"), legacyBar=q(".ms-topbar",home);
 if(!(home&&create&&legacyBar))return;
 let mode=modes[0];
 const section=el("section","mp-home");
 const head=el("header","mp-mast"), mark=el("div","mp-mark"),name=el("div","mp-name","MONTEIR");
 mark.append(art("mark"));name.append(el("span","","PRO"));const label=el("div","mp-brand");label.append(name,el("small","","ТВОРЧЕСКАЯ СТУДИЯ"));
 const profile=button("","mp-me",()=>navigate("profile"));profile.setAttribute("aria-label","Профиль");profile.append(svg("user"));
 head.append(mark,label,profile);
 const hero=el("section","mp-hero"), copy=el("div","mp-hero-copy"), pill=el("div","mp-kicker","MONTEIR / STUDIO");
 const title=el("h2","");title.tabIndex=-1;title.append(document.createTextNode("Создавай"),el("em","","по-своему."));
 const start=button("Открыть студию","mp-primary",()=>navigate("create"));start.append(arrow("mp-cta-arrow"));
 copy.append(pill,title,el("p","","Фото, видео, звук и ИИ.\nЧетыре режима в одном месте."),start);
 hero.append(art("hero"),copy,el("span","mp-hud","M / 001"));
 const titlebar=el("div","mp-section-head");titlebar.append(el("h3","","Режимы"),el("small","","01—04"));
 const grid=el("div","mp-grid");
 const tabs=el("div","mp-tabs");tabs.setAttribute("role","group");tabs.setAttribute("aria-label","Режим работы");
 const board=el("section","mp-board");
 const boardKicker=el("small","mp-kicker"),boardTitle=el("h3"),boardText=el("p");
 const boardCopy=el("div");boardCopy.append(boardKicker,boardTitle,boardText);board.append(boardCopy);
 const list=el("div","mp-tools");
 const tabButtons=[];
 function select(m,focus=false){
   mode=m;
   tabButtons.forEach((b,i)=>b.setAttribute("aria-pressed",String(modes[i]===m)));
   board.dataset.mode=m.key;boardKicker.textContent="РЕЖИМ 0"+(modes.indexOf(m)+1)+" / 04";
   boardTitle.textContent=m.title;boardText.textContent=m.detail;
   board.querySelector("img")?.remove();board.prepend(art(m.key));
   list.replaceChildren(...m.tools.map(row));
   if(focus)tabButtons[modes.indexOf(m)].focus();
 }
 for(const [i,m] of modes.entries()){
   const c=button("","mp-card",()=>{select(m);navigate("create");});
   c.dataset.mode=m.key;
   const num=el("span","mp-index","0"+(i+1));num.setAttribute("aria-hidden","true");
   const text=el("span","mp-card-copy");text.append(el("strong","",m.title),el("small","",m.detail));
   c.append(art(m.key),num,arrow("mp-arrow"),text);grid.append(c);
   const t=button(m.title,"mp-tab",()=>select(m));t.dataset.mode=m.key;tabButtons.push(t);tabs.append(t);
 }
 tabs.addEventListener("keydown",e=>{
  if(!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;
  e.preventDefault();const i=modes.indexOf(mode);
  select(modes[e.key==="Home"?0:e.key==="End"?3:(i+(e.key==="ArrowRight"?1:3))%4],true);
 });
 const footer=el("div","mp-footer");footer.append(button("Мои работы","",()=>navigate("creations")),button("Черновики","",()=>navigate("projects")));
 const studio=el("div","mp-studio");studio.append(tabs,board,list,footer);
 q(".nx-subhead",create)?.after(studio);q(".nx-subhead p",create).textContent="MONTEIR PRO / РАБОЧЕЕ ПРОСТРАНСТВО";
 select(mode);
 const work=el("div","mp-works");work.append(row(["Мои работы","Сохранённые файлы и категории","creations","case"]),row(["Зимняя ёлка","Праздничные задания и обои","winter-event","star"]));
 section.append(head,hero,titlebar,grid,work);home.prepend(section);
 // Keep legacy sections and listeners intact as a fallback whenever the skin is not active.
 q(".nx-tab-core svg")?.replaceWith(art("mark"));
 document.body.classList.add("monteir-pro");
 requestAnimationFrame(()=>{
  for(const method of ["setHeaderColor","setBackgroundColor","setBottomBarColor"]){
   try{window.Telegram.WebApp[method]?.("#0b0c0e");}catch{}
  }
 });
});
})();
