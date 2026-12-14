import 'server-only'
import {createHmac,timingSafeEqual} from 'node:crypto'
import {criarFetchSeguro} from '../seguranca/fetch-seguro'
import {validarUrlExterna,type ResultadoUrl} from '../seguranca/url-externa'
import {groupMarket,groupCanPreview,groupTitle,groupPreviewPrice} from './b88-group'
import {inspectProductUrl} from './commerce-url'
import {isShop} from './b90-shops'
import {extraProduct} from './b101-market'
import {approvedPage,approvedFields,approvedImage,remotePublicationAllowed} from './universal-policy'
import {parseProductPreview} from './universal-preview'
import {parseOfferPrice,validOfferPrice,hasOfferPrice,type OfferPrice} from './b94-offer-price'
import {productIndicators,type ProductIndicators} from './b110b-indicators'
import {commercialTerms,type CommercialTerms} from './b106j-commercial'

// This is an offer-only preview, not the import/gallery endpoint. No credentials or external APIs.
const shortHosts:Record<string,readonly string[]>={
 's.shopee.com.br':['shopee.com.br','www.shopee.com.br'],
 'shp.ee':['shopee.com.br','www.shopee.com.br'],
 'meli.la':['produto.mercadolivre.com.br','www.mercadolivre.com.br','mercadolivre.com.br'],
 'vm.tiktok.com':['shop.tiktok.com','www.tiktok.com','www.tiktokshop.com','tiktokshop.com'],
 'vt.tiktok.com':['shop.tiktok.com','www.tiktok.com','www.tiktokshop.com','tiktokshop.com'],
}
const allowedShort=()=>new Set((process.env.MP3_B92_SHORT_PREVIEW_HOSTS||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean))
const tracking=/^(utm_[a-z_]+|sp_atk|xptdk|gclid|fbclid|affiliate_id|af_id|sub_id|subid|uls_trackid|share_channel|share_from|smtt|matt_[a-z_]+)$/i
const deny:ResultadoUrl={ok:false,motivo:'host'}
function direct(raw:string){
 try{const u=new URL(raw);if(!isShop(groupMarket(raw)))return null;const ttNavigation=groupMarket(raw)==='tiktok'&&extraProduct(u.origin+u.pathname)?.market==='tiktok';const unsafe=[...u.searchParams.entries()].some(([k,v])=>!tracking.test(k)&&!(ttNavigation&&/^(source|enter_method|first_entrance|first_entrance_position|first_entrance_tt_scene|btm_pre|btm_pre_show_id|btm_transfer_id|btm_ppre)$/i.test(k)&&/^[a-z0-9_.-]{1,256}$/i.test(v)));u.search='';u.hash='';const p=u.href;
 return (groupCanPreview(p)||!!extraProduct(p))&&approvedPage(p)?{url:p,unsafe}:null}catch{return null}
}
// The short host has its own explicit pilot allowlist. Direct page/media/data policy remains mandatory.
function shortPolicySources(source:string){
 try{const u=new URL(source);if(!isShop(groupMarket(source))||!(allowedShort().has(u.hostname)||process.env.MP3_B107_TIKTOK==='true'&&['vm.tiktok.com','vt.tiktok.com'].includes(u.hostname))||u.search||u.hash||!/^\/[A-Za-z0-9_-]{3,80}\/?$/.test(u.pathname))return [];
 return (shortHosts[u.hostname]||[]).map(h=>'https://'+h+'/__mp92_policy__').filter(approvedPage)
 }catch{return []}
}
// B106C: social offer source only for browser contribution, not server-side navigation.
function mlSocialPolicy(source:string){try{const u=new URL(source);return process.env.MP3_B106B_ML_SHORT_AUTHORIZED==='true'&&allowedShort().has('meli.la')&&groupMarket(source)==='mercadolivre'&&u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&['mercadolivre.com.br','www.mercadolivre.com.br'].includes(u.hostname)&&/^\/social\/[A-Za-z0-9_.-]{1,100}\/?$/.test(u.pathname)&&!!u.searchParams.get('ref')&&[...u.searchParams.keys()].every(k=>/^(matt_[a-z0-9_]+|utm_[a-z0-9_]+|forceInApp|ref)$/i.test(k))&&approvedPage(source)?source:null}catch{return null}}
function browserPolicySources(source:string){const social=mlSocialPolicy(source);return social?(shortHosts['meli.la']||[]).map(h=>'https://'+h+'/__mp92_policy__').filter(approvedPage):shortPolicySources(source)}
export function offerPreviewEligible(source:string){const d=direct(source);return (d?[d.url]:browserPolicySources(source)).some(p=>approvedFields(p)||remotePublicationAllowed(p))}
export function offerImageAllowed(image:string,source:string){
 const d=direct(source);if(d)return approvedImage(image,d.url,true)
 return browserPolicySources(source).some(p=>approvedImage(image,p,true))
}
function fieldsAllowed(source:string,destination:string){const d=direct(destination);return !!d&&groupMarket(source)===groupMarket(d.url)&&approvedFields(d.url)&&(!!direct(source)&&approvedFields(direct(source)!.url)||browserPolicySources(source).some(p=>approvedFields(p)))}
function imageAllowed(source:string,destination:string,image:string){const d=direct(destination);return !!d&&groupMarket(source)===groupMarket(d.url)&&remotePublicationAllowed(d.url)&&approvedImage(image,d.url,true)&&offerImageAllowed(image,source)}
export function offerPreviewRequest(source:string){
 const first=direct(source),policies=shortPolicySources(source),market=groupMarket(source);if(!market||!offerPreviewEligible(source)||!first&&!policies.length)return null
 const hosts=new Set(policies.map(s=>new URL(s).hostname)),initial=first?.url||source;let identity=first?.url||'',priceSafe=!first?.unsafe;
 const validate=(raw:string):ResultadoUrl=>{
  const r=validarUrlExterna(raw);if(!r.ok)return r
  if(r.ehIp||r.url.protocol!=='https:'||r.url.port||r.url.hash||groupMarket(raw)!==market)return deny
  // Only the exact original short code can be requested; no arbitrary short-link chains.
  if(!first&&!identity&&raw===source)return r
  const d=direct(raw);if(!d||!first&&!hosts.has(new URL(d.url).hostname))return deny
  if(identity){const a=inspectProductUrl(identity),b=inspectProductUrl(d.url);if(identity!==d.url&&(!a?.externalId||a.externalId!==b?.externalId||a.market!==b.market))return deny}
  else identity=d.url
  if(d.unsafe)priceSafe=false
  return {...r,url:new URL(d.url),hostname:new URL(d.url).hostname}
 }
 return {url:initial,validate,priceSafe:()=>priceSafe,identity:()=>identity,short:!first,hosts}
}
function meta(html:string,key:string){for(const m of html.matchAll(/<meta\b[^>]{0,4000}>/gi)){const a=new Map([...m[0].matchAll(/\b([\w:-]+)\s*=\s*(["'])(.*?)\2/g)].map(x=>[x[1].toLowerCase(),x[3]]));if((a.get('property')||a.get('name'))?.toLowerCase()===key)return (a.get('content')||'').replace(/&amp;/g,'&')}return ''}
function productTitle(v:unknown){const t=groupTitle(v);return !t||/^(?:shopee(?: brasil)?|mercado livre|magazine luiza|magalu|tiktok(?: shop)?|oferta|produto|access denied|just a moment|captcha|verifica[cç][aã]o)(?:\s*[·|–-]\s*(?:brasil|compras online|oferta|shopee))?$/i.test(t)||/^(?:fa[cç]a login|sign in|log in|p[aá]gina n[aã]o encontrada|acesso negado|verifique se|verify you are)/i.test(t)?'':t}
export type OfferPreview={source:string;destination:string;title:string;image:string|null;terms?:CommercialTerms;indicators?:ProductIndicators|null}&OfferPrice
type Fetcher=ReturnType<typeof criarFetchSeguro>
export async function fetchOfferPreview(source:string,makeFetch:(options:Parameters<typeof criarFetchSeguro>[0])=>Fetcher=criarFetchSeguro):Promise<OfferPreview|null>{
 const request=offerPreviewRequest(source);if(!request)return null
 const safe=makeFetch({validarUrl:request.validate});const res=await safe(request.url,{timeoutMs:6500,maxBytes:3*1024*1024,maxRedirecionamentos:3,headers:{'User-Agent':'MiniPagePreview/1.0','Accept':'text/html,application/xhtml+xml','Accept-Language':'pt-BR,pt;q=0.9'}});if(!res.ok)return null
 const html=await res.text();let destination=direct(res.urlFinal)?.url||'';
 // A short-link HTML preview is accepted only if its OG URL identifies an approved product of the same shop.
 if(!destination&&request.short&&res.urlFinal===source){const candidate=meta(html,'og:url'),d=direct(candidate);if(d&&groupMarket(candidate)===groupMarket(source)&&request.hosts.has(new URL(d.url).hostname)){destination=d.url;if(d.unsafe)return null}}
 if(!destination||groupMarket(destination)!==groupMarket(source))return null
 if(request.identity()&&request.identity()!==destination){const a=inspectProductUrl(request.identity()),b=inspectProductUrl(destination);if(!a?.externalId||a.externalId!==b?.externalId)return null}
 const identity=inspectProductUrl(destination)?.externalId||null,parsed=parseProductPreview(html,groupMarket(source)==='shopee'?identity:null)
 const canFields=fieldsAllowed(source,destination),rawTitle=productTitle(parsed.title),title=canFields?rawTitle:''
 // No ambiguous variant/range, no guessed price, no generic page or challenge price.
 const price=title&&request.priceSafe()?groupPreviewPrice(parsed.price):null
 const image=rawTitle?parsed.images.map(x=>{try{return new URL(x,destination).href}catch{return ''}}).find(x=>imageAllowed(source,destination,x))||null:null
 return title||price!==null||image?{source,destination,title,price,image}:null
}
// The proof binds one authorized preview to this actor and exact original affiliate link.
function sign(data:string){const key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!key)throw Error('unavailable');return createHmac('sha256',key).update('mp92-offer:'+data).digest()}
export function signOfferPreview(actor:string,p:OfferPreview){const data=Buffer.from(JSON.stringify({actor,...p,exp:Date.now()+10*60000})).toString('base64url');return data+'.'+sign(data).toString('base64url')}
export function verifyOfferPreview(token:unknown,actor:string,source:string):OfferPreview|null{try{
 if(typeof token!=='string'||token.length>12000)return null;const [data,mac,...rest]=token.split('.');if(rest.length||!data||!mac)return null;const wanted=sign(data),given=Buffer.from(mac,'base64url');if(wanted.length!==given.length||!timingSafeEqual(wanted,given))return null
 const p=JSON.parse(Buffer.from(data,'base64url').toString());if(p.actor!==actor||p.source!==source||p.exp<=Date.now()||!offerPreviewEligible(source)||!direct(p.destination)||groupMarket(source)!==groupMarket(p.destination))return null
 const title=fieldsAllowed(source,p.destination)?productTitle(p.title):'',price=title?validOfferPrice({price:typeof p.price==='number'?p.price:null,price_min:typeof p.price_min==='number'?p.price_min:null,price_max:typeof p.price_max==='number'?p.price_max:null})||{price:null}:{price:null},image=typeof p.image==='string'&&imageAllowed(source,p.destination,p.image)?p.image:null
 return title||hasOfferPrice(price)||image?{source,destination:p.destination,title,...price,image,indicators:title?productIndicators(p.indicators):null,terms:commercialTerms(price,{current:price.price,...(p.terms&&typeof p.terms==='object'?p.terms:{})})}:null
 }catch{return null}}

// B93: data contributed from the user's open listing. This is not a proof of marketplace truth or attribution.
export function browserOfferPreview(source:string,input:Record<string,unknown>):OfferPreview|null {
 const market=groupMarket(source)
 if(market==='mercadolivre'||market==='tiktok'){
  if(!offerPreviewEligible(source)||typeof input.destination!=='string'||groupMarket(input.destination)!==market)return null
  const d=direct(input.destination),first=direct(source),target=d&&extraProduct(d.url);if(!d||!target||d.unsafe||first?.unsafe)return null
  const original=first&&extraProduct(first.url);if(first&&(!original||original.market!==target.market||original.id!==target.id))return null
  if(!first&&!browserPolicySources(source).some(p=>new URL(p).hostname===new URL(d.url).hostname))return null
  const title=fieldsAllowed(source,d.url)?productTitle(input.title):'',price=title?parseOfferPrice(input.price):{price:null},image=title&&typeof input.image==='string'&&imageAllowed(source,d.url,input.image)?input.image:null
  return title||hasOfferPrice(price)||image?{source,destination:d.url,title,...price,image,indicators:title?productIndicators(input.indicators):null,...((market==='mercadolivre'||market==='tiktok'&&process.env.MP3_B107_TIKTOK==='true')?{terms:commercialTerms(price,input.terms)}:{})}:null;
 }
 if(groupMarket(source)!=='shopee'||!offerPreviewEligible(source)||typeof input.destination!=='string'||groupMarket(input.destination)!=='shopee')return null;
 const d=direct(input.destination),first=direct(source);if(!d||!inspectProductUrl(d.url)?.externalId)return null;
 if(!first&&!shortPolicySources(source).some(p=>new URL(p).hostname===new URL(d.url).hostname))return null;
 if(first&&inspectProductUrl(first.url)?.externalId!==inspectProductUrl(d.url)?.externalId)return null;
 const capturedTitle=productTitle(input.title),title=fieldsAllowed(source,d.url)?capturedTitle:'';
 const price=title?parseOfferPrice(input.price):{price:null};
 const image=capturedTitle&&typeof input.image==='string'&&imageAllowed(source,d.url,input.image)?input.image:null;
 return title||hasOfferPrice(price)||image?{source,destination:d.url,title,...price,image,indicators:title?productIndicators(input.indicators):null,terms:commercialTerms(price,input.terms)}:null;
}

export function browserPreviewDiagnostic(input:Record<string,unknown>,accepted:OfferPreview|null){
 const p=parseOfferPrice(input.price);let imageHost='';try{if(typeof input.image==='string')imageHost=new URL(input.image).hostname.toLowerCase().slice(0,120)}catch{}
 return {priceKind:p.price!==null?'exact':p.price_min!=null?'range':typeof input.price==='string'&&input.price?'invalid_or_unsupported':'missing',priceAccepted:!!accepted&&hasOfferPrice(accepted),imageHost,imageAccepted:!!accepted?.image};
}
