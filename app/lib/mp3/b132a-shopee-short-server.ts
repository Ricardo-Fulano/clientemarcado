import 'server-only'
import {createHash} from 'node:crypto'
import {canonicalShopee,shopeeCandidate,shortShopee} from './b103a-shopee'
import {SHOPEE_ENDPOINT} from './providers/shopee-normalize'
import {pilotEnabled} from './b130y1-commission-server'

// The existing API belongs to one account, not to subscribers. Never use subIds as an affiliate ID.
const cache=new Map<string,{url:string;until:number}>()
let calls:number[]=[],lastCall=0,inFlight=false
export function shortRequest(destination:string,appId:string,secret:string,ts:number){
 if(canonicalShopee(destination)!==destination||!/^\d{11}$/.test(appId)||!secret||!Number.isSafeInteger(ts))throw Error('configuration')
 const payload=JSON.stringify({query:`mutation { generateShortLink(input: { originUrl: ${JSON.stringify(destination)} }) { shortLink } }`})
 const signature=createHash('sha256').update(appId+ts+payload+secret,'utf8').digest('hex')
 return {payload,authorization:`SHA256 Credential=${appId}, Timestamp=${ts}, Signature=${signature}`}
}
export async function officialShortForAdmin(actor:string,destination:string,ref:string,original:string):Promise<string|null>{
 const appId=process.env.SHOPEE_AFFILIATE_APP_ID||'',secret=process.env.SHOPEE_AFFILIATE_SECRET||''
 if(!pilotEnabled(actor,true)||ref!==appId||!secret||!destination||canonicalShopee(destination)!==destination||shopeeCandidate(destination,ref)!==original)return null
 const now=Date.now(),key=actor+':'+ref+':'+destination;const hit=cache.get(key);if(hit&&hit.until>now)return hit.url
 calls=calls.filter(t=>now-t<86400000);if(inFlight||now-lastCall<1000||calls.length>=100)return null
 inFlight=true;lastCall=now;calls.push(now)
 try{
  const {payload,authorization}=shortRequest(destination,appId,secret,Math.floor(now/1000))
  const res=await fetch(SHOPEE_ENDPOINT,{method:'POST',headers:{Authorization:authorization,'Content-Type':'application/json',Accept:'application/json'},body:payload,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(7000)})
  if(!res.ok||!res.body)return null
  const reader=res.body.getReader(),chunks:Uint8Array[]=[];let size=0
  try{while(true){const r=await reader.read();if(r.done)break;size+=r.value.length;if(size>64*1024){await reader.cancel();return null}chunks.push(r.value)}}finally{reader.releaseLock()}
  const data=JSON.parse(Buffer.concat(chunks).toString('utf8'));if(Array.isArray(data?.errors)&&data.errors.length)return null
  const short=data?.data?.generateShortLink?.shortLink;if(!shortShopee(short))return null
  for(const [k,v] of cache)if(v.until<=now)cache.delete(k);while(cache.size>=256){const k=cache.keys().next().value;if(k===undefined)break;cache.delete(k)}
  cache.set(key,{url:short,until:now+3600000});return short
 }catch{return null}finally{inFlight=false}
}
