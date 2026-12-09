import {groupTitle,type GroupPost} from './b88-group'
import {hasOfferPrice,parseOfferPrice,validOfferPrice} from './b94-offer-price'
export function pastedCoupon(raw:string){
 const matches=[...raw.matchAll(/(?:^|\n)[^\p{L}\p{N}\n]*(?:cupom|coupon|cupón|gutschein)\s*:\s*[*_~]*([A-Za-z0-9_-]{1,40})[*_~]*\s*(?=$|\n)/giu)].map(m=>m[1]);return new Set(matches).size===1?matches[0]:''
}
export function completeOffer(x:Pick<GroupPost,'title'|'title_pending'|'price'|'price_min'|'price_max'|'image'>){return !x.title_pending&&!!groupTitle(x.title)&&hasOfferPrice(x)&&!!validOfferPrice(x)&&!!x.image}
export function editOfferPrice(raw:string){const v=raw.trim();return v?parseOfferPrice(/^(?:R\$|BRL)/i.test(v)?v:'R$ '+v):{price:null}}
// A single photo, resized locally to keep mobile data and request size low.
export async function offerPhotoData(file:File):Promise<string>{
 if(!/^image\/(?:jpeg|png|webp|avif|heic|heif)$/i.test(file.type)||file.size<1||file.size>15*1024*1024)throw Error('image')
 const url=URL.createObjectURL(file);try{const img=new Image();await new Promise<void>((resolve,reject)=>{img.onload=()=>resolve();img.onerror=()=>reject(Error('image'));img.src=url});if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>64000000)throw Error('image');const scale=Math.min(1,1200/Math.max(img.naturalWidth,img.naturalHeight)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));const ctx=canvas.getContext('2d');if(!ctx)throw Error('image');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);const data=canvas.toDataURL('image/jpeg',.78);if(!data.startsWith('data:image/jpeg;base64,')||data.length>1400000)throw Error('image');return data}finally{URL.revokeObjectURL(url)}
}
