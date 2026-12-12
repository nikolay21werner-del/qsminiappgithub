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
    css.rel="stylesheet"; css.href="./monteir-aurora.css?v=aurora-winter-account-1";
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
  label("#view-creations .nx-subhead h2","Мои работы");
  label("#au-history-note","Файлы локальной студии хранятся на этом устройстве. Ссылки от внешних сервисов могут истечь.");
  label("#view-reels .nr-hero h3","Северный экспресс");
  label("#nx-splash .ms-kicker","СЕВЕРНОЕ СИЯНИЕ");
  label('.nx-tabbar [data-go="gallery"] span',"Шаблоны");
  label('.nx-tabbar [data-go="chat"] span',"ИИ-чат");
  const q=(sel)=>document.querySelector(sel);
  const filter=(type)=>{
    window.NexusUI.screen("gallery");
    q('#view-gallery [data-mx-filter="'+type+'"]')?.click();
  };
  const make=(tag,cls,content)=>{const el=document.createElement(tag);el.className=cls;if(content)el.textContent=content;return el;};
  const action=(tag,caption,description,kind,click)=>{
    const b=make("button","au-start-card au-start-card--"+kind);b.type="button";
    b.append(make("span","au-start-card-kicker",tag),make("strong","",caption),make("small","",description),make("span","au-start-arrow","↗"));
    b.lastChild.setAttribute("aria-hidden","true");b.addEventListener("click",click);return b;
  };
  const start=make("section","au-start");
  start.setAttribute("aria-label","Выбери, с чего начать");
  const cards=make("div","au-start-grid");
  cards.append(action("ПО ШАБЛОНУ","Повторить образ","Выбери сюжет и добавь фото","preset",()=>filter("all")),
               action("С НУЛЯ","Создать своё","Фото, видео или музыка по твоей идее","create",()=>window.NexusUI.screen("create")));
  start.append(make("h3","","С чего начнём?"),cards);
  q("#view-studio .ms-collection-banner")?.after(start);
  const quick=q("#view-studio .ms-quick-row");
  if(quick){
    const labels=[["Фото","image","#i-star"],["Видео","reels","#i-play"],["Музыка","music","#i-wave"],["ИИ-чат","chat","#i-inf"]];
    quick.replaceChildren(...labels.map(([name,view,icon])=>{
      const b=make("button","");b.type="button";b.dataset.go=view;
      const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
      svg.setAttribute("class","nx-icon");svg.setAttribute("aria-hidden","true");
      const use=document.createElementNS(svg.namespaceURI,"use");use.setAttribute("href",icon);svg.append(use);b.append(svg,make("span","",name));return b;
    }));
  }
  const routeToGallery=(e,type)=>{e.preventDefault();e.stopImmediatePropagation();filter(type);};
  for(const b of document.querySelectorAll("#view-studio [data-mo-open], #view-gallery .ms-gallery-feature")){
    b.addEventListener("click",e=>routeToGallery(e,b.classList.contains("ms-collection-banner")||b.classList.contains("ms-gallery-feature")?"winter":b.dataset.moOpen),true);
  }
  q("#qw-search-form")?.addEventListener("submit",e=>{
    e.preventDefault();e.stopImmediatePropagation();const value=q("#qw-search")?.value||"";
    filter("all");const input=q("#mx-query");if(input){input.value=value;input.dispatchEvent(new Event("input",{bubbles:true}));}
  },true);
  const materials=q("#view-materials .ms-screen-intro");
  if(materials){
    const clean=make("button","nx-studio-action","Открыть шаблоны MONTEIR");clean.type="button";
    clean.addEventListener("click",()=>filter("all"));materials.after(clean);clean.classList.add("au-clean-gallery");
    const title=materials.querySelector("strong"), copy=materials.querySelector("p");
    if(title)title.textContent="Шаблоны MONTEIR";
    if(copy)copy.textContent="В личной студии доступны только иллюстрации и сценарии MONTEIR.";
  }
  const sub=q("#view-studio .ms-collection-copy");
  const summary=make("p","au-hero-note","Портреты, поезд в снегу и праздничные истории.");
  if(sub)sub.insertBefore(summary,sub.lastElementChild);
  const films=[["holiday-tree","tree","У ёлки"],["holiday-express","express","Северный экспресс"],["holiday-midnight","midnight","Полночь"]];
  const row=make("div","au-feature-row");
  for(const [preset,art,title] of films){
    const card=make("button","");card.type="button";
    card.addEventListener("click",()=>window.dispatchEvent(new CustomEvent("nexus:select-template",{detail:preset})));
    const image=document.createElement("img");image.src="./assets/monteir-holiday/"+art+".webp";image.alt="";
    card.append(image,make("b","",title));row.append(card);
  }
  q("#mo-home-media-grid")?.after(row);
  window.dispatchEvent(new Event("monteir:aurora-ready"));
  for(const method of ["setHeaderColor","setBackgroundColor","setBottomBarColor"]){
    try{if(typeof tg[method]==="function")tg[method]("#070c1e");}catch{}
  }
 }).catch(()=>{}).finally(()=>clearTimeout(timeout));
})();
