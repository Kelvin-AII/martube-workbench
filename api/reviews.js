const HEADERS = {'Cache-Control':'private, no-store','CDN-Cache-Control':'no-store','Vercel-CDN-Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const json=(body,status)=>Response.json(body,{status,headers:HEADERS});
export default {
  async fetch(request) {
    if(!['GET','PUT'].includes(request.method))return json({error:'method_not_allowed'},405);
    const url=new URL(request.url),origin=request.headers.get('origin');
    if(origin&&origin!==url.origin)return json({error:'origin_not_allowed'},403);
    const identity=/^Bearer ([a-f0-9]{64})$/.exec(request.headers.get('authorization')||'');
    if(!identity)return json({error:'unauthorized'},401);
    const endpoint=process.env.SUPABASE_REVIEW_URL,key=process.env.SUPABASE_REVIEW_ANON_KEY;
    if(!endpoint||!key)return json({error:'storage_not_configured'},503);
    try {
      let body;
      if(request.method==='PUT'){
        if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')||''))return json({error:'json_required'},415);
        if(Number(request.headers.get('content-length'))>20000)return json({error:'body_too_large'},413);
        const reader=request.body?.getReader();if(!reader)return json({error:'invalid_json'},400);
        const chunks=[];let length=0;
        try{for(;;){const part=await reader.read();if(part.done)break;length+=part.value.byteLength;if(length>20000){await reader.cancel();return json({error:'body_too_large'},413)}chunks.push(part.value)}}finally{reader.releaseLock()}
        body=new Uint8Array(length);let offset=0;for(const c of chunks){body.set(c,offset);offset+=c.length}
      }
      const response=await fetch(`${endpoint}${url.search}`,{method:request.method,body,signal:AbortSignal.timeout(8000),headers:{Authorization:`Bearer ${key}`,apikey:key,'Content-Type':'application/json','X-Martube-Reviewer':identity[1]}});
      const payload=await response.text();
      if(!response.headers.get('content-type')?.includes('application/json'))return json({error:'storage_unavailable'},503);
      return new Response(payload,{status:response.status,headers:{...HEADERS,'Content-Type':'application/json'}});
    }catch(error){console.error('Review service unavailable:',error?.name||'Error');return json({error:'storage_unavailable'},503)}
  }
};
