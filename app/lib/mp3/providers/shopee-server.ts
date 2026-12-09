import 'server-only'
import {createHash,createHmac,timingSafeEqual} from 'node:crypto'
import {criarFetchSeguro} from '../../seguranca/fetch-seguro'
import {validarUrlExterna} from '../../seguranca/url-externa'
import {SHOPEE_ENDPOINT,normalizeShopee,shopeeIdentity,shopeeShort,shopeeId,type ShopeeDetails} from './shopee-normalize'
export function shopeePilot(actor:string){return process.env.VERCEL!=='1'&&process.env.MP3_SHOPEE_IMPORT_ENABLED==='true'&&process.env.MP3_SHOPEE_PILOT_USER_ID===actor&&process.env.MP3_SHOPEE_ENDPOINT_CONFIRMED==='true'&&!!process.env.SHOPEE_AFFILIATE_APP_ID&&!!process.env.SHOPEE_AFFILIATE_SECRET&&!!process.env.SUPABASE_SERVICE_ROLE_KEY}
export const imageAllowed=()=>process.env.MP3_SHOPEE_IMAGE_PREVIEW_ALLOWED==='true'
export const persistAllowed=()=>process.env.MP3_SHOPEE_PERSIST_ALLOWED==='true'
export const persistImageAllowed=()=>process.env.MP3_SHOPEE_IMAGE_PERSIST_ALLOWED==='true'&&imageAllowed()&&persistAllowed()
export const publishAllowed=()=>process.env.MP3_SHOPEE_IMAGE_PUBLISH_ALLOWED==='true'&&persistImageAllowed()
export function signedRequest(ids:{shopId:string;itemId:string},appId:string,secret:string,timestamp:number){
 if(!shopeeId(ids.shopId)||!shopeeId(ids.itemId)||!/^\d{1,32}$/.test(appId)||!secret||!Number.isSafeInteger(timestamp))throw Error('configuration')
 const payload=JSON.stringify({query:`query { productOfferV2(shopId:${ids.shopId},itemId:${ids.itemId},page:1,limit:1) { nodes { itemId shopId productName imageUrl priceMin priceMax shopName ratingStar sales priceDiscountRate productCatIds periodStartTime periodEndTime } pageInfo { hasNextPage } } }`})
 const signature=createHash('sha256').update(appId+timestamp+payload+secret,'utf8').digest('hex')
 return {payload,authorization:`SHA256 Credential=${appId}, Timestamp=${timestamp}, Signature=${signature}`}
}
export async function resolveShopee(raw:string){
 const direct=shopeeIdentity(raw);if(direct)return direct
 if(!shopeeShort(raw)||process.env.MP3_SHOPEE_SHORT_LINK_ALLOWED!=='true')return null
 const safe=criarFetchSeguro({validarUrl:s=>{const v=validarUrlExterna(s);if(!v.ok)return v;return v.url.protocol==='https:'&&!v.url.username&&!v.url.password&&!v.url.port&&!v.url.hash&&['s.shopee.com.br','shopee.com.br','www.shopee.com.br'].includes(v.hostname.toLowerCase())?v:{ok:false,motivo:'host'}}})
 const res=await safe(raw,{timeoutMs:5000,maxBytes:256*1024,maxRedirecionamentos:3})
 return res.ok?shopeeIdentity(res.urlFinal):null
}
export async function queryShopee(ids:{shopId:string;itemId:string}){
 if(process.env.NODE_TLS_REJECT_UNAUTHORIZED==='0')throw Error('configuration')
 const {payload,authorization}=signedRequest(ids,process.env.SHOPEE_AFFILIATE_APP_ID||'',process.env.SHOPEE_AFFILIATE_SECRET||'',Math.floor(Date.now()/1000))
 const res=await fetch(SHOPEE_ENDPOINT,{method:'POST',headers:{Authorization:authorization,'Content-Type':'application/json','Accept':'application/json'},body:payload,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(8000)})
 if(res.status===429)throw Error('limit');if(!res.ok||!res.body)throw Error('upstream')
 const reader=res.body.getReader();const chunks:Uint8Array[]=[];let bytes=0
 try{while(true){const r=await reader.read();if(r.done)break;bytes+=r.value.length;if(bytes>256*1024){await reader.cancel();throw Error('upstream')}chunks.push(r.value)}}finally{reader.releaseLock()}
 const raw=JSON.parse(Buffer.concat(chunks).toString('utf8'));if(Array.isArray(raw?.errors)&&raw.errors.length){const codes=raw.errors.map((e:{extensions?:{code?:unknown}})=>String(e?.extensions?.code));throw Error(codes.includes('10030')?'limit':codes.some((c:string)=>['10020','10031','10035'].includes(c))?'configuration':'upstream')}
 return normalizeShopee(raw,ids,imageAllowed())
}
type Snapshot={actor:string;url:string;details:ShopeeDetails;exp:number;rightsVersion:'B75.5K-v1'}
const mac=(s:string)=>createHmac('sha256',process.env.SUPABASE_SERVICE_ROLE_KEY||'').update('mp3-shopee-preview-v1:'+s).digest()
export function signPreview(actor:string,url:string,details:ShopeeDetails){const s=Buffer.from(JSON.stringify({actor,url,details,exp:Date.now()+10*60*1000,rightsVersion:'B75.5K-v1'} satisfies Snapshot)).toString('base64url');return s+'.'+mac(s).toString('base64url')}
export function verifyPreview(token:unknown,actor:string):Snapshot|null{try{if(typeof token!=='string'||token.length>12000)return null;const parts=token.split('.');if(parts.length!==2)return null;const [s,h]=parts,b=Buffer.from(h,'base64url'),m=mac(s);if(b.length!==m.length||!timingSafeEqual(b,m))return null;const d=JSON.parse(Buffer.from(s,'base64url').toString('utf8')) as Snapshot;return d.actor===actor&&d.exp>Date.now()&&d.rightsVersion==='B75.5K-v1'?d:null}catch{return null}}
