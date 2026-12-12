(()=>{
"use strict";
const tg=window.Telegram?.WebApp, initData=tg?.initData;
if(typeof initData!=="string"||!initData||initData.length>10000)return;
const controller=new AbortController();
const timeout=setTimeout(()=>controller.abort(),3500);
fetch("/api/monteir/aurora-theme",{method:"POST",cache:"no-store",credentials:"same-origin",signal:controller.signal,headers:{"Content-Type":"application/json"},body:JSON.stringify({initData})})
 .then(r=>r.ok?r.json():null)
 .then(async state=>{
  if(state?.aurora!==true)return;
  // Do not alter the page unless the stylesheet reached the client.
  await new Promise((resolve,reject)=>{
    const css=document.createElement("link");
    css.rel="stylesheet"; css.href="./monteir-aurora.css?v=aurora-1";
    const timer=setTimeout(()=>{css.remove();reject();},3000);
    css.onload=()=>{clearTimeout(timer);resolve();};
    css.onerror=()=>{clearTimeout(timer);css.remove();reject();};
    document.head.append(css);
  });
  const label=(selector,text)=>{const el=document.querySelector(selector);if(el)el.textContent=text;};
  document.body.classList.add("monteir-aurora");
  label("#view-studio .ms-wordmark small","СЕВЕРНОЕ СИЯНИЕ");
  label("#view-studio .ms-home-heading h2","Твоя творческая студия");
  label("#view-studio .ms-collection-copy small","ЗИМНЯЯ КОЛЛЕКЦИЯ");
  label("#view-studio .ms-collection-copy strong","Северное сияние");
  label("#view-studio .ms-collection-copy > span","Открыть коллекцию →");
  label("#mo-home-media-title","Зимние премьеры");
  label("#view-image .nx-subhead p","MONTEIR AI / ФОТОСТУДИЯ");
  label("#view-reels .nr-hero h3","Северный экспресс");
  label("#nx-splash .ms-kicker","СЕВЕРНОЕ СИЯНИЕ");
  label('.nx-tabbar [data-go="gallery"] span',"Шаблоны");
  label('.nx-tabbar [data-go="chat"] span',"ИИ-чат");
  const video=document.querySelector("#view-studio .ms-quick-row :is([data-mo-open='video'],[data-go='materials'])");
  if(video){const action=video.cloneNode(true);delete action.dataset.moOpen;action.dataset.go="reels";const caption=action.querySelector("span");if(caption)caption.textContent="Видео";video.replaceWith(action);}
  const sub=document.querySelector("#view-studio .ms-collection-copy");
  const summary=document.createElement("p");summary.className="au-hero-note";
  summary.textContent="Портреты, поезд в снегу и праздничные истории.";
  if(sub)sub.insertBefore(summary,sub.lastElementChild);
  const films=[["holiday-tree","tree","У ёлки"],["holiday-express","express","Северный экспресс"],["holiday-midnight","midnight","Полночь"]];
  const row=document.createElement("div");row.className="au-feature-row";
  for(const [preset,art,title] of films){
    const card=document.createElement("button");card.type="button";card.addEventListener("click",()=>window.dispatchEvent(new CustomEvent("nexus:select-template",{detail:preset})));
    const image=document.createElement("img");image.src="./assets/monteir-holiday/"+art+".webp";image.alt="";
    const name=document.createElement("b");name.textContent=title;
    card.append(image,name);row.append(card);
  }
  document.querySelector("#mo-home-media-grid")?.after(row);
  for(const method of ["setHeaderColor","setBackgroundColor","setBottomBarColor"]){
    try{if(typeof tg[method]==="function")tg[method]("#070c1e");}catch{}
  }
 }).catch(()=>{}).finally(()=>clearTimeout(timeout));
})();
