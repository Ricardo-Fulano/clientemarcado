// Minhas Lojas: use the authenticated catalog path already used in the panel.
// No service role, image transfer, new SQL or Smart Import.
import {supabase} from '../supabase'
import {podeUsarCatalogo} from '../planos'
import {shopOwn} from './b90-shops'
import {offerPriceLabel,hasOfferPrice} from './b94-offer-price'
import type {GroupPost} from './b88-group'
export type CatalogChoice={id:string;titulo:string}
export type CatalogResult='added'|'existing'|'hidden'
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
async function authorized(actor:string){
 const {data:{user},error}=await supabase.auth.getUser();if(error||user?.id!==actor)throw Error('session')
 const {data:profile,error:pe}=await supabase.from('perfis').select('plano_tipo').eq('user_id',actor).maybeSingle()
 if(pe||!podeUsarCatalogo(profile?.plano_tipo))throw Error('plan')
}
export async function listOfferCatalogs(actor:string):Promise<CatalogChoice[]>{
 await authorized(actor)
 const {data,error}=await supabase.from('pagina_catalogos').select('id,titulo').eq('user_id',actor).eq('ativo',true).order('ordem')
 if(error)throw Error('catalog')
 return (data||[]).filter(x=>typeof x.id==='string'&&uuid.test(x.id)&&typeof x.titulo==='string')
}
export async function addOfferToCatalog(actor:string,catalog:string,offer:GroupPost,h:Record<string,unknown>,locale:string,disclosure:string,more:string,couponLabel:string):Promise<CatalogResult>{
 if(!uuid.test(catalog)||!uuid.test(offer.id)||!(Date.parse(offer.expires)>Date.now())||!h||h.id!==offer.id||h.source!==offer.source||typeof h.url!=='string'||h.url!==offer.ownUrl||!shopOwn(offer.source,h.url,offer.source===h.url)||typeof h.title!=='string'||!h.title.trim())throw Error('offer')
 const url=h.url,title=h.title.trim().slice(0,120),coupon=typeof h.coupon==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(h.coupon)?h.coupon:null
 await authorized(actor)
 const {data:target,error:ce}=await supabase.from('pagina_catalogos').select('id').eq('user_id',actor).eq('id',catalog).eq('ativo',true).maybeSingle()
 if(ce||!target)throw Error('catalog')
 // Do not overwrite or activate an existing item, including one in another catalog.
 const {data:old,error:oe}=await supabase.from('pagina_catalogo_itens').select('id,ativo,catalogo_id').eq('user_id',actor).eq('destino_url',url).limit(100)
 if(oe)throw Error('catalog')
 if(old?.length)return old.some(x=>x.ativo&&x.catalogo_id===catalog)?'existing':'hidden'
 const {data:last,error:le}=await supabase.from('pagina_catalogo_itens').select('ordem').eq('user_id',actor).eq('catalogo_id',catalog).order('ordem',{ascending:false}).limit(1)
 if(le)throw Error('catalog')
 // B94 handoff carries exact price, but omits range fields. Reuse the displayed saved snapshot for ranges only.
 const snapshot=typeof h.price==='number'&&Number.isFinite(h.price)&&h.price>0?{price:h.price}:h.price===null&&offer.price===null?{price:null,price_min:offer.price_min,price_max:offer.price_max}:{price:null}
 const price=hasOfferPrice(snapshot)?offerPriceLabel(snapshot,locale):null
 // Image comes only from the authenticated handoff, already filtered by B94.
 const image=typeof h.image==='string'&&h.image.startsWith('https://')?h.image:null
 const {data:{user},error:ue}=await supabase.auth.getUser();if(ue||user?.id!==actor)throw Error('session')
 const {data:saved,error:se}=await supabase.from('pagina_catalogo_itens').insert({user_id:actor,catalogo_id:catalog,titulo:title,descricao_curta:coupon?couponLabel+': '+coupon:null,descricao_completa:disclosure,preco:null,preco_exibicao:price?'texto_personalizado':'nao_mostrar',preco_texto_personalizado:price,preco_anterior:null,selo_tipo:null,selo_texto:null,imagem_url:image,botao_texto:more,tipo_destino:'link',destino_url:url,whatsapp:null,mensagem_whatsapp:null,ativo:true,ordem:Math.max(-1,Number(last?.[0]?.ordem??-1)||0)+1}).select('id').single()
 if(se||!saved?.id)throw Error('catalog')
 return 'added'
}
