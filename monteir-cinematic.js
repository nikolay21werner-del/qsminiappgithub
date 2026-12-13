(()=>{
"use strict";
const launchArt="./assets/monteir-prism/emblem.svg";
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
const seen="monteir-cinematic-v2";
const SCENE_MS=7000;
const navEntry=performance.getEntriesByType("navigation")[0];
const el=(tag,cls)=>{const n=document.createElement(tag);n.className=cls;return n};
const home=()=>document.getElementById("view-studio");
function prepareHome(){
 const landing=home().querySelector(".ml-landing");
 const urls=[...new Set(landing?[
  matchMedia("(min-width:860px)").matches?"./assets/monteir-landing/hero-wide.webp":"./assets/monteir-prism/winter-ribbon.webp",
  "./assets/monteir-prism/emblem.svg"
 ]:[
  "./assets/monteir-prism/winter-ribbon.webp", "./assets/monteir-prism/emblem.svg",
  ...[...home().querySelectorAll(".mr-feed img")].map(img=>img.getAttribute("src")).filter(Boolean),
 ])];
 return urls.map(src=>()=>{
  const image=new Image();image.src=src;image.decoding="async";return image.decode();
 });
}
function showIntro(logo){
 if(document.visibilityState!=="visible"||home()?.hidden||reduced.matches||performance.now()>1750)return;
 const poster=el("dialog","mo-cinematic-intro");
 if(typeof poster.showModal!=="function")return;
 poster.setAttribute("aria-label","Вступление MONTEIR");
 const header=el("div","mo-cinematic-top");
 const mode=el("span","mo-cinematic-mode");mode.textContent="MONTEIR STUDIO";
 const skip=el("button","mo-cinematic-skip");skip.type="button";skip.autofocus=true;skip.textContent="Пропустить";
 header.append(mode,skip);
 const aurora=el("div","mo-cinematic-halo"), stage=el("div","mo-cinematic-stage"), flare=el("span","mo-cinematic-sweep");
 const orbit=el("div","mo-cinematic-orbit");
 const word=el("strong","mo-cinematic-word");word.textContent="MONTEIR";const ai=el("em","");ai.textContent="AI";word.append(ai);
 const rule=el("span","mo-cinematic-rule"), caption=el("small","mo-cinematic-caption");caption.textContent="ТВОЯ ТВОРЧЕСКАЯ СТУДИЯ";
 logo.className="mo-cinematic-m";logo.alt="";
 stage.append(orbit,logo,flare,word,rule,caption);
 const footer=el("div","mo-cinematic-footer"), legend=el("div","mo-cinematic-legend"), loadLabel=el("span","mo-cinematic-load");
 loadLabel.textContent="Загружаем главную";
 const pct=el("span","mo-cinematic-pct");pct.textContent="0%";
 legend.append(loadLabel,pct);
 const meter=el("progress","mo-cinematic-progress");
 meter.max=100;meter.value=0;meter.setAttribute("aria-label","Подготовка главной страницы");
 const detail=el("div","mo-cinematic-detail");
 const seconds=el("span","mo-cinematic-count");seconds.setAttribute("aria-hidden","true");seconds.textContent="Вступление · 7 с";
 const readiness=el("span","mo-cinematic-ready");readiness.setAttribute("role","status");
 detail.append(seconds,readiness);footer.append(legend,meter,detail);
 poster.append(aurora,header,stage,footer);
 document.body.append(poster);
 const baseSplash=document.getElementById("nx-splash");if(baseSplash)baseSplash.hidden=true;
 try{poster.showModal()}catch{poster.remove();return}
 const started=performance.now(), control=new AbortController();
 let removed=false, timer=0, countdown=0, completed=0, failed=0;
 const jobs=prepareHome();
 const finish=(reveal=false)=>{
  if(removed)return;removed=true;control.abort();
  clearTimeout(timer);clearInterval(countdown);
  if(poster.open)poster.close();
  poster.remove();
  if(reveal&&home()&&!home().hidden&&!reduced.matches){
   const el=home();el.classList.add("mo-first-reveal");setTimeout(()=>el.classList.remove("mo-first-reveal"),440);
  }
 };
 timer=setTimeout(()=>finish(true),SCENE_MS);
 countdown=setInterval(()=>{
  seconds.textContent="Вступление · "+Math.max(1,Math.ceil((SCENE_MS-performance.now()+started)/1000))+" с";
 },110);
 const opt={signal:control.signal};
 skip.addEventListener("click",()=>finish(true),opt);
 poster.addEventListener("cancel",e=>{e.preventDefault();finish(true)},opt);
 window.addEventListener("nexus:route",()=>finish(),opt);
 window.addEventListener("pagehide",()=>finish(),opt);
 document.addEventListener("visibilitychange",()=>{if(document.visibilityState!=="visible")finish()},opt);
 reduced.addEventListener?.("change",()=>finish(),opt);
 for(const start of jobs){
  Promise.resolve().then(start).catch(()=>{failed++}).finally(()=>{
   if(removed)return;
   completed++;
   const value=Math.round(completed/jobs.length*100);
   meter.value=value;pct.textContent=value+"%";
   if(completed===jobs.length){
    loadLabel.textContent=failed?"Главная готова · часть графики недоступна":"Главная готова";
    readiness.textContent=failed?"Графика недоступна частично":"Готово";
    poster.classList.add("mo-home-loaded");
   }
  });
 }
}
function attachParallax(){
 const deck=document.querySelector(".mp-carousel-deck");
 if(!deck||reduced.matches)return;
 let pending=0;
 function reset(){
  if(pending)cancelAnimationFrame(pending);pending=0;
  deck.style.setProperty("--mo-x","0px");deck.style.setProperty("--mo-y","0px");
 }
 deck.addEventListener("pointermove",e=>{
  if(reduced.matches||!e.isPrimary||e.pointerType==="touch")return;
  const r=deck.getBoundingClientRect();
  if(!r.width||!r.height)return;
  const x=Math.max(-7,Math.min(7,(e.clientX-r.left-r.width/2)/r.width*14));
  const y=Math.max(-6,Math.min(6,(e.clientY-r.top-r.height/2)/r.height*12));
  if(pending)cancelAnimationFrame(pending);
  pending=requestAnimationFrame(()=>{deck.style.setProperty("--mo-x",x+"px");deck.style.setProperty("--mo-y",y+"px");pending=0});
 },{passive:true});
 deck.addEventListener("pointerleave",reset,{passive:true});
 deck.addEventListener("pointercancel",reset,{passive:true});
 window.addEventListener("nexus:route",reset);
}
window.addEventListener("monteir:aurora-ready",()=>{
 if(!document.body.classList.contains("monteir-reference"))return;
 attachParallax();
 if(home()?.hidden||reduced.matches||navEntry?.type==="back_forward")return;
 try{if(sessionStorage.getItem(seen)==="1")return;sessionStorage.setItem(seen,"1")}catch{return}
 const img=new Image();
 img.src=launchArt;img.decoding="async";
 const maximum=Symbol();
 let budget;
 Promise.race([img.decode(),new Promise(resolve=>{budget=setTimeout(()=>resolve(maximum),370)})])
  .then(value=>{if(value!==maximum)showIntro(img)})
  .catch(()=>{})
  .finally(()=>clearTimeout(budget));
},{once:true});
})();
