import 'server-only'
import {NextResponse} from 'next/server'
import {createClient} from '@supabase/supabase-js'
import {usuarioDoBearer} from '../../../lib/auth-bearer-servidor'
import {moduleEnabled} from '../../../lib/mp3/access-server'
import {lerJsonLimitado,criarLimitadorConcorrencia} from '../../../lib/preview-link-limite'
import {validId} from '../../../lib/mp3/community-input'
import {collectiveIdentity,catalogHosts} from '../../../lib/mp3/b80a-identity'
export const runtime='nodejs'
export const dynamic='force-dynamic'
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'private, no-store','Vary':'Authorization','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}})
const fail=(code:string,status:number)=>reply({ok:false,code},status)
const slots=criarLimitadorConcorrencia(6)
export async function POST(req:Request){
 if(!moduleEnabled('explore')||!moduleEnabled('feed')||process.env.MP3_B80BC_ENABLED!=='true'||process.env.MP3_B80C_PUBLIC_ENABLED!=='true'||process.env.MP3_B80A_ENABLED!=='true')return fail('unavailable',404)
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))return fail('invalid',415)
 const hosts=(process.env.MP3_B80A_ALLOWED_HOSTS||'').split(',').map(s=>s.trim().toLowerCase()).filter(h=>catalogHosts.some(x=>x===h));if(!hosts.length)return fail('unavailable',404)
 const release=slots.tentar();if(!release)return fail('limit',429)
 try{
  const a=await lerJsonLimitado(req,4096);if(!a||typeof a.q!=='string'||a.q.trim().length<2||a.q.trim().length>80||/[\u0000-\u001f\u007f]/.test(a.q)||a.after!=null&&!validId(a.after))return fail('invalid',400)
  const auth=req.headers.get('Authorization'),user=auth?await usuarioDoBearer(auth):null;if(auth&&!user)return fail('session',401)
  if(!user&&process.env.MP3_EXPLORE_PUBLIC_ENABLED!=='true')return fail('session',401)
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return fail('unavailable',503)
  const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
  const {data:r,error}=await client.rpc('mp80c_search',{p_actor:user?.id??null,p_q:a.q.trim(),p_after:a.after??null,p_hosts:hosts})
  if(error||!r||typeof r!=='object')return fail('unavailable',503)
  if(r.ok!==true)return fail(r.code==='limit'?'limit':'denied',r.code==='limit'?429:403)
  const rows=Array.isArray(r.items)?r.items.slice(0,21):[];const page=rows.slice(0,20)
  const items=page.flatMap((x:{id:string;title:string;marketplace:string;country:string;external:string;url:string;slug:string;name:string})=>{const p=collectiveIdentity(x.url,x.country,hosts);return p&&p.market===x.marketplace&&p.external===x.external&&/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(x.slug)?[{id:x.id,title:x.title,marketplace:x.marketplace,slug:x.slug,name:x.name,url:x.url}]:[]})
  return reply({ok:true,items,next:rows.length>20?page.at(-1)?.id:null})
 }catch{return fail('unavailable',503)}finally{release()}
}
