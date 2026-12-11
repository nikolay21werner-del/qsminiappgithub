(() => {
"use strict";
const q=id=>document.getElementById(id);
const grid=q("mo-media-grid"), status=q("mo-media-status"), more=q("mo-media-more"), dialog=q("mo-media-dialog"), player=q("mo-media-player"), close=q("mo-media-close");
const homeGrid=q("mo-home-media-grid"), homeStatus=q("mo-home-media-status");
let opener=null;
const prefix="/assets/monteir-gallery/";
const names={matrix:"Matrix Promts",goddess:"GODDESS PROMPTS"};
let catalogue=null, source="all", kind="all", visible=24, inflight=false;
const valid=i=>i&&Object.hasOwn(names,i.source)&&/^[1-9]\d{0,7}-[1-9]\d{0,2}$/.test(i.id)&&["photo","video"].includes(i.kind);
function mediaPath(i,poster=false){return prefix+i.source+"/"+i.id+(poster&&i.kind==="video"?"-poster.webp":i.kind==="video"?".mp4":".webp");}
function open(i,from){
 opener=from;
 const image=i.kind==="photo";
 const element=document.createElement(image?"img":"video");
 if(image){element.alt="Фото из "+names[i.source];}
 else{element.controls=true;element.playsInline=true;element.preload="metadata";element.poster=mediaPath(i,true);}
 element.src=mediaPath(i);
 element.addEventListener("error",()=>{const p=document.createElement("p");p.textContent="Не удалось загрузить файл.";player.replaceChildren(p);},{once:true});
 q("mo-media-caption").textContent=names[i.source]+" · "+i.id.split("-")[0];
 player.replaceChildren(element);
 if(typeof dialog.showModal==="function")dialog.showModal();else dialog.setAttribute("open","");
 close.focus();
}
function dismiss(){if(typeof dialog.close==="function")dialog.close();else{dialog.removeAttribute("open");player.replaceChildren();}}
close.addEventListener("click",dismiss);
dialog.addEventListener("close",()=>{player.replaceChildren();if(opener?.isConnected&&!opener.closest("[hidden]"))opener.focus({preventScroll:true});opener=null;});
dialog.addEventListener("click",e=>{if(e.target===dialog)dismiss();});
function makeCard(i){
 const card=document.createElement("button");card.type="button";card.className="mo-media-card";
 const picture=document.createElement("img");picture.src=mediaPath(i,true);picture.alt="";picture.loading="lazy";picture.decoding="async";picture.width=360;picture.height=360;
 const label=document.createElement("span");label.className="mo-media-label";label.textContent=(i.kind==="video"?"▶ Видео":"Фото")+" · "+names[i.source];
 card.append(picture,label);card.setAttribute("aria-label",label.textContent+", № "+i.id.replace("-","."));card.addEventListener("click",()=>open(i,card));
 return card;
}
function renderHome(){
 if(homeGrid.childElementCount)return;
 const take=(s,k)=>catalogue.find(i=>i.source===s&&i.kind===k);
 const picks=[take("matrix","photo"),take("matrix","video"),take("goddess","photo"),take("goddess","video")].filter(Boolean);
 homeGrid.replaceChildren(...picks.map(makeCard));
 homeStatus.textContent=catalogue.filter(i=>i.kind==="photo").length+" фото и "+catalogue.filter(i=>i.kind==="video").length+" видео";
}
function render(){
 if(!catalogue)return;
 renderHome();
 const items=catalogue.filter(i=>(source==="all"||i.source===source)&&(kind==="all"||i.kind===kind));
 const active=items.slice(0,visible);
 grid.replaceChildren(...active.map(makeCard));
 status.textContent=items.length?("Показано "+active.length+" из "+items.length):"В этой подборке нет файлов.";
 more.hidden=active.length>=items.length;
}
async function load(){
 if(catalogue){render();return;}if(inflight)return;
 inflight=true;status.textContent="Загружаем коллекции…";
 try{
  const res=await fetch(prefix+"catalog.json");
  if(!res.ok)throw Error("media_index_unavailable");
  const x=await res.json();if(!Array.isArray(x))throw Error("media_index_invalid");
  catalogue=x.filter(valid);render();
 }catch{
  homeStatus.textContent="Не удалось загрузить превью. Попробуй «Смотреть все».";
  status.replaceChildren(document.createTextNode("Не удалось открыть коллекции. "));
  const retry=document.createElement("button");retry.type="button";retry.className="nx-shortcut";retry.textContent="Повторить";retry.onclick=()=>void load();status.append(retry);
 }finally{inflight=false;}
}
for(const button of document.querySelectorAll("[data-mo-source],[data-mo-kind]"))button.addEventListener("click",()=>{
 const isSource=button.hasAttribute("data-mo-source");
 if(isSource)source=button.dataset.moSource;else kind=button.dataset.moKind;
 for(const other of document.querySelectorAll(isSource?"[data-mo-source]":"[data-mo-kind]"))other.setAttribute("aria-pressed",String(other===button));
 visible=24;render();
});
more.addEventListener("click",()=>{const count=visible;visible+=24;render();grid.children[count]?.focus({preventScroll:true});});
for(const b of document.querySelectorAll("[data-mo-open]"))b.addEventListener("click",()=>{
 source="all";kind=b.dataset.moOpen;visible=24;
 for(const x of document.querySelectorAll("[data-mo-source]"))x.setAttribute("aria-pressed",String(x.dataset.moSource===source));
 for(const x of document.querySelectorAll("[data-mo-kind]"))x.setAttribute("aria-pressed",String(x.dataset.moKind===kind));
 window.NexusUI.screen("materials");
});
window.addEventListener("nexus:route",e=>{
 if(dialog.open)dismiss();
 if(e.detail==="materials"||e.detail==="studio")void load();
});
if(!q("view-materials").hidden||!q("view-studio").hidden)void load();
})();
