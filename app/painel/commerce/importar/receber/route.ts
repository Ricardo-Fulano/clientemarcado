import {moduleEnabled} from '../../../../lib/mp3/access-server'
import {parseSharedOffer,sharedOfferHash,type SharedOffer} from '../../../../lib/mp3/shared-offer'
export const dynamic='force-dynamic'
const safeHeaders={'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}
// Only text input, no files, no writes or auth changes. Review in authenticated panel before any save.
export async function POST(req:Request){
 if(!moduleEnabled('commerce')||!moduleEnabled('share')||process.env.MP3_SHARE_TARGET_ENABLED!=='true')return new Response(null,{status:404,headers:safeHeaders})
 const target='/painel/commerce/importar';const redirect=(offer?:SharedOffer|null)=>new Response(null,{status:303,headers:{...safeHeaders,Location:target+(offer?sharedOfferHash(offer)+'&mobile=1':'')}})
 if(!/^application\/x-www-form-urlencoded(?:\s*;|$)/i.test(req.headers.get('content-type')||'')||!req.body||Number(req.headers.get('content-length')||0)>16384)return redirect()
 const reader=req.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});let timer:ReturnType<typeof setTimeout>|undefined;let size=0,text=''
 try{const timeout=new Promise<never>((_,reject)=>{timer=setTimeout(()=>{void reader.cancel().catch(()=>{});reject(Error('timeout'))},3000)});for(;;){const chunk=await Promise.race([reader.read(),timeout]);if(chunk.done)break;size+=chunk.value.byteLength;if(size>16384){void reader.cancel().catch(()=>{});return redirect()}text+=decoder.decode(chunk.value,{stream:true})}text+=decoder.decode();const params=new URLSearchParams(text);return redirect(parseSharedOffer(params.get('text')||'',params.get('title'),params.get('url')))}catch{return redirect()}finally{clearTimeout(timer);try{reader.releaseLock()}catch{}}
}
