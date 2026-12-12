"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {createHmac}=require("node:crypto");
const {Readable}=require("node:stream");
const {create}=require("../api/monteir/aurora-theme");
const token="123456:synthetic-test-token-not-real";
const owner="1001";
const clock=()=>1_800_000_000_000;
const env={MONTEIR_AURORA_OWNER_ID:owner,MONTEIR_BOT_TOKEN:token};
const handler=create({env,clock});
function sign(id,seconds=Math.floor(clock()/1000)){
  const fields={auth_date:String(seconds),query_id:"test",user:JSON.stringify({id})};
  const text=Object.entries(fields).sort().map(([k,v])=>k+"="+v).join("\n");
  const key=createHmac("sha256","WebAppData").update(token).digest();
  return new URLSearchParams({...fields,hash:createHmac("sha256",key).update(text).digest("hex")}).toString();
}
async function request(h=handler,body={},options={}){
  const payload=Buffer.from(typeof body==="string"?body:JSON.stringify(body));
  const req=Readable.from([payload]);
  req.method=options.method||"POST";
  req.headers={"content-type":"application/json","content-length":String(payload.length),...options.headers};
  const headers={};
  return new Promise((resolve,reject)=>{
    const res={setHeader:(k,v)=>headers[k]=v,end:value=>resolve({status:res.statusCode,body:JSON.parse(value),headers})};
    h(req,res).catch(reject);
  });
}
test("allow only signed owner; do not cache or echo Telegram identity",async()=>{
  const r=await request(handler,{initData:sign(1001)});
  assert.equal(r.status,200);assert.deepEqual(r.body,{aurora:true});assert.equal(r.headers["Cache-Control"],"no-store");
});
test("deny signed visitor, bad hash, unauthenticated, stale and duplicate-field requests",async()=>{
  const signed=sign(1001);
  for(const initData of [sign(1002),signed.replace(/hash=(.)./,"hash=zz"),"",sign(1001,100),signed+"&auth_date=1"]){
    assert.deepEqual((await request(handler,{initData})).body,{aurora:false});
  }
});
test("default off with no owner or no bot configuration",async()=>{
  for(const vars of [{}, {MONTEIR_BOT_TOKEN:token},{MONTEIR_AURORA_OWNER_ID:owner}]){
    assert.deepEqual((await request(create({env:vars,clock}),{initData:sign(1001)})).body,{aurora:false});
  }
});
test("require small JSON POST with no user override",async()=>{
  assert.equal((await request(handler,{}, {method:"GET"})).status,405);
  assert.equal((await request(handler,{}, {headers:{"content-type":"text/plain"}})).status,415);
  assert.equal((await request(handler,"{")).status,400);
  assert.equal((await request(handler,"a".repeat(15000))).status,413);
  assert.deepEqual((await request(handler,{initData:sign(1002),id:1001,aurora:true})).body,{aurora:false});
});
