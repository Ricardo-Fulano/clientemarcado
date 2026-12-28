import 'server-only'
import {b136Uuid,type B136PrivateView} from './b136-scope'
import {groupMarket,groupCanPreview} from './b88-group'
import {approvedImage} from './universal-policy'
import {offerImageAllowed} from './b92-offer-preview'
import {localOfferImage} from './b100-photo-url'
import {validOfferPrice} from './b94-offer-price'
function money(v:unknown):number|null{return typeof v==='number'&&Number.isFinite(v)&&v>0&&v<=1000000?v:null}
// Never return source, destination, publisher, affiliate id or raw database payload.
export function b136PrivateView(raw:unknown):B136PrivateView|null{
 if(!raw||typeof raw!=='object')return null
 const x=raw as Record<string,unknown>
 if(x.scope!=='community'||!b136Uuid(x.id)||!b136Uuid(x.material_id)||!b136Uuid(x.community_id)||typeof x.title!=='string'||!x.title.trim()||x.title.length>160||typeof x.source!=='string'||(x.market!=='shopee'&&x.market!=='mercadolivre')||groupMarket(x.source)!==x.market||typeof x.expires!=='string'||!Number.isFinite(Date.parse(x.expires))||Date.parse(x.expires)<=Date.now())return null
 const price=validOfferPrice({price:money(x.price),price_min:money(x.price_min),price_max:money(x.price_max)})
 if(!price)return null
 const image=typeof x.image==='string'&&((groupCanPreview(x.source)&&approvedImage(x.image,x.source,true))||offerImageAllowed(x.image,x.source)||localOfferImage(x.image))?x.image:null
 const previous=money(x.previous),coupon=money(x.coupon_price)
 return {id:x.id,material_id:x.material_id,community_id:x.community_id,market:x.market,title:x.title,image,expires:x.expires,...price,previous:price.price!=null&&previous!=null&&previous>price.price?previous:null,couponPrice:price.price!=null&&coupon!=null&&coupon<price.price?coupon:null}
}
