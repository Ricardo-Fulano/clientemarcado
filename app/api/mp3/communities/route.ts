import 'server-only'
import {communityPlan} from '../../../lib/mp3/b129-community-plan'
import {b136PrivateId} from '../../../lib/mp3/b136-scope'
import {b136PrivateView} from '../../../lib/mp3/b136-private-server'
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { usuarioDoBearer } from '../../../lib/auth-bearer-servidor'
import { moduleEnabled } from '../../../lib/mp3/access-server'
import { parseCommunityCommand, validId } from '../../../lib/mp3/community-input'
import {groupCanPreview} from '../../../lib/mp3/b88-group'
import {approvedImage} from '../../../lib/mp3/universal-policy'
import {offerImageAllowed} from '../../../lib/mp3/b92-offer-preview'
import {localOfferImage} from '../../../lib/mp3/b100-photo-url'
import {parseReadyCommand} from '../../../lib/mp3/b80def-input'
export const runtime='nodejs'
export const dynamic='force-dynamic'
const headers={'Cache-Control':'private, no-store, max-age=0','Vary':'Authorization','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}
const response=(data:unknown,status=200)=>NextResponse.json(data,{status,headers})
const fail=(code:string,status:number)=>response({ok:false,code},status)
const statuses:Record<string,number>={denied:403,upgrade:403,invalid:400,inviteInvalid:400,limit:429,duplicate:409}
async function run(request:NextRequest,op:string,payload:Record<string,unknown>,token?:string){
 if(!moduleEnabled('communities'))return fail('unavailable',404)
 const user=await usuarioDoBearer(request.headers.get('Authorization'));if(!user)return fail('session',401)
 const plan=await communityPlan(request.headers.get('Authorization'),user.id)
 if(!plan.member)return fail('upgrade',403)
 if(!plan.pro&&!['availability','list','detail','discoverOpen','joinOpen','join','leave','notify','report'].includes(op))return fail('upgrade',403)
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY
 if(!url||!key)return fail('unavailable',503)
 try{
  // Somente esta RPC. O ator e SEMPRE derivado do token autenticado; nunca do corpo.
  const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
  const {data,error}=await client.rpc(process.env.MP3_B80DEF_ENABLED==='true'?'mp80def_command':'mp3c_command',{p_actor:user.id,p_op:op,p_data:payload})
  if(error||!data||typeof data!=='object'){console.error('[mp3c] RPC failed',error?.code||'invalid_response');return fail('unavailable',503)}
  if(data.ok!==true){const code=typeof data.code==='string'&&Object.hasOwn(statuses,data.code)?data.code:'denied';return fail(code,statuses[code])}
  if(op==='detail'&&validId(payload.id)&&Array.isArray(data.materials)&&data.materials.some((m:{url?:string})=>typeof m.url==='string'&&/^https:\/\/minipage\.pro\/painel\/commerce\?oferta=[0-9a-f-]{36}$/i.test(m.url))){
   try{const {data:cards,error:cardError}=await client.rpc('mp102_community_cards',{p_actor:user.id,p_community:payload.id});if(!cardError&&cards?.ok===true&&Array.isArray(cards.items)){const byId=new Map<string,Record<string,unknown>>();for(const row of cards.items){if(!validId(row.material_id)||!validId(row.offer_id)||typeof row.source!=='string')continue;const image=typeof row.image==='string'&&((groupCanPreview(row.source)&&approvedImage(row.image,row.source,true))||offerImageAllowed(row.image,row.source)||localOfferImage(row.image))?row.image:null;byId.set(row.material_id,{id:row.offer_id,image,title:row.title,price:row.price,price_min:row.price_min,price_max:row.price_max,expires:row.expires})}data.materials=data.materials.map((m:{id:string})=>({...m,shared_offer:byId.get(m.id)||null}))}}catch{/* Existing community detail remains available if supplemental cards are unavailable. */}
  }
  // B136: private materials are read only for the selected, authorized community.
  if(op==='detail'&&validId(payload.id)&&Array.isArray(data.materials)&&data.materials.some((m:{url?:string})=>b136PrivateId(m.url))){
   try{
    const {data:r,error:e}=await client.rpc('mp136_private_read',{p_actor:user.id,p_id:null,p_community:payload.id})
    if(!e&&r?.ok===true&&Array.isArray(r.items)){
     const cards=new Map<string,NonNullable<ReturnType<typeof b136PrivateView>>>()
     for(const item of r.items){const card=b136PrivateView(item);if(card&&card.community_id===payload.id)cards.set(card.material_id,card)}
     data.materials=data.materials.map((m:{id:string;url?:string})=>{const card=cards.get(m.id);return card&&b136PrivateId(m.url)===card.id?{...m,private_offer:card}:m})
    }
   }catch{/* optional card failure does not change any existing materials or access */}
  }
  if(!plan.pro){if(op==='list'||op==='availability')data.admin=false;if(op==='detail'){data.owner=false;data.manage=false;data.members=[];data.invites=[];data.reports=[];}}
  return response(token?{...data,token}:data)
 }catch{console.error('[mp3c] RPC unavailable');return fail('unavailable',503)}
}
export async function GET(request:NextRequest){
 const q=request.nextUrl.searchParams,mode=q.get('mode')||'list',id=q.get('id')
 if(mode==='availability'||mode==='list')return run(request,mode,{})
 if(mode==='detail'&&validId(id))return run(request,mode,{id})
 return fail('invalid',400)
}
async function readBounded(request:NextRequest){
 const limit=16384,length=Number(request.headers.get('content-length')||0)
 if(!Number.isFinite(length)||length>limit||!request.body)throw Error('size')
 const reader=request.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});let size=0,raw=''
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel();throw Error('size')}raw+=decoder.decode(value,{stream:true})}raw+=decoder.decode();return JSON.parse(raw) as unknown}finally{reader.releaseLock()}
}
export async function POST(request:NextRequest){
 if(!moduleEnabled('communities'))return fail('unavailable',404)
 if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')||''))return fail('invalid',415)
 try{const raw=await readBounded(request);const parsed=process.env.MP3_B80DEF_ENABLED==='true'?parseReadyCommand(raw):parseCommunityCommand(raw);if(!parsed)return fail('invalid',400);return run(request,parsed.op,parsed.data,parsed.token)}catch{return fail('invalid',400)}
}
