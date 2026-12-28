import 'server-only'
import {after} from 'next/server'
import type {SupabaseClient} from '@supabase/supabase-js'
import {validId} from './community-input'
import {pilotEnabled,pilotIdentity,queryPilot} from './b130y1-commission-server'
import {referenceEnabled} from './b130z9-reference-server'

type Kind='listed'|'smart'|'added'|'consult'|'copy'|'link'|'favorite'
type JobStatus='disabled'|'busy'|'idle'|'updated'|'no_offer'|'limit'|'unavailable'
const adminId=()=>process.env.MP3_B87B_ADMIN_ID||''
export const autoReferenceEnabled=()=>process.env.MP3_B1364_AUTO_REFERENCE==='true'&&referenceEnabled()&&validId(adminId())&&pilotEnabled(adminId(),true)
// Compatibility only: older open clients fall back to the original Recent list.
export const interestSort=(v:unknown):v is 'popular'|'copied'|'linked'=>v==='popular'||v==='copied'||v==='linked'
let running=false,lastClaimAttempt=0

// Same bounded SQL lease for both traffic-driven work and the optional authenticated scheduler.
// A single invocation can claim at most one identity. No user payload selects the API identity.
export async function runReferenceJob(c:SupabaseClient):Promise<JobStatus>{
 if(!autoReferenceEnabled())return 'disabled'
 if(running||Date.now()-lastClaimAttempt<10000)return 'busy'
 running=true;lastClaimAttempt=Date.now()
 try{
  const {data,error}=await c.rpc('mp1364_claim').abortSignal(AbortSignal.timeout(2500))
  if(error)return 'unavailable'
  if(!data)return 'idle'
  if(!validId(data.token))return 'unavailable'
  const parts=typeof data.identity==='string'&&/^\d{1,19}:\d{1,19}$/.test(data.identity)?data.identity.split(':'):null
  const identity=parts?pilotIdentity('https://shopee.com.br/product/'+parts[0]+'/'+parts[1]):null
  const result=identity&&autoReferenceEnabled()?await queryPilot(adminId(),identity,true):{code:'unavailable' as const,quote:null}
  const q=result.quote
  const finished=await c.rpc('mp1364_finish',{p_token:data.token,p_code:result.code,p_rate:q?.rate??null,p_price:q?.price??null,p_observed:q?.observedAt??null,p_until:q?.validUntil??null}).abortSignal(AbortSignal.timeout(3500))
  if(finished.error||finished.data!==true)return 'unavailable'
  if(result.code==='ok')return q?'updated':'unavailable'
  return result.code
 }catch{return 'unavailable'}finally{running=false}
}
export function noteOffers(c:SupabaseClient,actor:string,admin:boolean,kind:Kind,raw:unknown){
 if(!autoReferenceEnabled()||!Array.isArray(raw))return
 const ids=[...new Set(raw.map(x=>typeof x==='string'?x:x?.id).filter(validId))].slice(0,21)
 if(!ids.length)return
 // All targets are validated from the general bank by the server-only SQL.
 try{after(async()=>{
  try{
   if(!autoReferenceEnabled())return
   const noted=await c.rpc('mp1364_note',{p_actor:actor,p_admin:admin,p_kind:kind,p_ids:ids}).abortSignal(AbortSignal.timeout(2500))
   if(noted.error||noted.data!==true)return
   await runReferenceJob(c)
  }catch{/* optional worker must never break an already successful request */}
 })}catch{/* unsupported execution context: no work */}
}
