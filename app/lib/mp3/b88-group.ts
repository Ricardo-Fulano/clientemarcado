import {inspectProductUrl} from './commerce-url'
import {observedPrice,inferCategory,type LibrarySeed} from './b87cd'
import {parseOfferPrice,validOfferPrice} from './b94-offer-price'
import {privateLink} from './b87k-share'
import {conversionPortal} from './b87m-quick'
import {cleanCoupon} from './b87b'
import {collectiveIdentity,catalogHosts} from './b80a-identity'
export const groupCategories=['all','home','fashion','beauty','tech','baby','sports','pets','auto','other'] as const
export type GroupCategory=typeof groupCategories[number]
export type GroupPost={id:string;title:string;source:string;market:string;category:GroupCategory;price:number|null;price_min?:number|null;price_max?:number|null;previous:number|null;created:string;expires:string;ownUrl:string|null;coupon:string|null;image?:string|null;title_pending?:boolean;canRemove?:boolean}
const allowed:Record<string,string>={'shopee.com.br':'shopee','www.shopee.com.br':'shopee','s.shopee.com.br':'shopee','shp.ee':'shopee','mercadolivre.com.br':'mercadolivre','www.mercadolivre.com.br':'mercadolivre','produto.mercadolivre.com.br':'mercadolivre','meli.la':'mercadolivre','amazon.com.br':'amazon','www.amazon.com.br':'amazon','amzn.to':'amazon','magazineluiza.com.br':'magalu','www.magazineluiza.com.br':'magalu','magazinevoce.com.br':'magalu','www.magazinevoce.com.br':'magalu','tiktok.com':'tiktok','www.tiktok.com':'tiktok','vm.tiktok.com':'tiktok','vt.tiktok.com':'tiktok','shop.tiktok.com':'tiktok','www.tiktokshop.com':'tiktok','tiktokshop.com':'tiktok','m.magazineluiza.com.br':'magalu','shein.com':'shein','br.shein.com':'shein','onelink.shein.com':'shein'}
export function groupMarket(raw:unknown):string|null{const p=inspectProductUrl(raw);if(!p)return null;const u=new URL(p.url);if(u.pathname==='/'||u.hash||[...u.searchParams.keys()].some(k=>/^(url|redirect|redirect_uri|next|return|return_url|target|dest|destination|continue)$/i.test(k)))return null;return allowed[u.hostname]||null}
export function groupSource(raw:string){return groupMarket(raw)?raw:null}
export function groupPortal(raw:string){const m=groupMarket(raw);return m==='shopee'?'https://affiliate.shopee.com.br/offer/custom_link':m==='magalu'?'https://www.magazinevoce.com.br/':m==='tiktok'?'https://seller-br.tiktok.com/university/essay?knowledge_id=3901287218562833':conversionPortal(raw)}
// Match recognized direct product IDs, but never copy prices across differing variants.
export function groupProductKey(raw:string){const p=inspectProductUrl(raw);return p?.externalId&&groupMarket(raw)?`${p.market}:${p.externalId}`:null}
export function groupPriceKey(raw:string){const id=groupProductKey(raw);if(!id)return null;const u=new URL(raw);const tracking=/^(utm_[a-z_]+|sp_atk|xptdk|image_ids|gclid|fbclid|affiliate_id|af_id|sub_id|subid|tag|linkcode|ref|ref_)$/i;const rest=[...u.searchParams.entries()].filter(([k])=>!tracking.test(k)).sort(([a],[b])=>a.localeCompare(b));return id+'?'+JSON.stringify(rest)}
export function groupCapturePaste(url:string,title:string,price:string){const market=groupMarket(url);if(!market||market!=='shopee'||!groupProductKey(url)||!title.trim()||/[\r\n@]|https?:/i.test(title))return null;const n=observedPrice(price);return [title.trim().slice(0,160),n!==null?'Por: R$ '+n.toFixed(2).replace('.',','):'',url].filter(Boolean).join('\n')}

export function groupOwn(source:string,own:string){const m=groupMarket(source);if(!m||m!==groupMarket(own)||source===own)return false;const a=inspectProductUrl(source),b=inspectProductUrl(own);if(a?.externalId&&b?.externalId&&a.externalId!==b.externalId)return false;return !!privateLink(source,own)||(!a?.externalId||!b?.externalId)||a.externalId===b.externalId}
export function groupCategory(title:string):GroupCategory{const v=title.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();if(/\b(capacete|automotivo|moto|carro|pneu)\b/.test(v))return 'auto';if(/\b(sapateiras?|armarios?|revestimentos?|ripado|moveis|prateleiras?|nichos|estantes?|cortinas?|tapetes?|ombrelone)\b/.test(v))return 'home';if(/\b(biquinis?|cortininha|maio|cropped|saias?|suplex|alfaiataria|calcas?|shorts?|vestidos?|sandalias?|blusas?|camisas?|lingerie|bermudas?|guarda[- ]chuvas?|meias?|sapatilhas?|roupas? (?:infantis?|de (?:menina|menino|bebe)|femininas?|masculinas?)|conjuntos? infantis|conjunto infantil|conjunto feminino|conjunto masculino)\b/.test(v))return 'fashion';return inferCategory(title) as GroupCategory}
// Only use the readable name embedded in a recognized direct URL; never infer prices from URLs.
export function groupUrlTitle(source:string):string {
 const p=inspectProductUrl(source);if(!p||!groupMarket(source)||!p.externalId)return ''
 try{const path=decodeURIComponent(new URL(source).pathname);let name='';
 if(p.market==='shopee')name=path.match(/^\/([^/]+)-i\.\d+\.\d+\/?$/)?.[1]||''
 if(p.market==='amazon')name=path.match(/^\/([^/]+)\/dp\/[A-Z0-9]{10}\/?$/i)?.[1]||''
 if(p.market==='mercadolivre')name=path.match(/^\/ML[A-Z]-?\d+-([^/]+?)(?:-_JM)?\/?$/i)?.[1]||''
 name=name.replace(/[-_]+/g,' ').replace(/\s+/g,' ').trim().slice(0,160)
 return /\p{L}/u.test(name)&&!/[\u0000-\u001f\u007f@]|https?:|www\./i.test(name)?name:''
 }catch{return ''}
}
export function groupDraft(raw:string,products:readonly LibrarySeed[]=[]){
 const p=parseGroupPaste(raw);if(!p)return null
 const exact=products.find(x=>x.original_url===p.source&&x.country==='BR')
 const key=groupProductKey(p.source), priceKey=groupPriceKey(p.source)
 const matching=key?products.filter(x=>x.country==='BR'&&groupProductKey(x.original_url)===key):[]
 const candidate=exact||matching[0]
 const prices=priceKey?matching.filter(x=>groupPriceKey(x.original_url)===priceKey).map(x=>observedPrice(x.price)).filter((n):n is number=>n!==null):[]
 const savedPrice=exact?observedPrice(exact.price):prices.length&&new Set(prices).size===1?prices[0]:null
 const saved=candidate?.title?.trim().slice(0,160)||''
 const validSaved=saved&&!/[\u0000-\u001f\u007f@]|https?:\/\/|www\./i.test(saved)?saved:''
 const title=p.title||validSaved||groupUrlTitle(p.source)
 const price=p.price??(p.price_min!=null?null:savedPrice)
 return {...p,title,category:groupCategory(title),price,storedPrice:p.price===null&&price!==null,fromUrl:!p.title&&!validSaved&&!!title}
}
export function groupTitle(raw:unknown):string {
 if(typeof raw!=='string')return ''
 const title=raw.replace(/\s+/g,' ').trim().slice(0,160)
 return title&&/\p{L}/u.test(title)&&!/[\u0000-\u001f\u007f@]|https?:\/\/|www\./i.test(title)?title:''
}
export function parseGroupPaste(raw:string){
 if(raw.length>8000||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(raw))return null
 const links=[...new Set((raw.match(/https:\/\/[^\s<>"']+/g)||[]).map(s=>s.replace(/[),.;]+$/,'')))];if(links.length!==1||!groupMarket(links[0]))return null
 const source=links[0],market=groupMarket(source)!
 const lines=raw.split(/\r?\n/).map(s=>s.replace(/^[\s\p{Extended_Pictographic}\uFE0F*~_•–—-]+|[\s\p{Extended_Pictographic}\uFE0F*~_•–—-]+$/gu,'').trim()).filter(Boolean)
 const noise=/https?:\/\/|www\.|@|^\+?\d[\d ()-]{7,}$|^\[\d|R\$|\bBRL\b|\b\d+\s*%|\b(?:off|compre aqui|buy now|achado incr[ií]vel|achadinho imperd[ií]vel|pre[cç]o imperd[ií]vel|super oferta|oferta imperd[ií]vel|oferta do dia)\b|^(?:de|por|pre[cç]o|cupom|coupon|cupón|gutschein|compre|link|desconto|promo[cç][aã]o|oferta|confira|aproveite|frete|agora)\s*[:!]/i
 const names:string[]=[]
 for(const line of lines){if(noise.test(line)){if(names.length)break;continue}if(!/\p{L}/u.test(line))continue;names.push(line.replace(/^(?:produto|nome|product|nombre|produit|produkt|prodotto|t[ií]tulo)\s*:\s*/i,''));if(names.join(' ').length>=160)break}
 const title=groupTitle(names.join(' '))
 // Exact, complete price lines only: never extract one endpoint of a range.
 const values=(re:RegExp)=>{const ns=lines.map(s=>s.replace(/[*~_]/g,'').trim().match(re)).filter((x):x is RegExpMatchArray=>!!x).map(x=>observedPrice(x[1])).filter((x):x is number=>x!==null);return new Set(ns).size===1?ns[0]:null}
 const offered=lines.map(s=>s.replace(/[*~_]/g,'').trim().match(/^(?:(?:por|pre[cç]o(?: atual| divulgado)?|agora|now|price|precio|prix|preis|prezzo)\s*:?\s*)?((?:R\$|BRL).+)$/i)).filter((m):m is RegExpMatchArray=>!!m).map(m=>parseOfferPrice(m[1]));
 const distinct=new Map(offered.filter(p=>p.price!==null||p.price_min!=null).map(p=>[JSON.stringify(p),p]));const chosen:ReturnType<typeof parseOfferPrice>=distinct.size===1?[...distinct.values()][0]:{price:null};const price=chosen.price;
 const old=values(/^(?:de|antes|was|previous|avant|statt|prima)\s*:?\s*(?:R\$|BRL)\s*([\d.,]+)$/i)
 return {source,title,market,category:groupCategory(title),...chosen,price,price_min:chosen.price_min??null,price_max:chosen.price_max??null,previous:old!==null&&price!==null&&old>price?old:null}
}
// An exact BRL amount only. A range, foreign currency, or unlabelled amount is not a confirmed BRL price.
export function groupPreviewPrice(raw:unknown){if(typeof raw!=='string')return null;const m=raw.trim().match(/^(?:BRL|R\$)\s*(\d[\d.,]*)$/i);return m?observedPrice(m[1]):null}
// Do not request preview data for an ambiguous short link or a selected variant.
export function groupCanPreview(source:string){const k=groupPriceKey(source);if(k&&k.endsWith('?[]')&&collectiveIdentity(source,'BR',catalogHosts))return true;const market=groupMarket(source);if(market!=='magalu'&&market!=='tiktok')return false;const u=new URL(source);if(u.search||u.hash)return false;return market==='magalu'?/^\/[^/]+\/p\/[a-z0-9]{5,32}\/(?:[^/]+\/){1,2}$/i.test(u.pathname):/^\/(?:view\/product|product)\/\d{5,30}\/?$/.test(u.pathname)}
export function validateGroupPost(a:Record<string,unknown>){
 const source=typeof a.source==='string'?groupSource(a.source):null,title=typeof a.title==='string'?a.title.trim():''
 if(!source||!title||title.length>160||groupTitle(title)!==title||!groupCategories.some(c=>c!=='all'&&c===a.category)||a.rights!==true)return null
 const value=validOfferPrice({price:a.price==null?null:observedPrice(a.price),price_min:a.price_min==null?null:observedPrice(a.price_min),price_max:a.price_max==null?null:observedPrice(a.price_max)}),previous=a.previous==null?null:observedPrice(a.previous)
 if(!value||a.price!=null&&value.price===null||a.price_min!=null&&value.price_min==null||a.price_max!=null&&value.price_max==null||a.previous!=null&&previous===null||previous!==null&&(value.price===null||previous<=value.price))return null
 return {source,market:groupMarket(source),title,category:a.category,...value,previous,title_pending:a.title_pending===true}
}
export function validateGroupOwn(source:string,own:string,coupon:string,confirmed:boolean){return confirmed&&groupOwn(source,own)&&(!coupon||!!cleanCoupon(coupon))}
export function groupMoney(n:number,locale:string){return new Intl.NumberFormat(locale,{style:'currency',currency:'BRL'}).format(n)}
export function groupDiscount(price:number|null,previous:number|null){return price!==null&&previous!==null&&previous>price?Math.round(100*(previous-price)/previous):null}
