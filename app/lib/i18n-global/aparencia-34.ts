import type { Idioma } from "./idiomas"
const textos = {
  "Capa / Desktop · 16:9": ["Desktop cover · 16:9", "Portada de escritorio · 16:9", "Couverture ordinateur · 16:9", "Desktop-Titelbild · 16:9", "Copertina desktop · 16:9"],
  "Capa / Mobile · 4:5": ["Mobile cover · 4:5", "Portada móvil · 4:5", "Couverture mobile · 4:5", "Mobiles Titelbild · 4:5", "Copertina mobile · 4:5"],
  "Capa do celular · 4:5": ["Mobile cover · 4:5", "Portada del móvil · 4:5", "Couverture mobile · 4:5", "Titelbild fürs Handy · 4:5", "Copertina per cellulare · 4:5"],
  "Opcional. Sem capa exclusiva para celular, será usada a capa Desktop.": ["Optional. Without a dedicated mobile cover, the desktop cover is used.", "Opcional. Si no hay una portada exclusiva para móvil, se usa la de escritorio.", "Facultatif. Sans couverture mobile dédiée, la couverture ordinateur est utilisée.", "Optional. Ohne eigenes mobiles Titelbild wird das Desktop-Titelbild verwendet.", "Facoltativo. Senza una copertina mobile dedicata, viene usata quella desktop."],
  "Para aplicar a capa Mobile, clique em Salvar alterações.": ["To apply your mobile cover, click Save changes.", "Para aplicar la portada móvil, pulsa Guardar cambios.", "Pour appliquer la couverture mobile, cliquez sur Enregistrer.", "Um das mobile Titelbild zu übernehmen, klicke auf Änderungen speichern.", "Per applicare la copertina mobile, fai clic su Salva modifiche."],
  "Foto de perfil e imagem da capa Desktop são salvas no envio. Para as demais mudanças, clique em Salvar alterações.": ["Your profile photo and desktop cover image are saved on upload. For other changes, click Save changes.", "La foto de perfil y la imagen de portada de escritorio se guardan al subirlas. Para otros cambios, pulsa Guardar cambios.", "La photo de profil et l’image de couverture ordinateur sont enregistrées lors de l’importation. Pour les autres modifications, cliquez sur Enregistrer.", "Profilfoto und Desktop-Titelbild werden beim Hochladen gespeichert. Für andere Änderungen klicke auf Änderungen speichern.", "La foto del profilo e l’immagine di copertina desktop vengono salvate al caricamento. Per le altre modifiche, fai clic su Salva modifiche."],
  "Vídeo exclusivo do MiniPage Pro.": ["Video is exclusive to MiniPage Pro.", "Vídeo exclusivo de MiniPage Pro.", "Vidéo réservée à MiniPage Pro.", "Video exklusiv für MiniPage Pro.", "Video esclusivo di MiniPage Pro."],
  "Seu vídeo atual será mantido. Para trocar por outro, use o MiniPage Pro.": ["Your current video will be kept. To replace it with another, use MiniPage Pro.", "Se conservará tu vídeo actual. Para sustituirlo por otro, usa MiniPage Pro.", "Votre vidéo actuelle est conservée. Pour la remplacer, utilisez MiniPage Pro.", "Dein aktuelles Video bleibt erhalten. Zum Ersetzen nutze MiniPage Pro.", "Il video attuale viene mantenuto. Per sostituirlo, usa MiniPage Pro."],
  "Não foi possível confirmar o acesso ao vídeo de capa.": ["Could not verify access to video covers.", "No se pudo confirmar el acceso a la portada de vídeo.", "Impossible de vérifier l’accès à la couverture vidéo.", "Der Zugriff auf Video-Titelbilder konnte nicht geprüft werden.", "Impossibile verificare l’accesso alla copertina video."],
  "MP4 · até 15 s · envio até 25 MB · otimizado": ["MP4 · up to 15 s · upload up to 25 MB · optimized", "MP4 · hasta 15 s · carga hasta 25 MB · optimizado", "MP4 · 15 s max. · envoi 25 Mo max. · optimisé", "MP4 · bis 15 s · Upload bis 25 MB · optimiert", "MP4 · fino a 15 s · invio fino a 25 MB · ottimizzato"],
  "Use um MP4 de até 15 segundos e 25 MB.": ["Use an MP4 of up to 15 seconds and 25 MB.", "Usa un MP4 de hasta 15 segundos y 25 MB.", "Utilisez un MP4 de 15 secondes et 25 Mo maximum.", "Nutze ein MP4 mit bis zu 15 Sekunden und 25 MB.", "Usa un MP4 fino a 15 secondi e 25 MB."],
  "O vídeo otimizado excede 3 MB. Escolha um vídeo mais curto ou menor.": ["The optimized video exceeds 3 MB. Choose a shorter or smaller video.", "El vídeo optimizado supera 3 MB. Elige un vídeo más corto o pequeño.", "La vidéo optimisée dépasse 3 Mo. Choisissez une vidéo plus courte ou plus légère.", "Das optimierte Video überschreitet 3 MB. Wähle ein kürzeres oder kleineres Video.", "Il video ottimizzato supera 3 MB. Scegli un video più breve o leggero."],
  "Aparência": [
    "Appearance",
    "Apariencia",
    "Apparence",
    "Darstellung",
    "Aspetto"
  ],
  "Voltar ao editor": [
    "Back to editor",
    "Volver al editor",
    "Retour à l’éditeur",
    "Zurück zum Editor",
    "Torna all’editor"
  ],
  "Salvar alterações": [
    "Save changes",
    "Guardar cambios",
    "Enregistrer",
    "Änderungen speichern",
    "Salva modifiche"
  ],
  "Salvando…": [
    "Saving…",
    "Guardando…",
    "Enregistrement…",
    "Speichern…",
    "Salvataggio…"
  ],
  "Temas": [
    "Themes",
    "Temas",
    "Thèmes",
    "Designs",
    "Temi"
  ],
  "Identidade": [
    "Identity",
    "Identidad",
    "Identité",
    "Profilbild",
    "Identità"
  ],
  "Personalizar": [
    "Customize",
    "Personalizar",
    "Personnaliser",
    "Anpassen",
    "Personalizza"
  ],
  "Editar": [
    "Edit",
    "Editar",
    "Modifier",
    "Bearbeiten",
    "Modifica"
  ],
  "Visualizar": [
    "Preview",
    "Vista previa",
    "Aperçu",
    "Vorschau",
    "Anteprima"
  ],
  "Prévia da aparência": [
    "Appearance preview",
    "Vista previa de apariencia",
    "Aperçu de l’apparence",
    "Designvorschau",
    "Anteprima dell’aspetto"
  ],
  "Prévia ilustrativa da identidade e do tema; o conteúdo completo está na página pública.": [
    "Illustrative identity and theme preview; full content is on the public page.",
    "Vista previa ilustrativa de identidad y tema; el contenido completo está en la página pública.",
    "Aperçu indicatif de l’identité et du thème ; le contenu complet figure sur la page publique.",
    "Illustrative Vorschau von Profil und Design; alle Inhalte stehen auf der öffentlichen Seite.",
    "Anteprima illustrativa di identità e tema; il contenuto completo è nella pagina pubblica."
  ],
  "Ver página": [
    "View page",
    "Ver página",
    "Voir la page",
    "Seite ansehen",
    "Vedi pagina"
  ],
  "Escolha seu tema": [
    "Choose your theme",
    "Elige tu tema",
    "Choisissez votre thème",
    "Design auswählen",
    "Scegli il tuo tema"
  ],
  "Ativo": [
    "Active",
    "Activo",
    "Actif",
    "Aktiv",
    "Attivo"
  ],
  "Modelo": [
    "Theme",
    "Modelo",
    "Modèle",
    "Design",
    "Modello"
  ],
  "Bloqueado": [
    "Locked",
    "Bloqueado",
    "Verrouillé",
    "Gesperrt",
    "Bloccato"
  ],
  "Foto de perfil": [
    "Profile photo",
    "Foto de perfil",
    "Photo de profil",
    "Profilfoto",
    "Foto profilo"
  ],
  "Enviar foto": [
    "Upload photo",
    "Subir foto",
    "Importer une photo",
    "Foto hochladen",
    "Carica foto"
  ],
  "Remover": [
    "Remove",
    "Eliminar",
    "Supprimer",
    "Entfernen",
    "Rimuovi"
  ],
  "Capa": [
    "Cover",
    "Portada",
    "Couverture",
    "Titelbild",
    "Copertina"
  ],
  "Imagem": [
    "Image",
    "Imagen",
    "Image",
    "Bild",
    "Immagine"
  ],
  "Vídeo": [
    "Video",
    "Vídeo",
    "Vidéo",
    "Video",
    "Video"
  ],
  "Enviar imagem": [
    "Upload image",
    "Subir imagen",
    "Importer une image",
    "Bild hochladen",
    "Carica immagine"
  ],
  "Enviar vídeo MP4": [
    "Upload MP4 video",
    "Subir vídeo MP4",
    "Importer une vidéo MP4",
    "MP4-Video hochladen",
    "Carica video MP4"
  ],
  "Enviando…": [
    "Uploading…",
    "Subiendo…",
    "Importation…",
    "Hochladen…",
    "Caricamento…"
  ],
  "JPG, PNG ou WEBP · até 5 MB": [
    "JPG, PNG or WEBP · up to 5 MB",
    "JPG, PNG o WEBP · hasta 5 MB",
    "JPG, PNG ou WEBP · 5 Mo max.",
    "JPG, PNG oder WEBP · bis 5 MB",
    "JPG, PNG o WEBP · fino a 5 MB"
  ],
  "MP4 · até 25 MB · sem som": [
    "MP4 · up to 25 MB · muted",
    "MP4 · hasta 25 MB · sin sonido",
    "MP4 · 25 Mo max. · sans son",
    "MP4 · bis 25 MB · ohne Ton",
    "MP4 · fino a 25 MB · senza audio"
  ],
  "Banners prontos": [
    "Ready-made covers",
    "Portadas prediseñadas",
    "Bannières prédéfinies",
    "Banner-Vorlagen",
    "Banner predefiniti"
  ],
  "Importar Instagram": [
    "Import Instagram",
    "Importar Instagram",
    "Importer Instagram",
    "Instagram importieren",
    "Importa Instagram"
  ],
  "Importar pelo perfil": [
    "Import from profile",
    "Importar desde el perfil",
    "Importer depuis le profil",
    "Über das Profil importieren",
    "Importa dal profilo"
  ],
  "Recursos de capa disponíveis nos planos pagos.": [
    "Cover features are available on paid plans.",
    "Las funciones de portada están disponibles en planes de pago.",
    "Les fonctions de couverture sont réservées aux offres payantes.",
    "Titelbildfunktionen sind in kostenpflichtigen Tarifen verfügbar.",
    "Le funzioni di copertina sono disponibili nei piani a pagamento."
  ],
  "Ver planos": [
    "View plans",
    "Ver planes",
    "Voir les offres",
    "Tarife ansehen",
    "Vedi piani"
  ],
  "Enquadramento no celular": [
    "Mobile framing",
    "Encuadre móvil",
    "Cadrage mobile",
    "Mobiler Bildausschnitt",
    "Inquadratura mobile"
  ],
  "Posição": [
    "Position",
    "Posición",
    "Position",
    "Position",
    "Posizione"
  ],
  "Zoom": [
    "Zoom",
    "Zoom",
    "Zoom",
    "Zoom",
    "Zoom"
  ],
  "Padrão": [
    "Default",
    "Predeterminado",
    "Par défaut",
    "Standard",
    "Predefinito"
  ],
  "Centro": [
    "Center",
    "Centro",
    "Centre",
    "Mitte",
    "Centro"
  ],
  "Topo": [
    "Top",
    "Superior",
    "Haut",
    "Oben",
    "Alto"
  ],
  "Esquerda": [
    "Left",
    "Izquierda",
    "Gauche",
    "Links",
    "Sinistra"
  ],
  "Direita": [
    "Right",
    "Derecha",
    "Droite",
    "Rechts",
    "Destra"
  ],
  "Inferior": [
    "Bottom",
    "Inferior",
    "Bas",
    "Unten",
    "Basso"
  ],
  "Normal": [
    "Normal",
    "Normal",
    "Normal",
    "Normal",
    "Normale"
  ],
  "Médio": [
    "Medium",
    "Medio",
    "Moyen",
    "Mittel",
    "Medio"
  ],
  "Alto": [
    "High",
    "Alto",
    "Élevé",
    "Hoch",
    "Alto"
  ],
  "Topo exclusivo no celular": [
    "Dedicated mobile cover",
    "Portada exclusiva para móvil",
    "Couverture mobile dédiée",
    "Eigenes mobiles Titelbild",
    "Copertina dedicata al mobile"
  ],
  "Opcional · proporção 4:5": [
    "Optional · 4:5 ratio",
    "Opcional · proporción 4:5",
    "Facultatif · format 4:5",
    "Optional · Format 4:5",
    "Facoltativo · formato 4:5"
  ],
  "Layout da página": [
    "Page layout",
    "Diseño de página",
    "Mise en page",
    "Seitenlayout",
    "Layout della pagina"
  ],
  "Fundo imersivo": [
    "Immersive background",
    "Fondo inmersivo",
    "Fond immersif",
    "Immersiver Hintergrund",
    "Sfondo immersivo"
  ],
  "Requer vídeo de capa.": [
    "Requires a cover video.",
    "Requiere un vídeo de portada.",
    "Nécessite une vidéo de couverture.",
    "Erfordert ein Titelvideo.",
    "Richiede un video di copertina."
  ],
  "Destaque social": [
    "Social highlight",
    "Destacado social",
    "Mise en avant sociale",
    "Social-Highlight",
    "Evidenza social"
  ],
  "Ex.: 10 mil seguidores": [
    "E.g. 10K followers",
    "Ej.: 10 mil seguidores",
    "Ex. : 10 000 abonnés",
    "Z. B. 10.000 Follower",
    "Es.: 10 mila follower"
  ],
  "Configurações avançadas": [
    "Advanced settings",
    "Ajustes avanzados",
    "Paramètres avancés",
    "Erweiterte Einstellungen",
    "Impostazioni avanzate"
  ],
  "URL do vídeo": [
    "Video URL",
    "URL del vídeo",
    "URL de la vidéo",
    "Video-URL",
    "URL del video"
  ],
  "Agenda na página": [
    "Booking on page",
    "Reservas en la página",
    "Réservation sur la page",
    "Terminbuchung auf der Seite",
    "Prenotazioni sulla pagina"
  ],
  "Texto do botão de agendar": [
    "Booking button text",
    "Texto del botón de reserva",
    "Texte du bouton de réservation",
    "Text der Buchungsschaltfläche",
    "Testo del pulsante di prenotazione"
  ],
  "Agendar agora": [
    "Book now",
    "Reservar ahora",
    "Réserver",
    "Jetzt buchen",
    "Prenota ora"
  ],
  "Solicitar e-mail no catálogo": [
    "Request email in catalog",
    "Solicitar correo en el catálogo",
    "Demander l’e-mail dans le catalogue",
    "E-Mail im Katalog abfragen",
    "Richiedi e-mail nel catalogo"
  ],
  "Gerenciar formulário de contato": [
    "Manage contact form",
    "Gestionar formulario de contacto",
    "Gérer le formulaire de contact",
    "Kontaktformular verwalten",
    "Gestisci modulo di contatto"
  ],
  "Carregando…": [
    "Loading…",
    "Cargando…",
    "Chargement…",
    "Laden…",
    "Caricamento…"
  ],
  "Erro ao carregar: ": [
    "Could not load: ",
    "Error al cargar: ",
    "Erreur de chargement : ",
    "Fehler beim Laden: ",
    "Errore di caricamento: "
  ],
  "A sessão mudou. Recarregue a página antes de salvar.": [
    "Session changed. Reload before saving.",
    "La sesión cambió. Recarga antes de guardar.",
    "La session a changé. Rechargez avant d’enregistrer.",
    "Sitzung geändert. Vor dem Speichern neu laden.",
    "Sessione cambiata. Ricarica prima di salvare."
  ],
  "Envie uma imagem JPG, PNG ou WEBP.": [
    "Upload a JPG, PNG or WEBP image.",
    "Sube una imagen JPG, PNG o WEBP.",
    "Importez une image JPG, PNG ou WEBP.",
    "Laden Sie ein JPG-, PNG- oder WEBP-Bild hoch.",
    "Carica un’immagine JPG, PNG o WEBP."
  ],
  "A imagem deve ter no máximo 5MB.": [
    "Image must be at most 5 MB.",
    "La imagen debe pesar como máximo 5 MB.",
    "L’image ne doit pas dépasser 5 Mo.",
    "Das Bild darf höchstens 5 MB groß sein.",
    "L’immagine non deve superare 5 MB."
  ],
  "Não foi possível processar a imagem.": [
    "Could not process image.",
    "No se pudo procesar la imagen.",
    "Impossible de traiter l’image.",
    "Bild konnte nicht verarbeitet werden.",
    "Impossibile elaborare l’immagine."
  ],
  "Erro no upload: ": [
    "Upload error: ",
    "Error de subida: ",
    "Erreur d’importation : ",
    "Uploadfehler: ",
    "Errore di caricamento: "
  ],
  "Erro ao salvar: ": [
    "Save error: ",
    "Error al guardar: ",
    "Erreur d’enregistrement : ",
    "Speicherfehler: ",
    "Errore di salvataggio: "
  ],
  "Capa enviada!": [
    "Cover uploaded!",
    "¡Portada subida!",
    "Couverture importée !",
    "Titelbild hochgeladen!",
    "Copertina caricata!"
  ],
  "Envie um vídeo no formato MP4.": [
    "Upload an MP4 video.",
    "Sube un vídeo MP4.",
    "Importez une vidéo MP4.",
    "Laden Sie ein MP4-Video hoch.",
    "Carica un video MP4."
  ],
  "O vídeo deve ter no máximo 25MB.": [
    "Video must be at most 25 MB.",
    "El vídeo debe pesar como máximo 25 MB.",
    "La vidéo ne doit pas dépasser 25 Mo.",
    "Das Video darf höchstens 25 MB groß sein.",
    "Il video non deve superare 25 MB."
  ],
  "Preparando vídeo…": [
    "Preparing video…",
    "Preparando vídeo…",
    "Préparation de la vidéo…",
    "Video wird vorbereitet…",
    "Preparazione video…"
  ],
  "Vídeo enviado com sucesso!": [
    "Video uploaded successfully!",
    "¡Vídeo subido correctamente!",
    "Vidéo importée !",
    "Video hochgeladen!",
    "Video caricato!"
  ],
  "Não foi possível processar o vídeo.": [
    "Could not process video.",
    "No se pudo procesar el vídeo.",
    "Impossible de traiter la vidéo.",
    "Video konnte nicht verarbeitet werden.",
    "Impossibile elaborare il video."
  ],
  "Sua sessão expirou. Faça login novamente.": [
    "Session expired. Sign in again.",
    "Tu sesión ha caducado. Inicia sesión de nuevo.",
    "Session expirée. Reconnectez-vous.",
    "Sitzung abgelaufen. Melden Sie sich erneut an.",
    "Sessione scaduta. Accedi di nuovo."
  ],
  "Foto de perfil salva com sucesso!": [
    "Profile photo saved!",
    "¡Foto de perfil guardada!",
    "Photo de profil enregistrée !",
    "Profilfoto gespeichert!",
    "Foto profilo salvata!"
  ],
  "Aparência salva com sucesso!": [
    "Appearance saved!",
    "¡Apariencia guardada!",
    "Apparence enregistrée !",
    "Design gespeichert!",
    "Aspetto salvato!"
  ],
  "Perfil não encontrado.": [
    "Profile not found.",
    "Perfil no encontrado.",
    "Profil introuvable.",
    "Profil nicht gefunden.",
    "Profilo non trovato."
  ],
  "Tentar novamente": [
    "Try again",
    "Reintentar",
    "Réessayer",
    "Erneut versuchen",
    "Riprova"
  ],
  "Exemplo de link": [
    "Sample link",
    "Enlace de ejemplo",
    "Exemple de lien",
    "Beispiellink",
    "Link di esempio"
  ],
  "Alterações de imagem e foto enviadas são salvas imediatamente.": [
    "Uploaded cover images and profile photos are saved immediately.",
    "Las imágenes de portada y fotos de perfil subidas se guardan de inmediato.",
    "Les images de couverture et photos de profil importées sont enregistrées immédiatement.",
    "Hochgeladene Titel- und Profilbilder werden sofort gespeichert.",
    "Le immagini di copertina e le foto profilo caricate vengono salvate subito."
  ],
  "Descartar alterações não salvas?": [
    "Discard unsaved changes?",
    "¿Descartar cambios sin guardar?",
    "Abandonner les modifications non enregistrées ?",
    "Ungespeicherte Änderungen verwerfen?",
    "Scartare le modifiche non salvate?"
  ]
} as const
const indices: Record<Idioma,number> = {"pt-BR":-1,"en-US":0,"es-ES":1,"fr-FR":2,"de-DE":3,"it-IT":4}
export type AparenciaChave = keyof typeof textos
export function aparenciaTexto(idioma:Idioma, chave:AparenciaChave):string { return textos[chave]?.[indices[idioma]] ?? chave }
