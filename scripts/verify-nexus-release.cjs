"use strict";
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { test } = require("node:test");
const nexus = require("../api/ai/nexus");
const health = require("../api/ai/health");
const tools = require("../api/ai/tools");

const token = "local-test-token";
function initData(fields) {
  const values = {
    auth_date: String(Math.floor(Date.now()/1000)),
    signature: "local-test-modern-signature",
    user: JSON.stringify({id: 101, language_code: "ru"}),
    ...fields
  };
  const msg = Object.keys(values).sort().map(key => key+"="+values[key]).join("\n");
  const secret = crypto.createHmac("sha256","WebAppData").update(token).digest();
  return new URLSearchParams({...values,hash:crypto.createHmac("sha256",secret).update(msg).digest("hex")}).toString();
}
function call(handler, method, body) {
  return new Promise((resolve,reject) => {
    const res = { statusCode:200, setHeader(){}, end(value){resolve({status:this.statusCode,body:JSON.parse(value)});} };
    Promise.resolve(handler({method,body,headers:{}},res)).catch(reject);
  });
}
test("Nexus on modern Telegram initData signs and verifies before reaching provider", async () => {
  const env = {...process.env}, nativeFetch = global.fetch;
  try {
    for(const k of ["TELEGRAM_BOT_TOKEN","BOT_TOKEN","AI_API_KEY","OPENAI_API_KEY","AI_AUTH_MODE","AI_PROVIDER","AI_ALLOW_NO_KEY","AI_BASE_URL","AI_MODEL","OPENAI_MODEL"]) delete process.env[k];
    assert.equal((await call(health,"GET")).status,503);
    assert.equal((await call(tools,"GET")).body.tools.find(x=>x.id==="nexus-chat").status,"disabled");
    process.env.BOT_TOKEN = token;
    process.env.OPENAI_API_KEY = "local-test-provider-key";
    let requests = 0;
    global.fetch = async (url, opts) => {
      requests++;
      assert.equal(url, "https://api.openai.com/v1/chat/completions");
      assert.equal(opts.headers.Authorization, "Bearer local-test-provider-key");
      const data = JSON.parse(opts.body);
      assert.equal(data.messages.at(-1).role,"user");
      return {ok:true,json:async()=>({choices:[{message:{content:"Локальный тестовый ответ"}}]})};
    };
    assert.equal((await call(nexus,"POST",{prompt:"Локальный тест",initData:""})).status,401);
    assert.equal((await call(nexus,"POST",{prompt:"Локальный тест",initData:initData({auth_date:"123"})})).status,401);
    assert.equal((await call(nexus,"POST",{prompt:"Локальный тест",initData:initData({auth_date:"Infinity"})})).status,401);
    assert.equal((await call(nexus,"POST",{prompt:"Локальный тест",initData:initData()+"&auth_date=0"})).status,401);
    assert.equal(requests,0);
    assert.equal((await call(health,"GET")).body.capabilities.chat,true);
    const agent = await call(nexus,"POST",{prompt:"Помоги сделать план",mode:"agent",initData:initData()});
    assert.equal(agent.status,200);
    assert.equal(agent.body.mode,"agent");
    assert.equal(agent.body.reply,"Локальный тестовый ответ");
    assert.equal(requests,1);
  } finally { global.fetch=nativeFetch;process.env=env; }
});
