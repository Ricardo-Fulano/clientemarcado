import 'server-only'
import {inspectProductUrl} from './commerce-url'
import {groupMarket,groupTitle} from './b88-group'
import {isShop,shopOwn,shopNames} from './b90-shops'
import {offerImageAllowed} from './b92-offer-preview'
import {localOfferImage} from './b100-photo-url'
import {offerPriceLabel} from './b94-offer-price'
import {cleanCoupon} from './b87b'
export function b96FeedProduct(raw:unknown){
 if(!raw||typeof raw!=='object')return null
 const x=raw as Record<string,unknown>,source=x.source,url=x.url,market=x.market
 if(typeof source!=='string'||typeof url!=='string'||!isShop(market)||groupMarket(source)!==market||!shopOwn(source,url,source===url))return null
 const p=inspectProductUrl(url),title=groupTitle(x.title).slice(0,120);if(!p||!title)return null
 const amount=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)?v:null
 const price=offerPriceLabel({price:amount(x.price),price_min:amount(x.price_min),price_max:amount(x.price_max)},'pt-BR')||null
 const image=typeof x.image==='string'&&(offerImageAllowed(x.image,source)||localOfferImage(x.image))?x.image:null
 return {title,url,marketplace:p.market,price,shop:shopNames[market],offerImage:image,coupon:cleanCoupon(x.coupon),reportedAt:typeof x.captured_at==='string'&&Number.isFinite(Date.parse(x.captured_at))?x.captured_at:null}
}
