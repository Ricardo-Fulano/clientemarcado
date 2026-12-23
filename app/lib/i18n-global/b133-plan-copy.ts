import type { Idioma } from './idiomas'

// B133: presentation copy only; never use these strings to grant access or calculate prices.
// Order: pt-BR, en-US, es-ES, fr-FR, de-DE, it-IT.
const rows = {
  lojaAudience: ['Afiliados, lojistas e empreendedores','Affiliates, retailers and entrepreneurs','Afiliados, comerciantes y emprendedores','Affiliés, commerçants et entrepreneurs','Affiliates, Händler und Unternehmer','Affiliati, commercianti e imprenditori'],
  lojaHeadline: ['Encontre oportunidades e venda mais.','Discover opportunities and sell more.','Encuentra oportunidades y vende más.','Trouvez des opportunités et vendez plus.','Entdecke Chancen und verkaufe mehr.','Scopri opportunità e vendi di più.'],
  proAudience: ['Mentores, criadores e afiliados profissionais','Mentors, creators and professional affiliates','Mentores, creadores y afiliados profesionales','Mentors, créateurs et affiliés professionnels','Mentoren, Creator und professionelle Affiliates','Mentori, creator e affiliati professionisti'],
  proHeadline: ['Venda, conecte pessoas e lidere sua comunidade.','Sell, connect people and lead your community.','Vende, conecta personas y lidera tu comunidad.','Vendez, créez des liens et animez votre communauté.','Verkaufe, vernetze Menschen und leite deine Community.','Vendi, connetti le persone e guida la tua community.'],
  lojaGoal: ['Quero encontrar ofertas e vender produtos','I want to discover offers and sell products','Quiero encontrar ofertas y vender productos','Je veux trouver des offres et vendre des produits','Ich möchte Angebote entdecken und Produkte verkaufen','Voglio trovare offerte e vendere prodotti'],
  lojaSummary: ['Tudo do Agenda + catálogos, garimpo e links de afiliado','All Agenda features + catalogs, smart discovery and affiliate links','Todo Agenda + catálogos, búsqueda inteligente y enlaces de afiliado','Tout Agenda + catalogues, recherche intelligente et liens affiliés','Alles aus Agenda + Kataloge, intelligente Suche und Affiliate-Links','Tutto Agenda + cataloghi, ricerca intelligente e link affiliati'],
  proGoal: ['Quero criar e liderar comunidades','I want to create and lead communities','Quiero crear y liderar comunidades','Je veux créer et animer des communautés','Ich möchte Communitys erstellen und leiten','Voglio creare e guidare community'],
  proSummary: ['Tudo do Loja + comunidades próprias, gestão de membros e curadoria','All Store features + your own communities, member management and curation','Todo Tienda + comunidades propias, gestión de miembros y selección de ofertas','Tout Boutique + communautés propres, gestion des membres et sélection d’offres','Alles aus Shop + eigene Communitys, Mitgliederverwaltung und Angebotsauswahl','Tutto Negozio + community proprie, gestione dei membri e selezione delle offerte'],
  lojaCTA: ['Quero vender mais','I want to sell more','Quiero vender más','Je veux vendre plus','Ich möchte mehr verkaufen','Voglio vendere di più'],
  proCTA: ['Quero ser Pro','I want to go Pro','Quiero ser Pro','Je veux passer Pro','Ich möchte Pro werden','Voglio diventare Pro'],
  catalogs: ['Catálogos ilimitados e links de venda','Unlimited catalogs and sales links','Catálogos ilimitados y enlaces de venta','Catalogues illimités et liens de vente','Unbegrenzte Kataloge und Verkaufslinks','Cataloghi illimitati e link di vendita'],
  catalogMessaging: ['WhatsApp no catálogo e mensagem automática por item','WhatsApp in catalogs and automatic messages per item','WhatsApp en catálogos y mensajes automáticos por artículo','WhatsApp dans les catalogues et messages automatiques par article','WhatsApp in Katalogen und automatische Nachrichten pro Artikel','WhatsApp nei cataloghi e messaggi automatici per articolo'],
  bank: ['Banco compartilhado de produtos','Shared product library','Banco compartido de productos','Bibliothèque de produits partagée','Gemeinsame Produktbibliothek','Libreria di prodotti condivisa'],
  smart: ['Garimpo Inteligente de ofertas','Smart offer discovery','Búsqueda inteligente de ofertas','Recherche intelligente d’offres','Intelligente Angebotssuche','Ricerca intelligente di offerte'],
  affiliate: ['Links de afiliado Shopee e Mercado Livre (Brasil)','Shopee and Mercado Livre affiliate links (Brazil)','Enlaces de afiliado de Shopee y Mercado Livre (Brasil)','Liens affiliés Shopee et Mercado Livre (Brésil)','Affiliate-Links für Shopee und Mercado Livre (Brasilien)','Link affiliati Shopee e Mercado Livre (Brasile)'],
  templates: ['Modelos prontos de ofertas para divulgação','Ready-to-share offer templates','Modelos de ofertas listos para compartir','Modèles d’offres prêts à partager','Fertige Angebotsvorlagen zum Teilen','Modelli di offerte pronti da condividere'],
  favorites: ['Favoritos e pastas de produtos','Product favorites and folders','Favoritos y carpetas de productos','Favoris et dossiers de produits','Produktfavoriten und Ordner','Preferiti e cartelle di prodotti'],
  indicators: ['Indicadores de produtos e comissões anunciadas, quando disponíveis','Product insights and advertised commissions, when available','Indicadores de productos y comisiones anunciadas, cuando estén disponibles','Indicateurs produits et commissions annoncées, selon disponibilité','Produktkennzahlen und angegebene Provisionen, sofern verfügbar','Indicatori prodotto e commissioni dichiarate, se disponibili'],
  communities: ['Participação em comunidades de planos pagos','Access to communities for eligible paid plans','Participación en comunidades de planes de pago','Accès aux communautés des offres payantes éligibles','Teilnahme an Communitys berechtigter kostenpflichtiger Tarife','Partecipazione alle community dei piani a pagamento idonei'],
  imageCover: ['Capa personalizada com imagem','Custom image cover','Portada personalizada con imagen','Couverture personnalisée avec image','Individuelles Titelbild','Copertina personalizzata con immagine'],
  videoCover: ['Capa e topo mobile com vídeo','Video cover and mobile header','Portada y cabecera móvil con vídeo','Couverture et en-tête mobile en vidéo','Video-Titelbild und mobiler Kopfbereich mit Video','Copertina e intestazione mobile con video'],
  communityCreate: ['Criação de comunidades próprias','Create your own communities','Creación de comunidades propias','Créez vos propres communautés','Eigene Communitys erstellen','Creazione di community proprie'],
  communityPrivate: ['Comunidades privadas e convites','Private communities and invitations','Comunidades privadas e invitaciones','Communautés privées et invitations','Private Communitys und Einladungen','Community private e inviti'],
  communityMembers: ['Gestão e moderação de membros','Member management and moderation','Gestión y moderación de miembros','Gestion et modération des membres','Mitgliederverwaltung und Moderation','Gestione e moderazione dei membri'],
  communityShare: ['Compartilhamento de produtos com membros','Share products with members','Compartir productos con miembros','Partage de produits avec les membres','Produkte mit Mitgliedern teilen','Condivisione di prodotti con i membri'],
  communityLibrary: ['Biblioteca de conteúdos e materiais','Content and resource library','Biblioteca de contenidos y materiales','Bibliothèque de contenus et ressources','Bibliothek für Inhalte und Materialien','Libreria di contenuti e materiali'],
  communityCurated: ['Curadoria de oportunidades para sua audiência','Curate opportunities for your audience','Selección de oportunidades para tu audiencia','Sélection d’opportunités pour votre audience','Chancen für deine Zielgruppe kuratieren','Selezione di opportunità per il tuo pubblico'],
  communityNews: ['Avisos e novidades para a comunidade','Community announcements and updates','Avisos y novedades para la comunidad','Annonces et actualités de la communauté','Ankündigungen und Neuigkeiten für die Community','Avvisi e novità per la community'],
  integrations: ['Integrações de vendas externas','External sales integrations','Integraciones de ventas externas','Intégrations de ventes externes','Integrationen für externe Verkäufe','Integrazioni di vendite esterne'],
  ai: ['IA com ChatGPT e Claude','AI with ChatGPT and Claude','IA con ChatGPT y Claude','IA avec ChatGPT et Claude','KI mit ChatGPT und Claude','IA con ChatGPT e Claude'],
} as const satisfies Record<string,readonly [string,string,string,string,string,string]>

const languages: readonly Idioma[] = ['pt-BR','en-US','es-ES','fr-FR','de-DE','it-IT']
export type B133Key = keyof typeof rows
export const B133_LOJA = ['catalogs','catalogMessaging','bank','smart','affiliate','templates','favorites','indicators','integrations','ai','communities'] as const satisfies readonly B133Key[]
export const B133_PRO = ['videoCover','communityCreate','communityPrivate','communityMembers','communityShare','communityLibrary','communityCurated','communityNews'] as const satisfies readonly B133Key[]

export function b133Text(idioma: Idioma, key:B133Key):string {
  const i = languages.indexOf(idioma)
  return rows[key][i<0?0:i] ?? rows[key][0]
}

export function b133Translate(idioma:Idioma, text:string):string|undefined {
  const key=(Object.keys(rows) as B133Key[]).find(k=>rows[k][0]===text)
  return key ? b133Text(idioma,key) : undefined
}
