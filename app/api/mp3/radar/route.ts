import 'server-only'
import {NextResponse} from 'next/server'
import {createClient} from '@supabase/supabase-js'
import {usuarioDoBearer} from '../../../lib/auth-bearer-servidor'
import {moduleEnabled} from '../../../lib/mp3/access-server'
import {lerJsonLimitado,criarLimitadorConcorrencia} from '../../../lib/preview-link-limite'
import {parseRadarCommand} from '../../../lib/mp3/radar-input'
export const runtime='nodejs'
export const dynamic='force-dynamic'
const headers={'Cache-Control':'private, no-store, max-age=0','Vary':'Authorization','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}
const reply=(data:unknown,status=200)=>NextResponse.json(data,{headers,status})
const fail=(code:string,status:number)=>reply({ok:false,code},status)
const slots=criarLimitadorConcorrencia(8)
// Per-instance circuit breaker only. Durable write limits are enforced by SQL.
const recent=new Map<string,{start:number;count:number}>()
export async function POST(req:Request){
 if(!moduleEnabled('commerce')||!moduleEnabled('radar'))return fail('unavailable',404)
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))return fail('invalid',415)
 const user=await usuarioDoBearer(req.headers.get('Authorization'));if(!user)return fail('session',401)
 const cmd=parseRadarCommand(await lerJsonLimitado(req,4096));if(!cmd)return fail('invalid',400)
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return fail('unavailable',503)
 const now=Date.now();for(const [k,v] of recent)if(now-v.start>=60000)recent.delete(k)
 const rate=recent.get(user.id)||{start:now,count:0}
 if(rate.count>=60||(!recent.has(user.id)&&recent.size>=1000))return fail('limit',429)
 rate.count++;recent.set(user.id,rate)
 const release=slots.tentar();if(!release)return fail('limit',429)
 try{
  const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
  const {data,error}=await client.rpc('mp3r_command',{p_actor:user.id,p_op:cmd.op,p_data:cmd.data})
  if(error||!data||typeof data!=='object'){console.error('[mp3r] RPC',error?.code||'invalid_response');return fail('unavailable',503)}
  if(data.ok!==true){const statuses:Record<string,number>={denied:403,upgrade:403,invalid:400,duplicate:409,limit:429};const code=typeof data.code==='string'&&Object.hasOwn(statuses,data.code)?data.code:'denied';return fail(code,statuses[code])}
  return reply(data)
 }catch{return fail('unavailable',503)}finally{release()}
}
