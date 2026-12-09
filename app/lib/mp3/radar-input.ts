import {inspectProductUrl} from './commerce-url'
import {countryOptions} from './country-options'
export const radarCategories=['beauty','home','fashion','tech','sports','education','other'] as const
export const radarMarkets=['shopee','amazon','mercadolivre','aliexpress','tiktok'] as const
export const radarSorts=['recent','recommended','personal'] as const
const id=(x:unknown):x is string=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x)
const text=(x:unknown,max:number)=>typeof x==='string'&&x.trim().length<=max&&!/[\u0000-\u001f\u007f]/u.test(x)?x.trim():null
const member=(list:readonly string[],x:unknown):x is string=>typeof x==='string'&&list.includes(x)
// Regional domains identify the store in most cases; global domains remain explicitly declared.
export function radarUrlCountry(raw:string):string|null {
 try{const host=new URL(raw).hostname.toLowerCase(),suffix=host.split('.').pop()||'';
  if(/(^|\.)amazon\.com$/.test(host))return 'US'
  if(/(^|\.)mercadolibre\.com$/.test(host)||/(^|\.)aliexpress\.com$/.test(host)||/(^|\.)shopee\.com$/.test(host))return null
  if(suffix==='uk')return 'GB';const code=suffix.toUpperCase();return countryOptions.includes(code)&&!['EE','TO','LA'].includes(code)?code:null
 }catch{return null}
}
export function parseRadarCommand(raw:unknown):{op:string;data:Record<string,unknown>}|null {
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null
 const a=raw as Record<string,unknown>,op=a.op
 if(typeof op!=='string')return null
 const only=(...keys:string[])=>Object.keys(a).every(k=>k==='op'||keys.includes(k))
 if(op==='metrics'||op==='mine')return only()?{op,data:{}}:null
 if(op==='discover'){
  const q=text(a.q,80),country=a.country,market=a.market,category=a.category,sort=a.sort,page=a.page
  if(!only('q','country','market','category','sort','page')||q===null||!member(['',...countryOptions],country)||!member(['',...radarMarkets],market)||!member(['',...radarCategories],category)||!member(radarSorts,sort)||typeof page!=='number'||!Number.isInteger(page)||page<0||page>99)return null
  return {op,data:{q,country,market,category,sort,page}}
 }
 if(op==='recommend'){
  const title=text(a.title,120)
  return only('id','title','category','rights')&&id(a.id)&&title&&!/@|https?:\/\/|www\./i.test(title)&&member(radarCategories,a.category)&&a.rights===true?{op,data:{id:a.id,title,category:a.category}}:null
 }
 if(op==='withdraw')return only('ref')&&id(a.ref)?{op,data:{ref:a.ref}}:null
 if(op==='action'){
  if(!only('id','kind','channel')||!id(a.id)||!member(['copy','open','share'],a.kind))return null
  if(a.kind==='share'&&!member(['native','WhatsApp','Telegram','Facebook','X','LinkedIn'],a.channel))return null
  if(a.kind!=='share'&&a.channel!==undefined&&a.channel!=='none')return null
  return {op,data:{id:a.id,kind:a.kind,channel:a.channel||'none'}}
 }
 if(op==='adopt'){
  const product=inspectProductUrl(a.url)
  return only('ref','url','rights')&&id(a.ref)&&a.rights===true&&product?.externalId?{op,data:{ref:a.ref,...product,urlCountry:radarUrlCountry(product.url)}}:null
 }
 return null
}
