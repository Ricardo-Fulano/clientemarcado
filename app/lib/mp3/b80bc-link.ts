import {collectiveIdentity,catalogHosts} from './b80a-identity'
export type Identity={marketplace:string;country:string;external:string;host:string}
export function canonicalProduct(p:Identity):string|null{
 if(p.country!=='BR'||!catalogHosts.some(h=>h===p.host))return null
 if(p.marketplace==='amazon'&&/^[A-Z0-9]{10}$/.test(p.external)&&['amazon.com.br','www.amazon.com.br'].includes(p.host))return `https://${p.host}/dp/${p.external}`
 if(p.marketplace==='shopee'&&/^\d{1,24}:\d{1,24}$/.test(p.external)&&['shopee.com.br','www.shopee.com.br'].includes(p.host))return `https://${p.host}/product/${p.external.replace(':','/')}`
 if(p.marketplace==='mercadolivre'&&/^MLB\d{1,24}$/.test(p.external)&&p.host==='produto.mercadolivre.com.br')return `https://${p.host}/MLB-${p.external.slice(3)}`
 return null
}
export function matchesProduct(raw:unknown,p:Identity):boolean{
 if(!canonicalProduct(p))return false
 const i=collectiveIdentity(raw,p.country,catalogHosts)
 return !!i&&i.market===p.marketplace&&i.external===p.external
}
export const marketNames:Record<string,string>={amazon:'Amazon',shopee:'Shopee',mercadolivre:'Mercado Livre'}
