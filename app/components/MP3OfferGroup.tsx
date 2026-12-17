'use client'
import {useEffect,useMemo,useRef,useState} from 'react'
import MP3CsvAdmin from './MP3CsvAdmin'
import MP3ExtensionPro from './MP3ExtensionPro'
import MP3CouponLibrary,{couponLine,type SharedCoupon} from './MP3CouponLibrary'
import {Search,Send,RotateCcw,ExternalLink,Link2,X,ChevronDown,Ticket,Ellipsis,Copy,LayoutList,Trash2,Settings,ShoppingBag,Music,Store,Plus,Heart,FolderPlus,Folder} from 'lucide-react'
import {supabase} from '../lib/supabase'
import {IDIOMAS,normalizarIdioma} from '../lib/i18n-global/idiomas'
import {groupCategories,groupCapturePaste,groupDraft,groupMoney,groupPortal,groupTitle,groupCategory,validateGroupOwn,type GroupCategory,type GroupPost as BaseGroupPost} from '../lib/mp3/b88-group'
import {observedPrice,type LibrarySeed} from '../lib/mp3/b87cd'
import {shareMessage} from '../lib/mp3/share-local'
import {confirmedPrevious,promoPercent} from '../lib/mp3/b106c-promo'
import {capturedMlProduct,couponPercent,commercialTerms,rangePromotion,type RangePromo} from '../lib/mp3/b106j-commercial'
import {studioText} from '../lib/mp3/studio-copy'
import {shortOfferTitle} from '../lib/mp3/b96-caption'
import {sharedShop} from '../lib/mp3/b101-market'
import {shopNames,isShop,shopReference,shopOwn,shopsText,type Shop} from '../lib/mp3/b90-shops'
import {addOfferToCatalog,listOfferCatalogs,type CatalogChoice} from '../lib/mp3/b97-catalog'
import {catalogo39} from '../lib/i18n-global/catalogo-39'
import {productIndicators,type ProductIndicators} from '../lib/mp3/b110b-indicators'
import {requestBrowserPreview} from '../lib/mp3/b93-browser-preview'
import {hasOfferPrice,offerPriceLabel} from '../lib/mp3/b94-offer-price'
import {completeOffer} from '../lib/mp3/b100-mobile'
import {isShopeeExperimental} from '../lib/mp3/b103a-shopee'
import {mlReference,mlShort,mlExperimental,mlDestination} from '../lib/mp3/b106b-mercado-livre'
import {SMART_SALES,SMART_COMMISSION,SMART_COMPETITION,smartMissing,smartScore,smartRank,smartRead,smartRecord} from '../lib/mp3/b131-smart-selection'
import './mp89-opportunities.css'
import './mp102-premium.css'
import './mp105-collections.css'
type GroupPost=BaseGroupPost&{mlProduct?:string;couponPrice?:number|null;observedPrevious?:boolean;rangePromo?:RangePromo|null;indicators?:ProductIndicators|null;indicatorsObservedAt?:string;collectionRecentAt?:string}
type PrivateCommissionQuote={rate:number;kind:'total'|'extra';scope:'account'|'reference';observedAt:string;validUntil:string;amount?:number;price?:number}
const commissionLabels={
 pilot:['Garimpo Inteligente','Smart product discovery','Búsqueda inteligente','Recherche intelligente','Intelligente Produktsuche','Ricerca intelligente'],
 consult:['Atualizar comissão','Refresh commission','Actualizar comisión','Actualiser la commission','Provision aktualisieren','Aggiorna commissione'],
 auto:['Consulta automática das ofertas carregadas','Automatic checks for loaded offers','Consulta automática de ofertas cargadas','Consultation automatique des offres chargées','Automatische Abfrage geladener Angebote','Verifica automatica delle offerte caricate'],
 waiting:['Comissão ainda não consultada','Commission not yet checked','Comisión aún no consultada','Commission pas encore consultée','Provision noch nicht geprüft','Commissione non ancora verificata'],
 paused:['Consulta automática pausada. Atualize uma oferta para retomar.','Automatic checks paused. Refresh an offer to resume.','Consulta automática pausada. Actualiza una oferta para continuar.','Consultation automatique suspendue. Actualisez une offre pour reprendre.','Automatische Abfrage pausiert. Aktualisieren Sie ein Angebot.','Verifica automatica sospesa. Aggiorna un’offerta per riprendere.'],
 batch:['Consultar até 5 ofertas','Check up to 5 offers','Consultar hasta 5 ofertas','Consulter jusqu’à 5 offres','Bis zu 5 Angebote prüfen','Verifica fino a 5 offerte'],
 rateSort:['Maiores comissões','Highest commissions','Mayores comisiones','Plus fortes commissions','Höchste Provisionen','Commissioni maggiori'],
 amountSort:['Maior ganho por venda','Highest earnings per sale','Mayor ganancia por venta','Gain maximal par vente','Höchster Verdienst je Verkauf','Guadagno maggiore per vendita'],
 normalSort:['Ordem original','Original order','Orden original','Ordre initial','Ursprüngliche Reihenfolge','Ordine originale'],
 localSort:['Ordenação somente dos produtos carregados. Taxas da conta administrativa.','Loaded products only. Admin account rates.','Solo productos cargados. Tasas de la cuenta admin.','Produits chargés uniquement. Taux du compte admin.','Nur geladene Produkte. Sätze des Adminkontos.','Solo prodotti caricati. Tassi del conto admin.'],
 apiPrice:['Preço de referência da API','API reference price','Precio de referencia de la API','Prix de référence API','API-Referenzpreis','Prezzo di riferimento API'],
 identity:['Link curto sem identificação confirmada','Short link without verified identity','Enlace corto sin identidad confirmada','Lien court sans identité confirmée','Kurzlink ohne bestätigte Identität','Link breve senza identità verificata'],
 no_offer:['Sem comissão disponível na API','No commission available in API','Sin comisión disponible en API','Commission indisponible dans API','Keine Provision in API verfügbar','Commissione non disponibile in API'],
 limit:['Limite temporário de consulta; tente mais tarde','Temporary query limit; try later','Límite temporal; inténtalo más tarde','Limite temporaire ; réessayez plus tard','Temporäres Limit; später erneut versuchen','Limite temporaneo; riprova più tardi'],
 unavailable:['Consulta indisponível; oferta preservada','Query unavailable; offer preserved','Consulta no disponible; oferta conservada','Consultation indisponible ; offre conservée','Abfrage nicht verfügbar; Angebot erhalten','Consultazione non disponibile; offerta conservata'],

 total:['Comissão anunciada','Advertised commission','Comisión anunciada','Commission annoncée','Angegebene Provision','Commissione dichiarata'],
 extra:['Ganhos extras anunciados','Advertised extra earnings','Ganancias extra anunciadas','Gains supplémentaires annoncés','Angegebener Zusatzverdienst','Guadagni extra dichiarati'],
 reference:['Referência; pode variar por conta','Reference; may vary by account','Referencia; puede variar por cuenta','Référence ; peut varier selon le compte','Referenz; kann je Konto variieren','Riferimento; può variare per account'],
 account:['Taxa observada para sua conta','Rate observed for your account','Tasa observada para tu cuenta','Taux observé pour votre compte','Für Ihr Konto beobachteter Satz','Tasso rilevato per il tuo account'],
 estimate:['Ganho bruto estimado por venda','Estimated gross earnings per sale','Ganancia bruta estimada por venta','Gain brut estimé par vente','Geschätzter Bruttoverdienst je Verkauf','Guadagno lordo stimato per vendita'],
 extraEstimate:['Ganho extra estimado por venda','Estimated extra earnings per sale','Ganancia extra estimada por venta','Gain supplémentaire estimé par vente','Geschätzter Zusatzverdienst je Verkauf','Guadagno extra stimato per vendita'],
 observed:['Consultado em','Checked on','Consultado el','Consulté le','Geprüft am','Verificato il'],
}
type DiscoverSort='recent'|'discount'|'rating'|'sold'|'history'|'daily'|'budget'
const b131dLabels={"paused":["Consultas pausadas","Checks paused","Consultas pausadas","Consultations suspendues","Abfragen pausiert","Consultazioni sospese"],"admin":["Atualizar comissões","Refresh commissions","Actualizar comisiones","Actualiser les commissions","Provisionen aktualisieren","Aggiorna commissioni"],"localSort":["Ordena as ofertas carregadas. Comissões podem variar por conta.","Sorts loaded offers. Commissions may vary by account.","Ordena las ofertas cargadas. Las comisiones pueden variar por cuenta.","Trie les offres chargées. Les commissions peuvent varier selon le compte.","Sortiert geladene Angebote. Provisionen können je Konto variieren.","Ordina le offerte caricate. Le commissioni possono variare per account."],"avoid":["Evitar ofertas repetidas","Avoid repeated offers","Evitar ofertas repetidas","Éviter les offres répétées","Wiederholte Angebote vermeiden","Evita offerte ripetute"],"queue":["Usa os critérios marcados.","Uses selected criteria.","Usa los criterios marcados.","Utilise les critères cochés.","Nutzt die gewählten Kriterien.","Usa i criteri selezionati."],"queueDefault":["Usa seus filtros e links pessoais disponíveis.","Uses your filters and available personal links.","Usa tus filtros y enlaces personales disponibles.","Utilise vos filtres et liens personnels disponibles.","Nutzt deine Filter und verfügbaren persönlichen Links.","Usa i tuoi filtri e i link personali disponibili."],"guide":["Combine até 3 critérios. Dados ausentes não são confirmados.","Combine up to 3 criteria. Missing data is not verified.","Combina hasta 3 criterios. Los datos ausentes no se confirman.","Combinez jusqu’à 3 critères. Les données manquantes ne sont pas confirmées.","Kombiniere bis zu 3 Kriterien. Fehlende Daten sind unbestätigt.","Combina fino a 3 criteri. I dati mancanti non sono confermati."],"competition":["Número de afiliados ainda indisponível.","Affiliate counts not available yet.","Número de afiliados aún no disponible.","Nombre d’affiliés encore indisponible.","Affiliate-Anzahl noch nicht verfügbar.","Numero di affiliati non ancora disponibile."],"smartOrder":["Ordem do garimpo","Discovery ranking","Orden de búsqueda","Classement de recherche","Suchrangfolge","Ordine di ricerca"]} as const;
const discoverSorts=['recent','discount','rating','sold','history'] as const
const discoverSelections=['daily','budget'] as const
const discoverLabels={
 daily:['Ofertões do dia','Daily picks','Ofertas del día','Offres du jour','Tagesangebote','Offerte del giorno'],
 budget:['Até R$ 50','Up to R$ 50','Hasta R$ 50','Jusqu’à R$ 50','Bis R$ 50','Fino a R$ 50'],
 recent:['Mais recentes','Most recent','Más recientes','Plus récentes','Neueste','Più recenti'],
 discount:['Maiores descontos','Biggest discounts','Mayores descuentos','Plus fortes remises','Größte Rabatte','Sconti maggiori'],
 rating:['Melhores avaliações','Top rated','Mejor valorados','Mieux notées','Beste Bewertungen','Più votati'],
 sold:['Mais vendidos','Best sellers','Más vendidos','Meilleures ventes','Meistverkauft','Più venduti'],
 history:['Histórico','History','Historial','Historique','Verlauf','Storico'],
}
// B116: reusable presentation styles; the original commercial composition is unchanged.
const captionStyles=['default','promo','short','recommend'] as const
type CaptionStyle=typeof captionStyles[number]
const captionStyleLabels:Record<CaptionStyle,string[]>={
 default:['Padrão','Default','Predeterminado','Standard','Standard','Predefinito'],
 promo:['Ofertão','Hot deal','Ofertón','Bon plan','Angebot','Offertona'],
 short:['Curto','Short','Corto','Court','Kurz','Breve'],
 recommend:['Indicação','Pick','Recomendación','Suggestion','Tipp','Consiglio'],
}
const captionStyleKey=(actor:string)=>'mp-b116-style:'+actor;
function captionStyleValue(value:unknown):CaptionStyle{return captionStyles.includes(value as CaptionStyle)?value as CaptionStyle:'default'}
function formatCaptionStyle(base:string,style:CaptionStyle,language:number){
 if(style==='short')return base.replace(/\n{2,}/g,'\n');
 if(style==='promo')return '🔥 *'+['CONFIRA ESTA OFERTA!','CHECK OUT THIS DEAL!','¡MIRA ESTA OFERTA!','DÉCOUVREZ CETTE OFFRE !','ENTDECKE DIESES ANGEBOT!','SCOPRI QUESTA OFFERTA!'][language]+'*\n\n'+base;
 if(style==='recommend')return '✨ '+['Olha este achadinho!','Take a look at this find!','¡Mira este hallazgo!','Découvrez cette trouvaille !','Schau dir diesen Fund an!','Guarda questa scoperta!'][language]+'\n\n'+base;
 return base;
}
const labels={
 captionModels:['Modelos prontos','Ready-made styles','Modelos listos','Modèles prêts','Fertige Vorlagen','Modelli pronti'],
 captionPreferenceHint:['Seu estilo para novas ofertas, neste dispositivo.','Your style for new offers, on this device.','Tu estilo para nuevas ofertas, en este dispositivo.','Votre style pour les nouvelles offres, sur cet appareil.','Dein Stil für neue Angebote auf diesem Gerät.','Il tuo stile per le nuove offerte, su questo dispositivo.'],
 captionCustomHint:['Seu texto personalizado foi mantido.','Your customized text has been kept.','Se conservó tu texto personalizado.','Votre texte personnalisé a été conservé.','Dein angepasster Text wurde beibehalten.','Il tuo testo personalizzato è stato mantenuto.'],
 captionApplyStyle:['Usar modelo nesta oferta','Use style for this offer','Usar modelo en esta oferta','Utiliser le modèle pour cette offre','Vorlage für dieses Angebot nutzen','Usa modello per questa offerta'],
 captionPreferenceError:['Estilo aplicado nesta sessão. Não foi possível salvá-lo no navegador.','Style applied for this session. Could not save it in this browser.','Estilo aplicado en esta sesión. No se pudo guardar en el navegador.','Style appliqué pour cette session. Impossible de l’enregistrer dans ce navigateur.','Stil für diese Sitzung angewendet. Speichern im Browser nicht möglich.','Stile applicato per questa sessione. Impossibile salvarlo nel browser.'],
 discoverPicks:['Seleções prontas','Ready-made picks','Selecciones listas','Sélections prêtes','Fertige Auswahlen','Selezioni pronte'],
 discoverDailyNote:['Seleção diária por categoria e dados disponíveis. Até 60 ofertas.','Daily picks by category and available data. Up to 60 deals.','Selección diaria por categoría y datos disponibles. Hasta 60 ofertas.','Sélection quotidienne par catégorie et données disponibles. Jusqu’à 60 offres.','Tagesauswahl nach Kategorie und verfügbaren Daten. Bis zu 60 Angebote.','Selezione giornaliera per categoria e dati disponibili. Fino a 60 offerte.'],
 discoverBudgetNote:['Preço consultado de até R$ 50, sem frete.','Observed price up to R$ 50, excluding shipping.','Precio consultado hasta R$ 50, sin envío.','Prix relevé jusqu’à R$ 50, hors livraison.','Erfasster Preis bis R$ 50, ohne Versand.','Prezzo rilevato fino a R$ 50, spedizione esclusa.'],
 discoverSelected:['ofertas nesta seleção','deals in this selection','ofertas en esta selección','offres dans cette sélection','Angebote in dieser Auswahl','offerte in questa selezione'],
 discoverSelectedOne:['oferta nesta seleção','deal in this selection','oferta en esta selección','offre dans cette sélection','Angebot in dieser Auswahl','offerta in questa selezione'],
 discoverCount:['oportunidades disponíveis','available deals','ofertas disponibles','offres disponibles','verfügbare Angebote','offerte disponibili'],
 discoverCountOne:['oportunidade disponível','available deal','oferta disponible','offre disponible','verfügbares Angebot','offerta disponibile'],
 discoverSort:['Ordenar oportunidades por','Sort deals by','Ordenar ofertas por','Trier les offres par','Angebote sortieren nach','Ordina le offerte per'],
 discoverUnknown:['Sem dados de vendas ficam no final.','Items without sales data appear last.','Sin datos de ventas al final.','Sans données de vente en dernier.','Ohne Verkaufsdaten am Ende.','Senza dati di vendita in fondo.'],
 discoverRatingUnknown:['Sem avaliação ficam no final.','Unrated items appear last.','Sin valoración al final.','Sans note en dernier.','Ohne Bewertung am Ende.','Senza valutazione in fondo.'],
 discoverActive:['Ofertas ativas. Confira preço e estoque na loja.','Active deals. Check price and stock at the store.','Ofertas activas. Consulta precio y stock en la tienda.','Offres actives. Vérifiez prix et stock en boutique.','Aktive Angebote. Preis und Bestand im Shop prüfen.','Offerte attive. Verifica prezzo e disponibilità nel negozio.'],
 discoverHistory:['Histórico recente de ofertas expiradas.','Recent history of expired deals.','Historial reciente de ofertas vencidas.','Historique récent des offres expirées.','Verlauf kürzlich abgelaufener Angebote.','Storico recente delle offerte scadute.'],
 metricsUpdated:['Indicadores atualizados','Indicators updated','Indicadores actualizados','Indicateurs mis à jour','Kennzahlen aktualisiert','Indicatori aggiornati'],
 metricsObserved:['Capturado em','Captured on','Capturado el','Collecté le','Erfasst am','Rilevato il'],
 metricsRating:['Avaliação','Rating','Valoración','Note','Bewertung','Valutazione'],
 metricsReviews:['avaliações','reviews','reseñas','avis','Bewertungen','recensioni'],
 metricsSold:['vendidos','sold','vendidos','vendus','verkauft','venduti'],
 tikMobileFallback:["Abrir oferta original", "Open original offer", "Abrir oferta original", "Ouvrir l’offre originale", "Originalangebot öffnen", "Apri offerta originale"],
 tikMobilePaste:["Se o navegador não permitir a leitura, toque e segure no campo e escolha Colar.", "If clipboard access is blocked, press and hold the field and choose Paste.", "Si el navegador bloquea el acceso, mantén pulsado el campo y elige Pegar.", "Si l’accès est bloqué, maintenez le champ enfoncé et choisissez Coller.", "Falls der Browser den Zugriff blockiert, halte das Feld gedrückt und wähle Einfügen.", "Se il browser blocca l’accesso, tieni premuto il campo e scegli Incolla."],
 tikOpenPhone:["Copiar endereço para abrir no celular","Copy address to open on phone","Copiar dirección para abrir en el móvil","Copier l’adresse pour ouvrir sur mobile","Adresse fürs Handy kopieren","Copia indirizzo per aprire sul cellulare"],
 tikSaveOfficial:["Salvar meu link","Save my link","Guardar mi enlace","Enregistrer mon lien","Meinen Link speichern","Salva il mio link"],
 tikPastePlaceholder:["Cole o link comissionado","Paste the commissionable link","Pega el enlace con comisión","Collez le lien rémunéré","Provisionslink einfügen","Incolla il link commissionabile"],
 tikOpenNative:["Gerar meu link no TikTok", "Generate my link in TikTok", "Generar mi enlace en TikTok", "Créer mon lien sur TikTok", "Meinen Link in TikTok erstellen", "Genera il mio link su TikTok"],
 tikReturnHint:["No app TikTok, confira a comissão, copie o link e volte aqui.", "In the TikTok app, check the commission, copy the link and return here.", "En la app TikTok, comprueba la comisión, copia el enlace y vuelve aquí.", "Dans l’application TikTok, vérifiez la commission, copiez le lien et revenez ici.", "In der TikTok-App Provision prüfen, Link kopieren und hierher zurückkehren.", "Nell’app TikTok, verifica la commissione, copia il link e torna qui."],
 tikPasteNative:["Usar link copiado", "Use copied link", "Usar enlace copiado", "Utiliser le lien copié", "Kopierten Link verwenden", "Usa il link copiato"],
 tikPasteConfirm:["Confira se é o link comissionado da sua conta para este produto antes de salvar.", "Check that this is your account’s commissionable link for this product before saving.", "Comprueba que sea el enlace con comisión de tu cuenta para este producto antes de guardar.", "Vérifiez que le lien rémunéré appartient à votre compte et à ce produit avant de l’enregistrer.", "Prüfe vor dem Speichern, ob es dein Provisionslink für dieses Produkt ist.", "Prima di salvare, verifica che sia il link commissionabile del tuo account per questo prodotto."],
 tikPasteFallback:["Não foi possível recuperar um link curto novo. Cole seu link oficial no campo abaixo.", "Could not retrieve a new short link. Paste your official link in the field below.", "No se pudo recuperar un enlace corto nuevo. Pega tu enlace oficial en el campo de abajo.", "Impossible de récupérer un nouveau lien court. Collez votre lien officiel dans le champ ci-dessous.", "Kein neuer Kurzlink abrufbar. Füge deinen offiziellen Link unten ein.", "Impossibile recuperare un nuovo link breve. Incolla il tuo link ufficiale nel campo qui sotto."],
 tikGeneratePending:['Geração automática ainda indisponível.','Automatic generation is not available yet.','La generación automática aún no está disponible.','La génération automatique n’est pas encore disponible.','Automatische Linkerstellung noch nicht verfügbar.','La generazione automatica non è ancora disponibile.'],
 tikManualHeading:['Já tenho meu link de afiliado','I already have my affiliate link','Ya tengo mi enlace de afiliado','J’ai déjà mon lien affilié','Ich habe bereits meinen Affiliate-Link','Ho già il mio link di affiliazione'],
 tikAddLink:['Adicionar meu link','Add my link','Añadir mi enlace','Ajouter mon lien','Meinen Link hinzufügen','Aggiungi il mio link'],
 tikUseLink:['Usar meu link','Use my link','Usar mi enlace','Utiliser mon lien','Meinen Link verwenden','Usa il mio link'],
 tikLocalNotice:['Cole o link oficial gerado na sua conta do TikTok. Você não precisa sair da MiniPage.','Paste the official link generated in your TikTok account. You can stay in MiniPage.','Pega el enlace oficial generado en tu cuenta de TikTok. No necesitas salir de MiniPage.','Collez le lien officiel généré dans votre compte TikTok. Vous pouvez rester dans MiniPage.','Füge den offiziellen Link aus deinem TikTok-Konto ein. Du kannst in MiniPage bleiben.','Incolla il link ufficiale generato nel tuo account TikTok. Puoi restare in MiniPage.'],
 tikLocalInvalid:['Informe um link oficial válido deste produto.','Enter a valid official link for this product.','Introduce un enlace oficial válido de este producto.','Saisissez un lien officiel valide de ce produit.','Gib einen gültigen offiziellen Link für dieses Produkt ein.','Inserisci un link ufficiale valido di questo prodotto.'],
 tikAssist:['Abra o produto no TikTok com sua conta de afiliado. Use Compartilhar > Copiar link e cole seu link oficial abaixo.','Open the product in TikTok with your affiliate account. Use Share > Copy link and paste your official link below.','Abre el producto en TikTok con tu cuenta de afiliado. Usa Compartir > Copiar enlace y pega tu enlace oficial abajo.','Ouvrez le produit dans TikTok avec votre compte affilié. Utilisez Partager > Copier le lien et collez votre lien officiel ci-dessous.','Öffne das Produkt in TikTok mit deinem Partnerkonto. Wähle Teilen > Link kopieren und füge deinen offiziellen Link unten ein.','Apri il prodotto in TikTok con il tuo account affiliato. Usa Condividi > Copia link e incolla il link ufficiale qui sotto.'],
 tikGuide:['Guia oficial','Official guide','Guía oficial','Guide officiel','Offizieller Leitfaden','Guida ufficiale'],
 tikNotice:['Geração assistida pelo TikTok; comissão depende do link oficial da sua conta.','TikTok-assisted generation; commission depends on your account’s official link.','Generación asistida por TikTok; la comisión depende del enlace oficial de tu cuenta.','Génération assistée par TikTok ; la commission dépend du lien officiel de votre compte.','TikTok-gestützte Erstellung; Provision hängt vom offiziellen Link deines Kontos ab.','Generazione assistita da TikTok; la commissione dipende dal link ufficiale del tuo account.'],

 personalStorageError:['Link salvo, mas o texto não foi guardado neste navegador. Tente novamente.','Link saved, but text was not stored in this browser. Retry.','Enlace guardado, pero no se guardó el texto en este navegador. Reintenta.','Lien enregistré, mais texte non enregistré dans ce navigateur. Réessayez.','Link gespeichert, Text jedoch nicht im Browser gespeichert. Erneut versuchen.','Link salvato, ma testo non salvato nel browser. Riprova.'],
 personalDestinationError:['Link salvo, mas não foi possível confirmar a organização. Tente novamente.','Link saved, but collection update could not be confirmed. Retry.','Enlace guardado, pero no se confirmó la colección. Reintenta.','Lien enregistré, mais collection non confirmée. Réessayez.','Link gespeichert, Sammlung nicht bestätigt. Erneut versuchen.','Link salvato, ma raccolta non confermata. Riprova.'],
 personalFolderAction:['Salvar na pasta','Save to folder','Guardar en carpeta','Enregistrer dans un dossier','Im Ordner speichern','Salva nella cartella'],
 personalEdit:['Personalizar oferta','Customize offer','Personalizar oferta','Personnaliser l’offre','Angebot anpassen','Personalizza offerta'],
 personalReset:['Restaurar texto padrão','Restore default text','Restaurar texto original','Rétablir le texte initial','Standardtext wiederherstellen','Ripristina testo originale'],
 personalSaveText:['Salvar texto','Save text','Guardar texto','Enregistrer le texte','Text speichern','Salva testo'],
 personalTextSaved:['Texto salvo neste navegador.','Text saved in this browser.','Texto guardado en este navegador.','Texte enregistré dans ce navigateur.','Text in diesem Browser gespeichert.','Testo salvato in questo browser.'],
 personalTextError:['Use um texto sem links; o link pessoal será acrescentado automaticamente.','Use text without links; your personal link is appended automatically.','Usa texto sin enlaces; tu enlace se añadirá automáticamente.','Utilisez un texte sans liens ; votre lien sera ajouté automatiquement.','Text ohne Links verwenden; dein Link wird automatisch ergänzt.','Usa testo senza link; il tuo link sarà aggiunto automaticamente.'],
 personalLocal:['Texto personalizado salvo neste dispositivo.','Customized text saved on this device.','Texto personalizado guardado en este dispositivo.','Texte personnalisé enregistré sur cet appareil.','Angepasster Text auf diesem Gerät gespeichert.','Testo personalizzato salvato su questo dispositivo.'],
 personalCopyTest:['Copiar link gerado (teste)','Copy generated link (test)','Copiar enlace generado (prueba)','Copier le lien généré (test)','Erstellten Testlink kopieren','Copia link generato (test)'],
 personalTestCopied:['Link de teste copiado — não divulgue.','Test link copied — do not share.','Enlace de prueba copiado — no divulgar.','Lien de test copié — ne pas diffuser.','Testlink kopiert — nicht teilen.','Link di prova copiato — non divulgare.'],
 rangeAdvertised:['OFF anunciado','OFF advertised','OFF anunciado','de remise annoncée','Rabatt laut Angebot','di sconto annunciato'],
 rangeCondition:['Preço e desconto variam conforme a opção.','Price and discount vary by option.','Precio y descuento varían según la opción.','Le prix et la remise varient selon l’option.','Preis und Rabatt hängen von der Variante ab.','Prezzo e sconto variano in base all’opzione.'],
 couponPriceLabel:['Com cupom','With coupon','Con cupón','Avec coupon','Mit Gutschein','Con coupon'],
 couponCondition:['Sujeito à disponibilidade e às regras do cupom.','Subject to coupon availability and terms.','Sujeto a disponibilidad y condiciones del cupón.','Sous réserve de disponibilité et des conditions du coupon.','Abhängig von Verfügbarkeit und Gutscheinbedingungen.','Soggetto alla disponibilità e alle condizioni del coupon.'],
 couponPriceRemove:['Não divulgar preço com cupom','Do not share coupon price','No divulgar precio con cupón','Ne pas partager le prix avec coupon','Gutscheinpreis nicht teilen','Non condividere il prezzo con coupon'],
 observedPromo:['Preço anterior exibido no anúncio. Confirme antes de salvar.','Previous price displayed in the listing. Confirm before saving.','Precio anterior mostrado en el anuncio. Confirma antes de guardar.','Prix précédent affiché dans l’annonce. Confirmez avant de sauvegarder.','Vorheriger Preis im Angebot. Vor dem Speichern bestätigen.','Prezzo precedente mostrato nell’annuncio. Conferma prima di salvare.'],
 mlIdentify:['Identificar endereço do produto','Identify product address','Identificar dirección del producto','Identifier l’adresse du produit','Produktadresse ermitteln','Identifica indirizzo del prodotto'],
 mlIdentified:['Endereço do produto identificado.','Product address identified.','Dirección del producto identificada.','Adresse du produit identifiée.','Produktadresse ermittelt.','Indirizzo del prodotto identificato.'],
 mlIdentityChanged:['O anúncio mudou. Cadastre uma nova oferta para não associar um produto diferente.','The listing changed. Add a new offer to avoid associating another product.','El anuncio cambió. Añade una nueva oferta para evitar otro producto.','L’annonce a changé. Ajoutez une nouvelle offre pour éviter un autre produit.','Das Angebot wurde geändert. Füge ein neues Angebot hinzu.','L’annuncio è cambiato. Aggiungi una nuova offerta per evitare un prodotto diverso.'],
 mlCatalogManual:['Produto de catálogo. Use o gerador oficial para obter seu link de afiliado.','Catalog product. Use the official generator for your affiliate link.','Producto de catálogo. Usa el generador oficial para tu enlace.','Produit de catalogue. Utilisez le générateur officiel pour votre lien.','Katalogprodukt. Nutze den offiziellen Generator für deinen Partnerlink.','Prodotto di catalogo. Usa il generatore ufficiale per il tuo link.'],
 copyProduct:['Copiar endereço do produto','Copy product address','Copiar dirección del producto','Copier l’adresse du produit','Produktadresse kopieren','Copia indirizzo del prodotto'],
 commercialUnavailable:['Atualização comercial indisponível. Verifique a instalação do B106J.','Commercial update unavailable. Check the B106J installation.','Actualización comercial no disponible. Verifica la instalación B106J.','Mise à jour commerciale indisponible. Vérifiez B106J.','Kommerzielle Aktualisierung nicht verfügbar. Prüfe B106J.','Aggiornamento commerciale non disponibile. Verifica B106J.'],
 mlReference:["Cole seu link completo oficial de afiliado ou seu link curto meli.la.","Paste your official full affiliate link or your meli.la short link.","Pega tu enlace oficial completo o tu enlace corto meli.la.","Collez votre lien affilié officiel complet ou votre lien court meli.la.","Füge deinen vollständigen offiziellen Partnerlink oder meli.la-Kurzlink ein.","Incolla il tuo link affiliato ufficiale completo o il link breve meli.la."],
 mlReferenceRequired:["Não foi possível identificar sua etiqueta. Use um link completo oficial da sua conta.","Could not identify your tag. Use a full official link from your account.","No se pudo identificar tu etiqueta. Usa un enlace oficial completo de tu cuenta.","Étiquette introuvable. Utilisez un lien officiel complet de votre compte.","Partnerkennung nicht erkannt. Nutze einen vollständigen offiziellen Link deines Kontos.","Etichetta non identificata. Usa un link ufficiale completo del tuo account."],
 mlDestination:["O link não identifica um anúncio individual. Abra o produto e use o gerador oficial; não escolhemos produtos de uma vitrine automaticamente.","The link does not identify a single listing. Open the product and use the official generator; we do not select products from a showcase automatically.","El enlace no identifica un anuncio individual. Abre el producto y usa el generador oficial.","Le lien ne désigne pas une annonce unique. Ouvrez le produit et utilisez le générateur officiel.","Der Link bezeichnet kein einzelnes Angebot. Öffne das Produkt und nutze den offiziellen Generator.","Il link non identifica una singola inserzione. Apri il prodotto e usa il generatore ufficiale."],
 mlConfirm:["Confirmo que este link oficial é da minha conta de afiliado.","I confirm this official link is from my affiliate account.","Confirmo que este enlace oficial es de mi cuenta de afiliado.","Je confirme que ce lien officiel appartient à mon compte affilié.","Ich bestätige, dass dieser offizielle Link zu meinem Partnerkonto gehört.","Confermo che questo link ufficiale appartiene al mio account affiliato."],
 folderCreateSave:["Criar e guardar", "Create and save", "Crear y guardar", "Créer et enregistrer", "Erstellen und speichern", "Crea e salva"],
 folderSaved:["Produto guardado na pasta.", "Product saved to folder.", "Producto guardado en la carpeta.", "Produit enregistré dans le dossier.", "Produkt im Ordner gespeichert.", "Prodotto salvato nella cartella."],
 foldersEmpty:["Nenhuma pasta ainda. Crie sua primeira pasta.", "No folders yet. Create your first folder.", "Aún no hay carpetas. Crea tu primera carpeta.", "Aucun dossier. Créez votre premier dossier.", "Noch keine Ordner. Erstelle deinen ersten Ordner.", "Nessuna cartella. Crea la tua prima cartella."],
 foldersBack:["Voltar às pastas", "Back to folders", "Volver a las carpetas", "Retour aux dossiers", "Zurück zu den Ordnern", "Torna alle cartelle"],
 bookmark:["Adicionar aos favoritos", "Add to favorites", "Añadir a favoritos", "Ajouter aux favoris", "Zu Favoriten hinzufügen", "Aggiungi ai preferiti"],
 unbookmark:["Remover dos favoritos", "Remove from favorites", "Quitar de favoritos", "Retirer des favoris", "Aus Favoriten entfernen", "Rimuovi dai preferiti"],
 folderAdd:["Guardar em pasta", "Save to folder", "Guardar en carpeta", "Enregistrer dans un dossier", "In Ordner speichern", "Salva in cartella"],
 foldersAll:["Todas as pastas", "All folders", "Todas las carpetas", "Tous les dossiers", "Alle Ordner", "Tutte le cartelle"],
 folderNew:["Nova pasta", "New folder", "Nueva carpeta", "Nouveau dossier", "Neuer Ordner", "Nuova cartella"],
 folderName:["Nome da pasta", "Folder name", "Nombre de carpeta", "Nom du dossier", "Ordnername", "Nome cartella"],
 folderGeneral:["Sem pasta", "No folder", "Sin carpeta", "Sans dossier", "Ohne Ordner", "Senza cartella"],
 folderSave:["Guardar", "Save", "Guardar", "Enregistrer", "Speichern", "Salva"],
 folderDelete:["Excluir pasta", "Delete folder", "Eliminar carpeta", "Supprimer le dossier", "Ordner löschen", "Elimina cartella"],
 folderDeleteConfirm:["Excluir esta pasta? Seus favoritos e links pessoais não serão alterados.", "Delete this folder? Favorites and personal links stay unchanged.", "¿Eliminar esta carpeta? Tus favoritos y enlaces personales no cambiarán.", "Supprimer ce dossier ? Vos favoris et liens personnels restent inchangés.", "Diesen Ordner löschen? Favoriten und persönliche Links bleiben unverändert.", "Eliminare la cartella? Preferiti e link personali restano invariati."],
 collectionNote:["Seus favoritos e pastas são privados. Gere seu link apenas quando quiser divulgar.", "Your favorites and folders are private. Generate a link only when ready to share.", "Tus favoritos y carpetas son privados. Genera el enlace al compartir.", "Vos favoris et dossiers sont privés. Générez le lien au moment de partager.", "Deine Favoriten und Ordner sind privat. Erstelle Links erst zum Teilen.", "Preferiti e cartelle sono privati. Genera il link quando vuoi condividerlo."],
 myFolders:["Minhas pastas", "My folders", "Mis carpetas", "Mes dossiers", "Meine Ordner", "Le mie cartelle"],
 savedShort:["Salvo", "Saved", "Guardado", "Enregistré", "Gespeichert", "Salvato"],
 folderShort:["Pasta", "Folder", "Carpeta", "Dossier", "Ordner", "Cartella"],
 bookmarkDone:["Adicionado aos favoritos.", "Added to favorites.", "Añadido a favoritos.", "Ajouté aux favoris.", "Zu Favoriten hinzugefügt.", "Aggiunto ai preferiti."],
 unbookmarkDone:["Removido dos favoritos.", "Removed from favorites.", "Quitado de favoritos.", "Retiré des favoris.", "Aus Favoriten entfernt.", "Rimosso dai preferiti."],
 folderDone:["Pasta atualizada.", "Folder updated.", "Carpeta actualizada.", "Dossier mis à jour.", "Ordner aktualisiert.", "Cartella aggiornata."],
 collectionError:["Não foi possível carregar ou atualizar suas pastas.", "Could not load or update your folders.", "No se pudieron cargar o actualizar tus carpetas.", "Impossible de charger ou modifier vos dossiers.", "Ordner konnten nicht geladen oder aktualisiert werden.", "Impossibile caricare o aggiornare le cartelle."],
 captureLink:["Adicionar produto pela extensão", "Add product with extension", "Añadir producto con la extensión", "Ajouter un produit avec l’extension", "Produkt per Erweiterung hinzufügen", "Aggiungi prodotto con l’estensione"],
 returnShops:["Voltar para Produtos", "Back to Products", "Volver a Productos", "Retour aux produits", "Zurück zu Produkten", "Torna ai prodotti"],

 libraryReady:["Oferta pronta para copiar e divulgar.", "Offer ready to copy and share.", "Oferta lista para copiar y divulgar.", "Offre prête à copier et partager.", "Angebot bereit zum Kopieren und Teilen.", "Offerta pronta da copiare e condividere."],
 libraryFavorited:["Salvo nos Favoritos", "Saved to Favorites", "Guardado en favoritos", "Enregistré dans les favoris", "In Favoriten gespeichert", "Salvato nei preferiti"],
 publishNeedsPersonalLink:['Salve seu link pessoal para publicar no Feed ou Catálogo.','Save your personal link to publish to Feed or Catalog.','Guarda tu enlace personal para publicar en el Feed o Catálogo.','Enregistrez votre lien personnel pour publier dans le Fil ou le Catalogue.','Speichere deinen persönlichen Link, um im Feed oder Katalog zu veröffentlichen.','Salva il tuo link personale per pubblicare nel Feed o nel Catalogo.'],
 libraryOfficialNeeded:["Salve a oferta agora. Adicione seu link oficial depois.", "Save the offer now. Add your official link later.", "Guarda la oferta ahora. Añade tu enlace oficial después.", "Enregistrez l’offre maintenant. Ajoutez votre lien officiel plus tard.", "Angebot jetzt speichern. Offiziellen Link später hinzufügen.", "Salva ora l’offerta. Aggiungi il link ufficiale in seguito."],
 librarySaveHelp:["Seu link será salvo para reutilizar a oferta nos Favoritos e Pastas.", "Your link will be saved to reuse the offer in Favorites and Folders.", "Tu enlace se guardará para reutilizar la oferta en favoritos y carpetas.", "Votre lien sera enregistré pour réutiliser l’offre dans les favoris et dossiers.", "Dein Link wird zur Wiederverwendung in Favoriten und Ordnern gespeichert.", "Il link sarà salvato per riutilizzare l’offerta nei preferiti e nelle cartelle."],
 libraryFavoriteError:["Link salvo. Não foi possível atualizar os Favoritos; tente novamente.", "Link saved. Could not update Favorites; try again.", "Enlace guardado. No se pudieron actualizar los favoritos; inténtalo de nuevo.", "Lien enregistré. Impossible de mettre à jour les favoris ; réessayez.", "Link gespeichert. Favoriten konnten nicht aktualisiert werden; versuche es erneut.", "Link salvato. Impossibile aggiornare i preferiti; riprova."],
 simpleManual:["Já tenho meu link / gerador oficial", "I have my link / official generator", "Ya tengo mi enlace / generador oficial", "J’ai mon lien / générateur officiel", "Ich habe meinen Link / offizieller Generator", "Ho già il mio link / generatore ufficiale"],
 pilotResultTitle:["Link de teste gerado", "Test link generated", "Enlace de prueba generado", "Lien de test généré", "Testlink erstellt", "Link di prova generato"],
 pilotResultDetail:["Comissão não confirmada. Use seu link oficial para salvar.", "Commission not confirmed. Use your official link to save.", "Comisión no confirmada. Usa tu enlace oficial para guardar.", "Commission non confirmée. Utilisez votre lien officiel pour enregistrer.", "Provision nicht bestätigt. Nutze zum Speichern deinen offiziellen Link.", "Commissione non confermata. Usa il link ufficiale per salvare."],
 saveLinkHelp:["Salve seu link para copiar a oferta e divulgar depois.", "Save your link to copy and share the offer later.", "Guarda tu enlace para copiar y compartir la oferta después.", "Enregistrez votre lien pour copier et partager l’offre plus tard.", "Speichere deinen Link, um das Angebot später zu kopieren und zu teilen.", "Salva il tuo link per copiare e condividere l’offerta in seguito."],
 simpleMore:["Mais opções", "More options", "Más opciones", "Plus d’options", "Weitere Optionen", "Altre opzioni"],
 linkNotPersisted:['Link ainda não confirmado na conta. Confira ou salve um link oficial.','Link not yet confirmed in your account. Check or save an official link.','Enlace aún no confirmado en tu cuenta. Comprueba o guarda un enlace oficial.','Lien non confirmé dans votre compte. Vérifiez ou enregistrez un lien officiel.','Link im Konto noch nicht bestätigt. Prüfe oder speichere einen offiziellen Link.','Link non ancora confermato nel tuo account. Verifica o salva un link ufficiale.'],
 personalProductReady:['Produto gerado com meu link','Product generated with my link','Producto generado con mi enlace','Produit généré avec mon lien','Produkt mit meinem Link erstellt','Prodotto generato con il mio link'],
 publicationAfterSave:['Salve seu link para concluir a publicação nos destinos selecionados.','Save your link to finish posting to the selected destinations.','Guarda tu enlace para completar la publicación en los destinos seleccionados.','Enregistrez votre lien pour terminer la publication vers les destinations choisies.','Speichere deinen Link, um die Veröffentlichung an den ausgewählten Zielen abzuschließen.','Salva il tuo link per completare la pubblicazione nelle destinazioni selezionate.'],
 simpleSaved:["Link pessoal salvo", "Personal link saved", "Enlace personal guardado", "Lien personnel enregistré", "Persönlicher Link gespeichert", "Link personale salvato"],
 commercialReady:['Link pessoal gerado.','Personal link generated.','Enlace personal generado.','Lien personnel généré.','Persönlicher Link erstellt.','Link personale generato.'],
 commercialGenerate:['Gerar meu link','Generate my link','Generar mi enlace','Générer mon lien','Meinen Link erstellen','Genera il mio link'],
 whatsappShare:['Compartilhar no WhatsApp','Share on WhatsApp','Compartir en WhatsApp','Partager sur WhatsApp','Auf WhatsApp teilen','Condividi su WhatsApp'],
 commercialSaved:["Link pessoal salvo.", "Personal link saved.", "Enlace personal guardado.", "Lien personnel enregistré.", "Persönlicher Link gespeichert.", "Link personale salvato."],
 fromPrice:['A partir de','From','Desde','À partir de','Ab','Da'],
 pilotPreview:['Prévia da divulgação (não publica)','Sharing preview (no posting)','Vista previa (no publica)','Aperçu (sans publication)','Vorschau (keine Veröffentlichung)','Anteprima (non pubblica)'],
 pilotNoLink:['Prévia local, sem link de compra.','Local preview, no purchase link.','Vista previa local, sin enlace de compra.','Aperçu local, sans lien d’achat.','Lokale Vorschau ohne Kauflink.','Anteprima locale, senza link di acquisto.'],
 pilotOfficial:["Use seu link oficial para salvar e divulgar.", "Use your official link to save and share.", "Usa tu enlace oficial para guardar y compartir.", "Utilisez votre lien officiel pour enregistrer et partager.", "Offiziellen Link zum Speichern und Teilen nutzen.", "Usa il tuo link ufficiale per salvare e condividere."],
 pilotBlocked:['O link experimental não pode ser salvo. Use o conversor oficial.','The experimental link cannot be saved. Use the official converter.','No se puede guardar el enlace experimental. Usa el conversor oficial.','Le lien expérimental ne peut pas être enregistré. Utilisez le convertisseur officiel.','Der Testlink kann nicht gespeichert werden. Nutze den offiziellen Konverter.','Il link sperimentale non può essere salvato. Usa il convertitore ufficiale.'],
 pilotGenerate:["Gerar meu link", "Generate my link", "Generar mi enlace", "Générer mon lien", "Meinen Link erstellen", "Genera il mio link"],
 pilotCheck:["Conferir destino", "Check destination", "Comprobar destino", "Vérifier la destination", "Ziel prüfen", "Verifica destinazione"],
 pilotWarning:["Geração em teste; comissão não confirmada.", "Test generation; commission not confirmed.", "Generación en prueba; comisión no confirmada.", "Génération en test ; commission non confirmée.", "Testgenerierung; Provision nicht bestätigt.", "Generazione in prova; commissione non confermata."],
 pilotId:['Configure primeiro seu ID Shopee de 11 dígitos em Minhas contas de afiliado.','First configure your 11-digit Shopee ID in My affiliate accounts.','Configura primero tu ID Shopee de 11 dígitos en Mis cuentas de afiliado.','Configurez votre ID Shopee à 11 chiffres dans Mes comptes affiliés.','Hinterlege zuerst deine 11-stellige Shopee-ID in Meine Partnerkonten.','Configura prima il tuo ID Shopee di 11 cifre in I miei account affiliati.'],
 pilotDestination:['Destino não confirmado. Use outra oferta com endereço direto ou mantenha o conversor oficial.','Destination not confirmed. Use another deal with a direct URL or keep the official converter.','Destino no confirmado. Usa otra oferta con enlace directo o el conversor oficial.','Destination non confirmée. Utilisez une autre offre avec une URL directe ou le convertisseur officiel.','Ziel nicht bestätigt. Nutze ein anderes Angebot mit Direktlink oder den offiziellen Konverter.','Destinazione non confermata. Usa un’altra offerta con URL diretto o il convertitore ufficiale.'],
 pilotReady:["Link de teste gerado; comissão não confirmada. Use seu link oficial para salvar.", "Test link generated; commission not confirmed. Use your official link to save.", "Enlace de prueba generado; comisión no confirmada. Usa tu enlace oficial para guardar.", "Lien de test généré ; commission non confirmée. Utilisez votre lien officiel pour enregistrer.", "Testlink erstellt; Provision nicht bestätigt. Zum Speichern offiziellen Link nutzen.", "Link di prova generato; commissione non confermata. Usa il link ufficiale per salvare."],
 favoriteNeedsLink:["Para adicionar aos Favoritos, salve seu link de afiliado deste produto.","To add to Favorites, save your affiliate link for this product.","Para añadir a favoritos, guarda tu enlace de afiliado de este producto.","Pour ajouter aux favoris, enregistrez votre lien affilié pour ce produit.","Speichere deinen Affiliate-Link für dieses Produkt, um es zu favorisieren.","Per aggiungere ai preferiti, salva il tuo link affiliato per questo prodotto."],
 accountMissing:["Não configurado", "Not configured", "Sin configurar", "Non configuré", "Nicht eingerichtet", "Non configurato"],
 communityAlso:["Também salvar na comunidade", "Also save to community", "Guardar también en la comunidad", "Enregistrer aussi dans la communauté", "Auch in der Community speichern", "Salva anche nella community"],
 communityChoose:["Selecionar comunidade", "Select community", "Seleccionar comunidad", "Choisir une communauté", "Community auswählen", "Seleziona community"],
 communityDone:["Oferta salva no banco e na comunidade.", "Offer saved to bank and community.", "Oferta guardada en el banco y la comunidad.", "Offre enregistrée dans la banque et la communauté.", "Angebot im Pool und in der Community gespeichert.", "Offerta salvata nella banca e nella community."],
 communityFailed:["Não foi possível salvar na comunidade. Nada foi salvo nesta tentativa; tente novamente ou desmarque a opção.", "Could not save to community. Nothing was saved in this attempt; retry or deselect.", "No se pudo guardar en la comunidad. No se guardó nada; reintenta o desmarca.", "Échec de l’enregistrement communautaire. Rien n’a été enregistré ; réessayez ou décochez.", "Speichern in der Community fehlgeschlagen. Nichts gespeichert; erneut versuchen oder abwählen.", "Salvataggio nella community non riuscito. Nessun dato salvato; riprova o deseleziona."],
 communityUnknown:["Não foi possível carregar suas comunidades.", "Could not load your communities.", "No se pudieron cargar tus comunidades.", "Impossible de charger vos communautés.", "Communities konnten nicht geladen werden.", "Impossibile caricare le community."],
 communityEmpty:["Nenhuma comunidade sob sua gestão.", "No community under your management.", "No administras ninguna comunidad.", "Aucune communauté sous votre gestion.", "Keine Community unter deiner Verwaltung.", "Nessuna community che gestisci."],
 backToBank:["Ver todas as ofertas", "See all deals", "Ver todas las ofertas", "Voir toutes les offres", "Alle Angebote ansehen", "Vedi tutte le offerte"],

 sharedDiscover:['Descobrir','Discover','Descubrir','Découvrir','Entdecken','Scopri'],
 sharedFavorites:['Favoritos','Favorites','Favoritos','Favoris','Favoriten','Preferiti'],
 sharedAdd:['Adicionar produto','Add product','Añadir producto','Ajouter un produit','Produkt hinzufügen','Aggiungi prodotto'],
 sharedCapture:['Adicionar pelo computador com a extensão.','Add on a computer with the extension.','Añadir desde el ordenador con la extensión.','Ajouter sur ordinateur avec l’extension.','Am Computer mit Erweiterung hinzufügen.','Aggiungi da computer con l’estensione.'],
 sharedRetry:['Tentar novamente','Try again','Reintentar','Réessayer','Erneut versuchen','Riprova'],
 sharedMissing:['Não foi possível obter a prévia completa. Tente novamente com a extensão ativa.','Complete preview unavailable. Retry with the extension enabled.','Vista completa no disponible. Reintenta con la extensión activa.','Aperçu complet indisponible. Réessayez avec l’extension active.','Vorschau unvollständig. Mit aktiver Erweiterung erneut versuchen.','Anteprima incompleta. Riprova con l’estensione attiva.'],
 sharedSave:['Salvar no banco','Save to shared bank','Guardar oferta','Enregistrer l’offre','Angebot speichern','Salva offerta'],
 sharedSaved:['Oferta já está no banco.','Deal already in the bank.','Oferta ya compartida.','Offre déjà partagée.','Angebot bereits vorhanden.','Offerta già condivisa.'],
 sharedUseLink:['Meu link de afiliado','My affiliate link','Mi enlace de afiliado','Mon lien affilié','Mein Affiliate-Link','Il mio link affiliato'],
 sharedPersonal:['Use seu link oficial deste produto. O ID salvo é apenas uma referência.','Use your official link for this product. The saved ID is only a reference.','Usa tu enlace oficial del producto. El ID guardado es solo una referencia.','Utilisez votre lien officiel du produit. L’identifiant enregistré est une référence.','Nutze deinen offiziellen Produktlink. Die ID ist nur eine Referenz.','Usa il tuo link ufficiale del prodotto. L’ID è solo un riferimento.'],
 sharedThree:['Use Shopee ou Mercado Livre.','Use Shopee or Mercado Livre.','Usa Shopee o Mercado Livre.','Utilisez Shopee ou Mercado Livre.','Nutze Shopee oder Mercado Livre.','Usa Shopee o Mercado Livre.'],

 mobileSkip:["Completar agora","Complete now","Completar ahora","Compléter maintenant","Jetzt ergänzen","Completa ora"],
 mobileDetails:["Completar prévia", "Complete preview", "Completar vista", "Compléter l’aperçu", "Vorschau ergänzen", "Completa anteprima"],
 mobilePhoto:["Adicionar foto", "Add photo", "Añadir foto", "Ajouter une photo", "Foto hinzufügen", "Aggiungi foto"],
 mobileRights:["Tenho autorização para publicar esta foto.", "I have permission to publish this photo.", "Tengo permiso para publicar esta foto.", "Je suis autorisé à publier cette photo.", "Ich darf dieses Foto veröffentlichen.", "Ho il permesso di pubblicare questa foto."],
 mobilePhotoError:["Não foi possível ler a foto. Use JPG, PNG ou WEBP.", "Could not read photo. Use JPG, PNG or WEBP.", "No se pudo leer la foto. Usa JPG, PNG o WEBP.", "Photo illisible. Utilisez JPG, PNG ou WEBP.", "Foto nicht lesbar. JPG, PNG oder WEBP verwenden.", "Foto illeggibile. Usa JPG, PNG o WEBP."],
 mobileIncomplete:["Complete nome, preço e uma foto para publicar.", "Add a name, price and one photo to post.", "Añade nombre, precio y una foto para publicar.", "Ajoutez nom, prix et une photo pour publier.", "Name, Preis und ein Foto ergänzen.", "Aggiungi nome, prezzo e una foto per pubblicare."],
 mobileOptional:["Assistente opcional no computador", "Optional desktop assistant", "Asistente opcional en ordenador", "Assistant facultatif sur ordinateur", "Optionaler Desktop-Assistent", "Assistente desktop facoltativo"],
 mobileBrowser:["Buscar prévia pelo navegador", "Fetch browser preview", "Buscar vista en el navegador", "Chercher l’aperçu via le navigateur", "Vorschau im Browser abrufen", "Cerca anteprima nel browser"],
 mobileRemovePhoto:["Remover foto", "Remove photo", "Quitar foto", "Retirer la photo", "Foto entfernen", "Rimuovi foto"],
 mobileRepair:["Completar oferta", "Complete offer", "Completar oferta", "Compléter l’offre", "Angebot ergänzen", "Completa offerta"],
 mobileSaved:["Prévia da oferta compartilhada", "Shared offer preview", "Vista de la oferta compartida", "Aperçu de l’offre partagée", "Vorschau des geteilten Angebots", "Anteprima dell’offerta condivisa"],
 mobilePhotoLimit:["Limite de fotos do piloto atingido.", "Pilot photo limit reached.", "Límite de fotos del piloto alcanzado.", "Limite de photos du pilote atteinte.", "Foto-Pilotlimit erreicht.", "Limite foto pilota raggiunto."],
 mobileSchema:["Atualização B100 do banco necessária.", "B100 database update required.", "Actualización B100 necesaria.", "Mise à jour B100 nécessaire.", "B100-Datenbankupdate erforderlich.", "Aggiornamento B100 necessario."],

 addCatalogAction:['Adicionar ao Catálogo','Add to Catalog','Añadir al catálogo','Ajouter au catalogue','Zum Katalog hinzufügen','Aggiungi al catalogo'],
 destinations:['Feed e Catálogo','Feed and Catalog','Feed y catálogo','Fil et catalogue','Feed und Katalog','Feed e catalogo'],
 deleteOffer:['Excluir oferta','Delete offer','Eliminar oferta','Supprimer l’offre','Angebot löschen','Elimina offerta'],
 deleteConfirm:['Retirar esta oferta do banco compartilhado? As publicações já feitas no Feed e no Catálogo serão mantidas.','Remove this offer from the shared listings? Existing Feed and Catalog posts will be kept.','¿Retirar esta oferta del banco compartido? Se conservarán las publicaciones en el Feed y el catálogo.','Retirer cette offre de la liste partagée ? Les publications dans le fil et le catalogue seront conservées.','Dieses Angebot aus der gemeinsamen Liste entfernen? Bestehende Feed- und Katalogeinträge bleiben erhalten.','Rimuovere questa offerta dalla lista condivisa? Le pubblicazioni nel Feed e nel catalogo verranno mantenute.'],
 deleted:['Oferta retirada do banco compartilhado.','Offer removed from shared listings.','Oferta retirada del banco compartido.','Offre retirée de la liste partagée.','Angebot aus der gemeinsamen Liste entfernt.','Offerta rimossa dalla lista condivisa.'],

 confirmDest:['Publicar','Publish','Publicar','Publier','Veröffentlichen','Pubblica'],
 chooseCatalog:['Escolher catálogo','Choose catalog','Elegir catálogo','Choisir le catalogue','Katalog wählen','Scegli catalogo'],
 catalogLoading:['Carregando catálogos…','Loading catalogs…','Cargando catálogos…','Chargement des catalogues…','Kataloge werden geladen…','Caricamento cataloghi…'],
 catalogNone:['Nenhum catálogo ativo.','No active catalog.','No hay catálogo activo.','Aucun catalogue actif.','Kein aktiver Katalog.','Nessun catalogo attivo.'],
 catalogManage:['Meus catálogos','My catalogs','Mis catálogos','Mes catalogues','Meine Kataloge','I miei cataloghi'],
 catalogDone:['Adicionado ao Catálogo.','Added to Catalog.','Añadido al catálogo.','Ajouté au catalogue.','Zum Katalog hinzugefügt.','Aggiunto al catalogo.'],
 catalogExisting:['A oferta já está no catálogo selecionado.','Offer already in selected catalog.','La oferta ya está en el catálogo seleccionado.','Offre déjà dans le catalogue choisi.','Angebot bereits im gewählten Katalog.','Offerta già nel catalogo selezionato.'],
 catalogHidden:['O link já está em outro catálogo ou em um item oculto. Nenhuma alteração.','Link already in another catalog or hidden item. No changes.','El enlace ya está en otro catálogo o en un artículo oculto. Sin cambios.','Lien déjà dans un autre catalogue ou un article masqué. Aucune modification.','Link bereits in anderem Katalog oder verborgenem Artikel. Keine Änderung.','Link già in un altro catalogo o articolo nascosto. Nessuna modifica.'],
 catalogError:['Não foi possível adicionar ao Catálogo. Confira seu acesso e tente novamente.','Could not add to Catalog. Check access and retry.','No se pudo añadir al catálogo. Comprueba el acceso y reintenta.','Ajout impossible. Vérifiez votre accès et réessayez.','Hinzufügen fehlgeschlagen. Zugang prüfen und erneut versuchen.','Impossibile aggiungere. Verifica l’accesso e riprova.'],
 catalogRetry:['Tentar novamente','Retry','Reintentar','Réessayer','Erneut versuchen','Riprova'],
 updateLink:['Atualizar link','Update link','Actualizar enlace','Modifier le lien','Link aktualisieren','Aggiorna link'],
 manualCopy:['Selecione e copie a oferta.','Select and copy the offer.','Selecciona y copia la oferta.','Sélectionnez et copiez l’offre.','Angebot auswählen und kopieren.','Seleziona e copia l’offerta.'],
 priceCaveat:['Preço sujeito a alteração.','Price subject to change.','Precio sujeto a cambios.','Prix susceptible de changer.','Preisänderungen möglich.','Prezzo soggetto a variazioni.'],
 copyOffer:["Copiar oferta", "Copy offer", "Copiar oferta", "Copier l’offre", "Angebot kopieren", "Copia offerta"],
 copyLink:["Copiar meu link", "Copy my link", "Copiar mi enlace", "Copier mon lien", "Meinen Link kopieren", "Copia il mio link"],
 pasteAnywhere:['Cole no WhatsApp ou em outro aplicativo.','Paste into WhatsApp or another app.','Pega en WhatsApp u otra aplicación.','Collez dans WhatsApp ou une autre application.','In WhatsApp oder einer anderen App einfügen.','Incolla su WhatsApp o in un’altra app.'],
 manualCopyValue:['Selecione e copie o conteúdo abaixo.','Select and copy the content below.','Selecciona y copia el contenido de abajo.','Sélectionnez et copiez le contenu ci-dessous.','Inhalt unten auswählen und kopieren.','Seleziona e copia il contenuto qui sotto.'],
 shareOffer:['Compartilhar oferta','Share offer','Compartir oferta','Partager l’offre','Angebot teilen','Condividi offerta'],
 feedPost:['Publicar no Feed','Post to Feed','Publicar en el Feed','Publier dans le fil','Im Feed posten','Pubblica nel Feed'],
 feedDone:['Publicado no Feed.','Posted to Feed.','Publicado en el Feed.','Publié dans le fil.','Im Feed veröffentlicht.','Pubblicato nel Feed.'],
 feedPending:['Enviado ao Feed; aguardando aprovação.','Sent to Feed; awaiting approval.','Enviado al Feed; pendiente de aprobación.','Envoyé dans le fil ; en attente.','An Feed gesendet; wartet auf Freigabe.','Inviato al Feed; in attesa.'],
 feedAccess:['Ative o Feed e a visibilidade do perfil para publicar.','Enable Feed and profile visibility to post.','Activa el Feed y la visibilidad del perfil.','Activez le Feed et la visibilité du profil.','Feed und Profilsichtbarkeit aktivieren.','Attiva il Feed e la visibilità del profilo.'],
 feedPlan:['Esta conta ainda não tem acesso ao piloto de ofertas no Feed.','This account is not eligible for the Feed offers pilot.','Esta cuenta no tiene acceso al piloto de ofertas.','Ce compte ne peut pas accéder au pilote des offres.','Dieses Konto hat keinen Zugang zum Angebots-Pilot.','Questo account non ha accesso al progetto pilota.'],
 feedLimit:['Limite de publicações atingido. Tente mais tarde.','Posting limit reached. Try later.','Límite de publicaciones alcanzado.','Limite de publications atteint.','Veröffentlichungslimit erreicht.','Limite di pubblicazione raggiunto.'],
 feedError:['Não foi possível publicar no Feed. Confira sua elegibilidade ou tente novamente.','Could not post to Feed. Check eligibility or retry.','No se pudo publicar en el Feed. Comprueba el acceso o reintenta.','Publication impossible. Vérifiez votre accès ou réessayez.','Feed-Veröffentlichung fehlgeschlagen. Zugang prüfen oder erneut versuchen.','Impossibile pubblicare nel Feed. Verifica l’accesso o riprova.'],
 feedOpen:['Abrir Feed','Open Feed','Abrir Feed','Ouvrir le fil','Feed öffnen','Apri Feed'],

 schema94:['Atualização B94 do banco necessária.','B94 database update required.','Actualización B94 de la base de datos necesaria.','Mise à jour B94 de la base nécessaire.','B94-Datenbankupdate erforderlich.','Aggiornamento B94 del database necessario.'],
 browserReading:['Lendo a prévia na Shopee…','Reading Shopee preview…','Leyendo vista de Shopee…','Lecture de l’aperçu Shopee…','Shopee-Vorschau wird gelesen…','Lettura anteprima Shopee…'],
 browserMissing:['Prévia incompleta. Confira o anúncio ou ajuste os dados.','Incomplete preview. Check the listing or edit details.','Vista incompleta. Revisa el anuncio o ajusta los datos.','Aperçu incomplet. Vérifiez la fiche ou ajustez les données.','Unvollständige Vorschau. Angebot prüfen oder Daten anpassen.','Anteprima incompleta. Controlla l’annuncio o modifica i dati.'],
 previewLoading:['Buscando prévia…','Fetching preview…','Buscando vista previa…','Recherche de l’aperçu…','Vorschau wird geladen…','Ricerca anteprima…'],
 previewMissing:['Prévia indisponível.','Preview unavailable.','Vista previa no disponible.','Aperçu indisponible.','Vorschau nicht verfügbar.','Anteprima non disponibile.'],
 previewPolicy:['Prévia não habilitada para esta loja.','Preview not enabled for this store.','Vista previa no habilitada para esta tienda.','Aperçu non activé pour cette boutique.','Vorschau für diesen Shop nicht aktiviert.','Anteprima non abilitata per questo negozio.'],
 previewPartial:['Prévia parcial: preço ou imagem indisponível.','Partial preview: price or image unavailable.','Vista parcial: precio o imagen no disponible.','Aperçu partiel : prix ou image indisponible.','Teilvorschau: Preis oder Bild nicht verfügbar.','Anteprima parziale: prezzo o immagine non disponibile.'],

 publishAction:['Publicar','Post','Publicar','Publier','Veröffentlichen','Pubblica'],
 ownSelected:['Seu link será usado','Your link will be used','Se usará tu enlace','Votre lien sera utilisé','Dein Link wird verwendet','Verrà usato il tuo link'],
 manualOption:['Usar link de afiliado já gerado','Use an existing affiliate link','Usar enlace de afiliado generado','Utiliser un lien affilié existant','Vorhandenen Partnerlink verwenden','Usa un link affiliato già generato'],
 autoAction:['Gerar meu link automaticamente','Generate my link automatically','Generar mi enlace automáticamente','Générer mon lien automatiquement','Meinen Link automatisch erstellen','Genera automaticamente il mio link'],
 saveError:['Não foi possível salvar a oferta','Could not save the deal','No se pudo guardar la oferta','Impossible d’enregistrer l’offre','Angebot konnte nicht gespeichert werden','Impossibile salvare l’offerta'],

 converting:['Gerando seu link na Shopee…','Generating your Shopee link…','Generando tu enlace Shopee…','Création de votre lien Shopee…','Shopee-Link wird erstellt…','Generazione link Shopee…'],
 returned:['Link gerado no portal. Confira e salve.','Link generated in portal. Review and save.','Enlace generado. Revisa y guarda.','Lien généré. Vérifiez et enregistrez.','Link erstellt. Prüfen und speichern.','Link generato. Verifica e salva.'],
 manualFallback:['Não foi possível retornar o link automaticamente. Confira o portal ou use a conversão manual.','Could not return the link automatically. Check the portal or convert manually.','No se pudo devolver el enlace. Revisa el portal o convierte manualmente.','Retour automatique indisponible. Vérifiez le portail ou convertissez manuellement.','Automatische Rückgabe fehlgeschlagen. Portal prüfen oder manuell umwandeln.','Ritorno automatico non riuscito. Controlla il portale o converti manualmente.'],
 manualOpen:["Gerador oficial", "Official generator", "Generador oficial", "Générateur officiel", "Offizieller Generator", "Generatore ufficiale"],
 reported:['Preço divulgado','Reported price','Precio divulgado','Prix annoncé','Gemeldeter Preis','Prezzo pubblicizzato'],
 readPage:['Ler preço no anúncio','Read price on listing','Leer precio del anuncio','Lire le prix sur la fiche','Preis im Angebot lesen','Leggi prezzo annuncio'],
 readHelp:['Abra o anúncio e use Achadinho na extensão MiniPage (piloto).','Open the listing and use Deal in the MiniPage extension (pilot).','Abre el anuncio y usa Oferta en la extensión MiniPage.','Ouvrez la fiche et utilisez Offre dans l’extension MiniPage.','Angebot öffnen und Deal in der MiniPage-Erweiterung wählen.','Apri annuncio e usa Offerta nell’estensione MiniPage.'],
 pasteOwn:['Usar link copiado','Use copied link','Usar enlace copiado','Utiliser le lien copié','Kopierten Link verwenden','Usa link copiato'],
 wrongLink:['Cole seu novo link do mesmo produto.','Paste your new link for the same product.','Pega tu nuevo enlace del mismo producto.','Collez votre nouveau lien du même produit.','Füge deinen neuen Link zum selben Produkt ein.','Incolla il tuo nuovo link dello stesso prodotto.'],
 captureHint:['Dados lidos na página aberta. Confira antes de publicar.','Read from the open listing. Check before posting.','Datos del anuncio abierto. Comprueba antes de publicar.','Données de la fiche ouverte. Vérifiez avant de publier.','Daten aus dem geöffneten Angebot. Vor Veröffentlichung prüfen.','Dati dall’annuncio aperto. Controlla prima di pubblicare.'],

 generic:['Oferta','Offer','Oferta','Offre','Angebot','Offerta'],
 suggested:['Nome sugerido pelo endereço.','Name suggested by URL.','Nombre sugerido por el enlace.','Nom suggéré par le lien.','Name aus dem Link.','Nome suggerito dal link.'],
 stored:['Preço salvo na sua biblioteca; confira na loja.','Saved library price; check the store.','Precio guardado; comprueba en la tienda.','Prix enregistré ; vérifiez en boutique.','Gespeicherter Preis; im Shop prüfen.','Prezzo salvato; verifica nel negozio.'],
 publishNotice:['Ao enviar, você autoriza a divulgação dos dados e a consulta de prévia permitida.','By posting you authorize sharing the details and the permitted preview lookup.','Al enviar autorizas compartir los datos y consultar la vista permitida.','En publiant, vous autorisez la diffusion et la recherche d’aperçu autorisée.','Mit dem Senden erlaubst du die Weitergabe und die zulässige Vorschauabfrage.','Inviando autorizzi la condivisione e la ricerca di anteprima consentita.'],
 heading:['Oportunidades','Opportunities','Oportunidades','Opportunités','Chancen','Opportunità'],
 sub:['Encontre, gere seu link e divulgue.','Find, generate your link and share.','Encuentra, genera tu enlace y comparte.','Trouvez, créez votre lien et partagez.','Finden, Link erstellen und teilen.','Trova, genera il tuo link e condividi.'],
 add:['Nova oferta','New offer','Nueva oferta','Nouvelle offre','Neues Angebot','Nuova offerta'],
 paste:['Cole a mensagem da oferta ou o link','Paste the offer message or link','Pega el mensaje o enlace','Collez le message ou le lien','Angebotstext oder Link einfügen','Incolla il messaggio o il link'],
 name:['Nome do produto','Product name','Nombre del producto','Nom du produit','Produktname','Nome prodotto'],
 price:['Preço informado','Reported price','Precio informado','Prix indiqué','Angegebener Preis','Prezzo indicato'],
 promoConfirm:['Preço anterior informado na mensagem. Ao salvar, confirme que ainda é válido para esta oferta.','Previous price from the pasted message. By saving, confirm it still applies to this offer.','Precio anterior del mensaje. Al guardar, confirma que sigue siendo válido.','Ancien prix du message. En enregistrant, confirmez qu’il reste valable.','Früherer Preis aus der Nachricht. Beim Speichern bestätigst du seine Gültigkeit.','Prezzo precedente del messaggio. Salvando, confermi che è ancora valido.'],
 promoRemove:['Remover desconto','Remove discount','Quitar descuento','Retirer la réduction','Rabatt entfernen','Rimuovi sconto'],
 promoUnavailable:['Não foi possível guardar o desconto. Retire o desconto para guardar apenas o preço atual.','Could not save the discount. Remove it to save only the current price.','No se pudo guardar el descuento. Quítalo para guardar solo el precio actual.','Impossible d’enregistrer la réduction. Retirez-la pour garder le prix actuel.','Rabatt konnte nicht gespeichert werden. Entferne ihn, um nur den aktuellen Preis zu speichern.','Impossibile salvare lo sconto. Rimuovilo per salvare solo il prezzo attuale.'],
 promoFrom:['De','Was','Antes','Avant','Statt','Prima'],
 promoTo:['Por','Now','Ahora','Maintenant','Jetzt','Ora'],
 old:['Preço anterior','Previous price','Precio anterior','Ancien prix','Alter Preis','Prezzo precedente'],
 unknown:['Preço não informado','Price not provided','Precio no indicado','Prix non indiqué','Preis nicht angegeben','Prezzo non indicato'],
 rights:['Tenho autorização para compartilhar estes dados e conferi a oferta.','I have permission to share this data and checked the offer.','Tengo permiso para compartir estos datos y revisé la oferta.','Je peux partager ces données et ai vérifié l’offre.','Ich darf diese Daten teilen und habe das Angebot geprüft.','Posso condividere questi dati e ho verificato l’offerta.'],
 publish:['Publicar oferta','Post offer','Publicar oferta','Publier l’offre','Angebot posten','Pubblica offerta'],
 search:['Buscar achadinhos','Search deals','Buscar ofertas','Chercher des offres','Angebote suchen','Cerca offerte'],
 all:['Todos','All','Todos','Tous','Alle','Tutti'],home:['Casa','Home','Hogar','Maison','Wohnen','Casa'],fashion:['Moda','Fashion','Moda','Mode','Mode','Moda'],beauty:['Beleza','Beauty','Belleza','Beauté','Beauty','Bellezza'],tech:['Tecnologia','Tech','Tecnología','Tech','Technik','Tecnologia'],baby:['Maternidade','Baby','Maternidad','Bébé','Baby','Maternità'],sports:['Esportes','Sports','Deportes','Sport','Sport','Sport'],pets:['Pets','Pets','Mascotas','Animaux','Haustiere','Animali'],auto:['Automotivo','Auto','Motor','Auto','Auto','Auto'],other:['Outros','Other','Otros','Autres','Andere','Altro'],
 generate:['Gerar meu link','Generate my link','Generar mi enlace','Créer mon lien','Meinen Link erstellen','Genera il mio link'],
 share:['Divulgar com meu link','Share with my link','Compartir con mi enlace','Partager avec mon lien','Mit meinem Link teilen','Condividi con il mio link'],
 own:["Seu link de afiliado", "Your affiliate link", "Tu enlace de afiliado", "Votre lien affilié", "Dein Affiliate-Link", "Il tuo link affiliato"],
 source:['Link de origem (pode pertencer a outro afiliado)','Source link (may belong to another affiliate)','Enlace de origen (puede ser de otro afiliado)','Lien source (peut appartenir à un autre affilié)','Quelllink (ggf. anderer Affiliate)','Link originale (può appartenere a un altro affiliato)'],
 instruction:['Copie o endereço e gere seu link na ferramenta oficial. Cole o resultado abaixo.','Copy the address and generate your link in the official tool. Paste the result below.','Copia la dirección y genera tu enlace en la herramienta oficial. Pega el resultado.','Copiez l’adresse et générez votre lien officiel. Collez le résultat.','Adresse kopieren, offiziellen Link erstellen und hier einfügen.','Copia l’indirizzo, genera il link ufficiale e incolla il risultato.'],
 sourceCopy:['Copiar endereço de origem','Copy source address','Copiar enlace de origen','Copier le lien source','Quelladresse kopieren','Copia indirizzo originale'],
 coupon:['Meu cupom (opcional)','My coupon (optional)','Mi cupón (opcional)','Mon coupon (facultatif)','Mein Gutschein (optional)','Il mio coupon (facoltativo)'],
 confirm:["Ao salvar, confirme que o link é seu, do mesmo produto, e o cupom é válido.", "By saving, confirm the link is yours, for this product, and any coupon is valid.", "Al guardar, confirma que el enlace es tuyo, del mismo producto, y el cupón es válido.", "En enregistrant, confirmez que le lien est à vous, pour ce produit, et le coupon valide.", "Beim Speichern bestätigst du deinen Link, dasselbe Produkt und einen gültigen Gutschein.", "Salvando, confermi che il link è tuo, del prodotto e il coupon è valido."],
 save:["Salvar meu link", "Save my link", "Guardar mi enlace", "Enregistrer mon lien", "Meinen Link speichern", "Salva il mio link"],
 copyOriginalNotice:['Link original copiado; não é seu link pessoal de afiliado.','Original link copied; it is not your personal affiliate link.','Enlace original copiado; no es tu enlace personal de afiliado.','Lien original copié ; ce n’est pas votre lien affilié personnel.','Originallink kopiert; dies ist nicht dein persönlicher Affiliate-Link.','Link originale copiato; non è il tuo link affiliato personale.'],
 copyOriginalLabel:['Link original (não é seu link pessoal de afiliado)','Original link (not your personal affiliate link)','Enlace original (no es tu enlace personal de afiliado)','Lien original (pas votre lien affilié personnel)','Originallink (nicht dein persönlicher Affiliate-Link)','Link originale (non è il tuo link affiliato personale)'],
 copy:['Copiar oferta','Copy offer','Copiar oferta','Copier l’offre','Angebot kopieren','Copia offerta'],
 copied:['Copiado','Copied','Copiado','Copié','Kopiert','Copiato'],
 empty:['Nenhuma oferta por aqui ainda.','No offers here yet.','Todavía no hay ofertas.','Pas encore d’offres.','Noch keine Angebote.','Nessuna offerta per ora.'],
 loading:['Carregando…','Loading…','Cargando…','Chargement…','Wird geladen…','Caricamento…'],
 error:['Não foi possível concluir. Confira os dados e tente novamente.','Could not complete. Check details and try again.','No se pudo completar. Revisa los datos.','Impossible de terminer. Vérifiez les données.','Vorgang fehlgeschlagen. Daten prüfen.','Impossibile completare. Controlla i dati.'],
 close:['Fechar','Close','Cerrar','Fermer','Schließen','Chiudi'],more:['Mais ofertas','More offers','Más ofertas','Plus d’offres','Weitere Angebote','Altre offerte'],
 remove:['Retirar oferta','Remove offer','Retirar oferta','Retirer l’offre','Angebot entfernen','Rimuovi offerta'],
 note:['Confira preço, estoque e condições na loja.','Check price, stock and terms in the store.','Comprueba precio, stock y condiciones.','Vérifiez prix, stock et conditions.','Preis, Bestand und Bedingungen prüfen.','Controlla prezzo, disponibilità e condizioni.'],
 couponLabel:['Cupom','Coupon','Cupón','Coupon','Gutschein','Coupon'],
 ready:['Oferta pronta','Offer ready','Oferta lista','Offre prête','Angebot bereit','Offerta pronta'],
 update:['Atualizar link ou cupom','Update link or coupon','Actualizar enlace o cupón','Modifier le lien ou coupon','Link oder Gutschein ändern','Aggiorna link o coupon'],
 invalid:['Cole uma oferta com um único link de marketplace reconhecido.','Paste one offer with a single recognized marketplace link.','Pega una oferta con un único enlace reconocido.','Collez une offre avec un seul lien reconnu.','Angebot mit einem erkannten Marktplatzlink einfügen.','Incolla un’offerta con un solo link riconosciuto.'],
 manual:['A conversão é feita no marketplace. A MiniPage não verifica comissão nem ativa cupom no checkout.','Conversion is done by the marketplace. MiniPage cannot verify commission or activate a checkout coupon.','La conversión se realiza en el marketplace. MiniPage no verifica comisión ni activa cupones.','Conversion sur la plateforme. MiniPage ne vérifie pas la commission ni n’active le coupon.','Umwandlung im Marktplatz. MiniPage prüft keine Provision und aktiviert keinen Gutschein.','Conversione sul marketplace. MiniPage non verifica la commissione né attiva il coupon.'],
 fb:['No Facebook, cole também a legenda copiada.','On Facebook, also paste the copied caption.','En Facebook, pega también el texto copiado.','Sur Facebook, collez aussi le texte copié.','Auf Facebook auch den kopierten Text einfügen.','Su Facebook incolla anche il testo copiato.'],
 expired:['Oferta expirada. Atualize os dados antes de divulgar.','Offer expired. Refresh before sharing.','Oferta caducada. Actualiza antes de compartir.','Offre expirée. Actualisez avant partage.','Angebot abgelaufen. Vor dem Teilen aktualisieren.','Offerta scaduta. Aggiorna prima di condividere.'],
 native:['Compartilhar','Share','Compartir','Partager','Teilen','Condividi'],
 edit:['Ajustar dados','Edit details','Ajustar datos','Modifier les données','Daten bearbeiten','Modifica dati'],
 refresh:['Atualizar ofertas','Refresh offers','Actualizar ofertas','Actualiser les offres','Angebote aktualisieren','Aggiorna offerte'],
 review:['A oferta fica ativa por 30 dias. Preços informados, não verificados automaticamente.','Offers remain active for 30 days. Reported prices, not automatically verified.','Oferta activa durante 30 días. Precios informados, no verificados.','Offre active pendant 30 jours. Prix indiqués, non vérifiés automatiquement.','Angebot 30 Tage aktiv. Preise nicht automatisch geprüft.','Offerta attiva per 30 giorni. Prezzi indicati, non verificati automaticamente.'],
 today:['Hoje','Today','Hoy','Aujourd’hui','Heute','Oggi'],
 published:['Oferta publicada','Offer posted','Oferta publicada','Offre publiée','Angebot veröffentlicht','Offerta pubblicata'],
 send:['Publicar','Post','Publicar','Publier','Senden','Pubblica'],
 sourceOpen:['Ver oferta original','View source offer','Ver oferta original','Voir l’offre source','Originalangebot ansehen','Vedi offerta originale'],
 linkOnly:['Link publicado · dados ainda indisponíveis','Link posted · details unavailable','Enlace publicado · datos no disponibles','Lien publié · données indisponibles','Link veröffentlicht · Daten nicht verfügbar','Link pubblicato · dati non disponibili'],
 previewHint:['O link será publicado mesmo sem preço ou foto.','The link is posted even without price or photo.','Se publica incluso sin precio o foto.','Le lien est publié même sans prix ni photo.','Der Link wird auch ohne Preis oder Foto veröffentlicht.','Il link viene pubblicato anche senza prezzo o foto.'],
 historical:['Oferta anterior · preço não atualizado','Past offer · price not updated','Oferta anterior · precio sin actualizar','Offre passée · prix non actualisé','Früheres Angebot · Preis nicht aktualisiert','Offerta precedente · prezzo non aggiornato'],
 historyNote:['Ofertas ativas e histórico recente.','Active deals and recent history.','Ofertas activas e historial reciente.','Offres actives et historique récent.','Aktive Angebote und jüngster Verlauf.','Offerte attive e cronologia recente.'],
 priceUnavailable:['Consulte o preço na loja','Check price at the store','Consulta el precio en la tienda','Voir le prix en boutique','Preis im Shop prüfen','Verifica il prezzo nel negozio'],
 couponAdd:['Adicionar meu cupom','Add my coupon','Añadir mi cupón','Ajouter mon coupon','Meinen Gutschein hinzufügen','Aggiungi il mio coupon'],
 checkLink:['Conferir meu link','Check my link','Comprobar mi enlace','Vérifier mon lien','Meinen Link prüfen','Verifica il mio link'],
 revise:['Revisar oferta','Review offer','Revisar oferta','Revoir l’offre','Angebot prüfen','Rivedi offerta'],
 shareReady:['Seu link está pronto','Your link is ready','Tu enlace está listo','Votre lien est prêt','Dein Link ist bereit','Il tuo link è pronto'],
 invalidDetails:['Confira o nome e os preços.','Check the name and prices.','Revisa el nombre y los precios.','Vérifiez le nom et les prix.','Name und Preise prüfen.','Controlla nome e prezzi.'],
 schemaPending:['Histórico e prévias aguardam a atualização B89 do banco.','History and previews await the B89 database update.','El historial y las vistas esperan la actualización B89.','Historique et aperçus attendent la mise à jour B89.','Verlauf und Vorschauen benötigen das B89-Datenbankupdate.','Cronologia e anteprime richiedono l’aggiornamento B89.'],
 legacy:['Base coletiva autorizada','Authorized collective library','Base colectiva autorizada','Base collective autorisée','Autorisierte gemeinsame Datenbank','Base collettiva autorizzata']
} as const

// B110A: public navigation only; never generate or transform affiliate URLs.
function b110aTikDestination(value:string):string|null{try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&['shop.tiktok.com','www.tiktok.com','m.tiktok.com','tiktok.com','vt.tiktok.com','vm.tiktok.com'].includes(u.hostname)?u.href:null}catch{return null}}
// B112B: clean public navigation only. Never change source/ownUrl or affiliate attribution.
function b112bTikProductId(value:string):string|null{
 const safe=b110aTikDestination(value);if(!safe)return null;const u=new URL(safe);
 if(u.hostname==='shop.tiktok.com')return u.pathname.match(/^\/br\/pdp\/(?:[^/]+\/)?(\d{5,30})\/?$/)?.[1]||null;
 if(['www.tiktok.com','m.tiktok.com','tiktok.com'].includes(u.hostname))return u.pathname.match(/^\/(?:view\/product|shop\/pdp)\/(\d{5,30})\/?$/)?.[1]||null;
 return null;
}
function b112bTikOpen(value:string,mobile:boolean):string|null{const id=b112bTikProductId(value);return id?(mobile?'https://www.tiktok.com/shop/pdp/':'https://shop.tiktok.com/br/pdp/')+id:b110aTikDestination(value)}
// Accept a single official short URL, including when copied inside a share message.
function b110aTikCopied(value:string):string|null{if(value.length>16000)return null;const urls=value.match(/https?:\/\/[^\s<>"'`]+/gi)||[];if(urls.length!==1)return null;const v=urls[0].replace(/[.,;!?)\]\}]+$/,'');return /^https:\/\/(?:vt|vm)\.tiktok\.com\/[A-Za-z0-9_-]{1,200}\/?$/.test(v)?v:null}
const markets:Record<string,string>={shopee:'Shopee',mercadolivre:'Mercado Livre',amazon:'Amazon',magalu:'Magalu',tiktok:'TikTok Shop',shein:'SHEIN'}
type CommunityIntent='share'|'favorite'|'feed'|'catalog'
const communityIntent=(v:string|null):CommunityIntent|undefined=>v==='share'||v==='favorite'||v==='feed'||v==='catalog'?v:undefined
// B113: temporarily restrict the Products panel, preserving the dormant TikTok implementation.
const shops:readonly Shop[]=['shopee','mercadolivre'];
function panelShop(value:unknown):boolean{return value==='shopee'||value==='mercadolivre'}
// B118: local, assisted queue. Only identifiers are kept; no cached affiliate URLs.
const B118_SIZES=[10,20,30,50,100] as const;
const smartEnabled=process.env.NEXT_PUBLIC_MP3_B131_SMART_SELECTION!=='false';
const smartLabels={"garimpo": ["Garimpo Inteligente", "Smart product discovery", "Búsqueda inteligente", "Recherche intelligente", "Intelligente Produktsuche", "Ricerca intelligente"], "guide": ["Marque 1, 2 ou 3 critérios. Usamos apenas dados disponíveis.", "Choose 1, 2 or 3 criteria. Only available data is used.", "Marca 1, 2 o 3 criterios. Usamos solo datos disponibles.", "Cochez 1, 2 ou 3 critères. Seules les données disponibles sont utilisées.", "Wähle 1, 2 oder 3 Kriterien. Nur verfügbare Daten werden genutzt.", "Seleziona 1, 2 o 3 criteri. Usiamo solo dati disponibili."], "coverage": ["Critérios sem dados não são confirmados. Resultados completos têm prioridade.", "Missing criteria are unverified. Complete matches come first.", "Los criterios sin datos no se confirman. Primero los resultados completos.", "Les critères sans données ne sont pas confirmés. Les résultats complets sont prioritaires.", "Kriterien ohne Daten sind unbestätigt. Vollständige Treffer zuerst.", "I criteri senza dati non sono confermati. Prima i risultati completi."], "noCompetition": ["Quantidade de afiliados ainda não disponível. Use outro critério para encontrar ofertas verificáveis.", "Affiliate counts are not available yet. Use another criterion for verifiable offers.", "Cantidad de afiliados aún no disponible. Usa otro criterio para encontrar ofertas verificables.", "Nombre d’affiliés indisponible. Utilisez un autre critère pour trouver des offres vérifiables.", "Affiliate-Zahlen noch nicht verfügbar. Nutze ein anderes Kriterium für überprüfbare Angebote.", "Numero di affiliati non disponibile. Usa un altro criterio per trovare offerte verificabili."], "unknown": ["Sem dados para", "No data for", "Sin datos para", "Pas de données pour", "Keine Daten für", "Dati mancanti per"], "queueNote": ["As ofertas usam os critérios marcados e os links pessoais disponíveis.", "Offers use selected criteria and available personal links.", "Las ofertas usan los criterios marcados y los enlaces personales disponibles.", "Les offres suivent les critères cochés et les liens personnels disponibles.", "Angebote nutzen gewählte Kriterien und verfügbare persönliche Links.", "Le offerte usano i criteri scelti e i link personali disponibili."],"title": ["Seleção Inteligente", "Smart selection", "Selección inteligente", "Sélection intelligente", "Intelligente Auswahl", "Selezione intelligente"], "sales": ["Bom histórico de vendas", "Good sales history", "Buen historial de ventas", "Bon historique de ventes", "Gute Verkaufshistorie", "Buono storico vendite"], "commission": ["Comissão atrativa", "Attractive commission", "Comisión atractiva", "Commission attractive", "Attraktive Provision", "Commissione interessante"], "competition": ["Poucos afiliados divulgando", "Few affiliates promoting", "Pocos afiliados promocionando", "Peu d’affiliés actifs", "Wenige werbende Affiliates", "Pochi affiliati attivi"], "missing": ["Dado ainda indisponível", "Data not available yet", "Dato aún no disponible", "Donnée indisponible", "Daten noch nicht verfügbar", "Dato non disponibile"], "find": ["Encontrar produtos", "Find products", "Encontrar productos", "Trouver des produits", "Produkte finden", "Trova prodotti"], "clear": ["Limpar seleção", "Clear selection", "Borrar selección", "Effacer la sélection", "Auswahl löschen", "Cancella selezione"], "hint": ["Vendas: 100+ registrados. Comissão: 10% ou R$ 10 estimados. Combine critérios.", "Sales: 100+ recorded. Commission: 10% or R$ 10 estimated. Combine criteria.", "Ventas: 100+ registradas. Comisión: 10% o R$ 10 estimados. Combina criterios.", "Ventes : 100+ enregistrées. Commission : 10 % ou R$ 10 estimés. Combinez les critères.", "Verkäufe: 100+ erfasst. Provision: 10 % oder R$ 10 geschätzt. Kriterien kombinieren.", "Vendite: 100+ registrate. Commissione: 10% o R$ 10 stimati. Combina i criteri."], "results": ["Resultados encontrados nas páginas consultadas", "Matches in scanned pages", "Resultados en páginas consultadas", "Résultats dans les pages consultées", "Treffer auf geprüften Seiten", "Risultati nelle pagine consultate"], "more": ["Buscar mais oportunidades", "Find more opportunities", "Buscar más oportunidades", "Chercher plus d’offres", "Weitere Angebote suchen", "Cerca altre opportunità"], "avoid": ["Evitar ofertas já selecionadas ou copiadas", "Avoid previously selected or copied offers", "Evitar ofertas seleccionadas o copiadas", "Éviter les offres sélectionnées ou copiées", "Bereits ausgewählte oder kopierte Angebote vermeiden", "Evita offerte già selezionate o copiate"], "local": ["Histórico neste navegador, por conta. Copiar não envia.", "History in this browser, per account. Copying does not send.", "Historial en este navegador, por cuenta. Copiar no envía.", "Historique par compte dans ce navigateur. Copier n’envoie pas.", "Verlauf je Konto in diesem Browser. Kopieren sendet nicht.", "Cronologia per account in questo browser. Copiare non invia."], "queue": ["A fila usa os critérios marcados; links pessoais existentes são reutilizados.", "The queue uses checked criteria; existing personal links are reused.", "La cola usa los criterios marcados y reutiliza enlaces personales.", "La file suit les critères cochés et réutilise les liens personnels.", "Die Liste nutzt gewählte Kriterien und vorhandene persönliche Links.", "La coda usa i criteri scelti e riutilizza i link personali."], "partial": ["Continue buscando; a seleção usa páginas consultadas.", "Keep searching; selection uses scanned pages.", "Sigue buscando; la selección usa páginas consultadas.", "Poursuivez la recherche dans les pages suivantes.", "Weitere Seiten durchsuchen.", "Continua a cercare nelle prossime pagine."]} as const;
const B118_HISTORY_LIMIT=5000;
const B118_SCAN_PAGES=12;
type B118Size=typeof B118_SIZES[number];
// Local, per-account history of successful clipboard writes, not deliveries.
function b118HistoryKey(actor:string){return 'mp1184-copied:'+actor}
function b118ReadHistory(actor:string):string[]{try{const v:unknown=JSON.parse(localStorage.getItem(b118HistoryKey(actor))||'[]');return Array.isArray(v)?Array.from(new Set(v.filter((x):x is string=>typeof x==='string'&&/^(?:[a-f0-9-]{36}|shopee:[0-9]+:[0-9]+|ml:MLB[0-9]+)$/i.test(x)))).slice(-B118_HISTORY_LIMIT):[]}catch{return []}}
function b118Record(actor:string,id:string,key:string):boolean{try{const ids=new Set([id,key]);localStorage.setItem(b118HistoryKey(actor),JSON.stringify([...b118ReadHistory(actor).filter(x=>!ids.has(x)),...ids].slice(-B118_HISTORY_LIMIT)));return true}catch{return false}}
function b118Key(x:{id:string;market:string;source:string;mlProduct?:string}):string{
 // Use canonical product identity where available; otherwise the stable offer ID.
 try{const u=new URL(x.market==='mercadolivre'&&x.mlProduct?x.mlProduct:x.source);if(x.market==='shopee'&&/(^|\.)shopee\.com\.br$/i.test(u.hostname)){const m=u.pathname.match(/\/product\/(\d+)\/(\d+)(?:\/|$)|-i\.(\d+)\.(\d+)(?:\/|$)/i);if(m)return 'shopee:'+(m[1]||m[3])+':'+(m[2]||m[4]);}if(x.market==='mercadolivre'&&/(^|\.)mercadolivre\.com\.br$/i.test(u.hostname)){const m=u.pathname.match(/(?:^|\/)(MLB-?\d+)(?:[-/]|$)/i);if(m)return 'ml:'+m[1].replace('-','').toUpperCase()}}catch{}return x.id;
}
const b118RenewLabels={
 quantity:['Quantidade','Quantity','Cantidad','Quantité','Anzahl','Quantità'],
 avoid:['Evitar ofertas já copiadas','Avoid previously copied offers','Evitar ofertas ya copiadas','Éviter les offres déjà copiées','Bereits kopierte Angebote vermeiden','Evita offerte già copiate'],
 next:['Preparar novas ofertas','Prepare new offers','Preparar nuevas ofertas','Préparer de nouvelles offres','Neue Angebote vorbereiten','Prepara nuove offerte'],
 working:['Buscando ofertas…','Finding offers…','Buscando ofertas…','Recherche d’offres…','Angebote werden gesucht…','Ricerca offerte…'],
 empty:['Sem novas ofertas nesta seleção. Altere os filtros ou permita repetir.','No new offers in this selection. Change filters or allow repeats.','No hay nuevas ofertas en esta selección. Cambia los filtros o permite repetir.','Aucune nouvelle offre dans cette sélection. Modifiez les filtres ou autorisez les répétitions.','Keine neuen Angebote in dieser Auswahl. Filter ändern oder Wiederholungen erlauben.','Nessuna nuova offerta nella selezione. Cambia filtri o consenti ripetizioni.'],
 scan:['Continue buscando nas próximas páginas.','Continue searching the next pages.','Continúa buscando en las siguientes páginas.','Continuez la recherche dans les pages suivantes.','Auf den nächsten Seiten weitersuchen.','Continua la ricerca nelle prossime pagine.'],
 error:['Não foi possível preparar novas ofertas. Tente novamente.','Could not prepare new offers. Try again.','No se pudieron preparar nuevas ofertas. Intenta otra vez.','Impossible de préparer de nouvelles offres. Réessayez.','Neue Angebote konnten nicht vorbereitet werden. Erneut versuchen.','Impossibile preparare nuove offerte. Riprova.'],
 local:['Histórico de cópias neste navegador, por conta. Copiar não envia.','Copy history in this browser, per account. Copying does not send.','Historial de copias en este navegador, por cuenta. Copiar no envía.','Historique des copies dans ce navigateur, par compte. Copier n’envoie pas.','Kopierverlauf in diesem Browser, pro Konto. Kopieren sendet nicht.','Cronologia copie in questo browser, per account. Copiare non invia.'],
 storage:['Histórico não pôde ser salvo neste navegador.','History could not be saved in this browser.','No se pudo guardar el historial en este navegador.','Impossible d’enregistrer l’historique dans ce navigateur.','Verlauf konnte in diesem Browser nicht gespeichert werden.','Impossibile salvare la cronologia in questo browser.'],
 hint:['Selecione a quantidade. A busca respeita seus filtros e prioriza links pessoais encontrados.','Choose a quantity. Search follows your filters and prioritizes personal links found.','Elige la cantidad. La búsqueda respeta tus filtros y prioriza enlaces personales encontrados.','Choisissez la quantité. La recherche respecte vos filtres et privilégie les liens personnels trouvés.','Anzahl wählen. Die Suche beachtet Filter und bevorzugt gefundene persönliche Links.','Scegli la quantità. La ricerca rispetta i filtri e privilegia i link personali trovati.'],
} as const;
const b118Labels={
 title:['Ofertas para Compartilhar','Offers to share','Ofertas para compartir','Offres à partager','Angebote zum Teilen','Offerte da condividere'],
 start:['Gerar ofertas','Generate offers','Generar ofertas','Générer des offres','Angebote erstellen','Genera offerte'],
 hint:['Até 10 ofertas carregadas nesta seleção. Links pessoais prontos primeiro.','Up to 10 loaded offers. Ready personal links first.','Hasta 10 ofertas cargadas. Primero los enlaces personales listos.','Jusqu’à 10 offres chargées. Liens personnels prêts en premier.','Bis zu 10 geladene Angebote. Fertige persönliche Links zuerst.','Fino a 10 offerte caricate. Prima i link personali pronti.'],
 copy:['Copiar próxima oferta','Copy next offer','Copiar siguiente oferta','Copier la prochaine offre','Nächstes Angebot kopieren','Copia prossima offerta'],
 skip:['Pular','Skip','Saltar','Passer','Überspringen','Salta'],
 cancel:['Encerrar fila','End queue','Cerrar cola','Terminer la file','Liste beenden','Termina coda'],
 ready:['Link pessoal salvo','Personal link saved','Enlace personal guardado','Lien personnel enregistré','Persönlicher Link gespeichert','Link personale salvato'],
 needs:['Gere ou salve seu link pessoal antes de copiar.','Generate or save your personal link before copying.','Genera o guarda tu enlace personal antes de copiar.','Générez ou enregistrez votre lien personnel avant de copier.','Erstelle oder speichere deinen persönlichen Link vor dem Kopieren.','Genera o salva il tuo link personale prima di copiare.'],
 unavailable:['Oferta indisponível nesta seleção.','Offer unavailable in this selection.','Oferta no disponible en esta selección.','Offre indisponible dans cette sélection.','Angebot in dieser Auswahl nicht verfügbar.','Offerta non disponibile in questa selezione.'],
 copied:['Oferta copiada. Cole no WhatsApp ou onde preferir.','Offer copied. Paste in WhatsApp or anywhere you prefer.','Oferta copiada. Pégala en WhatsApp o donde prefieras.','Offre copiée. Collez-la dans WhatsApp ou ailleurs.','Angebot kopiert. In WhatsApp oder anderswo einfügen.','Offerta copiata. Incollala su WhatsApp o dove preferisci.'],
 failed:['Não foi possível copiar. Tente novamente ou abra a oferta.','Could not copy. Try again or open the offer.','No se pudo copiar. Intenta de nuevo o abre la oferta.','Copie impossible. Réessayez ou ouvrez l’offre.','Kopieren fehlgeschlagen. Erneut versuchen oder Angebot öffnen.','Impossibile copiare. Riprova o apri l’offerta.'],
 done:['Fila concluída','Queue completed','Cola terminada','File terminée','Liste abgeschlossen','Coda completata'],
 skipped:['Ofertas puladas','Offers skipped','Ofertas omitidas','Offres passées','Übersprungene Angebote','Offerte saltate'],
 copiedCount:['Ofertas copiadas','Offers copied','Ofertas copiadas','Offres copiées','Kopierte Angebote','Offerte copiate'],
 open:['Abrir oferta','Open offer','Abrir oferta','Ouvrir l’offre','Angebot öffnen','Apri offerta'],
 note:['Copiar não envia a mensagem. Cupons compartilhados podem ser escolhidos ao abrir a oferta.','Copying does not send the message. Shared coupons can be chosen when opening the offer.','Copiar no envía el mensaje. Los cupones compartidos se eligen al abrir la oferta.','Copier n’envoie pas le message. Les coupons partagés se choisissent en ouvrant l’offre.','Kopieren sendet keine Nachricht. Geteilte Gutscheine sind beim Öffnen des Angebots wählbar.','Copiare non invia il messaggio. I coupon condivisi si scelgono aprendo l’offerta.'],
} as const;
// B118.1: read-only batch proof for the existing authenticated local pilot. No candidate becomes a saved link.
const b118ProofLabels={
 start:['Gerar links da fila (piloto)','Generate queue links (pilot)','Generar enlaces de la cola (piloto)','Générer les liens de la file (pilote)','Listenlinks erzeugen (Pilot)','Genera link della coda (pilota)'],
 note:['Teste administrativo: os links abaixo não estão liberados para divulgação comercial.','Admin test: the links below are not cleared for commercial sharing.','Prueba administrativa: enlaces no habilitados para difusión comercial.','Test administrateur : liens non autorisés pour le partage commercial.','Admin-Test: Links nicht zur kommerziellen Freigabe zugelassen.','Test amministrativo: link non abilitati alla condivisione commerciale.'],
 progress:['Processados','Processed','Procesados','Traités','Verarbeitet','Elaborati'],
 ready:['Links pessoais existentes','Existing personal links','Enlaces personales existentes','Liens personnels existants','Vorhandene persönliche Links','Link personali esistenti'],
 candidates:['Links de teste gerados','Test links generated','Enlaces de prueba generados','Liens de test générés','Testlinks erstellt','Link di prova generati'],
 missing:['Não gerados','Not generated','No generados','Non générés','Nicht erstellt','Non generati'],
 copy:['Copiar oferta (teste)','Copy offer (test)','Copiar oferta (prueba)','Copier l’offre (test)','Angebot kopieren (Test)','Copia offerta (test)'],
 warning:['⚠️ TESTE INTERNO — comissão não confirmada. Não divulgar.','⚠️ INTERNAL TEST — commission not confirmed. Do not share.','⚠️ PRUEBA INTERNA — comisión no confirmada. No divulgar.','⚠️ TEST INTERNE — commission non confirmée. Ne pas diffuser.','⚠️ INTERNER TEST — Provision nicht bestätigt. Nicht verbreiten.','⚠️ TEST INTERNO — commissione non confermata. Non divulgare.'],
 copied:['Oferta de teste copiada','Test offer copied','Oferta de prueba copiada','Offre de test copiée','Testangebot kopiert','Offerta di prova copiata'],
 failed:['Falha ao copiar','Copy failed','Error al copiar','Échec de la copie','Kopieren fehlgeschlagen','Copia non riuscita'],
 copying:['Copiando…','Copying…','Copiando…','Copie…','Wird kopiert…','Copia in corso…'],
 unavailable:['Referência ou destino indisponível','Reference or destination unavailable','Referencia o destino no disponible','Référence ou destination indisponible','Referenz oder Ziel nicht verfügbar','Riferimento o destinazione non disponibile'],
} as const;
type B118ProofRow={id:string;title:string;kind:'ready'|'test'|'missing';url?:string};
type B118Proof={scope:string;epoch:number;total:number;rows:B118ProofRow[];running:boolean;copyStates:Record<string,'copying'|'copied'|'failed'>};
function b118ProofUrl(m:string, d:unknown):string|null{
 if(!d||typeof d!=='object')return null;const v=d as {candidate?:unknown;experimental?:unknown};
 if(v.experimental!==true||typeof v.candidate!=='string')return null;
 try{const u=new URL(v.candidate);if(u.protocol!=='https:'||u.username||u.password||u.port)return null;
  if(m==='shopee'&&u.origin==='https://s.shopee.com.br'&&u.pathname==='/an_redir'&&isShopeeExperimental(u.href))return u.href;
  if(m==='mercadolivre'&&mlExperimental(u.href))return u.href;
 }catch{}return null;
}
type B118Queue={scope:string;ids:string[];index:number;copied:number;skipped:number;notice:'copied'|'failed'|null};
function b118Pick<T extends {id:string}>(items:readonly T[],eligible:(x:T)=>boolean,ready:(x:T)=>boolean,limit:number,identity:(x:T)=>string):string[]{
 const seen=new Set<string>(),yes:string[]=[],no:string[]=[];
 for(const x of items){const key=identity(x);if(seen.has(key)||!eligible(x))continue;seen.add(key);(ready(x)?yes:no).push(x.id)}
 return [...yes,...no].slice(0,limit);
}
function b118Advance(q:B118Queue,id:string,kind:'copied'|'skipped'|'failed'):B118Queue{
 if(q.ids[q.index]!==id)return q;
 if(kind==='failed')return {...q,notice:'failed'};
 return {...q,index:q.index+1,copied:q.copied+(kind==='copied'?1:0),skipped:q.skipped+(kind==='skipped'?1:0),notice:kind==='copied'?'copied':null};
}
// B130H: the collection RPC sorts by the actor's actual save/update timestamp before pagination.
function collectionDate(x:GroupPost){return x.collectionRecentAt&&Number.isFinite(Date.parse(x.collectionRecentAt))?x.collectionRecentAt:x.created}
function orderCollection(items:GroupPost[]){return [...items].sort((a,b)=>Date.parse(collectionDate(b))-Date.parse(collectionDate(a))||a.id.localeCompare(b.id))}
// B130I: retain only confirmed personal actions, scoped to the actor. Never cache a link or mark.
function readCollectionRecency(actor:string):Record<string,number>{try{const v:unknown=JSON.parse(localStorage.getItem('mp130i-recent:'+actor)||'{}');if(!v||typeof v!=='object'||Array.isArray(v))return {};return Object.fromEntries(Object.entries(v).filter(([id,at])=>/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)&&typeof at==='number'&&Number.isFinite(at)&&at>0&&at<=Date.now()+60000))}catch{return {}}}
function recordCollectionRecency(actor:string,id:string){const previous=readCollectionRecency(actor);const at=Math.max(Date.now(),...Object.values(previous))+1;const next={...previous,[id]:at};try{localStorage.setItem('mp130i-recent:'+actor,JSON.stringify(Object.fromEntries(Object.entries(next).sort((a,b)=>b[1]-a[1]).slice(0,1500))))}catch{}return at}
function mergeCollectionRecency(items:GroupPost[],recent:Record<string,number>){return items.map(x=>{const at=recent[x.id];const server=Date.parse(collectionDate(x));return at&&(!Number.isFinite(server)||at>server)?{...x,collectionRecentAt:new Date(at).toISOString()}:x})}
const PAGE=20
const feedEnabled=process.env.NEXT_PUBLIC_MP3_B96_FEED_ENABLED==='true'
function newFeedRequest(){const bytes=crypto.getRandomValues(new Uint8Array(16));bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;const h=Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('');return [h.slice(0,8),h.slice(8,12),h.slice(12,16),h.slice(16,20),h.slice(20)].join('-')}
const active=(x:GroupPost)=>Date.parse(x.expires)>Date.now()
async function api(actor:string,payload:Record<string,unknown>,path='/api/mp3/offer-group',signal?:AbortSignal){
 const {data:{session}}=await supabase.auth.getSession();if(session?.user.id!==actor)throw Error('session')
 const r=await fetch(path,{method:'POST',headers:{Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify(payload),cache:'no-store',signal});const d=await r.json();if(!r.ok||d.ok!==true)throw Error(d.code||'error');return d
}
export default function MP3OfferGroup({actor,locale}:{actor:string;locale:unknown;products?:readonly LibrarySeed[]}){
 const lang=normalizarIdioma(locale),st=(k:Parameters<typeof shopsText>[1])=>shopsText(locale,k),t=(k:keyof typeof labels)=>labels[k][IDIOMAS.indexOf(lang)]
 const [items,setItems]=useState<GroupPost[]>([]),[admin,setAdmin]=useState(false),[category,setCategory]=useState<GroupCategory>('all'),[q,setQ]=useState(''),[more,setMore]=useState(false),[busy,setBusy]=useState(false),[status,setStatus]=useState(''),[loaded,setLoaded]=useState(false),[schemaReady,setSchemaReady]=useState(false)
 const [commissionPanel,setCommissionPanel]=useState<{actor:string;quotes:Record<string,PrivateCommissionQuote>}|null>(null)
 const [commissionGrant,setCommissionGrant]=useState<string|null>(null)
 const [commissionOrder,setCommissionOrder]=useState<'original'|'rate'|'amount'>('original')
 const [commissionPending,setCommissionPending]=useState(false)
 const [commissionResults,setCommissionResults]=useState<Record<string,'identity'|'no_offer'|'limit'|'unavailable'>>({})
 const commissionLock=useRef(false)
 const [folderView,setFolderView]=useState(false)
 const actorScopeRef=useRef<string|null>(null);
 function touchCollectionItem(id:string){if(!mounted.current||actorScopeRef.current!==actor)return;const collectionRecentAt=new Date(recordCollectionRecency(actor,id)).toISOString();setItems(current=>current.map(y=>y.id===id?{...y,collectionRecentAt}:y))}
 function reflectSavedLink(x:GroupPost,url:string,code:string){if(!mounted.current||actorScopeRef.current!==actor)return;const collectionRecentAt=new Date(recordCollectionRecency(actor,x.id)).toISOString();setItems(current=>current.map(y=>y.id===x.id?{...y,ownUrl:url,coupon:code||null,collectionRecentAt}:y));setB118Extra(q=>q?{...q,items:q.items.map(y=>y.id===x.id?{...y,ownUrl:url,coupon:code||null}:y)}:q);setChosen(y=>y?.id===x.id?{...y,ownUrl:url,coupon:code||null,collectionRecentAt}:y)}


 const [b118Queue,setB118Queue]=useState<B118Queue|null>(null),[b118Copying,setB118Copying]=useState(false);
 const b118Lock=useRef(false),b118Epoch=useRef(0);
 const [b118Size,setB118Size]=useState<B118Size>(10),[b118Avoid,setB118Avoid]=useState(true),[b118Preparing,setB118Preparing]=useState(false),[b118RenewNotice,setB118RenewNotice]=useState<keyof typeof b118RenewLabels|null>(null),[b118StorageFailed,setB118StorageFailed]=useState(false);
 const [b118Extra,setB118Extra]=useState<{scope:string;items:GroupPost[]}|null>(null);
 const b118PrepareAbort=useRef<AbortController|null>(null),b118Seen=useRef(new Set<string>()),b118Cursor=useRef(0),b118ScopeRef=useRef('');
 const [b118Proof,setB118Proof]=useState<B118Proof|null>(null);const b118ProofAbort=useRef<AbortController|null>(null),b118ProofCopyLock=useRef(false);
 const [favoriteView,setFavoriteView]=useState(false),[configShop,setConfigShop]=useState<Shop|null>(null)
 const [collectionReady,setCollectionReady]=useState(false),[collectionUnavailable,setCollectionUnavailable]=useState(false),[folders,setFolders]=useState<{id:string;name:string}[]>([]),[marks,setMarks]=useState<Record<string,{saved:boolean;folderId:string|null}>>({})
 const [personalFolderOpen,setPersonalFolderOpen]=useState(false),[personalFolderId,setPersonalFolderId]=useState(''),[personalFolderName,setPersonalFolderName]=useState('')
 const [folderFilter,setFolderFilter]=useState(''),[folderTarget,setFolderTarget]=useState<GroupPost|null>(null),[folderChoice,setFolderChoice]=useState(''),[folderName,setFolderName]=useState(''),[folderStatus,setFolderStatus]=useState('')
 const folderDialog=useRef<HTMLDialogElement>(null),collectionSeq=useRef(0),collectionReadyRef=useRef(false),folderFilterRef=useRef('')
 const [legacyRoute,setLegacyRoute]=useState(false)
 useEffect(()=>{setLegacyRoute(location.pathname==='/painel/produtos')
  if(location.pathname==='/painel/commerce'){location.replace('/painel/produtos'+location.search+location.hash)}
 },[])
 useEffect(()=>{if(folderTarget&&folderDialog.current&&!folderDialog.current.open)folderDialog.current.showModal()},[folderTarget?.id])
 const [communityChoices,setCommunityChoices]=useState<{id:string;name:string}[]>([]),[communityId,setCommunityId]=useState(''),[alsoCommunity,setAlsoCommunity]=useState(false),[communityUnavailable,setCommunityUnavailable]=useState(false),[communityLoading,setCommunityLoading]=useState(false),[singleOffer,setSingleOffer]=useState(false)
 const communitySeq=useRef(0)
 const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
 const [canPost,setCanPost]=useState(false),[references,setReferences]=useState<Partial<Record<Shop,string>>>({}),[shopFilter,setShopFilter]=useState<Shop|'all'>('all')
 const [raw,setRaw]=useState('')
 const [chosen,setChosen]=useState<GroupPost|null>(null),[own,setOwn]=useState(''),[coupon,setCoupon]=useState(''),[ready,setReady]=useState(false),[converting,setConverting]=useState(false),[converted,setConverted]=useState(false),[dialogStatus,setDialogStatus]=useState('')
 const [libraryChoice,setLibraryChoice]=useState<{actor:string;id:string;coupon:SharedCoupon}|null>(null)
 const [tikMobile,setTikMobile]=useState(false)
 const tikOwnInput=useRef<HTMLInputElement>(null)
 useEffect(()=>{setTikMobile(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1))},[])
 const tikClipboardSeq=useRef(0)
 useEffect(()=>()=>{tikClipboardSeq.current++},[actor,chosen?.id])
 const [personalText,setPersonalText]=useState<string|null>(null),[personalVersion,setPersonalVersion]=useState(0),[captionSaveFailed,setCaptionSaveFailed]=useState(false),[captionSavedKey,setCaptionSavedKey]=useState('')
 // B116: account-scoped preference on this device. No account credentials or product links stored here.
 const [captionPreference,setCaptionPreference]=useState<{actor:string;style:CaptionStyle;failed:boolean}|null>(null);
 const captionDefaultStyle=captionPreference?.actor===actor?captionPreference.style:'default';
 const [captionChoice,setCaptionChoice]=useState<{actor:string;id:string;style:CaptionStyle}|null>(null);
 function savedModelStyle(x:GroupPost):CaptionStyle|null{try{if(!x.ownUrl)return null;const v=JSON.parse(localStorage.getItem('mp-b106j-caption:'+actor+':'+x.id)||'null');return v?.link===x.ownUrl&&captionStyles.includes(v.style as CaptionStyle)?v.style as CaptionStyle:null}catch{return null}}
 const captionStyle=chosen&&captionChoice?.actor===actor&&captionChoice.id===chosen.id?captionChoice.style:(chosen?savedModelStyle(chosen):null)??captionDefaultStyle;
 useEffect(()=>{let style:CaptionStyle='default';try{style=captionStyleValue(localStorage.getItem(captionStyleKey(actor)))}catch{}setCaptionPreference({actor,style,failed:false})},[actor]);
 const [feedResult,setFeedResult]=useState<string>('');
 const [publicationMode,setPublicationMode]=useState(false);
 const [toFeed,setToFeed]=useState(false),[toCatalog,setToCatalog]=useState(false),[catalogs,setCatalogs]=useState<CatalogChoice[]>([]),[catalogId,setCatalogId]=useState(''),[catalogLoading,setCatalogLoading]=useState(false),[catalogFailed,setCatalogFailed]=useState(false),[catalogResult,setCatalogResult]=useState(''),[copyFeedback,setCopyFeedback]=useState<{kind:'offer'|'link'|'source';value:string;ok:boolean}|null>(null)
 const [cardCopy,setCardCopy]=useState<{actor:string;id:string;value:string;ok:boolean}|null>(null)
 const cardCopySequence=useRef(0)
 const copySequence=useRef(0)
 const catalogRequest=useRef(0),feedRequest=useRef<string|null>(null)
 // B130E: a publication intent exists only after the user explicitly confirms the selected destinations.
 const publicationIntent=useRef<{actor:string;id:string;feed:boolean;catalog:boolean;target:string}|null>(null)
 function resetDestinations(){publicationIntent.current=null;setPublicationMode(false);feedRequest.current=null;catalogRequest.current++;setToFeed(false);setToCatalog(false);setCatalogs([]);setCatalogId('');setCatalogLoading(false);setCatalogFailed(false);setCatalogResult('');copySequence.current++;setCopyFeedback(null)}
 async function selectCatalogs(){const request=++catalogRequest.current;setCatalogLoading(true);setCatalogFailed(false);try{const choices=await listOfferCatalogs(actor);if(!mounted.current||request!==catalogRequest.current)return;setCatalogs(choices);setCatalogId(choices.length===1?choices[0].id:'')}catch{if(mounted.current&&request===catalogRequest.current)setCatalogFailed(true)}finally{if(mounted.current&&request===catalogRequest.current)setCatalogLoading(false)}}
 const pending=useRef<{id:string;offer:GroupPost;timer:ReturnType<typeof setTimeout>;acked:boolean}|null>(null)
 const [desktopPilot,setDesktopPilot]=useState(false)
 const [b120ProdDesktop,setB120ProdDesktop]=useState(false)
 const [proAddAllowed,setProAddAllowed]=useState(false)
 const [b120CaptureGrant,setB120CaptureGrant]=useState<{actor:string;allowed:boolean}|null>(null)
 const desktopCapture=proAddAllowed&&(desktopPilot||b120ProdDesktop)&&b120CaptureGrant?.actor===actor&&b120CaptureGrant.allowed===true

 const [pilotUrl,setPilotUrl]=useState('')
 const [mlPilot,setMlPilot]=useState(false),[mlCommercial,setMlCommercial]=useState(false)
 const mlCandidateGuard=mlPilot||process.env.NODE_ENV==='production'
 const [shopeePilot,setShopeePilot]=useState(false),[shopeeCommercial,setShopeeCommercial]=useState(false)
 useEffect(()=>{const fine=matchMedia('(pointer:fine)').matches;setDesktopPilot(location.origin==='http://localhost:3010'&&fine);setB120ProdDesktop(location.origin==='https://minipage.pro'&&fine)},[])
 const [previewPending,setPreviewPending]=useState(false),[previewNotice,setPreviewNotice]=useState('')
 const previewProof=useRef<{source:string;proof:string}|null>(null)
 const [tick,setTick]=useState(0)
 const [smartCriteria,setSmartCriteria]=useState(0),[smartApplied,setSmartApplied]=useState(0);
 const smartRef=useRef(0);
 const smartText=(k:keyof typeof smartLabels)=>smartLabels[k][IDIOMAS.indexOf(lang)]||smartLabels[k][0];
 function resetSmart(){smartRef.current=0;setSmartCriteria(0);setSmartApplied(0)}
 function smartReadSafe(a:string){try{return smartRead(localStorage,a)}catch{return []}}
 function smartRecordSafe(a:string,keys:string[]){try{return smartRecord(localStorage,a,keys)}catch{return false}}
 const [discoverCount,setDiscoverCount]=useState<number|null>(null),[discoverSort,setDiscoverSort]=useState<DiscoverSort>('recent');
 const sortRef=useRef<DiscoverSort>('recent');
 const seq=useRef(0),offset=useRef(0),filters=useRef({q:'',category:'all' as GroupCategory,market:'all' as Shop|'all',favorites:false}),mutation=useRef(false),mounted=useRef(false),previewAbort=useRef<AbortController|null>(null),dialog=useRef<HTMLDialogElement>(null),composer=useRef<HTMLTextAreaElement>(null)
 function clearConvert(){if(pending.current){clearTimeout(pending.current.timer);pending.current=null}setConverting(false)}
 // Preserve the installed 1.20 bridge, message names, ack and timeout contract.
 useEffect(()=>{
  const listener=(event:MessageEvent)=>{const m=event.data,job=pending.current;if(event.source!==window||event.origin!==location.origin||!job||m?.type!=='MP88C_RESULT'||m.id!==job.id)return
   if(m.ack===true){if(job.acked)return;job.acked=true;clearTimeout(job.timer);job.timer=setTimeout(()=>{clearConvert();setDialogStatus(t('manualFallback'))},60000);return}
   clearConvert();if(m.ok===true&&typeof m.url==='string'&&validateGroupOwn(job.offer.source,m.url,'',true)){setOwn(m.url);setReady(false);setConverted(true);setDialogStatus(t('returned'))}else {setDialogStatus(t('manualFallback'))}
  };setConverting(false);window.addEventListener('message',listener);return()=>{window.removeEventListener('message',listener);if(pending.current){clearTimeout(pending.current.timer);pending.current=null}}
 },[actor,lang])
 useEffect(()=>{if(pending.current&&pending.current.offer.id!==chosen?.id)clearConvert()},[chosen?.id])
 useEffect(()=>{if(chosen&&dialog.current&&!dialog.current.open){dialog.current.showModal()}},[chosen?.id])
 useEffect(()=>{const timer=setInterval(()=>setTick(n=>n+1),30000);return()=>clearInterval(timer)},[])
 function applyCollection(d:any){if(d.collection_version!==105||!Array.isArray(d.folders)||!d.marks||typeof d.marks!=='object')throw Error('collection');setFolders(d.folders);setMarks(d.marks);collectionReadyRef.current=true;setCollectionReady(true);setCollectionUnavailable(false)}
 async function refreshCollection(){const n=++collectionSeq.current;try{const d=await api(actor,{op:'collection_meta'});if(mounted.current&&n===collectionSeq.current)applyCollection(d)}catch{if(mounted.current&&n===collectionSeq.current){if(!collectionReadyRef.current)setCollectionReady(false);setCollectionUnavailable(true)}}}
 const isSaved=(x:GroupPost)=>marks[x.id]?.saved??!!x.ownUrl
 async function changeBookmark(x:GroupPost,saved:boolean,folderId?:string|null){if(busy||mutation.current||converting)return;mutation.current=true;setBusy(true);setFolderStatus('');try{const d=await api(actor,{op:'collection_set',id:x.id,saved,folderId:folderId??null,keepFolder:folderId===undefined,keepSaved:folderId!==undefined});if(!mounted.current)return;collectionSeq.current++;applyCollection(d);if(!d.marks?.[x.id]||(folderId===undefined?d.marks[x.id].saved!==saved:d.marks[x.id].folderId!==folderId))throw Error('collection');if(folderId!==undefined?!!folderId:saved)touchCollectionItem(x.id);setFolderTarget(null);if(filters.current.favorites)await load(filters.current);setStatus(t(folderId!==undefined?(folderId?'folderSaved':'folderDone'):(saved?'bookmarkDone':'unbookmarkDone')))}catch{if(mounted.current){setFolderStatus(t('collectionError'));setStatus(t('collectionError'))}}finally{mutation.current=false;if(mounted.current)setBusy(false)}}
 function openFolder(x:GroupPost){setFolderChoice(marks[x.id]?.folderId||'');setFolderName('');setFolderStatus('');setFolderTarget(x)}
 async function createFolder(){
  const name=folderName.trim(),target=folderTarget;if(!name||busy||mutation.current||converting)return;mutation.current=true;setBusy(true);setFolderStatus('');
  try{const d=await api(actor,{op:'collection_create',name});if(!mounted.current)return;collectionSeq.current++;applyCollection(d);if(typeof d.folderId!=='string'||!d.folders.some((f:any)=>f.id===d.folderId))throw Error('folder');setFolderName('');
   if(target){setFolderChoice(d.folderId);const saved=await api(actor,{op:'collection_set',id:target.id,saved:true,folderId:d.folderId,keepSaved:true});if(!mounted.current)return;collectionSeq.current++;applyCollection(saved);if(saved.marks?.[target.id]?.folderId!==d.folderId)throw Error('collection');touchCollectionItem(target.id);setFolderTarget(null);if(filters.current.favorites)await load(filters.current);setStatus(t('folderSaved'))}
   else{folderFilterRef.current=d.folderId;setFolderFilter(d.folderId);await load(filters.current);setFolderStatus(t('folderDone'))}
  }catch{if(mounted.current)setFolderStatus(t('collectionError'))}finally{mutation.current=false;if(mounted.current)setBusy(false)}
 }
 function selectCollectionView(view:'discover'|'favorites'|'folders',id=''){if(busy||mutation.current||converting)return;resetSmart();sortRef.current='recent';setDiscoverSort('recent');setDiscoverCount(null);setFolderView(view==='folders');setFavoriteView(view!=='discover');setItems([]);setMore(false);folderFilterRef.current=id;setFolderFilter(id);setFolderName('');setFolderStatus('');setQ('');setCategory('all');setShopFilter('all');void load({q:'',category:'all',market:'all',favorites:view!=='discover'})}
 async function deleteFolder(){const id=folderFilterRef.current;if(!id||busy||mutation.current||!window.confirm(t('folderDeleteConfirm')))return;mutation.current=true;setBusy(true);try{const d=await api(actor,{op:'collection_delete',folderId:id});if(!mounted.current)return;collectionSeq.current++;applyCollection(d);folderFilterRef.current='';setFolderFilter('');await load(filters.current);setStatus(t('folderDone'))}catch{if(mounted.current)setStatus(t('collectionError'))}finally{mutation.current=false;if(mounted.current)setBusy(false)}}
 async function load(f:{q:string;category:GroupCategory;market:Shop|'all';favorites?:boolean}=filters.current,append=false,offerId?:string,intent?:CommunityIntent){
  const nextFilters={...f,favorites:f.favorites??filters.current.favorites};
  const smartMask=smartEnabled&&!offerId&&!nextFilters.favorites?smartRef.current:0;
  const token=++seq.current;const requestedSort=sortRef.current;if(!append){setDiscoverCount(null);setCommissionOrder('original');}setBusy(true);setStatus('');setSingleOffer(!!offerId);if(!offerId){const u=new URL(location.href);if(u.searchParams.has('oferta')||u.searchParams.has('acao')){u.searchParams.delete('oferta');u.searchParams.delete('acao');history.replaceState(history.state,'',u.pathname+u.search+u.hash)}}
  try{const listPayload={...nextFilters,productIndicators:true,commissionPanel:true,offset:append?offset.current:0};let d;let smartOffset=0,smartMore=false,smartItems:GroupPost[]=[];
   if(smartMask){let pos=listPayload.offset;const quotes:Record<string,PrivateCommissionQuote>={};
    for(let p=0;p<5&&pos<=5000;p++){
     const r=await api(actor,{op:'list',...listPayload,offset:pos,discoverSort:smartMask&SMART_SALES?'sold':'recent',smartSelection:true});
     if(token!==seq.current||!mounted.current)return;
     if(r.discover_version!==114||!Number.isInteger(r.active_count)||r.version!==90||r.preview_version!==94||r.shared_version!==101||!Array.isArray(r.items))throw Error('smart_page');
     const raw=(r.items as GroupPost[]).slice(0,PAGE);d=r;Object.assign(quotes,r.commissionQuotes||{});
     smartItems.push(...raw.filter(x=>panelShop(x.market)&&sharedShop(x.market)&&completeOffer(x)&&smartScore(x,quotes[x.id],smartMask)!==null));
     pos+=raw.length;smartMore=r.items.length>PAGE&&raw.length===PAGE&&pos<=5000;
     if(!smartMore||smartItems.length>=PAGE)break;
    }
    if(!d)throw Error('smart_page');smartOffset=pos;d={...d,commissionQuotes:quotes};
   }else for(let attempt=0;;attempt++){if(offerId)d=await api(actor,{op:'shared_item',id:offerId,commissionPanel:true});else if(nextFilters.favorites){try{d=await api(actor,{op:'collection_list',...listPayload,folderId:folderFilterRef.current||null})}catch(e){if(collectionReadyRef.current)throw e;d=await api(actor,{op:'list',...listPayload})}}else d=await api(actor,{op:'list',...listPayload,discoverSort:requestedSort});if(token!==seq.current||!mounted.current)return;if(offerId||attempt>=2||d.items.length<=PAGE||listPayload.offset+PAGE>5000||(d.items as GroupPost[]).slice(0,PAGE).some(x=>panelShop(x.market)))break;listPayload.offset+=PAGE;}if(!offerId&&!nextFilters.favorites){if(d.discover_version!==114||!Number.isInteger(d.active_count)||d.active_count<0)throw Error('schema114d');setDiscoverCount(d.active_count)}if(d.collection_version===105){collectionSeq.current++;applyCollection(d)}const rawPage=smartMask?smartItems:(d.items as GroupPost[]).slice(0,PAGE);const visiblePage=rawPage.filter(x=>panelShop(x.market));const page=nextFilters.favorites&&!offerId?mergeCollectionRecency(visiblePage,readCollectionRecency(actor)):visiblePage;

   // B130Y: keep commercial quotes separate from GroupPost, publication and clipboard payloads.
   const incoming:Record<string,PrivateCommissionQuote>={};for(const x of page){const v=d.commissionQuotes?.[x.id];if(v&&typeof v.rate==='number'&&Number.isFinite(v.rate)&&v.rate>=0&&v.rate<=100&&(v.kind==='total'||v.kind==='extra')&&(v.scope==='account'||v.scope==='reference')&&typeof v.observedAt==='string'&&typeof v.validUntil==='string'&&Number.isFinite(Date.parse(v.observedAt))&&Date.parse(v.validUntil)>Date.now())incoming[x.id]=v;}
   setCommissionGrant(d.commissionPilot===true?actor:null);
   setCommissionPanel(previous=>{const quotes=append&&previous?.actor===actor?{...previous.quotes}:{};for(const x of page)delete quotes[x.id];return {actor,quotes:{...quotes,...incoming}}});
   setB118Extra(q=>q?{...q,items:q.items.map(x=>page.find(y=>y.id===x.id)||x)}:q);setItems(old=>append?[...old,...page.filter(x=>!old.some(y=>y.id===x.id))]:page);offset.current=smartMask?smartOffset:listPayload.offset+rawPage.length;filters.current=nextFilters;setFavoriteView(nextFilters.favorites);setMore(smartMask?smartMore:!offerId&&d.items.length>PAGE&&offset.current<=5000);setAdmin(d.admin===true);setProAddAllowed(d.proAddAllowed===true);if(typeof d.extensionCapture==='boolean')setB120CaptureGrant({actor,allowed:d.extensionCapture});setShopeePilot(d.shopeePilot===true);setShopeeCommercial(d.shopeeCommercial===true);setMlPilot(d.mlPilot===true);setMlCommercial(d.mlCommercial===true);setSchemaReady(d.version===90&&d.preview_version===94&&d.shared_version===101);setCanPost(d.version===90&&d.preview_version===94&&d.shared_version===101);setReferences(d.references||{});setLoaded(true);
   // The shared-item endpoint returns only the current actor's personal link. No writes on navigation.
   if(offerId&&intent){const u=new URL(location.href);u.searchParams.delete('acao');history.replaceState(history.state,'',u.pathname+u.search+u.hash);const target=page.find(x=>x.id===offerId);if(target&&d.version===90&&d.preview_version===94&&d.shared_version===101&&active(target)&&sharedShop(target.market)&&completeOffer(target)){if(intent==='favorite'){try{const saved=await api(actor,{op:'collection_set',id:target.id,saved:true,keepFolder:true,folderId:null});if(mounted.current&&token===seq.current){collectionSeq.current++;applyCollection(saved);if(saved.marks?.[target.id]?.saved===true)touchCollectionItem(target.id);setStatus(t('bookmarkDone'))}}catch{if(mounted.current)setStatus(t('collectionError'))}return}choose(target,false);if(intent==='feed'&&feedEnabled)setToFeed(true);if(intent==='catalog'){setToCatalog(true);void selectCatalogs()}}}
  }catch{if(token===seq.current&&mounted.current)setStatus(t('error'))}finally{if(token===seq.current&&mounted.current)setBusy(false)}
 }
 useEffect(()=>{mounted.current=true;actorScopeRef.current=actor;resetSmart();setCommissionGrant(null);setCommissionPanel(null);setCommissionOrder('original');setCommissionResults({});setCommissionPending(false);publicationIntent.current=null;b118Epoch.current++;b118Lock.current=false;b118Seen.current.clear();b118Cursor.current=0;b118PrepareAbort.current?.abort();b118PrepareAbort.current=null;setB118Preparing(false);setB118Extra(null);setB118RenewNotice(null);setB118StorageFailed(false);setB118Avoid(true);setB118Size(10);setB118Copying(false);setB118Queue(null);sortRef.current='recent';setDiscoverSort('recent');setDiscoverCount(null);setAdmin(false);setProAddAllowed(false);setB120CaptureGrant(null);setItems([]);setFolderView(false);setFavoriteView(false);setFolders([]);setMarks({});setCollectionReady(false);collectionReadyRef.current=false;setCollectionUnavailable(false);folderFilterRef.current='';setFolderFilter('');setFolderTarget(null);setFolderName('');setFolderChoice('');setFolderStatus('');setShopeePilot(false);setShopeeCommercial(false);setMlPilot(false);setMlCommercial(false);setReferences({});setConfigShop(null);setChosen(null);setCommunityChoices([]);setAlsoCommunity(false);setCommunityId('');setCommunityUnavailable(false);setRaw('');setLoaded(false);setSchemaReady(false);setCanPost(false);setCategory('all');setShopFilter('all');setQ('');filters.current={q:'',category:'all',market:'all',favorites:false};const params=new URLSearchParams(location.search),target=params.get('oferta');void load(filters.current,false,target&&uuid.test(target)?target:undefined,communityIntent(params.get('acao')));void refreshCollection();return()=>{mounted.current=false;seq.current++;collectionSeq.current++;communitySeq.current++;previewAbort.current?.abort();previewAbort.current=null}},[actor])
 // Contributor capture starts only from a trusted desktop gesture; consumers never run this path.
 const parsed=useMemo(()=>{const d=groupDraft(raw);return d&&sharedShop(d.market)&&panelShop(d.market)?d:null},[raw])
 function paste(s:string){setRaw(s)}
 useEffect(()=>{if(!canPost||!desktopCapture)return;const consume=()=>{if(mutation.current||!location.hash.startsWith('#mp88capture='))return;try{const q=new URLSearchParams(location.hash.slice(1));const value=groupCapturePaste(q.get('mp88capture')||'',q.get('title')||'',q.get('price')||'');if(value){paste(value);}else setStatus(t('invalid'))}finally{history.replaceState(history.state,'',location.pathname+location.search)}};consume();window.addEventListener('hashchange',consume);return()=>window.removeEventListener('hashchange',consume)},[canPost,desktopCapture])
 // B102A: refresh the real community destinations for each new contribution.
 useEffect(()=>{
  if(!canPost||!desktopCapture||chosen?.id!=='draft')return;
  const n=++communitySeq.current,controller=new AbortController();
  setCommunityChoices([]);setCommunityLoading(true);setCommunityUnavailable(false);
  const timeout=setTimeout(()=>controller.abort(),10000);
  void (async()=>{try{
   const {data:{session}}=await supabase.auth.getSession();if(session?.user.id!==actor)throw Error('session');
   const response=await fetch('/api/mp3/communities?mode=list',{headers:{Authorization:'Bearer '+session.access_token},cache:'no-store',signal:controller.signal});
   const d=await response.json();if(!response.ok||d.ok!==true||!Array.isArray(d.communities))throw Error('unavailable');
   if(mounted.current&&n===communitySeq.current)setCommunityChoices(d.communities.filter((c:{id:string;name:string;state:string;role:string})=>c&&typeof c.id==='string'&&uuid.test(c.id)&&typeof c.name==='string'&&c.name.trim()&&c.state==='active'&&['owner','moderator'].includes(c.role)).map((c:{id:string;name:string})=>({id:c.id,name:c.name})));
  }catch{if(mounted.current&&n===communitySeq.current){setCommunityChoices([]);setCommunityUnavailable(true)}}finally{clearTimeout(timeout);if(mounted.current&&n===communitySeq.current)setCommunityLoading(false)}})();
  return()=>{communitySeq.current++;clearTimeout(timeout);controller.abort()};
 },[actor,canPost,desktopCapture,chosen?.id]);
 function close(){if(mutation.current)return;setLibraryChoice(null);tikClipboardSeq.current++;setPilotUrl('');resetDestinations();previewAbort.current?.abort();previewAbort.current=null;previewProof.current=null;setPreviewPending(false);setPreviewNotice('');clearConvert();setChosen(null);setDialogStatus('')}
 async function preparePreview(post:GroupPost,browser=false){
  if(!browser||!desktopCapture||post.id!=='draft'||!sharedShop(post.market))return;
  previewAbort.current?.abort();previewProof.current=null;setPreviewNotice('');setDialogStatus('');setPreviewPending(true);
  setChosen(x=>x?.id==='draft'&&x.source===post.source?{...x,title:t('generic')+' · '+(markets[x.market]||x.market),title_pending:true,price:null,price_min:null,price_max:null,previous:null,rangePromo:null,image:null}:x);
  const controller=new AbortController();previewAbort.current=controller;const timer=setTimeout(()=>controller.abort(),32000);
  const current=()=>mounted.current&&previewAbort.current===controller&&!controller.signal.aborted;
  try{
   const capture=await requestBrowserPreview(post.source,controller.signal);if(!current())return;
   console.info('[mp101 browser preview]',capture.ok?'captured':capture.code,{title:!!capture.title,price:!!capture.price,image:!!capture.image});
   if(!capture.ok){setPreviewNotice(t('sharedMissing'));return}
   const d=await api(actor,{op:'browser_preview',source:post.source,rights:true,destination:capture.destination,title:capture.title,price:capture.price,image:capture.image,terms:capture.terms,indicators:capture.indicators},'/api/mp3/offer-group',controller.signal);if(!current())return;
   if(d.stage!=='ready'||typeof d.proof!=='string'){console.info('[B130O captura]',d.stage==='not_allowed'?'not_allowed':'preview_incomplete');setPreviewNotice(t(d.stage==='not_allowed'?'previewPolicy':'sharedMissing'));return}
   const name=groupTitle(d.title),amount={price:observedPrice(d.price),price_min:observedPrice(d.price_min),price_max:observedPrice(d.price_max)},image=typeof d.image==='string'?d.image:null;
   const terms=commercialTerms(amount,{current:amount.price,...(d.terms&&typeof d.terms==='object'?d.terms:{})});
   if(amount.price_min!=null&&amount.price_max!=null&&post.market==='shopee')console.info('[B106J FAIXAS]',{captura:!!(capture.terms as {rangePromo?:unknown}|undefined)?.rangePromo,servidor:!!terms.rangePromo,diagnostico:(capture.terms as {rangeDiagnostic?:unknown}|undefined)?.rangeDiagnostic});
   const pasted=parsed?.source===post.source?confirmedPrevious(amount,parsed.price,parsed.previous):null;
   const previous=terms.couponPrice!==null?null:(terms.previous??(post.market==='tiktok'?null:pasted));
   const next={...post,title:name||post.title,category:name?groupCategory(name):post.category,...amount,previous,observedPrevious:terms.previous!==null,couponPrice:terms.couponPrice,rangePromo:terms.rangePromo??null,image,title_pending:!name};
   if(completeOffer(next))previewProof.current={source:post.source,proof:d.proof};else setPreviewNotice(t('sharedMissing'));
   setChosen(x=>x?.id==='draft'&&x.source===post.source?next:x);
  }catch(e){if(mounted.current&&previewAbort.current===controller){const code=e instanceof Error?e.message:'';console.info('[B130O captura]',['denied','session','unavailable','invalid','limit','incomplete_offer'].includes(code)?code:controller.signal.aborted?'timeout':'request_failed');setPreviewNotice(t('sharedMissing'))}}finally{clearTimeout(timer);if(previewAbort.current===controller){previewAbort.current=null;if(mounted.current){setPreviewPending(false);if(controller.signal.aborted)setPreviewNotice(t('sharedMissing'))}}}
 }
 function publish(){
  if(!canPost||!desktopCapture||busy||mutation.current||!parsed)return
  const now=new Date();const draft:GroupPost={id:'draft',source:parsed.source,market:parsed.market,title:t('generic')+' · '+(markets[parsed.market]||parsed.market),category:'other',price:null,price_min:null,price_max:null,previous:null,created:now.toISOString(),expires:new Date(now.getTime()+30*86400000).toISOString(),ownUrl:null,coupon:null,title_pending:true}
  choose(draft,true)
 }
 async function setReference(m:Shop,value:string){if(!panelShop(m)||busy||mutation.current)return;const ref=value.trim();if(m==='mercadolivre'&&mlPilot&&ref){if(!mlReference(ref)&&!mlShort(ref)){setStatus(t('mlReferenceRequired'));return}if(!window.confirm(t('mlConfirm')))return}else if(ref&&!shopReference(m,ref)){setStatus(st('unsupported'));return}mutation.current=true;setBusy(true);try{const d=await api(actor,m==='mercadolivre'&&mlPilot&&ref?{op:'ml_reference',value:ref,confirmed:true}:{op:'reference',market:m,value:ref||null});setReferences(d.references||{});setStatus(st('saved'))}catch(e){setStatus(e instanceof Error&&e.message==='ml_reference_required'?t('mlReferenceRequired'):t('error'))}finally{mutation.current=false;setBusy(false)}}
 function revise(x:GroupPost){if(!desktopCapture)return;paste(x.source);requestAnimationFrame(()=>{composer.current?.focus();composer.current?.scrollIntoView({block:'center',behavior:'smooth'})})}
 function choose(x:GroupPost,browser=false,_shareOnly=false){if(!panelShop(x.market))return;setLibraryChoice(null);tikClipboardSeq.current++;setPersonalFolderOpen(false);setPersonalFolderId(marks[x.id]?.folderId||'');setPersonalFolderName('');setPersonalText(null);setCaptionSaveFailed(false);setCaptionSavedKey('');setCaptionChoice(null);setPilotUrl('');setAlsoCommunity(false);setCommunityId('');if(x.id==='draft'){setCommunityChoices([]);setCommunityUnavailable(false);setCommunityLoading(true)}previewProof.current=null;resetDestinations();setFeedResult('');clearConvert();setConverted(false);setChosen(x.market==='mercadolivre'&&!x.mlProduct?{...x,mlProduct:capturedMlProduct(x.source)??undefined}:x);setOwn(x.ownUrl||'');setCoupon(x.coupon||'');setReady(!!x.ownUrl&&shopOwn(x.source,x.ownUrl,x.source===x.ownUrl));setDialogStatus('');previewAbort.current?.abort();previewAbort.current=null;setPreviewPending(false);setPreviewNotice('');if(x.id==='draft'&&browser)void preparePreview(x,true)}
 async function saveGeneratedCandidate(x:GroupPost,url:string,op:'shopee_save'|'ml_save',code:string){
  if(!mounted.current||actorScopeRef.current!==actor)return false;
  if(!active(x)||!shopOwn(x.source,url,false)||url===x.mlProduct||(code&&!/^[A-Za-z0-9_-]{1,40}$/.test(code))){setDialogStatus(t('saveError'));return false;}
  try{const saved=await api(actor,{op,id:x.id,candidate:url,coupon:code,confirmed:true});if(saved.url!==url||saved.persisted!==true)throw Error('link_not_persisted');if(!mounted.current||actorScopeRef.current!==actor)return false;reflectSavedLink(x,url,code);setReady(true);setDialogStatus(t('commercialSaved'));if(publicationIntent.current?.actor===actor&&publicationIntent.current.id===x.id){if(personalText!==null){const ok=persistCaption(x,url,personalText);setCaptionSaveFailed(!ok);if(!ok){setDialogStatus(t('personalStorageError'));return false}}await finishPublicationAfterSave({...x,ownUrl:url,coupon:code||null})}return true}catch(e){if(mounted.current&&actorScopeRef.current===actor)setDialogStatus(t('linkNotPersisted')+' ('+(e instanceof Error&&/^[a-z_0-9]{1,40}$/.test(e.message)?e.message:'error')+').');return false}
 }
 async function testShopee(x:GroupPost,autoSave=false,code=(x.coupon||'').trim()){
  if(!shopeePilot||busy||mutation.current||converting||x.id==='draft'||x.market!=='shopee'||!active(x))return
  setPilotUrl('');if(!/^\d{11}$/.test(references.shopee||'')){setDialogStatus(t('pilotId'));return}
  mutation.current=true;setBusy(true);setDialogStatus('');try{const d=await api(actor,{op:'shopee_candidate',id:x.id});if(!mounted.current||actorScopeRef.current!==actor)return;const u=new URL(d.candidate);if(d.experimental!==!shopeeCommercial||u.origin!=='https://s.shopee.com.br'||u.pathname!=='/an_redir')throw Error('invalid');setPilotUrl(u.href);if(shopeeCommercial){setOwn(u.href);setConverted(true);setReady(false);setDialogStatus(t('commercialReady'));if(autoSave||publicationIntent.current?.actor===actor&&publicationIntent.current.id===x.id&&personalText===null)await saveGeneratedCandidate(x,u.href,'shopee_save',code)}else setDialogStatus(t('pilotReady'))}catch(e){if(mounted.current)setDialogStatus(t(e instanceof Error&&e.message==='pilot_id_required'?'pilotId':e instanceof Error&&e.message==='pilot_destination_unavailable'?'pilotDestination':'error'))}finally{mutation.current=false;if(mounted.current)setBusy(false)}
 }
 async function identifyMlProduct(x:GroupPost){
  if(!desktopCapture||!mlPilot||busy||mutation.current||previewPending||x.id==='draft'||x.market!=='mercadolivre'||!active(x))return;
  mutation.current=true;setBusy(true);setDialogStatus(t('previewLoading'));
  const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),32000);
  try{const capture=await requestBrowserPreview(x.source,controller.signal);if(!capture.ok)throw Error('incomplete_offer');
   const d=await api(actor,{op:'browser_preview',source:x.source,rights:true,destination:capture.destination,title:capture.title,price:capture.price,image:capture.image},'/api/mp3/offer-group',controller.signal);
   if(d.stage!=='ready'||typeof d.proof!=='string')throw Error('incomplete_offer');
   const saved=await api(actor,{op:'ml_attach_destination',id:x.id,source:x.source,offerProof:d.proof,rights:true},'/api/mp3/offer-group',controller.signal);
   const dest=capturedMlProduct(saved.mlProduct);if(!dest)throw Error('invalid');if(!mounted.current)return;
   setChosen(y=>y?.id===x.id?{...y,mlProduct:dest}:y);setItems(old=>old.map(y=>y.id===x.id?{...y,mlProduct:dest}:y));setB118Extra(q=>q?{...q,items:q.items.map(y=>y.id===x.id?{...y,mlProduct:dest}:y)}:q);setDialogStatus(t('mlIdentified'));
  }catch(e){if(mounted.current)setDialogStatus(t(e instanceof Error&&e.message==='ml_identity_changed'?'mlIdentityChanged':e instanceof Error&&e.message==='commercial_unavailable'?'commercialUnavailable':'sharedMissing'))}finally{clearTimeout(timer);mutation.current=false;if(mounted.current)setBusy(false)}
 }
 async function testMercadoLivre(x:GroupPost,autoSave=false,code=(x.coupon||'').trim()){
  if(!mlPilot||busy||mutation.current||converting||x.id==='draft'||x.market!=='mercadolivre'||!active(x))return
  setPilotUrl('');if(!mlReference(references.mercadolivre)){setDialogStatus(t('mlReferenceRequired'));return}
  mutation.current=true;setBusy(true);setDialogStatus('');try{const d=await api(actor,{op:'ml_candidate',id:x.id});if(!mounted.current||actorScopeRef.current!==actor)return;if(d.experimental!==!mlCommercial||typeof d.candidate!=='string'||!mlExperimental(d.candidate))throw Error('invalid');setPilotUrl(d.candidate);if(mlCommercial){setOwn(d.candidate);setConverted(true);setReady(false);setDialogStatus(t('commercialReady'));if(autoSave||publicationIntent.current?.actor===actor&&publicationIntent.current.id===x.id&&personalText===null)await saveGeneratedCandidate(x,d.candidate,'ml_save',code)}else setDialogStatus(t('pilotReady'))}catch(e){if(mounted.current)setDialogStatus(t(e instanceof Error&&e.message==='ml_reference_required'?'mlReferenceRequired':e instanceof Error&&e.message==='ml_destination_unavailable'?'mlDestination':'error'))}finally{mutation.current=false;if(mounted.current)setBusy(false)}
 }
 function startConversion(x:GroupPost){if(converting||busy||mutation.current||!active(x)||x.market!=='shopee')return;setOwn('');setConverted(false);setReady(false);if(!desktopPilot){setDialogStatus(t('manualFallback'));return}if(!legacyRoute){location.assign('/painel/produtos?oferta='+encodeURIComponent(x.id)+'&acao=share');return}const id=crypto.randomUUID();setConverting(true);setDialogStatus('');pending.current={id,offer:x,acked:false,timer:setTimeout(()=>{clearConvert();setDialogStatus(t('manualFallback'))},5000)};window.postMessage({type:'MP88C_CONVERT',id,source:x.source},location.origin)}
 // B110A: only an explicit user gesture may read the clipboard; the existing save action remains mandatory.
 async function readTikCopied(x:GroupPost){
  if(x.market!=='tiktok'||x.ownUrl||own.trim()||busy||converting||mutation.current||!active(x))return;
  const token=++tikClipboardSeq.current;setDialogStatus('');
  try{const text=await navigator.clipboard.readText();if(!mounted.current||token!==tikClipboardSeq.current||mutation.current)return;
   const url=b110aTikCopied(text);if(!url||url.replace(/\/$/,'')===x.source.replace(/\/$/,'')||!shopOwn(x.source,url,false)){setDialogStatus(t('tikPasteFallback'));return}
   setOwn(url);setReady(false);setDialogStatus('');
  }catch{if(mounted.current&&token===tikClipboardSeq.current&&!mutation.current){setDialogStatus(t('tikMobilePaste'));tikOwnInput.current?.focus()}}
 }
 function generate(x:GroupPost){if(!schemaReady||converting||busy||mutation.current||!active(x)||!isShop(x.market))return;choose(x,false);if(shopeeCommercial&&x.market==='shopee'&&!x.ownUrl&&/^\d{11}$/.test(references.shopee||''))void testShopee(x,true);else if(mlCommercial&&x.market==='mercadolivre'&&!x.ownUrl&&(!x.mlProduct||!!mlDestination(x.mlProduct))&&mlReference(references.mercadolivre))void testMercadoLivre(x,true)}
 async function copySource(s:string){await copyValue('source',s)}
 async function copyValue(kind:'offer'|'link'|'source',value:string){
  const token=++copySequence.current;setCopyFeedback(null);
  try{await navigator.clipboard.writeText(value);if(mounted.current&&token===copySequence.current)setCopyFeedback({kind,value,ok:true})}
  catch{if(mounted.current&&token===copySequence.current)setCopyFeedback({kind,value,ok:false})}
 }
 const rangeFor=(x:GroupPost)=>(x.market==='shopee'||x.market==='tiktok')?rangePromotion(x,x.rangePromo):null;
 const rangeOff=(r:RangePromo)=>r.percent+'% '+t('rangeAdvertised');
 const displayPrice=(x:GroupPost)=>rangeFor(x)?t('fromPrice')+' '+groupMoney(rangeFor(x)!.currentMin,lang):x.price==null&&x.price_min!=null&&x.price_max!=null&&x.price_min<x.price_max?t('fromPrice')+' '+groupMoney(x.price_min,lang):offerPriceLabel(x,lang)
 const commercialCandidate=shopeeCommercial&&chosen?.market==='shopee'&&!!pilotUrl&&own.trim()===pilotUrl
 const storedCandidate=!!chosen?.ownUrl&&chosen.ownUrl===own.trim()&&isShopeeExperimental(own.trim())
 const mlCommercialCandidate=mlCommercial&&chosen?.market==='mercadolivre'&&!!pilotUrl&&own.trim()===pilotUrl
 const mlStoredCandidate=mlCommercial&&chosen?.market==='mercadolivre'&&!!chosen.ownUrl&&chosen.ownUrl===own.trim()&&mlExperimental(own.trim())
 const tikSameLink=chosen?.market==='tiktok'&&chosen.source===own.trim()&&/^https:\/\/(?:vt|vm)\.tiktok\.com\/[A-Za-z0-9_-]+\/?$/.test(own.trim())&&!chosen.ownUrl;
 const alive=!!chosen&&active(chosen),valid=!!chosen&&alive&&(!chosen.mlProduct||own.trim()!==chosen.mlProduct)&&(!isShopeeExperimental(own.trim())||commercialCandidate||storedCandidate)&&(!mlCandidateGuard||chosen.market!=='mercadolivre'||!mlExperimental(own.trim())||mlCommercialCandidate||mlStoredCandidate)&&shopOwn(chosen.source,own.trim(),(!!chosen.ownUrl&&chosen.ownUrl===own.trim()&&chosen.source===own.trim())||!!tikSameLink)&&(!coupon.trim()||/^[A-Za-z0-9_-]{1,40}$/.test(coupon.trim()))
 const chosenRange=chosen?rangeFor(chosen):null;
 const promo=chosen?promoPercent(chosen.price,chosen.previous):null;
 const couponValue=chosen&&alive?commercialTerms(chosen,{current:chosen.price,couponPrice:chosen.couponPrice}).couponPrice:null;
 const couponOff=chosen?couponPercent(chosen.price,couponValue):null;
 // B106J: compact commercial caption only; panel prices and link validation unchanged.
 const composeOfferText=(x:GroupPost,code:string)=>{
  // B112F: native TikTok preview may show account-specific prices. Default caption has no automatic amounts or discount percentages.
  if(x.market==='tiktok'){
   const note=['Confira o preço e os descontos disponíveis no TikTok Shop!','Check the price and available discounts on TikTok Shop!','¡Consulta el precio y los descuentos disponibles en TikTok Shop!','Découvrez le prix et les remises disponibles sur TikTok Shop !','Entdecke den Preis und verfügbare Rabatte auf TikTok Shop!','Scopri il prezzo e gli sconti disponibili su TikTok Shop!'][IDIOMAS.indexOf(lang)];
   const couponCode=/^[A-Za-z0-9_-]{1,40}$/.test(code.trim())?t('couponLabel')+': '+code.trim():'';
   const cta=['Compre aqui (publicidade):','Shop here (ad):','Compra aquí (publicidad):','Achetez ici (publicité) :','Hier kaufen (Werbung):','Acquista qui (pubblicità):'][IDIOMAS.indexOf(lang)];
   return ['✨ *'+shortOfferTitle(x.title)+'*','🔥 '+note,couponCode,'🛒 '+cta].filter(Boolean).join('\n\n');
  }
  const range=rangeFor(x),promo=promoPercent(x.price,x.previous),couponValue=active(x)?commercialTerms(x,{current:x.price,couponPrice:x.couponPrice}).couponPrice:null,couponOff=couponPercent(x.price,couponValue);
  const minimum=range?.currentMin??(x.price==null&&x.price_min!=null&&x.price_max!=null&&x.price_min<x.price_max?x.price_min:null);
  const prices=[range?'💥 '+rangeOff(range):promo!==null&&promo>0?'💥 '+promo+'% OFF':'',!range&&promo!==null?t('promoFrom')+': ~'+groupMoney(x.previous!,lang)+'~':'',minimum!==null?'🔥 '+t('fromPrice')+': *'+groupMoney(minimum,lang)+'*':hasOfferPrice(x)?'🔥 '+t('promoTo')+': *'+displayPrice(x)+'*':'',couponValue!==null?t('couponPriceLabel')+': *'+groupMoney(couponValue,lang)+'*'+(couponOff!==null&&couponOff>0?' ('+couponOff+'% OFF)':''):'',/^[A-Za-z0-9_-]{1,40}$/.test(code.trim())?t('couponLabel')+': '+code.trim():''].filter(Boolean).join('\n');
  const cta=['Compre aqui (publicidade):','Shop here (ad):','Compra aquí (publicidad):','Achetez ici (publicité) :','Hier kaufen (Werbung):','Acquista qui (pubblicità):'][IDIOMAS.indexOf(lang)];
  return ['✨ *'+shortOfferTitle(x.title)+'*',prices,'🛒 '+cta].filter(Boolean).join('\n\n');
 }
 // B116: decorate only the existing caption, retaining all price, coupon and disclosure lines.
 // B130Z4: the marketplace preview already supplies the title. Only the automatic default model is compact.
 const styledOfferText=(x:GroupPost,code:string,style:CaptionStyle=x.id===chosen?.id?captionStyle:savedModelStyle(x)??captionDefaultStyle)=>{const base=composeOfferText(x,code);if(!panelShop(x.market))return base;const heading='✨ *'+shortOfferTitle(x.title)+'*\n\n';return formatCaptionStyle(style==='default'&&base.startsWith(heading)?base.slice(heading.length):base,style,IDIOMAS.indexOf(lang))};
 function selectCaptionStyle(style:CaptionStyle){if(busy||converting||mutation.current)return;let failed=false;try{localStorage.setItem(captionStyleKey(actor),style)}catch{failed=true}setCaptionPreference({actor,style,failed});if(chosen){setCaptionChoice({actor,id:chosen.id,style});if((chosen.market==='shopee'||chosen.market==='mercadolivre')&&hasCustomCaption)setPersonalText(styledOfferText(chosen,coupon,style));}setCaptionSavedKey('');setCaptionSaveFailed(false);setCopyFeedback(null);cardCopySequence.current++;setCardCopy(null)}
 // Personal caption is device-local, scoped to authenticated actor, offer and saved link.
 const captionKey=(x:GroupPost)=>'mp-b106j-caption:'+actor+':'+x.id;
 const cleanCaption=(value:string)=>{const text=value.trim();return text.length>0&&text.length<=1200&&!/(?:https?:|www\.|\b[a-z0-9-]+\.[a-z]{2,}(?:[\/\s]|$))/i.test(text)};
 function savedCaption(x:GroupPost){try{if(!x.ownUrl)return null;const v=JSON.parse(localStorage.getItem(captionKey(x))||'null');return v?.link===x.ownUrl&&typeof v.text==='string'&&cleanCaption(v.text)?v.text:null}catch{return null}}
 function localizedDisclosure(text:string){const d=['Publicidade','Ad','Publicidad','Publicité','Werbung','Pubblicità'][IDIOMAS.indexOf(lang)];return text.toLocaleLowerCase().includes(d.toLocaleLowerCase())?text:text+'\n\n'+d}
 function personalCaption(x:GroupPost,code:string){const custom=savedCaption(x);return custom?localizedDisclosure(custom):styledOfferText(x,code)}
 const hasCustomCaption=!!chosen&&(personalText!==null||savedCaption(chosen)!==null);
 const offerText=chosen?(personalText??savedCaption(chosen)??styledOfferText(chosen,coupon)):'';
 const captionValid=personalText===null||cleanCaption(offerText);
 // B117: shared coupons are session-only; never overwrite personal coupon, caption or link.
 const libraryBlocked=!!coupon.trim()||couponValue!==null||hasCustomCaption;
 const selectedLibrary=chosen&&libraryChoice?.actor===actor&&libraryChoice.id===chosen.id&&!libraryBlocked?libraryChoice.coupon:null;
 const sharedLine=selectedLibrary?couponLine(selectedLibrary,IDIOMAS.indexOf(lang)):'';
 const makeMessage=()=>{if(!chosen||!valid||!captionValid)return '';const base=personalText!==null||savedCaption(chosen)?localizedDisclosure(offerText):offerText;const line=selectedLibrary?couponLine(selectedLibrary,IDIOMAS.indexOf(lang)):'';const cut=base.lastIndexOf('🛒 ');return shareMessage(line?(cut>=0?base.slice(0,cut)+line+'\n\n'+base.slice(cut):base+'\n\n'+line):base,own.trim())};
 const message=makeMessage();
 const couponLibrary=chosen&&chosen.id!=='draft'&&panelShop(chosen.market)&&alive?<MP3CouponLibrary key={actor+':'+chosen.id} language={IDIOMAS.indexOf(lang)} disabled={busy||converting||previewPending} blocked={libraryBlocked} selected={sharedLine?selectedLibrary:null} onSelect={value=>{setLibraryChoice(value?{actor,id:chosen.id,coupon:value}:null);setCopyFeedback(null)}} send={body=>api(actor,{...body,id:chosen.id})}/>:null;
 function persistCaption(x:GroupPost,link:string,value:string|null){try{if(value===null)localStorage.removeItem(captionKey(x));else{if(!cleanCaption(value))return false;localStorage.setItem(captionKey(x),JSON.stringify({link,text:value.trim()}))}setPersonalVersion(v=>v+1);return true}catch{return false}}
 const captionCurrentKey=chosen?JSON.stringify([actor,chosen.id,own.trim(),offerText,captionStyle]):'';
 function savePersonalText(){if(!chosen||!ready||!valid||!chosen.ownUrl||chosen.ownUrl!==own.trim()||!cleanCaption(offerText)||busy||mutation.current)return;let ok=false;const isModel=(chosen.market==='shopee'||chosen.market==='mercadolivre')&&offerText===styledOfferText(chosen,coupon);if(isModel){try{localStorage.setItem(captionKey(chosen),JSON.stringify({link:chosen.ownUrl,style:captionStyle}));setPersonalVersion(v=>v+1);setPersonalText(null);ok=true}catch{ok=false}}else ok=persistCaption(chosen,chosen.ownUrl,offerText);setCaptionSaveFailed(!ok);setCaptionSavedKey(ok?captionCurrentKey:'');setDialogStatus(ok?t('personalTextSaved'):t('error'))}
 const personalEditor=chosen&&chosen.id!=='draft'?<details className="mp89-coupon"><summary>{t('personalEdit')}<ChevronDown size={15}/></summary>{panelShop(chosen.market)&&<div style={{display:'grid',gap:7,padding:'4px 0 10px'}}><strong style={{fontSize:13}}>{t('captionModels')}</strong><div role="group" aria-label={t('captionModels')} style={{display:'flex',flexWrap:'wrap',gap:6}}>{captionStyles.map(style=><button key={style} type="button" aria-pressed={captionStyle===style} disabled={busy||converting} onClick={()=>selectCaptionStyle(style)} style={{minHeight:40,padding:'8px 12px',borderRadius:8,border:'1px solid '+(captionStyle===style?'#C9FA45':'#45404D'),background:captionStyle===style?'#C9FA45':'#211E28',color:captionStyle===style?'#101010':'#F5F3F7',fontWeight:650,fontSize:13,whiteSpace:'normal'}}>{captionStyleLabels[style][IDIOMAS.indexOf(lang)]}</button>)}</div><small>{t('captionPreferenceHint')}</small>{captionPreference?.actor===actor&&captionPreference.failed&&<small role="status">{t('captionPreferenceError')}</small>}{hasCustomCaption&&<><small>{t('captionCustomHint')}</small><button type="button" className="mp89-quiet" disabled={busy||converting} onClick={()=>{setPersonalText(styledOfferText(chosen,coupon));setCopyFeedback(null)}}>{t('captionApplyStyle')}</button></>}</div>}<textarea aria-label={t('personalEdit')} value={offerText} rows={6} maxLength={1200} disabled={busy} onChange={e=>{setPersonalText(e.target.value);setCopyFeedback(null)}} style={{width:'100%',resize:'vertical',padding:10,whiteSpace:'pre-wrap'}}/>{!cleanCaption(offerText)&&<small role="status">{t('personalTextError')}</small>}<button type="button" className="mp89-quiet" disabled={busy} onClick={()=>{setPersonalText(styledOfferText(chosen,coupon,'default'));setCopyFeedback(null)}}>{t('personalReset')}</button>{ready&&valid&&<><button type="button" className="mp89-choice" disabled={busy||!cleanCaption(offerText)} onClick={savePersonalText}>{t('personalSaveText')}</button>{captionSavedKey&&captionSavedKey===captionCurrentKey&&!captionSaveFailed&&<small role="status" style={{display:'block',color:'#C9FA45',fontWeight:700}}>{t('personalTextSaved')}</small>}{captionSaveFailed&&<small role="alert">{t('personalStorageError')}</small>}</>}</details>:null;
 void personalVersion;
 // Only a personal link already returned by the authenticated offer API is copied.
 function personalCardMessage(x:GroupPost){
  const link=x.ownUrl?.trim()||'',code=x.coupon?.trim()||'';
  if(!schemaReady||!active(x)||!completeOffer(x)||!link||link===(x.mlProduct||(x.market==='mercadolivre'?capturedMlProduct(x.source):null))||!shopOwn(x.source,link,x.ownUrl===link&&x.source===link)|| (code&&!/^[A-Za-z0-9_-]{1,40}$/.test(code)))return '';
  if(isShopeeExperimental(link)&&x.ownUrl!==link)return '';
  if(mlPilot&&x.market==='mercadolivre'&&mlExperimental(link)&&(!mlCommercial||x.ownUrl!==link))return '';
  const value=shareMessage(personalCaption(x,code),link);
  return value.endsWith('\n\n'+link)?value:'';
 }
 // B118: derive the current item from the authenticated list, never from a saved URL snapshot.
 const b118Scope=JSON.stringify([actor,folderView,folderFilter,favoriteView,singleOffer,discoverSort,category,shopFilter,filters.current.q,smartEnabled?smartCriteria:0,smartApplied]);
 const b118Current=b118Queue?.scope===b118Scope?b118Queue:null;
 b118ScopeRef.current=b118Scope;
 const b118Pool=useMemo(()=>{const map=new Map<string,GroupPost>();for(const x of items)map.set(x.id,x);if(b118Extra?.scope===b118Scope)for(const x of b118Extra.items)map.set(x.id,x);return [...map.values()]},[items,b118Extra,b118Scope]);
 useEffect(()=>{b118Cursor.current=0;setB118RenewNotice(null);setB118Queue(q=>q&&q.scope!==b118Scope?null:q);setB118Extra(x=>x&&x.scope!==b118Scope?null:x);return()=>{b118PrepareAbort.current?.abort();b118PrepareAbort.current=null;setB118Preparing(false)}},[b118Scope]);
 const b118Eligible=(x:GroupPost)=>panelShop(x.market)&&sharedShop(x.market)&&active(x)&&completeOffer(x)&&(shopFilter==='all'||x.market===shopFilter)&&(category==='all'||x.category===category);
 const b118CanShow=schemaReady&&loaded&&status!==t('error')&&!singleOffer&&(!folderView||!!folderFilter)&&(favoriteView||discoverSort!=='history');
 const b118ProofAllowed=admin&&((shopeePilot&&!shopeeCommercial)||(mlPilot&&!mlCommercial));
 const b118ProofCurrent=b118ProofAllowed&&b118Current&&b118Proof?.scope===b118Scope&&b118Proof.epoch===b118Epoch.current?b118Proof:null;
 useEffect(()=>{return()=>{b118ProofAbort.current?.abort();b118ProofAbort.current=null}},[b118Scope,b118ProofAllowed]);
 const b118Disabled=busy||converting||b118Preparing||b118Copying||!!b118ProofCurrent?.running||Object.values(b118ProofCurrent?.copyStates||{}).includes('copying');
 const b118Text=(k:keyof typeof b118Labels)=>b118Labels[k][IDIOMAS.indexOf(lang)];
 const b118NextId=b118Current?.ids[b118Current.index];
 const b118Next=b118Pool.find(x=>x.id===b118NextId&&b118Eligible(x));
 const b118Message=b118Next?personalCardMessage(b118Next):'';
 const b118ProofText=(k:keyof typeof b118ProofLabels)=>b118ProofLabels[k][IDIOMAS.indexOf(lang)];
 // B118.7: same Premium format for individual experimental links; no commercial promotion.
 const individualTestMessage=()=>{
  if(!chosen||!alive||!captionValid||!pilotUrl||!((chosen.market==='shopee'&&shopeePilot&&!shopeeCommercial)||(chosen.market==='mercadolivre'&&mlPilot&&!mlCommercial))||!b118ProofUrl(chosen.market,{candidate:pilotUrl,experimental:true})||coupon.trim()&&!/^[A-Za-z0-9_-]{1,40}$/.test(coupon.trim()))return '';
  const base=hasCustomCaption?localizedDisclosure(offerText):offerText;
  if(!base.trim())return '';
  // Mercado Livre may display prices conditional on payment method; no inferred discount or payment type.
  const priceNote=chosen.market==='mercadolivre'?['Confira o preço e as condições de pagamento na loja.','Check price and payment conditions in the store.','Consulta el precio y las condiciones de pago en la tienda.','Vérifiez le prix et les conditions de paiement en boutique.','Preis und Zahlungsbedingungen im Shop prüfen.','Verifica prezzo e condizioni di pagamento nel negozio.'][IDIOMAS.indexOf(lang)]:'';
  const extra=[priceNote,sharedLine].filter(Boolean).join('\n\n');const cut=base.lastIndexOf('🛒 ');
  const text=extra?(cut>=0?base.slice(0,cut)+extra+'\n\n'+base.slice(cut):base+'\n\n'+extra):base;
  const value=shareMessage(b118ProofText('warning')+'\n\n'+text,pilotUrl);
  return value.endsWith('\n\n'+pilotUrl)?value:'';
 };
 const individualTestValue=individualTestMessage();

 async function b118GenerateProof(){
  if(!b118ProofAllowed||!b118Current||b118Disabled||mutation.current||b118Lock.current||b118ProofAbort.current)return;
  const controller=new AbortController();b118ProofAbort.current=controller;
  const epoch=b118Epoch.current,scope=b118Scope,ids=b118Current.ids.slice(b118Current.index,b118Current.index+50),rows:B118ProofRow[]=[];
  const current=()=>mounted.current&&!controller.signal.aborted&&epoch===b118Epoch.current;
  const update=(running:boolean)=>{if(current())setB118Proof({scope,epoch,total:ids.length,rows:[...rows],running,copyStates:{}})};
  update(true);
  try{for(const id of ids){if(!current())break;
   const x=b118Pool.find(y=>y.id===id&&b118Eligible(y));
   if(!x){rows.push({id,title:b118Text('unavailable'),kind:'missing'});update(true);continue}
   const row={id,title:x.title};
   if(personalCardMessage(x)){rows.push({...row,kind:'ready'});update(true);continue}
   const op=x.market==='shopee'&&shopeePilot&&!shopeeCommercial?'shopee_candidate':x.market==='mercadolivre'&&mlPilot&&!mlCommercial?'ml_candidate':null;
   let url:string|null=null;
   if(op){const request=new AbortController();const cancel=()=>request.abort();controller.signal.addEventListener('abort',cancel,{once:true});const timer=setTimeout(cancel,15000);
    try{url=b118ProofUrl(x.market,await api(actor,{op,id},'/api/mp3/offer-group',request.signal))}catch{}finally{clearTimeout(timer);controller.signal.removeEventListener('abort',cancel)}
   }
   if(!current())break;rows.push(url?{...row,kind:'test',url}:{...row,kind:'missing'});update(true);
  }}finally{if(b118ProofAbort.current===controller)b118ProofAbort.current=null;update(false)}
 }
 async function b118CopyProof(row:B118ProofRow){
  if(!b118ProofAllowed||!b118ProofCurrent||b118ProofCurrent.running||b118ProofCopyLock.current||!row.url||row.kind!=='test'||!b118ProofCurrent.rows.includes(row))return;
  const snapshot=b118ProofCurrent;
  const mark=(state:'copying'|'copied'|'failed')=>{if(mounted.current&&snapshot.epoch===b118Epoch.current)setB118Proof(p=>p&&p.rows===snapshot.rows&&p.epoch===snapshot.epoch&&p.scope===snapshot.scope?{...p,copyStates:{...p.copyStates,[row.id]:state}}:p)};
  b118ProofCopyLock.current=true;mark('copying');
  try{
   // B118.3: reuse the approved Premium caption, without promoting the candidate to a personal link.
   const x=b118Pool.find(y=>y.id===row.id&&b118Eligible(y));
   if(!x||!b118ProofUrl(x.market,{candidate:row.url,experimental:true}))throw Error('test_offer_unavailable');
   const base=styledOfferText(x,x.coupon?.trim()||'');
   const value=shareMessage(b118ProofText('warning')+'\n\n'+base,row.url);
   if(!base.trim()||!value.endsWith('\n\n'+row.url))throw Error('test_caption_invalid');
   await navigator.clipboard.writeText(value);mark('copied'); // pilot only; never counted as a commercial copy
  }catch{mark('failed')}finally{b118ProofCopyLock.current=false}
 }
 const b118RenewText=(k:keyof typeof b118RenewLabels)=>b118RenewLabels[k][IDIOMAS.indexOf(lang)];
 async function b118Start(){
  if(b118Disabled||mutation.current||b118Lock.current||b118PrepareAbort.current||!b118CanShow)return;
  const ctrl=new AbortController(),scope=b118Scope,token=seq.current,epoch=b118Epoch.current,requestFilters={...filters.current},sort=sortRef.current,folder=folderFilterRef.current||null;
  b118PrepareAbort.current=ctrl;setB118Preparing(true);setB118RenewNotice(null);
  const current=()=>mounted.current&&!ctrl.signal.aborted&&b118ScopeRef.current===scope&&seq.current===token&&b118Epoch.current===epoch;
  const mask=smartEnabled&&!requestFilters.favorites&&!folderView&&legacyRoute?smartCriteria:0;
  const copied=new Set(b118Avoid?[...b118ReadHistory(actor),...(smartEnabled&&legacyRoute?smartReadSafe(actor):[])]:[]),pool:GroupPost[]=[];
  const smartQuotes:Record<string,PrivateCommissionQuote>={};
  const eligible=(x:GroupPost)=>b118Eligible(x)&&(!b118Avoid||(!copied.has(x.id)&&!copied.has(b118Key(x))&&!b118Seen.current.has(x.id)&&!b118Seen.current.has(b118Key(x))));
  let pos=b118Avoid?b118Cursor.current:0,hasNext=true,ids:string[]=[];
  try{
   for(let page=0;page<B118_SCAN_PAGES&&pos<=5000;page++){
    const payload={...requestFilters,offset:pos,productIndicators:true,...(mask?{commissionPanel:true,smartSelection:true}:{})};let d;
    if(requestFilters.favorites){try{d=await api(actor,{op:'collection_list',...payload,folderId:folder},'/api/mp3/offer-group',ctrl.signal)}catch(e){if(folder||collectionReadyRef.current||ctrl.signal.aborted)throw e;d=await api(actor,{op:'list',...payload},'/api/mp3/offer-group',ctrl.signal)}}else d=await api(actor,{op:'list',...payload,discoverSort:mask?(mask&SMART_SALES?'sold':'recent'):sort},'/api/mp3/offer-group',ctrl.signal);
    if(!current())return;
    if(!Array.isArray(d.items)||(!requestFilters.favorites&&(d.discover_version!==114||!Number.isInteger(d.active_count))))throw Error('queue_page');
    const raw=(d.items as GroupPost[]).slice(0,PAGE);if(mask)Object.assign(smartQuotes,d.commissionQuotes||{});pool.push(...raw.filter(eligible));
    ids=mask?smartRank(pool,smartQuotes,mask,b118Key).slice(0,b118Size).map(x=>x.id):b118Pick(pool,eligible,x=>!!personalCardMessage(x),b118Size,b118Key);
    pos+=raw.length;hasNext=d.items.length>PAGE&&raw.length===PAGE&&pos<=5000;
    if((!mask&&ids.length>=b118Size)||!hasNext)break;
   }
   if(!current())return;
   if(!ids.length){b118Cursor.current=hasNext?pos:0;setB118RenewNotice(hasNext?'scan':'empty');return}
   // Remember presented products for this session; successful normal copies persist separately.
   const selected=ids.map(id=>pool.find(x=>x.id===id)!).filter(Boolean);for(const x of selected){b118Seen.current.add(x.id);b118Seen.current.add(b118Key(x))}
   if(smartEnabled&&legacyRoute&&!smartRecordSafe(actor,selected.flatMap(x=>[x.id,b118Key(x)])))setB118StorageFailed(true);
   b118Cursor.current=mask&&hasNext&&ids.length<b118Size?pos:0;if(mask&&hasNext&&ids.length<b118Size)setB118RenewNotice('scan');b118Epoch.current++;setB118Proof(null);setB118Extra({scope,items:selected});setB118Queue({scope,ids,index:0,copied:0,skipped:0,notice:null});
  }catch{if(current())setB118RenewNotice('error')}finally{if(b118PrepareAbort.current===ctrl){b118PrepareAbort.current=null;if(mounted.current)setB118Preparing(false)}}
 }
 function b118End(){if(b118Lock.current)return;b118Epoch.current++;setB118Proof(null);setB118Queue(null)}
 function b118Skip(){if(b118Disabled||mutation.current||b118Lock.current||!b118NextId)return;setB118Queue(q=>q&&q.scope===b118Scope?b118Advance(q,b118NextId,'skipped'):q)}
 async function b118Copy(){
  if(b118Disabled||mutation.current||b118Lock.current||!b118Next||!b118NextId||!b118Current||!b118Eligible(b118Next))return;
  const value=personalCardMessage(b118Next);if(!value)return; // never use cardMessage/source fallback
  const epoch=b118Epoch.current,scope=b118Scope,id=b118NextId;b118Lock.current=true;setB118Copying(true);
  let result:'copied'|'failed'='failed';try{await navigator.clipboard.writeText(value);result='copied';if(!b118Record(actor,id,b118Key(b118Next))&&mounted.current&&epoch===b118Epoch.current)setB118StorageFailed(true)}catch{}
  finally{if(mounted.current&&epoch===b118Epoch.current){b118Lock.current=false;setB118Copying(false);setB118Queue(q=>q&&q.scope===scope?b118Advance(q,id,result):q)}}
 }
 function cardMessage(x:GroupPost){
  const personal=personalCardMessage(x);if(personal)return personal;
  // B107M: never copy a shared TikTok source as a personal promotion.
  if(x.market==='tiktok')return '';
  if(!schemaReady||!active(x)||!completeOffer(x))return '';
  const source=x.source.trim();
  const value=shareMessage(composeOfferText(x,''),source);
  return value.endsWith('\n\n'+source)?value:'';
 }
 async function copyCard(x:GroupPost){
  if(busy||converting||mutation.current)return;
  const value=cardMessage(x);if(!value){if(x.market==='tiktok'&&schemaReady&&active(x)&&completeOffer(x)){setCardCopy(null);choose(x,false);}return;}
  const token=++cardCopySequence.current;setCardCopy(null);
  try{await navigator.clipboard.writeText(value);if(mounted.current&&token===cardCopySequence.current)setCardCopy({actor,id:x.id,value,ok:true})}
  catch{if(mounted.current&&token===cardCopySequence.current)setCardCopy({actor,id:x.id,value,ok:false})}
 }
 async function contribute(){
  const x=chosen,proof=previewProof.current;if(!desktopCapture||!x||x.id!=='draft'||!completeOffer(x)||!proof||proof.source!==x.source||busy||previewPending||mutation.current||(alsoCommunity&&!communityChoices.some(c=>c.id===communityId)))return;
  mutation.current=true;setBusy(true);setDialogStatus('');try{const contributed=await api(actor,{op:'contribute',source:x.source,offerProof:proof.proof,rights:true,...(x.couponPrice!=null?{useCouponPrice:true}:{}),...(rangeFor(x)?{useRangePromo:true}:{}),...(x.previous!=null?{promotion:{current:x.price,previous:x.previous,confirmed:true}}:{}),...(alsoCommunity?{communityId}:{})});if(!mounted.current)return;setChosen(null);previewProof.current=null;setRaw('');setCategory('all');setShopFilter('all');setQ('');await load({q:'',category:'all',market:'all',favorites:false});if(mounted.current)setStatus(t(contributed.metricsUpdated===true?'metricsUpdated':alsoCommunity?'communityDone':'published'))}catch(e){if(mounted.current)setDialogStatus(e instanceof Error&&e.message==='already_shared'?t('sharedSaved'):e instanceof Error&&e.message==='community_failed'?t('communityFailed'):e instanceof Error&&e.message==='promo_unavailable'?t('promoUnavailable'):e instanceof Error&&e.message==='commercial_unavailable'?t('commercialUnavailable'):t('saveError'))}finally{mutation.current=false;if(mounted.current)setBusy(false)}
 }
 async function favoritePersonal(x:GroupPost){
  if(!x.ownUrl||busy||mutation.current||converting)return;
  mutation.current=true;setBusy(true);setDialogStatus('');try{
   const saved=await api(actor,{op:'collection_set',id:x.id,saved:true,keepFolder:true,folderId:null});
   if(mounted.current){if(saved.marks?.[x.id]?.saved!==true)throw Error('collection');collectionSeq.current++;applyCollection(saved);touchCollectionItem(x.id);setDialogStatus(t('bookmarkDone'))}
  }catch{if(mounted.current)setDialogStatus(t('libraryFavoriteError'))}finally{mutation.current=false;if(mounted.current)setBusy(false)}
 }
 async function save(destination:'favorite'|'folder'|'link'){tikClipboardSeq.current++;if(destination==='link'&&!valid)return;if((destination!=='link'&&!collectionReady)||busy||converting||destination==='folder'&&(!personalFolderName.trim()&&!folders.some(f=>f.id===personalFolderId)))return;if(!chosen||chosen.id==='draft'||previewPending||mutation.current||(valid&&!captionValid))return;mutation.current=true;setBusy(true);setDialogStatus('');try{
  if(valid){const personal={source:chosen.source,url:own.trim(),coupon:coupon.trim(),confirmed:true};
  if(commercialCandidate||storedCandidate){const d=await api(actor,{op:'shopee_save',id:chosen.id,candidate:own.trim(),coupon:coupon.trim(),confirmed:true});if(d.url!==own.trim()||d.persisted!==true)throw Error('link_not_persisted')}else if(mlCommercialCandidate||mlStoredCandidate){const d=await api(actor,{op:'ml_save',id:chosen.id,candidate:own.trim(),coupon:coupon.trim(),confirmed:true});if(d.url!==own.trim()||d.persisted!==true)throw Error('link_not_persisted')}else{const d=await api(actor,{op:'own',id:chosen.id,...personal});if(panelShop(chosen.market)&&(d.url!==own.trim()||d.persisted!==true))throw Error('link_not_persisted')}if(!mounted.current||actorScopeRef.current!==actor)return;reflectSavedLink(chosen,own.trim(),coupon.trim());if(personalText!==null){const ok=persistCaption(chosen,own.trim(),personalText);setCaptionSaveFailed(!ok);if(!ok){setDialogStatus(t('personalStorageError'));return}}}if(destination==='link'){if(mounted.current){setReady(true);setDialogStatus('');await finishPublicationAfterSave({...chosen,ownUrl:own.trim(),coupon:coupon.trim()||null});}return;}try{let folderId=personalFolderId;if(destination==='folder'&&personalFolderName.trim()){const created=await api(actor,{op:'collection_create',name:personalFolderName.trim()});if(!mounted.current)return;collectionSeq.current++;applyCollection(created);if(typeof created.folderId!=='string'||!created.folders.some((f:any)=>f.id===created.folderId))throw Error('folder');folderId=created.folderId;setPersonalFolderId(folderId);setPersonalFolderName('')}const saved=await api(actor,destination==='favorite'?{op:'collection_set',id:chosen.id,saved:true,keepFolder:true,folderId:null}:{op:'collection_set',id:chosen.id,saved:true,folderId,keepSaved:true});if(mounted.current){if(!saved.marks?.[chosen.id]||(destination==='favorite'?saved.marks[chosen.id].saved!==true:saved.marks[chosen.id].folderId!==folderId))throw Error('collection');collectionSeq.current++;applyCollection(saved);touchCollectionItem(chosen.id);if(valid)setReady(true);setPersonalFolderOpen(false);const willPublish=valid&&hasPublicationIntent(chosen);if(chosen.market==='tiktok'&&destination==='folder'&&!willPublish){setChosen(null);setStatus(t('folderSaved'))}else setDialogStatus(t(destination==='favorite'?'bookmarkDone':'folderSaved')+(!valid&&pilotUrl?' '+t('pilotBlocked'):''));if(willPublish)await finishPublicationAfterSave({...chosen,ownUrl:own.trim(),coupon:coupon.trim()||null})}}catch{if(mounted.current)setDialogStatus(t(valid?'personalDestinationError':'collectionError'))}
 }catch(e){if(mounted.current)setDialogStatus(e instanceof Error&&e.message==='incomplete_offer'?t('mobileIncomplete'):e instanceof Error&&e.message==='schema100'?t('mobileSchema'):e instanceof Error&&e.message==='photo_limit'?t('mobilePhotoLimit'):t('saveError')+' ('+(e instanceof Error&&/^[a-z_0-9]{1,40}$/.test(e.message)?e.message:'error')+').')}finally{mutation.current=false;if(mounted.current)setBusy(false)}}
 async function remove(id:string){if(mutation.current||busy||!window.confirm(t('deleteConfirm')))return;mutation.current=true;setBusy(true);try{await api(actor,{op:'remove',id});if(!mounted.current)return;setItems(current=>current.filter(x=>x.id!==id));setB118Extra(q=>q?{...q,items:q.items.filter(x=>x.id!==id)}:q);offset.current=Math.max(0,offset.current-1);if(chosen?.id===id)setChosen(null);if(!filters.current.favorites)await load(filters.current);setStatus(t('deleted'))}catch{if(mounted.current)setStatus(t('error'))}finally{mutation.current=false;if(mounted.current)setBusy(false)}}
 const ensure=()=>{if(!chosen||!active(chosen)){setDialogStatus(t('expired'));return false}return !!message&&ready&&!previewPending&&!mutation.current}
 // B130Z8: same copy action, admin-only Shopee pilot. Never change the saved destination.
 async function copyReady(kind:'offer'|'link'){
  if(kind==='offer'?!ensure():!chosen||!active(chosen)||!ready||!valid||previewPending||mutation.current)return;
  const link=own.trim(),freshMessage=makeMessage();if(kind==='offer'&&!freshMessage.endsWith('\n\n'+link)){setDialogStatus(t('error'));return}
  if(kind!=='offer'||!chosen||!admin||chosen.market!=='shopee'||chosen.id==='draft'||!chosen.image||chosen.ownUrl!==link||publicationMode||process.env.NEXT_PUBLIC_MP3_B130Z8_PREVIEW!=='true'||location.origin!=='https://minipage.pro'||typeof ClipboardItem==='undefined'||typeof navigator.clipboard?.write!=='function'||/https?:\/\/|www\./i.test(freshMessage.slice(0,-link.length))){await copyValue(kind,kind==='offer'?freshMessage:link);return}
  const id=chosen.id,seq=++copySequence.current,ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),12000);
  const aliveCopy=()=>mounted.current&&actorScopeRef.current===actor&&copySequence.current===seq;
  mutation.current=true;setBusy(true);setCopyFeedback(null);setDialogStatus(t('loading'));
  const prepared=(async()=>{try{
   const d=await api(actor,{id,link},'/api/mp3/oferta-previa',ctrl.signal);
   if(typeof d.url!=='string'||!/^https:\/\/minipage\.pro\/oferta\/[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{43}$/.test(d.url))throw Error('invalid_preview');
   const init:RequestInit={credentials:'omit',redirect:'error',signal:ctrl.signal};
   const [page,photo]=await Promise.all([fetch(d.url,init),fetch(d.url+'/imagem.jpg',init)]);
   if(!page.ok||!page.headers.get('content-type')?.startsWith('text/html')||!photo.ok||photo.headers.get('content-type')?.split(';')[0]!=='image/jpeg')throw Error('public_preview');
   const html=await page.text(),bytes=new Uint8Array(await photo.arrayBuffer());
   if(!html.includes('property="og:image" content="'+d.url+'/imagem.jpg"')||bytes.length<4||bytes.length>500000||bytes[0]!==255||bytes[1]!==216)throw Error('public_image');
   if(!aliveCopy()||ctrl.signal.aborted)throw Error('cancelled');
   return {value:freshMessage.slice(0,-link.length)+d.url,preview:true};
  }catch{return {value:freshMessage,preview:false}}})();
  let write:Promise<boolean>|null=null;
  try{const blob=prepared.then(x=>{if(!aliveCopy())throw Error('cancelled');return new Blob([x.value],{type:'text/plain'})});void blob.catch(()=>{});write=navigator.clipboard.write([new ClipboardItem({'text/plain':blob})]).then(()=>true,()=>false)}catch{/* original manual copy remains available */}
  try{const result=await prepared;let ok=write?await write:false;if(!aliveCopy())return;if(!ok)try{await navigator.clipboard.writeText(result.value);ok=true}catch{/* existing manual textarea */}
   if(aliveCopy()){setCopyFeedback({kind:'offer',value:ok?freshMessage:result.value,ok});setDialogStatus(result.preview?'':(['Prévia própria indisponível; mantido o link original.','Preview unavailable; original link retained.','Vista no disponible; enlace original conservado.','Aperçu indisponible ; lien original conservé.','Vorschau nicht verfügbar; Originallink beibehalten.','Anteprima non disponibile; link originale mantenuto.'][IDIOMAS.indexOf(lang)]))}
  }finally{clearTimeout(timeout);mutation.current=false;if(mounted.current&&actorScopeRef.current===actor)setBusy(false)}
 }
 function hasPublicationIntent(x:GroupPost){
  const intent=publicationIntent.current;return !!intent&&intent.actor===actor&&intent.id===x.id&&publicationMode&&intent.feed===toFeed&&intent.catalog===toCatalog&&(!intent.catalog||intent.target===catalogId)&&(intent.feed||intent.catalog)&&(!intent.feed||feedEnabled)&&(!intent.catalog||(!catalogLoading&&!catalogFailed&&!!catalogId&&catalogs.some(c=>c.id===catalogId)))
 }
 async function finishPublicationAfterSave(x:GroupPost){
  // B130J: the saved URL is the authoritative value, not the previous render's own/ready/message.
  const intent=publicationIntent.current;
  if(!intent||intent.actor!==actor||intent.id!==x.id||!mounted.current||actorScopeRef.current!==actor)return;
  if(!active(x)){publicationIntent.current=null;setDialogStatus(t('expired'));return}
  if(!x.ownUrl||!shopOwn(x.source,x.ownUrl,x.source===x.ownUrl)||!completeOffer(x)||(!intent.feed&&!intent.catalog)||(intent.feed&&!feedEnabled)||(intent.catalog&&!uuid.test(intent.target))){setDialogStatus(t('error'));return}
  publicationIntent.current=null;await sendPublication(x,intent.feed,intent.catalog,intent.target)
 }
 async function publishSelected(){
  const x=chosen;
  if(!x||x.id==='draft'||!active(x)||!x.ownUrl||x.ownUrl!==own.trim()||!completeOffer(x)||!ready||!valid||busy||previewPending||converting||mutation.current||(!toFeed&&!toCatalog)||(toFeed&&!feedEnabled)||(toCatalog&&(!catalogId||!catalogs.some(c=>c.id===catalogId)||catalogLoading||catalogFailed))){if(mounted.current)setDialogStatus(t('error'));return}
  publicationIntent.current=null;mutation.current=true;setBusy(true);
  try{await sendPublication(x,toFeed,toCatalog,catalogId)}finally{mutation.current=false;if(mounted.current)setBusy(false)}
 }
 async function sendPublication(x:GroupPost,sendFeed:boolean,sendCatalog:boolean,target:string){
  const current=()=>mounted.current&&actorScopeRef.current===actor;
  const diagnostic=(stage:string,e:unknown)=>{const code=e instanceof Error&&/^[a-z_0-9]{1,40}$/.test(e.message)?e.message:'error';console.warn('[B130J publication]',stage,code);return code};
  if(!current())return;
  setDialogStatus('');if(sendFeed)setFeedResult('');if(sendCatalog)setCatalogResult('');
  console.info('[B130J publication] start',JSON.stringify({feed:sendFeed,catalog:sendCatalog}));
  // Independent outcomes; never announce success merely because the personal link was saved.
  if(sendFeed){try{const requestId=feedRequest.current||(feedRequest.current=newFeedRequest());const d=await api(actor,{id:x.id,requestId},'/api/mp3/offer-group/feed');if(!uuid.test(String(d.id||''))||!['active','pending'].includes(d.state))throw Error('feed_invalid_response');if(!current())return;feedRequest.current=null;console.info('[B130J publication] feed',d.state);const msg=t(d.state==='active'?'feedDone':'feedPending');setFeedResult(msg);setStatus(msg);setToFeed(false)}catch(e){if(current()){const code=diagnostic('feed',e);setFeedResult(t(code==='feed_profile'||code==='feed_pilot'?'feedAccess':code==='feed_plan'||code==='feed_pilot_scope'||code==='feed_suspended'?'feedPlan':code==='limit'?'feedLimit':'feedError')+' ('+code+')')}}}
  if(sendCatalog&&current()){try{const d=await api(actor,{op:'handoff',id:x.id});if(!current())return;const result=await addOfferToCatalog(actor,target,x,d.handoff,lang,studioText(lang,'disclosure'),catalogo39[lang].more,t('couponLabel'));if(!current())return;console.info('[B130J publication] catalog',result);setCatalogResult(t(result==='added'?'catalogDone':result==='existing'?'catalogExisting':'catalogHidden'));if(result!=='hidden')setToCatalog(false)}catch(e){if(current())setCatalogResult(t('catalogError')+' ('+diagnostic('catalog',e)+')')}}
 }
 function openDestinations(x:GroupPost,destination:'feed'|'catalog'){if(busy||converting||mutation.current||!schemaReady||!active(x)||!completeOffer(x)||(destination==='feed'&&!feedEnabled))return;const linked=!!x.ownUrl&&shopOwn(x.source,x.ownUrl,x.source===x.ownUrl);if(linked)choose(x,false,true);else{if(!isSaved(x)&&!marks[x.id]?.folderId)return;generate(x)}setPublicationMode(true);if(destination==='feed')setToFeed(true);else{setToCatalog(true);void selectCatalogs()}}
 function destinationNotice(message:string,kind:'success'|'existing'|'pending'|'error'){
  const color=kind==='success'||kind==='existing'?'#C9FA45':kind==='pending'?'#F5BD60':'#FF9696';
  return <div role="status" aria-live="polite" aria-atomic="true" style={{display:'flex',alignItems:'flex-start',gap:8,border:'1px solid '+color,borderRadius:10,padding:12,background:kind==='success'||kind==='existing'?'rgba(201,250,69,.08)':kind==='pending'?'rgba(245,189,96,.08)':'rgba(255,150,150,.08)',color,fontSize:'0.95rem',fontWeight:700,lineHeight:1.4}}><span aria-hidden="true">{kind==='success'||kind==='existing'?'✓':'!'}</span><span>{message}</span></div>
 }
 // B130D: the publication action starts the existing link flow when necessary.
 // Never call the publishing endpoints before the authenticated personal link is saved.
 async function confirmPublication(){
  const x=chosen;if(!x||x.id==='draft'||!alive||!completeOffer(x)||busy||mutation.current||previewPending||converting||(!toFeed&&!toCatalog)||(toFeed&&!feedEnabled)||(toCatalog&&(catalogLoading||catalogFailed||!catalogId||!catalogs.some(c=>c.id===catalogId))))return;
  if(!publicationMode||ready){await publishSelected();return}
  publicationIntent.current={actor,id:x.id,feed:toFeed,catalog:toCatalog,target:catalogId};
  if(valid&&captionValid){await save('link');return}
  const notice=dialog.current?.querySelector<HTMLElement>('[data-b130d-link-step]');
  notice?.focus({preventScroll:true});notice?.scrollIntoView({block:'center',behavior:'auto'});
  if(!own.trim()&&!pilotUrl&&!converted){
   if(x.market==='shopee'&&shopeePilot){await testShopee(x,false,coupon.trim());return}
   if(x.market==='mercadolivre'&&mlPilot&&(!x.mlProduct||!!mlDestination(x.mlProduct))){await testMercadoLivre(x,false,coupon.trim());return}
   if(x.market==='shopee'&&desktopPilot&&legacyRoute){startConversion(x);return}
  }
  // Manual links and TikTok remain in their existing official flows, in this dialog.
 }
 function publicationDestinations(){if(!chosen||chosen.id==='draft'||!alive||!completeOffer(chosen))return null;return <div className="mp97-destinations" style={{display:'grid',gap:8}}>
     {feedEnabled&&<label className="mp97-option"><input type="checkbox" checked={toFeed} disabled={busy} onChange={e=>{publicationIntent.current=null;setToFeed(e.target.checked);setFeedResult('')}}/><span>{t('feedPost')}</span></label>}
     <label className="mp97-option"><input type="checkbox" checked={toCatalog} disabled={busy} onChange={e=>{publicationIntent.current=null;const checked=e.target.checked;setToCatalog(checked);setCatalogResult('');if(checked)void selectCatalogs();else{catalogRequest.current++;setCatalogLoading(false)}}}/><span>{t('addCatalogAction')}</span></label>
     {toCatalog&&(catalogLoading?<small role="status">{t('catalogLoading')}</small>:catalogFailed?<div className="mp97-note"><small role="status">{t('catalogError')}</small><button type="button" className="mp89-quiet" disabled={busy} onClick={()=>void selectCatalogs()}>{t('catalogRetry')}</button></div>:catalogs.length===0?<div className="mp97-note"><small>{t('catalogNone')}</small><a href="/painel/perfil/catalogo" className="mp89-quiet">{t('catalogManage')}</a></div>:(publicationMode||catalogs.length>1)?<select aria-label={t('chooseCatalog')} value={catalogId} disabled={busy} onChange={e=>{publicationIntent.current=null;setCatalogId(e.target.value)}}><option value="">{t('chooseCatalog')}</option>{catalogs.map(c=><option key={c.id} value={c.id}>{c.titulo}</option>)}</select>:<small>{catalogs[0].titulo}</small>)}
     {(toFeed||toCatalog)&&<button type="button" className={publicationMode?"mp89-primary":"mp89-choice"} disabled={busy||previewPending||converting||(!publicationMode||ready?(!ready||!valid||!chosen.ownUrl||chosen.ownUrl!==own.trim()):false)||(toFeed&&!feedEnabled)||(toCatalog&&(catalogLoading||catalogFailed||!catalogId||!catalogs.some(c=>c.id===catalogId)))} onClick={()=>void confirmPublication()}>{t(toFeed&&toCatalog?'confirmDest':toFeed?'feedPost':'addCatalogAction')}</button>}
     {feedResult&&destinationNotice(feedResult,feedResult===t('feedDone')?'success':feedResult===t('feedPending')?'pending':'error')}{catalogResult&&destinationNotice(catalogResult,catalogResult===t('catalogDone')?'success':catalogResult===t('catalogExisting')?'existing':catalogResult===t('catalogHidden')?'pending':'error')}
    </div>}
 const commissionText=(k:keyof typeof commissionLabels)=>commissionLabels[k][IDIOMAS.indexOf(lang)]||commissionLabels[k][0];
 const commissionPilotActive=admin&&commissionGrant===actor&&legacyRoute;
 const b131dDiscovery=!favoriteView&&!folderView&&!singleOffer;
 const b131dCommissionSort=commissionPilotActive||(smartEnabled&&legacyRoute&&b131dDiscovery);
 const b131dText=(k:keyof typeof b131dLabels)=>b131dLabels[k][IDIOMAS.indexOf(lang)]||b131dLabels[k][0];
 function quoteFor(x:GroupPost){const v=commissionPanel?.actor===actor?commissionPanel.quotes[x.id]:undefined;return v&&active(x)&&Date.parse(v.validUntil)>Date.now()?v:undefined;}
 function commissionAmount(x:GroupPost,v:PrivateCommissionQuote){
  if(typeof v.amount==='number'&&Number.isFinite(v.amount)&&v.amount>=0&&typeof v.price==='number'&&Number.isFinite(v.price)&&v.price>0)return v.amount;
  const fixed=typeof x.price==='number'&&Number.isFinite(x.price)&&x.price>0&&!rangeFor(x)&&!(x.price_min!=null&&x.price_max!=null&&x.price_min<x.price_max);
  return fixed?Math.round(x.price!*v.rate)/100:null;
 }
 async function consultCommissions(targets:GroupPost[]){
  if(!commissionPilotActive||commissionLock.current||busy||converting)return;
  commissionLock.current=true;setCommissionPending(true);const token=seq.current;
  try{for(const x of targets.slice(0,5)){
   if(!mounted.current||actorScopeRef.current!==actor||token!==seq.current)break;
   let result:'identity'|'no_offer'|'limit'|'unavailable'|null=null;
   try{const d=await api(actor,{op:'commission_pilot',id:x.id});if(!mounted.current||actorScopeRef.current!==actor||token!==seq.current)break;
    const v=d.quote as PrivateCommissionQuote|undefined;
    if(d.result==='ok'&&v&&typeof v.rate==='number'&&Number.isFinite(v.rate)&&v.rate>=0&&v.rate<=100&&v.scope==='account'&&v.kind==='total'&&Number.isFinite(Date.parse(v.observedAt))&&Date.parse(v.validUntil)>Date.now()){
     setCommissionPanel(previous=>({actor,quotes:{...(previous?.actor===actor?previous.quotes:{}),[x.id]:v}}));
    }else result=['identity','no_offer','limit','unavailable'].includes(d.result)?d.result:'unavailable';
   }catch{result='unavailable'}
   if(!mounted.current||actorScopeRef.current!==actor||token!==seq.current)break;
   setCommissionResults(old=>{const next={...old};if(result)next[x.id]=result;else delete next[x.id];return next;});
   if(result==='limit'||result==='unavailable')break;
   if(targets.length>1)await new Promise(resolve=>setTimeout(resolve,1100));
  }}finally{commissionLock.current=false;if(mounted.current)setCommissionPending(false);}
 }
 // B130Y2: one automatic request at a time, only on the private Products screen.
 // Keep the existing server cache and quota; stop on transient failure, never loop retries.
 const commissionAutoPaused=Object.values(commissionResults).some(r=>r==='limit'||r==='unavailable');
 useEffect(()=>{
  if(!commissionPilotActive||!loaded||busy||converting||chosen||commissionPending||commissionAutoPaused||(!folderFilter&&folderView)||document.visibilityState!=='visible')return;
  const target=items.find(x=>x.market==='shopee'&&active(x)&&completeOffer(x)&&!quoteFor(x)&&!commissionResults[x.id]);
  if(!target)return;
  const timer=window.setTimeout(()=>{if(document.visibilityState==='visible'&&!mutation.current)void consultCommissions([target]);},1400);
  return()=>window.clearTimeout(timer);
  // The actor/sequence guards in consultCommissions discard responses after navigation.
 },[actor,commissionPilotActive,loaded,busy,converting,chosen,commissionPending,commissionAutoPaused,folderFilter,folderView,items,commissionPanel,commissionResults,tick]);
 function commissionLine(x:GroupPost){
  const v=legacyRoute?quoteFor(x):undefined,canConsult=commissionPilotActive&&x.market==='shopee'&&active(x)&&completeOffer(x);if(!v&&!canConsult)return null;
  const amount=v?commissionAmount(x,v):null;
  return <div style={{display:'grid',gap:4,border:v?'1px solid #47552D':'1px solid rgba(160,160,175,.2)',background:v?'#20251A':'transparent',borderRadius:8,padding:'8px 10px',marginTop:5,minWidth:0}}>{v&&<><small>{commissionText(v.kind)}</small><strong style={{color:'#C9FA45',fontSize:'1.2rem'}}>{new Intl.NumberFormat(lang,{maximumFractionDigits:4}).format(v.rate)+'%'}</strong>{amount!==null&&<small>{commissionText(v.kind==='extra'?'extraEstimate':'estimate')}: <strong>{groupMoney(amount,lang)}</strong></small>}{typeof v.amount==='number'&&typeof v.price==='number'&&<small>{commissionText('apiPrice')}: {groupMoney(v.price,lang)}</small>}<small style={{opacity:.75}}>{commissionText(v.scope)} · {commissionText('observed')} {new Date(v.observedAt).toLocaleDateString(lang)}</small></>}{canConsult&&!v&&<><small role="status">{commissionResults[x.id]?commissionText(commissionResults[x.id]):commissionText('waiting')}</small><button type="button" className="mp89-quiet" disabled={commissionPending||busy||converting} onClick={()=>void consultCommissions([x])}>{commissionText('consult')}</button></>}</div>
 }
 function commissionRanked(list:GroupPost[]){if(!b131dCommissionSort||commissionOrder==='original')return list;const rank=(x:GroupPost)=>{const v=quoteFor(x);return !v||v.kind!=='total'?-1:commissionOrder==='rate'?v.rate:commissionAmount(x,v)??-1};return [...list].sort((a,b)=>rank(b)-rank(a));}
 function indicatorLine(x:GroupPost){
  const v=productIndicators(x.indicators);if(!v)return null;const nf=new Intl.NumberFormat(lang),rating=new Intl.NumberFormat(lang,{minimumFractionDigits:1,maximumFractionDigits:2});
  const count=v.sold===undefined?'':v.soldKind==='compact'?'≈ '+new Intl.NumberFormat(lang,{notation:'compact',maximumFractionDigits:1}).format(v.sold):(v.soldKind==='more'?'> ':'')+nf.format(v.sold);
  const reviews=v.reviews===undefined?'':v.reviewsKind==='compact'?'≈ '+new Intl.NumberFormat(lang,{notation:'compact',maximumFractionDigits:1}).format(v.reviews):(v.reviewsKind==='more'?'> ':'')+nf.format(v.reviews);
  const observed=x.indicatorsObservedAt&&Number.isFinite(Date.parse(x.indicatorsObservedAt))?t('metricsObserved')+' '+new Date(x.indicatorsObservedAt).toLocaleDateString(lang):undefined;
  return <small title={observed} style={{display:'flex',alignItems:'center',gap:4,flexWrap:'wrap'}}>{v.rating!==undefined&&<><span aria-hidden="true" style={{color:'#F5C542'}}>★</span><span title={t('metricsRating')}>{rating.format(v.rating)}</span></>}{v.reviews!==undefined&&<span title={t('metricsReviews')} aria-label={reviews+' '+t('metricsReviews')}>{v.rating!==undefined?'('+reviews+')':reviews+' '+t('metricsReviews')}</span>}{v.sold!==undefined&&<span>{(v.rating!==undefined||v.reviews!==undefined?'· ':'')+count+' '+t('metricsSold')}</span>}</small>
 }
 const day=(date:string)=>new Date(date).toLocaleDateString(lang,{day:'numeric',month:'short',year:'numeric'})
 const today=day(new Date().toISOString());void tick
 const smartView=smartEnabled&&legacyRoute&&!favoriteView&&!folderView&&!singleOffer?smartApplied:0;
 const smartResults=smartView?smartRank(items.filter(x=>panelShop(x.market)&&sharedShop(x.market)&&completeOffer(x)&&(shopFilter==='all'||x.market===shopFilter)),commissionPanel?.actor===actor?commissionPanel.quotes:{},smartView,b118Key):[];
 return <section className="mp89" aria-busy={busy}>
  <header className="mp89-head"><div><h2>{st('storeNote')}</h2>{!favoriteView&&!folderView&&!singleOffer&&discoverCount!==null&&<small aria-live="polite" style={{display:'block',margin:'4px 0',color:'#C9FA45'}}><strong>{new Intl.NumberFormat(lang).format(discoverCount)}</strong> {t(discoverSort==='daily'||discoverSort==='budget'?(discoverCount===1?'discoverSelectedOne':'discoverSelected'):(discoverCount===1?'discoverCountOne':'discoverCount'))}</small>}<small>{t('sub')}</small></div><button type="button" className="mp89-icon" title={t('refresh')} aria-label={t('refresh')} disabled={busy||converting} onClick={()=>void load({q:q.trim(),category,market:shopFilter})}><RotateCcw size={17}/></button></header>
  {canPost&&<section className="mp90-settings mp102-accounts"><h3><Link2 size={17}/>{st('settings')}</h3><div className="mp102-stores">{shops.map(m=>{const Icon=m==='shopee'?ShoppingBag:m==='mercadolivre'?Store:Music;return <div key={m} className="mp102-store"><span className={'mp102-brand mp102-'+m}><Icon size={19}/></span><div className="mp102-store-text"><strong>{shopNames[m]}</strong><small><i className={references[m]?'mp102-dot saved':'mp102-dot'}/>{references[m]?st('saved'):t('accountMissing')}</small></div><button type="button" aria-expanded={configShop===m} disabled={busy} className="mp102-config" onClick={()=>setConfigShop(configShop===m?null:m)}><Settings size={14}/><span>{st('configure')}</span></button></div>})}</div>{configShop&&<form className="mp102-config-form" key={configShop+':'+(references[configShop]||'empty')} onSubmit={e=>{e.preventDefault();const d=new FormData(e.currentTarget);if(configShop)void setReference(configShop,String(d.get('reference')||''))}}><div className="mp102-config-head"><strong>{shopNames[configShop]}</strong><button type="button" className="mp89-icon" onClick={()=>setConfigShop(null)} aria-label={t('close')}><X size={17}/></button></div><label>{st('reference')}<input name="reference" defaultValue={references[configShop]||''} maxLength={2048}/></label><small>{configShop==='mercadolivre'&&mlPilot?t('mlReference'):t('sharedPersonal')}</small><div className="mp90-settings-actions"><button className="mp89-primary" disabled={busy}>{st('save')}</button>{references[configShop]&&<button type="button" disabled={busy} onClick={()=>void setReference(configShop,'')}>{st('remove')}</button>}</div></form>}</section>}
  {admin&&proAddAllowed&&canPost&&!favoriteView&&!folderView&&<MP3CsvAdmin key={actor} language={IDIOMAS.indexOf(lang)} disabled={busy||converting} send={body=>api(actor,body)} onDone={()=>void load(filters.current)}/>}
  <nav className="mp89-cats mp105-tabs" aria-label={st('title')}><button type="button" aria-pressed={!favoriteView&&!folderView} disabled={busy||converting} onClick={()=>selectCollectionView('discover')}>{t('sharedDiscover')}</button><button type="button" aria-pressed={favoriteView&&!folderView} disabled={busy||converting} onClick={()=>selectCollectionView('favorites')}>{t('sharedFavorites')}</button>{collectionReady&&<button type="button" aria-pressed={folderView} disabled={busy||converting} onClick={()=>selectCollectionView('folders')}><Folder size={16}/>{t('myFolders')}</button>}</nav>
  {collectionUnavailable&&<div className="mp105-tools"><small role="status">{t('collectionError')}</small><button type="button" className="mp89-quiet" disabled={busy} onClick={()=>void refreshCollection()}><RotateCcw size={15}/>{t('refresh')}</button></div>}
  {folderView&&collectionReady&&<section className="mp105-collections"><strong>{t('myFolders')}</strong><small>{t('collectionNote')}</small>{folderFilter?<div className="mp105-tools"><button type="button" className="mp89-choice" disabled={busy} onClick={()=>selectCollectionView('folders')}>{t('foldersBack')}</button><strong className="mp105-folder-current"><Folder size={17}/>{folders.find(f=>f.id===folderFilter)?.name}</strong><button type="button" className="mp89-icon" disabled={busy} onClick={()=>void deleteFolder()} aria-label={t('folderDelete')} title={t('folderDelete')}><Trash2 size={16}/></button></div>:<><form className="mp105-tools" onSubmit={e=>{e.preventDefault();void createFolder()}}><input value={folderName} placeholder={t('folderName')} aria-label={t('folderName')} maxLength={60} disabled={busy} onChange={e=>setFolderName(e.target.value)}/><button type="submit" className="mp89-choice" disabled={busy||!folderName.trim()}><Plus size={15}/>{t('folderNew')}</button></form>{folders.length?<div className="mp105-folder-grid">{folders.map(f=><button type="button" className="mp105-folder-card" key={f.id} disabled={busy} onClick={()=>selectCollectionView('folders',f.id)}><Folder size={22}/><span>{f.name}</span></button>)}</div>:<small>{t('foldersEmpty')}</small>}</>}{folderStatus&&<small role="status">{folderStatus}</small>}</section>}
  {!favoriteView&&!folderView&&canPost&&desktopCapture&&legacyRoute&&<MP3ExtensionPro key={actor} actor={actor} language={IDIOMAS.indexOf(lang)}/>}
  {!folderView&&canPost&&desktopCapture&&legacyRoute&&<section className="mp90-settings mp102-contribute"><h3><Plus size={17}/>{t('sharedAdd')}</h3><form className="mp89-compose" onSubmit={e=>{e.preventDefault();publish()}}>
   <div className="mp89-compose-row"><textarea ref={composer} rows={1} maxLength={8000} data-mp93-preview={parsed?.source} placeholder={t('paste')} aria-label={t('paste')} value={raw} disabled={busy} onChange={e=>paste(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();if(parsed&&!busy)publish()}}}/><button type="submit" data-mp93-preview={parsed?.source} className="mp89-primary mp89-send" disabled={busy||!parsed} aria-label={t('publishAction')} title={t('publishAction')}><Send size={19}/><span>{t('publishAction')}</span></button></div>
   {raw&&!parsed&&<small role="status">{t('sharedThree')}</small>}<small>{t('sharedCapture')}</small><small className="mp89-consent">{t('publishNotice')}</small>
  </form></section>}
  {(!folderView||!!folderFilter)&&<>
  <form className="mp89-search" onSubmit={e=>{e.preventDefault();void load({q:q.trim(),category,market:shopFilter})}}><Search size={18}/><input placeholder={t('search')} aria-label={t('search')} value={q} maxLength={80} onChange={e=>setQ(e.target.value)}/><button type="submit" className="mp89-quiet" aria-label={t('search')} disabled={busy}><Search size={15}/></button>{q&&<button type="button" className="mp89-icon" aria-label={t('all')} disabled={busy} onClick={()=>{setQ('');void load({q:'',category,market:shopFilter})}}><X size={16}/></button>}</form>
  <nav className="mp89-cats" aria-label={st('title')}>{(['all',...shops] as const).map(m=><button type="button" key={m} aria-pressed={shopFilter===m} onClick={()=>{setShopFilter(m);void load({q:q.trim(),category,market:m})}} disabled={busy}>{m==='all'?t('all'):shopNames[m]}</button>)}</nav>
  <nav className="mp89-cats" aria-label={t('all')}>{groupCategories.map(c=><button key={c} type="button" aria-pressed={category===c} disabled={busy} onClick={()=>{setCategory(c);void load({q:q.trim(),category:c,market:shopFilter})}}>{t(c)}</button>)}</nav>
  </>}
  {!favoriteView&&!folderView&&!singleOffer&&<section aria-label={t('discoverSort')} style={{background:'#17151E',border:'1px solid #393540',borderRadius:12,padding:12,margin:'8px 0',display:'grid',gap:10}}>
   <strong style={{fontSize:14,color:'#F5F3F7'}}>{t('discoverPicks')}</strong>
   <div role="group" aria-label={t('discoverPicks')} style={{display:'flex',flexWrap:'wrap',gap:7}}>
    {discoverSelections.map(v=>{const selected=discoverSort===v;return <button key={v} type="button" aria-pressed={selected} disabled={busy||converting} onClick={()=>{if(busy||converting||mutation.current||(!smartRef.current&&!smartCriteria&&sortRef.current===v&&commissionOrder==='original'))return;resetSmart();sortRef.current=v;setDiscoverSort(v);void load({q:q.trim(),category,market:shopFilter})}} style={{display:'inline-flex',alignItems:'center',justifyContent:'center',gap:5,minHeight:44,maxWidth:'100%',whiteSpace:'normal',textAlign:'center',padding:'9px 14px',borderRadius:8,fontSize:14,fontWeight:700,lineHeight:1.35,border:'1px solid '+(selected?'#C9FA45':'#45404D'),background:selected?'#C9FA45':'#21182D',color:selected?'#101010':'#F5F3F7',cursor:busy||converting?'default':'pointer'}}>{discoverLabels[v][IDIOMAS.indexOf(lang)]}</button>})}
   </div>
   {discoverSort==='daily'&&<small>{t('discoverDailyNote')}</small>}{discoverSort==='budget'&&<small>{t('discoverBudgetNote')}</small>}
   {legacyRoute?<>
   <div style={{display:'flex',flexWrap:'wrap',alignItems:'center',gap:8}}>
    <label htmlFor="mp131d-order" style={{fontSize:13,fontWeight:600,color:'#F5F3F7'}}>{t('discoverSort')}</label>
    <select id="mp131d-order" aria-label={t('discoverSort')} disabled={busy||converting||b118Disabled} value={b131dCommissionSort&&commissionOrder!=='original'?'commission-'+commissionOrder:smartView?'smart':discoverSort} onChange={e=>{if(busy||converting||mutation.current||b118Disabled)return;const v=e.target.value;if(v==='commission-rate'||v==='commission-amount'){if(b131dCommissionSort)setCommissionOrder(v==='commission-rate'?'rate':'amount');return}if(v==='smart'){setCommissionOrder('original');return}if(!([...discoverSorts,...discoverSelections] as readonly string[]).includes(v))return;setCommissionOrder('original');resetSmart();sortRef.current=v as DiscoverSort;setDiscoverSort(v as DiscoverSort);void load({q:q.trim(),category,market:shopFilter})}} style={{flex:'1 1 190px',width:'auto',maxWidth:'100%',minWidth:0,minHeight:40,padding:'7px 10px',borderRadius:8,background:'#211E28',color:'#F5F3F7'}}>
     {!!smartView&&<option value="smart">{b131dText('smartOrder')}</option>}
     {discoverSorts.map(v=><option key={v} value={v}>{discoverLabels[v][IDIOMAS.indexOf(lang)]}</option>)}
     {discoverSelections.map(v=>discoverSort===v?<option key={v} value={v}>{discoverLabels[v][IDIOMAS.indexOf(lang)]}</option>:null)}
     {b131dCommissionSort&&<><option value="commission-rate">{commissionText('rateSort')}</option><option value="commission-amount">{commissionText('amountSort')}</option></>}
    </select>
   </div>
   {b131dCommissionSort&&commissionOrder!=='original'&&<small>{b131dText('localSort')}</small>}
   </>:<>
   <div aria-hidden="true" style={{height:1,background:'#393540'}}/>
   <strong style={{fontSize:14,display:'flex',alignItems:'center',gap:7,color:'#F5F3F7'}}><LayoutList size={17} aria-hidden="true" style={{color:'#C9FA45'}}/>{t('discoverSort')}</strong>
   <div role="group" aria-label={t('discoverSort')} style={{display:'flex',flexWrap:'wrap',alignItems:'center',gap:7}}>
    {discoverSorts.map(v=>{const selected=discoverSort===v;const history=v==='history';return <button key={v} type="button" aria-pressed={selected} disabled={busy||converting} onClick={()=>{if(busy||converting||mutation.current||(!smartRef.current&&!smartCriteria&&sortRef.current===v))return;resetSmart();sortRef.current=v;setDiscoverSort(v);void load({q:q.trim(),category,market:shopFilter})}} style={{display:'inline-flex',alignItems:'center',justifyContent:'center',gap:5,minHeight:40,maxWidth:'100%',whiteSpace:'normal',textAlign:'center',padding:'8px 12px',borderRadius:8,fontSize:13,fontWeight:600,lineHeight:1.35,border:'1px solid '+(selected?'#C9FA45':history?'transparent':'#45404D'),background:selected?'#C9FA45':history?'transparent':'#211E28',color:selected?'#101010':'#F5F3F7',marginInlineStart:history?'auto':undefined,cursor:busy||converting?'default':'pointer'}}>{history&&<RotateCcw size={14} aria-hidden="true"/>}{discoverLabels[v][IDIOMAS.indexOf(lang)]}</button>})}
   </div>
   </>}
   {discoverSort==='sold'&&<small>{t('discoverUnknown')}</small>}{discoverSort==='rating'&&<small>{t('discoverRatingUnknown')}</small>}

  </section>}
  {((smartEnabled&&legacyRoute&&!favoriteView&&!folderView&&!singleOffer)||(commissionPilotActive&&(!folderView||!!folderFilter)))&&<section aria-label={smartText('garimpo')} style={{background:'#17151E',border:'1px solid #393540',borderRadius:12,padding:12,margin:'8px 0',display:'grid',gap:8}}><strong>{smartText('garimpo')}</strong>
   {smartEnabled&&legacyRoute&&!favoriteView&&!folderView&&!singleOffer&&<>
    <div style={{display:'grid',gap:8,paddingTop:8}}><div style={{display:'flex',flexWrap:'wrap',gap:8}}>{([[SMART_SALES,'sales'],[SMART_COMPETITION,'competition'],[SMART_COMMISSION,'commission']] as const).map(([bit,label])=><label key={bit} style={{display:'flex',alignItems:'center',gap:6,padding:'8px 10px',border:'1px solid '+(smartCriteria&bit?'#C9FA45':'#45404D'),borderRadius:8,cursor:'pointer'}}><input type="checkbox" checked={!!(smartCriteria&bit)} disabled={busy||converting||b118Disabled} onChange={e=>{const checked=e.target.checked;setSmartCriteria(v=>checked?v|bit:v&~bit)}} style={{appearance:'auto',accentColor:'#C9FA45',width:16,height:16}}/>{smartText(label)}</label>)}</div>
    <small title={smartText('guide')+' '+smartText('coverage')}>{b131dText('guide')}</small>{!!(smartCriteria&SMART_COMPETITION)&&<small role="status" title={smartText('noCompetition')}>{b131dText('competition')}</small>}
    <div style={{display:'flex',flexWrap:'wrap',gap:8}}><button type="button" className="mp89-primary" disabled={busy||converting||b118Disabled||!smartCriteria} onClick={()=>{if(mutation.current)return;smartRef.current=smartCriteria;setSmartApplied(smartCriteria);void load({q:q.trim(),category,market:shopFilter})}}><Search size={16}/>{smartText('find')}</button>{(smartCriteria!==0||smartApplied!==0)&&<button type="button" className="mp89-quiet" disabled={busy||b118Disabled} onClick={()=>{resetSmart();void load({q:q.trim(),category,market:shopFilter})}}>{smartText('clear')}</button>}</div></div></>}
   {commissionPilotActive&&(!folderView||!!folderFilter)&&<details style={{borderTop:'1px solid #393540',paddingTop:8}}><summary style={{cursor:'pointer',color:'#B9B4C2',fontSize:12}}>{b131dText('admin')}{commissionAutoPaused?' · '+b131dText('paused'):''}</summary><div className="mp89-cats" style={{marginTop:8}}><button type="button" disabled={busy||converting||commissionPending||!items.some(x=>x.market==='shopee'&&active(x)&&completeOffer(x)&&!quoteFor(x)&&!commissionResults[x.id])} onClick={()=>void consultCommissions(items.filter(x=>x.market==='shopee'&&active(x)&&completeOffer(x)&&!quoteFor(x)&&!commissionResults[x.id]).slice(0,5))}>{commissionPending?t('loading'):commissionText('batch')}</button>{!b131dDiscovery&&(['original','rate','amount'] as const).map(v=><button key={v} type="button" aria-pressed={commissionOrder===v} disabled={busy} onClick={()=>setCommissionOrder(v)}>{commissionText(v==='original'?'normalSort':v==='rate'?'rateSort':'amountSort')}</button>)}</div><small>{commissionText(commissionAutoPaused?'paused':'auto')}</small><small>{commissionText('localSort')}</small></details>}
  </section>}
  {b118CanShow&&(b118Current||more||items.some(b118Eligible)||b118RenewNotice||smartEnabled&&legacyRoute&&!!smartCriteria&&!favoriteView&&!folderView)&&<section aria-label={b118Text('title')} style={{background:'#17151E',border:'1px solid #393540',borderRadius:12,padding:12,margin:'8px 0',display:'grid',gridTemplateColumns:'minmax(0,1fr)',gap:9}}>
   <div style={{display:'flex',alignItems:'center',gap:8,flexWrap:'wrap'}}><LayoutList size={18} color="#C9FA45" aria-hidden="true"/><strong style={{flex:1}}>{b118Text('title')}</strong>{!b118Current&&<button type="button" className="mp89-primary" disabled={b118Disabled} onClick={()=>void b118Start()}>{b118Preparing?b118RenewText('working'):b118Text('start')}</button>}{b118Current&&<button type="button" className="mp89-quiet" disabled={b118Disabled} onClick={b118End}>{b118Text('cancel')}</button>}</div>
   <div style={{display:'flex',flexWrap:'wrap',alignItems:'center',gap:6}}><small>{b118RenewText('quantity')}</small>{B118_SIZES.filter(n=>n!==100||smartEnabled&&legacyRoute).map(n=><button key={n} type="button" className="mp89-choice" aria-pressed={b118Size===n} disabled={b118Disabled} onClick={()=>{setB118Size(n);b118Cursor.current=0}} style={b118Size===n?{background:'#C9FA45',color:'#101010',border:'1px solid #C9FA45'}:{}}>{n}</button>)}</div>
   <label style={{display:'inline-flex',flexDirection:'row',alignItems:'center',justifyContent:'flex-start',justifySelf:'start',gap:9,fontSize:13,width:'fit-content',maxWidth:'100%',minHeight:32,margin:0,cursor:b118Disabled?'default':'pointer'}}><input type="checkbox" checked={b118Avoid} disabled={b118Disabled} onChange={e=>{setB118Avoid(e.target.checked);b118Cursor.current=0;setB118RenewNotice(null)}} style={{appearance:'auto',accentColor:'#C9FA45',width:18,minWidth:18,maxWidth:18,height:18,minHeight:18,maxHeight:18,flex:'0 0 18px',padding:0,margin:0,cursor:'inherit'}}/><span title={smartEnabled&&legacyRoute?smartText('avoid'):b118RenewText('avoid')} style={{minWidth:0,overflowWrap:'anywhere',lineHeight:1.4}}>{legacyRoute?b131dText('avoid'):b118RenewText('avoid')}</span></label>
   {(b118Current||!legacyRoute)&&<small>{smartEnabled&&legacyRoute?smartText('local'):b118RenewText('local')}</small>}{b118StorageFailed&&<small role="alert">{b118RenewText('storage')}</small>}{b118RenewNotice&&<small role="status">{b118RenewText(b118RenewNotice)}</small>}
   {b118Current&&<button type="button" className="mp89-choice" disabled={b118Disabled} onClick={()=>void b118Start()}><RotateCcw size={16}/>{b118Preparing?b118RenewText('working'):b118RenewText('next')}</button>}
   {!b118Current?<small title={smartEnabled&&legacyRoute&&smartCriteria&&!favoriteView?smartText('queueNote'):b118RenewText('hint')}>{legacyRoute?<>{smartEnabled&&smartCriteria&&!favoriteView?b131dText('queue'):b131dText('queueDefault')} {smartEnabled?smartText('local'):b118RenewText('local')}</>:b118RenewText('hint')}</small>:<>
    <small aria-live="polite">{Math.min(b118Current.index,b118Current.ids.length)}/{b118Current.ids.length} · {b118Text('copiedCount')}: {b118Current.copied} · {b118Text('skipped')}: {b118Current.skipped}</small>
    {b118ProofAllowed&&b118NextId&&<div style={{display:'grid',gap:7,border:'1px solid #45404D',borderRadius:8,padding:9}}>
     <button type="button" className="mp89-choice" disabled={b118Disabled} onClick={()=>void b118GenerateProof()}><Link2 size={16}/>{b118ProofText('start')}</button>
     <small>{b118ProofText('note')}</small>
     {b118ProofCurrent&&<><small aria-live="polite">{b118ProofText('progress')}: {b118ProofCurrent.rows.length}/{b118ProofCurrent.total} · {b118ProofText('ready')}: {b118ProofCurrent.rows.filter(r=>r.kind==='ready').length} · {b118ProofText('candidates')}: {b118ProofCurrent.rows.filter(r=>r.kind==='test').length} · {b118ProofText('missing')}: {b118ProofCurrent.rows.filter(r=>r.kind==='missing').length}</small>
      {!b118ProofCurrent.running&&b118ProofCurrent.rows.length>0&&<div role="region" aria-label={b118ProofText('start')} tabIndex={0} style={{display:'grid',gridTemplateColumns:'minmax(0,1fr)',maxHeight:'min(320px, 42vh)',overflowY:'auto',overflowX:'hidden',overscrollBehavior:'contain',scrollbarColor:'#625A70 #17151E',border:'1px solid #393540',borderRadius:8,padding:'0 8px',minWidth:0}}>{b118ProofCurrent.rows.map(r=>{const state=b118ProofCurrent.copyStates[r.id];return <div key={r.id} style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap',padding:'7px 0',borderBottom:'1px solid #393540',minWidth:0}}><small style={{flex:'1 1 150px',minWidth:0,overflowWrap:'anywhere',lineHeight:1.4}}>{r.title}</small>{r.kind==='test'?<button type="button" className="mp89-choice" disabled={b118Disabled} style={{minHeight:38,width:'auto',maxWidth:'100%',flex:'0 1 auto',marginInlineStart:'auto',whiteSpace:'normal',textAlign:'center',justifyContent:'center',...(state==='copied'?{background:'#C9FA45',color:'#101010',border:'1px solid #C9FA45'}:state==='failed'?{border:'1px solid #F5BD60',color:'#F5BD60'}:{})}} onClick={()=>void b118CopyProof(r)}><Copy size={14}/><span style={{minWidth:0,overflowWrap:'anywhere'}} aria-live="polite">{state==='copied'?'✓ '+b118ProofText('copied'):state==='copying'?b118ProofText('copying'):state==='failed'?b118ProofText('failed')+' · '+b118ProofText('copy'):b118ProofText('copy')}</span></button>:<small>{b118ProofText(r.kind==='ready'?'ready':'unavailable')}</small>}</div>})}</div>}
     </>}
    </div>}
    {b118Current.notice&&<small role="status" style={{color:b118Current.notice==='copied'?'#C9FA45':undefined}}>{b118Text(b118Current.notice)}</small>}
    {!b118NextId?<strong>{b118Text('done')}</strong>:<>
     {b118Next?<div style={{display:'grid',gap:4}}><strong>{b118Next.title}</strong><small>{markets[b118Next.market]||b118Next.market} · {displayPrice(b118Next)}</small><small>{b118Text(b118Message?'ready':'needs')}</small></div>:<small>{b118Text('unavailable')}</small>}
     <div style={{display:'flex',flexWrap:'wrap',gap:8}}>{b118Next&&(b118Message?<button type="button" className="mp89-primary" disabled={b118Disabled} onClick={()=>void b118Copy()}><Copy size={16}/>{b118Text('copy')}</button>:<button type="button" className="mp89-primary" disabled={b118Disabled} onClick={()=>generate(b118Next)}><Link2 size={16}/>{t('generate')}</button>)}{b118Next&&b118Message&&<button type="button" className="mp89-quiet" disabled={b118Disabled} onClick={()=>choose(b118Next,false,true)}>{b118Text('open')}</button>}<button type="button" className="mp89-quiet" disabled={b118Disabled} onClick={b118Skip}>{b118Text('skip')}</button></div>
     <small>{b118Text('note')}</small>
    </>}
   </>}
  </section>}
  {status&&<p className="mp89-status" role="status">{status}</p>}
  {(!folderView||!!folderFilter)&&<>
  {loaded&&!schemaReady?<small role="status">{t('schema94')}</small>:<small>{schemaReady?(!favoriteView&&!folderView&&!singleOffer?t(discoverSort==='history'?'discoverHistory':'discoverActive'):t('historyNote')):t('review')}</small>}
  {singleOffer&&<button type="button" className="mp89-quiet" disabled={busy} onClick={()=>{const u=new URL(location.href);u.searchParams.delete('oferta');history.replaceState(history.state,'',u.pathname+u.search+u.hash);void load(filters.current)}}>{t('backToBank')}</button>}
  {!!smartView&&<small role="status">{smartText('results')}: {smartResults.length}{more?' · '+smartText('partial'):''}</small>}{busy&&!items.length&&<small role="status">{t('loading')}</small>}{loaded&&!busy&&!items.length&&!more&&<div className="mp89-empty"><Link2 size={24}/><span>{t('empty')}</span></div>}
  <div className="mp89-feed mp96-grid">{(smartView?commissionRanked(smartResults):commissionRanked((favoriteView||folderView?orderCollection(items):items).filter(x=>panelShop(x.market)&&sharedShop(x.market)&&completeOffer(x)&&(shopFilter==='all'||x.market===shopFilter)))).flatMap((x,i,visible)=>{const fresh=active(x),date=day(favoriteView||folderView?collectionDate(x):x.created),dayStart=!smartView&&(!b131dCommissionSort||commissionOrder==='original')&&(favoriteView||folderView||singleOffer||discoverSort==='recent'||discoverSort==='history')&&(i===0||day(favoriteView||folderView?collectionDate(visible[i-1]):visible[i-1].created)!==date),discount=promoPercent(x.price,x.previous),range=rangeFor(x);return [...(dayStart?[<div className="mp89-day mp96-day" key={'day-'+date}><span>{date===today?t('today'):date}</span></div>]:[]),<div className="mp89-entry" key={x.id}>
   <article className={'mp89-card'+(fresh?'':' mp89-past')}>
    <div className="mp89-meta"><span>{markets[x.market]||x.market} <span aria-hidden="true">·</span> {t(x.category)}</span><span className="mp89-time">{new Date(favoriteView||folderView?collectionDate(x):x.created).toLocaleTimeString(lang,{hour:'2-digit',minute:'2-digit'})}</span>{admin&&desktopCapture&&<details className="mp89-menu"><summary aria-label={t('edit')} title={t('edit')}><Ellipsis size={19}/></summary><div><button type="button" disabled={busy} onClick={e=>{e.currentTarget.closest('details')?.removeAttribute('open');revise(x)}}>{t('revise')}</button></div></details>}{x.canRemove===true&&<button type="button" className="mp89-icon mp98-delete" disabled={busy||converting} onClick={()=>void remove(x.id)} aria-label={t('deleteOffer')} title={t('deleteOffer')}><Trash2 size={16}/></button>}</div>
    <div className="mp89-offer">{x.image&&<a className="mp90-image-link" href={x.source} target="_blank" rel="noopener noreferrer sponsored nofollow"><img key={x.image} className="mp89-thumb" src={x.image} alt="" loading="lazy" referrerPolicy="no-referrer" onError={e=>{e.currentTarget.hidden=true}}/></a>}<div className="mp89-offer-data"><strong className="mp89-name">{x.title_pending&&Object.values(labels.generic).some(v=>x.title.startsWith(v+' ·'))?t('generic')+' · '+(markets[x.market]||x.market):x.title}</strong>
     {hasOfferPrice(x)?<div className="mp89-prices"><strong className="mp89-price">{displayPrice(x)}</strong>{discount!==null&&x.previous!=null&&<del>{groupMoney(x.previous,lang)}</del>}{discount!==null&&discount>0&&<small className="mp89-discount">{discount}% OFF</small>}</div>:<small>{t('priceUnavailable')}</small>}
     {range&&<small className="mp89-discount">{rangeOff(range)}</small>}
     {fresh&&commercialTerms(x,{current:x.price,couponPrice:x.couponPrice}).couponPrice!==null&&<small className="mp89-discount">{t('couponPriceLabel')}: {groupMoney(x.couponPrice!,lang)}{(couponPercent(x.price,x.couponPrice!)??0)>0?' · '+couponPercent(x.price,x.couponPrice!)+'% OFF':''}</small>}
     {fresh?<small>{x.title_pending?t('linkOnly'):hasOfferPrice(x)?t('reported'):''}</small>:<small className="mp89-old">{t('historical')}</small>}
    {indicatorLine(x)}
    {commissionLine(x)}
    {!!smartView&&!!smartMissing(x,quoteFor(x),smartView)&&<small>{smartText('unknown')}: {([[SMART_SALES,'sales'],[SMART_COMPETITION,'competition'],[SMART_COMMISSION,'commission']] as const).filter(([bit])=>!!(smartMissing(x,quoteFor(x),smartView)&bit)).map(([,label])=>smartText(label)).join(' · ')}</small>}
    {fresh&&!!personalCardMessage(x)&&<small style={{display:'flex',alignItems:'center',gap:5,color:'#C9FA45',fontWeight:700,lineHeight:1.4}}><Link2 size={13} aria-hidden="true"/>{t('personalProductReady')}</small>}
    {marks[x.id]?.folderId&&<small className="mp105-folder-tag"><Folder size={13}/>{folders.find(f=>f.id===marks[x.id]?.folderId)?.name}</small>}
    </div></div>
    {collectionReady&&<div className="mp105-card-tools"><button type="button" className={'mp89-quiet mp105-heart'+(isSaved(x)?' is-saved':'')} disabled={busy||converting} aria-label={t(isSaved(x)?'unbookmark':'bookmark')} title={t(isSaved(x)?'unbookmark':'bookmark')} aria-pressed={isSaved(x)} onClick={()=>void changeBookmark(x,!isSaved(x))}><Heart size={16} fill={isSaved(x)?'currentColor':'none'}/>{t(isSaved(x)?'savedShort':'sharedFavorites')}</button><button type="button" className="mp89-quiet mp105-folder" disabled={busy||converting} aria-label={t('folderAdd')} title={t('folderAdd')} onClick={()=>openFolder(x)}><FolderPlus size={16}/>{t('folderShort')}</button></div>}
    <div className="mp89-actions"><a href={x.source} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" className="mp89-quiet" title={t('source')}><ExternalLink size={14}/>{t('sourceOpen')}</a>{fresh&&<button className="mp89-primary" type="button" onClick={()=>generate(x)} disabled={!schemaReady||busy||converting}><Link2 size={16}/>{x.ownUrl?t('share'):t('generate')}</button>}{!fresh&&desktopCapture&&x.canRemove===true&&<button type="button" className="mp89-quiet" disabled={busy} onClick={()=>revise(x)}>{t('revise')}</button>}</div>
    {fresh&&(isSaved(x)||!!marks[x.id]?.folderId)&&!x.ownUrl&&<small>{t('publishNeedsPersonalLink')}</small>}
    {fresh&&((x.ownUrl&&shopOwn(x.source,x.ownUrl,x.source===x.ownUrl))||isSaved(x)||!!marks[x.id]?.folderId)&&<div className="mp97-destinations" style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,120px),1fr))',gap:6}}>{feedEnabled&&<button type="button" className="mp89-choice" style={{whiteSpace:'normal',minHeight:40}} disabled={!schemaReady||busy||converting} onClick={()=>openDestinations(x,'feed')}><LayoutList size={16}/>{t('feedPost')}</button>}<button type="button" className="mp89-choice" style={{whiteSpace:'normal',minHeight:40}} disabled={!schemaReady||busy||converting} onClick={()=>openDestinations(x,'catalog')}><ShoppingBag size={16}/>{t('addCatalogAction')}</button></div>}
    {fresh&&!x.ownUrl&&<button type="button" className="mp89-quiet" disabled={!schemaReady||busy||converting||(!cardMessage(x)&&x.market!=='tiktok')} onClick={()=>void copyCard(x)}><Copy size={16}/>{cardCopy?.actor===actor&&cardCopy.id===x.id&&cardCopy.ok&&cardCopy.value===cardMessage(x)?t('copied')+'!':t('copy')}</button>}
    {fresh&&!x.ownUrl&&cardCopy?.actor===actor&&cardCopy.id===x.id&&cardCopy.value===cardMessage(x)&&<div className="mp89-offer-data"><small role="status">{cardCopy.ok?(personalCardMessage(x)?t('pasteAnywhere'):t('copyOriginalNotice')):t('manualCopyValue')}</small>{!cardCopy.ok&&<textarea readOnly aria-label={t('manualCopyValue')} value={cardCopy.value} rows={4} onFocus={e=>e.currentTarget.select()} style={{width:'100%'}}/>}</div>}
   </article></div>]})}</div>
  {more&&<button type="button" className="mp89-load" disabled={busy} onClick={()=>void load(filters.current,true)}>{smartView?smartText('more'):t('more')}</button>}
  </>}
  {folderTarget&&<dialog ref={folderDialog} className="mp89-dialog" aria-label={t('folderAdd')} onCancel={e=>{e.preventDefault();if(!busy)setFolderTarget(null)}} onClick={e=>{if(e.target===e.currentTarget&&!busy)setFolderTarget(null)}}><div className="mp89-sheet"><header className="mp89-head"><strong>{t('folderAdd')}</strong><button type="button" className="mp89-icon" disabled={busy} onClick={()=>setFolderTarget(null)} aria-label={t('close')}><X size={20}/></button></header><strong className="mp89-name">{folderTarget.title}</strong><div className="mp105-tools"><Folder size={17}/><select aria-label={t('folderAdd')} value={folderChoice} disabled={busy} onChange={e=>setFolderChoice(e.target.value)}><option value="">{t('folderGeneral')}</option>{folders.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</select></div><form className="mp105-tools" onSubmit={e=>{e.preventDefault();if(folderName.trim())void createFolder();else void changeBookmark(folderTarget,true,folderChoice||null)}}><input value={folderName} placeholder={t('folderName')} aria-label={t('folderName')} maxLength={60} disabled={busy} onChange={e=>setFolderName(e.target.value)}/><button type="submit" className="mp89-primary" disabled={busy||(!folderName.trim()&&!folderChoice&&!marks[folderTarget.id]?.folderId)}>{t(folderName.trim()?'folderCreateSave':'folderSave')}</button></form>{folderStatus&&<small role="status">{folderStatus}</small>}</div></dialog>}
  {chosen&&<dialog ref={dialog} data-offer-id={chosen.id} className="mp89-dialog" aria-label={publicationMode?t('publish'):ready?t('ready'):t('generate')} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===e.currentTarget)close()}}><div className="mp89-sheet">
   <header className="mp89-head"><strong>{publicationMode?t('publish'):ready?t('shareOffer'):chosen.id==='draft'?t('sharedAdd'):t('sharedUseLink')}</strong><button type="button" className="mp89-icon" disabled={busy} onClick={close} aria-label={t('close')}><X size={21}/></button></header>
   <div className="mp89-dialog-product">{chosen.image&&<img key={chosen.image} className="mp92-preview-image" src={chosen.image} alt="" referrerPolicy="no-referrer" onError={e=>{e.currentTarget.hidden=true}}/>}<strong>{chosen.title}</strong>{hasOfferPrice(chosen)&&<div className="mp89-prices">{promo!==null&&chosen.previous!=null&&<del>{groupMoney(chosen.previous,lang)}</del>}<span className="mp89-price-mini">{displayPrice(chosen)}</span>{promo!==null&&promo>0&&<small className="mp89-discount">{promo}% OFF</small>}</div>}{chosenRange&&<small className="mp89-discount">{rangeOff(chosenRange)}</small>}{couponValue!==null&&<div><strong className="mp89-price-mini">{t('couponPriceLabel')}: {groupMoney(couponValue,lang)}{couponOff!==null&&couponOff>0?' · '+couponOff+'% OFF':''}</strong><br/><small>{t('couponCondition')}</small></div>}{previewPending&&<><small role="status">{t('previewLoading')}</small></>}{!previewPending&&previewNotice&&<small role="status">{previewNotice}</small>}</div>
   {publicationMode&&publicationDestinations()}
   {alive&&!ready&&chosen.id!=='draft'&&(toFeed||toCatalog)&&<div role="status" data-b130d-link-step tabIndex={-1} style={{border:'1px solid rgba(201,250,69,.5)',borderRadius:10,padding:12,color:'#C9FA45',fontWeight:700,lineHeight:1.45}}>{t(hasPublicationIntent(chosen)?'publicationAfterSave':'publishNeedsPersonalLink')}</div>}
   {!alive?<small>{t('expired')}</small>:chosen.id==='draft'?<>
    {!previewPending&&completeOffer(chosen)&&previewProof.current?<>{promo!==null&&<><small>{t(chosen.observedPrevious?'observedPromo':'promoConfirm')}</small><button type="button" className="mp89-quiet" disabled={busy} onClick={()=>setChosen(x=>x?.id==='draft'?{...x,previous:null}:x)}>{t('promoRemove')}</button></>}{chosenRange&&<button type="button" className="mp89-quiet" disabled={busy} onClick={()=>setChosen(x=>x?.id==='draft'?{...x,rangePromo:null}:x)}>{t('promoRemove')}</button>}{couponValue!==null&&<button type="button" className="mp89-quiet" disabled={busy} onClick={()=>setChosen(x=>x?.id==='draft'?{...x,couponPrice:null}:x)}>{t('couponPriceRemove')}</button>}<div className="mp102-community"><label><input type="checkbox" checked={alsoCommunity} disabled={busy||communityLoading||communityUnavailable||communityChoices.length===0} onChange={e=>{setAlsoCommunity(e.target.checked);setCommunityId(e.target.checked&&communityChoices.length===1?communityChoices[0].id:'')}}/>{t('communityAlso')}</label>{communityLoading?<small role="status">{t('loading')}</small>:communityUnavailable?<small role="status">{t('communityUnknown')}</small>:communityChoices.length===0?<small>{t('communityEmpty')}</small>:alsoCommunity?<select aria-label={t('communityChoose')} value={communityId} disabled={busy} onChange={e=>setCommunityId(e.target.value)}><option value="">{t('communityChoose')}</option>{communityChoices.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>:null}</div><button type="button" className="mp89-primary" disabled={busy||(alsoCommunity&&!communityId)} onClick={()=>void contribute()}>{t('sharedSave')}</button></>:!previewPending?<>{!previewNotice&&<small>{t('sharedMissing')}</small>}<button type="button" className="mp89-choice" data-mp93-preview={chosen.source} disabled={busy} onClick={()=>void preparePreview(chosen,true)}>{t('sharedRetry')}</button></>:null}
   </>:ready&&valid&&previewPending?<div className="mp89-converting" role="status"><span className="mp89-spinner"/>{t('previewLoading')}</div>:ready&&valid?<>
    <div role="status" style={{border:'1px solid rgba(201,250,69,.5)',borderRadius:10,padding:12,color:'#C9FA45',fontSize:'1rem',fontWeight:700}}>{t('simpleSaved')}</div>
    <small>{t('libraryReady')}</small>
    {!publicationMode&&chosen.id!=='draft'&&chosen.ownUrl&&chosen.ownUrl===own.trim()&&completeOffer(chosen)&&publicationDestinations()}
    {personalEditor}
    {coupon&&<small className="mp89-coupon-summary"><Ticket size={15}/>{t('couponLabel')}: {coupon}</small>}
    {couponLibrary}{sharedLine&&<small style={{whiteSpace:'pre-wrap'}}>{sharedLine}</small>}
    {!(chosen.market==='shopee'||chosen.market==='mercadolivre')&&<button type="button" className="mp89-primary" disabled={busy} onClick={()=>void copyReady('offer')}><Copy size={17}/>{copyFeedback?.kind==='offer'&&copyFeedback.ok&&copyFeedback.value===message?t('copied')+'!':t('copyOffer')}</button>}
    <button type="button" className={chosen.market==='shopee'||chosen.market==='mercadolivre'?'mp89-primary':'mp89-choice'} disabled={busy} onClick={()=>void copyReady(chosen.market==='shopee'||chosen.market==='mercadolivre'?'offer':'link')}><Link2 size={17}/>{copyFeedback?.kind===(chosen.market==='shopee'||chosen.market==='mercadolivre'?'offer':'link')&&copyFeedback.ok&&copyFeedback.value===(chosen.market==='shopee'||chosen.market==='mercadolivre'?message:own.trim())?t('copied')+'!':t(chosen.market==='shopee'||chosen.market==='mercadolivre'?'copyOffer':'copyLink')}</button>
    <small role="status">{t('pasteAnywhere')}</small>
    {chosen.id!=='draft'&&chosen.ownUrl&&<>
     <div style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:8}}><button type="button" className={'mp89-choice'+(marks[chosen.id]?.saved===true?' mp89-choice-selected':'')} style={{minHeight:64,display:'flex',flexDirection:'column',justifyContent:'center',gap:6,...(marks[chosen.id]?.saved===true?{opacity:1,borderColor:'#C9FA45',color:'#C9FA45',background:'rgba(201,250,69,.08)'}:{})}} disabled={busy||marks[chosen.id]?.saved===true} aria-pressed={marks[chosen.id]?.saved===true} onClick={()=>void favoritePersonal(chosen)}><Heart size={16} color={marks[chosen.id]?.saved===true?'#C9FA45':undefined} fill={marks[chosen.id]?.saved===true?(chosen.market==='tiktok'?'#C9FA45':'currentColor'):'none'}/>{t(marks[chosen.id]?.saved===true?'libraryFavorited':'bookmark')}</button>
     {collectionReady&&<button type="button" className="mp89-choice" style={{minHeight:64,display:'flex',flexDirection:'column',justifyContent:'center',gap:6}} disabled={busy} onClick={()=>{const target=chosen;close();openFolder(target)}}><FolderPlus size={19} color="#C9FA45"/>{t('personalFolderAction')}</button>}</div>
    </>}
    {copyFeedback&&!copyFeedback.ok&&copyFeedback.kind!=='source'&&<><small role="status">{t('manualCopyValue')}</small><textarea data-b97-copy readOnly aria-label={t('manualCopyValue')} value={copyFeedback.value} rows={4} onFocus={e=>e.currentTarget.select()} ref={e=>{if(e){e.focus();e.select()}}}/></>}
    
    <details className="mp89-coupon"><summary>{t('simpleMore')}<ChevronDown size={15}/></summary>
    <a className="mp89-choice" href={'https://wa.me/?text='+encodeURIComponent(message)} onClick={e=>{if(makeMessage()!==message){e.preventDefault();setLibraryChoice(null);setCopyFeedback(null)}}} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">{t('whatsappShare')}</a>

    <button type="button" className="mp89-quiet mp89-edit-link" disabled={busy} onClick={()=>{resetDestinations();setFeedResult('');setReady(false);setConverted(false);setPilotUrl('');setDialogStatus('')}}>{t('updateLink')}</button>
    </details>
   </>:converting?<div className="mp89-converting" role="status"><span className="mp89-spinner"/>{t('converting')}</div>:<>
    {shopeePilot&&chosen.market==='shopee'&&!converted&&<><button type="button" className="mp89-primary" hidden={!!pilotUrl} disabled={busy||previewPending||!!pilotUrl} onClick={()=>void testShopee(chosen,personalText===null,coupon.trim())}><Link2 size={16}/>{t(shopeeCommercial?'commercialGenerate':'pilotGenerate')}</button>{!shopeeCommercial&&!!pilotUrl&&<div role="status" aria-live="polite" style={{border:pilotUrl?'1px solid #F5BD60':'1px solid rgba(245,189,96,.35)',borderRadius:10,padding:12,background:'rgba(245,189,96,.07)',color:'#F5BD60',fontSize:'0.875rem',lineHeight:1.45}}>{pilotUrl?<><strong style={{display:'block',fontSize:'1rem',marginBottom:4}}>{t('pilotResultTitle')}</strong><span>{t('pilotResultDetail')}</span></>:<span>{t('pilotWarning')}</span>}</div>}{pilotUrl&&!shopeeCommercial&&<><button type="button" className="mp89-primary" disabled={busy||!individualTestValue} onClick={()=>{const value=individualTestMessage();if(value)void copyValue('offer',value)}}><Copy size={16}/>{copyFeedback?.kind==='offer'&&copyFeedback.ok&&copyFeedback.value===individualTestValue?'✓ '+b118ProofText('copied'):b118ProofText('copy')}</button><a className="mp89-quiet" href={pilotUrl} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer"><ExternalLink size={14}/>{t('pilotCheck')}</a></>}</>}
    {mlPilot&&chosen.market==='mercadolivre'&&!converted&&chosen.mlProduct&&!mlDestination(chosen.mlProduct)&&<small>{t('mlCatalogManual')}</small>}
    {mlPilot&&desktopCapture&&legacyRoute&&chosen.market==='mercadolivre'&&!converted&&!chosen.mlProduct&&<button type="button" data-mp93-preview={chosen.source} className="mp89-choice" disabled={busy||previewPending} onClick={()=>void identifyMlProduct(chosen)}>{t('mlIdentify')}</button>}
    {mlPilot&&chosen.market==='mercadolivre'&&!converted&&(!chosen.mlProduct||!!mlDestination(chosen.mlProduct))&&<><button type="button" className="mp89-primary" hidden={!!pilotUrl} disabled={busy||previewPending||!!pilotUrl} onClick={()=>void testMercadoLivre(chosen,personalText===null,coupon.trim())}><Link2 size={16}/>{t(mlCommercial?'commercialGenerate':'pilotGenerate')}</button>{!mlCommercial&&!!pilotUrl&&<div role="status" aria-live="polite" style={{border:pilotUrl?'1px solid #F5BD60':'1px solid rgba(245,189,96,.35)',borderRadius:10,padding:12,background:'rgba(245,189,96,.07)',color:'#F5BD60',fontSize:'0.875rem',lineHeight:1.45}}>{pilotUrl?<><strong style={{display:'block',fontSize:'1rem',marginBottom:4}}>{t('pilotResultTitle')}</strong><span>{t('pilotResultDetail')}</span></>:<span>{t('pilotWarning')}</span>}</div>}{pilotUrl&&!mlCommercial&&<><button type="button" className="mp89-primary" disabled={busy||!individualTestValue} onClick={()=>{const value=individualTestMessage();if(value)void copyValue('offer',value)}}><Copy size={16}/>{copyFeedback?.kind==='offer'&&copyFeedback.ok&&copyFeedback.value===individualTestValue?'✓ '+b118ProofText('copied'):b118ProofText('copy')}</button><a className="mp89-quiet" href={pilotUrl} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer"><ExternalLink size={14}/>{t('pilotCheck')}</a></>}</>}
    {desktopPilot&&!shopeePilot&&chosen.market==='shopee'&&!converted&&<button type="button" className="mp89-choice" data-mp88-convert={chosen.source} onClick={()=>startConversion(chosen)} disabled={busy||previewPending}><Link2 size={16}/>{t('autoAction')}</button>}
    {chosen.market==='tiktok'&&!converted&&<>
     {b112bTikOpen(chosen.source,tikMobile)&&!busy&&!previewPending?<a className="mp89-primary" href={b112bTikOpen(chosen.source,tikMobile)!} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" aria-describedby="mp110a-tiktok-generation"><Link2 size={16}/>{t('tikOpenNative')}</a>:<button type="button" className="mp89-primary" disabled><Link2 size={16}/>{t('tikOpenNative')}</button>}
     <small id="mp110a-tiktok-generation">{t('tikReturnHint')}</small>
     {!tikMobile&&b112bTikOpen(chosen.source,true)&&<button type="button" className="mp89-quiet" disabled={busy||previewPending} onClick={()=>void copySource(b112bTikOpen(chosen.source,true)!)}><Copy size={15}/>{copyFeedback?.kind==='source'&&copyFeedback.ok&&copyFeedback.value===b112bTikOpen(chosen.source,true)?t('copied')+'!':t('tikOpenPhone')}</button>}
     {copyFeedback?.kind==='source'&&!copyFeedback.ok&&<textarea readOnly aria-label={t('manualCopyValue')} value={copyFeedback.value} rows={2} onFocus={e=>e.currentTarget.select()}/>}
     <div className="mp89-adjust"><label>{t('own')}<input type="url" data-mp107-tiktok-own="true" ref={tikOwnInput} placeholder={t('tikPastePlaceholder')} onPaste={e=>{if(busy||previewPending||converting)return;const url=b110aTikCopied(e.clipboardData.getData('text'));if(url&&url.replace(/\/$/,'')!==chosen.source.replace(/\/$/,'')&&shopOwn(chosen.source,url,false)){e.preventDefault();tikClipboardSeq.current++;setOwn(url);setReady(false);setDialogStatus('')}}} value={own} disabled={busy} maxLength={2048} onChange={e=>{tikClipboardSeq.current++;setOwn(e.target.value);setDialogStatus('')}}/></label>
     {!own.trim()&&!chosen.ownUrl?<button type="button" className="mp89-choice" disabled={busy||previewPending||converting} onClick={()=>void readTikCopied(chosen)}><Copy size={16}/>{t('tikPasteNative')}</button>:<><small>{t('confirm')}</small><button type="button" className="mp89-primary" disabled={!valid||!captionValid||busy||previewPending||converting} onClick={()=>void save('link')}><Link2 size={16}/>{t('tikSaveOfficial')}</button></>}
     </div>
     <details className="mp89-coupon"><summary>{t('simpleMore')}<ChevronDown size={15}/></summary>{b110aTikDestination(chosen.source)&&<a className="mp89-quiet" href={b110aTikDestination(chosen.source)!} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">{t('tikMobileFallback')} ↗</a>}{groupPortal(chosen.source)&&<a className="mp89-quiet" href={groupPortal(chosen.source)!} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">{t('tikGuide')} ↗</a>}</details>
    </>}
    {converted&&<div className="mp89-returned"><strong>{t('shareReady')}</strong><a href={own} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" className="mp89-quiet"><ExternalLink size={14}/>{t('checkLink')}</a></div>}
    {!converted&&chosen.market!=='tiktok'&&<details className="mp89-coupon" open={!!pilotUrl||!!own||!(chosen.market==='shopee'&&(shopeePilot||desktopPilot)||chosen.market==='mercadolivre'&&mlPilot&&(!chosen.mlProduct||!!mlDestination(chosen.mlProduct)))?true:undefined}><summary>{t('simpleManual')}<ChevronDown size={15}/></summary><div className="mp89-adjust"><label>{t('own')}<input type="url" value={own} disabled={busy} maxLength={2048} onChange={e=>setOwn(e.target.value)}/></label><div className="mp89-manual-row">{groupPortal(chosen.source)&&<a href={chosen.market==='mercadolivre'&&mlPilot?'https://www.mercadolivre.com.br/afiliados/linkbuilder#hub':groupPortal(chosen.source)!} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" onClick={()=>void copySource(chosen.mlProduct||chosen.source)}>{t('manualOpen')} ↗</a>}</div>{(copyFeedback?.kind==='source'||copyFeedback?.kind==='offer')&&!copyFeedback.ok&&<><small role="status">{t('manualCopyValue')}</small><textarea readOnly aria-label={t('manualCopyValue')} value={copyFeedback.value} rows={2} onFocus={e=>e.currentTarget.select()}/></>}</div></details>}
    {personalEditor}
    {valid&&chosen.market!=='tiktok'&&<button type="button" className="mp89-primary" disabled={!captionValid||busy||previewPending||converting} onClick={()=>void save('link')}><Link2 size={16}/>{t('tikSaveOfficial')}</button>}
    {valid&&chosen.market!=='tiktok'&&<button type="button" className="mp89-choice" disabled={busy||!captionValid||previewPending||converting} onClick={()=>{void copyValue('link',own.trim());void save('link')}}><Copy size={16}/>{copyFeedback?.kind==='link'&&copyFeedback.ok&&copyFeedback.value===own.trim()?t('copied')+'!':t('copyLink')}</button>}
    {copyFeedback?.kind==='link'&&!copyFeedback.ok&&<textarea readOnly aria-label={t('manualCopyValue')} value={copyFeedback.value} rows={2} onFocus={e=>e.currentTarget.select()}/>}
    <details open={coupon?true:undefined} className="mp89-coupon"><summary><Ticket size={16}/>{t('couponAdd')}<ChevronDown size={15}/></summary><label>{t('coupon')}<input value={coupon} disabled={busy} maxLength={40} onChange={e=>{setCoupon(e.target.value);setLibraryChoice(null);setCopyFeedback(null)}}/></label>{couponLibrary}{sharedLine&&<small style={{whiteSpace:'pre-wrap'}}>{sharedLine}</small>}</details>
    {(isShopeeExperimental(own.trim())&&!commercialCandidate&&!storedCandidate||mlCandidateGuard&&chosen.market==='mercadolivre'&&mlExperimental(own.trim())&&!mlCommercialCandidate&&!mlStoredCandidate)&&<small role="status">{t('pilotBlocked')}</small>}{valid&&chosen.market!=='tiktok'&&<small>{t('confirm')}</small>}<small style={{fontSize:'0.8rem',lineHeight:1.4}}>{t(valid?'librarySaveHelp':'libraryOfficialNeeded')}</small><div style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:8}}><button type="button" className={'mp89-choice'+(marks[chosen.id]?.saved===true?' mp89-choice-selected':'')} style={{minHeight:64,display:'flex',flexDirection:'column',justifyContent:'center',gap:6,...(marks[chosen.id]?.saved===true?{opacity:1,borderColor:'#C9FA45',color:'#C9FA45',background:'rgba(201,250,69,.08)'}:{})}} disabled={!collectionReady||(valid&&!captionValid)||busy||previewPending||converting||marks[chosen.id]?.saved===true} aria-pressed={marks[chosen.id]?.saved===true} onClick={()=>void save('favorite')}><Heart size={19} color="#C9FA45" fill={marks[chosen.id]?.saved===true?'#C9FA45':'none'}/>{t(marks[chosen.id]?.saved===true?'libraryFavorited':'sharedFavorites')}</button><button type="button" className="mp89-choice" style={{minHeight:64,display:'flex',flexDirection:'column',justifyContent:'center',gap:6}} disabled={!collectionReady||(valid&&!captionValid)||busy||previewPending||converting} aria-expanded={personalFolderOpen} onClick={()=>setPersonalFolderOpen(v=>!v)}><FolderPlus size={19} color="#C9FA45"/>{t('personalFolderAction')}</button></div>{personalFolderOpen&&<div className="mp89-adjust"><label>{t('personalFolderAction')}<select value={personalFolderId} disabled={busy} onChange={e=>{setPersonalFolderId(e.target.value);setPersonalFolderName('')}}><option value="">{t('folderAdd')}</option>{folders.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</select></label><label>{t('folderNew')}<input value={personalFolderName} maxLength={60} disabled={busy} onChange={e=>setPersonalFolderName(e.target.value)}/></label><button type="button" className="mp89-primary" disabled={!collectionReady||(valid&&!captionValid)||busy||previewPending||converting||(!personalFolderName.trim()&&!folders.some(f=>f.id===personalFolderId))} onClick={()=>void save('folder')}>{t(personalFolderName.trim()?'folderCreateSave':'personalFolderAction')}</button></div>}{!collectionReady&&<small role="status">{t('collectionError')}</small>}
   </>}
   {dialogStatus&&!(pilotUrl&&dialogStatus===t('pilotReady'))&&<small role="status">{dialogStatus}</small>}
  </div></dialog>}
 </section>
}
