import 'server-only'
import {communityPlan} from '../../../lib/mp3/b129-community-plan'
import {NextResponse, type NextRequest} from 'next/server'
import {usuarioDoBearer} from '../../../lib/auth-bearer-servidor'
import {createClient} from '@supabase/supabase-js'
import {moduleEnabled} from '../../../lib/mp3/access-server'
import {validId} from '../../../lib/mp3/community-input'
import {collectiveIdentity,catalogHosts} from '../../../lib/mp3/b80a-identity'
import {criarLimitadorConcorrencia} from '../../../lib/preview-link-limite'
export const runtime='nodejs'
export const dynamic='force-dynamic'
const slots=criarLimitadorConcorrencia(4)
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}})
export async function GET(req:NextRequest){
 if(!moduleEnabled('communities')||process.env.MP3_B80DEF_ENABLED!=='true'||process.env.MP3_B80DEF_PUBLIC_ENABLED!=='true')return reply({ok:false},404)
 const user=await usuarioDoBearer(req.headers.get('Authorization'));if(!user)return reply({ok:false},401)
 const plan=await communityPlan(req.headers.get('Authorization'),user.id);if(!plan.member)return reply({ok:false},403)
 const id=req.nextUrl.searchParams.get('id'),after=req.nextUrl.searchParams.get('after');if(id!==null&&!validId(id)||after!==null&&!validId(after))return reply({ok:false},400)
 const release=slots.tentar();if(!release)return reply({ok:false},429)
 try{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return reply({ok:false},503)
 const hosts=process.env.MP3_B80A_ENABLED==='true'&&process.env.MP3_B80BC_ENABLED==='true'&&process.env.MP3_B80C_PUBLIC_ENABLED==='true'?(process.env.MP3_B80A_ALLOWED_HOSTS||'').split(',').map(s=>s.trim().toLowerCase()).filter(h=>catalogHosts.some(x=>x===h)):[]
 const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
 const {data,error}=await client.rpc('mp80def_public',{p_id:id,p_after:after,p_hosts:hosts});if(error||!data)return reply({ok:false},503);if(!data.ok)return reply({ok:false},data.code==='limit'?429:404)
 const rows=Array.isArray(data.items)?data.items.slice(0,21):[],page=rows.slice(0,20)
 const items=id?page.flatMap((x:{id:string;title:string;url:string;marketplace:string;country:string;external:string})=>{const p=collectiveIdentity(x.url,x.country,hosts);return p&&p.market===x.marketplace&&p.external===x.external?[{id:x.id,title:x.title,url:x.url,marketplace:x.marketplace}]:[]}):page
 return reply({ok:true,club:data.club,items,next:rows.length>20?page.at(-1)?.id:null})
 }catch{return reply({ok:false},503)}finally{release()}
}
