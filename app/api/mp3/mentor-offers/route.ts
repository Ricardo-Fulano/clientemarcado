import 'server-only'
import {NextResponse} from 'next/server'
import {createClient} from '@supabase/supabase-js'
import {usuarioDoBearer} from '../../../lib/auth-bearer-servidor'
import {moduleEnabled} from '../../../lib/mp3/access-server'
import {lerJsonLimitado,criarLimitadorConcorrencia} from '../../../lib/preview-link-limite'
import {b136Uuid} from '../../../lib/mp3/b136-scope'
import {b136PrivateView} from '../../../lib/mp3/b136-private-server'
import {canonicalShopee,shopeeCandidate} from '../../../lib/mp3/b103a-shopee'
import {mlDestination,mlReference,mlCandidate} from '../../../lib/mp3/b106b-mercado-livre'
import {shopOwn} from '../../../lib/mp3/b90-shops'
export const runtime='nodejs'
export const dynamic='force-dynamic'
const slots=criarLimitadorConcorrencia(4)
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'private, no-store, max-age=0','Vary':'Authorization','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}})
const fail=(code:string,status=400)=>reply({ok:false,code},status)
export async function POST(req:Request){
 if(!moduleEnabled('commerce')||!moduleEnabled('communities'))return fail('unavailable',404)
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))return fail('invalid',415)
 const user=await usuarioDoBearer(req.headers.get('Authorization'));if(!user)return fail('session',401)
 const release=slots.tentar();if(!release)return fail('limit',429)
 try{
  const a=await lerJsonLimitado(req,2048,8000)
  if(!a||!b136Uuid(a.id)||(a.op!=='read'&&a.op!=='generate'))return fail('invalid',400)
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return fail('unavailable',503)
  const c=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
  // Read and generate BOTH revalidate membership and the original active material.
  // Private rows are never joined with the public bank.
  const {data,error}=await c.rpc('mp136_private_read',{p_actor:user.id,p_id:a.id,p_community:null})
  if(error)return fail('unavailable',503)
  if(data?.ok!==true||!Array.isArray(data.items)||data.items.length!==1)return fail('denied',403)
  const row=data.items[0],view=b136PrivateView(row)
  if(!view||view.id!==a.id.toLowerCase())return fail('denied',403)
  const commercial=data.commercial===true
  // Reuse the same enabled commercial conversion rules of B132E; no new
  // third-party requests, no admin affiliate ID, no unverified automatic fallback.
  const local=process.env.NODE_ENV==='development'&&new URL(req.url).hostname==='localhost'
  const env=local||(process.env.NODE_ENV==='production'&&process.env.MP3_B132E_PLAN_PRODUCTION_ENABLED==='true')
  const allowed=env&&(view.market==='shopee'
   ?process.env.MP3_B132E_SHOPEE_PLAN_ENABLED==='true'&&process.env.MP3_B103A_SHOPEE_AUTHORIZED==='true'&&process.env.MP3_B104A_SHOPEE_COMMERCIAL==='true'
   :process.env.MP3_B132E_ML_PLAN_ENABLED==='true'&&process.env.MP3_B106B_ML_AUTHORIZED==='true'&&process.env.MP3_B106C_ML_COMMERCIAL==='true')
  if(a.op==='read')return reply({ok:true,offer:view,canGenerate:commercial&&allowed})
  if(!commercial||!allowed)return fail('denied',403)
  // Read only the authenticated student's saved affiliate reference via existing gate.
  const gate=await c.rpc('mp88_group_command',{p_actor:user.id,p_op:'list',p_data:{q:'',category:'all',offset:0,market:'all'},p_admin:false})
  if(gate.error||gate.data?.ok!==true||gate.data.version!==90||gate.data.preview_version!==94)return fail('denied',403)
  const ref=gate.data.references?.[view.market]
  if(view.market==='shopee'?(typeof ref!=='string'||!/^\d{11}$/.test(ref)):!mlReference(ref))return fail('reference_required',422)
  // Use only previously confirmed canonical identity (or canonical direct URL).
  // Never resolve a short URL or return the mentor's source as a student link.
  const candidate=view.market==='shopee'
   ?shopeeCandidate(canonicalShopee(row.product_destination)||canonicalShopee(row.source),ref)
   :mlCandidate(mlDestination(row.ml_destination)||mlDestination(row.source),ref)
  if(!candidate||typeof row.source!=='string'||!shopOwn(row.source,candidate,false))return fail('destination_unavailable',422)
  return reply({ok:true,url:candidate})
 }catch{return fail('unavailable',503)}finally{release()}
}
