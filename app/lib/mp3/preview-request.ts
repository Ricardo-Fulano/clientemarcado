// Keep the commercial URL untouched. Only the public preview request is normalized.
import {inspectProductUrl} from './commerce-url'
import {validarUrlExterna,type ResultadoUrl} from '../seguranca/url-externa'
type Product=NonNullable<ReturnType<typeof inspectProductUrl>>
const denied:ResultadoUrl={ok:false,motivo:'host'}
const mlHosts=new Set(['mercadolivre.com.br','www.mercadolivre.com.br','produto.mercadolivre.com.br'])
function mlIdentity(u:URL){
 const up=u.pathname.match(/\/up\/(MLBU\d{1,24})\/?$/i)?.[1]?.toUpperCase()||null
 const catalog=u.pathname.match(/\/p\/(MLB\d{1,24})\/?$/i)?.[1]?.toUpperCase()||null
 const item=u.pathname.match(/^\/(MLB-?\d{1,24})(?:-[^/]+)?\/?$/i)?.[1]?.replace('-','').toUpperCase()||null
 const filters=u.searchParams.getAll('pdp_filters'), selected=filters.length===1?filters[0].match(/^item_id:(MLB-?\d{1,24})$/i)?.[1]?.replace('-','').toUpperCase()||null:null
 const valid=filters.length===0||((!!up||!!catalog)&&!!selected)
 return {up,catalog,item,selected,valid}
}
export function previewRequest(product:Product,hosts:ReadonlySet<string>){
 const origin=new URL(product.url),initial=new URL(product.url),host=origin.hostname.toLowerCase()
 let refusal='none'
 const reject=(why:string):ResultadoUrl=>{refusal=why;return denied}
 const ml=product.market==='mercadolivre'&&mlHosts.has(host),id=mlIdentity(origin)
 initial.search='';initial.hash=''
 if(ml&&id.valid&&id.selected)initial.searchParams.set('pdp_filters','item_id:'+id.selected)
 function validate(s:string):ResultadoUrl{
  const r=validarUrlExterna(s);if(!r.ok){refusal='invalid_external_url';return r}
  if(r.ehIp||r.url.port||r.url.protocol!=='https:'||!hosts.has(r.hostname.toLowerCase())||r.url.hash)return reject('destination_not_approved')
  if(ml){
   if(!mlHosts.has(r.hostname.toLowerCase())||!id.valid)return reject('invalid_product_selector')
   const next=mlIdentity(r.url);if(!next.valid)return reject('invalid_redirect_selector')
   // Do not turn arbitrary redirect URLs into fetchable pages. Same product identity only.
   const same=!!(id.up&&id.up===next.up||id.catalog&&id.catalog===next.catalog||id.item&&id.item===next.item)
   const selectedItem=!!id.selected&&id.selected===next.item
   const exactPath=r.hostname.toLowerCase()===host&&r.url.pathname===initial.pathname
   if(!same&&!selectedItem&&!exactPath)return reject('different_product_or_nonproduct_path')
   if(id.selected&&!selectedItem&&next.selected!==id.selected)return reject('selected_offer_changed')
   if(!id.selected&&next.selected)return reject('unexpected_offer_selector')
   // Only the explicitly verified product selector may be sent; no credentials, tracking or other query values.
   r.url.search='';if(next.selected)r.url.searchParams.set('pdp_filters','item_id:'+next.selected)
   return r
  }
  if(r.url.search)return reject('unexpected_query')
  if(product.market==='shopee'&&product.externalId){if(inspectProductUrl(r.url.href)?.externalId!==product.externalId)return reject('different_product')}
  else if(r.hostname.toLowerCase()!==host||r.url.pathname!==initial.pathname)return reject('different_path')
  return r
 }
 return {url:initial.href,validate,refusal:()=>refusal}
}
