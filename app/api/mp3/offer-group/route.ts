import 'server-only'
import {NextResponse} from 'next/server'
import {createClient,type SupabaseClient} from '@supabase/supabase-js'
import {usuarioDoBearer,extrairBearer} from '../../../lib/auth-bearer-servidor'
import {eligible} from '../../../lib/mp3/policy'
import {moduleEnabled} from '../../../lib/mp3/access-server'
import {proExtensionEligible} from '../../../lib/mp3/b121-extension-access'
import {b136Scope} from '../../../lib/mp3/b136-scope'
import {lerJsonLimitado,criarLimitadorConcorrencia} from '../../../lib/preview-link-limite'
import {validId} from '../../../lib/mp3/community-input'
import {groupCategories,validateGroupPost,groupMarket,groupTitle,groupCategory,groupCanPreview,groupPreviewPrice} from '../../../lib/mp3/b88-group'
import {approvedFields,approvedImage,remotePublicationAllowed,verifyImageProof} from '../../../lib/mp3/universal-policy'
import {isShop,shopReference,shopOwn} from '../../../lib/mp3/b90-shops'
import {offerPreviewRequest,offerPreviewEligible,fetchOfferPreview,browserOfferPreview,signOfferPreview,verifyOfferPreview,offerImageAllowed,browserPreviewDiagnostic,type OfferPreview} from '../../../lib/mp3/b92-offer-preview'
import {cleanCoupon} from '../../../lib/mp3/b87b'
import {sharedShop} from '../../../lib/mp3/b101-market'
import {hasOfferPrice} from '../../../lib/mp3/b94-offer-price'
import {confirmedPrevious} from '../../../lib/mp3/b106c-promo'
import {capturedMlProduct,type RangePromo} from '../../../lib/mp3/b106j-commercial'
import {offerCommercialMeta,enrichCommercialMeta,enrichRangePromotions} from '../../../lib/mp3/b106j-meta-server'
import {saveProductIndicators,enrichProductIndicators,refreshMatchingIndicators,saveShopeeOfficialSales} from '../../../lib/mp3/b110b-indicators-server'
import type {ProductIndicators} from '../../../lib/mp3/b110b-indicators'
import {existingOffer,saveOfferPhoto} from '../../../lib/mp3/b100-photo-server'
import {localOfferImage} from '../../../lib/mp3/b100-photo-url'
import {criarFetchSeguro} from '../../../lib/seguranca/fetch-seguro'
import {validarUrlExterna,type ResultadoUrl} from '../../../lib/seguranca/url-externa'
import {normalizeSmartImage} from '../../../lib/mp3/providers/smart-image'
import {canonicalShopee,shortShopee,shopeeCandidate,isShopeeExperimental} from '../../../lib/mp3/b103a-shopee'
import {mlCandidate,mlReference,mlExperimental,mlDestination} from '../../../lib/mp3/b106b-mercado-livre'
import {mlResolve} from '../../../lib/mp3/b106b-ml-server'
import {pilotEnabled,pilotIdentity,cachedPilot,queryPilot} from '../../../lib/mp3/b130y1-commission-server'
import {saveReference,readReferences,referenceEnabled} from '../../../lib/mp3/b130z9-reference-server'
import {autoReferenceEnabled,interestSort,noteOffers} from '../../../lib/mp3/b1364-auto-server'
import {officialShortForAdmin} from '../../../lib/mp3/b132a-shopee-short-server'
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
// B130H: a successful write alone is not proof that the actor's stored link can be read back.
async function confirmPersonalLink(c:SupabaseClient,actor:string,admin:boolean,id:unknown,source:unknown,market:unknown,url:unknown,coupon:unknown){
 const check=await c.rpc('mp102_shared_item',{p_actor:actor,p_id:id,p_admin:admin});
 const data=check.data,item=Array.isArray(data?.items)?data.items.find((x:{id?:unknown})=>x.id===id):null;
 const persisted=!check.error&&data?.ok===true&&data.version===90&&data.preview_version===94&&data.shared_version===101&&item?.id===id&&item.source===source&&item.market===market&&item.ownUrl===url&&(item.coupon||null)===(coupon||null);
 // No links, affiliate references, tokens or actor IDs in diagnostic logs.
 console.info('[B130H link]',String(market),'persisted='+persisted);
 return persisted;
}
function previewLog(stage:string,value?:OfferPreview|null){if(process.env.MP3_B92_PREVIEW_DIAGNOSTIC==='true')console.info('[mp92 preview]',stage,JSON.stringify({title:!!value?.title,price:!!value&&hasOfferPrice(value),image:!!value?.image}))}
// B130Y: optional, permission-scoped metadata; never attach it to the offer itself.
async function privateCommissionQuotes(c:SupabaseClient,actor:string,items:unknown){
 const quotes:Record<string,{rate:number;kind:string;scope:string;observedAt:string;validUntil:string}>={};
 try{
  if(!Array.isArray(items)||!validId(actor))return quotes;
  const ids=Array.from(new Set(items.flatMap(x=>x&&typeof x.id==='string'&&validId(x.id)?[x.id]:[]))).slice(0,100);
  if(!ids.length)return quotes;
  const now=new Date().toISOString();
  const {data,error}=await c.from('mp130y_commission_quotes').select('post_id,account_id,scope,kind,rate,observed_at,valid_until').in('post_id',ids).or('account_id.eq.'+actor+',scope.eq.reference').lte('observed_at',now).gt('valid_until',now).limit(200);
  if(error||!data)return quotes;
  for(const q of data){
   if(!ids.includes(q.post_id)||!((q.scope==='account'&&q.account_id===actor)||(q.scope==='reference'&&q.account_id===null))||!['total','extra'].includes(q.kind)||!Number.isFinite(Number(q.rate))||Number(q.rate)<0||Number(q.rate)>100)continue;
   if(quotes[q.post_id]?.scope==='account')continue;
   quotes[q.post_id]={rate:Number(q.rate),kind:q.kind,scope:q.scope,observedAt:q.observed_at,validUntil:q.valid_until};
  }
 }catch{/* optional metadata never prevents existing products from loading */}
 return quotes;
}
// B130Y1: administrative local pilot; cache only, never mutate an offer or persist a link.
function pilotQuotes(actor:string,items:unknown){
 const quotes:Record<string,NonNullable<ReturnType<typeof cachedPilot>>>={};if(!Array.isArray(items))return quotes;
 for(const x of items.slice(0,100)){if(!x||!validId(x.id)||x.market!=='shopee'||!Number.isFinite(Date.parse(x.expires))||Date.parse(x.expires)<=Date.now())continue;const ids=pilotIdentity(x.source);if(!ids)continue;const q=cachedPilot(actor,ids);if(q)quotes[x.id]=q;}
 return quotes;
}
// B132E: actor has already been verified by usuarioDoBearer. Reuse existing plan policy with RLS.
async function b132eCommercialEligible(header:string|null,actor:string):Promise<boolean>{
 const token=extrairBearer(header),url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 if(!token||!validId(actor)||!url||!key)return false;
 try{const client=createClient(url,key,{global:{headers:{Authorization:`Bearer ${token}`}},auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
  const {data,error}=await client.from('perfis').select('user_id,plano_tipo,status_acesso,modalidade_acesso,primeiro_pagamento_confirmado').eq('user_id',actor).maybeSingle();
  return !error&&eligible(data,actor,'commercial');
 }catch{return false;}
}
export async function POST(req:Request){
 if(process.env.MP3_B87B_ENABLED!=='true'||!moduleEnabled('commerce'))return fail('unavailable',404)
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))return fail('invalid',415)
 const release=slots.tentar();if(!release)return fail('limit',429)
 try{const user=await usuarioDoBearer(req.headers.get('Authorization'));if(!user)return fail('session',401);const a=await lerJsonLimitado(req,1450000);if(!a||JSON.stringify(a).length>(a.op==='csv_admin_import'?400000:18000)&&!(a.op==='publish'&&typeof a.photo==='string'))return fail('invalid',400)
 // B113: suspend new TikTok operations in the shared-offer module. Existing public links and rows are not deleted.
 if((a.op==='reference'&&a.market==='tiktok')||(typeof a.op==='string'&&['preview','browser_preview','contribute','publish','post','enrich','own','share_image'].includes(a.op)&&(groupMarket(a.source)==='tiktok'||a.op==='own'&&groupMarket(a.url)==='tiktok')))return fail('denied',403)
 const admin=!!process.env.MP3_B87B_ADMIN_ID&&user.id===process.env.MP3_B87B_ADMIN_ID
 // B136: only capture/download/contribution are expanded; CSV, publication,
 // legacy enrichment/admin tools and official commission credentials stay admin-only.
 const localCapture=process.env.NODE_ENV==='development'&&new URL(req.url).hostname==='localhost';
 const prod=process.env.NODE_ENV==='production';
 const proOnly=['browser_preview','contribute','extension_download','publish','post','enrich','csv_admin_import','ml_attach_destination'];
 const adminOnly=['publish','post','enrich','csv_admin_import','ml_attach_destination'];
 const relevant=['list','shared_item','collection_list','commission_pilot','shopee_short_copy',...proOnly].includes(String(a.op));
 const releaseMentor=localCapture||(prod&&process.env.MP3_B136_PRO_CAPTURE==='true');
 const mentorRelevant=['list','shared_item','browser_preview','contribute','extension_download'].includes(String(a.op));
 if(adminOnly.includes(String(a.op))&&!admin)return fail('denied',403);
 const planPro=(admin&&relevant||releaseMentor&&mentorRelevant)&&await proExtensionEligible(req.headers.get('Authorization'),user.id);
 if(proOnly.includes(String(a.op))&&!planPro)return fail('denied',403);
 const pro=admin&&planPro&&(localCapture||prod&&process.env.MP3_B121_PRO_CAPTURE==='true');
 const legacyProductionCapture=admin&&planPro&&prod&&((process.env.MP3_B120_ADMIN_CAPTURE==='true'&&admin)||pro);
 const legacyExtensionCapture=admin&&planPro&&(localCapture&&(admin||pro)||legacyProductionCapture)&&process.env.MP3_B93_BROWSER_PREVIEW==='true';
 const scopedCapture=releaseMentor&&planPro&&process.env.MP3_B93_BROWSER_PREVIEW==='true';
 const productionCapture=legacyProductionCapture||(prod&&scopedCapture);
 const extensionCapture=legacyExtensionCapture||scopedCapture;
 if((a.op==='browser_preview'||a.op==='contribute'||a.op==='extension_download')&&!extensionCapture)return fail('denied',403);
 const contributionScope=a.op==='contribute'?b136Scope(admin,scopedCapture,a.scope,a.communityId):null;
 if(a.op==='contribute'&&!contributionScope)return fail('invalid',400);
 const commissionPilot=admin&&planPro&&pilotEnabled(user.id,localCapture);
 // B136.4: optional, authenticated and DB-scoped telemetry; no link payload or commission supplied by a client.
 if(a.op==='b1364_interest'){
  if(!autoReferenceEnabled())return fail('unavailable',404);
  if(!validId(a.id)||(a.kind!=='consult'&&a.kind!=='copy'))return fail('invalid',400);
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return fail('unavailable',503);
  const c=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
  noteOffers(c,user.id,admin,a.kind,[a.id]);return reply({ok:true});
 }
 // B132A: shorten only the administrator's own already-saved, exact Shopee candidate.
 if(a.op==='shopee_short_copy'){
  if(!commissionPilot)return fail('denied',403);
  if(!validId(a.id)||typeof a.link!=='string'||a.link.length>2048||!isShopeeExperimental(a.link))return fail('invalid',400);
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return fail('unavailable',503);
  const c=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
  const gate=await c.rpc('mp102_shared_item',{p_actor:user.id,p_id:a.id,p_admin:admin});
  if(gate.error||gate.data?.ok!==true||gate.data.version!==90||gate.data.preview_version!==94||gate.data.shared_version!==101)return fail('denied',403);
  const item=Array.isArray(gate.data.items)?gate.data.items.find((v:{id?:unknown})=>v.id===a.id):null;
  if(!item||item.market!=='shopee'||typeof item.source!=='string'||item.ownUrl!==a.link||!Number.isFinite(Date.parse(item.expires))||Date.parse(item.expires)<=Date.now())return fail('denied',403);
  const ref=gate.data.references?.shopee,appId=process.env.SHOPEE_AFFILIATE_APP_ID||'';
  if(typeof ref!=='string'||ref!==appId||!/^\d{11}$/.test(ref))return fail('denied',403);
  let destination=canonicalShopee(item.source);
  if(!destination){const stored=await c.rpc('mp103c_destination',{p_id:a.id,p_source:item.source});if(!stored.error)destination=canonicalShopee(stored.data);}
  if(!destination||shopeeCandidate(destination,ref)!==a.link)return fail('denied',403);
  const short=await officialShortForAdmin(user.id,destination,ref,a.link);
  return short?reply({ok:true,url:short}):fail('short_unavailable',503);
 }
 if(a.op==='commission_pilot'){
  if(!commissionPilot)return fail('denied',403);
  if(!validId(a.id))return fail('invalid',400);
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return fail('unavailable',503);
  const c=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
  const gate=await c.rpc('mp102_shared_item',{p_actor:user.id,p_id:a.id,p_admin:admin});
  const x=Array.isArray(gate.data?.items)?gate.data.items.find((v:{id?:unknown})=>v.id===a.id):null;
  if(gate.error||gate.data?.ok!==true||gate.data.version!==90||gate.data.preview_version!==94||gate.data.shared_version!==101||!x||x.market!=='shopee'||!Number.isFinite(Date.parse(x.expires))||Date.parse(x.expires)<=Date.now())return fail('denied',403);
  // Never resolve an arbitrary URL or trust an itemId supplied by the browser.
  let ids=pilotIdentity(x.source);
  // B130Y2: reuse the previously verified destination bound to this exact stored offer.
  // Never follow short links here, trust browser IDs, or modify the stored affiliate URL.
  if(!ids&&shortShopee(x.source)){
   try{const saved=await c.rpc('mp103c_destination',{p_id:a.id,p_source:x.source});
    if(!saved.error)ids=pilotIdentity(canonicalShopee(saved.data));
   }catch{/* optional metadata must not affect the offer */}
  }
  if(!ids)return reply({ok:true,quote:null,result:'identity'});
  const q=await queryPilot(user.id,ids);if(q.quote)await saveReference(c,user.id,x,q.quote);
  const sales=q.quote?.sales;const saved=q.quote&&typeof sales==='number'?await saveShopeeOfficialSales(c,user.id,x.source,sales,q.quote.observedAt):false;
  // The public reference quote remains unchanged; only the authorized admin receives the observation here.
  return reply({ok:true,quote:q.quote,result:q.code,...(saved&&q.quote?{officialSales:sales,officialSalesObservedAt:q.quote.observedAt}:{})});
 }
 if(a.op==='extension_download'){
  if(!extensionCapture)return fail('denied',403);
  const {extensionZip}=await import('../../../lib/mp3/b121-extension-package');
  return reply({ok:true,zip:extensionZip});
 }
 // B117: all coupon operations reuse the authenticated offer permission gate. Never trust actor/admin from JSON.
 if(typeof a.op==='string'&&['coupon_library_list','coupon_library_add','coupon_library_approve','coupon_library_revoke'].includes(a.op)){
  if(!validId(a.id))return fail('invalid',400)
  const op=a.op.slice('coupon_library_'.length)
  if((op==='approve'||op==='revoke')&&!admin)return fail('denied',403)
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return fail('unavailable',503)
  const c=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
  const {data,error}=await c.rpc('mp117_coupon_command',{p_actor:user.id,p_admin:admin,p_id:a.id,p_op:op,p_data:{code:a.code??null,minOrder:a.minOrder??null,percent:a.percent??null,expires:a.expires??null,confirmed:a.confirmed===true,couponId:a.couponId??null}})
  if(error||!data)return fail('coupon_unavailable',503)
  if(data.ok!==true)return fail(['invalid','duplicate','limit','denied'].includes(data.code)?data.code:'coupon_unavailable',data.code==='denied'?403:data.code==='limit'?429:422)
  return reply(data)
 }
 // B114C: explicit admin-only batch; no browser-supplied actor or affiliate URL is trusted.
 if(a.op==='csv_admin_import'){
  if(!admin)return fail('denied',403)
  if(a.rights!==true||typeof a.feedDate!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(a.feedDate)||!Array.isArray(a.products)||a.products.length<1||a.products.length>500)return fail('invalid',400)
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return fail('unavailable',503)
  const c=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
  const started=Date.now();const {data,error,status}=await c.rpc('mp114c_import_csv',{p_actor:user.id,p_feed_date:a.feedDate,p_products:a.products})
  // B114C1: diagnostic is server-only, no URLs, credentials, IDs or product data.
  const rawCode=error?.code;const sqlstate=typeof rawCode==='string'&&/^[A-Z0-9]{5}$/.test(rawCode)?rawCode:null
  console.info('[B114C1 CSV]',JSON.stringify({count:a.products.length,ms:Date.now()-started,status,ok:!error&&data?.ok===true,sqlstate}))
  if(error)return fail(sqlstate==='57014'||status===504?'csv_timeout':'csv_import_failed',sqlstate==='57014'||status===504?504:422)
  if(data?.ok!==true)return fail(data?.code==='invalid'?'csv_invalid':'csv_import_failed',422)
  return reply(data)
 }
 const selectedPilot=process.env.MP3_B103B_PILOT_ACTOR
 // B130O: production is opt-in, never an anonymous or general commercial release.
 const productionLinkPilot=prod&&process.env.MP3_B130O_PRODUCTION_PILOT_ENABLED==='true'
 // B132E: independent plan rollout; production must be explicitly enabled.
 const b132eEnvironment=localCapture||(prod&&process.env.MP3_B132E_PLAN_PRODUCTION_ENABLED==='true')
 const b132eShopeeEnabled=b132eEnvironment&&process.env.MP3_B132E_SHOPEE_PLAN_ENABLED==='true'&&process.env.MP3_B103A_SHOPEE_AUTHORIZED==='true'&&process.env.MP3_B104A_SHOPEE_COMMERCIAL==='true'
 const b132eMlEnabled=b132eEnvironment&&process.env.MP3_B132E_ML_PLAN_ENABLED==='true'&&process.env.MP3_B106B_ML_AUTHORIZED==='true'&&process.env.MP3_B106C_ML_COMMERCIAL==='true'
 const b132eRelevant=['list','shared_item','collection_list','shopee_candidate','shopee_save','ml_reference','ml_candidate','ml_save','own','publish'].includes(String(a.op))
 const b132eEligible=(b132eShopeeEnabled||b132eMlEnabled)&&b132eRelevant&&await b132eCommercialEligible(req.headers.get('Authorization'),user.id)
 const b132eShopee=b132eShopeeEnabled&&b132eEligible
 const b132eMl=b132eMlEnabled&&b132eEligible
 // B132B: additional explicitly authorized test accounts only; never grant admin or access to API credentials.
 // The same server-side shared-item and own-link RPC authorization still applies.
 const b132bTestActors=(process.env.MP3_B132B_SHOPEE_TEST_ACTORS||'').split(',').map(v=>v.trim().toLowerCase()).filter(validId)
 const b132bTest=(localCapture||productionLinkPilot)&&validId(user.id)&&b132bTestActors.includes(user.id.toLowerCase())&&process.env.MP3_B104A_SHOPEE_COMMERCIAL==='true'
 const shopeePilot=process.env.MP3_B103A_SHOPEE_AUTHORIZED==='true'&&((localCapture&&(selectedPilot?user.id===selectedPilot:admin))||(productionLinkPilot&&!!selectedPilot&&user.id===selectedPilot)||b132bTest||b132eShopee)
 const shopeeCommercial=shopeePilot&&(!!selectedPilot||b132bTest||b132eShopee)&&process.env.MP3_B104A_SHOPEE_COMMERCIAL==='true'
 // B132D: explicit additional ML test actors; no change to the original pilot or administrative permissions.
 const b132dTestActors=(process.env.MP3_B132D_ML_TEST_ACTORS||'').split(',').map(v=>v.trim().toLowerCase()).filter(validId)
 const b132dTest=(localCapture||productionLinkPilot)&&validId(user.id)&&b132dTestActors.includes(user.id.toLowerCase())&&process.env.MP3_B106C_ML_COMMERCIAL==='true'
 const mlPilot=(localCapture||productionLinkPilot)&&process.env.MP3_B106B_ML_AUTHORIZED==='true'&&((!!process.env.MP3_B106B_ML_ACTOR&&user.id===process.env.MP3_B106B_ML_ACTOR)||b132dTest)||b132eMl
 const mlCommercial=mlPilot&&process.env.MP3_B106C_ML_COMMERCIAL==='true'
 const ttPilot=process.env.MP3_B107_TIKTOK==='true'&&process.env.NODE_ENV==='development'&&new URL(req.url).hostname==='localhost'&&!!selectedPilot&&user.id===selectedPilot
 if(process.env.MP3_B107_TIKTOK==='true'&&typeof a.op==='string'&&['preview','browser_preview','contribute'].includes(a.op)&&groupMarket(a.source)==='tiktok'&&!ttPilot)return fail('denied',403)
 if(a.op==='ml_reference'||a.op==='ml_candidate'||a.op==='ml_save'){
  if(!mlPilot||a.op==='ml_save'&&!mlCommercial)return fail('denied',403)
  if(a.op==='ml_save'&&(typeof a.coupon!=='string'||a.coupon&&!cleanCoupon(a.coupon)||a.confirmed!==true))return fail('invalid_confirmation',400)
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return fail('unavailable',503)
  const c=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
  if(a.op==='ml_reference'){
   if(typeof a.value!=='string'||a.value.length>2048||a.confirmed!==true)return fail('invalid',400)
   const gate=await c.rpc('mp88_group_command',{p_actor:user.id,p_op:'list',p_data:{q:'',category:'all',offset:0,market:'all'},p_admin:admin});if(gate.error||gate.data?.ok!==true||gate.data.version!==90||gate.data.preview_version!==94)return fail('denied',403)
   const ref=await mlResolve(a.value,'reference');if(!ref)return fail('ml_reference_required',422)
   const saved=await c.rpc('mp88_group_command',{p_actor:user.id,p_op:'reference',p_data:{market:'mercadolivre',value:ref},p_admin:admin});if(saved.error||!saved.data)return fail('unavailable',503);if(saved.data.ok!==true)return fail(saved.data.code||'denied',saved.data.code==='limit'?429:403);return reply(saved.data)
  }
  if(!validId(a.id))return fail('invalid',400)
  const gate=await c.rpc('mp102_shared_item',{p_actor:user.id,p_id:a.id,p_admin:admin});if(gate.error||gate.data?.ok!==true||gate.data.version!==90||gate.data.preview_version!==94||gate.data.shared_version!==101)return fail('denied',403)
  const item=Array.isArray(gate.data.items)?gate.data.items[0]:null
  if(!item||item.id!==a.id||item.market!=='mercadolivre'||typeof item.source!=='string'||!Number.isFinite(Date.parse(item.expires))||Date.parse(item.expires)<=Date.now())return fail('denied',403)
  const ref=mlReference(gate.data.references?.mercadolivre);if(!ref)return fail('ml_reference_required',422)
  const meta=await offerCommercialMeta(c,item.id,item.source);const captured=capturedMlProduct(meta?.destination);
  // Do not guess a seller for a catalog product. Keep the exact saved identity if it exists.
  const destination=captured?mlDestination(captured):await mlResolve(item.source,'destination'),candidate=mlCandidate(destination,ref);if(!candidate)return fail('ml_destination_unavailable',422)
  if(a.op==='ml_save'){
   if(a.candidate!==candidate||!shopOwn(item.source,candidate,false))return fail('invalid_link',400)
   const saved=await c.rpc('mp88_group_command',{p_actor:user.id,p_op:'own',p_data:{id:a.id,source:item.source,url:candidate,market:'mercadolivre',coupon:a.coupon||null,confirmed:true},p_admin:admin})
   if(saved.error||!saved.data)return fail('unavailable',503)
   if(saved.data.ok!==true)return fail(saved.data.code||'denied',saved.data.code==='limit'?429:403)
   if(!await confirmPersonalLink(c,user.id,admin,a.id,item.source,item.market,candidate,a.coupon))return fail('link_not_persisted',503)
   noteOffers(c,user.id,admin,'link',[a.id]);return reply({ok:true,url:candidate,persisted:true})
  }
  console.info('[B130H link] mercadolivre candidate experimental='+!mlCommercial);return reply({ok:true,candidate,experimental:!mlCommercial})
 }
 // Do not allow a pilot candidate to enter the standard save path by pasting it.
 if((mlPilot||process.env.NODE_ENV==='production')&&(a.op==='own'||a.op==='publish')&&mlExperimental(a.url))return fail('experimental_link',400)
 if(a.op==='ml_attach_destination'){
  if(!mlPilot||!validId(a.id)||typeof a.source!=='string'||a.rights!==true)return fail('denied',403)
  const proof=verifyOfferPreview(a.offerProof,user.id,a.source),destination=proof&&capturedMlProduct(proof.destination)
  if(!proof||!destination||!proof.title||!proof.image||!hasOfferPrice(proof))return fail('incomplete_offer',400)
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return fail('unavailable',503)
  const c=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
  const gate=await c.rpc('mp102_shared_item',{p_actor:user.id,p_id:a.id,p_admin:admin}),item=Array.isArray(gate.data?.items)?gate.data.items[0]:null
  if(gate.error||gate.data?.ok!==true||gate.data.version!==90||gate.data.preview_version!==94||gate.data.shared_version!==101||!item||item.id!==a.id||item.source!==a.source||item.market!=='mercadolivre'||!Number.isFinite(Date.parse(item.expires))||Date.parse(item.expires)<=Date.now())return fail('denied',403)
  if(item.title!==proof.title||item.image!==proof.image)return fail('ml_identity_changed',422)
  const saved=await c.rpc('mp106j_attach_destination',{p_id:a.id,p_source:item.source,p_destination:destination});if(saved.error||saved.data?.ok!==true)return fail('commercial_unavailable',503)
  return reply({ok:true,mlProduct:destination})
 }
 if(typeof a.op==='string'&&['collection_meta','collection_list','collection_set','collection_create','collection_delete','collection_empty_folder','collection_clear_day'].includes(a.op)){
  const op=a.op.slice('collection_'.length);const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return fail('unavailable',503)
  let data:Record<string,unknown>={};
  if(op==='set'){if(!validId(a.id)||typeof a.saved!=='boolean'||(a.folderId!=null&&!validId(a.folderId))||(!a.saved&&a.folderId!=null)||(a.keepFolder===true&&a.folderId!=null)||(a.keepSaved===true&&(a.keepFolder===true||a.saved!==true)))return fail('invalid',400);data={id:a.id,saved:a.saved,folderId:a.folderId??null,keepFolder:a.keepFolder===true,keepSaved:a.keepSaved===true}}
  if(op==='create'){if(typeof a.name!=='string'||!a.name.trim()||a.name.trim().length>60||/[\u0000-\u001f\u007f]/.test(a.name))return fail('invalid',400);data={name:a.name.trim()}}
  if(op==='delete'||op==='empty_folder'){if(!validId(a.folderId))return fail('invalid',400);data={folderId:a.folderId}}
  if(op==='clear_day'){if(typeof a.from!=='string'||typeof a.to!=='string'||a.from.length>30||a.to.length>30)return fail('invalid',400);const lo=Date.parse(a.from),hi=Date.parse(a.to);if(!Number.isFinite(lo)||!Number.isFinite(hi)||hi-lo<23*3600000||hi-lo>25*3600000)return fail('invalid',400);data={from:new Date(lo).toISOString(),to:new Date(hi).toISOString()}}
  if(op==='list'){if(typeof a.q!=='string'||a.q.length>80||/[\u0000-\u001f\u007f]/.test(a.q)||!groupCategories.some(c=>c===a.category)||(a.market!=='all'&&!sharedShop(a.market))||typeof a.offset!=='number'||!Number.isInteger(a.offset)||a.offset<0||a.offset>5000||(a.folderId!=null&&!validId(a.folderId)))return fail('invalid',400);data={q:a.q,category:a.category,market:a.market,offset:a.offset,folderId:a.folderId??null};if(a.savedFrom!==undefined||a.savedTo!==undefined){if(a.folderId!=null||typeof a.savedFrom!=='string'||typeof a.savedTo!=='string'||a.savedFrom.length>30||a.savedTo.length>30)return fail('invalid',400);const lo=Date.parse(a.savedFrom),hi=Date.parse(a.savedTo);if(!Number.isFinite(lo)||!Number.isFinite(hi)||hi-lo<23*3600000||hi-lo>25*3600000)return fail('invalid',400);data.savedFrom=new Date(lo).toISOString();data.savedTo=new Date(hi).toISOString()}}
  const c=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});const {data:r,error}=await c.rpc('mp105_collection',{p_actor:user.id,p_op:op,p_data:data,p_admin:admin});
  if(error||!r)return fail('unavailable',503);if(r.ok!==true)return fail(r.code||'denied',r.code==='limit'?429:r.code==='invalid'?400:403);if(data.savedFrom!==undefined&&r.collection_date_filter!==true)return fail('unavailable',503);
  const filterImage=(p:Record<string,unknown>)=>{if(typeof p.image==='string'&&(typeof p.source!=='string'||!((groupCanPreview(p.source)&&approvedImage(p.image,p.source,true))||offerImageAllowed(p.image,p.source)||localOfferImage(p.image))))return {...p,image:null};return p}
  if(Array.isArray(r.items)){
   // B130I: keep the personal ordering field even if commercial enrichment rebuilds an item.
   const savedDates=new Map<string,string>();if(a.op==='collection_list')for(const x of r.items){if(typeof x?.id==='string'&&typeof x.collectionSavedAt==='string'&&Number.isFinite(Date.parse(x.collectionSavedAt)))savedDates.set(x.id,x.collectionSavedAt)}
   const recent=new Map<string,string>();if(a.op==='collection_list')for(const x of r.items){if(typeof x?.id==='string'&&typeof x.collectionRecentAt==='string'&&Number.isFinite(Date.parse(x.collectionRecentAt)))recent.set(x.id,x.collectionRecentAt)}
   r.items=await enrichRangePromotions(c,await enrichCommercialMeta(c,r.items.map(filterImage)));if(a.op==='collection_list'&&a.productIndicators===true)r.items=await enrichProductIndicators(c,r.items);
   if(a.op==='collection_list'){r.items=r.items.map((x:Record<string,unknown>)=>typeof x.id==='string'&&recent.has(x.id)?{...x,collectionRecentAt:recent.get(x.id)}:x);r.items=r.items.map((x:Record<string,unknown>)=>typeof x.id==='string'&&savedDates.has(x.id)?{...x,collectionSavedAt:savedDates.get(x.id)}:x);if(r.items.length)console.info('[B130I recentes] SQL='+ (recent.size===r.items.length?'confirmado':'campo_ausente')+' itens='+r.items.length);}
  }if(a.op==='collection_list'&&a.commissionPanel===true){r.commissionQuotes=await privateCommissionQuotes(c,user.id,r.items);if(!admin&&referenceEnabled()){r.commissionQuotes={...await readReferences(c,r.items),...r.commissionQuotes};}if(commissionPilot){r.commissionPilot=true;r.commissionQuotes={...r.commissionQuotes,...pilotQuotes(user.id,r.items)};}}r.shopeePilot=shopeePilot;r.shopeeCommercial=shopeeCommercial;r.mlPilot=mlPilot;r.mlCommercial=mlCommercial;r.productionCapture=productionCapture;if(a.op==='collection_list'){r.extensionCapture=extensionCapture;r.proAddAllowed=admin&&planPro;r.b1364Interest=autoReferenceEnabled();noteOffers(c,user.id,admin,'listed',r.items);}
  if(op==='set'&&a.saved===true)noteOffers(c,user.id,admin,'favorite',[a.id]);
  return reply(r)
 }
 let payload:Record<string,unknown>
 let observedIndicators:ProductIndicators|null=null
 let commercialDestination:string|null=null,commercialCoupon:number|null=null,rangePromo:RangePromo|null=null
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
   if(!await confirmPersonalLink(c,user.id,admin,a.id,item.source,item.market,candidate,a.coupon))return fail('link_not_persisted',503)
   noteOffers(c,user.id,admin,'link',[a.id]);return reply({ok:true,url:candidate,persisted:true})
  }
  console.info('[B130H link] shopee candidate experimental='+!shopeeCommercial);return reply({ok:true,candidate,experimental:!shopeeCommercial})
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
   const value=browserOfferPreview(source,a);previewLog(value?'browser_ready':'browser_not_allowed_or_empty',value);if(process.env.MP3_B92_PREVIEW_DIAGNOSTIC==='true'){console.info('[mp94 preview detail]',JSON.stringify(browserPreviewDiagnostic(a,value)));console.info('[B110B1 indicadores]',JSON.stringify({market:groupMarket(source),rating:value?.indicators?.rating!==undefined,reviews:value?.indicators?.reviews!==undefined,sold:value?.indicators?.sold!==undefined}))}
   return reply({ok:true,stage:value?'ready':'not_allowed',...(value?{title:value.title,price:value.price,price_min:value.price_min??null,price_max:value.price_max??null,image:value.image,terms:value.terms??null,indicators:value.indicators??null,proof:signOfferPreview(user.id,value)}:{})})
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
  observedIndicators=proof.indicators??null;
  payload={source:proof.source,market:groupMarket(proof.source),title:proof.title,category:groupCategory(proof.title),price:proof.price,price_min:proof.price_min??null,price_max:proof.price_max??null,image:proof.image};
  if(payload.market==='shopee')payload.product_destination=canonicalShopee(proof.destination);
  if(payload.market==='mercadolivre')commercialDestination=capturedMlProduct(proof.destination);
  if(a.useCouponPrice===true&&(payload.market==='shopee'||payload.market==='tiktok'&&process.env.MP3_B107_TIKTOK==='true'))commercialCoupon=proof.terms?.couponPrice??null;
  if(a.useRangePromo===true&&(payload.market==='shopee'||payload.market==='tiktok'&&process.env.MP3_B107_TIKTOK==='true')){rangePromo=proof.terms?.rangePromo??null;if(!rangePromo)return fail('invalid_offer',400)}
  if(a.promotion!==undefined){const p=a.promotion as Record<string,unknown>|null;const old=p&&p.confirmed===true?confirmedPrevious(proof,p.current,p.previous):null;if(old===null||payload.market==='tiktok'&&ttPilot&&proof.terms?.previous!==old)return fail('invalid_offer',400);payload.previous=old;}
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
 else if(a.op==='own'){if(!validId(a.id)||typeof a.url!=='string'||typeof a.source!=='string'||!isShop(groupMarket(a.source))||!shopOwn(a.source,a.url,a.source===a.url)||typeof a.coupon!=='string'||a.coupon&&!cleanCoupon(a.coupon)||a.confirmed!==true)return fail('invalid',400);payload={id:a.id,source:a.source,url:a.url,market:groupMarket(a.url),coupon:a.coupon||null,confirmed:true,...(groupMarket(a.source)==='tiktok'&&a.linkOnly===true?{linkOnly:true}:{})}}
 else return fail('invalid',400)
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return fail('unavailable',503)
 const c=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
 if(a.op==='own'&&payload.market==='mercadolivre'&&typeof payload.source==='string'&&typeof payload.id==='string'){const meta=await offerCommercialMeta(c,payload.id,payload.source);if(meta?.destination&&payload.url===meta.destination)return fail('invalid_link',400)}
 // B136: explicit new scopes NEVER fall through to a legacy/public RPC.
 if(a.op==='contribute'&&contributionScope&&contributionScope!=='legacy'){
  const {data:result,error}=await c.rpc('mp136_mentor_contribute',{p_actor:user.id,p_scope:contributionScope,p_community:contributionScope==='community'?a.communityId:null,p_data:payload,p_ml_destination:commercialDestination,p_coupon_price:commercialCoupon,p_range:rangePromo});
  if(error||!result)return fail('unavailable',503);
  if(result.ok!==true){const code=typeof result.code==='string'&&['denied','limit','invalid','already_shared','community_failed'].includes(result.code)?result.code:'unavailable';return fail(code,code==='limit'?429:code==='invalid'?400:code==='already_shared'?409:code==='unavailable'?503:403)}
  if(result.scope!==contributionScope||!validId(result.id)||contributionScope==='community'&&result.community_id!==String(a.communityId).toLowerCase())return fail('unavailable',503)
  // Only a newly authorized GENERAL contribution may populate general indicators.
  if(contributionScope==='shared'&&observedIndicators&&typeof payload.source==='string')await saveProductIndicators(c,payload.source,observedIndicators);
  if(contributionScope==='shared')noteOffers(c,user.id,admin,'added',[result.id]);
  return reply({ok:true,id:result.id,scope:result.scope});
 }
 // B110B1: refresh indicators for the same active offer rather than create another card.
 if(a.op==='contribute'&&a.communityId===undefined&&observedIndicators&&await refreshMatchingIndicators(c,user.id,admin,payload,observedIndicators,commercialCoupon,rangePromo))return reply({ok:true,metricsUpdated:true});
 // B114D: only the explicit Discover request selects the new permission-scoped RPC.
 const discover=a.op==='list'&&payload.favorites!==true&&a.discoverSort!==undefined;
 // B136.4C: internal signals only; stale clients requesting removed sorts fall back to the existing Recent list.
 const discoverSort=interestSort(a.discoverSort)?'recent':a.discoverSort;
 if(discover&&(typeof discoverSort!=='string'||(!['recent','discount','rating','sold','history','daily','budget'].includes(discoverSort))||!['all','shopee','mercadolivre'].includes(String(payload.market))))return fail('invalid',400);
 const promotional=a.op==='contribute'&&payload.previous!=null;
 const commercial=a.op==='contribute'&&(commercialDestination!==null||commercialCoupon!==null||promotional);
 const {data:r,error}=discover?await c.rpc(discoverSort==='daily'||discoverSort==='budget'?'mp115_discover_picks':'mp114d_discover',{p_actor:user.id,p_data:payload,p_admin:admin,p_sort:discoverSort}):a.op==='contribute'&&payload.market==='tiktok'&&process.env.MP3_B107_TIKTOK==='true'&&(rangePromo||commercial)?await c.rpc('mp107_tiktok_contribute',{p_actor:user.id,p_data:payload,p_admin:admin,p_community:a.communityId??null,p_coupon:commercialCoupon,p_range:rangePromo}):rangePromo?await c.rpc('mp106l_contribute_range',{p_actor:user.id,p_data:payload,p_admin:admin,p_community:a.communityId??null,p_range:rangePromo}):commercial?await c.rpc('mp106j_contribute',{p_actor:user.id,p_data:payload,p_admin:admin,p_community:a.communityId??null,p_destination:commercialDestination,p_coupon_price:commercialCoupon}):promotional?await c.rpc('mp106e_contribute_price',{p_actor:user.id,p_data:payload,p_admin:admin,p_community:a.communityId??null}):a.op==='contribute'&&payload.market==='shopee'?await c.rpc('mp103c_contribute',{p_actor:user.id,p_data:payload,p_admin:admin,p_community:a.communityId??null}):a.op==='contribute'&&a.communityId!==undefined?await c.rpc('mp102_contribute_community',{p_actor:user.id,p_data:payload,p_admin:admin,p_community:a.communityId}):a.op==='shared_item'?await c.rpc('mp102_shared_item',{p_actor:user.id,p_id:payload.id,p_admin:admin}):await c.rpc(a.op==='list'||a.op==='contribute'?'mp101_shared_command':'mp88_group_command',{p_actor:user.id,p_op:a.op==='publish'?'publish94':a.op==='enrich'?'enrich94':a.op,p_data:payload,p_admin:admin});if(error||!r)return fail(rangePromo?'promo_unavailable':commercial?'commercial_unavailable':promotional?'promo_unavailable':'unavailable',503);if(!r.ok){if(a.op==='contribute'&&r.code==='already_shared'&&a.communityId===undefined&&observedIndicators&&typeof payload.source==='string'){const existing=await existingOffer(c,user.id,payload.source,admin).catch(()=>null);if(existing&&await saveProductIndicators(c,payload.source,observedIndicators))return reply({ok:true,metricsUpdated:true});}if(a.op==='publish'&&r.code==='invalid'){console.warn('[mp91] publish rejected by RPC; verify price constraint and source ownership');return fail('db_rejected_offer',400)}return fail(r.code,r.code==='limit'?429:r.code==='invalid'?400:403)};// B110B: optional metadata only after successful authorized contribution. Failure must not undo the offer.
 if(a.op==='contribute'&&observedIndicators&&typeof payload.source==='string')await saveProductIndicators(c,payload.source,observedIndicators);
 // Existing images remain subject to the current authorization policy on every read.
 const filterImage=(p:Record<string,unknown>)=>{if(typeof p.image==='string'&&(typeof p.source!=='string'||!((groupCanPreview(p.source)&&approvedImage(p.image,p.source,true))||offerImageAllowed(p.image,p.source)||localOfferImage(p.image))))return {...p,image:null};return p}
 if(r.handoff)r.handoff=filterImage(r.handoff);if(Array.isArray(r.items))r.items=await enrichRangePromotions(c,await enrichCommercialMeta(c,r.items.map(filterImage)))
 if(a.op==='list'&&a.productIndicators===true&&Array.isArray(r.items))r.items=await enrichProductIndicators(c,r.items);
 if((a.op==='list'||a.op==='shared_item')&&a.commissionPanel===true){r.commissionQuotes=await privateCommissionQuotes(c,user.id,r.items);if((!admin||a.op==='list'&&a.smartSelection===true&&process.env.NEXT_PUBLIC_MP3_B131_SMART_SELECTION!=='false')&&referenceEnabled()){r.commissionQuotes={...await readReferences(c,r.items),...r.commissionQuotes};}if(commissionPilot){r.commissionPilot=true;r.commissionQuotes={...r.commissionQuotes,...pilotQuotes(user.id,r.items)};}}
 if(r.post){r.post=filterImage(r.post);const source=r.post.source
  // Compatibility with B91 clients: the legacy gallery preview is still direct-only.
  // B92 uses its separate, bounded offer preview operation.
  r.previewAllowed=(a.op==='publish'||admin&&a.op==='post')&&r.version===90&&r.preview_version===94&&typeof source==='string'&&groupCanPreview(source)&&(approvedFields(source)||remotePublicationAllowed(source))
 }
 if(a.op==='own'&&(payload.market==='shopee'||payload.market==='mercadolivre')){if(!await confirmPersonalLink(c,user.id,admin,payload.id,payload.source,payload.market,payload.url,payload.coupon))return fail('link_not_persisted',503);r.url=payload.url;r.persisted=true}
 if(a.op==='own')noteOffers(c,user.id,admin,'link',[payload.id]);
 if(a.op==='contribute'&&a.communityId===undefined&&r.post?.id)noteOffers(c,user.id,admin,'added',[r.post.id]);
 if(a.op==='list'||a.op==='shared_item'){
  r.b1364Interest=autoReferenceEnabled();
  noteOffers(c,user.id,admin,a.op==='shared_item'?'consult':a.smartSelection===true||a.discoverSort==='daily'?'smart':'listed',r.items);
  r.shopeePilot=shopeePilot;r.shopeeCommercial=shopeeCommercial;r.mlPilot=mlPilot;r.mlCommercial=mlCommercial;r.productionCapture=productionCapture;r.extensionCapture=extensionCapture;r.proAddAllowed=admin&&planPro||scopedCapture;r.scopedCapture=scopedCapture}
 return reply(r)
 }catch(e){return fail(e instanceof Error&&e.message==='schema100'?'schema100':'unavailable',503)}finally{release()}
}
