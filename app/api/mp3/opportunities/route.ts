import 'server-only'
import {NextResponse} from 'next/server'
import {createClient} from '@supabase/supabase-js'
import {usuarioDoBearer} from '../../../lib/auth-bearer-servidor'
import {moduleEnabled} from '../../../lib/mp3/access-server'
import {lerJsonLimitado,criarLimitadorConcorrencia} from '../../../lib/preview-link-limite'
import {validId} from '../../../lib/mp3/community-input'
import {catalogHosts} from '../../../lib/mp3/b80a-identity'
import {canonicalProduct} from '../../../lib/mp3/b80bc-link'
import {categories,modes,parseCurated,cleanCoupon,ownLink} from '../../../lib/mp3/b87b'
import {couponUrl} from '../../../lib/mp3/b87cd'
export const runtime='nodejs';export const dynamic='force-dynamic'
const slots=criarLimitadorConcorrencia(6)
const reply=(x:unknown,status=200)=>NextResponse.json(x,{status,headers:{'Cache-Control':'private, no-store','Vary':'Authorization','Referrer-Policy':'no-referrer'}})
const fail=(code:string,status:number)=>reply({ok:false,code},status)
export async function POST(req:Request){
 if(process.env.MP3_B87B_ENABLED!=='true'||!moduleEnabled('commerce'))return fail('unavailable',404)
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))return fail('invalid',415)
 const release=slots.tentar();if(!release)return fail('limit',429)
 try{
 const user=await usuarioDoBearer(req.headers.get('Authorization'));if(!user)return fail('session',401)
 const a=await lerJsonLimitado(req,60000);if(!a)return fail('invalid',400)
 const admin=!!process.env.MP3_B87B_ADMIN_ID&&user.id===process.env.MP3_B87B_ADMIN_ID
 const hosts=(process.env.MP3_B80A_ALLOWED_HOSTS||'').split(',').map(x=>x.trim()).filter(h=>catalogHosts.some(x=>x===h))
 let payload:Record<string,unknown>
 if(a.op==='list'){
 if(typeof a.q!=='string'||a.q.length>80||/[\u0000-\u001f\u007f]/.test(a.q)||!categories.some(x=>x===a.category)||!modes.some(x=>x===a.mode)||typeof a.offset!=='number'||!Number.isInteger(a.offset)||a.offset<0||a.offset>200)return fail('invalid',400)
 payload={q:a.q,category:a.category,mode:a.mode,offset:a.offset}
 }else if(a.op==='curate'){
 if(!admin)return fail('denied',403);if(!Array.isArray(a.items)||a.items.length<1||a.items.length>20)return fail('invalid',400)
 const items=a.items.map(x=>parseCurated(x,hosts));if(items.some(x=>!x))return fail('invalid',400);payload={items}
 }else if(a.op==='coupon'){if(!validId(a.id))return fail('invalid',400);const code=a.code==null?null:cleanCoupon(a.code);const redeem=a.redeem==null?null:couponUrl(a.redeem,typeof a.market==='string'?a.market:'');if(a.code!=null&&!code||a.redeem!=null&&!redeem||(code||redeem)&&(typeof a.hours!=='number'||!Number.isInteger(a.hours)||a.hours<1||a.hours>72))return fail('invalid',400);payload={id:a.id,code,redeem,hours:a.hours??null}
 }else if(a.op==='expire'){if(!admin)return fail('denied',403);if(!validId(a.id))return fail('invalid',400);payload={id:a.id}}else return fail('invalid',400)
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return fail('unavailable',503)
 const c=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
 const {data:r,error}=await c.rpc('mp87b_command',{p_actor:user.id,p_op:a.op,p_data:payload,p_hosts:hosts,p_admin:admin})
 if(error||!r)return fail('unavailable',503);if(!r.ok)return fail(r.code,r.code==='limit'?429:r.code==='invalid'?400:403)
 if(a.op!=='list')return reply({ok:true,saved:r.saved})
 const items=(Array.isArray(r.items)?r.items:[]).slice(0,20).flatMap((x:{id:string;title:string;marketplace:string;country:string;external:string;host:string;category:string;price:number|null;previous:number|null;commission:number|null;coupon:string|null;extra:number|null;redeem:string|null;myRedeem:string|null;verified:string|null;expires:string|null;curated:boolean;myCoupon:string|null;myCouponExpires:string|null;ownUrl:string|null})=>{const identity={marketplace:x.marketplace,country:x.country,external:x.external,host:x.host};return canonicalProduct(identity)&&hosts.includes(x.host)?[{id:x.id,title:x.title,identity,category:x.category,price:x.price,previous:x.previous,commission:x.commission,coupon:x.coupon,extra:x.extra,redeem:couponUrl(x.redeem,x.marketplace),myRedeem:couponUrl(x.myRedeem,x.marketplace),verified:x.verified,expires:x.expires,curated:x.curated,myCoupon:x.myCoupon,myCouponExpires:x.myCouponExpires,ownUrl:ownLink(x.ownUrl,identity)}]:[]})
 return reply({ok:true,items,more:r.items?.length>20&&Number(a.offset)<200,admin,configured:hosts.length>0})
 }catch{return fail('unavailable',503)}finally{release()}
}
