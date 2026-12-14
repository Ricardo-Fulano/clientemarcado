import 'server-only'
import type {SupabaseClient} from '@supabase/supabase-js'
import {capturedMlProduct,commercialTerms,rangePromotion} from './b106j-commercial'
export async function offerCommercialMeta(c:SupabaseClient,id:string,source:string){
 try{const r=await c.from('mp106j_offer_meta').select('post_id,source,destination,coupon_price,base_price').eq('post_id',id).eq('source',source).maybeSingle();
 if(r.error||!r.data)return null
 return r.data as {post_id:string;source:string;destination:string|null;coupon_price:number|null;base_price:number|null}}catch{return null}
}
// Only enrich rows already returned by the existing permission-scoped RPC. No public table endpoint.
export async function enrichCommercialMeta(c:SupabaseClient,items:unknown){
 if(!Array.isArray(items)||!items.length)return items
 const ids=items.filter(x=>x&&typeof x.id==='string'&&(['shopee','mercadolivre'].includes(x.market)||x.market==='tiktok'&&process.env.MP3_B107_TIKTOK==='true')).map(x=>x.id).slice(0,100);if(!ids.length)return items
 try{const r=await c.from('mp106j_offer_meta').select('post_id,source,destination,coupon_price,base_price').in('post_id',ids);if(r.error||!r.data)return items
 const lookup=new Map(r.data.map(x=>[x.post_id,x]));return items.map(x=>{const m=lookup.get(x?.id);if(!m||m.source!==x.source)return x;const dest=x.market==='mercadolivre'?capturedMlProduct(m.destination):null;const terms=commercialTerms({price:typeof x.price==='number'?x.price:null,price_min:x.price_min,price_max:x.price_max},{current:m.base_price,couponPrice:m.coupon_price});return {...x,...(dest?{mlProduct:dest}:{}),...(terms.couponPrice!==null?{couponPrice:terms.couponPrice}:{})}})
 }catch{return items}
}

// Optional range metadata, only for rows already authorized by the existing list RPC.
// Missing table/read failure never changes ordinary offers or existing discounts.
export async function enrichRangePromotions(c:SupabaseClient,items:unknown){
 if(!Array.isArray(items)||!items.length)return items
 const ids=items.filter(x=>x&&typeof x.id==='string'&&(x.market==='shopee'||x.market==='tiktok'&&process.env.MP3_B107_TIKTOK==='true')&&x.price==null&&x.price_min!=null&&x.price_max!=null).map(x=>x.id).slice(0,100)
 if(!ids.length)return items
 try{const r=await c.from('mp106l_range_promo').select('post_id,source,current_min,current_max,previous_min,previous_max,percent').in('post_id',ids);if(r.error||!r.data)return items
 const map=new Map(r.data.map(x=>[x.post_id,x]));return items.map(x=>{const row=map.get(x?.id);if(!row||(x.market!=='shopee'&&!(x.market==='tiktok'&&process.env.MP3_B107_TIKTOK==='true'))||row.source!==x.source)return x;const range=rangePromotion({price:x.price,price_min:x.price_min,price_max:x.price_max},{currentMin:row.current_min,currentMax:row.current_max,previousMin:row.previous_min,previousMax:row.previous_max,percent:row.percent});return range?{...x,rangePromo:range}:x})
 }catch{return items}
}
