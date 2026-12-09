import 'server-only'
import {NextRequest,NextResponse} from 'next/server'
import {createClient} from '@supabase/supabase-js'
import {usuarioDoBearer} from '../../../lib/auth-bearer-servidor'
import {moduleEnabled} from '../../../lib/mp3/access-server'
import {validId} from '../../../lib/mp3/community-input'
import {criarLimitadorConcorrencia} from '../../../lib/preview-link-limite'
import {validProductVideo,productVideoMax} from '../../../lib/mp3/product-video-policy'
export const runtime='nodejs';export const dynamic='force-dynamic'
const slots=criarLimitadorConcorrencia(2)
const reply=(d:unknown,status=200)=>NextResponse.json(d,{status,headers:{'Cache-Control':'private, no-store','Vary':'Authorization','X-Content-Type-Options':'nosniff'}})
const fail=(code:string,status=400)=>reply({ok:false,code},status)
export async function POST(req:NextRequest){
 if(!moduleEnabled('commerce')||process.env.MP3_COMMERCE_GALLERY_ENABLED!=='true'||process.env.MP3_COMMERCE_VIDEO_ENABLED!=='true')return fail('unavailable',404)
 const user=await usuarioDoBearer(req.headers.get('authorization'));if(!user)return fail('session',401)
 const id=req.nextUrl.searchParams.get('id'),op=req.nextUrl.searchParams.get('op');if(!validId(id)||!['upload','remove'].includes(op||''))return fail('invalid')
 const release=slots.tentar();if(!release)return fail('limit',429)
 try{const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return fail('unavailable',503)
 const c=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}}),bucket=c.storage.from('mp3-commerce-video')
 const a=await c.rpc('mp3x_command',{p_actor:user.id,p_op:'availability',p_data:{}});if(a.error||!a.data?.available||!a.data?.commercial)return fail('denied',403)
 const p=await c.from('mp3x_links').select('id,original_url').eq('owner_id',user.id).eq('id',id).eq('state','active').maybeSingle();if(p.error||!p.data)return fail('denied',403)
 const path=`${user.id}/${id}.mp4`;
 async function rpc(action:string){const r=await c.rpc('mp3v2_video_command',{p_actor:user!.id,p_id:id,p_url:p.data!.original_url,p_op:action});if(r.error||!r.data?.ok)throw Error(r.data?.code||'unavailable')}
 if(op==='remove'){await rpc('remove');return reply({ok:true})}
 if(req.headers.get('content-type')!=='video/mp4'||req.headers.get('x-media-rights')!=='true'||!req.body||Number(req.headers.get('content-length')||0)>productVideoMax)return fail('invalid')
 const reader=req.body.getReader();let total=0;const chunks:Uint8Array[]=[];const timer=setTimeout(()=>void reader.cancel().catch(()=>{}),15000);try{while(true){const r=await reader.read();if(r.done)break;total+=r.value.byteLength;if(total>productVideoMax){await reader.cancel();return fail('invalid')}chunks.push(r.value)}}finally{clearTimeout(timer);reader.releaseLock()}
 const bytes=Buffer.concat(chunks);if(!validProductVideo(bytes))return fail('invalid');await rpc('reserve');const up=await bucket.upload(path,bytes,{contentType:'video/mp4',upsert:true,cacheControl:'0'});if(up.error)return fail('unavailable',503);await rpc('record');return reply({ok:true})
 }catch(e){const code=e instanceof Error?e.message:'unavailable';return fail(code==='limit'?'limit':code==='denied'?'denied':'unavailable',code==='limit'?429:code==='denied'?403:503)}finally{release()}
}
