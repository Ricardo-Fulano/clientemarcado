import 'server-only'
import {criarFetchSeguro} from '../seguranca/fetch-seguro'
import {validarUrlExterna,type ResultadoUrl} from '../seguranca/url-externa'
import {mlShort,mlReference,mlDestination,mlSocial} from './b106b-mercado-livre'
// Follow only an explicitly authorized short code, never fetch an affiliate candidate or social profile.
const cache=new Map<string,{at:number,value:string|null}>();let running=false,last=0
export async function mlResolve(raw:string,kind:'reference'|'destination',makeFetch=criarFetchSeguro):Promise<string|null>{
 const direct=kind==='reference'?mlReference(raw):mlDestination(raw);if(direct)return direct
 const source=mlShort(raw);if(!source||process.env.MP3_B106B_ML_SHORT_AUTHORIZED!=='true')return null
 const now=Date.now(),key=kind+'\n'+source;for(const [k,v] of cache)if(now-v.at>600000)cache.delete(k);const old=cache.get(key);if(old)return old.value
 if(running||now-last<2500||cache.size>=100)return null;running=true;last=now
 const deny:ResultadoUrl={ok:false,motivo:'host'};let first=true,value:string|null=null
 try{const safe=makeFetch({validarUrl:(next:string)=>{if(first){first=false;return next===source?validarUrlExterna(next):deny}const checked=validarUrlExterna(next);if(!checked.ok||checked.ehIp)return deny;value=kind==='reference'?mlReference(next):mlDestination(next);if(value||mlSocial(next))return deny;const short=mlShort(next);return short&&short===next?checked:deny}});await safe(source,{timeoutMs:5000,maxBytes:128*1024,maxRedirecionamentos:3,headers:{Accept:'text/html','User-Agent':'MiniPagePreview/1.0'}});return value}finally{running=false;cache.set(key,{at:Date.now(),value})}
}
