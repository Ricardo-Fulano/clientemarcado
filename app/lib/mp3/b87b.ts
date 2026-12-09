import {couponUrl,inferCategory} from './b87cd'
import {collectiveIdentity} from './b80a-identity'
import {canonicalProduct,matchesProduct,type Identity} from './b80bc-link'
export const categories=['all','home','fashion','beauty','tech','baby','sports','pets','other'] as const
export const modes=['recent','offers','commission','coupons'] as const
export type Opportunity={id:string;title:string;identity:Identity;category:string;price:number|null;previous:number|null;commission:number|null;coupon:string|null;verified:string|null;expires:string|null;curated:boolean;extra?:number|null;redeem?:string|null;myRedeem?:string|null;myCoupon?:string|null;myCouponExpires?:string|null;ownUrl?:string|null}
export function cleanCoupon(x:unknown){return typeof x==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(x)?x:null}
export function parseCurated(raw:unknown,hosts:readonly string[],now=Date.now()){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null
 const a=raw as Record<string,unknown>,p=collectiveIdentity(a.url,'BR',hosts)
 const title=typeof a.title==='string'?a.title.trim():'';if(!p||!title||title.length>120||/[\u0000-\u001f\u007f]|https?:\/\/|www\.|@/i.test(title)||!(a.category==='auto'||categories.some(c=>c===a.category&&c!=='all'))||a.rights!==true)return null
 const num=(v:unknown,max:number)=>v===null||v===''||v===undefined?null:typeof v==='number'&&Number.isFinite(v)&&v>0&&v<=max?Math.round(v*100)/100:NaN
 const price=num(a.price,1000000),previous=num(a.previous,1000000),commission=num(a.commission,100),coupon=a.coupon?cleanCoupon(a.coupon):null,extra=num(a.extra,100),redeem=a.redeem?couponUrl(a.redeem,p.market):null
 if([price,previous,commission,extra].some(Number.isNaN)||previous!==null&&(price===null||previous<=price)||a.coupon&&!coupon||a.redeem&&!redeem||redeem&&new URL(redeem).search)return null
 const hours=a.hours;if(typeof hours!=='number'||!Number.isInteger(hours)||hours<1||hours>72)return null
 const identity={marketplace:p.market,country:p.country,external:p.external,host:p.host};if(!canonicalProduct(identity))return null
 return {...identity,title,category:a.category==='auto'?inferCategory(title):a.category,price,previous,commission,extra,coupon,redeem,expires:new Date(now+hours*3600000).toISOString()}
}
export function ownLink(raw:unknown,identity:Identity){return typeof raw==='string'&&matchesProduct(raw,identity)?raw:null}
export function fresh(x:Opportunity,now=Date.now()){return !!x.expires&&Number.isFinite(Date.parse(x.expires))&&Date.parse(x.expires)>now}
export function money(n:number,locale:string){return new Intl.NumberFormat(locale,{style:'currency',currency:'BRL'}).format(n)}
