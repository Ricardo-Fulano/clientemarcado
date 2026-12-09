import {inspectProductUrl} from './commerce-url'
// Pilot: exact Brazilian marketplace hosts and unambiguous product URLs only.
// No redirect resolution, query rewriting, media reuse, or affiliate generation.
export const catalogHosts=['amazon.com.br','www.amazon.com.br','shopee.com.br','www.shopee.com.br','produto.mercadolivre.com.br'] as const
const tracking=new Set(['tag','linkcode','camp','creative','creativeasin','ref','ref_','ascsubtag','subid','sub_id','affiliate_id','af_id','utm_source','utm_medium','utm_campaign','utm_content','utm_term','sp_atk','xptdk','matt_tool','matt_word','matt_source','matt_campaign_id','matt_ad_group_id','matt_match_type','matt_network','matt_device','matt_creative','matt_keyword','matt_ad_position','matt_ad_type','matt_merchant_id','matt_product_id','matt_product_partition_id','matt_target_id','gclid','fbclid'])
export function collectiveIdentity(raw:unknown,country:unknown,allowed:readonly string[]){
 const p=inspectProductUrl(raw);if(!p?.externalId||country!=='BR')return null
 const u=new URL(p.url);if(!catalogHosts.some(h=>h===u.hostname)||!allowed.includes(u.hostname)||u.hash)return null
 for(const k of u.searchParams.keys())if(!tracking.has(k.toLowerCase()))return null
 const path=u.pathname
 const exact=p.market==='amazon'&&/^\/(?:[^/]+\/)?(?:dp|gp\/product)\/[A-Z0-9]{10}\/?$/i.test(path)||p.market==='shopee'&&(/^\/product\/\d{1,24}\/\d{1,24}\/?$/.test(path)||/^\/[^/]+-i\.\d{1,24}\.\d{1,24}\/?$/.test(path))||p.market==='mercadolivre'&&u.hostname==='produto.mercadolivre.com.br'&&/^\/MLB-\d{1,24}(?:-[^/]+)?\/?$/i.test(path)
 if(!exact)return null
 return {market:p.market,country:'BR',external:p.externalId,host:u.hostname,url:p.url}
}
