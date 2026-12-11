(()=>{
"use strict";
const q=id=>document.getElementById(id);
const tg=window.Telegram?.WebApp;
const defs=Object.freeze([
 {id:"iphone",title:"Портрет как с iPhone",kind:"photo",tile:0,subject:"person",desc:"Естественная мобильная фотография с мягким светом. Можно продолжить в видео 9:16.",prompt:"Natural modern smartphone portrait, soft window light, realistic skin detail, simple dark background.",motion:"push"},
 {id:"night-drive",title:"Ночной город",kind:"video",tile:1,subject:"vehicle",desc:"Оживи своё фото машины: отражения мокрого асфальта и плавный проезд камеры.",prompt:"Cinematic night city, subtle purple neon reflections, slow lateral tracking, the car remains unmodified and still.",motion:"pan"},
 {id:"golden-hour",title:"Золотой час",kind:"video",tile:2,subject:"person",desc:"Лёгкое движение камеры и тёплый свет. Подходит для вертикального ролика из одного кадра.",prompt:"Golden-hour light, gentle wind and subtle, realistic motion, editorial styling, no sudden changes.",motion:"push"},
 {id:"noir",title:"Чёрно-белый нуар",kind:"photo",tile:3,subject:"person",desc:"Контрастный портрет с чётким боковым светом и спокойным фоном.",prompt:"Black-and-white editorial portrait, high contrast, sharply lit cheek and deep shadows, natural facial features.",motion:"still"},
 {id:"product",title:"Рекламный кадр",kind:"photo",tile:4,subject:"product",desc:"Фото товара с дорогим светом. Загрузить можно собственный снимок продукта.",prompt:"High-end product photography, dark stone display, warm rim lighting, editorial shadows; preserve exact product shape and all original markings.",motion:"still"},
 {id:"deep-g-house",title:"G House для Reels",kind:"music",tile:5,subject:"person",desc:"Инструментальный трек: 124 BPM, глубокий бас и упругие гаражные барабаны.",prompt:"Instrumental dark G House, 124 BPM, deep bouncy bassline, tight garage drums, sparse synth stabs, punchy intro for a short reel, no vocals.",motion:"push"}
]);
const byId=new Map(defs.map(x=>[x.id,x]));
const kinds={photo:"Фото",video:"Видео",music:"Музыка"};
let referralsEnabled=false;
const trustedUser=tg?.initData&&Number.isSafeInteger(tg?.initDataUnsafe?.user?.id)?String(tg.initDataUnsafe.user.id):"guest";
const key="qn-creative-v1:"+trustedUser;
const list=q("mx-trends"), detail=q("mx-template"), historyBox=q("mx-history");
if(!list||!detail||!historyBox)return;
let filter="all", historyFilter="all", query="", selected="iphone";
let personal={saved:[],history:[]};
try{
 const raw=JSON.parse(localStorage.getItem(key)||"{}");
 personal.saved=Array.isArray(raw?.saved)?[...new Set(raw.saved.filter(id=>byId.has(id)))]:[];
 personal.history=Array.isArray(raw?.history)?raw.history.filter(x=>x&&typeof x.id==="string"&&Number.isFinite(x.created)&&safeURL(x.url)).slice(0,40):[];
}catch{}
function safeURL(raw){
 try{const u=new URL(String(raw));return u.protocol==="https:"&&!u.port&&!u.username&&!u.password&&!u.hash&&/^(?:[a-z0-9-]+\.)?fal\.media$/i.test(u.hostname)&&u.pathname.startsWith("/files/")?u.href:null;}
 catch{return null;}
}
function persist(){try{localStorage.setItem(key,JSON.stringify(personal));}catch{}}
function el(tag,cls,value){
 const n=document.createElement(tag);if(cls)n.className=cls;if(value!=null)n.textContent=value;return n;
}
function button(label,cls,click){
 const b=el("button",cls,label);b.type="button";b.addEventListener("click",click);return b;
}
function favorite(t){
 return personal.saved.includes(t.id);
}
function toggle(t){
 personal.saved=favorite(t)?personal.saved.filter(x=>x!==t.id):personal.saved.concat(t.id);
 persist();renderGrid();if(!detail.closest("[data-view]").hidden)renderDetail();
}
function paintCards(target,items){
 const frag=document.createDocumentFragment();
 for(const t of items){
  const card=el("article","mx-template-card");
  const open=button(null,"mx-card-body",()=>select(t.id));open.setAttribute("aria-label","Открыть шаблон: "+t.title);
  const photo=el("span","mx-photo mx-tile-"+t.tile);photo.setAttribute("aria-hidden","true");
  const name=el("span","mx-card-txt");name.append(el("strong",null,t.title),el("small",null,kinds[t.kind]+" · "+(t.kind==="music"?"Аудио":"9:16")));
  open.append(photo,name);card.append(open);
  const keep=button(favorite(t)?"★":"☆","mx-fave",()=>{
    toggle(t);target.querySelector('[data-fave="'+t.id+'"]')?.focus({preventScroll:true});
  });
  keep.dataset.fave=t.id;keep.setAttribute("aria-label","В избранное: "+t.title);keep.setAttribute("aria-pressed",String(favorite(t)));
  card.append(keep);frag.append(card);
 }
 target.replaceChildren(frag);
}

function renderGrid(){
 const items=defs.filter(t=>(filter==="all"||filter===t.kind||(filter==="saved"&&favorite(t)))&&
   (!query||(t.title+" "+t.desc+" "+kinds[t.kind]).toLowerCase().includes(query)));

 paintCards(list,items);paintCards(q("mx-home-trends"),defs.slice(0,2));q("mx-empty").hidden=items.length>0;
}
function highlight(){
 const u=new URL(location.href), fromParam=u.searchParams.get("trend");
 const fromTelegram=String(tg?.initDataUnsafe?.start_param||"").replace(/^trend_/,"");
 return byId.get(fromParam)||byId.get(fromTelegram)||byId.get(selected)||defs[0];
}
function select(id){
 if(!byId.has(id))return;selected=id;
 const u=new URL(location.href);u.searchParams.set("trend",id);history.replaceState(history.state,"",u);
 window.NexusUI.screen("trend");
}
const presetInfo=t=>({title:t.title,kind:t.kind,subject:t.subject,prompt:t.prompt,motion:t.motion});
function usePreset(t){
 window.NexusUI.screen("reels");
 window.dispatchEvent(new CustomEvent("nexus:reels-preset",{detail:presetInfo(t)}));
}
function templateURL(id){
 return "https://t.me/QUANTSIGNAL_AI_BOT?start=trend_"+encodeURIComponent(id);
}
async function share(url,title,note){
 if(navigator.share){try{await navigator.share({title,url});return;}catch(e){if(e.name==="AbortError")return;}}
 if(navigator.clipboard?.writeText){try{await navigator.clipboard.writeText(url);note.textContent="Ссылка скопирована.";return;}catch{}}
 const field=el("input","nx-input");field.readOnly=true;field.value=url;field.setAttribute("aria-label","Ссылка для копирования");
 note.replaceChildren(document.createTextNode("Скопируй ссылку: "),field);field.focus();field.select();
}
function renderDetail(){
 const t=highlight();selected=t.id;q("mx-template-heading").textContent=t.title;
 const photo=el("div","mx-photo mx-tile-"+t.tile);photo.setAttribute("aria-hidden","true");
 const about=el("p",null,t.desc), meta=el("small","mx-kicker",kinds[t.kind]+" / "+(t.kind==="music"?"АУДИО":"ВЕРТИКАЛЬНЫЙ ФОРМАТ 9:16"));
 const note=el("p","mx-note");note.setAttribute("role","status");
 const actions=el("div","mx-detail-actions");
 actions.append(button("В избранное"+(favorite(t)?" ★":""),"nx-shortcut",()=>toggle(t)),
                button("Поделиться ›","nx-shortcut",()=>void share(templateURL(t.id),t.title,note)));
 detail.replaceChildren(photo,meta,about,button("Использовать шаблон","nx-studio-action",()=>usePreset(t)),actions,note);
}
function historyLabel(kind){
 return ({portrait:"Портрет",image:"Изображение",video:"Видео",music:"Музыка",mix:"Готовый MP4"})[kind]||"Генерация";
}
function renderHistory(){
 if(!personal.history.length){
  historyBox.replaceChildren(el("p","mx-empty","Здесь появятся готовые фото, видео и музыка. Пока работ нет."));
  return;
 }
 const frag=document.createDocumentFragment(), now=Date.now();
 const kindMap={portrait:"image",image:"image",video:"video",mix:"video",music:"music"};
 const filtered=personal.history.filter(x=>historyFilter==="all"||historyFilter===kindMap[x.kind]);
 if(!filtered.length){historyBox.replaceChildren(el("p","mx-empty","В этом разделе пока нет результатов."));return;}
 for(const x of filtered){
  const row=el("article","mx-row-history"), url=safeURL(x.url), expired=now-x.created>=60*60*1000;
  row.append(el("strong",null,historyLabel(x.kind)),el("small",null,new Date(x.created).toLocaleString("ru-RU")+(expired?" · ссылка могла истечь":" · готово")));
  const actions=el("div","mx-row-history-actions");
  if(url&&!expired){const a=el("a",null,"Открыть файл ›");a.href=url;a.target="_blank";a.rel="noopener noreferrer";actions.append(a);}
  actions.append(button("Убрать из истории","mx-link",()=>{
   personal.history=personal.history.filter(y=>y.id!==x.id);persist();renderHistory();
  }));row.append(actions);frag.append(row);
 }
 historyBox.replaceChildren(frag);
}
rootListeners();
function rootListeners(){
 q("mx-query").addEventListener("input",e=>{query=e.target.value.trim().toLowerCase();renderGrid();});
 document.querySelectorAll("[data-mx-filter]").forEach(b=>b.addEventListener("click",()=>{
  filter=b.dataset.mxFilter;document.querySelectorAll("[data-mx-filter]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));renderGrid();
 }));
 document.querySelectorAll("[data-mx-preset]").forEach(b=>b.addEventListener("click",()=>select(b.dataset.mxPreset)));
 document.querySelectorAll("[data-mx-reels]").forEach(b=>b.addEventListener("click",()=>{
  window.dispatchEvent(new CustomEvent("nexus:reels-preset",{detail:{title:b.dataset.mxReels==="photo"?"Редактировать фото":"Из фото в видео",kind:b.dataset.mxReels==="photo"?"photo":"video",subject:"person",prompt:"",motion:"push"}}));
 }));
 document.querySelectorAll("[data-mx-history]").forEach(b=>b.addEventListener("click",()=>{
  historyFilter=b.dataset.mxHistory;document.querySelectorAll("[data-mx-history]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));renderHistory();
 }));
 q("mx-invite-share").addEventListener("click",()=>void shareInvite());
 window.addEventListener("nexus:route",e=>{
  if(e.detail==="trend")renderDetail();
  else if(e.detail==="creations")renderHistory();
  else if(e.detail==="invite")void loadReferrals();
 });
 window.addEventListener("nexus:creation",e=>{
  const d=e.detail, u=safeURL(d?.url);
  if(!u||!["portrait","image","video","music","mix"].includes(d?.kind))return;
  const id=typeof crypto?.randomUUID==="function"?crypto.randomUUID():String(Date.now())+"-"+String(Math.random());
  personal.history=[{id,kind:d.kind,url:u,created:Date.now()},...personal.history.filter(x=>x.url!==u)].slice(0,40);
  persist();if(!historyBox.closest("[data-view]").hidden)renderHistory();
 });
}
async function refPost(action){
 const r=await fetch("/api/ai/media?view=referrals",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,initData:tg?.initData||""}),cache:"no-store"});
 if(!r.ok)throw Error("Реферальные ссылки пока недоступны.");
 return r.json();
}
async function loadReferrals(){
 try{
  const c=await fetch("/api/ai/media?view=referrals",{cache:"no-store"});referralsEnabled=c.ok&&Boolean((await c.json()).enabled);
  if(!referralsEnabled){q("mx-referral-count").textContent="Обычной ссылкой на бота уже можно поделиться.";return;}
  if(!tg?.initData){q("mx-referral-count").textContent="Открой Mini App в Telegram, чтобы получить персональную ссылку.";return;}
  const s=await refPost("status");
  if(Number.isSafeInteger(s.count)&&s.count>=0)q("mx-referral-count").textContent="Приглашённых: "+s.count+". Бонусы пока не начисляются.";
 }catch(e){q("mx-referral-count").textContent="Не удалось проверить приглашения.";}
}
async function shareInvite(){
 const button=q("mx-invite-share"), note=q("mx-share-note");
 button.disabled=true;
 try{
  let u="https://t.me/QUANTSIGNAL_AI_BOT";
  if(referralsEnabled&&tg?.initData){
    const value=await refPost("invite");
    if(!/^https:\/\/t\.me\/QUANTSIGNAL_AI_BOT\?start=ref_[a-zA-Z0-9_-]{20}$/.test(value.link||""))throw Error("Не получили персональную ссылку.");
    u=value.link;await navigator.clipboard?.writeText?.(u).catch(()=>{});
    const p=document.createElement("a");p.href=u;p.textContent="Открыть персональную ссылку ›";note.replaceChildren(p);
    if(tg?.openTelegramLink)tg.openTelegramLink("https://t.me/share/url?url="+encodeURIComponent(u));
    else await share(u,"QUANT NEXUS",note);
  }else await share(u,"QUANT NEXUS",note);
 }catch(e){note.textContent=e.message;}finally{button.disabled=false;}
}
window.addEventListener("nexus:select-template",e=>select(e.detail));
renderGrid();
if(!q("view-invite").hidden)void loadReferrals();
if(!detail.closest("[data-view]").hidden)renderDetail();
if(!historyBox.closest("[data-view]").hidden)renderHistory();
const start=String(tg?.initDataUnsafe?.start_param||"").replace(/^trend_/,"");
if(start&&byId.has(start)&&!new URL(location.href).searchParams.has("screen"))select(start);
})();