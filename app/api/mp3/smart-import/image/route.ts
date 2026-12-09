import 'server-only'
import {NextResponse} from 'next/server'
import {createClient} from '@supabase/supabase-js'
import {normalizeSmartImage} from '../../../../lib/mp3/providers/smart-image'
import {createHash} from 'node:crypto'
import {usuarioDoBearer} from '../../../../lib/auth-bearer-servidor'
import {moduleEnabled} from '../../../../lib/mp3/access-server'
import {shopeePilot,persistAllowed} from '../../../../lib/mp3/providers/shopee-server'
import {validId} from '../../../../lib/mp3/community-input'
import {lerJsonLimitado,criarLimitadorConcorrencia} from '../../../../lib/preview-link-limite'
export const runtime='nodejs'
export const dynamic='force-dynamic'
const slot=criarLimitadorConcorrencia(2)
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'private, no-store','Vary':'Authorization','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}})
const fail=(code:string,status:number)=>reply({ok:false,code},status)
export async function POST(req:Request){
 if(!moduleEnabled('commerce')||!persistAllowed())return fail('unavailable',404)
 const release=slot.tentar();if(!release)return fail('limit',429)
 try{
  const user=await usuarioDoBearer(req.headers.get('authorization'));if(!user||!shopeePilot(user.id))return fail('unavailable',403)
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return fail('unavailable',503)
  if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))return fail('invalid',415)
  const b=await lerJsonLimitado(req,7100000,15000);if(!b||!validId(b.id)||b.rights!==true)return fail('invalid',400)
  const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
  const check=await client.rpc('mp3k_image',{p_actor:user.id,p_link:b.id,p_record:false});if(check.error||check.data!==true)return fail('unavailable',403)
  const quota=await client.rpc('mp3k_reserve',{p_actor:user.id});if(quota.error||quota.data!==true)return fail('limit',429)
  const bucket=client.storage.from('mp3-commerce-pilot'),path=`${user.id}/${b.id}.webp`
  if(b.op==='upload'){
   if(typeof b.image!=='string'||b.image.length>6990512||b.image.length%4||!/^[A-Za-z0-9+/]+={0,2}$/.test(b.image))return fail('invalid',400)
   const raw=Buffer.from(b.image,'base64');if(raw.length<12||raw.length>5242880||raw.toString('base64')!==b.image)return fail('invalid',400)
   let output:Buffer;try{output=await normalizeSmartImage(raw)}catch{return fail('invalid',400)}
   const up=await bucket.upload(path,output,{contentType:'image/webp',upsert:true,cacheControl:'0'});if(up.error)return fail('unavailable',503)
   const record=await client.rpc('mp3k_image',{p_actor:user.id,p_link:b.id,p_record:true});if(record.error||record.data!==true)return fail('unavailable',503)
   return reply({ok:true})
  }
  if(b.op==='catalogCopy'&&validId(b.catalog)){
   // Explicit permission to create a public copy, not to publish the catalog item.
   const permission=await client.rpc('mp3k_image',{p_actor:user.id,p_link:b.id,p_record:false,p_publish:true});if(permission.error||permission.data!==true)return fail('unavailable',403)
   const cat=await client.from('pagina_catalogos').select('id').eq('id',b.catalog).eq('user_id',user.id).maybeSingle();if(cat.error||!cat.data)return fail('unavailable',403)
   const {data,error}=await bucket.download(path);if(error||!data||data.size>1048576)return fail('unavailable',503)
   const bytes=Buffer.from(await data.arrayBuffer()),hash=createHash('sha256').update(bytes).digest('hex').slice(0,24)
   const publicPath=`catalogo/${user.id}-mp3k-${b.id}-${hash}.webp`,storage=client.storage.from('fotos')
   const up=await storage.upload(publicPath,bytes,{contentType:'image/webp',upsert:false,cacheControl:'3600'})
   if(up.error){const existing=await storage.download(publicPath);if(existing.error||!existing.data||!Buffer.from(await existing.data.arrayBuffer()).equals(bytes))return fail('unavailable',503)}
   return reply({ok:true,image:storage.getPublicUrl(publicPath).data.publicUrl})
  }
  return fail('invalid',400)
 }catch{return fail('unavailable',503)}finally{release()}
}
