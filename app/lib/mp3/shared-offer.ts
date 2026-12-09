// User-provided promotional text only. No fetching, URL rewriting or inferred prices.
import {inspectProductUrl} from './commerce-url'
export const sharedTextLimit=8192
export type SharedOffer={url:string;title:string;price:string;description:string;country:string}
const clean=(v:unknown,max=sharedTextLimit)=>typeof v==='string'?v.slice(0,max).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').trim():''
const urlRe=/https:\/\/[^\s<>"']+/g
const priceLine=/^(?:(?:pre[cç]o(?: atual)?|por|price|precio|prix|preis|prezzo|now|agora)\s*:?\s*)?(R\$|BRL|USD|EUR|GBP|MXN|ARS|CLP|COP|PEN|US\$|€|£)\s*(\d[\d., ]{0,20})$/i
const priceLabel=/^(?:pre[cç]o|por\b|price|precio|prix|preis|prezzo|de\s+(?:R\$|\d)|now\b|agora\b)/i
const promo=/^(?:confira|aproveite|compre|clique|acesse|veja|olha|oferta\b|promo[çc][aã]o\b|cupom\b|desconto\b|frete\b|link\b|check out|shop now|buy now|deal\b|save\b|coupon\b|env[ií]o\b|compra\b|regarde\b|jetzt\b|acquista\b)/i
const titleLabel=/^(?:produto|nome|product|name|producto|nombre|produit|nom|produkt|prodotto|nome del prodotto|title|t[ií]tulo)\s*:\s*/i
const descLabel=/^(?:descri[çc][aã]o|description|descripci[oó]n|beschreibung|descrizione)\s*:\s*/i
const decoration=/^[\s\p{Extended_Pictographic}\uFE0F*•_–—-]+/u
function normalizePrice(line:string){const parts=line.split(/\s*[–—-]\s*|\s+a\s+/i);if(parts.length>2)return '';const values=parts.map((part,i)=>{let m=part.match(priceLine);if(!m&&i===1){const first=parts[0].match(priceLine);if(first)m=(first[1]+' '+part).match(priceLine)}if(!m)return null;const value=m[2].replace(/ /g,'');if(!/^(?:\d{1,10}(?:[.,]\d{1,2})?|\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?)$/.test(value)||!/[1-9]/.test(value))return null;return {currency:m[1].toUpperCase(),value:/^R\$$/i.test(m[1])&&/^\d+\.\d{1,2}$/.test(value)?value.replace('.',','):value}});const first=values[0],second=values[1];if(!first||parts.length===2&&(!second||second.currency!==first.currency))return '';return first.currency+' '+first.value+(second?' – '+second.currency+' '+second.value:'')}
export function parseSharedOffer(raw:unknown,explicitTitle?:unknown,explicitUrl?:unknown):SharedOffer|null{
 if(typeof raw!=='string'||raw.length>sharedTextLimit||typeof explicitUrl==='string'&&explicitUrl.length>2048)return null
 if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(raw)||typeof explicitUrl==='string'&&explicitUrl.trim()!==explicitUrl)return null
 const text=clean(raw),given=typeof explicitUrl==='string'?explicitUrl:'',subject=clean(explicitTitle,240);const urls=new Set<string>()
 for(const v of [text,given,subject])for(const m of v.matchAll(urlRe)){if(!inspectProductUrl(m[0]))return null;urls.add(m[0])}
 if(urls.size!==1)return null;const url=[...urls][0];if(given&&given!==url)return null
 const lines=text.split(/\r?\n/).map(s=>s.replace(urlRe,'').replace(decoration,'').replace(/[*_~]+$/,'').trim()).filter(Boolean)
 const prices=[...new Set(lines.map(normalizePrice).filter(Boolean))];const price=prices.length===1?prices[0]:''
 const usableTitle=(s:string)=>s.length>=3&&s.length<=240&&/\p{L}/u.test(s)&&!s.includes('https://')&&!priceLabel.test(s)&&!promo.test(s)&&!descLabel.test(s)&&!normalizePrice(s)&&!/(?:R\$|\b(?:BRL|USD|EUR|GBP)\b|€|£|\d+\s*%)/i.test(s)
 const explicit=subject.replace(titleLabel,'').replace(decoration,'').trim();const labeled=lines.filter(s=>titleLabel.test(s)).map(s=>s.replace(titleLabel,'').trim()).filter(usableTitle)
 const title=(usableTitle(explicit)?explicit:labeled.length===1?labeled[0]:labeled.length===0?lines.find(usableTitle)||'':'').slice(0,120)
 const description=lines.filter(s=>descLabel.test(s)).map(s=>s.replace(descLabel,'').trim()).filter(Boolean).join('\n').slice(0,2000)
 return {url,title,price,description,country:/^(R\$|BRL) /.test(price)?'BR':''}
}
export function sharedOfferHash(offer:SharedOffer){const params=new URLSearchParams({link:offer.url});if(offer.title)params.set('title',offer.title);if(offer.price)params.set('price',offer.price);if(offer.description)params.set('description',offer.description);return '#'+params.toString()}
export function readSharedOfferHash(hash:string){if(hash.length>22000)return null;const p=new URLSearchParams(hash.replace(/^#/,''));const link=p.get('link')||'';const title=p.get('title')||'',price=p.get('price')||'',description=p.get('description')||'';return parseSharedOffer([price,description?description.split('\n').map(x=>'Descrição: '+x).join('\n'):''].filter(Boolean).join('\n'),title,link)}
export function sharedOfferText(offer:SharedOffer){return [offer.title,offer.price,offer.description?offer.description.split('\n').map(x=>'Description: '+x).join('\n'):'',offer.url].filter(Boolean).join('\n')}
export function eligibleSharedPhotos<T extends {type:string;size:number}>(files:readonly T[],capacity=8):T[]{return files.filter(f=>f.size>0&&f.size<=5242880&&['image/jpeg','image/png','image/webp','image/avif'].includes(f.type)).slice(0,Math.max(0,Math.min(8,capacity)))}
