import {observedPrice} from './b87cd'
export type OfferPrice={price:number|null;price_min?:number|null;price_max?:number|null}
export function validOfferPrice(raw:OfferPrice):OfferPrice|null {
 const exact=raw.price==null?null:observedPrice(raw.price),low=raw.price_min==null?null:observedPrice(raw.price_min),high=raw.price_max==null?null:observedPrice(raw.price_max)
 if(raw.price!=null&&exact===null||raw.price_min!=null&&low===null||raw.price_max!=null&&high===null)return null
 if(low===null&&high===null)return {price:exact}
 if(exact!==null||low===null||high===null||low>=high)return null
 return {price:null,price_min:low,price_max:high}
}
export function parseOfferPrice(raw:unknown):OfferPrice {
 if(typeof raw!=='string'||raw.length>120)return {price:null}
 const text=raw.replace(/\u00a0|\u202f/g,' ').replace(/R\s*\$/gi,'R$').trim()
 const m=text.match(/^(?:R\$|BRL)\s*(\d[\d.,]*)(?:\s*(?:[-–—]|\ba\b|\baté\b)\s*(?:R\$|BRL)?\s*(\d[\d.,]*))?$/i)
 if(!m)return {price:null}
 const low=observedPrice(m[1]),high=m[2]?observedPrice(m[2]):null
 if(low===null||m[2]&&high===null)return {price:null}
 if(high===null||high===low)return {price:low}
 return validOfferPrice({price:null,price_min:low,price_max:high})||{price:null}
}
export function hasOfferPrice(p:OfferPrice){return p.price!=null||p.price_min!=null&&p.price_max!=null}
export function offerPriceLabel(p:OfferPrice,locale:string){
 const v=validOfferPrice(p);if(!v)return ''
 const money=(n:number)=>new Intl.NumberFormat(locale,{style:'currency',currency:'BRL'}).format(n)
 return v.price!==null?money(v.price):v.price_min!=null&&v.price_max!=null?money(v.price_min)+' – '+money(v.price_max):''
}
