// B62: local, deterministic detection only. No request, redirects or rewriting.
const marketplaces=['shopee','amazon','mercadolivre','aliexpress','tiktok','other'] as const
export type Market=typeof marketplaces[number]
const hostGroups:Record<Exclude<Market,'other'>,string[]>={shopee:['shopee.com','shopee.com.br','shopee.sg','shopee.co.id','shopee.co.th','shopee.com.my','shopee.ph','shopee.vn','shopee.com.mx','shopee.com.co','shp.ee'],amazon:['amazon.com','amazon.com.br','amazon.co.uk','amazon.de','amazon.fr','amazon.it','amazon.es','amazon.ca','amazon.com.mx','amazon.co.jp','amazon.in','amazon.com.au','amazon.nl','amazon.se','amazon.pl','amazon.sg','amazon.ae','amazon.sa','amzn.to'],mercadolivre:['mercadolivre.com.br','mercadolibre.com','mercadolibre.com.mx','mercadolibre.com.ar','mercadolibre.com.co','mercadolibre.cl','mercadolibre.com.pe','mercadolibre.com.uy','meli.la'],aliexpress:['aliexpress.com','aliexpress.us','aliexpress.ru'],tiktok:['tiktok.com','tiktokshop.com']}
const controls=/[\u0000-\u001f\u007f\s\\]/u
function hostMatch(host:string,root:string){return host===root||host.endsWith('.'+root)}
export function inspectProductUrl(raw:unknown){
 if(typeof raw!=='string'||raw.length<10||raw.length>2048||new TextEncoder().encode(raw).length>2048||controls.test(raw)||!raw.startsWith('https://')||/%(?:0[0-9a-f]|1[0-9a-f]|7f)/i.test(raw))return null
 try{const url=new URL(raw),host=url.hostname.toLowerCase();if(url.protocol!=='https:'||url.username||url.password||url.port||!host.includes('.')||!/[a-z]$/.test(host)||host.endsWith('.local')||host.endsWith('.localhost')||host.endsWith('.internal')||host.endsWith('.test')||host.endsWith('.invalid')||host.endsWith('.example'))return null
  const market=(Object.keys(hostGroups) as Exclude<Market,'other'>[]).find(k=>hostGroups[k].some(root=>hostMatch(host,root)))||'other';const path=url.pathname;let externalId:string|null=null
  if(market==='amazon')externalId=path.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})(?:\/|$)/i)?.[1]?.toUpperCase()||null
  if(market==='shopee'){const match=path.match(/\/product\/(\d{1,24})\/(\d{1,24})(?:\/|$)/)||path.match(/-i\.(\d{1,24})\.(\d{1,24})(?:\/|$)/);if(match)externalId=match[1]+':'+match[2]}
  if(market==='mercadolivre')externalId=path.match(/(?:^|\/|-)(ML[A-Z])-?(\d{1,24})(?:[-/]|$)/i)?.slice(1,3).join('').toUpperCase()||null
  if(market==='aliexpress')externalId=path.match(/\/item\/(\d{1,24})\.html$/)?.[1]||null
  if(market==='tiktok'&&['www.tiktok.com','tiktok.com','shop.tiktok.com','www.tiktokshop.com','tiktokshop.com'].includes(host))externalId=path.match(/^\/(?:view\/product|product)\/(\d{5,30})\/?$/)?.[1]||path.match(/^\/br\/pdp\/(?:[^/]+\/)?(\d{5,30})\/?$/)?.[1]||null
  // Short links and unknown formats are deliberately not expanded or deduplicated.
  return {url:raw,market,externalId}
 }catch{return null}
}
