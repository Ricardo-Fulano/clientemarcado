import 'server-only'
import {createHash} from 'node:crypto'
import type {SupabaseClient} from '@supabase/supabase-js'
import {normalizeSmartImage} from './providers/smart-image'
import {offerPhotoBucket,localOfferImage} from './b100-photo-url'
import {offerImageAllowed} from './b92-offer-preview'
import {groupTitle} from './b88-group'
import {validOfferPrice} from './b94-offer-price'
export function sharedImageAllowed(raw:unknown,source:string){return typeof raw==='string'&&(localOfferImage(raw)||offerImageAllowed(raw,source))}
export function snapshotFields(raw:unknown,source:string){
 if(!raw||typeof raw!=='object')return null;const x=raw as Record<string,unknown>;if(x.source!==source||typeof x.expires!=='string'||!(Date.parse(x.expires)>Date.now()))return null;
 const title=x.title_pending===true?'':groupTitle(x.title),n=(v:unknown)=>typeof v==='number'?v:null,price=validOfferPrice({price:n(x.price),price_min:n(x.price_min),price_max:n(x.price_max)})||{price:null};
 return {title,...price,price_min:price.price_min??null,price_max:price.price_max??null,image:sharedImageAllowed(x.image,source)?x.image as string:null};
}
export async function existingOffer(client:SupabaseClient,actor:string,source:string,admin:boolean){const r=await client.rpc('mp100_offer_snapshot',{p_actor:actor,p_source:source,p_admin:admin});if(r.error)throw Error('schema100');return snapshotFields(r.data,source)}
export async function saveOfferPhoto(client:SupabaseClient,actor:string,source:string,input:unknown,admin:boolean){
 if(typeof input!=='string'||input.length>1400000||input.length%4||!/^[A-Za-z0-9+/]+={0,2}$/.test(input))throw Error('invalid_photo');const bytes=Buffer.from(input,'base64');if(bytes.length<12||bytes.length>1048576||bytes.toString('base64')!==input)throw Error('invalid_photo');
 let normalized:Buffer;try{normalized=await normalizeSmartImage(bytes)}catch{throw Error('invalid_photo')}
 const hash=createHash('sha256').update(normalized).digest('hex'),key=actor+'/'+hash+'.webp';
 const quota=await client.rpc('mp100_photo_reserve',{p_actor:actor,p_source:source,p_hash:hash,p_admin:admin});if(quota.error)throw Error('schema100');if(quota.data!==true)throw Error('photo_limit');
 const storage=client.storage.from(offerPhotoBucket),up=await storage.upload(key,normalized,{upsert:false,contentType:'image/webp',cacheControl:'3600'});
 if(up.error){const old=await storage.download(key);if(old.error||!old.data||old.data.size!==normalized.length||!Buffer.from(await old.data.arrayBuffer()).equals(normalized))throw Error('photo_unavailable')}
 const url=storage.getPublicUrl(key).data.publicUrl;if(!localOfferImage(url))throw Error('photo_unavailable');return url
}
