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
function panel(id,items){const root=q(id);root.replaceChildren(...items);return root}
function wire(){
 if(!presets())return;
 document.body.classList.add("px-enabled");
 const profile=q("view-profile");
 const service=q("mr-services");
 const additions=n("div","","mr-option-list px-service-extras");
 additions.append(
  card("Шаблоны MONTEIR","Образ из каталога и своё фото","grid",()=>presets().catalog()),
  card("Астрология","Натальная карта и совместимость","star",()=>go("px-astro"))
 );
 service?.append(additions);
 const work=profile?.querySelector(".au-profile-panel");
 const links=n("div","","px-profile-links");
 links.append(
  card("История","Работы и сохранённые разборы","list",()=>go("px-history")),
  card("Астрология","Карта рождения и совместимость","star",()=>go("px-astro"))
 );
 work?.append(links);
 panel("px-sections-ui",sections.map(([title,route,icon,detail])=>card(title,detail,icon,()=>go(route))));
 panel("px-worlds-ui",[
  card("Мир нейросетей","Генерация фото, видео, звука и чаты","grid",()=>go("studio")),
  card("Мир астрологии","Карта рождения и совместимость","star",()=>go("px-astro")),
 ]);
 const hist=n("div","","px-hist-target");
 panel("px-history-ui",[
  card("Нейросети","Фото, видео и музыка из этой студии","grid",()=>go("creations")),
  card("Астрология","Сохранённые локальные разборы","star",()=>{go("px-astro");window.MonteirAstro?.open("history")}),
  hist
 ]);
 const setTab=(group,active)=>{for(const t of group.children)t.setAttribute("aria-pressed",String(t===active))};
 const feedItems=n("div","","px-feed-state"), filters=n("div","","px-chips");
 const showFeed=(target)=>feedItems.replaceChildren(n("h3",target==="base"?"Публичная лента ещё не подключена":"Подписок пока нет"),n("p",target==="base"?"Сейчас работы доступны только вам. Посмотрите коллекцию своих шаблонов MONTEIR.":"На тестовой версии подписки на авторов не включены.","px-muted"),button("Открыть каталог",()=>presets().catalog(),"px-gold"));
 for(const [id,title] of [["base","Лента"],["follow","Подписки"]]){
  const b=button(title,()=>{setTab(filters,b);showFeed(id)},"px-chip");b.setAttribute("aria-pressed",String(id==="base"));filters.append(b)
 }
 panel("px-feed-ui",[filters,feedItems]);showFeed("base");

}
window.addEventListener("monteir:aurora-ready",wire,{once:true});
})();
