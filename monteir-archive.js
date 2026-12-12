(()=>{
"use strict";
/* ZIP32 stored entries, browser-only. Bounded by callers and checked again here. */
const enc=new TextEncoder(), MAX=48*1024*1024;
const lookup=Uint32Array.from({length:256},(_,i)=>{
 let crc=i;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);return crc>>>0;
});
async function crc32(blob){
 let crc=0xffffffff;
 for(let i=0;i<blob.size;i+=256*1024){
  const u=new Uint8Array(await blob.slice(i,i+256*1024).arrayBuffer());
  for(const byte of u)crc=(crc>>>8)^lookup[(crc^byte)&255];
 }
 return (crc^0xffffffff)>>>0;
}
const dest=n=>new DataView(new ArrayBuffer(n));
const write16=(h,i,v)=>h.setUint16(i,v,true), write32=(h,i,v)=>h.setUint32(i,v,true);
function stamps(time){
 const t=new Date(Number.isFinite(time)?time:Date.now());
 const y=Math.max(1980,Math.min(2107,t.getFullYear()));
 return {time:(t.getHours()<<11)|(t.getMinutes()<<5)|(t.getSeconds()>>1),day:((y-1980)<<9)|((t.getMonth()+1)<<5)|t.getDate()};
}
async function createZip(raw){
 if(!Array.isArray(raw)||!raw.length||raw.length>37)throw Error("Архив не содержит работ.");
 let total=0;const keys=new Set();
 const files=raw.map(f=>{
  if(!(f?.blob instanceof Blob)||typeof f.name!=="string"||!/^[-a-zA-Z0-9_/]{1,70}\.[a-z0-9]{2,6}$/.test(f.name)||f.name.startsWith("/")||f.name.includes("//")||keys.has(f.name))throw Error("В архиве недопустимое имя файла.");
  keys.add(f.name);total+=f.blob.size;return {...f,filename:enc.encode(f.name)};
 });
 if(total>MAX)throw Error("В архив помещается до 48 МБ. Выбери тип, модель или категорию, чтобы скачать часть работ.");
 const local=[], central=[];
 let offset=0, dirSize=0;
 for(const {blob,filename,created} of files){
  const size=blob.size, crc=await crc32(blob), date=stamps(created);
  const a=dest(30), b=dest(46);
  write32(a,0,0x04034b50);write16(a,4,20);write16(a,6,0x800);
  write16(a,10,date.time);write16(a,12,date.day);write32(a,14,crc);write32(a,18,size);write32(a,22,size);write16(a,26,filename.length);
  write32(b,0,0x02014b50);write16(b,4,20);write16(b,6,20);write16(b,8,0x800);
  write16(b,12,date.time);write16(b,14,date.day);write32(b,16,crc);write32(b,20,size);write32(b,24,size);write16(b,28,filename.length);write32(b,42,offset);
  local.push(a.buffer,filename,blob);central.push(b.buffer,filename);
  offset+=30+filename.length+size;dirSize+=46+filename.length;
 }
 const end=dest(22);
 write32(end,0,0x06054b50);write16(end,8,files.length);write16(end,10,files.length);write32(end,12,dirSize);write32(end,16,offset);
 return new Blob([...local,...central,end.buffer],{type:"application/zip"});
}
window.MonteirArchive=Object.freeze({createZip});
})();
