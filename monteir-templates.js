(()=>{
"use strict";
const q=id=>document.getElementById(id);
const assets="./assets/monteir-holiday/";
const presets=[
 {id:"express",title:"Северный экспресс",cat:"Зима",tag:"Кинопортрет",ratio:"9:16",desc:"Тёплый свет старого вагона, ночь и снег за стеклом.",prompt:"Сделай фотореалистичный кинопортрет человека с входного фото в купе старого поезда. Сохрани узнаваемость, форму лица, цвет глаз и возраст. За окном идёт снег; внутри тёплая лампа, отражения от стекла, тёмно-синяя ночь. Чистая композиция, естественная кожа. Без текста и логотипов."},
 {id:"tree",title:"У праздничной ёлки",cat:"Зима",tag:"Фотосессия",ratio:"9:16",desc:"Хвойные ветки, золотые огни и мягкий свет.",prompt:"Праздничный фотопортрет человека с входного фото рядом с живой елью в уютном интерьере. Сохрани черты лица, возраст и естественную текстуру кожи. Тёплые золотые огоньки, глубокие зелёные оттенки, мягкий свет от большого окна, простой наряд. Без текста и логотипов."},
 {id:"midnight",title:"Новогодняя полночь",cat:"Кино",tag:"Вечерний кадр",ratio:"9:16",desc:"Тёмный город, огни на фоне и вечерний образ.",prompt:"Кинематографический вечерний портрет человека с входного фото на крыше зимнего города. Сохрани внешность и возраст без ретуши. За спиной огни и далёкие вспышки фейерверка; мягкий фронтальный свет, контраст синего и янтарного, праздничный костюм. Без надписей и логотипов."},
 {id:"letter",title:"Письмо из зимы",cat:"Портреты",tag:"Мягкий свет",ratio:"1:1",desc:"Естественный портрет у окна с плёночной фактурой.",prompt:"Естественный портрет человека с входного фото у окна в зимний день. Сохрани идентичность, причёску и выражение. В кадре бумажное письмо без читаемых надписей, тёмное дерево, рассеянный дневной свет и лёгкое плёночное зерно. Без текста и логотипов."},
];
const node=(tag,cls="",label="")=>{const el=document.createElement(tag);el.className=cls;el.textContent=label;return el};
const btn=(label,fn,cls="nx-shortcut")=>{const b=node("button",cls,label);b.type="button";b.addEventListener("click",fn);return b};
const nav=id=>window.NexusUI.screen(id);
const status=()=>{const p=node("p","mx-note");p.setAttribute("role","status");return p};
const photo=(src,cls="")=>{const im=node("img",cls);im.src=src;im.alt="";im.decoding="async";return im};
const valid=f=>f&&["image/jpeg","image/png","image/webp"].includes(f.type)&&f.size<=20e6&&f.size>0;
let vault,active,pick,link,filter="Все";
function safeDeleteURL(){if(link)URL.revokeObjectURL(link);link=null}
window.addEventListener("pagehide",safeDeleteURL);
function store(uid){
 let connection;
 const open=()=>connection??=new Promise((resolve,reject)=>{
  const req=indexedDB.open("monteir-reference-vault-v1-"+uid,1);
  req.onupgradeneeded=()=>req.result.createObjectStore("refs",{keyPath:"slot"});
  req.onerror=()=>reject(Error("Хранилище недоступно."));
  req.onsuccess=()=>{req.result.onversionchange=()=>{req.result.close();connection=null};resolve(req.result)};
 });
 return async(mode,fn)=>{
  const db=await open();
  return new Promise((ok,no)=>{
   const tx=db.transaction("refs",mode), request=fn(tx.objectStore("refs"));
   tx.oncomplete=()=>ok(request.result);tx.onerror=tx.onabort=()=>no(Error("Не удалось сохранить изменение."));
  });
 };
}
function setPhoto(blob,name,slot){
 safeDeleteURL();pick={blob,name,slot};link=URL.createObjectURL(blob);
 const prev=q("mxp-preview");if(prev)prev.replaceChildren(photo(link),node("span","",name));
 q("mxp-submit").disabled=false;
}
function resetPhoto(){
 safeDeleteURL();pick=null;
 const prev=q("mxp-preview");if(prev)prev.replaceChildren(node("span","","Фото ещё не выбрано"));
 if(q("mxp-submit"))q("mxp-submit").disabled=true;
}
function fileInput(label){
 const l=node("label","nr-upload"),f=node("input");f.type="file";f.accept="image/jpeg,image/png,image/webp";
 l.append(node("strong","",label),f);return [l,f];
}
function catalog(){
 const root=q("mxp-catalog"), hero=node("div","mxp-intro"), search=node("input","nx-input"), group=node("div","mx-filters"), grid=node("div","mxp-grid");
 hero.append(node("small","","КОЛЛЕКЦИЯ MONTEIR"),node("h3","","Готовые образы"),node("p","","Выбери сцену, добавь своё фото. Описание уже настроено."));
 search.type="search";search.placeholder="Найти шаблон";search.setAttribute("aria-label","Найти шаблон");
 const empty=status();
 function render(){
  const term=search.value.trim().toLowerCase().replaceAll("ё","е");
  const matches=presets.filter(p=>(filter==="Все"||p.cat===filter)&&[p.title,p.cat,p.tag,p.desc].join(" ").toLowerCase().replaceAll("ё","е").includes(term));
  grid.replaceChildren(...matches.map(p=>{
   const b=btn("",()=>show(p),"mxp-tile");b.append(photo(assets+p.id+".webp"),node("small","",p.tag),node("strong","",p.title));return b;
  }));
  empty.textContent=matches.length?"": "Нет подходящих шаблонов.";
 }
 for(const category of ["Все","Зима","Кино","Портреты"]){
  const b=btn(category,()=>{filter=category;for(const x of group.children)x.setAttribute("aria-pressed",String(x===b));render()});
  b.setAttribute("aria-pressed",String(category===filter));b.dataset.presetCategory=category;group.append(b);
 }
 search.addEventListener("input",render);
 root.replaceChildren(hero,search,group,grid,empty,btn("Мои референсы",()=>nav("studio-references")));render();
}
function show(p){
 resetPhoto();active=p;
 const root=q("mxp-preset"), hero=node("div","mxp-intro"),preview=node("div","mxp-preview","Фото ещё не выбрано");
 preview.id="mxp-preview";
 hero.append(photo(assets+p.id+".webp","mxp-cover"),node("small","",p.tag.toUpperCase()),node("h3","",p.title),node("p","",p.desc));
 const [l,f]=fileInput("Добавить своё фото"),msg=status(),sel=node("select","nx-input");
 sel.setAttribute("aria-label","Формат кадра");
 for(const format of ["9:16","1:1","16:9"]){const opt=node("option","",format);opt.value=format;sel.append(opt);}
 sel.value=p.ratio;
 const choose=node("select","nx-input");choose.setAttribute("aria-label","Выбрать сохранённый референс");
 choose.append(node("option","","Выбрать сохранённый референс"));choose.options[0].value="";
 choose.hidden=true;
 vault("readonly",r=>r.getAll()).then(rows=>{
  for(const record of rows){const o=node("option","",record.name);o.value=String(record.slot);choose.append(o)}
  choose.hidden=!rows.length;
 }).catch(()=>{});
 choose.addEventListener("change",async()=>{
  if(!choose.value)return;
  try{
   const selection=choose.value;
   const record=await vault("readonly",r=>r.get(Number(selection)));
   if(active===p&&choose.isConnected&&choose.value===selection&&record){f.value="";setPhoto(record.blob,record.name,record.slot);msg.textContent=""}
  }catch(e){msg.textContent=e.message}
 });
 f.addEventListener("change",()=>{
  choose.value="";const file=f.files[0];if(!valid(file)){resetPhoto();msg.textContent="Выбери JPG, PNG или WebP до 20 МБ.";return}
  msg.textContent="";setPhoto(file,file.name,null);
 });
 const apply=btn("Подготовить генерацию",async()=>{
  if(!pick)return;
  apply.disabled=true;f.disabled=true;choose.disabled=true;sel.disabled=true;
  msg.textContent="Подготавливаем фото на устройстве…";
  try{
   await window.NexusLabDraft.prepareTemplate(pick.blob,p.prompt,sel.value);
   if(active===p&&!q("view-studio-preset").hidden){msg.textContent="Подготовлено. Ничего не отправлено.";nav("lab");}
  }catch(e){msg.textContent=e.message}
  finally{apply.disabled=!pick;f.disabled=false;choose.disabled=false;sel.disabled=false;}
 },"nx-studio-action");
 apply.id="mxp-submit";apply.disabled=true;
 root.replaceChildren(hero,l,choose,preview,sel,apply,node("p","mx-note","До подтверждения генерации фото не отправится провайдеру."),msg);
 nav("studio-preset");
}
async function renderVault(){
 const root=q("mxp-references"), info=node("p","mx-note","До трёх подписанных фото. Хранятся в этом браузере, не синхронизируются и не загружаются на сервер."),msg=status();
 root.replaceChildren(info,msg);
 let rows;try{rows=await vault("readonly",s=>s.getAll());}catch(e){msg.textContent=e.message;return}
 for(const ref of rows){
  const row=node("div","mxp-vault-row");
  row.append(node("strong","",ref.name),btn("Удалить",async(e)=>{
   const b=e.currentTarget;b.disabled=true;
   try{await vault("readwrite",s=>s.delete(ref.slot));if(pick?.slot===ref.slot)resetPhoto();await renderVault()}catch(x){msg.textContent=x.message;b.disabled=false}
  }));root.insertBefore(row,msg);
 }
 const slot=[1,2,3].find(n=>!rows.some(r=>r.slot===n));if(!slot)return;
 const name=node("input","nx-input");name.placeholder="Имя референса";name.maxLength=32;name.setAttribute("aria-label","Имя референса");
 const [label,file]=fileInput("Выбрать фото");
 const save=btn("Сохранить на устройстве",async()=>{
  if(!valid(file.files[0])){msg.textContent="Выбери JPG, PNG или WebP до 20 МБ.";return}
  if(!name.value.trim()){msg.textContent="Подпиши фото.";return}
  save.disabled=true;
  try{
   const thumb=await createImageBitmap(file.files[0]);
   let blob;
   try{
    if(thumb.width*thumb.height>32_000_000)throw Error("Фото больше 32 мегапикселей.");
    const canvas=node("canvas"),scale=Math.min(1,1100/Math.max(thumb.width,thumb.height));
    canvas.width=Math.max(1,Math.round(thumb.width*scale));canvas.height=Math.max(1,Math.round(thumb.height*scale));
    const ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(thumb,0,0,canvas.width,canvas.height);
    blob=await new Promise(r=>canvas.toBlob(r,"image/jpeg",.85));
   }finally{thumb.close()}
   if(!blob)throw Error("Не удалось подготовить фото.");
   await vault("readwrite",s=>s.add({slot,name:name.value.trim(),blob}));await renderVault();
  }catch{msg.textContent="Фото не сохранено. Проверь файл и свободное место.";save.disabled=false}
 });
 root.insertBefore(name,msg);root.insertBefore(label,msg);root.insertBefore(save,msg);
}
window.addEventListener("monteir:aurora-ready",()=>{
 const uid=window.Telegram?.WebApp?.initDataUnsafe?.user?.id;
 if(!Number.isSafeInteger(uid)||!q("mxp-catalog"))return;
 vault=store(uid);catalog();
 window.MonteirPresets=Object.freeze({list:()=>presets.map(({id,title,cat})=>({id,title,cat})),select:id=>{const p=presets.find(x=>x.id===id);if(p)show(p)},catalog:cat=>{q("mxp-catalog").querySelector("input").value="";[...q("mxp-catalog").querySelectorAll("[data-preset-category]")].find(b=>b.dataset.presetCategory===(cat||"Все"))?.click();nav("studio-presets")}});
 const profile=q("view-profile");
 const b=btn("Мои референсы",()=>nav("studio-references"),"nx-shortcut mxp-profile");const work=profile?.querySelector(".au-profile-panel");
 if(work){const ref=document.createElement("div");ref.className="px-profile-links";ref.append(b);work.append(ref)}else profile?.querySelector(".nx-subhead")?.after(b);
 window.addEventListener("nexus:route",e=>{if(e.detail==="studio-references")void renderVault()});
 if(!q("view-studio-references").hidden)void renderVault();
},{once:true});
})();
