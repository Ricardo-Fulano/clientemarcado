// Contract for future authorized feeds/APIs. No network, credentials, private link or writes.
// A record validated here is NOT permission to publish it. Keep external providers disabled until reviewed.
import {inspectProductUrl} from './commerce-url'
import {countryOptions} from './country-options'
import {radarMarkets} from './radar-input'
export type ProviderRecord={marketplace:string;country:string;externalId:string;title:string;observedAt:string;currency:string|null;salePrice:string|null}
export function normalizeProviderRecord(raw:unknown):ProviderRecord|null{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null
 const x=raw as Record<string,unknown>,p=inspectProductUrl(x.productUrl)
 if(!p?.externalId||!(radarMarkets as readonly string[]).includes(p.market)||typeof x.country!=='string'||!countryOptions.includes(x.country)||typeof x.title!=='string'||!x.title.trim()||x.title.length>120||/[\u0000-\u001f\u007f@]|https?:\/\/|www\./i.test(x.title)||typeof x.observedAt!=='string'||!Number.isFinite(Date.parse(x.observedAt)))return null
 const currency=x.currency===null?null:typeof x.currency==='string'&&/^[A-Z]{3}$/.test(x.currency)?x.currency:undefined
 const salePrice=x.salePrice===null?null:typeof x.salePrice==='string'&&/^\d{1,10}(?:\.\d{1,4})?$/.test(x.salePrice)?x.salePrice:undefined
 if(currency===undefined||salePrice===undefined||(currency===null)!==(salePrice===null))return null
 return {marketplace:p.market,country:x.country,externalId:p.externalId,title:x.title.trim(),observedAt:new Date(x.observedAt).toISOString(),currency,salePrice}
}
