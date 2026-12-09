import 'server-only'
import {NextResponse} from 'next/server'
import {createClient} from '@supabase/supabase-js'
import {usuarioDoBearer} from '../../../lib/auth-bearer-servidor'
import {moduleEnabled} from '../../../lib/mp3/access-server'
import {lerJsonLimitado} from '../../../lib/preview-link-limite'
import {validId} from '../../../lib/mp3/community-input'
import {inspectProductUrl} from '../../../lib/mp3/commerce-url'
import {shopeeIdentity,shopeeShort} from '../../../lib/mp3/providers/shopee-normalize'
import {shopeePilot,resolveShopee,queryShopee,signPreview,verifyPreview,persistAllowed,persistImageAllowed} from '../../../lib/mp3/providers/shopee-server'
export const runtime='nodejs'
export const dynamic='force-dynamic'
const reply=(d:unknown,status=200)=>NextResponse.json(d,{status,headers:{'Cache-Control':'private, no-store','Vary':'Authorization','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}})
const fail=(code:string,status:number)=>reply({ok:false,code},status)
async function context(req:Request){
 if(!moduleEnabled('commerce'))return null
 const user=await usuarioDoBearer(req.headers.get('authorization'));if(!user||!shopeePilot(user.id))return null
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return null
 const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
 const {data,error}=await client.rpc('mp3k_guard',{p_actor:user.id});if(error||data!==true)return null
 return {user,client}
}
export async function GET(req:Request){try{return reply({ok:true,available:!!await context(req),canSave:persistAllowed()})}catch{return reply({ok:true,available:false})}}
export async function POST(req:Request){
 try{
  const ctx=await context(req);if(!ctx)return fail('unavailable',403)
  const {user,client}=ctx
  if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))return fail('invalid',415)
  const b=await lerJsonLimitado(req,16384);if(!b)return fail('invalid',400)
  if(b.op==='preview'){
   const p=inspectProductUrl(b.url);if(!p||b.rights!==true||(!shopeeIdentity(p.url)&&!shopeeShort(p.url)))return fail('invalid',400)
   const reserve=await client.rpc('mp3k_reserve',{p_actor:user.id});if(reserve.error)return fail('unavailable',503);if(reserve.data!==true)return fail('limit',429)
   const ids=await resolveShopee(p.url);if(!ids)return fail('unresolved',422)
   const details=await queryShopee(ids).catch(async e=>{if(e instanceof Error&&e.message==='limit')await client.rpc('mp3k_pause',{p_actor:user.id});throw e});if(!details)return fail('notFound',404)
   return reply({ok:true,details,token:signPreview(user.id,p.url,details),canSave:persistAllowed()})
  }
  if(b.op==='save'){
   if(!persistAllowed())return fail('permission',403)
   const s=verifyPreview(b.token,user.id);if(!s||b.url!==s.url)return fail('expired',400)
   const title=typeof b.title==='string'?b.title.trim():'';if(!title||title.length>120||/[\u0000-\u001f\u007f]/.test(title)||!(b.collection===null||validId(b.collection)))return fail('invalid',400)
   const details={...s.details,image:b.galleryManaged!==true&&persistImageAllowed()?s.details.image:null}
   const {data,error}=await client.rpc('mp3k_save',{p_actor:user.id,p_url:s.url,p_title:title,p_collection:b.collection,p_details:details})
   if(error||!data)return fail('unavailable',503)
   if(data.ok!==true)return fail(data.code||'unavailable',data.code==='limit'?429:409)
   return reply(data)
  }
  return fail('invalid',400)
 }catch(e){const code=e instanceof Error?e.message:'';return fail(['limit','configuration','upstream'].includes(code)?code:'unavailable',code==='limit'?429:503)}
}
