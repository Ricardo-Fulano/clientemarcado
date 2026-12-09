import {inspectProductUrl} from './commerce-url'
import {collectiveIdentity,catalogHosts} from './b80a-identity'
import {canonicalProduct} from './b80bc-link'
import {cleanCoupon} from './b87b'
import {IDIOMAS,normalizarIdioma} from '../i18n-global/idiomas'
const labels={
 newOffer:['Nova oferta','New offer','Nueva oferta','Nouvelle offre','Neues Angebot','Nuova offerta'],
 saveOffer:['Salvar oferta','Save offer','Guardar oferta','Enregistrer l’offre','Angebot speichern','Salva offerta'],
 generate:['Gerar meu link','Generate my link','Generar mi enlace','Créer mon lien','Meinen Link erstellen','Genera il mio link'],
 copySource:['Copiar link do produto','Copy product link','Copiar enlace del producto','Copier le lien produit','Produktlink kopieren','Copia link prodotto'],
 copied:['Link copiado','Link copied','Enlace copiado','Lien copié','Link kopiert','Link copiato'],
 copyFailed:['Copie o endereço na página do produto.','Copy the address on the product page.','Copia la dirección en la página del producto.','Copiez l’adresse sur la page produit.','Adresse auf der Produktseite kopieren.','Copia l’indirizzo nella pagina prodotto.'],
 openSource:['Abrir produto original','Open original product','Abrir producto original','Ouvrir le produit original','Originalprodukt öffnen','Apri prodotto originale'],
 assisted:['Gere o link no portal oficial e cole o resultado aqui. A comissão depende da loja.','Generate the link on the official portal and paste it here. Commission depends on the store.','Genera el enlace en el portal oficial y pégalo aquí. La comisión depende de la tienda.','Créez le lien sur le portail officiel et collez-le ici. La commission dépend de la boutique.','Link im offiziellen Portal erstellen und hier einfügen. Provision hängt vom Shop ab.','Genera il link nel portale ufficiale e incollalo qui. La commissione dipende dal negozio.'],
 unsupported:['Use o gerador oficial da sua conta e cole seu link.','Use your account’s official generator and paste your link.','Usa el generador oficial de tu cuenta y pega tu enlace.','Utilisez le générateur officiel de votre compte et collez le lien.','Offiziellen Generator deines Kontos nutzen und Link einfügen.','Usa il generatore ufficiale del tuo account e incolla il link.'],
 coupon:['Adicionar meu cupom (opcional)','Add my coupon (optional)','Añadir mi cupón (opcional)','Ajouter mon coupon (facultatif)','Meinen Gutschein hinzufügen (optional)','Aggiungi il mio coupon (facoltativo)'],
 couponNote:['O código entra na legenda salva. Confira sua validade na loja.','The code is saved in the caption. Check validity at the store.','El código se guarda en el texto. Comprueba su validez en la tienda.','Le code est enregistré dans la légende. Vérifiez sa validité en boutique.','Code wird im Text gespeichert. Gültigkeit im Shop prüfen.','Il codice è salvato nella didascalia. Verifica la validità nel negozio.'],
 details:['Ajustar detalhes e fotos','Edit details and photos','Ajustar detalles y fotos','Ajuster détails et photos','Details und Fotos bearbeiten','Modifica dettagli e foto'],
 priceUnknown:['Preço indisponível na prévia','Price unavailable in preview','Precio no disponible en vista previa','Prix indisponible dans l’aperçu','Preis in Vorschau nicht verfügbar','Prezzo non disponibile in anteprima'],
 priceNote:['Preço informado; confira na loja.','Reported price; check at the store.','Precio informado; comprueba en la tienda.','Prix indiqué ; vérifiez en boutique.','Angegebener Preis; im Shop prüfen.','Prezzo indicato; verifica nel negozio.'],
 paste:['Cole um link de produto','Paste a product link','Pega un enlace de producto','Collez un lien produit','Produktlink einfügen','Incolla un link prodotto'],
 copyOffer:['Copiar oferta','Copy offer','Copiar oferta','Copier l’offre','Angebot kopieren','Copia offerta'],
 useSaved:['Usar meu link salvo','Use my saved link','Usar mi enlace guardado','Utiliser mon lien enregistré','Gespeicherten Link nutzen','Usa il mio link salvato'],
} as const
export function quickText(locale:unknown,k:keyof typeof labels){return labels[k][IDIOMAS.indexOf(normalizarIdioma(locale))]}
// Static official destinations only. No cookie access, requests, credential collection or conversion claims.
export function conversionPortal(original:string):string|null{
 const p=inspectProductUrl(original);if(!p)return null
 const h=new URL(original).hostname
 if(p.market==='shopee'&&(['shopee.com.br','www.shopee.com.br','s.shopee.com.br','shp.ee'].includes(h)))return 'https://affiliate.shopee.com.br/'
 if(p.market==='mercadolivre'&&(['mercadolivre.com.br','www.mercadolivre.com.br','produto.mercadolivre.com.br','meli.la'].includes(h)))return 'https://www.mercadolivre.com.br/l/afiliados-gerar-link'
 if(p.market==='amazon'&&(['amazon.com.br','www.amazon.com.br','amzn.to'].includes(h)))return 'https://associados.amazon.com.br/'
 return null
}
export function neutralLink(original:string){const i=collectiveIdentity(original,'BR',catalogHosts);return i?canonicalProduct({marketplace:i.market,country:i.country,external:i.external,host:i.host}):null}
// Saved coupon is an explicitly entered caption line, not a tracking parameter or a claim of automatic redemption.
const couponLine=/^[\s🎟️*_-]*(?:cupom|coupon|cupón|gutschein|codice coupon)\s*:\s*[^\r\n]*$/iu
export function removeCouponLines(body:string){return body.split(/\r?\n/).filter(x=>!couponLine.test(x)).join('\n').trim()}
const couponLabel=['Cupom','Coupon','Cupón','Coupon','Gutschein','Coupon'] as const
export function withSavedCoupon(body:string,code:unknown,locale:unknown):string{
 if(typeof code!=='string'||!code.trim())return body
 const valid=cleanCoupon(code.trim());if(!valid)throw Error('invalid_coupon')
 const line=couponLabel[IDIOMAS.indexOf(normalizarIdioma(locale))]+': '+valid
 return [removeCouponLines(body).slice(0,2000-line.length-1).trim(),line].filter(Boolean).join('\n')
}
export function savedOfferCaption(title:string,price:string|null|undefined,body:string|undefined,locale:unknown){return [title.trim(),price?.trim()?price.trim()+' · '+quickText(locale,'priceNote'):'',body?.trim()||''].filter(Boolean).join('\n').slice(0,3000)}
