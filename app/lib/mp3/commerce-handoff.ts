import {normalizarIdioma,IDIOMAS} from '../i18n-global/idiomas'
import {inspectProductUrl} from './commerce-url'
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export function handoffId(hash:string):string|null{const p=new URLSearchParams(hash.replace(/^#/,''));const id=p.get('commerceProduct'),shop=p.get('shopOffer');if(shop&&uuid.test(shop)&&p.getAll('shopOffer').length===1&&!id)return 'shop-'+shop.toLowerCase();return id&&uuid.test(id)&&p.getAll('commerceProduct').length===1&&!shop?id.toLowerCase():null}
export function handoffSuffix(id:string){return id.startsWith('shop-')&&uuid.test(id.slice(5))?'#shopOffer='+encodeURIComponent(id.slice(5)):uuid.test(id)?'#commerceProduct='+encodeURIComponent(id):''}
export type HandoffProduct={id:string;title:string;body:string;url:string;image:string|null;price:string|null;customImage:boolean;galleryCover?:boolean;b79?:boolean}
// The authenticated Commerce endpoint checks owner, active pilot and paid plan.
export async function loadHandoff(id:string,token:string,signal?:AbortSignal):Promise<HandoffProduct|null>{
 if(!token)return null;if(id.startsWith('shop-')&&uuid.test(id.slice(5)))return loadShopHandoff(id.slice(5),token,signal);if(!uuid.test(id))return null
 const res=await fetch('/api/mp3/commerce?mode=handoff&id='+encodeURIComponent(id),{headers:{Authorization:'Bearer '+token},cache:'no-store',signal})
 if(!res.ok)return null
 const d=await res.json();if(d?.ok!==true||!Array.isArray(d.links)||!Array.isArray(d.catalog))return null
 const p=d.links.find((x:unknown)=>!!x&&typeof x==='object'&&(x as {id?:unknown}).id===id) as {id:string;title:unknown;body:unknown;original_url:unknown;state:unknown;catalog_item_id:unknown;publishImage?:unknown;price?:unknown;customImage?:unknown;galleryCover?:unknown}|undefined
 if(!p||p.state!=='active'||typeof p.title!=='string'||!p.title.trim()||typeof p.body!=='string'||typeof p.original_url!=='string'||!inspectProductUrl(p.original_url))return null
 const c=d.catalog.find((x:{id?:unknown;destino_url?:unknown})=>x?.id===p.catalog_item_id&&x.destino_url===p.original_url) as {image?:unknown;price?:unknown}|undefined
 // Only use image already vetted by the owner-scoped Commerce API.
 const image=p.galleryCover===true||p.customImage===true?null:typeof p.publishImage==='string'&&p.publishImage.startsWith('https://')?p.publishImage:typeof c?.image==='string'&&c.image.startsWith('https://')?c.image:null
 const price=typeof p.price==='string'?p.price:typeof c?.price==='string'?c.price:null
 return {id,title:p.title,body:p.body,url:p.original_url,image,price,customImage:p.galleryCover===true||p.customImage===true,galleryCover:p.galleryCover===true,b79:d.tools?.b79===true}
}
const copy={
 promote:['Divulgar','Promote','Difundir','Diffuser','Bewerben','Promuovi'],
 feed:['Publicar no Feed','Post to Feed','Publicar en el Feed','Publier dans le Feed','Im Feed posten','Pubblica nel Feed'],
 mini:['Adicionar à MiniPage','Add to MiniPage','Añadir a MiniPage','Ajouter à MiniPage','Zur MiniPage hinzufügen','Aggiungi a MiniPage'],
 choose:['Escolha um catálogo para este produto.','Choose a catalog for this product.','Elige un catálogo para este producto.','Choisissez un catalogue pour ce produit.','Wähle einen Katalog für dieses Produkt.','Scegli un catalogo per questo prodotto.'],
 review:['Revise antes de publicar. O novo item começa oculto; ative-o e salve quando estiver pronto.','Review before publishing. The new item starts hidden; enable it and save when ready.','Revisa antes de publicar. El nuevo artículo empieza oculto; actívalo y guarda cuando esté listo.','Vérifiez avant de publier. Le nouvel article est masqué ; activez-le et enregistrez-le quand vous êtes prêt.','Prüfe vor dem Veröffentlichen. Der neue Artikel ist zunächst verborgen; aktiviere und speichere ihn, wenn er fertig ist.','Controlla prima di pubblicare. Il nuovo articolo è nascosto; attivalo e salvalo quando è pronto.'],
 unavailable:['Produto indisponível. Volte a Oportunidades e confira se está ativo.','Product unavailable. Return to Opportunities and check that it is active.','Producto no disponible. Vuelve a Oportunidades y comprueba que esté activo.','Produit indisponible. Retournez dans Opportunités et vérifiez qu’il est actif.','Produkt nicht verfügbar. Prüfe unter Chancen, ob es aktiv ist.','Prodotto non disponibile. Torna in Opportunità e verifica che sia attivo.'],
 existing:['Este link já está no seu catálogo. Revise o item existente, sem criar outro.','This link is already in your catalog. Review the existing item instead of creating another.','Este enlace ya está en tu catálogo. Revisa el artículo existente sin crear otro.','Ce lien est déjà dans votre catalogue. Vérifiez l’article existant sans en créer un autre.','Dieser Link ist bereits in deinem Katalog. Prüfe den vorhandenen Artikel, ohne einen neuen anzulegen.','Questo link è già nel catalogo. Controlla l’articolo esistente senza crearne un altro.'],
 openExisting:['Abrir item existente','Open existing item','Abrir artículo existente','Ouvrir l’article existant','Vorhandenen Artikel öffnen','Apri articolo esistente'],
 back:['Voltar a Oportunidades','Back to Opportunities','Volver a Oportunidades','Retour à Opportunités','Zurück zu Chancen','Torna a Opportunità'],
 disclosure:['Link de divulgação; pode gerar comissão.','Promotional link; may earn commission.','Enlace promocional; puede generar comisión.','Lien promotionnel ; peut générer une commission.','Werbelink; kann Provision bringen.','Link promozionale; può generare commissioni.']
} as const
export function handoffText(locale:unknown,key:keyof typeof copy){return copy[key][IDIOMAS.indexOf(normalizarIdioma(locale))]}

async function loadShopHandoff(id:string,token:string,signal?:AbortSignal):Promise<HandoffProduct|null>{
 const res=await fetch('/api/mp3/offer-group',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},cache:'no-store',signal,body:JSON.stringify({op:'handoff',id})});if(!res.ok)return null;const d=await res.json(),p=d.handoff;if(d.ok!==true||p?.id!==id||typeof p.title!=='string'||!inspectProductUrl(p.url))return null;
 return {id,title:p.title.slice(0,120),body:'',url:p.url,image:typeof p.image==='string'?p.image:null,price:typeof p.price==='number'?new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(p.price):null,customImage:false,b79:false};
}
