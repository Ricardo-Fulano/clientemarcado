import 'server-only'
import {communityPlan} from '../../../lib/mp3/b129-community-plan'
import {NextResponse} from 'next/server'
import {createClient} from '@supabase/supabase-js'
import {usuarioDoBearer} from '../../../lib/auth-bearer-servidor'
import {moduleEnabled} from '../../../lib/mp3/access-server'
import {validId} from '../../../lib/mp3/community-input'
import {lerJsonLimitado,criarLimitadorConcorrencia} from '../../../lib/preview-link-limite'
import {sharedIdentity} from '../../../lib/mp3/b79h-identity'
import {sharedEnabled,sharedHosts} from '../../../lib/mp3/b79h-path'
import {validCoverBytes,coverHash} from '../../../lib/mp3/b79-cover'
export const runtime='nodejs'
export const dynamic='force-dynamic'
const gate=criarLimitadorConcorrencia(2)
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'private, no-store','Vary':'Authorization','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}})
const fail=(code:string,status=400)=>reply({ok:false,code},status)
export async function POST(req:Request){
 if(!sharedEnabled()||!moduleEnabled('commerce')||!moduleEnabled('communities')||process.env.MP3_COMMERCE_GALLERY_ENABLED!=='true')return fail('unavailable',404)
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))return fail('invalid',415)
 const user=await usuarioDoBearer(req.headers.get('authorization'));if(!user)return fail('session',401)
 const release=gate.tentar();if(!release)return fail('limit',429)
 try{
  const b=await lerJsonLimitado(req,8192,8000);if(!b)return fail('invalid')
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return fail('unavailable',503)
  const plan=await communityPlan(req.headers.get('Authorization'),user.id)
  if(!plan.member||!plan.pro&&(typeof b.op!=='string'||!['communities','lookup','adopt'].includes(b.op)))return fail('denied',403)
  const c=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
  async function rpc(op:string,data:Record<string,unknown>={}){const r=await c.rpc('mp79h_command',{p_actor:user!.id,p_op:op,p_data:data});if(r.error||r.data?.ok!==true)throw Error(r.data?.code||'unavailable');return r.data}
  if(b.op==='communities')return reply(await rpc('communities'))
  if(b.op==='close'&&validId(b.offer))return reply(await rpc('close',{offer:b.offer}))
  if(b.op==='lookup'){const id=sharedIdentity(b.url,b.country,sharedHosts());if(!id)return reply({ok:true,offers:[]});const r=await rpc('lookup',id);const offers=Array.isArray(r.offers)?r.offers:[];const paths=offers.map((o:{cover_path:string})=>o.cover_path).filter((p:unknown):p is string=>typeof p==='string'&&/^b79h\/[0-9a-f-]{36}\/[0-9a-f]{64}\.webp$/.test(p));const signed=paths.length?await c.storage.from('mp3-commerce-v1').createSignedUrls([...new Set<string>(paths)],60):null;const images=new Map((signed?.data||[]).map(x=>[x.path,x.signedUrl]));return reply({ok:true,offers:offers.map((o:{id:string;community:string;title:string;count:number;cover_path:string})=>({id:o.id,community:o.community,title:o.title,count:o.count,image:images.get(o.cover_path)||null}))})}
  if((b.op!=='share'&&b.op!=='adopt')||!validId(b.link)||b.rights!==true)return fail('invalid')
  // Derive the URL and country from the authenticated owner's actual saved product.
  const own=await c.rpc('mp3x_command',{p_actor:user.id,p_op:'library',p_data:{}})
  const product=own.data?.ok&&Array.isArray(own.data.links)?own.data.links.find((x:{id:string;state:string})=>x.id===b.link&&x.state==='active'):null
  if(own.error||!product)return fail('denied',403)
  const id=sharedIdentity(product.original_url,product.country,sharedHosts());if(!id)return fail('denied',403)
  const data={...id,link:b.link,rights:true}
  if(b.op==='adopt'&&validId(b.offer))return reply(await rpc('adopt',{...data,offer:b.offer}))
  if(b.op!=='share'||!validId(b.community))return fail('invalid')
  // Reserve once before transfers. Failed attempts remain pending for manual review; never delete on ambiguous commit.
  const reserved=await rpc('reserve',{...data,community:b.community});if(!validId(reserved.id)||!Array.isArray(reserved.slots)||!reserved.slots.length||reserved.slots.length>8||!reserved.slots.every((n:unknown)=>typeof n==='number'&&Number.isInteger(n)&&n>=1&&n<=8))throw Error('invalid')
  const bucket=c.storage.from('mp3-commerce-v1'),hashes:string[]=[]
  for(const slot of reserved.slots){
   const image=await bucket.download(`${user.id}/${b.link}/local-${slot}.webp`);if(image.error||!image.data||image.data.size>307200)throw Error('unavailable')
   const bytes=Buffer.from(await image.data.arrayBuffer());if(!validCoverBytes(bytes))throw Error('invalid')
   const hash=coverHash(bytes),path=`b79h/${b.community.toLowerCase()}/${hash}.webp`
   const up=await bucket.upload(path,bytes,{contentType:'image/webp',upsert:false,cacheControl:'3600'});if(up.error){const old=await bucket.download(path);if(old.error||!old.data||old.data.size!==bytes.length||coverHash(Buffer.from(await old.data.arrayBuffer()))!==hash)throw Error('unavailable')}
   hashes.push(hash)
  }
  return reply(await rpc('commit',{...data,community:b.community,offer:reserved.id,hashes}))
 }catch(e){const code=e instanceof Error?e.message:'unavailable';const status:Record<string,number>={denied:403,limit:429,duplicate:409,invalid:400,unavailable:503};return fail(Object.hasOwn(status,code)?code:'unavailable',status[code]||503)}finally{release()}
}
