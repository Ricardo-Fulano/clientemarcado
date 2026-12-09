import {inspectProductUrl} from './commerce-url'
// No URL resolution, affiliate tag removal, fuzzy comparison or guessed variant.
export function sharedIdentity(raw:unknown,country:unknown,allowedHosts:string[]){
 const p=inspectProductUrl(raw);if(!p?.externalId||typeof country!=='string'||!/^[A-Z]{2}$/.test(country))return null
 const u=new URL(p.url);if(!allowedHosts.includes(u.hostname))return null
 // Explicit variant selectors are not supported in this pilot; reject rather than misidentify.
 for(const k of u.searchParams.keys())if(/^(variant.*|variation.*|sku.*|model|color|colour|size|attribute.*|option.*|child.*|asin|itemid|productid|style|th|psc)$/i.test(k))return null
 return {market:p.market,external:p.externalId,host:u.hostname,country,url:p.url}
}
