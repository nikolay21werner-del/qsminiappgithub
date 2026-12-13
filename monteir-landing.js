(()=>{
"use strict";
const q=id=>document.getElementById(id);
const create=(tag,cls="",label="")=>{const n=document.createElement(tag);n.className=cls;n.textContent=label;return n};
const go=id=>window.NexusUI.screen(id);
function icon(id){
 const ns="http://www.w3.org/2000/svg",s=document.createElementNS(ns,"svg");s.setAttribute("class","nx-icon");s.setAttribute("aria-hidden","true");
 if(id==="search"){
  s.setAttribute("viewBox","0 0 24 24");s.setAttribute("fill","none");s.setAttribute("stroke","currentColor");s.setAttribute("stroke-width","1.7");s.setAttribute("stroke-linecap","round");
  const c=document.createElementNS(ns,"circle");c.setAttribute("cx","10");c.setAttribute("cy","10");c.setAttribute("r","6");
  const l=document.createElementNS(ns,"path");l.setAttribute("d","m15 15 5 5");s.append(c,l);
 }else{const u=document.createElementNS(ns,"use");u.setAttribute("href","#i-"+id);s.append(u)}
 return s;
}
function action(text,handler,kind="ml-button",mark=""){
 const b=create("button",kind,text);b.type="button";b.addEventListener("click",handler);if(mark)b.append(icon(mark));
 return b;
}
const img=(src)=>{const a=create("img");a.alt="";a.decoding="async";a.src=src;return a};
const aPath="./assets/monteir-crystal/";
const scenic="./assets/monteir-holiday/";
const jump=id=>{
 const t=q(id);if(!t)return;
 t.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth",block:"start"});t.focus({preventScroll:true});
};
function section(id,kicker,plain,accent){
 const s=create("section","ml-section");s.id=id;s.tabIndex=-1;
 const h=create("h2","ml-heading",plain+" ");h.append(create("em","",accent));
 s.append(create("p","ml-eyebrow",kicker),h);
 return s;
}
window.addEventListener("monteir:aurora-ready",()=>{
 const view=q("view-studio"), prev=view?.querySelector(".mp-home");if(!prev||!window.MonteirPresets)return;
 const page=create("div","ml-landing");
 const top=create("header","ml-top"),brand=action("",()=>go("studio"),"ml-brand");
 brand.setAttribute("aria-label","MONTEIR AI: главная");
 brand.append(img("./assets/monteir-prism/emblem.svg"),create("b","","MONTEIR AI"));
 const nav=create("nav","ml-nav");
 nav.setAttribute("aria-label","Меню студии");
 nav.append(action("Работы",()=>jump("ml-work"),"ml-nav-link"),action("Режимы",()=>jump("ml-modes"),"ml-nav-link"),action("Студия",()=>go("create"),"ml-nav-link"),action("Помощь",()=>go("help"),"ml-nav-link"));
 const topActions=create("div","ml-top-actions");
 const search=action("",()=>{go("gallery");q("mx-query")?.focus({preventScroll:true});},"ml-search");
 search.setAttribute("aria-label","Поиск шаблонов");search.append(icon("search"));
 topActions.append(search,action("Создать",()=>go("create"),"ml-button ml-white","arrow"));top.append(brand,nav,topActions);

 const hero=create("section","ml-hero"), copy=create("div","ml-copy");
 const headline=create("h1","","Твоя идея. ");headline.append(create("em","","Твоя зимняя сказка."));
 const desc=create("p","ml-lead","Создавай фото, видео и музыку в новогодней студии MONTEIR.");
 const buttons=create("div","ml-actions");
 buttons.append(action("Открыть студию",()=>go("create"),"ml-button ml-white","arrow"),action("Смотреть работы",()=>jump("ml-work"),"ml-button ml-outline","play"));
 copy.append(create("p","ml-label","НОВОГОДНЯЯ ТВОРЧЕСКАЯ СТУДИЯ"),headline,desc,buttons);hero.append(copy);

 const modes=section("ml-modes","ЧТО МОЖНО СОЗДАТЬ","Идея становится","работой.");
 const tiles=create("div","ml-grid");
 const video=()=>{go("lab");document.querySelector('[data-lab-mode="textvideo"]')?.click();};
 const modesList=[
  ["Картинка","image",()=>go("image")],["Видео","video",video],["Музыка","music",()=>go("studio-song-editor")],["Инструменты","tools",()=>go("studio-ref-tools")]
 ];
 for(const [title,art,open] of modesList){
  const tile=action("",open,"ml-mode");tile.append(img(aPath+art+".webp"),create("strong","",title),icon("arrow"));tiles.append(tile);
 }modes.append(tiles);
 const counts=create("div","ml-counts");counts.setAttribute("aria-label","Что есть в студии");
 const countItems=[
  ["6","режимов","layers",()=>go("create")],
  [String(window.MonteirPresets.list().length),"образа","grid",()=>window.MonteirPresets.catalog()],
  ["3","референса","user",()=>go("studio-references")],
  ["1","студия","star",()=>go("create")]
 ];
 for(const [number,label,glyph,open] of countItems){
  const b=action("",open,"ml-stat"),c=create("span");c.append(create("strong","",number),create("small","",label));b.append(icon(glyph),c);counts.append(b);
 }
 const work=section("ml-work","ЗИМНЯЯ ПОДБОРКА","Готовые","образы.");
 const works=create("div","ml-works");
 for(const [id,title,file] of [["express","Северный экспресс","express"],["tree","У праздничной ёлки","tree"],["midnight","Новогодняя полночь","midnight"]]){
  const b=action("",()=>window.MonteirPresets.select(id),"ml-work-card");
  b.append(img(scenic+file+".webp"),create("span","",title));works.append(b);
 }work.append(works);
 const last=create("section","ml-closing"),tc=create("div","ml-closing-copy"),h=create("h2","ml-heading","Пусть идея ");h.append(create("em","","оживёт."));
 tc.append(create("p","ml-eyebrow","СДЕЛАЙ СВОЁ"),h,action("Открыть студию",()=>go("create"),"ml-button ml-white","arrow"));last.append(tc);
 page.append(top,hero,modes,counts,work,last);
 view.prepend(page);document.body.classList.add("ml-active");
 const sync=(id)=>document.body.classList.toggle("ml-is-landing",id==="studio");
 sync(document.querySelector(".nx-view:not([hidden])")?.dataset.view);
 window.addEventListener("nexus:route",ev=>sync(ev.detail));
},{once:true});
})();
