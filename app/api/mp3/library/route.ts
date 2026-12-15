import 'server-only'
import {communityPlan} from '../../../lib/mp3/b129-community-plan'
import {NextResponse} from 'next/server'
import {createClient} from '@supabase/supabase-js'
import {usuarioDoBearer} from '../../../lib/auth-bearer-servidor'
import {moduleEnabled} from '../../../lib/mp3/access-server'
import {lerJsonLimitado,criarLimitadorConcorrencia} from '../../../lib/preview-link-limite'
import {fileBytes,validFileId} from '../../../lib/mp3/library-input'
export const runtime='nodejs'
export const dynamic='force-dynamic'
const bucket='mp3-library-pilot',headers={'Cache-Control':'private, no-store, max-age=0','Vary':'Authorization','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; sandbox"}
const reply=(data:unknown,status=200)=>NextResponse.json(data,{headers,status})
const fail=(code='denied',status=403)=>reply({ok:false,code},status)
const slots=criarLimitadorConcorrencia(4)
export async function POST(req:Request){
 if(!moduleEnabled('communities')||process.env.MP3_LIBRARY_ENABLED!=='true')return fail('unavailable',404)
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))return fail('invalid',415)
 const release=slots.tentar();if(!release)return fail('limit',429)
 try{
  const user=await usuarioDoBearer(req.headers.get('Authorization'));if(!user)return fail('session',401)
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return fail('unavailable',503)
  const d=await lerJsonLimitado(req,2800000,15000);if(!d||!validFileId(d.community)||typeof d.op!=='string')return fail('invalid',400)
  const plan=await communityPlan(req.headers.get('Authorization'),user.id)
  if(!plan.member||!plan.pro&&!['list','read'].includes(d.op))return fail('denied',403)
  const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}}),storage=client.storage.from(bucket),community=d.community
  async function rpc(op:string,args:Record<string,unknown>={}){const {data,error}=await client.rpc('mp3c_file_command',{p_actor:user!.id,p_op:op,p_data:{...args,community}});if(error||!data||data.ok!==true)throw Error(data?.code||'unavailable');return data}
  if(d.op==='list')return reply(await rpc('list'))
  if(d.op==='upload'){
   if(d.rights!==true||typeof d.title!=='string'||!d.title.trim()||d.title.length>120||(d.category!==null&&!validFileId(d.category)))return fail('invalid',400)
   const file=fileBytes(d.data,d.mime);if(!file)return fail('invalid',400)
   const reserve=await rpc('reserve',{title:d.title.trim(),category:d.category,mime:d.mime,bytes:file.length,rights:true});if(!validFileId(reserve.id))throw Error('unavailable')
   const id=reserve.id,path=community+'/'+id
   try{const {error}=await storage.upload(path,file,{contentType:String(d.mime),upsert:false});if(error)throw Error('unavailable');await rpc('activate',{id});return reply({ok:true,id})}
   catch{const {error}=await storage.remove([path]);if(!error)try{await rpc('abort',{id})}catch{};throw Error('unavailable')}
  }
  if(!validFileId(d.id))return fail('invalid',400);const id=d.id,path=community+'/'+id
  if(d.op==='pin'&&typeof d.enabled==='boolean')return reply(await rpc('pin',{id,enabled:d.enabled}))
  if(d.op==='remove'){await rpc('remove',{id});const {error}=await storage.remove([path]);if(error)throw Error('unavailable');return reply(await rpc('purge',{id}))}
  if(d.op==='read'){const meta=await rpc('read',{id});const {data,error}=await storage.download(path);if(error||!data||data.size!==meta.bytes||data.size>2097152)throw Error('unavailable');await rpc('read',{id});const ext=meta.mime==='application/pdf'?'pdf':meta.mime==='image/png'?'png':'jpg';return new Response(await data.arrayBuffer(),{headers:{...headers,'Content-Type':'application/octet-stream','Content-Disposition':`attachment; filename="material.${ext}"`}})}
  return fail('invalid',400)
 }catch(e){const code=e instanceof Error?e.message:'unavailable';return fail(['denied','limit','invalid','unavailable'].includes(code)?code:'unavailable',code==='limit'?429:code==='invalid'?400:code==='denied'?403:503)}finally{release()}
}
