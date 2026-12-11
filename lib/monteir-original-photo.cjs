"use strict";

const GOOGLE_MODEL = "gemini-nano-banana-3";
const OPENAI_MODEL = "gpt-image-2";
const MAX_RESPONSE = 12 * 1024 * 1024;

class PhotoError extends Error {
  constructor(code, status) {
    super(code);
    this.name = "PhotoError";
    this.status = status;
  }
}

// Prepared adapter only: no environment credentials, no default network
// transport and no import from any production route.
function createPhotoClient({transport}={}) {
  if (typeof transport !== "function") throw new TypeError("explicit transport required");
  return async function generate({provider, prompt, credential, projectId}={}) {
    if (provider !== "openai" && provider !== "google") throw new PhotoError("invalid_provider");
    if (typeof prompt !== "string" || !prompt.trim() || Array.from(prompt.trim()).length > 600)
      throw new PhotoError("invalid_prompt");
    if (typeof credential !== "string" || !/^[A-Za-z0-9._~+\/=-]{16,8192}$/.test(credential))
      throw new PhotoError("invalid_credential");
    if (provider === "google" && (typeof projectId !== "string" || !/^(?:[a-z][a-z0-9-]{4,28}[a-z0-9]|[1-9]\d{5,19})$/.test(projectId)))
      throw new PhotoError("invalid_project");
    const google = provider === "google", text = prompt.trim();
    const url = google
      ? "https://aiplatform.googleapis.com/v1/projects/"+projectId+"/locations/global/publishers/google/models/"+GOOGLE_MODEL+":generateContent"
      : "https://api.openai.com/v1/images/generations";
    const payload = google
      ? {contents:[{role:"user",parts:[{text}]}],generationConfig:{
        candidateCount:1,responseModalities:["TEXT","IMAGE"],imageConfig:{aspectRatio:"1:1",imageSize:"1K"}
      }}
      : {model:OPENAI_MODEL,prompt:text,n:1,size:"1024x1024",quality:"low",output_format:"png"};
    let response;
    try {
      response = await transport(url,{
        method:"POST",headers:{Authorization:"Bearer "+credential,"Content-Type":"application/json","Accept":"application/json"},
        body:JSON.stringify(payload),redirect:"error",signal:AbortSignal.timeout(90000)
      });
    } catch { throw new PhotoError("provider_unavailable"); }
    if (!response.ok) {
      await response.body?.cancel().catch(()=>{});
      throw new PhotoError("provider_rejected",response.status);
    }
    const result = await readResult(response);
    if (!google) {
      if (!Array.isArray(result?.data) || result.data.length !== 1) throw new PhotoError("invalid_result");
      return raster(result.data[0]?.b64_json);
    }
    if (!Array.isArray(result?.candidates) || result.candidates.length !== 1) throw new PhotoError("invalid_result");
    const candidate=result.candidates[0],parts=candidate?.content?.parts;
    if ((candidate?.finishReason && candidate.finishReason!=="STOP") || !Array.isArray(parts))
      throw new PhotoError("invalid_result");
    const media=parts.filter(p=>p?.inlineData&&!p.thought).map(p=>p.inlineData);
    if (media.length !== 1 || typeof media[0]?.mimeType !== "string") throw new PhotoError("invalid_result");
    return raster(media[0]?.data,media[0].mimeType);
  };
}
async function readResult(response) {
  const reader = response.body?.getReader();
  if (!reader) throw new PhotoError("invalid_result");
  try {
    let count=0; const chunks=[];
    while (true) {
      const {done,value}=await reader.read();
      if (done) break;
      count+=value.byteLength;
      if (count>MAX_RESPONSE) { await reader.cancel(); throw new PhotoError("result_too_large"); }
      chunks.push(value);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch (e) {
    if (e instanceof PhotoError) throw e;
    throw new PhotoError("invalid_result");
  } finally { reader.releaseLock(); }
}
function raster(base64,declaredType) {
  if(typeof base64!=="string"||base64.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(base64))
    throw new PhotoError("invalid_result");
  const bytes=Buffer.from(base64,"base64"),header=bytes.subarray(0,8).toString("hex");
  const mimeType=header==="89504e470d0a1a0a"?"image/png":header.startsWith("ffd8ff")?"image/jpeg"
    :bytes.toString("ascii",0,4)==="RIFF"&&bytes.toString("ascii",8,12)==="WEBP"?"image/webp":null;
  if (!mimeType || (declaredType && declaredType!==mimeType)) throw new PhotoError("invalid_result");
  return {bytes,mimeType};
}
module.exports={createPhotoClient};
