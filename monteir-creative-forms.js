(()=>{
"use strict";
const q=(sel)=>document.querySelector(sel);
const el=(tag,cls="",text="")=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n};
const button=(text,action,cls="nx-shortcut")=>{const b=el("button",cls,text);b.type="button";b.addEventListener("click",action);return b};
const nav=route=>window.NexusUI.screen(route);
function field(host,title,input){const label=el("label","",title);label.append(input);host.append(label);return label}
function area(rows,max,placeholder){const a=el("textarea","nx-input");a.rows=rows;a.maxLength=max;a.placeholder=placeholder;return a}
function input(max,p){const a=el("input","nx-input");a.maxLength=max;a.placeholder=p;return a}
function select(vals){const a=el("select","nx-input");for(const [v,t] of vals){const o=el("option","",t);o.value=v;a.append(o)}return a}
function status(){const p=el("p","mp-count");p.setAttribute("role","status");return p}
function song(){
 const host=q("#mp-song-editor"), section=el("section","nx-media-panel mp-form"), tier=el("div","mp-flow-tiers");
 tier.setAttribute("role","group");tier.setAttribute("aria-label","Режим музыки");
 const typeOptions=[["quick","Быстрый"],["simple","Простой"],["advanced","Продвинутый"]];
 const buttons=typeOptions.map(([id,text])=>[id,button(text,()=>show(id),"mp-facet")]);tier.append(...buttons.map(x=>x[1]));
 const note=el("p","mp-form-note");
 const name=input(50,"Например, «Северные огни»"), idea=area(3,190,"О чём трек и как он должен звучать?");
 const genres=select([["","Любой"],["G House","G House"],...["Поп","Рок","Джаз","Блюз","Классика","Электронная","Хип-хоп","R&B","Кантри","Фолк","Метал","Панк","Регги","Соул","Фанк","Диско","Техно","Хаус","Эмбиент","Инди","Альтернатива","EDM","Трэп","Латина","K-Pop"].map(s=>[s,s])]);
 const moods=select([["","Любое"],...["Энергичное","Романтичное","Агрессивное","Спокойное","Грустное","Весёлое","Меланхоличное","Вдохновляющее","Мрачное","Мечтательное","Эпичное","Умиротворённое","Ностальгическое","Загадочное","Игривое"].map(s=>[s.toLowerCase(),s])]);
 const voice=select([["any","На выбор модели"],["male","Мужской"],["female","Женский"]]);
 const instrumental=el("input");instrumental.type="checkbox";instrumental.checked=true;
 const lyric=area(6,3500,"[Verse]\n…\n[Chorus]\n…");const excluded=input(65,"Например: техно, джаз");
 const form=el("div","mp-form-fields");
 const nameField=field(form,"Название песни",name);
 field(form,"Описание трека",idea);
 const styling=el("div","mp-form-pair");field(styling,"Жанр",genres);field(styling,"Настроение",moods);form.append(styling);
 const lyricsField=field(form,"Слова песни",lyric), voiceField=field(form,"Голос",voice);
 const instrField=field(form,"Инструментал (без вокала)",instrumental);instrField.classList.add("mp-form-check");
 const advanced=field(form,"Исключить стили",excluded);
 const result=status(), msg=el("p","mp-form-note","Подготовка не запускает модель и ничего не списывает.");
 const actions=el("div","au-local-actions");
 const prepare=button("Перейти к оценке",()=>transfer(),"nx-studio-action");
 actions.append(prepare,button("Биты и лупы",()=>nav("studio-beats")));
 let mode="simple";
 function show(next){
  mode=next;result.textContent="";
  for(const [id,b] of buttons)b.setAttribute("aria-pressed",String(id===mode));
  const quick=mode==="quick";
  nameField.hidden=styling.hidden=instrField.hidden=quick;
  lyricsField.hidden=voiceField.hidden=quick||instrumental.checked;
  advanced.hidden=mode!=="advanced";
  note.textContent=quick?"Опиши идею трека. В этом режиме получится запрос на инструментал.":mode==="simple"?"Выбери жанр и настроение. Для вокала отключи «Инструментал» и вставь слова.":"Настрой голос и исключения. Для куплетов и припева можно поставить [Verse] и [Chorus].";
 }
 instrumental.addEventListener("change",()=>show(mode));
 function transfer(){
  const title=name.value.trim(), desc=idea.value.trim(), quick=mode==="quick";
  const lyrics=quick||instrumental.checked?"":lyric.value.trim();
  if(!desc){result.textContent="Добавь описание трека.";idea.focus();return}
  if(!quick&&!instrumental.checked&&!lyrics){result.textContent="Для вокала нужны слова песни.";lyric.focus();return}
  const chunks=[desc];
  if(!quick){
    if(title)chunks.push("Название: "+title);
    if(genres.value)chunks.push("Жанр: "+genres.value);
    if(moods.value)chunks.push("Настроение: "+moods.value);
    if(lyrics&&voice.value!=="any")chunks.push("Вокал: "+voice.selectedOptions[0].textContent.toLowerCase());
    if(mode==="advanced"&&excluded.value.trim())chunks.push("Исключить стили: "+excluded.value.trim());
  }
  if(!lyrics)chunks.push("Инструментал без вокала");
  const modeButton=q('[data-lab-mode="music"]');
  if(modeButton.disabled){result.textContent="Сначала дождись завершения текущего задания.";return}
  nav("lab");modeButton.click();
  const prompt=q("#nf-prompt"), lyricTarget=q("#nf-lyrics");
  prompt.value=chunks.join(". ").slice(0,prompt.maxLength);lyricTarget.value=lyrics;
  prompt.dispatchEvent(new Event("input",{bubbles:true}));lyricTarget.dispatchEvent(new Event("input",{bubbles:true}));
 }
 section.append(tier,note,form,actions,msg,result);host.replaceChildren(section);show(mode);
}
function profilePhoto(canvas){
 const {data}=canvas.getContext("2d").getImageData(0,0,canvas.width,canvas.height), bins=new Map();
 let luma=0,hot=0,dark=0,n=0;
 for(let i=0;i<data.length;i+=4){
  const [r,g,b,a]=data.subarray(i,i+4);if(a<224)continue;
  const l=.2126*r+.7152*g+.0722*b;luma+=l;n++;if(l>195)hot++;if(l<55)dark++;
  const k=(r>>6)*16+(g>>6)*4+(b>>6), bin=bins.get(k)||[0,0,0,0];
  bin[0]++;bin[1]+=r;bin[2]+=g;bin[3]+=b;bins.set(k,bin);
 }
 if(!n)throw Error("На фото нет достаточно непрозрачных пикселей.");
 const hex=(v,n)=>Math.round(v/n).toString(16).padStart(2,"0");
 const colors=[...bins.values()].sort((a,b)=>b[0]-a[0]).slice(0,4).map(([n,r,g,b])=>"#"+hex(r,n)+hex(g,n)+hex(b,n));
 return {colors,level:luma/n<92?0:luma/n>155?2:1,contrast:hot/n>.12&&dark/n>.12};
}
function photoPrompt(){
 const host=q("#mp-photo-prompt"), box=el("section","nx-media-panel mp-form"), fields=el("div","mp-form-fields");
 const language=select([["ru","Русский"],["en","English"]]);field(fields,"Язык результата",language);
 const file=el("input","nx-input");file.type="file";file.accept="image/png,image/jpeg,image/webp";field(fields,"Изображение (до 8 МБ)",file);
 const subject=input(110,"Например: зимний портрет у окна");field(fields,"Что в кадре (необязательно)",subject);
 const output=area(5,450,"Здесь появится черновик");field(fields,"Готовый промт",output);
 const result=status();let run=0, latest=null;
 const make=button("Собрать черновик",async()=>{
  const selected=file.files[0];if(!selected){result.textContent="Выбери фото.";return}
  if(!["image/jpeg","image/png","image/webp"].includes(selected.type)||selected.size>8*1024*1024){result.textContent="Нужен JPG, PNG или WebP до 8 МБ.";return}
  const seq=++run,url=URL.createObjectURL(selected);
  try{
   const img=new Image();img.src=url;await img.decode();
   if(seq!==run)return;
   if(img.naturalWidth*img.naturalHeight>32000000)throw Error("Выбери фото до 32 мегапикселей.");
   const c=el("canvas"), scale=72/Math.max(img.naturalWidth,img.naturalHeight);
   c.width=Math.max(1,Math.round(img.naturalWidth*scale));c.height=Math.max(1,Math.round(img.naturalHeight*scale));
   c.getContext("2d").drawImage(img,0,0,c.width,c.height);
   const ratio=img.naturalWidth/img.naturalHeight;
   latest={...profilePhoto(c),ratio};
   write();result.textContent="Черновик готов. Его можно отредактировать.";
  }catch(e){if(seq===run){latest=null;result.textContent=e instanceof DOMException?"Не удалось прочитать фото.":e.message}}
  finally{URL.revokeObjectURL(url)}
 },"nx-studio-action");
 function write(){
  if(!latest)return;
  const {ratio,colors,level,contrast}=latest, shape=ratio<.87?0:ratio>1.15?2:1;
  const text=language.value==="en"
   ? [subject.value.trim()||"[Describe the subject and setting]",["Vertical composition","Square composition","Horizontal composition"][shape],["Low-key lighting","Balanced lighting","Bright lighting"][level],contrast?"Pronounced contrast":"","Dominant colors: "+colors.join(", ")]
   : [subject.value.trim()||"[Опиши объект и место съёмки]",["Вертикальный кадр","Квадратный кадр","Горизонтальный кадр"][shape],["Тёмное освещение","Сбалансированное освещение","Светлый кадр"][level],contrast?"Выраженный контраст":"","Основные цвета: "+colors.join(", ")];
  output.value=text.filter(Boolean).join(". ")+".";
 }
 file.addEventListener("change",()=>{++run;latest=null;output.value="";result.textContent=""});
 language.addEventListener("change",write);
 const copy=button("Скопировать",async()=>{
  if(!output.value.trim()){result.textContent="Сначала собери черновик.";return}
  try{await navigator.clipboard.writeText(output.value);result.textContent="Промт скопирован."}
  catch{output.focus();output.select();result.textContent="Текст выделен. Выбери «Копировать» на клавиатуре."}
 });
 const send=button("В фотостудию",()=>{
  if(!output.value.trim()){result.textContent="Сначала собери черновик.";return}
  nav("image");const prompt=q("#nx-image-prompt");
  if(prompt){prompt.value=output.value.trim().slice(0,prompt.maxLength);prompt.dispatchEvent(new Event("input",{bubbles:true}))}
 });
 const actions=el("div","au-local-actions");actions.append(make,copy,send);
 box.append(el("p","mp-form-note","Фото не уходит с устройства. Студия определяет цвет, яркость и формат, но не распознаёт, кто или что в кадре."),fields,actions,result);
 host.replaceChildren(box);
}
window.addEventListener("monteir:aurora-ready",()=>{if(q("#mp-song-editor"))song();if(q("#mp-photo-prompt"))photoPrompt()});
})();
