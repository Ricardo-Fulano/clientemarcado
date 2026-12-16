import 'server-only'
import {createClient} from '@supabase/supabase-js'
import {usuarioDoBearer} from '../auth-bearer-servidor'
import {proExtensionEligible} from './b121-extension-access'
import {validId} from './community-input'
import {lerJsonLimitado,criarLimitadorConcorrencia} from '../preview-link-limite'
import {criarFetchSeguro} from '../seguranca/fetch-seguro'
import {validarUrlExterna,type ResultadoUrl} from '../seguranca/url-externa'
import {normalizeSmartImage} from './providers/smart-image'
import sharp from 'sharp'
import {previewEnabled,checkedItem,issueToken,readToken,tokenMatches,previewUrl,renderPreview,allowedPhoto} from './b130z8-preview'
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
// Public only for a signed offer token; no cookies or raw external URL parameters.
const cacheHeaders=(exp:number)=>({...headers,'Cache-Control':`public, max-age=${Math.max(0,Math.min(300,Math.floor((exp-Date.now())/1000)))}`});
const imageCache=new Map<string,{bytes:Buffer;until:number}>();
async function paddedImage(item:NonNullable<ReturnType<typeof checkedItem>>){
 const now=Date.now(),cached=imageCache.get(item.image);if(cached&&cached.until>now)return cached.bytes;
 const deny:ResultadoUrl={ok:false,motivo:'host'},safe=criarFetchSeguro({validarUrl:(raw:string)=>raw===item.image&&allowedPhoto(raw,item.source)?validarUrlExterna(raw):deny});
 const res=await safe(item.image,{imagens:true,timeoutMs:5000,maxBytes:5*1024*1024,maxRedirecionamentos:0,headers:{Accept:'image/jpeg,image/png,image/webp,image/avif'}});if(!res.ok||!res.bytes)throw Error('image_unavailable');
 const normalized=await normalizeSmartImage(await res.bytes());
 let bytes=await sharp(normalized).rotate().resize(1200,630,{fit:'contain',background:'#ffffff'}).flatten({background:'#ffffff'}).jpeg({quality:75}).toBuffer();
 if(bytes.length>500000)bytes=await sharp(normalized).rotate().resize(1200,630,{fit:'contain',background:'#ffffff'}).flatten({background:'#ffffff'}).jpeg({quality:50}).toBuffer();
 if(bytes.length>500000)throw Error('image_size');
 const info=await sharp(bytes).metadata();if(info.format!=='jpeg'||info.width!==1200||info.height!==630)throw Error('image_format');
 for(const [k,v] of imageCache)if(v.until<=now)imageCache.delete(k);while(imageCache.size>=24){const k=imageCache.keys().next().value;if(k===undefined)break;imageCache.delete(k)}imageCache.set(item.image,{bytes,until:now+300000});return bytes;
}
export async function servePreview(raw:string,image=false,head=false){
 if(!previewEnabled())return error();const token=readToken(raw);if(!token)return error();
 const done=(image?photos:slots).tentar();if(!done)return error(429);
 try{const item=await itemFor(token.id);if(!item||!tokenMatches(token,item))return error();const h=cacheHeaders(Math.min(token.exp,item.expires));
 if(!image)return new Response(head?null:renderPreview(item,raw),{headers:{...h,'Content-Type':'text/html; charset=utf-8'}});
 const bytes=await paddedImage(item);return new Response(head?null:new Uint8Array(bytes),{headers:{...h,'Content-Type':'image/jpeg','Content-Length':String(bytes.length)}});
 }catch{return error(503)}finally{done()}
}
