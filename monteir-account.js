(()=>{
"use strict";
const tg=window.Telegram?.WebApp, id=tg?.initDataUnsafe?.user?.id;
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n};
const q=s=>document.querySelector(s);
const button=(text,action,cls="nx-shortcut")=>{const b=el("button",cls,text);b.type="button";b.addEventListener("click",action);return b};
const go=route=>window.NexusUI.screen(route);
const link=(text,route)=>button(text,()=>go(route));
const tasks=[
 ["enter","Открой зимнюю ёлку","winter-event",49.9,36],
 ["browse","Посмотри зимние шаблоны","gallery",54.5,45.4],
 ["studio","Открой «Создать»","create",43.3,53.1],
 ["make","Сохрани одну работу в студии","create",57.35,61.7],
 ["works","Загляни в «Мои работы»","creations",44.5,71.5],
];
let steps=new Set(), storageOK=true, root;
const key="monteir-winter-tree-v1-"+id;
const routeMap=new Map([["winter-event","enter"],["gallery","browse"],["create","studio"],["creations","works"]]);
function localMark(value){
 if(!tasks.some(([k])=>k===value)||steps.has(value))return;
 steps.add(value);try{localStorage.setItem(key,JSON.stringify([...steps]));}catch{storageOK=false;}
 renderProgress();
}
function renderProgress(){
 const hero=q("#au-winter-meter");if(!hero)return;
 hero.textContent=steps.size+" из "+tasks.length+" украшений";
 const meter=q("#au-winter-progress");meter.value=steps.size;
 const note=q("#au-winter-note");note.textContent=storageOK?"Прогресс остаётся на этом устройстве.":"Хранилище недоступно: прогресс сохранится только до закрытия.";
 for(const [key] of tasks){
  const done=steps.has(key), icon=root.querySelector('[data-ornament="'+key+'"]'), status=root.querySelector('[data-winter-task="'+key+'"]');
  icon.classList.toggle("au-lit",done);
  status.textContent=done?"Готово":"Открыть";
  status.disabled=done;
 }
 q("#au-wallpaper").hidden=steps.size!==tasks.length;
}
function eventScreen(){
 root=q("#au-winter-event");if(!root)return;
 try{const saved=JSON.parse(localStorage.getItem(key)||"[]");if(Array.isArray(saved))steps=new Set(tasks.map(([k])=>k).filter(k=>saved.includes(k)));}catch{storageOK=false;}
 const hero=el("div","au-winter-art");
 const img=el("img");img.src="./assets/monteir-holiday/winter-tree.svg";img.alt="Зимняя ёлка под северным сиянием";img.width=510;img.height=340;hero.append(img);
 const meter=el("p","au-winter-count");meter.id="au-winter-meter";meter.setAttribute("aria-live","polite");
 const progress=el("progress");progress.max=tasks.length;progress.id="au-winter-progress";progress.setAttribute("aria-label","Украшения на ёлке");
 const panel=el("div","nx-media-panel au-winter-panel");
 const text=el("p","au-local-note","Пять шагов по студии — пять украшений. Собери их, чтобы скачать зимние обои MONTEIR. Без покупок и случайных призов.");
 const note=el("p","au-local-note");note.id="au-winter-note";
 const list=el("div","au-winter-list");
 for(const [k,t,route,x,y] of tasks){
  const orb=el("span","au-ornament");orb.dataset.ornament=k;orb.setAttribute("aria-hidden","true");orb.style.left=x+"%";orb.style.top=y+"%";hero.append(orb);
  const a=el("div","au-winter-task"), b=link("Открыть",route);b.dataset.winterTask=k;
  a.append(el("strong","",t),b);list.append(a);
 }
 const reward=el("a","nx-studio-action","Скачать зимние обои");reward.id="au-wallpaper";reward.href="./assets/monteir-holiday/ice-hero.webp";reward.download="MONTEIR-зима.webp";reward.hidden=true;
 panel.append(text,meter,progress,note,list,reward);root.append(hero,panel);
 const home=q("#view-studio .au-start");
 if(home){
  const card=button("",()=>go("winter-event"),"au-winter-link");
  card.append(el("strong","","Ёлка MONTEIR"),el("small","","Собери пять украшений в студии →"));home.before(card);
 }
 window.addEventListener("nexus:route",e=>{const step=routeMap.get(e.detail);if(step)localMark(step);});
 window.addEventListener("monteir:local-saved",()=>localMark("make"));
 const current=Object.keys(Object.fromEntries(routeMap)).find(view=>!document.getElementById("view-"+view)?.hidden);
 if(current)localMark(routeMap.get(current));
 renderProgress();
}
function profile(){
 const view=q("#view-profile");
 const keep=[...view.children].filter(n=>!n.classList.contains("nx-subhead"));
 if(!keep.length)return;
 const tabs=el("div","au-profile-tabs"), work=el("section","au-profile-panel"), account=el("section","au-profile-panel"), partner=el("section","au-profile-panel");
 tabs.setAttribute("role","group");tabs.setAttribute("aria-label","Раздел профиля");
 work.append(...keep);
 const accountIntro=el("div","nx-media-panel");
 const user=el("dl","au-account-facts");
 const displayName=String(tg.initDataUnsafe?.user?.first_name||"Участник Telegram").trim().slice(0,60)||"Участник Telegram";
 user.append(el("dt","","Имя"),el("dd","",displayName),el("dt","","Telegram ID"),el("dd","",String(id)));
 const title=el("h3","","Аккаунт Telegram");
 accountIntro.append(title,el("span","mp-premium-badge","PREMIUM"),user,el("p","au-local-note","Профиль берёт имя из Telegram. Личные файлы и категории остаются на этом устройстве."));
 const accountActions=el("div","au-local-actions");
 accountActions.append(link("Premium владельца", "studio-premium"),link("Личные настройки", "settings"),link("Баланс и операции","wallet"));
 accountIntro.append(accountActions);account.append(accountIntro);
 const invite=el("div","nx-media-panel");
 invite.append(el("h3","","Приглашения"),el("p","au-local-note","Можно отправить ссылку на MONTEIR. Партнёрских начислений и денежных выплат сейчас нет."),link("Пригласить друга","invite"));
 partner.append(invite);
 const records=[["Профиль",work],["Аккаунт",account],["Партнёрство",partner]];
 function active(activeIndex){
  records.forEach(([,panel],i)=>{panel.hidden=i!==activeIndex;tabs.children[i].setAttribute("aria-pressed",String(i===activeIndex));});
 }
 for(const [i,[name,panel]] of records.entries()){
  panel.setAttribute("aria-label",name);tabs.append(button(name,()=>active(i)));
 }
 view.append(tabs,work,account,partner);
 const card=view.querySelector(".mo-profile-top");
 if(card){const shortcut=el("div","au-local-actions");shortcut.append(link("Premium","studio-premium"),link("Мои работы","creations"),link("Зимняя ёлка","winter-event"));card.after(shortcut);}
 active(0);
}
const hold=q("#au-winter-event");
if(hold)hold.append(el("p","au-local-lock","Ёлка доступна в личной студии MONTEIR."),link("На главную","studio"));
window.addEventListener("monteir:aurora-ready",()=>{
 if(!tg?.initData||!Number.isSafeInteger(id)||id<1||!document.body.classList.contains("monteir-aurora"))return;
 hold.replaceChildren();eventScreen();profile();
},{once:true});
})();
