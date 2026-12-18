import 'server-only'
import {createHash} from 'node:crypto'
import type {SupabaseClient} from '@supabase/supabase-js'
import {productIndicators,type ProductIndicators} from './b110b-indicators'
import {sharedShop} from './b101-market'
import {groupMarket,groupProductKey} from './b88-group'
import {enrichCommercialMeta,enrichRangePromotions} from './b106j-meta-server'
import type {RangePromo} from './b106j-commercial'
// B110B1: same direct listing/product, known tracking only; never resolve or rewrite a personal link.
export function indicatorIdentity(source:string){
 const market=groupMarket(source);if(!sharedShop(market))return null
 try{const u=new URL(source),path=u.pathname,tracking=/^(utm_[a-z_]+|sp_atk|xptdk|gclid|fbclid|affiliate_id|af_id|sub_id|subid|uls_trackid|share_channel|share_from|smtt|matt_[a-z_]+)$/i;
 if([...u.searchParams].some(([k,v])=>!tracking.test(k)&&!(market==='tiktok'&&/^(source|enter_method|first_entrance|first_entrance_position|first_entrance_tt_scene|btm_pre|btm_pre_show_id|btm_transfer_id|btm_ppre)$/i.test(k)&&/^[a-z0-9_.-]{1,256}$/i.test(v))))return null
 if(market==='mercadolivre'){const listing=path.match(/^\/(MLB-?\d+)(?:-[^/]+)?\/?$/i);return listing?'mercadolivre:listing:'+listing[1].replace('-','').toUpperCase():null}
 if(market==='tiktok'&&!/^\/br\/pdp\/(?:[^/]+\/)?\d{5,30}\/?$/.test(path))return null
 return groupProductKey(source)
 }catch{return null}
}
const hash=(value:string)=>createHash('sha256').update(value).digest('hex')
const exactKey=(source:string)=>hash('mp110b:'+source)
const key=(source:string)=>{const id=indicatorIdentity(source);return id?hash('mp110b1:identity:'+id):exactKey(source)}
// Separate snapshot in the existing indicator table, so API sales never overwrite browser rating/review data.
const officialSalesKey=(source:string)=>hash('mp131f4:shopee-api:'+key(source))
const officialSalesAllowed=()=>process.env.MP3_B130Z9_REFERENCE_AUTHORIZED==='true'
const officialSalesTTL=24*60*60*1000
export async function saveShopeeOfficialSales(c:SupabaseClient,actor:string,source:string,sales:unknown,observedAt:string){
 if(!officialSalesAllowed()||!process.env.MP3_B87B_ADMIN_ID||actor!==process.env.MP3_B87B_ADMIN_ID||typeof source!=='string'||groupMarket(source)!=='shopee'||typeof sales!=='number'||!Number.isSafeInteger(sales)||sales<0||sales>1_000_000_000)return false;
 const time=Date.parse(observedAt),now=Date.now();if(!Number.isFinite(time)||time>now||now-time>=officialSalesTTL)return false;
 try{const r=await c.from('mp110b_product_indicators').upsert({source_hash:officialSalesKey(source),indicators:{sold:sales,soldKind:'exact'},observed_at:new Date(time).toISOString()},{onConflict:'source_hash'}).abortSignal(AbortSignal.timeout(1500));return !r.error}catch{return false}
}
// Do not suppress a distinct price/discount or community contribution. Only match authorized existing active rows.
export function sameIndicatorOffer(item:any,payload:Record<string,unknown>){
 if(!item||typeof item.source!=='string'||typeof payload.source!=='string'||item.market!==payload.market||!Number.isFinite(Date.parse(item.expires))||Date.parse(item.expires)<=Date.now())return false
 const identity=indicatorIdentity(payload.source);if(item.source!==payload.source&&(!identity||indicatorIdentity(item.source)!==identity))return false
 return ['price','price_min','price_max','previous'].every(k=>(item[k]??null)===(payload[k]??null))
}
export async function refreshMatchingIndicators(c:SupabaseClient,actor:string,admin:boolean,payload:Record<string,unknown>,raw:unknown,couponPrice:number|null,rangePromo:RangePromo|null){
 if(typeof payload.source!=='string'||typeof payload.title!=='string'||!productIndicators(raw))return false
 try{const q=payload.title.slice(0,48).trim();if(!q)return false;const r=await c.rpc('mp101_shared_command',{p_actor:actor,p_op:'list',p_data:{q,category:'all',offset:0,market:payload.market,favorites:false},p_admin:admin});
 if(r.error||r.data?.ok!==true||r.data.version!==90||r.data.preview_version!==94||r.data.shared_version!==101||!Array.isArray(r.data.items))return false
 const matches=r.data.items.filter((x:unknown)=>sameIndicatorOffer(x,payload));if(!matches.length)return false
 const enriched=await enrichRangePromotions(c,await enrichCommercialMeta(c,matches));if(!Array.isArray(enriched))return false
 const sameRange=(old:unknown)=>{if(!rangePromo)return old==null;if(!old||typeof old!=='object')return false;const v=old as Record<string,unknown>;return (['currentMin','currentMax','previousMin','previousMax','percent'] as const).every(k=>v[k]===rangePromo[k])}
 // Missing commercial metadata must not cause a new promotion to be suppressed.
 const item=enriched.find(x=>(x.couponPrice??null)===couponPrice&&sameRange(x.rangePromo));if(!item)return false
 return await saveProductIndicators(c,item.source,raw)
 }catch{return false}
}
export async function saveProductIndicators(c:SupabaseClient,source:string,raw:unknown){
 const indicators=productIndicators(raw);if(!indicators||!sharedShop(groupMarket(source)))return false
 try{const r=await c.from('mp110b_product_indicators').upsert({source_hash:key(source),indicators,observed_at:new Date().toISOString()},{onConflict:'source_hash'});return !r.error}catch{return false}
}
// Only items already authorized by the existing list/collection RPC. Missing schema/data is harmless.
export async function enrichProductIndicators(c:SupabaseClient,items:unknown){
 if(!Array.isArray(items)||!items.length)return items
 const keys=[...new Set(items.filter(x=>x&&typeof x.source==='string'&&sharedShop(x.market)&&groupMarket(x.source)===x.market).flatMap(x=>[key(x.source),exactKey(x.source),...(officialSalesAllowed()&&x.market==='shopee'?[officialSalesKey(x.source)]:[])]))].slice(0,200)
 if(!keys.length)return items
 try{const r=await c.from('mp110b_product_indicators').select('source_hash,indicators,observed_at').in('source_hash',keys);if(r.error||!r.data)return items
 const map=new Map<string,{indicators:ProductIndicators;indicatorsObservedAt:string}>();for(const row of r.data){const p=productIndicators(row.indicators);if(p&&typeof row.observed_at==='string'&&Number.isFinite(Date.parse(row.observed_at)))map.set(row.source_hash,{indicators:p,indicatorsObservedAt:row.observed_at})}
 return items.map(x=>{const eligible=x&&typeof x.source==='string'&&sharedShop(x.market)&&groupMarket(x.source)===x.market;const p=eligible?(map.get(key(x.source))||map.get(exactKey(x.source))):null;const official=eligible&&officialSalesAllowed()&&x.market==='shopee'?map.get(officialSalesKey(x.source)):null;const observed=official?Date.parse(official.indicatorsObservedAt):NaN,now=Date.now();const base=p?{...x,...p}:x;
   return official&&typeof official.indicators.sold==='number'&&official.indicators.soldKind==='exact'&&observed<=now&&now-observed<officialSalesTTL?{...base,indicators:{...base.indicators,sold:official.indicators.sold,soldKind:'exact'},officialSalesObservedAt:official.indicatorsObservedAt}:base})
 }catch{return items}
}
