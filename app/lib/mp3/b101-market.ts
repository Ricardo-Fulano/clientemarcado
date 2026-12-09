// Only the shared-offer module. Never synthesize commission parameters.
export const sharedShops=['shopee','mercadolivre','tiktok'] as const
export function sharedShop(value:unknown):value is typeof sharedShops[number]{return sharedShops.some(m=>m===value)}
export function extraProduct(raw:unknown){
 if(typeof raw!=='string'||raw.length>2048)return null
 try{const u=new URL(raw);if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash)return null
 const h=u.hostname,p=u.pathname;let id:string|undefined,market:string;
 if(['mercadolivre.com.br','www.mercadolivre.com.br','produto.mercadolivre.com.br'].includes(h)){
  market='mercadolivre';id=p.match(/^\/(MLB-?\d+)(?:-[^/]+)?\/?$/i)?.[1]||p.match(/^\/(?:[^/]+\/)?p\/(MLB\d+)\/?$/i)?.[1];
  if(id)id=id.replace('-','').toUpperCase()
 }else if(['www.tiktok.com','tiktok.com','shop.tiktok.com','www.tiktokshop.com','tiktokshop.com'].includes(h)){
  market='tiktok';id=p.match(/^\/(?:view\/product|product)\/(\d{5,30})\/?$/)?.[1]||p.match(/^\/br\/pdp\/(?:[^/]+\/)?(\d{5,30})\/?$/)?.[1]
 }else return null
 return id?{market,id}:null
 }catch{return null}
}
