import {inspectProductUrl} from './commerce-url'
import {collectiveIdentity,catalogHosts} from './b80a-identity'
import {cleanCoupon} from './b87b'
import {couponUrl} from './b87cd'
import {shareMessage} from './share-local'
import {removeCouponLines} from './b87m-quick'
import {IDIOMAS,normalizarIdioma} from '../i18n-global/idiomas'
// Only private, assisted external sharing. Never change the stored URL or collective identity.
const shortHosts:Record<string,string>={'s.shopee.com.br':'shopee','shp.ee':'shopee','amzn.to':'amazon','meli.la':'mercadolivre'}
export function privateLink(original:string,alternative:string):'same'|'manual'|null{
 const a=inspectProductUrl(original),b=inspectProductUrl(alternative);if(!a||!b||a.market==='other'||a.market!==b.market)return null
 if(alternative===original)return 'same'
 const x=collectiveIdentity(original,'BR',catalogHosts),y=collectiveIdentity(alternative,'BR',catalogHosts)
 if(x&&y)return x.market===y.market&&x.external===y.external?'same':null
 if(a.externalId&&b.externalId&&a.externalId!==b.externalId)return null
 const u=new URL(alternative),old=new URL(original)
 const isShort=(v:URL,market:string)=>shortHosts[v.hostname]===market&&!v.search&&!v.hash&&/^\/[A-Za-z0-9_-]{2,128}\/?$/.test(v.pathname)
 // If a short URL cannot be resolved locally, the user must compare the product manually.
 if(((x||a.externalId&&catalogHosts.some(h=>h===old.hostname))&&isShort(u,a.market))||(isShort(old,a.market)&&(!!y||isShort(u,a.market))))return 'manual'
 return null
}
const labels={
 title:['Meu link e cupom','My link and coupon','Mi enlace y cupón','Mon lien et coupon','Mein Link und Gutschein','Il mio link e coupon'],
 link:['Meu link de afiliado (opcional)','My affiliate link (optional)','Mi enlace de afiliado (opcional)','Mon lien affilié (facultatif)','Mein Partnerlink (optional)','Il mio link affiliato (facoltativo)'],
 original:['Deixe em branco para usar o link salvo.','Leave blank to use the saved link.','Deja vacío para usar el enlace guardado.','Laissez vide pour utiliser le lien enregistré.','Leer lassen, um den gespeicherten Link zu nutzen.','Lascia vuoto per usare il link salvato.'],
 coupon:['Cupom','Coupon','Cupón','Coupon','Gutschein','Coupon'],
 redeem:['Link de resgate (opcional)','Redemption link (optional)','Enlace de canje (opcional)','Lien de retrait (facultatif)','Einlöselink (optional)','Link di riscatto (facoltativo)'],
 invalid:['Link incompatível ou não reconhecido. Use um link oficial do mesmo produto.','Unsupported or mismatched link. Use an official link for the same product.','Enlace incompatible. Usa un enlace oficial del mismo producto.','Lien incompatible. Utilisez un lien officiel du même produit.','Link nicht kompatibel. Nutze einen offiziellen Link zum selben Produkt.','Link incompatibile. Usa un link ufficiale dello stesso prodotto.'],
 invalidCoupon:['Confira o código e o link de resgate.','Check the code and redemption link.','Revisa el código y enlace de canje.','Vérifiez le code et le lien de retrait.','Code und Einlöselink prüfen.','Controlla codice e link di riscatto.'],
 check:['Confirmei meu link, o mesmo produto e as condições do cupom.','I checked my link, the same product and coupon terms.','Confirmé mi enlace, el mismo producto y las condiciones del cupón.','J’ai vérifié mon lien, le même produit et les conditions du coupon.','Ich habe meinen Link, das gleiche Produkt und die Gutscheinbedingungen geprüft.','Ho verificato il mio link, lo stesso prodotto e le condizioni del coupon.'],
 manual:['Link curto: abra e confira o produto. A MiniPage não verificou o destino nem a comissão.','Short link: open and check the product. MiniPage has not verified the destination or commission.','Enlace corto: abre y comprueba el producto. MiniPage no verificó el destino ni la comisión.','Lien court : ouvrez et vérifiez le produit. MiniPage n’a pas vérifié la destination ni la commission.','Kurzlink öffnen und Produkt prüfen. MiniPage hat Ziel und Provision nicht geprüft.','Apri il link breve e verifica il prodotto. MiniPage non ha verificato destinazione o commissione.'],
 note:['Somente nesta divulgação externa. Seu cadastro não muda.','Only for this external share. Your saved product stays unchanged.','Solo en esta difusión externa. Tu producto guardado no cambia.','Uniquement pour ce partage externe. Le produit enregistré reste inchangé.','Nur für dieses externe Teilen. Das gespeicherte Produkt bleibt unverändert.','Solo per questa condivisione esterna. Il prodotto salvato non cambia.'],
 terms:['Confira a validade e as condições do cupom na loja.','Check coupon validity and terms at the store.','Comprueba la validez y condiciones del cupón en la tienda.','Vérifiez la validité et les conditions du coupon en boutique.','Gültigkeit und Gutscheinbedingungen im Shop prüfen.','Verifica validità e condizioni del coupon nel negozio.'],
 open:['Conferir meu link','Check my link','Comprobar mi enlace','Vérifier mon lien','Meinen Link prüfen','Verifica il mio link'],
 area:['Gerar link na Shopee','Generate link on Shopee','Generar enlace en Shopee','Créer un lien Shopee','Shopee-Link erstellen','Genera link Shopee'],
 reset:['Usar dados salvos','Use saved details','Usar datos guardados','Utiliser les données enregistrées','Gespeicherte Daten nutzen','Usa dati salvati'],
 preview:['Prévia da divulgação','Share preview','Vista de difusión','Aperçu du partage','Teilvorschau','Anteprima condivisione'],
 textOnly:['No Facebook, copie a legenda para incluir o cupom.','On Facebook, copy the caption to include the coupon.','En Facebook, copia el texto para incluir el cupón.','Sur Facebook, copiez le texte pour inclure le coupon.','Auf Facebook Text kopieren, um den Gutschein einzufügen.','Su Facebook copia il testo per includere il coupon.'],
} as const
export const offerShareText=(locale:unknown,k:keyof typeof labels)=>labels[k][IDIOMAS.indexOf(normalizarIdioma(locale))]
export function privateOffer(original:string,alternate:string,code:string,redeem:string,confirmed:boolean){
 const active=!!(alternate.trim()||code.trim()||redeem.trim()),url=alternate.trim(),coupon=code.trim(),rescue=redeem.trim();const market=inspectProductUrl(original)?.market||''
 const linkStatus=url?privateLink(original,url):'same';const couponValid=(!coupon||!!cleanCoupon(coupon))&&(!rescue||!!couponUrl(rescue,market))
 return {active,linkStatus,couponValid,allowed:!!inspectProductUrl(original)&&(!active||!!linkStatus&&couponValid&&confirmed),url:url||original,coupon,rescue}
}
export function privateMessage(caption:string,disclosure:string,offer:ReturnType<typeof privateOffer>,locale:unknown){
 if(!offer.allowed)return ''
 // Do not send links copied from another affiliate's caption alongside the chosen link.
 const safeCaption=offer.active?removeCouponLines(caption.replace(/(?:https?:\/\/|www\.)[^\s<>"']+/gi,'').trim()):caption
 const t=(k:keyof typeof labels)=>offerShareText(locale,k)
 return shareMessage([safeCaption,offer.coupon?t('coupon')+': '+offer.coupon:'',offer.rescue?t('redeem')+': '+offer.rescue:'',offer.coupon||offer.rescue?t('terms'):'',disclosure].filter(Boolean).join('\n'),offer.url)
}
