import 'server-only'
import {communityPlan} from '../../../lib/mp3/b129-community-plan'
import {NextResponse} from 'next/server'
import {createClient} from '@supabase/supabase-js'
import {usuarioDoBearer} from '../../../lib/auth-bearer-servidor'
import {moduleEnabled} from '../../../lib/mp3/access-server'
import {lerJsonLimitado,criarLimitadorConcorrencia} from '../../../lib/preview-link-limite'
import {parseCommunityFeed} from '../../../lib/mp3/b124-community'
export const runtime='nodejs'
export const dynamic='force-dynamic'
const headers={'Cache-Control':'private, no-store, max-age=0','Vary':'Authorization','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}
const reply=(data:unknown,status=200)=>NextResponse.json(data,{headers,status})
const fail=(code:string,status:number)=>reply({ok:false,code},status)
const slots=criarLimitadorConcorrencia(8)
function publicAvatar(value:unknown,projectUrl:string):string|null{
 if(typeof value!=='string'||value.length>1024)return null
 try{const u=new URL(value),project=new URL(projectUrl);return u.protocol==='https:'&&u.origin===project.origin&&!u.username&&!u.password&&!u.search&&!u.hash&&/^\/storage\/v1\/object\/public\/fotos\/perfis\/[a-zA-Z0-9_-]+\.(?:jpe?g|png|webp)$/i.test(u.pathname)?u.href:null}catch{return null}
}
export async function POST(req:Request){
 if(!moduleEnabled('communities')||process.env.MP3_DISCUSSIONS_ENABLED!=='true')return fail('unavailable',404)
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))return fail('invalid',415)
 const release=slots.tentar();if(!release)return fail('limit',429)
 try{
  const cmd=parseCommunityFeed(await lerJsonLimitado(req,8192));if(!cmd)return fail('invalid',400)
  const user=await usuarioDoBearer(req.headers.get('Authorization'));if(!user)return fail('session',401)
  const plan=await communityPlan(req.headers.get('Authorization'),user.id)
  if(!plan.member||!plan.pro&&!['availability','list','comments','comment','communityLike','vote','removeComment','report'].includes(cmd.op))return fail('denied',403)
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return fail('unavailable',503)
  const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
  if(!plan.pro&&cmd.op==='removeComment'){const {data:own,error:ownError}=await client.from('mp3f_comments').select('id').eq('id',cmd.data.commentId).eq('post_id',cmd.data.id).eq('author',user.id).maybeSingle();if(ownError||!own)return fail('denied',403)}
  const {data,error}=await client.rpc('mp124_command',{p_actor:user.id,p_op:cmd.op,p_data:cmd.data})
  if(error||!data||typeof data!=='object'){console.error('[mp124] RPC',error?.code||'invalid_response');return fail('unavailable',503)}
  if(data.ok!==true){const codes:Record<string,number>={denied:403,invalid:400,limit:429,closed:409};const code=typeof data.code==='string'&&Object.hasOwn(codes,data.code)?data.code:'denied';return fail(code,codes[code])}
  // Only first-party, public profile pictures in already-authorized results.
  if(cmd.op==='availability'&&data.profile&&typeof data.profile==='object')data.profile={...data.profile,avatar:publicAvatar(data.profile.avatar,url)}
  if((cmd.op==='list'||cmd.op==='comments')&&Array.isArray(data.items))data.items=data.items.map((x:Record<string,unknown>)=>({...x,avatar:publicAvatar(x.avatar,url)}))
  if(!plan.pro)data.manager=false;
  if(cmd.op==='availability'||cmd.op==='list')data.communityCanPublish=plan.pro;
  return reply(data)
 }catch{return fail('unavailable',503)}finally{release()}
}
