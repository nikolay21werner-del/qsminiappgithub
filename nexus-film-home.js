(()=>{
"use strict";
const q=id=>document.getElementById(id), deck=q("qx-deck");
if(!deck)return;
const scenes=[
 {label:"NEXUS / PHOTO STUDIO",title:["Идея.","Кадр. Кино."],description:"Создай портрет с кинематографичным светом по своему фото.",id:"iphone"},
 {label:"NEXUS / VIDEO STUDIO",title:["Фото.","Теперь кино."],description:"Оживи один кадр. Преврати его в вертикальный ролик 9:16.",id:"night-drive"},
 {label:"NEXUS / SOUND STUDIO",title:["Твой звук.","Твой стиль."],description:"Собери свой трек с глубоким басом, вокалом или без.",id:"deep-g-house"}
];
let scene=0, pointer=null;
function paint(next){
 scene=(next+scenes.length)%scenes.length;const d=scenes[scene];
 deck.dataset.scene=String(scene);q("qx-scene-label").textContent=d.label;
 q("qx-scene-title").replaceChildren(document.createTextNode(d.title[0]),document.createElement("br"),document.createTextNode(d.title[1]));
 q("qx-scene-desc").textContent=d.description;q("qx-scene-count").textContent="0"+(scene+1)+" / 03";
 for(const b of deck.querySelectorAll("[data-qx-scene]")){if(Number(b.dataset.qxScene)===scene)b.setAttribute("aria-current","true");else b.removeAttribute("aria-current");}
}
deck.querySelectorAll("[data-qx-scene]").forEach(b=>b.addEventListener("click",()=>paint(Number(b.dataset.qxScene))));
deck.addEventListener("keydown",e=>{
 if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();paint(scene+(e.key==="ArrowRight"?1:-1));}
});
deck.addEventListener("pointerdown",e=>{if(e.pointerType!=="mouse"&&!e.target.closest("button"))pointer={id:e.pointerId,x:e.clientX,y:e.clientY};});
deck.addEventListener("pointercancel",()=>{pointer=null;});
deck.addEventListener("pointerup",e=>{
 if(pointer?.id!==e.pointerId)return;
 const x=e.clientX-pointer.x,y=e.clientY-pointer.y;pointer=null;
 if(Math.abs(x)>42&&Math.abs(x)>Math.abs(y)*1.3)paint(scene+(x<0?1:-1));
});
q("qx-scene-open").addEventListener("click",()=>window.dispatchEvent(new CustomEvent("nexus:select-template",{detail:scenes[scene].id})));

const tg=window.Telegram?.WebApp;
const user=tg?.initData&&Number.isSafeInteger(tg?.initDataUnsafe?.user?.id)?tg.initDataUnsafe.user.id:"guest";
const key="qn:studio:drafts:v1:"+user, list=q("qx-drafts");
const kinds={textimage:"Фото",portrait:"Редактирование фото",textvideo:"Видео",refvideo:"Видео по референсам",music:"Музыка"};
let rows=[], current=null;
try{
 const decoded=JSON.parse(localStorage.getItem(key)||"[]");
 if(Array.isArray(decoded))rows=decoded.filter(x=>x&&typeof x.id==="string"&&x.prompt&&typeof x.prompt==="string").slice(0,20);
}catch{}
const el=(tag,cls,t)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(t!=null)a.textContent=t;return a;};
const button=(txt,fn)=>{const b=el("button","nx-shortcut",txt);b.type="button";b.addEventListener("click",fn);return b;};
function save(){
 try{localStorage.setItem(key,JSON.stringify(rows));return true;}catch{return false;}
}
function count(){
 q("qx-project-count").textContent=rows.length?"Черновиков: "+rows.length:"Черновики на этом устройстве";
}
function loadDraft(d){
 if(!window.NexusLabDraft?.load(d)){
  window.NexusUI.screen("lab");q("qx-draft-status").textContent="Дождись завершения текущего задания, чтобы открыть черновик.";return;
 }
 current=d?.id||null;
 window.NexusUI.screen("lab");
 q("qx-draft-status").textContent=d?.id?"Черновик открыт. Для нового запуска понадобятся исходные файлы заново.":"Новый проект.";
}
function draw(){
 count();
 if(!rows.length){list.replaceChildren(el("p","mx-empty","Черновиков пока нет. Сохрани идею из ИИ-лаборатории."));return;}
 const frag=document.createDocumentFragment();
 for(const x of rows){
  const card=el("article","qx-draft"), title=String(x.prompt).trim().split("\n")[0].slice(0,58);
  const info=(kinds[x.mode]||"Студия")+(Number.isFinite(x.updated)?" · "+new Date(x.updated).toLocaleDateString("ru-RU"):"");
  card.append(el("strong",null,title),el("small",null,info));
  const actions=el("div","qx-draft-actions");
  actions.append(button("Продолжить ›",()=>loadDraft(x)),button("Удалить",()=>{
    if(current===x.id)current=null;
    rows=rows.filter(a=>a.id!==x.id);save();draw();
  }));
  card.append(actions);frag.append(card);
 }
 list.replaceChildren(frag);
}
q("qx-new-draft").addEventListener("click",()=>loadDraft({}));
q("qx-save-draft").addEventListener("click",()=>{
 const value=window.NexusLabDraft?.read();
 if(!value?.prompt){q("qx-draft-status").textContent="Сначала впиши описание работы.";q("nf-prompt")?.focus();return;}
 const id=current||globalThis.crypto?.randomUUID?.()||String(Date.now());
 const item={id,...value,updated:Date.now()};
 rows=[item,...rows.filter(x=>x.id!==id)].slice(0,20);current=id;
 const ok=save();draw();
 q("qx-draft-status").textContent=ok?"Черновик сохранён на устройстве.":"Браузер не разрешил постоянное сохранение.";
});
document.querySelectorAll("[data-lab-pick]").forEach(b=>b.addEventListener("click",()=>{current=null;}));
window.addEventListener("nexus:route",e=>{if(e.detail==="projects")draw();});
count();if(!q("view-projects").hidden)draw();
})();