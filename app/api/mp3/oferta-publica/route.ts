import 'server-only'
import {createClient} from '@supabase/supabase-js'
import {usuarioDoBearer} from '../../../lib/auth-bearer-servidor'
import {proExtensionEligible} from '../../../lib/mp3/b121-extension-access'
import {validId} from '../../../lib/mp3/community-input'
import {lerJsonLimitado,criarLimitadorConcorrencia} from '../../../lib/preview-link-limite'
import {criarFetchSeguro} from '../../../lib/seguranca/fetch-seguro'
import {validarUrlExterna,type ResultadoUrl} from '../../../lib/seguranca/url-externa'
import {normalizeSmartImage} from '../../../lib/mp3/providers/smart-image'
import sharp from 'sharp'
import {previewEnabled,checkedItem,issueToken,readToken,tokenMatches,previewUrl,renderPreview,allowedPhoto} from '../../../lib/mp3/b130z2-preview'
export const runtime='nodejs'
export const dynamic='force-dynamic'
const slots=criarLimitadorConcorrencia(6),photos=criarLimitadorConcorrencia(2)
const headers={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow','Content-Security-Policy':"default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"}
const error=(status=404)=>new Response('Oferta indisponível.',{status,headers:{...headers,'Content-Type':'text/plain; charset=utf-8'}})
const json=(status:number,body:unknown)=>Response.json(body,{status,headers:{...headers,Vary:'Authorization'}})
async function itemFor(id:string){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY,actor=process.env.MP3_B87B_ADMIN_ID;if(!url||!key||!validId(actor))return null
 const c=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});const {data,error}=await c.rpc('mp102_shared_item',{p_actor:actor,p_id:id,p_admin:true});return error?null:checkedItem(data,id)
}
export async function POST(req:Request){
 if(!previewEnabled())return json(404,{ok:false,code:'disabled'});const done=slots.tentar();if(!done)return json(429,{ok:false,code:'limit'});
 try{if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))return json(415,{ok:false,code:'invalid'});
 const bearer=req.headers.get('Authorization'),user=await usuarioDoBearer(bearer);if(!user||user.id!==process.env.MP3_B87B_ADMIN_ID||!await proExtensionEligible(bearer,user.id))return json(403,{ok:false,code:'denied'});
 const a=await lerJsonLimitado(req,8192);if(!a||!validId(a.id)||typeof a.link!=='string'||a.link.length>2048)return json(400,{ok:false,code:'invalid'});
 const item=await itemFor(a.id);if(!item||item.link!==a.link)return json(403,{ok:false,code:'offer_unavailable'});
 return json(200,{ok:true,url:previewUrl(issueToken(item))});
 }catch{return json(503,{ok:false,code:'unavailable'})}finally{done()}
}
export async function GET(req:Request){
 if(!previewEnabled())return error();const params=new URL(req.url).searchParams;const token=readToken(params.get('t'));if(!token||params.getAll('t').length!==1||params.getAll('img').length>1||[...params.keys()].some(k=>k!=='t'&&k!=='img')||params.has('img')&&params.get('img')!=='1')return error();
 const image=params.get('img')==='1',done=(image?photos:slots).tentar();if(!done)return error(429);
 try{const item=await itemFor(token.id);if(!item||!tokenMatches(token,item))return error();
 if(!image)return new Response(renderPreview(item,params.get('t')!),{headers:{...headers,'Content-Type':'text/html; charset=utf-8'}});
 // Existing SSRF policy; allow only the exact approved stored image, no arbitrary URLs or redirects.
 const deny:ResultadoUrl={ok:false,motivo:'host'},safe=criarFetchSeguro({validarUrl:(raw:string)=>raw===item.image&&allowedPhoto(raw,item.source)?validarUrlExterna(raw):deny});
 const res=await safe(item.image,{imagens:true,timeoutMs:4500,maxBytes:3*1024*1024,maxRedirecionamentos:0,headers:{Accept:'image/jpeg,image/png,image/webp,image/avif'}});if(!res.ok||!res.bytes)return error();
 const normalized=await normalizeSmartImage(await res.bytes());let bytes=await sharp(normalized).resize({width:800,height:800,fit:'contain',background:'#ffffff'}).flatten({background:'#ffffff'}).jpeg({quality:80}).toBuffer();
 if(bytes.length>500000)bytes=await sharp(normalized).resize({width:800,height:800,fit:'contain',background:'#ffffff'}).flatten({background:'#ffffff'}).jpeg({quality:50}).toBuffer();if(bytes.length>500000)return error();
 return new Response(new Uint8Array(bytes),{headers:{...headers,'Content-Type':'image/jpeg','Content-Length':String(bytes.length)}});
 }catch{return error(503)}finally{done()}
}
