import 'server-only'
import {NextResponse} from 'next/server'
import {createClient} from '@supabase/supabase-js'
import {usuarioDoBearer} from '../../../lib/auth-bearer-servidor'
import {moduleEnabled} from '../../../lib/mp3/access-server'
import {lerJsonLimitado,criarLimitadorConcorrencia} from '../../../lib/preview-link-limite'
import {safeProduct} from '../../../lib/mp3/feed-media-input'
import {b79Enabled} from '../../../lib/mp3/b79-cover'
import {parseFeedCommand} from '../../../lib/mp3/feed-input'
import {b96FeedProduct} from '../../../lib/mp3/b96-feed-product'
import {validId} from '../../../lib/mp3/community-input'
export const runtime='nodejs'
export const dynamic='force-dynamic'
const headers={'Cache-Control':'private, no-store, max-age=0','Vary':'Authorization','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}
const reply=(data:unknown,status=200)=>NextResponse.json(data,{headers,status})
const fail=(code:string,status:number)=>reply({ok:false,code},status)
const slots=criarLimitadorConcorrencia(8)
// Only reuse the public, first-party profile image. Never fetch arbitrary URLs.
function publicAvatar(value:unknown,projectUrl:string):string|null{
 if(typeof value!=='string'||value.length>1024)return null
 try{const u=new URL(value),project=new URL(projectUrl);return u.protocol==='https:'&&u.origin===project.origin&&!u.username&&!u.password&&!u.search&&!u.hash&&/^\/storage\/v1\/object\/public\/fotos\/perfis\/[a-zA-Z0-9_-]+\.(?:jpe?g|png|webp)$/i.test(u.pathname)?u.href:null}catch{return null}
}
const safeSlug=(v:unknown):v is string=>typeof v==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(v)
export async function POST(req:Request){
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))return fail('invalid',415)
 const release=slots.tentar();if(!release)return fail('limit',429)
 try{
  const cmd=parseFeedCommand(await lerJsonLimitado(req,8192));if(!cmd)return fail('invalid',400)
  if(cmd.data.community?(!moduleEnabled('communities')||process.env.MP3_DISCUSSIONS_ENABLED!=='true'):!moduleEnabled('feed'))return fail('unavailable',404)
  const user=await usuarioDoBearer(req.headers.get('Authorization'));if(!user)return fail('session',401)
  // Community traffic uses the B124 route only; prevent bypass of its controls.
  if(cmd.data.community)return fail('denied',403)
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return fail('unavailable',503)
  const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
  const enhanced=process.env.MP3_FEED_MEDIA_ENABLED==='true'&&!cmd.data.community&&['list','queue'].includes(cmd.op)
  const social=!cmd.data.community&&['list','comments','react','commentReact','comment'].includes(cmd.op)
  const args={p_actor:user.id,p_op:cmd.op,p_data:cmd.data}
  const {data,error}=await client.rpc(social?'mp3f_b79f_command':enhanced?(b79Enabled()?'mp3f_b79_media_command':'mp3f_media_command'):'mp3f_command',social?{...args,p_media:enhanced?(b79Enabled()?'b79':'legacy'):'none'}:args)
  if(error||!data||typeof data!=='object'){console.error('[mp3f] RPC',error?.code||'invalid_response');return fail('unavailable',503)}
  if(data.ok!==true){const codes:Record<string,number>={denied:403,invalid:400,limit:429};const code=typeof data.code==='string'&&Object.hasOwn(codes,data.code)?data.code:'denied';return fail(code,codes[code])}
  if(enhanced&&Array.isArray(data.items))data.items=data.items.map((x:Record<string,unknown>)=>({...x,product:safeProduct(x.product)?x.product:null}))
  // Attach only B96 offer references to already-authorized Feed results; old Feed stays unchanged if migration is absent.
  if(process.env.MP3_B96_FEED==='true'&&enhanced&&Array.isArray(data.items)){
   try{const ids=data.items.map((x:Record<string,unknown>)=>x.id).filter(validId).slice(0,20);if(ids.length){
    const extra=await client.rpc('mp96_feed_read',{p_actor:user.id,p_ids:ids});
    if(!extra.error&&Array.isArray(extra.data)){const byId=new Map<string,ReturnType<typeof b96FeedProduct>>();for(const x of extra.data){if(validId(x?.id)&&ids.includes(x.id)){const product=b96FeedProduct(x);if(product)byId.set(x.id,product)}}data.items=data.items.map((x:Record<string,unknown>)=>typeof x.id==='string'&&byId.has(x.id)?{...x,product:byId.get(x.id)}:x)}
   }}catch{/* fail closed: no attachment, original Feed remains usable */}
  }
  // Avatar enrichment cannot expand the authorized list or expose private columns.
  if(!cmd.data.community){
   try{
    if(cmd.op==='availability'&&data.available===true){
     const {data:profile}=await client.from('perfis_publicos').select('nome_negocio,slug,foto_perfil_url').eq('user_id',user.id).maybeSingle()
     if(profile)data.profile={name:String(profile.nome_negocio||profile.slug||'').slice(0,120),avatar:publicAvatar(profile.foto_perfil_url,url),slug:safeSlug(profile.slug)?profile.slug:null}
    }
    if(cmd.op==='list'&&Array.isArray(data.items)){
     const items=data.items as Record<string,unknown>[]
     const slugs=[...new Set(items.map(x=>x.slug).filter(safeSlug))].slice(0,10)
     if(slugs.length){
      const {data:profiles,error:profileError}=await client.from('perfis_publicos').select('slug,foto_perfil_url').in('slug',slugs).limit(10)
      if(!profileError&&profiles){const avatars=new Map(profiles.map(p=>[p.slug,publicAvatar(p.foto_perfil_url,url)]));data.items=items.map(x=>({...x,avatar:safeSlug(x.slug)?avatars.get(x.slug)||null:null}))}
     }
    }
   }catch{/* Optional profile enrichment: the feed remains usable. */}
  }
  if(social&&cmd.op==='comments'&&Array.isArray(data.items))data.items=data.items.map((x:Record<string,unknown>)=>({...x,avatar:publicAvatar(x.avatar,url)}))
  if(social&&cmd.op==='comment'&&data.item)data.item={...data.item,avatar:publicAvatar(data.item.avatar,url)}
  if(social&&cmd.op==='commentReact'&&data.comment)data.comment={...data.comment,avatar:publicAvatar(data.comment.avatar,url)}
  return reply(data)
 }catch{return fail('unavailable',503)}finally{release()}
}
