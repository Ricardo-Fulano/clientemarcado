import 'server-only'
import {createHash} from 'node:crypto'
import {SHOPEE_ENDPOINT,shopeeIdentity,shopeeId} from './providers/shopee-normalize'

type Identity={shopId:string;itemId:string}
export type PilotQuote={rate:number;kind:'total';scope:'account';observedAt:string;validUntil:string;amount?:number;price?:number}
type Result={quote:PilotQuote|null;code:'ok'|'unavailable'|'no_offer'|'limit'}
const TTL=6*60*60*1000, DAY=24*60*60*1000
const cache=new Map<string,PilotQuote>()
let calls:number[]=[],inFlight=false,lastCall=0
export function pilotEnabled(actor:string,local:boolean){return ((local&&process.env.NODE_ENV==='development'&&process.env.VERCEL!=='1')||(process.env.NODE_ENV==='production'&&process.env.VERCEL==='1'&&process.env.VERCEL_ENV==='production'))&&process.env.MP3_B130Y1_SHOPEE_COMMISSION==='true'&&!!process.env.MP3_B87B_ADMIN_ID&&actor===process.env.MP3_B87B_ADMIN_ID&&/^\d{1,32}$/.test(process.env.SHOPEE_AFFILIATE_APP_ID||'')&&!!process.env.SHOPEE_AFFILIATE_SECRET&&process.env.NODE_TLS_REJECT_UNAUTHORIZED!=='0'}
export const pilotIdentity=shopeeIdentity
const key=(actor:string,ids:Identity)=>actor+':'+ids.shopId+':'+ids.itemId
export function cachedPilot(actor:string,ids:Identity,now=Date.now()){const k=key(actor,ids),q=cache.get(k);if(!q||Date.parse(q.validUntil)<=now){cache.delete(k);return null}return q}
export function signedCommissionRequest(ids:Identity,appId:string,secret:string,timestamp:number){
 if(!shopeeId(ids.shopId)||!shopeeId(ids.itemId)||!/^\d{1,32}$/.test(appId)||!secret||!Number.isSafeInteger(timestamp))throw Error('configuration')
 const payload=JSON.stringify({query:`query { productOfferV2(itemId:${ids.itemId},shopId:${ids.shopId},page:1,limit:1) { nodes { itemId shopId commissionRate commission price periodStartTime periodEndTime } } }`})
 const signature=createHash('sha256').update(appId+timestamp+payload+secret,'utf8').digest('hex')
 return {payload,authorization:`SHA256 Credential=${appId}, Timestamp=${timestamp}, Signature=${signature}`}
}
const obj=(v:unknown):Record<string,unknown>=>v&&typeof v==='object'&&!Array.isArray(v)?v as Record<string,unknown>:{}
function decimal(v:unknown,max:number){const s=typeof v==='number'?String(v):typeof v==='string'?v.trim().replace(',','.'):'';if(!/^\d{1,12}(?:\.\d{1,8})?$/.test(s))return null;const n=Number(s);return Number.isFinite(n)&&n>=0&&n<=max?n:null}
export function normalizeCommission(input:unknown,ids:Identity,now=Date.now()):PilotQuote|null{
 const root=obj(input);if(Array.isArray(root.errors)&&root.errors.length)throw Error('upstream')
 const nodes=obj(obj(root.data).productOfferV2).nodes;if(!Array.isArray(nodes))throw Error('upstream')
 const matching=nodes.map(obj).filter(n=>shopeeId(n.shopId)===ids.shopId&&shopeeId(n.itemId)===ids.itemId);if(matching.length!==1)return null
 const n=matching[0],rate=decimal(n.commissionRate,1);if(rate===null)return null
 const start=decimal(n.periodStartTime,253402300799),end=decimal(n.periodEndTime,253402300799);if(start!==null&&start*1000>now||end!==null&&end*1000<=now)return null
 const until=Math.min(now+TTL,end===null?now+TTL:end*1000);if(until<=now)return null
 const amount=decimal(n.commission,1e9),price=decimal(n.price,1e9)
 // Preserve the API's estimate only with its own reference price, not a different card price.
 return {rate:Math.round(rate*1000000)/10000,kind:'total',scope:'account',observedAt:new Date(now).toISOString(),validUntil:new Date(until).toISOString(),...(amount!==null&&price!==null&&price>0?{amount,price}:{})}
}
export async function queryPilot(actor:string,ids:Identity):Promise<Result>{
 if(!pilotEnabled(actor,true))return {quote:null,code:'unavailable'}
 const found=cachedPilot(actor,ids);if(found)return {quote:found,code:'ok'}
 const now=Date.now();calls=calls.filter(t=>now-t<DAY)
 if(inFlight||now-lastCall<1000||calls.length>=100)return {quote:null,code:'limit'}
 inFlight=true;lastCall=now;calls.push(now)
 try{
  const {payload,authorization}=signedCommissionRequest(ids,process.env.SHOPEE_AFFILIATE_APP_ID||'',process.env.SHOPEE_AFFILIATE_SECRET||'',Math.floor(now/1000))
  const res=await fetch(SHOPEE_ENDPOINT,{method:'POST',headers:{Authorization:authorization,'Content-Type':'application/json',Accept:'application/json'},body:payload,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(7000)})
  if(res.status===429)return {quote:null,code:'limit'};if(!res.ok||!res.body)return {quote:null,code:'unavailable'}
  const reader=res.body.getReader(),chunks:Uint8Array[]=[];let size=0
  try{while(true){const r=await reader.read();if(r.done)break;size+=r.value.length;if(size>256*1024){await reader.cancel();return {quote:null,code:'unavailable'}}chunks.push(r.value)}}finally{reader.releaseLock()}
  const data=JSON.parse(Buffer.concat(chunks).toString('utf8'));if(Array.isArray(data?.errors)&&data.errors.some((e:{extensions?:{code?:unknown}})=>String(e?.extensions?.code)==='10030'))return {quote:null,code:'limit'}
  const quote=normalizeCommission(data,ids);if(!quote)return {quote:null,code:'no_offer'}
  for(const [k,v] of cache)if(Date.parse(v.validUntil)<=Date.now())cache.delete(k)
  if(cache.size>=1000)cache.delete(cache.keys().next().value!)
  cache.set(key(actor,ids),quote);return {quote,code:'ok'}
 }catch{return {quote:null,code:'unavailable'}}finally{inFlight=false}
}
