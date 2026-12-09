import 'server-only'
import {NextResponse} from 'next/server'
import {createClient} from '@supabase/supabase-js'
import {usuarioDoBearer} from '../../../lib/auth-bearer-servidor'
import {moduleEnabled} from '../../../lib/mp3/access-server'
import {lerJsonLimitado,criarLimitadorConcorrencia} from '../../../lib/preview-link-limite'
import {validId} from '../../../lib/mp3/community-input'
export const runtime='nodejs'
export const dynamic='force-dynamic'
const slots=criarLimitadorConcorrencia(5)
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'private, no-store','Vary':'Authorization','X-Content-Type-Options':'nosniff'}})
const fail=(code:string,status:number)=>reply({ok:false,code},status)
const scheduleEnabled=()=>process.env.MP3_B86_SCHEDULE_ENABLED==='true'&&moduleEnabled('feed')&&process.env.MP3_FEED_MEDIA_ENABLED==='true'&&process.env.MP3_B79_ENABLED==='true'
export async function POST(req:Request){
 if(process.env.MP3_B86_ENABLED!=='true'||!moduleEnabled('commerce')||!moduleEnabled('share'))return fail('unavailable',404)
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))return fail('invalid',415)
 const release=slots.tentar();if(!release)return fail('limit',429)
 try{const user=await usuarioDoBearer(req.headers.get('Authorization'));if(!user)return fail('session',401)
 const a=await lerJsonLimitado(req,4096);if(!a||typeof a.op!=='string'||!['list','add','remove','schedule','cancel'].includes(a.op))return fail('invalid',400)
 const data:Record<string,unknown>={};if(a.op!=='list'){if(!validId(a.id))return fail('invalid',400);data.id=a.id}
 if(a.op==='schedule'){if(!scheduleEnabled())return fail('unavailable',404);if(typeof a.dueAt!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(a.dueAt)||a.consent!==true||typeof a.version!=='string'||!(/^[0-9a-f]{32}$/).test(a.version)||typeof a.caption!=='string'||a.caption.length>1500||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(a.caption)||/(https?:\/\/|www\.|[\w.%+-]+@[\w.-]+\.[a-z]{2,})/i.test(a.caption))return fail('invalid',400);Object.assign(data,{dueAt:a.dueAt,caption:a.caption,version:a.version,consent:true})}
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return fail('unavailable',503)
 const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});const {data:r,error}=await client.rpc('mp86_command',{p_actor:user.id,p_op:a.op,p_data:data});if(error||!r)return fail('unavailable',503);if(r.ok!==true)return fail(r.code==='limit'?'limit':r.code==='invalid'?'invalid':'denied',r.code==='limit'?429:r.code==='invalid'?400:403)
 return reply(a.op==='list'?{ok:true,items:r.items,scheduling:scheduleEnabled()}: {ok:true})
 }catch{return fail('unavailable',503)}finally{release()}
}
