import 'server-only'
import {NextResponse} from 'next/server'
import {createClient} from '@supabase/supabase-js'
import {usuarioDoBearer} from '../../../lib/auth-bearer-servidor'
import {moduleEnabled} from '../../../lib/mp3/access-server'
import {lerJsonLimitado,criarLimitadorConcorrencia} from '../../../lib/preview-link-limite'
import {parseExploreCommand} from '../../../lib/mp3/explore-input'
export const runtime='nodejs'
export const dynamic='force-dynamic'
const headers={'Cache-Control':'private, no-store, max-age=0','Vary':'Authorization','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}
const reply=(data:unknown,status=200)=>NextResponse.json(data,{headers,status})
const fail=(code:string,status:number)=>reply({ok:false,code},status)
const slots=criarLimitadorConcorrencia(8)
export async function POST(req:Request){
 if(!moduleEnabled('explore'))return fail('unavailable',404)
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))return fail('invalid',415)
 const release=slots.tentar();if(!release)return fail('limit',429)
 try{
  const cmd=parseExploreCommand(await lerJsonLimitado(req,4096));if(!cmd)return fail('invalid',400)
  const auth=req.headers.get('Authorization'),user=auth?await usuarioDoBearer(auth):null
  if(auth&&!user)return fail('session',401)
  const isPublic=process.env.MP3_EXPLORE_PUBLIC_ENABLED==='true'
  if(!user&&(!isPublic||cmd.op!=='discover'))return fail('session',401)
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return fail('unavailable',503)
  const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
  const {data,error}=await client.rpc('mp3e_command',{p_actor:user?.id??null,p_op:cmd.op,p_data:cmd.data,p_public:isPublic})
  if(error||!data||typeof data!=='object'){console.error('[mp3e] RPC',error?.code||'invalid_response');return fail('unavailable',503)}
  if(data.ok!==true){const codes:Record<string,number>={denied:403,invalid:400,limit:429};const code=typeof data.code==='string'&&Object.hasOwn(codes,data.code)?data.code:'denied';return fail(code,codes[code])}
  return reply(data)
 }catch{return fail('unavailable',503)}finally{release()}
}
