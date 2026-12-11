"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {createPhotoClient}=require("../lib/monteir-original-photo.cjs");
const credential="unit-test-credential-never-live",prompt="Новогодний портрет у ёлки";
const png="iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jC1sAAAAASUVORK5CYII=";

test("GPT Image 2: fixed model, one square image and authenticated request",async()=>{
 let calls=0;
 const generate=createPhotoClient({transport:async(url,options)=>{
  calls++;
  assert.equal(url,"https://api.openai.com/v1/images/generations");
  assert.equal(options.headers.Authorization,"Bearer "+credential);
  assert.equal(options.redirect,"error");
  assert.deepEqual(JSON.parse(options.body),{model:"gpt-image-2",prompt,n:1,size:"1024x1024",quality:"low",output_format:"png"});
  return Response.json({data:[{b64_json:png}]});
 }});
 assert.deepEqual(await generate({provider:"openai",prompt,credential,n:5}),{bytes:Buffer.from(png,"base64"),mimeType:"image/png"});
 assert.equal(calls,1);
});
test("Nano Banana 3: Google Cloud global endpoint sends text only and extracts final image",async()=>{
 const generate=createPhotoClient({transport:async(url,options)=>{
  assert.equal(url,"https://aiplatform.googleapis.com/v1/projects/monteir-test/locations/global/publishers/google/models/gemini-nano-banana-3:generateContent");
  assert.equal(options.headers.Authorization,"Bearer "+credential);
  assert.deepEqual(JSON.parse(options.body),{contents:[{role:"user",parts:[{text:prompt}]}],generationConfig:{
   candidateCount:1,responseModalities:["TEXT","IMAGE"],imageConfig:{aspectRatio:"1:1",imageSize:"1K"}
  }});
  return Response.json({candidates:[{finishReason:"STOP",content:{parts:[
   {thought:true,inlineData:{mimeType:"image/png",data:"ignored"}},{text:"Готово."},{inlineData:{mimeType:"image/png",data:png}}
  ]}}]});
 }});
 const result=await generate({provider:"google",projectId:"monteir-test",prompt,credential,input_image:"not forwarded"});
 assert.equal(result.mimeType,"image/png");
 assert.equal(result.bytes.toString("base64"),png);
});
test("no default transport and no calls when validation fails",async()=>{
 assert.throws(()=>createPhotoClient(),/explicit transport required/);
 let calls=0;
 const generate=createPhotoClient({transport:async()=>{calls++;}});
 await assert.rejects(generate({provider:"unknown",prompt,credential}),/invalid_provider/);
 await assert.rejects(generate({provider:"google",projectId:"evil.example/",prompt,credential}),/invalid_project/);
 await assert.rejects(generate({provider:"openai",prompt:" ",credential}),/invalid_prompt/);
 assert.equal(calls,0);
});
test("provider rejection stops, without retry or exposing the body",async()=>{
 let calls=0;
 const generate=createPhotoClient({transport:async()=>{calls++;return new Response("private",{status:402});}});
 await assert.rejects(generate({provider:"openai",prompt,credential}),e=>e.message==="provider_rejected"&&e.status===402);
 assert.equal(calls,1);
});
test("rejects multiple images, remote URLs, non-raster output and blocked requests",async()=>{
 for(const data of [[{b64_json:png},{b64_json:png}],[{url:"https://fixture.invalid/i"}],[{b64_json:Buffer.from("<svg/>").toString("base64")}]]) {
  const generate=createPhotoClient({transport:async()=>Response.json({data})});
  await assert.rejects(generate({provider:"openai",prompt,credential}),/invalid_result/);
 }
 const generate=createPhotoClient({transport:async()=>Response.json({candidates:[{finishReason:"SAFETY"}]})});
 await assert.rejects(generate({provider:"google",projectId:"monteir-test",prompt,credential}),/invalid_result/);
});
