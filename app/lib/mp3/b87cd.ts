import {collectiveIdentity,catalogHosts} from './b80a-identity'
import {type Identity} from './b80bc-link'
export const categoryRules = [
 ['baby','bebe|baby|maternidade|fralda|mamadeira|chupeta|berco'],
 ['pets','pet|cachorro|gato|racao|coleira|aquario'],
 ['beauty','maquiagem|batom|perfume|shampoo|creme|beleza|esmalte|secador'],
 ['tech','iphone|celular|smartphone|notebook|tablet|fone|bluetooth|teclado|mouse|monitor|carregador|computador'],
 ['sports','esporte|academia|whey|halter|bicicleta|fitness|creatina'],
 ['fashion','vestido|camiseta|calca|blusa|tenis|sapato|bolsa|bone|roupa|moda'],
 ['home','casa|cozinha|organizador|air fryer|geladeira|liquidificador|panela|luminaria|aspirador|decoracao|toalha|cama|mesa']
] as const
export function inferCategory(title:string){const s=title.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();return categoryRules.find(([,words])=>new RegExp('(?:^|[^a-z0-9])(?:'+words+')(?:$|[^a-z0-9])').test(s))?.[0]||'other'}
// URLs are shared separately, never fetched or appended to an affiliate product link.
export function couponUrl(raw:unknown,market:string):string|null {
 if(typeof raw!=='string'||raw.length>1024||raw!==raw.trim()||/[\s<>"'\\\u0000-\u001f\u007f]/.test(raw))return null
 try{const u=new URL(raw);if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash)return null
 const hosts=market==='shopee'?['shopee.com.br','www.shopee.com.br']:market==='mercadolivre'?['mercadolivre.com.br','www.mercadolivre.com.br','produto.mercadolivre.com.br']:market==='amazon'?['amazon.com.br','www.amazon.com.br']:[]
 if(!hosts.includes(u.hostname)||u.pathname==='/'||[...u.searchParams.keys()].some(k=>/^(url|redirect|redirect_uri|next|return|return_url|target|dest|destination|continue)$/i.test(k)))return null
 return raw}catch{return null}
}
export function observedPrice(raw:unknown):number|null {
 if(typeof raw==='number')return Number.isFinite(raw)&&raw>0&&raw<=1000000?Math.round(raw*100)/100:null
 if(typeof raw!=='string')return null
 let s=raw.trim().replace(/^R\$\s*/, '').replace(/\u00a0/g,'').trim()
 if(/^\d{1,3}(?:\.\d{3})+,\d{2}$/.test(s))s=s.replace(/\./g,'').replace(',','.')
 else if(/^\d+,\d{1,2}$/.test(s))s=s.replace(',','.')
 else if(!/^\d+(?:\.\d{1,2})?$/.test(s))return null
 return observedPrice(Number(s))
}
export type LibrarySeed={title:string;original_url:string;country:string;price?:string|null;image?:string|null}
export function seedRow(p:LibrarySeed){return [p.original_url,p.title.replace(/[\t\r\n]/g,' '),observedPrice(p.price)??'','','','','',inferCategory(p.title)].join('\t')}
export function libraryMatch(products:readonly LibrarySeed[],id:Identity){return products.find(p=>{const v=collectiveIdentity(p.original_url,p.country,catalogHosts);return v?.market===id.marketplace&&v.external===id.external&&v.country===id.country})}
export function parseBatch(text:string,category:string,hours:number,rights:boolean){
 const rows=text.split(/\r?\n/).filter(s=>s.trim());if(!rows.length||rows.length>20)return null
 const result=rows.map(row=>{const cells=row.split('\t');if(cells.length<2||cells.length>9)return null;const [url,title,price,previous,commission,coupon,extra,cat,redeem]=cells;const numeric=(v:string|undefined)=>v?.trim()?observedPrice(v):null;const values=[price,previous,commission,extra].map(numeric);if([price,previous,commission,extra].some((v,i)=>v?.trim()&&values[i]===null))return null;return {url:url.trim(),title:title.trim(),price:values[0],previous:values[1],commission:values[2],coupon:coupon?.trim()||null,extra:values[3],category:cat?.trim()||(category==='auto'?inferCategory(title):category),redeem:redeem?.trim()||null,hours,rights}})
 return result.some(x=>!x)?null:result
}
