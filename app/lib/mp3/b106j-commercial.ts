// Commercial metadata is optional. It never replaces the observed base price.
import {mlDestination} from './b106b-mercado-livre'
import type {OfferPrice} from './b94-offer-price'
export type RangePromo={currentMin:number;currentMax:number;previousMin:number;previousMax:number;percent:number}
export type CommercialTerms={previous:number|null;couponPrice:number|null;rangePromo?:RangePromo}
const cents=(n:unknown):number|null=>typeof n==='number'&&Number.isFinite(n)&&n>0&&n<=1000000&&Math.abs(n*100-Math.round(n*100))<1e-6?Math.round(n*100):null
// A range is not a single variant: keep both ranges and the marketplace's displayed percent.
export function rangePromotion(price:OfferPrice,raw:unknown):RangePromo|null{
 if(price.price!=null||!raw||typeof raw!=='object'||Array.isArray(raw))return null
 const v=raw as Record<string,unknown>,lo=cents(price.price_min),hi=cents(price.price_max),a=cents(v.currentMin),b=cents(v.currentMax),c=cents(v.previousMin),d=cents(v.previousMax),percent=v.percent
 if(lo===null||hi===null||lo>=hi||a!==lo||b!==hi||c===null||d===null||c>=d||c<=lo||d<=hi||typeof percent!=='number'||!Number.isInteger(percent)||percent<1||percent>99)return null
 // No assumption that endpoints belong to the same variant. Reject impossible advertised percent.
 const minPossible=Math.max(0,Math.floor((c-hi)*100/c)),maxPossible=Math.ceil((d-lo)*100/d)
 if(percent<minPossible||percent>maxPossible)return null
 return {currentMin:lo/100,currentMax:hi/100,previousMin:c/100,previousMax:d/100,percent}
}
export function commercialTerms(price:OfferPrice,raw:unknown):CommercialTerms{
 const empty={previous:null,couponPrice:null};const current=cents(price.price)
 if(price.price==null&&raw&&typeof raw==='object'&&!Array.isArray(raw)){const range=rangePromotion(price,(raw as Record<string,unknown>).rangePromo);if(range)return {...empty,rangePromo:range}}
 if(current===null||price.price_min!=null||price.price_max!=null||!raw||typeof raw!=='object'||Array.isArray(raw))return empty
 const v=raw as Record<string,unknown>;if(cents(v.current)!==current)return empty
 const old=cents(v.previous),coupon=cents(v.couponPrice)
 if(coupon!==null&&coupon<current)return {previous:null,couponPrice:coupon/100}
 return {previous:old!==null&&old>current?old/100:null,couponPrice:null}
}
// Catalog products are valid addresses for manual generation, NOT individual listings.
export function capturedMlProduct(raw:unknown):string|null{
 if(typeof raw!=='string'||raw.length>2048||/[\s\\<>"'\x00-\x1f\x7f]/.test(raw)||/%(?:0[0-9a-f]|1[0-9a-f]|7f)/i.test(raw))return null
 const listing=mlDestination(raw);if(listing)return listing
 try{const u=new URL(raw);if(u.protocol!=='https:'||u.username||u.password||u.port||u.search||u.hash||!['mercadolivre.com.br','www.mercadolivre.com.br'].includes(u.hostname)||!/^\/(?:[A-Za-z0-9%._~-]+\/)?p\/MLB\d{1,20}\/?$/i.test(u.pathname))return null;return u.href}catch{return null}
}
export function couponPercent(price:number|null,coupon:number|null):number|null{
 const p=cents(price),c=cents(coupon);return p!==null&&c!==null&&c<p?Math.floor((p-c)*100/p):null
}
