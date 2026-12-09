import 'server-only'
import {NextResponse} from 'next/server'
import {createClient} from '@supabase/supabase-js'
import {usuarioDoBearer} from '../../../lib/auth-bearer-servidor'
import {moduleEnabled} from '../../../lib/mp3/access-server'
import {inspectProductUrl} from '../../../lib/mp3/commerce-url'
import {criarFetchSeguro} from '../../../lib/seguranca/fetch-seguro'
import {previewRequest} from '../../../lib/mp3/preview-request'
import {parseProductPreview} from '../../../lib/mp3/universal-preview'
import {verifyPreview} from '../../../lib/mp3/providers/shopee-server'
import {approvedPage,approvedFields,approvedImage,imageProof} from '../../../lib/mp3/universal-policy'
import {lerJsonLimitado,criarLimitadorConcorrencia} from '../../../lib/preview-link-limite'
export const runtime='nodejs'
export const dynamic='force-dynamic'
const headers={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','Vary':'Authorization'}
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers})
const slots=criarLimitadorConcorrencia(2)
const recent=new Map<string,number>()
function imageDiagnostic(market:string,stage:string,counts?:{found:number;preview:number;save:number},reason?:string){if(process.env.MP3_PREVIEW_IMAGE_DIAGNOSTIC==='true')console.info('[mp3 preview] image counts',JSON.stringify({market,stage,...counts,...(reason?{reason}:{}),shopeePreview:process.env.MP3_SHOPEE_IMAGE_PREVIEW_ALLOWED==='true',shopeePersist:process.env.MP3_SHOPEE_IMAGE_PERSIST_ALLOWED==='true',shopeePublish:process.env.MP3_SHOPEE_IMAGE_PUBLISH_ALLOWED==='true'}))}
function clean(raw:string|null,max:number){return (raw||'').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,max)}
function meta(html:string,key:string){for(const m of html.matchAll(/<meta\b[^>]{0,4000}>/gi)){const attrs=new Map([...m[0].matchAll(/\b([\w:-]+)\s*=\s*(["'])(.*?)\2/g)].map(x=>[x[1].toLowerCase(),x[3]]));if((attrs.get('property')||attrs.get('name'))?.toLowerCase()===key)return attrs.get('content')||null}return null}
export async function POST(req:Request){
 if(!moduleEnabled('commerce'))return reply({ok:false},404)
 const user=await usuarioDoBearer(req.headers.get('authorization'));if(!user)return reply({ok:false},401)
 const body=await lerJsonLimitado(req,16384);const product=inspectProductUrl(body?.url);if(!product||body?.rights!==true)return reply({ok:false},400)
 const u=process.env.NEXT_PUBLIC_SUPABASE_URL,k=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!u||!k)return reply({ok:false},503)
 try{
  const client=createClient(u,k,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
  const {data,error}=await client.rpc('mp3x_command',{p_actor:user.id,p_op:'availability',p_data:{}})
  if(error||!data?.available||!data?.commercial)return reply({ok:false},403)
  // Approved hosts; product-scoped requests; original commission URL remains unchanged.
  const hosts=new Set((process.env.MP3_PREVIEW_APPROVED_HOSTS||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean))
  const parsed=new URL(product.url),host=parsed.hostname.toLowerCase()
  const v1=process.env.MP3_COMMERCE_GALLERY_ENABLED==='true';if(v1?!approvedPage(product.url):!product.externalId||product.market==='other'||!hosts.has(host)){imageDiagnostic(product.market,'source_not_allowed',undefined,'hostConfigured='+hosts.has(host)+';gallery='+v1+';externalIdRecognized='+!!product.externalId);return reply({ok:true,partial:true,imageStatus:{stage:'source_not_allowed'}})}
  const original=product.url;const official=product.market==='shopee'?verifyPreview(body?.officialToken,user.id):null
  const officialImage=official?.url===product.url&&official.details.image?official.details.image:null
  const actorId=user.id; const productMarket=product.market; function media(candidates:string[],destination=original){const found=[...new Set([...(officialImage?[officialImage]:[]),...candidates])];const images=found.filter(x=>approvedImage(x,original)&&(productMarket!=='mercadolivre'||approvedImage(x,destination))).slice(0,8),saveImages=images.filter(x=>approvedImage(x,original,true)&&(productMarket!=='mercadolivre'||approvedImage(x,destination,true)));return {images,saveImages,proof:saveImages.length?imageProof(actorId,original,saveImages):null,found:found.length}}
  const now=Date.now();for(const [id,at] of recent)if(now-at>60000)recent.delete(id)
  if(recent.size>=500||recent.has(user.id))return reply({ok:false},429)
  const release=slots.tentar();if(!release)return reply({ok:false},429);recent.set(user.id,now)
  try{
   const request=previewRequest(product,hosts)
   const safe=criarFetchSeguro({validarUrl:request.validate})
   const res=await safe(request.url,{timeoutMs:8000,maxBytes:v1?3*1024*1024:512*1024,maxRedirecionamentos:v1?2:0,headers:{'User-Agent':'MiniPagePreview/1.0','Accept':'text/html,application/xhtml+xml','Accept-Language':'pt-BR,pt;q=0.9,en;q=0.8'}})
   if(!res.ok){const m=media([]);imageDiagnostic(product.market,'fetch_failed',{found:m.found,preview:m.images.length,save:m.saveImages.length},(res.motivo||'http')+';status='+res.status+';validation='+request.refusal()+';official='+(officialImage?1:0));return reply({ok:true,external:true,partial:true,...m,image:m.images[0]||null,imageStatus:{stage:'fetch_failed'}})}
   if(!v1){
   const html=await res.text(),title=clean(meta(html,'og:title'),120),description=clean(meta(html,'og:description'),2000)
   // Never download/proxy remote images; only return a reviewed, explicitly allowlisted HTTPS image URL.
   const img=meta(html,'og:image');let image:string|null=null
   if(img){try{const im=new URL(img);const imageHosts=(process.env.MP3_PREVIEW_APPROVED_IMAGE_HOSTS||'').split(',').map(x=>x.trim().toLowerCase());if(im.protocol==='https:'&&!im.username&&!im.password&&!im.port&&!im.search&&!im.hash&&imageHosts.includes(im.hostname.toLowerCase())&&img.length<=2048)image=img}catch{}}
   const amount=meta(html,'product:price:amount'),currency=meta(html,'product:price:currency');const price=amount&&currency&&/^[0-9]{1,10}(?:\.[0-9]{1,4})?$/.test(amount)&&/^[A-Z]{3}$/.test(currency)?`${currency} ${amount}`:null
   return reply({ok:true,external:true,title,description,image,price,partial:!title||!image})
   }
   const d=parseProductPreview(await res.text(),product.market==='shopee'?product.externalId:null,officialImage),fields=approvedFields(product.url)&&(productMarket!=='mercadolivre'||approvedFields(res.urlFinal)),{images,saveImages,proof,found}=media(d.images.map(x=>{try{return new URL(x,res.urlFinal).href}catch{return ''}}).filter(Boolean),res.urlFinal);
   const stage=!found?'not_found':!images.length?'preview_blocked':!saveImages.length?'preview_only':'ready';imageDiagnostic(product.market,stage,{found,preview:images.length,save:saveImages.length},'page='+d.images.length+';official='+(officialImage?1:0)+';fieldsAllowed='+fields+';titleFound='+!!d.title+';priceFound='+!!d.price+';sources='+JSON.stringify(d.imageSources));
   return reply({ok:true,external:true,title:fields?d.title:'',description:fields?d.description:'',price:fields?d.price:null,image:images[0]||null,images,saveImages,proof,partial:!fields||!d.title||!images.length,imageStatus:{stage,found,preview:images.length,save:saveImages.length}})
  }finally{release()}
 }catch{return reply({ok:false},503)}
}
