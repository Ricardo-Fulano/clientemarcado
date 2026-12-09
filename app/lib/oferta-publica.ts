import 'server-only'
import { createClient } from '@supabase/supabase-js'
import { podeUsarCatalogo, obterLimiteCatalogos } from './planos'
import { groupMarket } from './mp3/b88-group'
import type { Idioma } from './i18n-publico'

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const SLUG=/^[a-z0-9][a-z0-9_-]{0,79}$/i
const names={shopee:'Shopee',mercadolivre:'Mercado Livre',tiktok:'TikTok Shop'} as const
export type OfertaPublica={title:string,price:string|null,image:string|null,url:string,shop:string,slug:string,id:string}
export const ofertaTextos:Record<Idioma,{buy:string,back:string,note:string,disclosure:string,priceMissing:string}>={
 pt:{buy:'Ver oferta na loja',back:'Ver MiniPage',note:'Preço divulgado, sujeito a alteração. Confira as condições na loja.',disclosure:'Publicidade · Pode conter link de afiliado',priceMissing:'Consulte o preço na loja'},
 en:{buy:'View deal at store',back:'View MiniPage',note:'Listed price may change. Check the store for terms.',disclosure:'Advertisement · May contain an affiliate link',priceMissing:'Check price at store'},
 es:{buy:'Ver oferta en la tienda',back:'Ver MiniPage',note:'Precio publicado sujeto a cambios. Consulta las condiciones en la tienda.',disclosure:'Publicidad · Puede contener un enlace de afiliado',priceMissing:'Consulta el precio en la tienda'},
 fr:{buy:'Voir l’offre en boutique',back:'Voir MiniPage',note:'Prix annoncé susceptible de changer. Vérifiez les conditions en boutique.',disclosure:'Publicité · Peut contenir un lien affilié',priceMissing:'Consultez le prix en boutique'},
 de:{buy:'Angebot im Shop ansehen',back:'MiniPage ansehen',note:'Angegebener Preis kann sich ändern. Bedingungen im Shop prüfen.',disclosure:'Werbung · Kann einen Affiliate-Link enthalten',priceMissing:'Preis im Shop prüfen'},
 it:{buy:'Vedi offerta nel negozio',back:'Vedi MiniPage',note:'Il prezzo indicato può variare. Verifica le condizioni nel negozio.',disclosure:'Pubblicità · Può contenere un link di affiliazione',priceMissing:'Verifica il prezzo nel negozio'},
}
export function ofertaId(raw:unknown):string|null{return typeof raw==='string'&&UUID.test(raw)?raw:null}
function imageUrl(raw:unknown):string|null{if(typeof raw!=='string'||raw.length>2048)return null;try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port?raw:null}catch{return null}}
function textValue(raw:unknown,max:number){return typeof raw==='string'?raw.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,max):''}
// Read ONLY already-public catalog items. No service-role, no access to shared or personal offer tables.
export function ofertaFromCatalog(slug:string,id:string,item:Record<string,unknown>):OfertaPublica|null{
 if(!SLUG.test(slug)||!ofertaId(id)||item.id!==id||item.tipo_destino!=='link'||typeof item.destino_url!=='string')return null
 const market=groupMarket(item.destino_url);if(market!=='shopee'&&market!=='mercadolivre'&&market!=='tiktok')return null
 const title=textValue(item.titulo,120);if(!title)return null
 const mode=item.preco_exibicao||'mostrar';let price:string|null=null
 if(mode==='texto_personalizado')price=textValue(item.preco_texto_personalizado,80)||null
 else if(mode==='mostrar'&&typeof item.preco==='number'&&Number.isFinite(item.preco)&&item.preco>0)price=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(item.preco)
 return {slug,id,title,price,image:imageUrl(item.imagem_url),url:item.destino_url,shop:names[market]}
}
export async function buscarOfertaPublica(slug:string,id:unknown):Promise<OfertaPublica|null>{
 if(process.env.MP3_OFERTA_PUBLICA_PILOTO!=='true'||!SLUG.test(slug)||!ofertaId(id))return null
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;if(!url||!key)return null
 try{
  // Same anonymous access policy as /[slug]. A fresh client cannot inherit a panel session.
  const c=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
  const {data:p,error:pe}=await c.from('perfis_publicos').select('user_id,plano_tipo').eq('slug',slug).maybeSingle()
  if(pe||!p||!podeUsarCatalogo(p.plano_tipo)||obterLimiteCatalogos(p.plano_tipo)!==Infinity)return null
  const {data:i,error:ie}=await c.from('pagina_catalogo_itens').select('id,catalogo_id,titulo,preco,preco_exibicao,preco_texto_personalizado,imagem_url,tipo_destino,destino_url').eq('user_id',p.user_id).eq('id',id as string).eq('ativo',true).maybeSingle()
  if(ie||!i)return null
  const {data:cat,error:ce}=await c.from('pagina_catalogos').select('id').eq('user_id',p.user_id).eq('id',i.catalogo_id).eq('ativo',true).maybeSingle()
  if(ce||!cat)return null
  return ofertaFromCatalog(slug,id as string,i)
 }catch{return null}
}
export function ofertaCanonical(o:OfertaPublica){return 'https://minipage.pro/'+encodeURIComponent(o.slug)+'?catalogo='+encodeURIComponent(o.id)}
