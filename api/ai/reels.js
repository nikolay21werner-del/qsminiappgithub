"use strict";

const {randomUUID,timingSafeEqual}=require("node:crypto");
const {config,hmac,telegramUser,reserve,send,askFal}=require("../../lib/nexus/media-common");
const THRESHOLD=2_700_000, LOCAL_FILE_LIMIT=1_900_000;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MODELS=Object.freeze({
  nano:"google/nano-banana-3/edit",
  sunburst:"openai/gpt-image-2.6/sunburst/edit",
  seedance:"bytedance/seedance-2.5/flash/image-to-video",
  nanotext:"google/nano-banana-3",
  suntext:"openai/gpt-image-2.6/sunburst/text-to-image",
  seedtext:"bytedance/seedance-2.5/flash/text-to-video",
  seedref:"bytedance/seedance-2.5/flash/reference-to-video",
  music:"fal-ai/minimax-music/v2.6",
  mix:"fal-ai/ffmpeg-api/merge-audio-video"
});
const samples={
  image:"https://storage.googleapis.com/falserverless/example_inputs/nano-banana-edit-input.png",
  video:"https://storage.googleapis.com/falserverless/example_inputs/ffmpeg-video.mp4",
  audio:"https://storage.googleapis.com/falserverless/example_inputs/ffmpeg-audio.wav"
};
const estimates=new Map(),paid=new Map(),polls=new Map(),consumed=new Map();
const length=(value,n)=>typeof value==="string"?value.trim().slice(0,n):"";

function stageConfig(body){
  const step=body.step, ratio=["9:16","1:1","16:9"].includes(body.ratio)?body.ratio:"9:16";
  if(step==="portrait")return {step,model:body.model==="sunburst"?"sunburst":"nano",seconds:0,ratio,
    refs:Number.isInteger(body.refs)&&body.refs>=1&&body.refs<=3?body.refs:1};
  if(step==="video"&&[5,8].includes(body.seconds))return {step,model:"seedance",seconds:body.seconds};
  if(step==="textimage")return {step,model:body.model==="sunburst"?"suntext":"nanotext",seconds:0,ratio};
  if((step==="textvideo"||step==="refvideo")&&[5,8,15,30].includes(body.seconds)){
    const mask=step==="refvideo"?body.mask:0;
    if(!Number.isInteger(mask)||mask<0||mask>7||(step==="refvideo"&&(mask&3)===0))return null;
    return {step,model:step==="textvideo"?"seedtext":"seedref",seconds:body.seconds,ratio,quality:body.quality==="480p"?"480p":"720p",aud:body.aud===true,mask};
  }
  if(step==="music")return {step,model:step,seconds:0,vocals:body.vocals===true};
  if(step==="mix")return {step,model:step,seconds:0};
  return null;
}
function stageKey(s){return [s.step,s.model,s.seconds,s.ratio||"",s.refs||0,s.aud?1:0,s.mask||0,s.quality||"",s.vocals?1:0].join(":");}
function mac(tag, encoded, user, key){
  return hmac(hmac(key,"QN:reels:v1:"+tag),user+"\n"+encoded);
}
function seal(tag,value,user,key,ttl){
  const part=Buffer.from(JSON.stringify({...value,expires:Date.now()+ttl})).toString("base64url");
  return part+"."+mac(tag,part,user,key).toString("base64url");
}
function readSeal(tag,text,user,key){
  if(typeof text!=="string"||!/^[-_A-Za-z0-9]{1,2500}\.[-_A-Za-z0-9]{43}$/.test(text))return null;
  const [p,s]=text.split("."), provided=Buffer.from(s,"base64url"), expect=mac(tag,p,user,key);
  if(provided.length!==expect.length||!timingSafeEqual(provided,expect))return null;
  try {const value=JSON.parse(Buffer.from(p,"base64url"));return value?.expires>Date.now()&&value.expires-Date.now()<=3_600_000?value:null;}catch{return null;}
}

function validCdn(raw){
  if(typeof raw!=="string"||raw.length>1500)return null;
  try{
    const u=new URL(raw);
    return u.protocol==="https:"&&!u.port&&!u.username&&!u.password&&!u.hash&&
      /^(?:[a-z0-9-]+\.)?fal\.media$/i.test(u.hostname)&&u.pathname.startsWith("/files/")?u.href:null;
  }catch{return null;}
}
function savedFile(token,kind,user,key){
  const v=readSeal("asset",token,user,key);
  return v?.kind===kind?validCdn(v.url):null;
}
function checkFile(src,kind){
  if (typeof src!=="string"||src.length>Math.ceil(LOCAL_FILE_LIMIT*4/3)+60)return null;
  const data=src.match(/^data:(image\/jpeg|audio\/mpeg|audio\/mp4|video\/mp4);base64,([A-Za-z0-9+/]+={0,2})$/);
  if(!data||data[2].length%4!==0)return null;
  const bytes=Buffer.from(data[2],"base64");
  if(bytes.length<16||bytes.length>LOCAL_FILE_LIMIT||bytes.toString("base64")!==data[2])return null;
  if(kind==="image"&&data[1]==="image/jpeg"&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return src;
  if(kind==="audio"&&data[1]==="audio/mpeg"&&(bytes.subarray(0,3).toString()==="ID3"||bytes[0]===255&&(bytes[1]&224)===224))return src;
  if(kind==="audio"&&data[1]==="audio/mp4"&&bytes.subarray(4,8).toString()==="ftyp")return src;
  if(kind==="video"&&data[1]==="video/mp4"&&bytes.subarray(4,8).toString()==="ftyp")return src;
  return null;
}
function fileFrom(step,data){
  if(Array.isArray(data?.has_nsfw_concepts)&&data.has_nsfw_concepts.some(Boolean))return null;
  const isImage=step==="portrait"||step==="textimage";
  const f=isImage?data?.images?.[0]:step==="music"?data?.audio:data?.video;
  const url=validCdn(f?.url);
  if(!url)return null;
  const path=new URL(url).pathname;
  const mimeType=isImage?(/\.(jpe?g)$/i.test(path)?"image/jpeg":/\.png$/i.test(path)?"image/png":null):
    step==="music"?(/\.mp3$/i.test(path)?"audio/mpeg":null):(/\.mp4$/i.test(path)?"video/mp4":null);
  if(!mimeType||f?.content_type&&!([mimeType,"application/octet-stream",...(step==="music"?["audio/mp3"]:[])].includes(f.content_type)))return null;
  return {url,mimeType};
}

function inputFor(stage,body,assets){
  const imageSize=({"9:16":"portrait_16_9","16:9":"landscape_16_9","1:1":"square_hd"})[stage.ratio];
  if(stage.step==="textimage"){
    const prompt=length(body.prompt,450)||"A still life of a simple vase in soft daylight";
    const common={prompt,num_images:1,output_format:"jpeg"};
    return stage.model==="suntext"?{...common,image_size:imageSize,quality:"high"}:{...common,aspect_ratio:stage.ratio,resolution:"1K"};
  }
  if(stage.step==="textvideo"||stage.step==="refvideo"){
    const prompt=length(body.prompt,450)||"Slow cinematic camera move in a bright room.";
    const settings={prompt,duration:String(stage.seconds),aspect_ratio:stage.ratio,resolution:stage.quality,generate_audio:stage.aud};
    if(stage.step==="textvideo")return settings;
    return {...settings,...(stage.mask&1?{image_urls:[assets.image]}:{}),
      ...(stage.mask&2?{video_urls:[assets.video]}:{}),...(stage.mask&4?{audio_urls:[assets.audio]}:{})};
  }
  if(stage.step==="portrait"){
    const subject=body.subject==="vehicle"?"vehicle":body.subject==="product"?"product":"person";
    const prompt=(subject==="person"?"Create a natural 9:16 smartphone portrait from the submitted photo. Preserve likeness, age, and defining details. ":"Create an editorial 9:16 photograph of the submitted "+subject+". Preserve its shape, color, and defining details. ")+length(body.prompt,450);
    const common={prompt,image_urls:assets.images||Array(stage.refs).fill(assets.image),num_images:1,output_format:"jpeg"};
    return stage.model==="sunburst"?{...common,image_size:imageSize,quality:"high"}:{...common,aspect_ratio:stage.ratio,resolution:"1K"};
  }
  if(stage.step==="video"){
    const moves={push:"slow gentle push-in",still:"static camera with a slight handheld feel",pan:"slow lateral camera pan"};
    return {
      prompt:"Animate the supplied photo as a natural vertical video. Camera: "+(Object.hasOwn(moves,body.motion)?moves[body.motion]:moves.push)+". Preserve the pictured subject and avoid warping or adding objects. "+length(body.prompt,450),
      image_url:assets.image,duration:String(stage.seconds),aspect_ratio:"auto",resolution:"720p",generate_audio:false
    };
  }
  if(stage.step==="music"){
    const style=length(body.prompt,450)||"Instrumental G House, 124 BPM, deep bass, crisp garage drums, no vocals";
    return {prompt:style,is_instrumental:!stage.vocals,...(stage.vocals?{lyrics:length(body.lyrics,3500)||"[Verse] A simple test verse follows the rhythm."}:{}),lyrics_optimizer:false,enable_safety_checker:true,audio_setting:{format:"mp3"}};
  }
  return {video_url:assets.video,audio_url:assets.audio,video_fill:"none"};
}
async function price(stage,key){
  const endpoint=MODELS[stage.model];
  try{
    const response=await fetch("https://api.fal.ai/v1/models/pricing/estimate",{
      method:"POST",redirect:"error",signal:AbortSignal.timeout(6000),
      headers:{Authorization:"Key "+key,"Content-Type":"application/json",Accept:"application/json"},
      body:JSON.stringify({items:[{endpoint_id:endpoint,input:inputFor(stage,{},samples)}]})
    });
    if(response.ok){
      const data=await response.json(), item=data.items?.[0];
      if(item?.status==="complete"&&(item.cost_subtotal!=null||data.cost_subtotal!=null)){
        const n=Number(item.cost_subtotal??data.cost_subtotal);
        if(Number.isFinite(n)&&n>=0) return {microsUsd:Math.ceil(n*1e6),source:"provider"};
      }
    }
  }catch{}
  // Only an owner-configured estimate is used if the provider calculator has no complete estimate.
  try{
    const legacy=stage.step==="portrait"&&stage.refs===1&&stage.ratio==="9:16"?"portrait:"+stage.model:
      stage.step==="video"?"video:"+stage.seconds:stage.step==="mix"||(stage.step==="music"&&!stage.vocals)?stage.step:null;
    const keyName=legacy||stageKey(stage);
    const table=JSON.parse(process.env.NEXUS_REELS_ESTIMATES_USD||"{}");
    const n=table[keyName];
    if(typeof n==="number"&&Number.isFinite(n)&&n>0)return {microsUsd:Math.ceil(n*1e6),source:"configured"};
  }catch{}
  return null;
}
function providerPath(data,stage){
  const rid=data?.request_id;
  if(typeof rid!=="string"||!UUID.test(rid))return null;
  const endpoint="/"+MODELS[stage.model], base=endpoint.split("/").slice(0,3).join("/");
  const candidates=[base+"/requests/"+rid,endpoint+"/requests/"+rid];
  if(typeof data.response_url==="string"){
    try{const u=new URL(data.response_url);if(u.origin==="https://queue.fal.run"&&!u.search&&!u.hash&&candidates.includes(u.pathname))return u.pathname;}catch{}
  }
  return candidates[0];
}
function markConsumed(nonce,expires){
  for(const [k,v] of consumed)if(v<=Date.now())consumed.delete(k);
  if(consumed.size>=1000||consumed.has(nonce))return false;
  consumed.set(nonce,expires);return true;
}
module.exports=async function handler(req,res){
  const setup=config(),cap=Number(process.env.NEXUS_REELS_MAX_ESTIMATE_USD);
  const enabled=setup.enabled&&process.env.NEXUS_REELS_ENABLED==="true"&&Number.isFinite(cap)&&cap>0&&cap<=10;
  if(req.method==="GET")return send(res,200,{enabled});
  if(req.method!=="POST"){res.setHeader("Allow","GET, POST");return send(res,405,{error:"method_not_allowed"});}
  if(!enabled)return send(res,503,{error:"reels_not_enabled"});
  if(!/^application\/json(?:\s*;|$)/i.test(String(req.headers?.["content-type"]||"")))return send(res,415,{error:"json_required"});
  if(Number(req.headers?.["content-length"])>THRESHOLD)return send(res,413,{error:"file_too_large"});
  let body=req.body;
  if(typeof body==="string"){
    if(body.length>THRESHOLD)return send(res,413,{error:"file_too_large"});
    try{body=JSON.parse(body);}catch{return send(res,400,{error:"invalid_json"});}
  }
  if(!body||typeof body!=="object"||Array.isArray(body))return send(res,400,{error:"invalid_body"});
  const user=telegramUser(body.initData,setup.telegram);
  if(!user)return send(res,401,{error:"telegram_required"});
  if(!setup.members.has(user))return send(res,403,{error:"reels_access_denied"});
  const fail=(status,error)=>send(res,status,{error});
  const now=Date.now();
  try{
    if(body.action==="check"){
      const job=readSeal("job",body.job,user,setup.telegram);
      if(!job)return fail(410,"job_missing");
      if(!reserve(polls,user,25,210,now))return fail(429,"rate_limited");
      const status=await askFal(setup.key,job.path+"/status");
      if(status.status===404)return fail(410,"job_missing");
      if(status.data?.status==="IN_QUEUE"||status.data?.status==="IN_PROGRESS")
        return send(res,200,{status:status.data.status==="IN_QUEUE"?"queued":"running"});
      if(status.data?.status!=="COMPLETED")return fail(502,"provider_failed");
      const result=await askFal(setup.key,job.path), file=fileFrom(job.step,result.data);
      if(!file)return fail(result.status===404?410:502,"result_missing");
      return send(res,200,{status:"complete",...file,asset:seal("asset",{kind:job.step,url:file.url},user,setup.telegram,3_600_000)});
    }
    const stage=stageConfig(body);
    if(!stage)return fail(400,"invalid_stage");
    if(body.action==="quote"){
      if(!reserve(estimates,user,12,120,now))return fail(429,"rate_limited");
      const estimated=await price(stage,setup.key);
      if(!estimated)return fail(503,"estimate_unavailable");
      if(estimated.microsUsd>cap*1e6)return fail(409,"over_budget");
      return send(res,200,{estimateUsd:estimated.microsUsd/1e6,source:estimated.source,
        quote:seal("quote",{...stage,...estimated,nonce:randomUUID()},user,setup.telegram,240_000)});
    }
    if(body.action!=="submit")return fail(400,"invalid_action");
    const quote=readSeal("quote",body.quote,user,setup.telegram);
    if(!quote||stageKey(quote)!==stageKey(stage)||quote.microsUsd>cap*1e6)
      return fail(409,"quote_expired");
    let assets={};
    if(stage.step==="portrait"){
      const raw=Array.isArray(body.images)?body.images:[body.image];
      if(raw.length!==stage.refs||raw.length>3)return fail(400,"invalid_photo");
      assets.images=raw.map(x=>checkFile(x,"image"));
      if(assets.images.some(x=>!x))return fail(400,"invalid_photo");
    }else if(stage.step==="video"){
      assets.image=body.image?checkFile(body.image,"image"):savedFile(body.portrait,"portrait",user,setup.telegram);
      if(!assets.image)return fail(400,"portrait_required");
    }else if(stage.step==="textimage"||stage.step==="textvideo"||stage.step==="refvideo"){
      if(!length(body.prompt,450))return fail(400,"prompt_required");
      if(stage.step==="refvideo"){
        if(stage.mask&1)assets.image=checkFile(body.refImage,"image");
        if(stage.mask&2)assets.video=checkFile(body.refVideo,"video");
        if(stage.mask&4)assets.audio=checkFile(body.refAudio,"audio");
        if(((stage.mask&1)&&!assets.image)||((stage.mask&2)&&!assets.video)||((stage.mask&4)&&!assets.audio))
          return fail(400,"invalid_reference");
      }
    }else if(stage.step==="music"&&stage.vocals){
      if(!length(body.lyrics,3500))return fail(400,"lyrics_required");
    }else if(stage.step==="mix"){
      assets.video=savedFile(body.video,"video",user,setup.telegram);
      assets.audio=body.audioToken?savedFile(body.audioToken,"music",user,setup.telegram):checkFile(body.audio,"audio");
      if(!assets.video||!assets.audio)return fail(400,"audio_and_video_required");
    }
    if(consumed.has(quote.nonce))return fail(409,"quote_used");
    if(!reserve(paid,user,5,20,now))return fail(429,"rate_limited");
    if(!markConsumed(quote.nonce,quote.expires))return fail(409,"quote_used");
    const run=await askFal(setup.key,"/"+MODELS[stage.model],inputFor(stage,body,assets));
    const path=providerPath(run.data,stage);
    if(!path)return fail(502,"provider_submit_failed");
    return send(res,202,{status:"queued",job:seal("job",{step:stage.step,path},user,setup.telegram,3_600_000)});
  }catch{return fail(502,"provider_unavailable");}
};
