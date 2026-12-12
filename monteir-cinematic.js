(()=>{
"use strict";
const launchArt="./assets/monteir-premium-pro/cinematic-m.webp";
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
const seen="monteir-cinematic-v1";
const navEntry=performance.getEntriesByType("navigation")[0];
const el=(tag,cls)=>{const n=document.createElement(tag);n.className=cls;return n};
const home=()=>document.getElementById("view-studio");
function showIntro(logo){
 if(document.visibilityState!=="visible"||home()?.hidden||reduced.matches||performance.now()>1750)return;
 const poster=el("div","mo-cinematic-intro");
 poster.setAttribute("aria-hidden","true");poster.inert=true;
 const aurora=el("div","mo-cinematic-halo"), stage=el("div","mo-cinematic-stage"), flare=el("span","mo-cinematic-sweep");
 const word=el("strong","mo-cinematic-word");word.textContent="MONTEIR";const ai=el("em","");ai.textContent="AI";word.append(ai);
 const rule=el("span","mo-cinematic-rule"), caption=el("small","mo-cinematic-caption");caption.textContent="ТВОРЧЕСКАЯ СТУДИЯ";
 logo.className="mo-cinematic-m";logo.alt="";
 stage.append(logo,flare,word,rule,caption);poster.append(aurora,stage);
 const body=document.body;body.append(poster);
 const baseSplash=document.getElementById("nx-splash");if(baseSplash)baseSplash.hidden=true;
 const control=new AbortController();let removed=false;
 const finish=(reveal=false)=>{
  if(removed)return;removed=true;control.abort();
  clearTimeout(timer);
  poster.remove();
  if(reveal&&home()&&!home().hidden&&!reduced.matches){
   const el=home();el.classList.add("mo-first-reveal");setTimeout(()=>el.classList.remove("mo-first-reveal"),440);
  }
 };
 const timer=setTimeout(()=>finish(true),1020);
 const cancel=()=>finish(false);
 const hidden=()=>{if(document.visibilityState!=="visible")cancel()};
 const opt={signal:control.signal};
 window.addEventListener("pointerdown",cancel,{...opt,passive:true,capture:true});
 window.addEventListener("keydown",cancel,{...opt,capture:true});
 window.addEventListener("nexus:route",cancel,opt);
 window.addEventListener("pagehide",cancel,opt);
 document.addEventListener("visibilitychange",hidden,opt);
 reduced.addEventListener?.("change",cancel,opt);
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
