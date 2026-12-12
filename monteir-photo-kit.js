(()=>{
"use strict";
const el=(tag,cls,s)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(s)n.textContent=s;return n};
const button=(text,action,cls)=>{const b=el("button",cls,text);b.type="button";b.addEventListener("click",action);return b};
function field(label,input,host){const n=el("label","",label);n.append(input);host.append(n);return input}
function options(choices){const n=el("select","nx-input");for(const [v,t] of choices){const o=el("option","",t);o.value=v;n.append(o)}return n;}
const LIMIT=4000000;
window.addEventListener("monteir:aurora-ready",()=>{
 const host=document.getElementById("mp-image-kit");if(!host)return;
 const title=host.previousElementSibling.querySelector("h2");
 const panel=el("section","nx-media-panel mp-editor");
 const description=el("p","mp-editor-desc");
 const file=el("input","nx-input");file.type="file";file.accept="image/png,image/jpeg,image/webp";
 const size=el("p","mp-count"), status=el("p","mp-count");status.setAttribute("role","status");
 const preview=el("canvas","mp-preview");preview.hidden=true;preview.setAttribute("aria-label","Предпросмотр исходного фото");
 const keyFields=el("div","mp-editor-options");
 const color=el("input");color.type="color";color.value="#00aa44";
 field("Цвет фона",color,keyFields);
 const tolerance=el("input");tolerance.type="range";tolerance.min="12";tolerance.max="120";tolerance.value="48";
 field("Допуск цвета",tolerance,keyFields);
 const resizeFields=el("div","mp-editor-options");
 const scale=field("Масштаб",options([["0.5","50%"],["1","100%"],["1.5","150%"],["2","200%"]]),resizeFields);scale.value="1";
 const format=field("Формат",options([["image/png","PNG"],["image/jpeg","JPG"]]),resizeFields);
 const result=el("div","au-local-result mp-editor-result");
 const go=button("Обработать фото",()=>void process(),"nx-studio-action");
 const controls=el("div","au-local-actions");controls.append(go,button("Все инструменты",()=>window.NexusUI.screen("create"),"nx-shortcut"));go.disabled=true;
 panel.append(description);field("Исходное фото (до 8 МБ)",file,panel);
 panel.append(size,preview,keyFields,resizeFields,controls,status,result);host.replaceChildren(panel);
 let mode="key", source=null, url="", version=0;
 function clear(){if(url)URL.revokeObjectURL(url);url="";result.replaceChildren()}
 function showSize(){
  if(!source){size.textContent="";return}
  const zoom=mode==="resize"?Number(scale.value):1;
  const w=Math.max(1,Math.round(source.naturalWidth*zoom)),h=Math.max(1,Math.round(source.naturalHeight*zoom));
  size.textContent=source.naturalWidth+" × "+source.naturalHeight+" → "+w+" × "+h+" px";
  go.disabled=w*h>LIMIT||w>4096||h>4096;
  if(go.disabled)size.textContent+=". Уменьши масштаб или выбери фото поменьше.";
 }
 function setMode(next){
  mode=next==="resize"?"resize":"key";++version;clear();status.textContent="";
  title.textContent=mode==="key"?"Убрать однотонный фон":"Размер и формат фото";
  description.textContent=mode==="key"?"Коснись фона на фото или выбери его цвет. Обработка убирает похожие оттенки по всему кадру, поэтому лучше всего работает на ровном фоне.":"Измени размер и сохрани PNG или JPG. Увеличение пересчитывает пиксели, но не добавляет новых деталей.";
  keyFields.hidden=mode!=="key";resizeFields.hidden=mode!=="resize";go.textContent=mode==="key"?"Сделать фон прозрачным":"Подготовить файл";go.disabled=!source;showSize();
 }
 window.addEventListener("monteir:image-edit-mode",e=>setMode(e.detail));
 file.addEventListener("change",async()=>{
  ++version;const selected=file.files[0];clear();source=null;go.disabled=true;preview.hidden=true;status.textContent="";showSize();
  if(!selected)return;
  if(!["image/png","image/jpeg","image/webp"].includes(selected.type)||selected.size>8*1024*1024){status.textContent="Выбери JPG, PNG или WebP до 8 МБ.";return}
  const object=URL.createObjectURL(selected);
  try{
   const img=new Image();img.src=object;await img.decode();
   if(file.files[0]!==selected)return;
   if(img.naturalWidth*img.naturalHeight>32000000)throw Error("Изображение слишком большое. Выбери снимок до 32 мегапикселей.");
   source=img;
   const f=Math.min(1,580/Math.max(img.naturalWidth,img.naturalHeight));
   preview.width=Math.max(1,Math.round(img.naturalWidth*f));preview.height=Math.max(1,Math.round(img.naturalHeight*f));
   preview.getContext("2d",{willReadFrequently:true}).drawImage(img,0,0,preview.width,preview.height);
   preview.hidden=false;showSize();
  }catch(e){if(file.files[0]===selected)status.textContent=e instanceof DOMException?"Не удалось открыть фото.":e.message}
  finally{URL.revokeObjectURL(object)}
 });
 preview.addEventListener("click",e=>{
  if(mode!=="key"||!source)return;
  const r=preview.getBoundingClientRect();
  const x=Math.min(preview.width-1,Math.max(0,Math.floor((e.clientX-r.left)*preview.width/r.width)));
  const y=Math.min(preview.height-1,Math.max(0,Math.floor((e.clientY-r.top)*preview.height/r.height)));
  const px=preview.getContext("2d").getImageData(x,y,1,1).data;
  color.value="#"+Array.from(px.slice(0,3),v=>v.toString(16).padStart(2,"0")).join("");
  invalidate();
 });
 function invalidate(){++version;clear();status.textContent="";showSize()}
 for(const field of [scale,format,color,tolerance])field.addEventListener("input",invalidate);
 async function process(){
  if(!source||go.disabled)return;
  const seq=++version, kind=mode, zoom=kind==="resize"?Number(scale.value):1;
  const outType=kind==="resize"?format.value:"image/png";
  const canvas=el("canvas"), c=canvas.getContext("2d",{willReadFrequently:kind==="key"});
  canvas.width=Math.max(1,Math.round(source.naturalWidth*zoom));canvas.height=Math.max(1,Math.round(source.naturalHeight*zoom));
  if(canvas.width*canvas.height>LIMIT||canvas.width>4096||canvas.height>4096)return;
  clear();status.textContent="Обрабатываем…";go.disabled=true;
  try{
   await new Promise(resolve=>requestAnimationFrame(resolve));
   if(seq!==version)return;
   if(outType==="image/jpeg"){c.fillStyle="#ffffff";c.fillRect(0,0,canvas.width,canvas.height)}
   c.imageSmoothingQuality="high";
   c.drawImage(source,0,0,canvas.width,canvas.height);
   if(kind==="key"){
    const d=c.getImageData(0,0,canvas.width,canvas.height), v=d.data;
    const hx=color.value,r=parseInt(hx.slice(1,3),16),g=parseInt(hx.slice(3,5),16),b=parseInt(hx.slice(5,7),16),bottom=Number(tolerance.value)**2,top=(Number(tolerance.value)+20)**2;
    for(let i=0;i<v.length;i+=4){
     const dist=(r-v[i])**2+(g-v[i+1])**2+(b-v[i+2])**2;
     if(dist<=bottom)v[i+3]=0;else if(dist<top)v[i+3]*=(dist-bottom)/(top-bottom);
    }
    c.putImageData(d,0,0);
   }
   const blob=await new Promise(r=>canvas.toBlob(r,outType,.9));
   if(seq!==version)return;
   if(!blob||blob.type!==outType)throw Error("Экспорт в выбранный формат недоступен.");
   url=URL.createObjectURL(blob);
   const img=el("img","mp-preview");img.src=url;img.alt="Предпросмотр результата";
   const link=el("a","nx-shortcut","Скачать файл");link.href=url;link.download="MONTEIR-"+(kind==="key"?"transparent":"photo")+(outType==="image/png"?".png":".jpg");
   result.append(img,link,button("Мои работы",()=>window.NexusUI.screen("creations"),"nx-shortcut"));
   const saved=await window.MonteirLocalPhotos?.save(blob,kind);
   if(seq===version)status.textContent=saved?"Готово. Файл добавлен в «Мои работы».":"Готово. Скачай файл, чтобы сохранить его.";
  }catch(e){if(seq===version)status.textContent=e.message}
  finally{if(seq===version)showSize()}
 }
 setMode("key");
});
})();
