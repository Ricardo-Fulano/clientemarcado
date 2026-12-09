import 'server-only'
import {NextResponse} from 'next/server'
import {createClient} from '@supabase/supabase-js'
import {usuarioDoBearer} from '../../../lib/auth-bearer-servidor'
import {moduleEnabled} from '../../../lib/mp3/access-server'
import {lerJsonLimitado,criarLimitadorConcorrencia} from '../../../lib/preview-link-limite'
import {validId} from '../../../lib/mp3/community-input'
import {groupCategories,validateGroupPost,groupMarket,groupTitle,groupCategory,groupCanPreview,groupPreviewPrice} from '../../../lib/mp3/b88-group'
import {approvedFields,approvedImage,remotePublicationAllowed,verifyImageProof} from '../../../lib/mp3/universal-policy'
import {isShop,shopReference,shopOwn} from '../../../lib/mp3/b90-shops'
import {offerPreviewRequest,offerPreviewEligible,fetchOfferPreview,browserOfferPreview,signOfferPreview,verifyOfferPreview,offerImageAllowed,browserPreviewDiagnostic,type OfferPreview} from '../../../lib/mp3/b92-offer-preview'
import {cleanCoupon} from '../../../lib/mp3/b87b'
import {sharedShop} from '../../../lib/mp3/b101-market'
import {hasOfferPrice} from '../../../lib/mp3/b94-offer-price'
import {existingOffer,saveOfferPhoto} from '../../../lib/mp3/b100-photo-server'
import {localOfferImage} from '../../../lib/mp3/b100-photo-url'
import {criarFetchSeguro} from '../../../lib/seguranca/fetch-seguro'
import {validarUrlExterna,type ResultadoUrl} from '../../../lib/seguranca/url-externa'
import {normalizeSmartImage} from '../../../lib/mp3/providers/smart-image'
import {canonicalShopee,shortShopee,shopeeCandidate,isShopeeExperimental} from '../../../lib/mp3/b103a-shopee'
export const runtime='nodejs';export const dynamic='force-dynamic'
const slots=criarLimitadorConcorrencia(8)
const previewSlots=criarLimitadorConcorrencia(2)
const photoSlots=criarLimitadorConcorrencia(2)
const previewCache=new Map<string,{at:number;value:OfferPreview|null}>()
const previewActors=new Map<string,number>()
// Local proof only. Explicit authorization for expanding an existing short link is separate.
const b103aCache=new Map<string,{at:number;destination:string|null}>()
let b103aLastResolve=0,b103aResolving=false
async function b103aDestination(source:string):Promise<string|null>{
 const direct=canonicalShopee(source);if(direct)return direct
 if(process.env.MP3_B103A_SHORT_AUTHORIZED!=='true'||!shortShopee(source))return null
 const now=Date.now();for(const [k,v] of b103aCache)if(now-v.at>600000)b103aCache.delete(k)
 const cached=b103aCache.get(source);if(cached)return cached.destination
 if(b103aResolving||now-b103aLastResolve<30000||b103aCache.size>=100)return null
 const policy=offerPreviewRequest(source);if(!policy?.short)return null
 b103aResolving=true;b103aLastResolve=now;let destination:string|null=null
 try{
  // Use the existing SSRF/DNS/TLS/host policy. Stop before fetching the product page.
  // Only the original short URL is requested; never request the generated candidate.
  const deny:ResultadoUrl={ok:false,motivo:'host'}
  let first=true;const safe=criarFetchSeguro({validarUrl:(raw:string)=>{if(first){first=false;return raw===source?policy.validate(raw):deny};const canonical=canonicalShopee(raw);if(canonical&&policy.validate(raw).ok)destination=canonical;return deny}})
  await safe(source,{timeoutMs:4500,maxBytes:256*1024,maxRedirecionamentos:1,headers:{'User-Agent':'MiniPagePreview/1.0','Accept':'text/html'}})
  return destination
 }finally{b103aCache.set(source,{at:Date.now(),destination});b103aResolving=false}
}
const reply=(x:unknown,status=200)=>NextResponse.json(x,{status,headers:{'Cache-Control':'private, no-store','Vary':'Authorization','Referrer-Policy':'no-referrer'}})
const fail=(code:string,status:number)=>reply({ok:false,code},status)
function previewLog(stage:string,value?:OfferPreview|null){if(process.env.MP3_B92_PREVIEW_DIAGNOSTIC==='true')console.info('[mp92 preview]',stage,JSON.stringify({title:!!value?.title,price:!!value&&hasOfferPrice(value),image:!!value?.image}))}
export async function POST(req:Request){
 if(process.env.MP3_B87B_ENABLED!=='true'||!moduleEnabled('commerce'))return fail('unavailable',404)
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))return fail('invalid',415)
 const release=slots.tentar();if(!release)return fail('limit',429)
 try{const user=await usuarioDoBearer(req.headers.get('Authorization'));if(!user)return fail('session',401);const a=await lerJsonLimitado(req,1450000);if(!a||JSON.stringify(a).length>18000&&!(a.op==='publish'&&typeof a.photo==='string'))return fail('invalid',400)
 const admin=!!process.env.MP3_B87B_ADMIN_ID&&user.id===process.env.MP3_B87B_ADMIN_ID
 const selectedPilot=process.env.MP3_B103B_PILOT_ACTOR
 const shopeePilot=process.env.NODE_ENV==='development'&&process.env.MP3_B103A_SHOPEE_AUTHORIZED==='true'&&new URL(req.url).hostname==='localhost'&&(selectedPilot?user.id===selectedPilot:admin)
 const shopeeCommercial=shopeePilot&&!!selectedPilot&&process.env.MP3_B104A_SHOPEE_COMMERCIAL==='true'
 if(typeof a.op==='string'&&['collection_meta','collection_list','collection_set','collection_create','collection_delete'].includes(a.op)){
  const op=a.op.slice('collection_'.length);const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return fail('unavailable',503)
  let data:Record<string,unknown>={};
  if(op==='set'){if(!validId(a.id)||typeof a.saved!=='boolean'||(a.folderId!=null&&!validId(a.folderId))||(!a.saved&&a.folderId!=null))return fail('invalid',400);data={id:a.id,saved:a.saved,folderId:a.folderId??null,keepFolder:a.saved&&a.keepFolder===true}}
  if(op==='create'){if(typeof a.name!=='string'||!a.name.trim()||a.name.trim().length>60||/[\u0000-\u001f\u007f]/.test(a.name))return fail('invalid',400);data={name:a.name.trim()}}
  if(op==='delete'){if(!validId(a.folderId))return fail('invalid',400);data={folderId:a.folderId}}
  if(op==='list'){if(typeof a.q!=='string'||a.q.length>80||/[\u0000-\u001f\u007f]/.test(a.q)||!groupCategories.some(c=>c===a.category)||(a.market!=='all'&&!sharedShop(a.market))||typeof a.offset!=='number'||!Number.isInteger(a.offset)||a.offset<0||a.offset>5000||(a.folderId!=null&&!validId(a.folderId)))return fail('invalid',400);data={q:a.q,category:a.category,market:a.market,offset:a.offset,folderId:a.folderId??null}}
  const c=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});const {data:r,error}=await c.rpc('mp105_collection',{p_actor:user.id,p_op:op,p_data:data,p_admin:admin});
  if(error||!r)return fail('unavailable',503);if(r.ok!==true)return fail(r.code||'denied',r.code==='limit'?429:r.code==='invalid'?400:403);
  const filterImage=(p:Record<string,unknown>)=>{if(typeof p.image==='string'&&(typeof p.source!=='string'||!((groupCanPreview(p.source)&&approvedImage(p.image,p.source,true))||offerImageAllowed(p.image,p.source)||localOfferImage(p.image))))return {...p,image:null};return p}
  if(Array.isArray(r.items))r.items=r.items.map(filterImage);r.shopeePilot=shopeePilot;r.shopeeCommercial=shopeeCommercial;return reply(r)
 }
 let payload:Record<string,unknown>
 // Keep raw pilot redirects out of ordinary save operations, even when pasted manually.
 if((a.op==='own'||a.op==='publish')&&isShopeeExperimental(a.url))return fail('experimental_link',400)
 if(a.op==='shopee_candidate'||a.op==='shopee_save'){
  if(!shopeePilot||a.op==='shopee_save'&&!shopeeCommercial)return fail('denied',403)
  if(a.op==='shopee_save'&&(typeof a.coupon!=='string'||a.coupon&&!cleanCoupon(a.coupon)||a.confirmed!==true))return fail('invalid_confirmation',400)
  if(!validId(a.id))return fail('invalid',400)
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return fail('unavailable',503)
  const c=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
  const gate=await c.rpc('mp102_shared_item',{p_actor:user.id,p_id:a.id,p_admin:admin})
  if(gate.error||gate.data?.ok!==true||gate.data.version!==90||gate.data.preview_version!==94||gate.data.shared_version!==101)return fail('denied',403)
  const item=Array.isArray(gate.data.items)?gate.data.items[0]:null
  if(!item||item.id!==a.id||item.market!=='shopee'||typeof item.source!=='string'||!Number.isFinite(Date.parse(item.expires))||Date.parse(item.expires)<=Date.now())return fail('denied',403)
  const id=gate.data.references?.shopee;if(typeof id!=='string'||!/^\d{11}$/.test(id))return fail('pilot_id_required',400)
  // B103C: reuse the canonical destination captured with the existing signed preview.
  const savedDestination=await c.rpc('mp103c_destination',{p_id:a.id,p_source:item.source});
  const stored=savedDestination.error?null:canonicalShopee(savedDestination.data);
  const destination=stored||await b103aDestination(item.source);const candidate=shopeeCandidate(destination,id)
  if(!candidate)return fail('pilot_destination_unavailable',422)
  if(a.op==='shopee_save'){
   // Do not trust any client URL, product destination or affiliate ID. Rebuild above from authenticated account and stored item.
   // The displayed candidate must still match: if the reference or product changed, regenerate instead of silently saving a different link.
   if(a.candidate!==candidate||!shopOwn(item.source,candidate,false))return fail('invalid_link',400)
   const saved=await c.rpc('mp88_group_command',{p_actor:user.id,p_op:'own',p_data:{id:a.id,source:item.source,url:candidate,market:'shopee',coupon:a.coupon||null,confirmed:true},p_admin:admin})
   if(saved.error||!saved.data)return fail('unavailable',503)
   if(saved.data.ok!==true)return fail(saved.data.code||'denied',saved.data.code==='limit'?429:403)
   return reply({ok:true,url:candidate})
  }
  return reply({ok:true,candidate,experimental:!shopeeCommercial})
 }
 if(a.op==='preview'||a.op==='browser_preview'){
  if(typeof a.source!=='string'||!isShop(groupMarket(a.source))||a.rights!==true)return fail('invalid',400)
  const source=a.source,url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return fail('unavailable',503)
  const c=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
  // Reuse the existing pilot authorization and quota; no new public access.
  const gate=await c.rpc('mp88_group_command',{p_actor:user.id,p_op:'list',p_data:{q:'',category:'all',offset:0,market:'all'},p_admin:admin})
  if(gate.error||!gate.data?.ok||(gate.data.version!==90||gate.data.preview_version!==94))return fail('denied',403)
  const saved=a.op==='preview'?await existingOffer(c,user.id,source,admin):null;const savedReply=()=>saved&&(saved.title||hasOfferPrice(saved)||saved.image)?reply({ok:true,stage:'saved',...saved}):null;
  if(saved?.title&&hasOfferPrice(saved)&&saved.image)return savedReply()!;
  if(a.op==='browser_preview'&&process.env.MP3_B92_PREVIEW_DIAGNOSTIC==='true')console.info('[mp93 browser] received',JSON.stringify({title:typeof a.title==='string'&&!!a.title,price:typeof a.price==='string'&&!!a.price,image:typeof a.image==='string'&&!!a.image}));
  if(!offerPreviewEligible(source)){previewLog('not_allowed');return savedReply()||reply({ok:true,stage:'not_allowed'})}
  if(a.op==='browser_preview'){
   if(process.env.MP3_B93_BROWSER_PREVIEW!=='true')return fail('unavailable',404)
   const value=browserOfferPreview(source,a);previewLog(value?'browser_ready':'browser_not_allowed_or_empty',value);if(process.env.MP3_B92_PREVIEW_DIAGNOSTIC==='true')console.info('[mp94 preview detail]',JSON.stringify(browserPreviewDiagnostic(a,value)))
   return reply({ok:true,stage:value?'ready':'not_allowed',...(value?{title:value.title,price:value.price,price_min:value.price_min??null,price_max:value.price_max??null,image:value.image,proof:signOfferPreview(user.id,value)}:{})})
  }
  const now=Date.now();for(const [k,v] of previewCache)if(now-v.at>120000)previewCache.delete(k);for(const [k,v] of previewActors)if(now-v>15000)previewActors.delete(k)
  // Cache is per actor and exact source: no private URL or price variant reuse across accounts.
  const cacheKey=user.id+'\n'+source,entry=previewCache.get(cacheKey)
  if(entry){const value=entry.value&&verifyOfferPreview(signOfferPreview(user.id,entry.value),user.id,source);previewLog(value?'cache_ready':'cache_not_found',value);if(!value&&savedReply())return savedReply()!;return reply({ok:true,stage:value?'ready':'not_found',...(value?{title:value.title,price:value.price,price_min:value.price_min??null,price_max:value.price_max??null,image:value.image,proof:signOfferPreview(user.id,value)}:{})})}
  if(previewActors.has(user.id)||previewActors.size>=500)return savedReply()||reply({ok:true,stage:'limit'})
  const done=previewSlots.tentar();if(!done)return savedReply()||reply({ok:true,stage:'limit'});previewActors.set(user.id,now)
  try{const value=await fetchOfferPreview(source);previewLog(value?'ready':'not_found',value);if(previewCache.size<300)previewCache.set(cacheKey,{at:Date.now(),value});if(!value&&savedReply())return savedReply()!;return reply({ok:true,stage:value?'ready':'not_found',...(value?{title:value.title,price:value.price,price_min:value.price_min??null,price_max:value.price_max??null,image:value.image,proof:signOfferPreview(user.id,value)}:{})})}finally{done()}
 }
 // Only the owner-scoped handoff can authorize a temporary one-image attachment.
 // No user-supplied fetch URL, no gallery, no storage, no cookies, no unapproved redirects.
 if(a.op==='share_image'){
  if(!validId(a.id))return fail('invalid',400);const done=photoSlots.tentar();if(!done)return fail('limit',429)
  try{const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return fail('unavailable',503)
   const c=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}}),gate=await c.rpc('mp88_group_command',{p_actor:user.id,p_op:'handoff',p_data:{id:a.id},p_admin:admin});const item=gate.data?.handoff;
   if(gate.error||gate.data?.ok!==true||!item||typeof item.source!=='string'||typeof item.image!=='string'||!offerImageAllowed(item.image,item.source))return fail('denied',403)
   const deny:ResultadoUrl={ok:false,motivo:'host'},safe=criarFetchSeguro({validarUrl:(raw:string)=>offerImageAllowed(raw,item.source)?validarUrlExterna(raw):deny});
   const res=await safe(item.image,{imagens:true,timeoutMs:4500,maxBytes:3*1024*1024,maxRedirecionamentos:1,headers:{'Accept':'image/webp,image/jpeg,image/png,image/avif'}});if(!res.ok||!res.bytes)return fail('image_unavailable',404)
   const bytes=await normalizeSmartImage(await res.bytes());return new NextResponse(new Uint8Array(bytes),{headers:{'Content-Type':'image/webp','Content-Length':String(bytes.length),'Cache-Control':'private, no-store','Vary':'Authorization','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; sandbox"}})
  }catch{return fail('image_unavailable',404)}finally{done()}
 }
 if(a.op==='contribute'){
  if(typeof a.source!=='string'||!sharedShop(groupMarket(a.source))||a.rights!==true||(a.communityId!==undefined&&!validId(a.communityId)))return fail('invalid',400);
  if(a.communityId!==undefined&&!moduleEnabled('communities'))return fail('community_failed',403);
  const proof=verifyOfferPreview(a.offerProof,user.id,a.source);if(!proof||!proof.title||!hasOfferPrice(proof)||!proof.image)return fail('incomplete_offer',400);
  payload={source:proof.source,market:groupMarket(proof.source),title:proof.title,category:groupCategory(proof.title),price:proof.price,price_min:proof.price_min??null,price_max:proof.price_max??null,image:proof.image};
  if(payload.market==='shopee')payload.product_destination=canonicalShopee(proof.destination);
 }
 else if(a.op==='shared_item'){if(!validId(a.id))return fail('invalid',400);payload={id:a.id}}
 else if(a.op==='list'){if(typeof a.q!=='string'||a.q.length>80||/[\u0000-\u001f\u007f]/.test(a.q)||!groupCategories.some(c=>c===a.category)||(a.market!==undefined&&a.market!=='all'&&!isShop(a.market))||typeof a.offset!=='number'||!Number.isInteger(a.offset)||a.offset<0||a.offset>5000)return fail('invalid',400);payload={q:a.q,category:a.category,offset:a.offset,market:a.market||'all',favorites:a.favorites===true}}
 else if(a.op==='publish'){const post=validateGroupPost(a);if(!post||!isShop(post.market))return fail('invalid_offer',400);if(typeof a.url!=='string'||!shopOwn(post.source,a.url,a.alreadyOwn===true))return fail('invalid_link',400);if(typeof a.coupon!=='string'||a.coupon&&!cleanCoupon(a.coupon)||a.confirmed!==true)return fail('invalid_confirmation',400);const preview=a.offerProof==null?null:verifyOfferPreview(a.offerProof,user.id,post.source);if(a.offerProof!=null&&!preview)return fail('invalid_preview',400);const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return fail('unavailable',503);const c=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});const gate=await c.rpc('mp88_group_command',{p_actor:user.id,p_op:'list',p_data:{q:'',category:'all',offset:0,market:'all'},p_admin:admin});if(gate.error||gate.data?.ok!==true||gate.data.version!==90||gate.data.preview_version!==94)return fail('denied',403);const saved=await existingOffer(c,user.id,post.source,admin);
 const name=post.title_pending?saved?.title||preview?.title||'':post.title,amount=hasOfferPrice(post)?post:preview&&hasOfferPrice(preview)?preview:saved;let image=preview?.image||saved?.image||null;
 if(!name||!amount||!hasOfferPrice(amount))return fail('incomplete_offer',400);
 if(a.photo!=null){if(a.photoRights!==true)return fail('invalid_photo',400);const done=photoSlots.tentar();if(!done)return fail('limit',429);try{image=await saveOfferPhoto(c,user.id,post.source,a.photo,admin)}catch(e){const code=e instanceof Error?e.message:'photo_unavailable';return fail(['invalid_photo','photo_limit','schema100','photo_unavailable'].includes(code)?code:'photo_unavailable',code==='photo_limit'?429:code==='invalid_photo'?400:503)}finally{done()}}
 if(!image)return fail('incomplete_offer',400);
 payload={...post,title:name,category:post.title_pending?groupCategory(name):post.category,title_pending:false,price:amount.price,price_min:amount.price_min??null,price_max:amount.price_max??null,previous:amount.price===post.price?post.previous:null,image,url:a.url,coupon:a.coupon||null,confirmed:true,alreadyOwn:a.alreadyOwn===true}}
 else if(a.op==='reference'){if(!isShop(a.market)||a.value!==null&&!shopReference(a.market,a.value))return fail('invalid',400);payload={market:a.market,value:a.value===null?null:shopReference(a.market,a.value)}}
 else if(a.op==='handoff'){if(!validId(a.id))return fail('invalid',400);payload={id:a.id}}
 else if(a.op==='post'){if(!admin)return fail('denied',403);const post=validateGroupPost(a);if(!post||!isShop(post.market))return fail('invalid',400);payload=post}
 else if(a.op==='enrich'){
  if(!validId(a.id)||typeof a.source!=='string'||typeof a.created!=='string'||a.created.length>40||!Number.isFinite(Date.parse(a.created))||a.rights!==true)return fail('invalid',400)
  const source=a.source,verified=verifyOfferPreview(a.offerProof,user.id,source)
  if(verified){const title=verified.title,price=verified.price,image=verified.image;payload={id:a.id,source,created:a.created,title:title||null,category:groupCategory(title),price,price_min:verified.price_min??null,price_max:verified.price_max??null,image}}
  else{if(!groupCanPreview(source))return fail('invalid',400);const fields=approvedFields(source),title=fields?groupTitle(a.title):'',price=fields?groupPreviewPrice(a.price):null
   const image=typeof a.image==='string'&&remotePublicationAllowed(source)&&verifyImageProof(a.proof,user.id,source,a.image)?a.image:null
   if(!title&&price===null&&!image)return fail('invalid',400);payload={id:a.id,source,created:a.created,title:title||null,category:groupCategory(title),price,image}}

 }
 else if(a.op==='remove'){if(!validId(a.id))return fail('invalid',400);payload={id:a.id}} // Ownership is enforced by the B98 server-only RPC.
 else if(a.op==='own'){if(!validId(a.id)||typeof a.url!=='string'||typeof a.source!=='string'||!isShop(groupMarket(a.source))||!shopOwn(a.source,a.url,a.source===a.url)||typeof a.coupon!=='string'||a.coupon&&!cleanCoupon(a.coupon)||a.confirmed!==true)return fail('invalid',400);payload={id:a.id,source:a.source,url:a.url,market:groupMarket(a.url),coupon:a.coupon||null,confirmed:true}}
 else return fail('invalid',400)
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return fail('unavailable',503)
 const c=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
 const {data:r,error}=a.op==='contribute'&&payload.market==='shopee'?await c.rpc('mp103c_contribute',{p_actor:user.id,p_data:payload,p_admin:admin,p_community:a.communityId??null}):a.op==='contribute'&&a.communityId!==undefined?await c.rpc('mp102_contribute_community',{p_actor:user.id,p_data:payload,p_admin:admin,p_community:a.communityId}):a.op==='shared_item'?await c.rpc('mp102_shared_item',{p_actor:user.id,p_id:payload.id,p_admin:admin}):await c.rpc(a.op==='list'||a.op==='contribute'?'mp101_shared_command':'mp88_group_command',{p_actor:user.id,p_op:a.op==='publish'?'publish94':a.op==='enrich'?'enrich94':a.op,p_data:payload,p_admin:admin});if(error||!r)return fail('unavailable',503);if(!r.ok){if(a.op==='publish'&&r.code==='invalid'){console.warn('[mp91] publish rejected by RPC; verify price constraint and source ownership');return fail('db_rejected_offer',400)}return fail(r.code,r.code==='limit'?429:r.code==='invalid'?400:403)};// Existing images remain subject to the current authorization policy on every read.
 const filterImage=(p:Record<string,unknown>)=>{if(typeof p.image==='string'&&(typeof p.source!=='string'||!((groupCanPreview(p.source)&&approvedImage(p.image,p.source,true))||offerImageAllowed(p.image,p.source)||localOfferImage(p.image))))return {...p,image:null};return p}
 if(r.handoff)r.handoff=filterImage(r.handoff);if(Array.isArray(r.items))r.items=r.items.map(filterImage)
 if(r.post){r.post=filterImage(r.post);const source=r.post.source
  // Compatibility with B91 clients: the legacy gallery preview is still direct-only.
  // B92 uses its separate, bounded offer preview operation.
  r.previewAllowed=(a.op==='publish'||admin&&a.op==='post')&&r.version===90&&r.preview_version===94&&typeof source==='string'&&groupCanPreview(source)&&(approvedFields(source)||remotePublicationAllowed(source))
 }
 if(a.op==='list'||a.op==='shared_item'){r.shopeePilot=shopeePilot;r.shopeeCommercial=shopeeCommercial}
 return reply(r)
 }catch(e){return fail(e instanceof Error&&e.message==='schema100'?'schema100':'unavailable',503)}finally{release()}
}
