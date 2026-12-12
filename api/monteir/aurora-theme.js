"use strict";
const {telegramUser,send}=require("../../lib/nexus/media-common");
const maxBody=14000;
function create({env=process.env,clock=Date.now}={}) {
  return async function auroraTheme(req,res) {
    if(req.method!=="POST") return send(res,405,{aurora:false});
    const owner=env.MONTEIR_AURORA_OWNER_ID;
    const token=env.MONTEIR_BOT_TOKEN;
    if(!/^[1-9]\d{0,15}$/.test(owner||"") || !/^\d{5,20}:[A-Za-z0-9_-]{20,100}$/.test(token||"")) return send(res,200,{aurora:false});
    if(!/^application\/json(?:\s*;|$)/i.test(req.headers["content-type"]||"")) return send(res,415,{aurora:false});
    if(Number(req.headers["content-length"])>maxBody) return send(res,413,{aurora:false});
    try {
      let size=0;
      const chunks=[];
      for await (const chunk of req) {
        size+=chunk.length;
        if(size>maxBody) return send(res,413,{aurora:false});
        chunks.push(chunk);
      }
      const data=JSON.parse(Buffer.concat(chunks).toString("utf8"));
      return send(res,200,{aurora:telegramUser(data?.initData,token,clock())===owner});
    } catch { return send(res,400,{aurora:false}); }
  };
}
module.exports=create();
module.exports.create=create;
