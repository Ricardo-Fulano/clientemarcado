import 'server-only'
import {createHash} from 'node:crypto'
import type {SupabaseClient} from '@supabase/supabase-js'
import {validId} from './community-input'
import type {PilotQuote} from './b130y1-commission-server'

// Enable ONLY after authorization to retain and redistribute these offer rates.
export const referenceEnabled=()=>process.env.MP3_B130Z9_REFERENCE_AUTHORIZED==='true'
const table='mp130z9_reference_quotes'
const TTL=6*60*60*1000
const hash=(source:string)=>createHash('sha256').update(source,'utf8').digest('hex')
function itemInfo(raw:unknown,now:number){
 if(!raw||typeof raw!=='object')return null
 const x=raw as Record<string,unknown>
 if(!validId(x.id)||x.market!=='shopee'||typeof x.source!=='string'||!x.source||typeof x.expires!=='string')return null
 const expires=Date.parse(x.expires)
 if(!Number.isFinite(expires)||expires<=now)return null
 return {id:x.id,sourceHash:hash(x.source),expires}
}
function validRate(rate:unknown):rate is number{return typeof rate==='number'&&Number.isFinite(rate)&&rate>=0&&rate<=100}
function validPrice(price:unknown):price is number{return typeof price==='number'&&Number.isFinite(price)&&price>0&&price<=1e9}
export async function saveReference(c:SupabaseClient,actor:string,item:unknown,q:PilotQuote|null){
 // Only the existing verified administrator operation calls this helper.
 if(!referenceEnabled()||!process.env.MP3_B87B_ADMIN_ID||actor!==process.env.MP3_B87B_ADMIN_ID||!q||q.scope!=='account'||q.kind!=='total'||!validRate(q.rate))return
 const now=Date.now(),x=itemInfo(item,now),observed=Date.parse(q.observedAt),until=Math.min(Date.parse(q.validUntil),observed+TTL,x?.expires??0)
 if(!x||!Number.isFinite(observed)||observed>now||!Number.isFinite(until)||until<=now)return
 try{await c.from(table).upsert({post_id:x.id,source_hash:x.sourceHash,rate:q.rate,price:validPrice(q.price)?q.price:null,observed_at:new Date(observed).toISOString(),valid_until:new Date(until).toISOString()},{onConflict:'post_id'}).abortSignal(AbortSignal.timeout(1500))}catch{/* optional; original admin quote remains available */}
}
type ReferenceQuote={rate:number;kind:'total';scope:'reference';observedAt:string;validUntil:string;price?:number;amount?:number}
export async function readReferences(c:SupabaseClient,items:unknown):Promise<Record<string,ReferenceQuote>>{
 const out:Record<string,ReferenceQuote>={}
 if(!referenceEnabled()||!Array.isArray(items))return out
 const now=Date.now(),wanted=new Map<string,NonNullable<ReturnType<typeof itemInfo>>>()
 for(const item of items.slice(0,100)){const x=itemInfo(item,now);if(x)wanted.set(x.id,x)}
 if(!wanted.size)return out
 try{
  const stamp=new Date(now).toISOString()
  const {data,error}=await c.from(table).select('post_id,source_hash,rate,price,observed_at,valid_until').in('post_id',[...wanted.keys()]).lte('observed_at',stamp).gt('valid_until',stamp).limit(100).abortSignal(AbortSignal.timeout(1500))
  if(error||!Array.isArray(data))return out
  for(const row of data){
   const x=wanted.get(row.post_id);if(!x||x.sourceHash!==row.source_hash||row.rate==null)continue
   const rate=Number(row.rate),observed=Date.parse(row.observed_at),until=Math.min(Date.parse(row.valid_until),observed+TTL,x.expires)
   if(!validRate(rate)||!Number.isFinite(observed)||observed>now||!Number.isFinite(until)||until<=now)continue
   const price=row.price==null?null:Number(row.price)
   // Never disclose the administrator's returned commission amount, even when authorized rates are shared.
   out[x.id]={rate,kind:'total',scope:'reference',observedAt:new Date(observed).toISOString(),validUntil:new Date(until).toISOString(),...(validPrice(price)?{price,amount:Math.round(price*rate)/100}:{})}
  }
 }catch{/* fail open for the product list, fail closed for reference data */}
 return out
}
