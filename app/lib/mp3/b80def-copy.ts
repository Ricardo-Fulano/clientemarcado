import {IDIOMAS,normalizarIdioma} from '../i18n-global/idiomas'
const labels={
 "folders": [
  "Pastas",
  "Folders",
  "Carpetas",
  "Dossiers",
  "Ordner",
  "Cartelle"
 ],
 "type": [
  "Tipo de material",
  "Material type",
  "Tipo de material",
  "Type de contenu",
  "Materialtyp",
  "Tipo di materiale"
 ],
 "general": [
  "Material",
  "Resource",
  "Material",
  "Ressource",
  "Material",
  "Materiale"
 ],
 "prompt": [
  "Prompt",
  "Prompt",
  "Prompt",
  "Prompt",
  "Prompt",
  "Prompt"
 ],
 "caption": [
  "Legenda",
  "Caption",
  "Texto",
  "Légende",
  "Begleittext",
  "Didascalia"
 ],
 "banner": [
  "Banner",
  "Banner",
  "Banner",
  "Bannière",
  "Banner",
  "Banner"
 ],
 "video": [
  "Vídeo / aula",
  "Video / lesson",
  "Vídeo / clase",
  "Vidéo / cours",
  "Video / Lektion",
  "Video / lezione"
 ],
 "document": [
  "Documento / imagem",
  "Document / image",
  "Documento / imagen",
  "Document / image",
  "Dokument / Bild",
  "Documento / immagine"
 ],
 "product": [
  "Produto",
  "Product",
  "Producto",
  "Produit",
  "Produkt",
  "Prodotto"
 ],
 "reuse": [
  "Autorizo os membros a copiar e reutilizar este texto.",
  "Allow members to copy and reuse this text.",
  "Autorizo a los miembros a copiar y reutilizar este texto.",
  "Autoriser les membres à copier et réutiliser ce texte.",
  "Mitgliedern das Kopieren und Wiederverwenden erlauben.",
  "Autorizzo i membri a copiare e riutilizzare questo testo."
 ],
 "copy": [
  "Copiar conteúdo",
  "Copy content",
  "Copiar contenido",
  "Copier le contenu",
  "Inhalt kopieren",
  "Copia contenuto"
 ],
 "copyKit": [
  "Copiar textos do kit",
  "Copy kit texts",
  "Copiar textos del kit",
  "Copier les textes du kit",
  "Kit-Texte kopieren",
  "Copia testi del kit"
 ],
 "copied": [
  "Copiado",
  "Copied",
  "Copiado",
  "Copié",
  "Kopiert",
  "Copiato"
 ],
 "error": [
  "Não foi possível concluir.",
  "Could not complete.",
  "No se pudo completar.",
  "Impossible de terminer.",
  "Vorgang fehlgeschlagen.",
  "Impossibile completare."
 ],
 "own": [
  "Divulgar com meu link",
  "Promote with my link",
  "Difundir con mi enlace",
  "Partager avec mon lien",
  "Mit meinem Link bewerben",
  "Promuovi con il mio link"
 ],
 "openProduct": [
  "Abrir produto no marketplace",
  "Open product on marketplace",
  "Abrir producto en el marketplace",
  "Ouvrir le produit sur la marketplace",
  "Produkt im Marktplatz öffnen",
  "Apri prodotto sul marketplace"
 ],
 "paste": [
  "Cole seu próprio link comissionado do mesmo produto",
  "Paste your own affiliate link for the same product",
  "Pega tu propio enlace de afiliado del mismo producto",
  "Collez votre propre lien affilié du même produit",
  "Eigenen Affiliate-Link desselben Produkts einfügen",
  "Incolla il tuo link affiliato dello stesso prodotto"
 ],
 "confirm": [
  "Confirmo que este é meu link de afiliado.",
  "I confirm this is my affiliate link.",
  "Confirmo que este es mi enlace de afiliado.",
  "Je confirme que ce lien affilié est le mien.",
  "Ich bestätige, dass dies mein Affiliate-Link ist.",
  "Confermo che questo è il mio link affiliato."
 ],
 "mismatch": [
  "Use um link direto compatível do mesmo produto.",
  "Use a compatible direct link for the same product.",
  "Usa un enlace directo compatible del mismo producto.",
  "Utilisez un lien direct compatible du même produit.",
  "Kompatiblen Direktlink desselben Produkts verwenden.",
  "Usa un link diretto compatibile dello stesso prodotto."
 ],
 "import": [
  "Continuar em Oportunidades",
  "Continue in Opportunities",
  "Continuar en Oportunidades",
  "Continuer dans Opportunités",
  "Unter Chancen fortfahren",
  "Continua in Opportunità"
 ],
 "club": [
  "Clube de ofertas",
  "Deals club",
  "Club de ofertas",
  "Club de bons plans",
  "Angebotsclub",
  "Club delle offerte"
 ],
 "clubs": [
  "Clubes de ofertas",
  "Deals clubs",
  "Clubes de ofertas",
  "Clubs de bons plans",
  "Angebotsclubs",
  "Club delle offerte"
 ],
 "enable": [
  "Ativar clube público",
  "Enable public club",
  "Activar club público",
  "Activer le club public",
  "Öffentlichen Club aktivieren",
  "Attiva club pubblico"
 ],
 "disable": [
  "Desativar clube público",
  "Disable public club",
  "Desactivar club público",
  "Désactiver le club public",
  "Öffentlichen Club deaktivieren",
  "Disattiva club pubblico"
 ],
 "share": [
  "Abrir clube público",
  "Open public club",
  "Abrir club público",
  "Ouvrir le club public",
  "Öffentlichen Club öffnen",
  "Apri club pubblico"
 ],
 "publish": [
  "Publicar oferta no clube (use o link já autorizado em Oportunidades).",
  "Publish offer in club (use your link already authorized in Opportunities).",
  "Publicar oferta en el club (usa tu enlace autorizado en Oportunidades).",
  "Publier une offre dans le club (utilisez votre lien autorisé dans Opportunités).",
  "Angebot im Club veröffentlichen (unter Chancen autorisierten Link verwenden).",
  "Pubblica offerta nel club (usa il tuo link autorizzato in Opportunità)."
 ],
 "publicNotice": [
  "Somente ofertas autorizadas aparecem para visitantes. A desativação revoga a divulgação.",
  "Only authorized offers appear to visitors. Disabling revokes publication.",
  "Solo las ofertas autorizadas aparecen a visitantes. Desactivar revoca la publicación.",
  "Seules les offres autorisées sont visibles. La désactivation révoque la publication.",
  "Nur autorisierte Angebote sind sichtbar. Deaktivieren widerruft die Veröffentlichung.",
  "Solo le offerte autorizzate sono visibili. La disattivazione revoca la pubblicazione."
 ],
 "browse": [
  "Conheça ofertas organizadas por criadores.",
  "Discover offers organized by creators.",
  "Descubre ofertas organizadas por creadores.",
  "Découvrez les offres organisées par les créateurs.",
  "Entdecke Angebote von Creatorn.",
  "Scopri offerte organizzate dai creator."
 ],
 "offer": [
  "Ver oferta",
  "View offer",
  "Ver oferta",
  "Voir l’offre",
  "Angebot ansehen",
  "Vedi offerta"
 ],
 "disclosure": [
  "Link de afiliado. Confira preço e estoque no marketplace.",
  "Affiliate link. Check price and stock on the marketplace.",
  "Enlace de afiliado. Consulta precio y stock en el marketplace.",
  "Lien affilié. Vérifiez prix et stock sur la marketplace.",
  "Affiliate-Link. Preis und Bestand im Marktplatz prüfen.",
  "Link affiliato. Verifica prezzo e disponibilità sul marketplace."
 ],
 "more": [
  "Mais resultados",
  "More results",
  "Más resultados",
  "Plus de résultats",
  "Weitere Ergebnisse",
  "Altri risultati"
 ],
 "empty": [
  "Nenhum resultado disponível.",
  "No results available.",
  "No hay resultados disponibles.",
  "Aucun résultat disponible.",
  "Keine Ergebnisse verfügbar.",
  "Nessun risultato disponibile."
 ],
 "loading": [
  "Carregando…",
  "Loading…",
  "Cargando…",
  "Chargement…",
  "Lädt…",
  "Caricamento…"
 ],
 "back": [
  "Todos os clubes",
  "All clubs",
  "Todos los clubes",
  "Tous les clubs",
  "Alle Clubs",
  "Tutti i club"
 ],
 "join": [
  "Participar na MiniPage",
  "Join on MiniPage",
  "Participar en MiniPage",
  "Participer sur MiniPage",
  "Auf MiniPage beitreten",
  "Partecipa su MiniPage"
 ],
 "link": [
  "Link HTTPS (opcional para textos)",
  "HTTPS link (optional for text)",
  "Enlace HTTPS (opcional para textos)",
  "Lien HTTPS (facultatif pour les textes)",
  "HTTPS-Link (optional für Texte)",
  "Link HTTPS (opzionale per testi)"
 ],
 "publicConsent": [
  "O nome e a descrição da comunidade e as ofertas autorizadas poderão ser vistos sem login.",
  "The community name, description and authorized offers may be viewed without signing in.",
  "El nombre, descripción y ofertas autorizadas serán visibles sin iniciar sesión.",
  "Le nom, la description et les offres autorisées seront visibles sans connexion.",
  "Name, Beschreibung und autorisierte Angebote sind ohne Anmeldung sichtbar.",
  "Nome, descrizione e offerte autorizzate saranno visibili senza accesso."
 ]
} as const
export const readyText=(locale:unknown,key:keyof typeof labels)=>labels[key][IDIOMAS.indexOf(normalizarIdioma(locale))]
