import {IDIOMAS,normalizarIdioma} from '../i18n-global/idiomas'
const labels={
  "queuePick": [
    "Preparar na fila",
    "Prepare in queue",
    "Preparar en cola",
    "Préparer dans la file",
    "In Liste vorbereiten",
    "Prepara in coda"
  ],
  "collective": [
    "Busca coletiva",
    "Collective search",
    "Búsqueda colectiva",
    "Recherche collective",
    "Gemeinsame Suche",
    "Ricerca collettiva"
  ],
  "collectiveOff": [
    "A busca coletiva será liberada quando houver fontes autorizadas. Suas bibliotecas privadas continuam protegidas.",
    "Collective search opens when sources are authorized. Private libraries remain protected.",
    "La búsqueda colectiva se habilitará con fuentes autorizadas. Las bibliotecas privadas siguen protegidas.",
    "La recherche collective sera ouverte avec des sources autorisées. Les bibliothèques privées restent protégées.",
    "Die gemeinsame Suche wird mit autorisierten Quellen freigegeben. Private Bibliotheken bleiben geschützt.",
    "La ricerca collettiva sarà attiva con fonti autorizzate. Le librerie private restano protette."
  ],
  "offersOff": [
    "A descoberta de ofertas públicas ainda não está habilitada neste ambiente.",
    "Public offer discovery is not enabled in this environment yet.",
    "La búsqueda de ofertas públicas aún no está habilitada en este entorno.",
    "La recherche d’offres publiques n’est pas encore activée ici.",
    "Die öffentliche Angebotssuche ist hier noch nicht aktiviert.",
    "La ricerca di offerte pubbliche non è ancora attiva in questo ambiente."
  ],
  "clubsOff": [
    "Os clubes públicos de ofertas ainda não estão habilitados. Conheça suas comunidades e os espaços disponíveis.",
    "Public offer clubs are not enabled yet. Explore your communities and available spaces.",
    "Los clubes públicos de ofertas aún no están habilitados. Explora tus comunidades y espacios disponibles.",
    "Les clubs d’offres publics ne sont pas encore activés. Découvrez vos communautés et les espaces disponibles.",
    "Öffentliche Angebotsclubs sind noch nicht aktiviert. Entdecke deine Communitys und verfügbaren Bereiche.",
    "I club di offerte pubblici non sono ancora attivi. Esplora le tue comunità e gli spazi disponibili."
  ],
  "communities": [
    "Comunidades",
    "Communities",
    "Comunidades",
    "Communautés",
    "Communitys",
    "Comunità"
  ],
  "profileSearch": [
    "Meu perfil na busca",
    "My profile in search",
    "Mi perfil en la búsqueda",
    "Mon profil dans la recherche",
    "Mein Profil in der Suche",
    "Il mio profilo nella ricerca"
  ],
  "communityIntro": [
    "Aprenda, compartilhe e encontre oportunidades em comunidades abertas ou por convite.",
    "Learn, share and find opportunities in open or invitation-only communities.",
    "Aprende, comparte y encuentra oportunidades en comunidades abiertas o por invitación.",
    "Apprenez, partagez et trouvez des opportunités dans des communautés ouvertes ou sur invitation.",
    "Lerne, teile und finde Chancen in offenen oder einladungsbasierten Communitys.",
    "Impara, condividi e trova opportunità in comunità aperte o su invito."
  ],
  "studioSwitch": [
    "Para trocar uma capa de vídeo por imagem, salve também as alterações de aparência.",
    "To switch a video cover to an image, also save appearance changes.",
    "Para cambiar una portada de vídeo por imagen, guarda también los cambios de apariencia.",
    "Pour remplacer une couverture vidéo par une image, enregistrez aussi les modifications d’apparence.",
    "Um ein Video-Titelbild durch ein Bild zu ersetzen, speichere auch die Designänderungen.",
    "Per sostituire una copertina video con un’immagine, salva anche le modifiche all’aspetto."
  ]
} as const
export const refineText=(locale:unknown,k:keyof typeof labels)=>labels[k][IDIOMAS.indexOf(normalizarIdioma(locale))]
