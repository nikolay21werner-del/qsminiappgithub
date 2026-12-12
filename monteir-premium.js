(()=>{
"use strict";
const q=s=>document.querySelector(s);
const el=(tag,cls="",value="")=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value)n.textContent=value;return n};
const link=(text,route,cls="nx-shortcut")=>{
 const b=el("button",cls,text);b.type="button";b.dataset.go=route;return b;
};
const badge=()=>el("span","mp-premium-badge","PREMIUM");
function pretty(bytes){return (bytes/1048576).toLocaleString("ru-RU",{maximumFractionDigits:1})+" МБ"}
function mount(host){
 const top=el("section","mp-premium-plaque");
 const kicker=el("p","mp-premium-kicker","ЛИЧНАЯ СТУДИЯ");kicker.prepend(badge());
 top.append(kicker,el("h3","","Premium владельца"),el("p","","Расширенное хранилище, закрепление и архив работ. Без подписки, списаний и передачи файлов на сервер."));
 const stats=el("section","nx-media-panel mp-premium-stats"), metrics=el("div","mp-premium-metrics");
 const summ=(title)=>{const a=el("div"),value=el("strong","","—");a.append(el("small","",title),value);metrics.append(a);return value};
 const works=summ("Работ"), pinned=summ("Закреплено"), space=summ("Занято");
 const status=el("p","nx-note"), bar=el("progress");bar.max=96*1048576;bar.value=0;bar.setAttribute("aria-label","Занято локальное хранилище");
 const actions=el("div","au-local-actions");actions.append(link("Мои работы","creations","nx-studio-action"),link("Черновики","projects"));
 stats.append(el("h3","","Работы на устройстве"),metrics,bar,status,actions);
 const info=el("section","nx-media-panel mp-premium-status");
 const dl=el("dl","au-account-facts");
 const stat=(title)=>{const value=el("dd","","Проверяем…");dl.append(el("dt","",title),value);return value};
 const photo=stat("Генерация фото"), media=stat("Облачные видео и музыка");
 dl.append(el("dt","","Платная подписка"),el("dd","","Не подключена"));
 info.append(el("h3","","Доступ к моделям"),dl,el("p","nx-note","Premium не включает лимиты чужих моделей. Перед запуском доступ проверяется отдельно."));
 host.replaceChildren(top,stats,info);
 let refresh=0;
 async function paint(){
  const rev=++refresh;
  try{
   const data=await window.MonteirLocalPhotos.stats();
   if(refresh!==rev)return;
   works.textContent=data.active+" / "+data.limit;
   pinned.textContent=String(data.pinned);space.textContent=pretty(data.bytes);
   bar.max=data.maxBytes;bar.value=data.bytes;
   status.textContent=data.trash?"В корзине: "+data.trash+". Файлы в корзине тоже занимают место.":"До "+data.limit+" файлов и "+pretty(data.maxBytes)+" суммарно. Ничего не удаляется автоматически.";
  }catch{if(refresh===rev)status.textContent="Не удалось прочитать локальное хранилище."}
 }
 let cloudSeq=0;
 async function getAccess(target,url,rev){
  try{
   const r=await fetch(url,{headers:{Accept:"application/json"},cache:"no-store",credentials:"same-origin"});
   if(!r.ok)throw Error();
   const data=await r.json();if(rev!==cloudSeq)return;
   target.textContent=data.enabled===true?"Провайдер включён · доступ проверяется при запуске":"Не подключено";
  }catch{if(rev===cloudSeq)target.textContent="Не удалось проверить"}
 }
 function check(){
  const rev=++cloudSeq;
  Promise.allSettled([getAccess(photo,"/api/monteir/free-image",rev),getAccess(media,"/api/ai/reels",rev)]);
 }
 window.addEventListener("nexus:route",e=>{if(e.detail==="studio-premium"){void paint();check()}});
 const screen=host.closest("[data-view]");
 if(screen&&!screen.hidden){void paint();check()}
}
window.addEventListener("monteir:aurora-ready",()=>{
 const host=q("#mp-premium-cabinet");if(!host||!document.body.classList.contains("monteir-aurora"))return;
 document.body.classList.add("monteir-premium");
 mount(host);
});
})();
