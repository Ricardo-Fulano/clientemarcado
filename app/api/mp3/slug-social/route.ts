import 'server-only'
import {NextResponse} from 'next/server'
import {createClient} from '@supabase/supabase-js'
import {usuarioDoBearer} from '../../../lib/auth-bearer-servidor'
import {moduleEnabled} from '../../../lib/mp3/access-server'
import {lerJsonLimitado,criarLimitadorConcorrencia} from '../../../lib/preview-link-limite'
import {safeProduct,mediaId} from '../../../lib/mp3/feed-media-input'
import {b96FeedProduct} from '../../../lib/mp3/b96-feed-product'
import {validId} from '../../../lib/mp3/community-input'
import {videoLink} from '../../../lib/mp3/video-link'
export const runtime='nodejs'
export const dynamic='force-dynamic'
const headers={'Cache-Control':'private, no-store, max-age=0','Vary':'Authorization','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}
const reply=(data:unknown,status=200)=>NextResponse.json(data,{headers,status})
const fail=(code:string,status:number)=>reply({ok:false,code},status)
const slots=criarLimitadorConcorrencia(6)
export async function POST(req:Request){
 if(process.env.MP3_SLUG_SOCIAL_ENABLED!=='true'||!moduleEnabled('explore')||!moduleEnabled('feed'))return fail('unavailable',404)
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))return fail('invalid',415)
 const release=slots.tentar();if(!release)return fail('limit',429)
 try{
  const user=await usuarioDoBearer(req.headers.get('Authorization'));if(!user)return fail('session',401)
  const raw=await lerJsonLimitado(req,1024);if(!raw||typeof raw!=='object'||Array.isArray(raw))return fail('invalid',400)
  const {slug,before,beforeId}=raw as Record<string,unknown>;if(typeof slug!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(slug))return fail('invalid',400)
  if((before===undefined)!==(beforeId===undefined)|| (before!==undefined&&(typeof before!=='string'||before.length>40||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/.test(before)||!Number.isFinite(Date.parse(before))||!mediaId(beforeId))))return fail('invalid',400)
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return fail('unavailable',503)
  const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
  const coverEnabled=process.env.MP3_B79_ENABLED==='true'&&moduleEnabled('commerce')&&process.env.MP3_COMMERCE_GALLERY_ENABLED==='true'&&process.env.MP3_FEED_MEDIA_ENABLED==='true'
  const args={p_actor:user.id,p_slug:slug,p_before:before??null,p_before_id:beforeId??null}
  const {data,error}=await client.rpc('mp3s_b79f_slug_page',{...args,p_cover:coverEnabled})
  if(error||!data||typeof data!=='object')return fail('unavailable',503)
  if(data.ok!==true)return fail(data.code==='limit'?'limit':'denied',data.code==='limit'?429:403)
  if(data.visible!==true)return reply({ok:true,visible:false})
  const media=process.env.MP3_FEED_MEDIA_ENABLED==='true'
  const offers=new Map<string,ReturnType<typeof b96FeedProduct>>()
  if(media&&process.env.MP3_B96_FEED==='true'&&Array.isArray(data.items)){
   try{const ids=data.items.slice(0,9).map((x:Record<string,unknown>)=>x.id).filter(validId);if(ids.length){const extra=await client.rpc('mp96_feed_read',{p_actor:user.id,p_ids:ids});if(!extra.error&&Array.isArray(extra.data))for(const x of extra.data){if(validId(x?.id)&&ids.includes(x.id)){const product=b96FeedProduct(x);if(product)offers.set(x.id,product)}}}}catch{/* original slug remains usable */}
  }
  return reply({ok:true,visible:true,own:data.own===true,followed:data.followed===true,followers:data.followers,following:data.following,hasMore:Array.isArray(data.items)&&data.items.length>9,items:Array.isArray(data.items)?data.items.slice(0,9).map((x:Record<string,unknown>)=>({id:x.id,title:x.title,body:x.body,created_at:x.created_at,discoverable:x.discoverable===true,video_url:videoLink(x.video_url),has_image:media&&x.has_image===true,liked:typeof x.liked==='boolean'?x.liked:undefined,saved:typeof x.saved==='boolean'?x.saved:undefined,reaction:x.reaction,reactions:x.reactions,comments:x.comments,product:typeof x.id==='string'&&offers.has(x.id)?offers.get(x.id):media&&safeProduct(x.product)?x.product:null})):[]})
 }catch{return fail('unavailable',503)}finally{release()}
}
