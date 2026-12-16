import 'server-only'
import {createHash,createHmac,timingSafeEqual} from 'node:crypto'
import {canonicalShopee,shortShopee,isShopeeExperimental,shopeeCandidate} from './b103a-shopee'
import {groupTitle,groupMarket} from './b88-group'
import {shopOwn} from './b90-shops'
import {validId} from './community-input'
import {offerImageAllowed} from './b92-offer-preview'
import {localOfferImage} from './b100-photo-url'
export const previewOrigin='https://minipage.pro'
export const previewPath='/oferta/'
export const maxAge=30*86400000
let lastPreviewGateReport=''
export function previewEnabled(){
 const runtimeFlag=Reflect.get(process.env,'NEXT_PUBLIC_MP3_B130Z8_PREVIEW') as string|undefined
 const compiledFlag=process.env.NEXT_PUBLIC_MP3_B130Z8_PREVIEW
 const checks={preview:(runtimeFlag??compiledFlag)==='true',b87b:process.env.MP3_B87B_ENABLED==='true',commerce:process.env.MP3_COMMERCE_ENABLED==='true',serviceRole:!!process.env.SUPABASE_SERVICE_ROLE_KEY,admin:validId(process.env.MP3_B87B_ADMIN_ID),tls:process.env.NODE_TLS_REJECT_UNAUTHORIZED!=='0'}
 const failed=Object.entries(checks).filter(([,ok])=>!ok).map(([key])=>key)
 if(failed.length){const report=JSON.stringify({failed,runtimeFlag:runtimeFlag==='true'?'on':runtimeFlag===undefined?'missing':'off',compiledFlag:compiledFlag==='true'?'on':compiledFlag===undefined?'missing':'off'});if(report!==lastPreviewGateReport){lastPreviewGateReport=report;console.warn('[B130Z8A] preview disabled',report)}}else{lastPreviewGateReport=''}
 return failed.length===0
}
export function validDestination(raw:unknown):raw is string{
 if(typeof raw!=='string'||raw.length>2048)return false
 if(shortShopee(raw))return true
 if(!isShopeeExperimental(raw))return false
 try{const u=new URL(raw);const canonical=canonicalShopee(u.searchParams.get('origin_link')),ref=u.searchParams.get('affiliate_id');return !!canonical&&!!ref&&shopeeCandidate(canonical,ref)===raw}catch{return false}
}
export function allowedPhoto(raw:unknown,source:string):raw is string{return typeof raw==='string'&&(localOfferImage(raw)||offerImageAllowed(raw,source))}
export type PreviewItem={id:string;source:string;link:string;title:string;image:string;expires:number}
export function checkedItem(data:unknown,id:string,now=Date.now()):PreviewItem|null{
 if(!data||typeof data!=='object')return null
 const d=data as {ok?:unknown;version?:unknown;preview_version?:unknown;shared_version?:unknown;items?:unknown};if(d.ok!==true||d.version!==90||d.preview_version!==94||d.shared_version!==101||!Array.isArray(d.items))return null
 const item=d.items.find(x=>x&&x.id===id);if(!item||item.market!=='shopee'||item.title_pending===true||typeof item.source!=='string'||groupMarket(item.source)!=='shopee'||!validDestination(item.ownUrl)||!shopOwn(item.source,item.ownUrl,item.source===item.ownUrl)||!allowedPhoto(item.image,item.source))return null
 const title=groupTitle(item.title),expires=Date.parse(item.expires);if(!title||!Number.isFinite(expires)||expires<=now)return null
 return {id,source:item.source,link:item.ownUrl,title,image:item.image,expires}
}
function digest(item:PreviewItem){return createHash('sha256').update(JSON.stringify([item.source,item.link])).digest('hex')}
function mac(data:string){const secret=process.env.SUPABASE_SERVICE_ROLE_KEY,admin=process.env.MP3_B87B_ADMIN_ID;if(!secret||!validId(admin))throw Error('unavailable');return createHmac('sha256',secret).update('minipage:b130z8:v1:'+admin+':'+data).digest()}
export function issueToken(item:PreviewItem,now=Date.now()){
 if(!validId(item.id)||item.expires<=now)throw Error('expired');const exp=Math.min(item.expires,now+maxAge);const data=Buffer.from(JSON.stringify([item.id,digest(item),exp])).toString('base64url');return data+'.'+mac(data).toString('base64url')
}
export function readToken(raw:unknown,now=Date.now()):{id:string;fingerprint:string;exp:number}|null{
 try{if(typeof raw!=='string'||raw.length>300||!/^[-_A-Za-z0-9]+\.[-_A-Za-z0-9]{43}$/.test(raw))return null;const [data,sig]=raw.split('.'),given=Buffer.from(sig,'base64url'),wanted=mac(data);if(given.length!==wanted.length||!timingSafeEqual(given,wanted)||given.toString('base64url')!==sig)return null;const x=JSON.parse(Buffer.from(data,'base64url').toString('utf8'));if(!Array.isArray(x)||x.length!==3||!validId(x[0])||typeof x[1]!=='string'||!/^[0-9a-f]{64}$/.test(x[1])||!Number.isSafeInteger(x[2])||x[2]<=now||x[2]>now+maxAge)return null;return {id:x[0],fingerprint:x[1],exp:x[2]}}catch{return null}
}
export function tokenMatches(token:NonNullable<ReturnType<typeof readToken>>,item:PreviewItem){return token.id===item.id&&token.fingerprint===digest(item)}
export function previewUrl(token:string){return previewOrigin+previewPath+encodeURIComponent(token)}
export const escapeHtml=(v:string)=>v.replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]!))
export function renderPreview(item:PreviewItem,token:string){
 const title=escapeHtml(item.title),url=escapeHtml(previewUrl(token)),image=escapeHtml(previewUrl(token)+'/imagem.jpg'),link=escapeHtml(item.link),desc='Confira a oferta na Shopee. Publicidade com link de afiliado. Preço e estoque sujeitos a alteração.';
 return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} | MiniPage Pro</title><meta name="robots" content="noindex,nofollow"><meta name="description" content="${desc}"><meta property="og:type" content="website"><meta property="og:site_name" content="MiniPage Pro"><meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta property="og:url" content="${url}"><meta property="og:image" content="${image}"><meta property="og:image:secure_url" content="${image}"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${title}"></head><body style="background:#0B0A10;color:#fff;font-family:system-ui,sans-serif;margin:0;padding:24px"><main style="max-width:480px;margin:0 auto;background:#15131b;border:1px solid #37323e;border-radius:18px;padding:20px;text-align:center"><p style="color:#C9FA45;font-weight:bold">MiniPage Pro · Shopee</p><img src="${image}" alt="${title}" style="display:block;max-width:100%;max-height:420px;object-fit:contain;margin:auto;border-radius:12px"><h1 style="font-size:21px">${title}</h1><p>${desc}</p><a href="${link}" rel="sponsored nofollow noopener noreferrer" style="display:block;background:#C9FA45;color:#101010;text-decoration:none;padding:16px;border-radius:10px;font-weight:700">Comprar na Shopee</a><p style="font-size:12px;color:#b9b5c2">O afiliado poderá receber comissão por compras elegíveis.</p></main></body></html>`
}
