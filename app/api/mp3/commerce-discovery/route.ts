import 'server-only'
import {NextResponse} from 'next/server'
import {createClient} from '@supabase/supabase-js'
import {usuarioDoBearer} from '../../../lib/auth-bearer-servidor'
import {moduleEnabled} from '../../../lib/mp3/access-server'
import {lerJsonLimitado,criarLimitadorConcorrencia} from '../../../lib/preview-link-limite'
import {validId} from '../../../lib/mp3/community-input'
import {canonicalProduct} from '../../../lib/mp3/b80bc-link'
import {collectiveIdentity,catalogHosts} from '../../../lib/mp3/b80a-identity'
export const runtime='nodejs'
export const dynamic='force-dynamic'
const headers={'Cache-Control':'private, no-store, max-age=0','Vary':'Authorization','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}
const reply=(x:unknown,status=200)=>NextResponse.json(x,{status,headers})
const fail=(code:string,status:number)=>reply({ok:false,code},status)
const slots=criarLimitadorConcorrencia(8)
const hosts=()=> (process.env.MP3_B80A_ALLOWED_HOSTS||'').split(',').map(s=>s.trim().toLowerCase()).filter(h=>catalogHosts.some(x=>x===h))
export async function POST(req:Request){
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))return fail('invalid',415)
 const release=slots.tentar();if(!release)return fail('limit',429)
 try{
  const a=await lerJsonLimitado(req,4096);if(!a)return fail('invalid',400)
  const op=a.op,allowed=hosts();if(typeof op!=='string'||!['search','status','publish','withdraw'].includes(op))return fail('invalid',400)
  if(op!=='withdraw'&&(!moduleEnabled('commerce')||process.env.MP3_B80A_ENABLED!=='true'||!allowed.length))return fail('unavailable',404)
  const user=await usuarioDoBearer(req.headers.get('Authorization'));if(!user)return fail('session',401)
  let data:Record<string,unknown>
  if(op==='search'){
   if(typeof a.q!=='string'||a.q.trim().length<2||a.q.trim().length>80||/[\u0000-\u001f\u007f]/.test(a.q)||a.after!=null&&!validId(a.after))return fail('invalid',400)
   data={q:a.q.trim(),after:a.after??null}
  }else{
   if(!validId(a.id))return fail('invalid',400);data={id:a.id}
   if(op==='publish'){
    const p=collectiveIdentity(a.url,a.country,allowed);if(!p||a.rights!==true||typeof a.title!=='string'||!a.title.trim()||a.title.length>120||/[\u0000-\u001f\u007f]/.test(a.title)||/(?:https?:\/\/|www\.|@)/i.test(a.title))return fail('invalid',400)
    data={...data,...p,title:a.title,rights:true,publicOffers:process.env.MP3_B80BC_ENABLED==='true'&&a.publicOffers===true}
   }
  }
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return fail('unavailable',503)
  const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
  const {data:r,error}=await client.rpc('mp80a_command',{p_actor:user.id,p_op:op,p_data:data,p_hosts:allowed})
  if(error||!r||typeof r!=='object')return fail('unavailable',503)
  if(r.ok!==true)return fail(r.code==='limit'?'limit':r.code==='invalid'?'invalid':'denied',r.code==='limit'?429:r.code==='invalid'?400:403)
  if(op==='search'){
   const items=Array.isArray(r.items)?r.items.slice(0,20):[]
   return reply({ok:true,items:items.map((x:{id:string;title:string;marketplace:string;country:string;external:string;host:string})=>({id:x.id,title:x.title,marketplace:x.marketplace,country:x.country,identity:process.env.MP3_B80BC_ENABLED==='true'&&allowed.includes(x.host)&&canonicalProduct(x)?{marketplace:x.marketplace,country:x.country,external:x.external,host:x.host}:null})),next:r.items?.length>20?items.at(-1)?.id:null})
  }
  return reply({ok:true,listed:r.listed===true,publicOffers:r.publicOffers===true,publicOption:process.env.MP3_B80BC_ENABLED==='true'})
 }catch{return fail('unavailable',503)}finally{release()}
}
