import {inspectProductUrl} from '../commerce-url'
export const SHOPEE_ENDPOINT='https://open-api.affiliate.shopee.com.br/graphql'
const maxInt='9223372036854775807'
export function shopeeId(v:unknown):string|null{
 const s=typeof v==='string'?v:typeof v==='number'&&Number.isSafeInteger(v)?String(v):''
 return /^[1-9]\d{0,18}$/.test(s)&&(s.length<19||s<=maxInt)?s:null
}
export function shopeeIdentity(raw:unknown){
 const p=inspectProductUrl(raw);if(!p||!/^https:\/\/(?:www\.)?shopee\.com\.br\//.test(p.url))return null
 const u=new URL(p.url);if(!['shopee.com.br','www.shopee.com.br'].includes(u.hostname)||!p.externalId||!(/^(?:\/product\/\d+\/\d+\/?|\/[^/]+-i\.\d+\.\d+\/?)$/.test(u.pathname)))return null
 const [a,b]=p.externalId.split(':');const shopId=shopeeId(a),itemId=shopeeId(b)
 return shopId&&itemId?{shopId,itemId}:null
}
export const shopeeShort=(raw:string)=>{try{return /^https:\/\/s\.shopee\.com\.br\//.test(raw)&&new URL(raw).hostname==='s.shopee.com.br'&&!new URL(raw).hash&&!!inspectProductUrl(raw)}catch{return false}}
const obj=(x:unknown):Record<string,unknown>=>x&&typeof x==='object'&&!Array.isArray(x)?x as Record<string,unknown>:{}
const clean=(x:unknown,max:number)=>typeof x==='string'?x.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,max):''
const dec=(x:unknown)=>{const s=typeof x==='string'?x:typeof x==='number'&&Number.isFinite(x)?String(x):'';return /^\d{1,10}(?:\.\d{1,4})?$/.test(s)?s:null}
const integer=(x:unknown)=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=0?x:null
export function authorizedShopeeImage(x:unknown){try{if(typeof x!=='string'||x.length>2048)return null;const u=new URL(x);return u.protocol==='https:'&&u.hostname==='cf.shopee.com.br'&&!u.port&&!u.username&&!u.password&&!u.search&&!u.hash&&u.pathname.startsWith('/file/')?x:null}catch{return null}}
export type ShopeeDetails={provider:'shopee';region:'BR';shopId:string;itemId:string;title:string;shopName:string;currency:'BRL';priceMin:string|null;priceMax:string|null;image:string|null;rating:string|null;sales:number|null;discount:number|null;categories:number[];offerStart:number|null;offerEnd:number|null;retrievedAt:string;canonicalUrl:string}
export function normalizeShopee(input:unknown,ids:{shopId:string;itemId:string},imageAllowed:boolean,now=new Date()):ShopeeDetails|null{
 const root=obj(input);if(Array.isArray(root.errors)&&root.errors.length)throw Error('upstream')
 const nodes=obj(obj(root.data).productOfferV2).nodes;if(!Array.isArray(nodes))throw Error('upstream')
 const n=nodes.map(obj).find(n=>shopeeId(n.shopId)===ids.shopId&&shopeeId(n.itemId)===ids.itemId)
 if(!n)return null
 let priceMin=dec(n.priceMin),priceMax=dec(n.priceMax);if(priceMin&&priceMax&&Number(priceMax)<Number(priceMin)){priceMin=null;priceMax=null}
 const rating=dec(n.ratingStar),discount=integer(n.priceDiscountRate)
 const date=(v:unknown)=>{const n=integer(v);return n!==null&&n>0&&n<=253402300799?n:null}
 return {provider:'shopee',region:'BR',...ids,title:clean(n.productName,120),shopName:clean(n.shopName,120),currency:'BRL',priceMin,priceMax,image:imageAllowed?authorizedShopeeImage(n.imageUrl):null,rating:rating&&Number(rating)<=5?rating:null,sales:integer(n.sales),discount:discount!==null&&discount<=100?discount:null,categories:Array.isArray(n.productCatIds)?n.productCatIds.filter((x):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>0).slice(0,20):[],offerStart:date(n.periodStartTime),offerEnd:date(n.periodEndTime),retrievedAt:now.toISOString(),canonicalUrl:`https://shopee.com.br/product/${ids.shopId}/${ids.itemId}`}
}
export function shopeePrice(d:Pick<ShopeeDetails,'currency'|'priceMin'|'priceMax'>,locale='pt-BR'){
 const fmt=(x:string)=>new Intl.NumberFormat(locale,{style:'currency',currency:d.currency}).format(Number(x))
 return d.priceMin&&d.priceMax?(Number(d.priceMin)===Number(d.priceMax)?fmt(d.priceMin):`${fmt(d.priceMin)} – ${fmt(d.priceMax)}`):d.priceMin?fmt(d.priceMin):d.priceMax?fmt(d.priceMax):null
}
