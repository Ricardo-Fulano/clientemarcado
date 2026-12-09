import 'server-only'
import {NextResponse} from 'next/server'
import {createClient} from '@supabase/supabase-js'
import {usuarioDoBearer} from '../../../../lib/auth-bearer-servidor'
import {moduleEnabled} from '../../../../lib/mp3/access-server'
import {lerJsonLimitado,criarLimitadorConcorrencia} from '../../../../lib/preview-link-limite'
import {validId} from '../../../../lib/mp3/community-input'
import {shopOwn} from '../../../../lib/mp3/b90-shops'
export const runtime='nodejs';export const dynamic='force-dynamic'
const slots=criarLimitadorConcorrencia(4)
const reply=(d:unknown,status=200)=>NextResponse.json(d,{status,headers:{'Cache-Control':'private, no-store','Vary':'Authorization'}})
const fail=(code:string,status:number)=>reply({ok:false,code},status)
export async function POST(req:Request){
 if(process.env.MP3_B96_FEED!=='true'||process.env.MP3_B87B_ENABLED!=='true'||process.env.MP3_FEED_MEDIA_ENABLED!=='true'||!moduleEnabled('commerce')||!moduleEnabled('feed'))return fail('unavailable',404)
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))return fail('invalid',415)
 const done=slots.tentar();if(!done)return fail('limit',429)
 try{
  const user=await usuarioDoBearer(req.headers.get('Authorization'));if(!user)return fail('session',401)
  const a=await lerJsonLimitado(req,2048);if(!a||!validId(a.id)||(a.requestId!==undefined&&!validId(a.requestId)))return fail('invalid',400)
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return fail('unavailable',503)
  const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
  const rejected=async()=>{const check=await client.rpc('mp99_feed_access',{p_actor:user.id});const code=check.data;const allowed=['feed_plan','feed_pilot','feed_pilot_scope','feed_profile','feed_suspended'];if(typeof code==='string'&&allowed.includes(code)){console.info('[mp99 feed]',code);return fail(code,403)}return fail('denied',403)}
  const gate=await client.rpc('mp88_group_command',{p_actor:user.id,p_op:'handoff',p_data:{id:a.id},p_admin:!!process.env.MP3_B87B_ADMIN_ID&&process.env.MP3_B87B_ADMIN_ID===user.id})
  const h=gate.data?.handoff;if(gate.error||gate.data?.ok!==true||!h||typeof h.source!=='string'||typeof h.url!=='string'||!shopOwn(h.source,h.url,h.source===h.url))return await rejected()
  const {data,error}=await (a.requestId===undefined?client.rpc('mp96_feed_publish',{p_actor:user.id,p_offer:a.id,p_expected_url:h.url}):client.rpc('mp98_feed_publish',{p_actor:user.id,p_offer:a.id,p_expected_url:h.url,p_request:a.requestId}))
  if(error||!data){console.error('[mp99 feed] rpc',error?.code||'empty');return fail('unavailable',503)}
  if(data.ok!==true){if(data.code==='limit')return fail('limit',429);if(data.code==='invalid')return fail('invalid',400);return await rejected()}
  if(!validId(data.id)||!['active','pending'].includes(data.state))return fail('unavailable',503)
  return reply({ok:true,id:data.id,state:data.state,existing:data.existing===true})
 }catch{return fail('unavailable',503)}finally{done()}
}
