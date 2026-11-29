import type { Idioma } from './idiomas'
const textos: Record<string, string[]> = {
  "Início": [
    "Home",
    "Inicio",
    "Accueil",
    "Start",
    "Home"
  ],
  "Minha MiniPage": [
    "My MiniPage",
    "Mi MiniPage",
    "Ma MiniPage",
    "Meine MiniPage",
    "La mia MiniPage"
  ],
  "Meu cartão": [
    "My card",
    "Mi tarjeta",
    "Ma carte",
    "Meine Karte",
    "Il mio biglietto"
  ],
  "Desempenho": [
    "Analytics",
    "Rendimiento",
    "Statistiques",
    "Statistiken",
    "Statistiche"
  ],
  "Integrações": [
    "Integrations",
    "Integraciones",
    "Intégrations",
    "Integrationen",
    "Integrazioni"
  ],
  "Vendas externas": [
    "External sales",
    "Ventas externas",
    "Ventes externes",
    "Externe Verkäufe",
    "Vendite esterne"
  ],
  "Integrações com IA": [
    "AI integrations",
    "Integraciones con IA",
    "Intégrations IA",
    "KI-Integrationen",
    "Integrazioni IA"
  ],
  "GESTÃO": [
    "MANAGEMENT",
    "GESTIÓN",
    "GESTION",
    "VERWALTUNG",
    "GESTIONE"
  ],
  "MINHA MINIPAGE": [
    "MY MINIPAGE",
    "MI MINIPAGE",
    "MA MINIPAGE",
    "MEINE MINIPAGE",
    "LA MIA MINIPAGE"
  ],
  "CONTA": [
    "ACCOUNT",
    "CUENTA",
    "COMPTE",
    "KONTO",
    "ACCOUNT"
  ],
  "Agenda": [
    "Appointments",
    "Agenda",
    "Agenda",
    "Termine",
    "Agenda"
  ],
  "Financeiro": [
    "Finances",
    "Finanzas",
    "Finances",
    "Finanzen",
    "Finanze"
  ],
  "Serviços": [
    "Services",
    "Servicios",
    "Services",
    "Leistungen",
    "Servizi"
  ],
  "Profissionais": [
    "Staff",
    "Profesionales",
    "Équipe",
    "Team",
    "Professionisti"
  ],
  "Parceiros": [
    "Partners",
    "Socios",
    "Partenaires",
    "Partner",
    "Partner"
  ],
  "Suporte": [
    "Support",
    "Soporte",
    "Assistance",
    "Support",
    "Assistenza"
  ],
  "Meu plano": [
    "My plan",
    "Mi plan",
    "Mon offre",
    "Mein Tarif",
    "Il mio piano"
  ],
  "Conta e acesso": [
    "Account and access",
    "Cuenta y acceso",
    "Compte et accès",
    "Konto und Zugang",
    "Account e accesso"
  ],
  "Minha agenda": [
    "My schedule",
    "Mi agenda",
    "Mon agenda",
    "Meine Termine",
    "La mia agenda"
  ],
  "Meu desempenho": [
    "My performance",
    "Mi rendimiento",
    "Mes statistiques",
    "Meine Leistung",
    "Le mie statistiche"
  ],
  "Alterar senha": [
    "Change password",
    "Cambiar contraseña",
    "Modifier le mot de passe",
    "Passwort ändern",
    "Cambia password"
  ],
  "AFILIADOS": [
    "AFFILIATES",
    "AFILIADOS",
    "AFFILIÉS",
    "AFFILIATES",
    "AFFILIATI"
  ],
  "Meu painel de afiliado": [
    "My affiliate dashboard",
    "Mi panel de afiliado",
    "Mon espace affilié",
    "Mein Affiliate-Dashboard",
    "Il mio pannello affiliato"
  ],
  "Sair": [
    "Sign out",
    "Salir",
    "Se déconnecter",
    "Abmelden",
    "Esci"
  ],
  "Carregando...": [
    "Loading...",
    "Cargando...",
    "Chargement...",
    "Lädt...",
    "Caricamento..."
  ],
  "Meu perfil": [
    "My profile",
    "Mi perfil",
    "Mon profil",
    "Mein Profil",
    "Il mio profilo"
  ],
  "Aparência": [
    "Appearance",
    "Apariencia",
    "Apparence",
    "Design",
    "Aspetto"
  ],
  "Links": [
    "Links",
    "Enlaces",
    "Liens",
    "Links",
    "Link"
  ],
  "Destaques": [
    "Highlights",
    "Destacados",
    "À la une",
    "Highlights",
    "In evidenza"
  ],
  "Álbuns e fotos": [
    "Albums and photos",
    "Álbumes y fotos",
    "Albums et photos",
    "Alben und Fotos",
    "Album e foto"
  ],
  "Vídeos": [
    "Videos",
    "Vídeos",
    "Vidéos",
    "Videos",
    "Video"
  ],
  "Catálogo": [
    "Catalog",
    "Catálogo",
    "Catalogue",
    "Katalog",
    "Catalogo"
  ],
  "Spotify": [
    "Spotify",
    "Spotify",
    "Spotify",
    "Spotify",
    "Spotify"
  ],
  "Personalizar": [
    "Customize",
    "Personalizar",
    "Personnaliser",
    "Anpassen",
    "Personalizza"
  ],
  "Edite o conteúdo e a aparência da sua página.": [
    "Edit your page content and appearance.",
    "Edita el contenido y la apariencia de tu página.",
    "Modifiez le contenu et l’apparence de votre page.",
    "Bearbeite Inhalte und Design deiner Seite.",
    "Modifica il contenuto e l’aspetto della tua pagina."
  ],
  "Sua presença digital, em um só lugar.": [
    "Your digital presence, all in one place.",
    "Tu presencia digital, en un solo lugar.",
    "Votre présence numérique, au même endroit.",
    "Deine digitale Präsenz an einem Ort.",
    "La tua presenza digitale, in un unico posto."
  ],
  "Seu endereço": [
    "Your address",
    "Tu dirección",
    "Votre adresse",
    "Deine Adresse",
    "Il tuo indirizzo"
  ],
  "Copiar link": [
    "Copy link",
    "Copiar enlace",
    "Copier le lien",
    "Link kopieren",
    "Copia link"
  ],
  "Link copiado!": [
    "Link copied!",
    "¡Enlace copiado!",
    "Lien copié !",
    "Link kopiert!",
    "Link copiato!"
  ],
  "Não foi possível copiar. Selecione o endereço e copie manualmente.": [
    "Could not copy. Select the address and copy it manually.",
    "No se pudo copiar. Selecciona la dirección y cópiala manualmente.",
    "Impossible de copier. Sélectionnez l’adresse et copiez-la manuellement.",
    "Kopieren nicht möglich. Wähle die Adresse aus und kopiere sie manuell.",
    "Impossibile copiare. Seleziona l’indirizzo e copialo manualmente."
  ],
  "Compartilhar": [
    "Share",
    "Compartir",
    "Partager",
    "Teilen",
    "Condividi"
  ],
  "QR Code": [
    "QR code",
    "Código QR",
    "Code QR",
    "QR-Code",
    "Codice QR"
  ],
  "Ver página": [
    "View page",
    "Ver página",
    "Voir la page",
    "Seite ansehen",
    "Vedi pagina"
  ],
  "Editar MiniPage": [
    "Edit MiniPage",
    "Editar MiniPage",
    "Modifier MiniPage",
    "MiniPage bearbeiten",
    "Modifica MiniPage"
  ],
  "Prévia da página": [
    "Page preview",
    "Vista previa",
    "Aperçu de la page",
    "Seitenvorschau",
    "Anteprima pagina"
  ],
  "Atualizar prévia": [
    "Refresh preview",
    "Actualizar vista previa",
    "Actualiser l’aperçu",
    "Vorschau aktualisieren",
    "Aggiorna anteprima"
  ],
  "Página pública": [
    "Public page",
    "Página pública",
    "Page publique",
    "Öffentliche Seite",
    "Pagina pubblica"
  ],
  "Abra a página para conferir todos os detalhes.": [
    "Open the page to see all details.",
    "Abre la página para ver todos los detalles.",
    "Ouvrez la page pour voir tous les détails.",
    "Öffne die Seite, um alle Details zu sehen.",
    "Apri la pagina per vedere tutti i dettagli."
  ],
  "Crie sua MiniPage": [
    "Create your MiniPage",
    "Crea tu MiniPage",
    "Créez votre MiniPage",
    "Erstelle deine MiniPage",
    "Crea la tua MiniPage"
  ],
  "Sua página ainda não tem um endereço.": [
    "Your page does not have an address yet.",
    "Tu página aún no tiene una dirección.",
    "Votre page n’a pas encore d’adresse.",
    "Deine Seite hat noch keine Adresse.",
    "La tua pagina non ha ancora un indirizzo."
  ],
  "Menu": [
    "Menu",
    "Menú",
    "Menu",
    "Menü",
    "Menu"
  ],
  "Editar": [
    "Edit",
    "Editar",
    "Modifier",
    "Bearbeiten",
    "Modifica"
  ],
  "Fechar": [
    "Close",
    "Cerrar",
    "Fermer",
    "Schließen",
    "Chiudi"
  ],
  "Conta": [
    "Account",
    "Cuenta",
    "Compte",
    "Konto",
    "Account"
  ],
  "Seu negócio": [
    "Your business",
    "Tu negocio",
    "Votre activité",
    "Dein Unternehmen",
    "La tua attività"
  ],
  "Plano atual": [
    "Current plan",
    "Plan actual",
    "Offre actuelle",
    "Aktueller Tarif",
    "Piano attuale"
  ],
  "Recursos do plano": [
    "Plan features",
    "Funciones del plan",
    "Fonctions de l’offre",
    "Tariffunktionen",
    "Funzioni del piano"
  ],
  "Disponível em outros planos": [
    "Available on other plans",
    "Disponible en otros planes",
    "Disponible avec d’autres offres",
    "In anderen Tarifen verfügbar",
    "Disponibile in altri piani"
  ],
  "Escaneie para abrir sua MiniPage.": [
    "Scan to open your MiniPage.",
    "Escanea para abrir tu MiniPage.",
    "Scannez pour ouvrir votre MiniPage.",
    "Scanne den Code, um deine MiniPage zu öffnen.",
    "Scansiona per aprire la tua MiniPage."
  ],
  "Abrir cartão digital": [
    "Open digital card",
    "Abrir tarjeta digital",
    "Ouvrir la carte numérique",
    "Digitale Karte öffnen",
    "Apri il biglietto digitale"
  ],
  "Não foi possível carregar o QR Code.": [
    "Could not load the QR code.",
    "No se pudo cargar el código QR.",
    "Impossible de charger le code QR.",
    "QR-Code konnte nicht geladen werden.",
    "Impossibile caricare il codice QR."
  ],
  "Não foi possível carregar sua MiniPage.": [
    "Could not load your MiniPage.",
    "No se pudo cargar tu MiniPage.",
    "Impossible de charger votre MiniPage.",
    "Deine MiniPage konnte nicht geladen werden.",
    "Impossibile caricare la tua MiniPage."
  ],
  "Tentar novamente": [
    "Try again",
    "Volver a intentar",
    "Réessayer",
    "Erneut versuchen",
    "Riprova"
  ],
  "Fotos e vídeos selecionados foram processados. Confira sua MiniPage.": [
    "Selected photos and videos have been processed. Check your MiniPage.",
    "Se procesaron las fotos y los vídeos seleccionados. Revisa tu MiniPage.",
    "Les photos et vidéos sélectionnées ont été traitées. Consultez votre MiniPage.",
    "Ausgewählte Fotos und Videos wurden verarbeitet. Prüfe deine MiniPage.",
    "Le foto e i video selezionati sono stati elaborati. Controlla la tua MiniPage."
  ],
  "Não foi possível concluir a verificação das mídias importadas. Recarregue o painel para tentar novamente. Seu plano e seus conteúdos existentes foram preservados.": [
    "Could not finish checking imported media. Reload the dashboard to retry. Your plan and existing content were preserved.",
    "No se pudo verificar el contenido importado. Recarga el panel para reintentar. Se conservaron tu plan y tu contenido.",
    "Impossible de vérifier les médias importés. Rechargez le tableau de bord. Votre offre et votre contenu ont été conservés.",
    "Importierte Medien konnten nicht überprüft werden. Lade das Dashboard neu. Tarif und Inhalte bleiben erhalten.",
    "Impossibile verificare i media importati. Ricarica il pannello. Il piano e i contenuti esistenti sono stati conservati."
  ],
  "Identidade e conteúdo": [
    "Identity and content",
    "Identidad y contenido",
    "Identité et contenu",
    "Identität und Inhalte",
    "Identità e contenuti"
  ],
  "Minha conta": [
    "My account",
    "Mi cuenta",
    "Mon compte",
    "Mein Konto",
    "Il mio account"
  ],
  "Gerenciar plano": [
    "Manage plan",
    "Gestionar plan",
    "Gérer l’offre",
    "Tarif verwalten",
    "Gestisci piano"
  ],
  "Abrir menu": [
    "Open menu",
    "Abrir menú",
    "Ouvrir le menu",
    "Menü öffnen",
    "Apri menu"
  ]
}
const ordem = ['en-US','es-ES','fr-FR','de-DE','it-IT']
export function inicioTexto(idioma: Idioma, texto: string) { return textos[texto]?.[ordem.indexOf(idioma)] ?? texto }
