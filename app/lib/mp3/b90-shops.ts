import {IDIOMAS,normalizarIdioma} from '../i18n-global/idiomas'
import {groupMarket,groupOwn} from './b88-group'
export const shops=['shopee','mercadolivre','magalu','tiktok'] as const
export type Shop=typeof shops[number]
export const shopNames:Record<Shop,string>={shopee:'Shopee',mercadolivre:'Mercado Livre',magalu:'Magazine Luiza',tiktok:'TikTok Shop'}
export const isShop=(s:unknown):s is Shop=>shops.some(x=>x===s)
export function shopReference(m:unknown,v:unknown){if(!isShop(m)||typeof v!=='string'||v.length>2048)return null;const s=v.trim();if(/^\d{1,32}$/.test(s))return s;if(groupMarket(s)!==m)return null;const u=new URL(s);if(u.search||u.hash)return null;return s}
// Same link is allowed ONLY when the publisher explicitly states it is already their own; no attribution verification implied.
export function shopOwn(source:string,own:string,alreadyOwn=false){return isShop(groupMarket(source))&&isShop(groupMarket(own))&&(groupOwn(source,own)||alreadyOwn&&source===own)}
const copy={
 title:['Minhas Lojas','My Stores','Mis tiendas','Mes boutiques','Meine Shops','I miei negozi'],
 loading:['Carregando…','Loading…','Cargando…','Chargement…','Wird geladen…','Caricamento…'],session:['Entre novamente para continuar.','Sign in again to continue.','Inicia sesión de nuevo.','Reconnectez-vous.','Bitte erneut anmelden.','Accedi di nuovo.'],
 settings:['Minhas contas de afiliado','My affiliate accounts','Mis cuentas de afiliado','Mes comptes affiliés','Meine Partnerkonten','I miei account affiliati'],
 reference:['Seu link ou ID de afiliado (referência privada)','Your affiliate link or ID (private reference)','Tu enlace o ID de afiliado (referencia privada)','Votre lien ou ID affilié (référence privée)','Dein Partnerlink oder ID (privat)','Il tuo link o ID affiliato (privato)'],
 refnote:['A referência não converte links sozinha. Use sua sessão Shopee ou o link oficial do produto.','The reference cannot convert links alone. Use your Shopee session or official product link.','La referencia no convierte enlaces por sí sola. Usa tu sesión Shopee o el enlace oficial.','La référence ne convertit pas les liens seule. Utilisez votre session Shopee ou le lien officiel.','Die Referenz allein wandelt keine Links um. Nutze deine Shopee-Sitzung oder den offiziellen Link.','Il riferimento non converte i link da solo. Usa la sessione Shopee o il link ufficiale.'],
 saved:['Referência salva','Reference saved','Referencia guardada','Référence enregistrée','Referenz gespeichert','Riferimento salvato'],
 configure:['Configurar','Configure','Configurar','Configurer','Konfigurieren','Configura'],
 save:['Salvar','Save','Guardar','Enregistrer','Speichern','Salva'],
 remove:['Remover','Remove','Quitar','Supprimer','Entfernen','Rimuovi'],
 automatic:['Conversor Shopee (piloto)','Shopee converter (pilot)','Conversor Shopee (piloto)','Convertisseur Shopee (pilote)','Shopee-Konverter (Pilot)','Convertitore Shopee (pilota)'],
 assisted:['Link oficial · conversão assistida','Official link · assisted conversion','Enlace oficial · conversión asistida','Lien officiel · conversion assistée','Offizieller Link · unterstützte Konvertierung','Link ufficiale · conversione assistita'],
 unsupported:['Escolha Shopee, Mercado Livre, Magazine Luiza ou TikTok Shop.','Choose Shopee, Mercado Livre, Magazine Luiza or TikTok Shop.','Elige Shopee, Mercado Livre, Magazine Luiza o TikTok Shop.','Choisissez Shopee, Mercado Livre, Magazine Luiza ou TikTok Shop.','Wähle Shopee, Mercado Livre, Magazine Luiza oder TikTok Shop.','Scegli Shopee, Mercado Livre, Magazine Luiza o TikTok Shop.'],
 already:['Este já é meu link de afiliado','This is already my affiliate link','Este ya es mi enlace de afiliado','Ce lien affilié est déjà le mien','Das ist bereits mein Partnerlink','Questo è già il mio link affiliato'],
 publish:['Salvar oferta compartilhada','Save shared deal','Guardar oferta compartida','Enregistrer l’offre partagée','Geteiltes Angebot speichern','Salva offerta condivisa'],
 pilot:['Atualização B90 do banco necessária para publicar.','B90 database update required to post.','Actualización B90 necesaria para publicar.','Mise à jour B90 nécessaire pour publier.','B90-Datenbankupdate zum Posten erforderlich.','Aggiornamento B90 necessario per pubblicare.'],
 catalog:['Adicionar ao Catálogo','Add to Catalog','Añadir al catálogo','Ajouter au catalogue','Zum Katalog hinzufügen','Aggiungi al catalogo'],
 copyLink:['Copiar link do produto','Copy product link','Copiar enlace del producto','Copier le lien produit','Produktlink kopieren','Copia link prodotto'],
 storeNote:['Banco compartilhado de ofertas','Shared deals','Ofertas compartidas','Offres partagées','Geteilte Angebote','Offerte condivise'],
} as const
export function shopsText(locale:unknown,key:keyof typeof copy){return copy[key][IDIOMAS.indexOf(normalizarIdioma(locale))]}
