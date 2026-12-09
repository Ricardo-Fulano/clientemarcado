import type { Idioma } from '../i18n-global/idiomas'
const keys=['title','intro','loading','empty','create','name','description','sector','approval','join','token','back','save','materials','notices','categories','category','search','members','invites','invite','uses','target','copy','revoke','pending','active','suspended','removed','left','owner','moderator','member','approve','suspend','remove','leave','report','reason','reports','resolve','url','authorized','body','material','notice','edit','archive','confirm','upgrade','denied','disabled','invalid','limit','unavailable','success','general','affiliate','beauty','health','education','design','artist','business','services','all','external','eligible','ineligible','plans','retry','copied','inviteHelp'] as const
const rows:Record<Idioma,readonly string[]>={
'pt-BR':['Comunidades','Conhecimento e colaboração profissional em um espaço privado.','Carregando…','Nenhuma comunidade por enquanto.','Criar comunidade','Nome','Descrição','Segmento','Exigir aprovação de novos membros','Entrar com convite','Código do convite','Voltar','Salvar','Biblioteca','Avisos','Categorias','Categoria','Buscar materiais','Membros','Convites','Gerar convite','Limite de usos','ID do convidado (opcional)','Copiar','Revogar','Pendente','Ativo','Suspenso','Removido','Saiu','Proprietário','Moderador','Membro','Aprovar / reativar','Suspender','Remover','Sair da comunidade','Denunciar','Motivo','Denúncias','Resolver','Link HTTPS (opcional)','Tenho autorização para compartilhar e não incluí dados clínicos ou privados de terceiros.','Conteúdo','Material','Aviso','Editar','Arquivar','Confirmar esta ação?','Comunidades privadas exigem um plano pago elegível.','Acesso não autorizado ou convite inválido.','Comunidades ainda não estão disponíveis para esta conta.','Confira os campos informados.','Limite temporário ou cota atingida.','Não foi possível concluir.','Operação concluída.','Geral','Afiliados','Beleza','Saúde','Educação','Design','Artistas','Empresas','Serviços','Todas','Abrir link externo','Elegível','Sem elegibilidade','Ver planos','Tentar novamente','Copiado','Envie o código ou link apenas aos convidados. Expira em 7 dias.'],
'en-US':['Communities','Professional knowledge and collaboration in a private space.','Loading…','No communities yet.','Create community','Name','Description','Sector','Require approval for new members','Join with invitation','Invitation code','Back','Save','Library','Announcements','Categories','Category','Search materials','Members','Invitations','Generate invitation','Usage limit','Invitee ID (optional)','Copy','Revoke','Pending','Active','Suspended','Removed','Left','Owner','Moderator','Member','Approve / reactivate','Suspend','Remove','Leave community','Report','Reason','Reports','Resolve','HTTPS link (optional)','I have permission to share and included no clinical or third-party private data.','Content','Material','Announcement','Edit','Archive','Confirm this action?','Private communities require an eligible paid plan.','Access denied or invalid invitation.','Communities are not available for this account yet.','Check the supplied fields.','Temporary limit or quota reached.','Could not complete the action.','Action completed.','General','Affiliates','Beauty','Health','Education','Design','Artists','Businesses','Services','All','Open external link','Eligible','Not eligible','View plans','Try again','Copied','Send the code or link only to invitees. Expires in 7 days.'],
'es-ES':['Comunidades','Conocimiento y colaboración profesional en un espacio privado.','Cargando…','Aún no hay comunidades.','Crear comunidad','Nombre','Descripción','Sector','Exigir aprobación de nuevos miembros','Entrar con invitación','Código de invitación','Volver','Guardar','Biblioteca','Avisos','Categorías','Categoría','Buscar materiales','Miembros','Invitaciones','Generar invitación','Límite de usos','ID del invitado (opcional)','Copiar','Revocar','Pendiente','Activo','Suspendido','Eliminado','Salió','Propietario','Moderador','Miembro','Aprobar / reactivar','Suspender','Eliminar','Salir de la comunidad','Denunciar','Motivo','Denuncias','Resolver','Enlace HTTPS (opcional)','Tengo permiso para compartir y no incluí datos clínicos ni privados de terceros.','Contenido','Material','Aviso','Editar','Archivar','¿Confirmar esta acción?','Las comunidades privadas requieren un plan de pago elegible.','Acceso denegado o invitación inválida.','Las comunidades aún no están disponibles para esta cuenta.','Comprueba los campos.','Límite temporal o cuota alcanzada.','No se pudo completar.','Operación completada.','General','Afiliados','Belleza','Salud','Educación','Diseño','Artistas','Empresas','Servicios','Todas','Abrir enlace externo','Elegible','No elegible','Ver planes','Reintentar','Copiado','Envía el código o enlace solo a los invitados. Caduca en 7 días.'],
'fr-FR':['Communautés','Connaissances et collaboration professionnelle dans un espace privé.','Chargement…','Aucune communauté pour le moment.','Créer une communauté','Nom','Description','Secteur','Exiger une approbation des nouveaux membres','Rejoindre sur invitation','Code d’invitation','Retour','Enregistrer','Bibliothèque','Annonces','Catégories','Catégorie','Rechercher des documents','Membres','Invitations','Créer une invitation','Nombre maximal d’utilisations','ID de l’invité (facultatif)','Copier','Révoquer','En attente','Actif','Suspendu','Retiré','Parti','Propriétaire','Modérateur','Membre','Approuver / réactiver','Suspendre','Retirer','Quitter la communauté','Signaler','Motif','Signalements','Résoudre','Lien HTTPS (facultatif)','Je suis autorisé à partager et je n’ai inclus aucune donnée clinique ou privée de tiers.','Contenu','Document','Annonce','Modifier','Archiver','Confirmer cette action ?','Les communautés privées nécessitent un abonnement payant éligible.','Accès refusé ou invitation invalide.','Les communautés ne sont pas encore disponibles pour ce compte.','Vérifiez les champs.','Limite temporaire ou quota atteint.','Impossible de terminer.','Opération terminée.','Général','Affiliés','Beauté','Santé','Éducation','Design','Artistes','Entreprises','Services','Toutes','Ouvrir le lien externe','Éligible','Non éligible','Voir les offres','Réessayer','Copié','Envoyez le code ou lien uniquement aux invités. Expire dans 7 jours.'],
'de-DE':['Communitys','Fachwissen und Zusammenarbeit in einem privaten Bereich.','Wird geladen…','Noch keine Communitys.','Community erstellen','Name','Beschreibung','Branche','Neue Mitglieder müssen bestätigt werden','Mit Einladung beitreten','Einladungscode','Zurück','Speichern','Bibliothek','Ankündigungen','Kategorien','Kategorie','Material suchen','Mitglieder','Einladungen','Einladung erstellen','Nutzungslimit','ID der eingeladenen Person (optional)','Kopieren','Widerrufen','Ausstehend','Aktiv','Gesperrt','Entfernt','Ausgetreten','Inhaber','Moderator','Mitglied','Bestätigen / reaktivieren','Sperren','Entfernen','Community verlassen','Melden','Grund','Meldungen','Erledigen','HTTPS-Link (optional)','Ich darf die Inhalte teilen und habe keine klinischen oder privaten Daten Dritter eingefügt.','Inhalt','Material','Ankündigung','Bearbeiten','Archivieren','Aktion bestätigen?','Private Communitys erfordern einen berechtigten kostenpflichtigen Tarif.','Zugriff verweigert oder ungültige Einladung.','Communitys sind für dieses Konto noch nicht verfügbar.','Bitte Eingaben prüfen.','Temporäres Limit oder Kontingent erreicht.','Aktion fehlgeschlagen.','Aktion abgeschlossen.','Allgemein','Affiliates','Beauty','Gesundheit','Bildung','Design','Künstler','Unternehmen','Dienstleistungen','Alle','Externen Link öffnen','Berechtigt','Nicht berechtigt','Tarife ansehen','Erneut versuchen','Kopiert','Code oder Link nur an eingeladene Personen senden. Läuft in 7 Tagen ab.'],
'it-IT':['Community','Conoscenza e collaborazione professionale in uno spazio privato.','Caricamento…','Nessuna community per ora.','Crea community','Nome','Descrizione','Settore','Richiedi approvazione dei nuovi membri','Entra con invito','Codice di invito','Indietro','Salva','Biblioteca','Avvisi','Categorie','Categoria','Cerca materiali','Membri','Inviti','Genera invito','Limite di utilizzi','ID invitato (facoltativo)','Copia','Revoca','In attesa','Attivo','Sospeso','Rimosso','Uscito','Proprietario','Moderatore','Membro','Approva / riattiva','Sospendi','Rimuovi','Esci dalla community','Segnala','Motivo','Segnalazioni','Risolvi','Link HTTPS (facoltativo)','Ho il permesso di condividere e non ho incluso dati clinici o privati di terzi.','Contenuto','Materiale','Avviso','Modifica','Archivia','Confermare questa azione?','Le community private richiedono un piano a pagamento idoneo.','Accesso negato o invito non valido.','Le community non sono ancora disponibili per questo account.','Controlla i campi.','Limite temporaneo o quota raggiunta.','Impossibile completare.','Operazione completata.','Generale','Affiliati','Bellezza','Salute','Istruzione','Design','Artisti','Aziende','Servizi','Tutte','Apri link esterno','Idoneo','Non idoneo','Vedi piani','Riprova','Copiato','Invia il codice o link solo agli invitati. Scade tra 7 giorni.']}
const extra:Record<Idioma,Record<string,string>>={
'pt-BR':{notify:'Receber avisos de novos materiais',template:'Criar categorias iniciais do segmento',resources:'Recursos',knowledge:'Conhecimento',opportunities:'Oportunidades',campaigns:'Campanhas',suppliers:'Fornecedores',projects:'Projetos',joinNotice:'Nova solicitação ou entrada.',memberNotice:'Acesso à comunidade aprovado.',materialNotice:'Novos materiais disponíveis.',externalWarning:'O acesso ao link externo depende das permissões do provedor. Não publique links com dados privados.',reopenInvite:'Se precisar entrar na conta, reabra o convite depois do login.'},
'en-US':{notify:'Receive new material alerts',template:'Create starter categories for the sector',resources:'Resources',knowledge:'Knowledge',opportunities:'Opportunities',campaigns:'Campaigns',suppliers:'Suppliers',projects:'Projects',joinNotice:'New membership request or entry.',memberNotice:'Community access approved.',materialNotice:'New materials available.',externalWarning:'External link access depends on the provider permissions. Do not share links containing private data.',reopenInvite:'If you need to sign in, reopen the invitation afterwards.'},
'es-ES':{notify:'Recibir avisos de nuevos materiales',template:'Crear categorías iniciales del sector',resources:'Recursos',knowledge:'Conocimiento',opportunities:'Oportunidades',campaigns:'Campañas',suppliers:'Proveedores',projects:'Proyectos',joinNotice:'Nueva solicitud o incorporación.',memberNotice:'Acceso a la comunidad aprobado.',materialNotice:'Nuevos materiales disponibles.',externalWarning:'El acceso al enlace externo depende de los permisos del proveedor. No compartas enlaces con datos privados.',reopenInvite:'Si necesitas iniciar sesión, vuelve a abrir la invitación después.'},
'fr-FR':{notify:'Recevoir les alertes de nouveaux documents',template:'Créer les catégories initiales du secteur',resources:'Ressources',knowledge:'Connaissances',opportunities:'Opportunités',campaigns:'Campagnes',suppliers:'Fournisseurs',projects:'Projets',joinNotice:'Nouvelle demande ou adhésion.',memberNotice:'Accès à la communauté approuvé.',materialNotice:'Nouveaux documents disponibles.',externalWarning:'L’accès au lien externe dépend des autorisations du fournisseur. Ne partagez pas de liens contenant des données privées.',reopenInvite:'Si vous devez vous connecter, rouvrez ensuite l’invitation.'},
'de-DE':{notify:'Hinweise auf neue Materialien erhalten',template:'Startkategorien für die Branche erstellen',resources:'Ressourcen',knowledge:'Wissen',opportunities:'Chancen',campaigns:'Kampagnen',suppliers:'Lieferanten',projects:'Projekte',joinNotice:'Neue Anfrage oder Mitgliedschaft.',memberNotice:'Community-Zugang genehmigt.',materialNotice:'Neue Materialien verfügbar.',externalWarning:'Der Zugriff auf externe Links hängt von den Berechtigungen des Anbieters ab. Keine Links mit privaten Daten teilen.',reopenInvite:'Wenn Sie sich anmelden müssen, öffnen Sie die Einladung danach erneut.'},
'it-IT':{notify:'Ricevi avvisi sui nuovi materiali',template:'Crea categorie iniziali del settore',resources:'Risorse',knowledge:'Conoscenze',opportunities:'Opportunità',campaigns:'Campagne',suppliers:'Fornitori',projects:'Progetti',joinNotice:'Nuova richiesta o adesione.',memberNotice:'Accesso alla community approvato.',materialNotice:'Nuovi materiali disponibili.',externalWarning:'L’accesso al link esterno dipende dalle autorizzazioni del provider. Non condividere link con dati privati.',reopenInvite:'Se devi accedere, riapri l’invito dopo il login.'}}
const newer:Record<Idioma,Record<string,string>>={"pt-BR": {"creator": "Criador", "mentor": "Mentor", "personal": "Pessoal", "email": "E-mail do convidado (opcional)", "days": "Dias de validade", "reject": "Recusar", "rejected": "Recusado", "allowReapply": "Permitir novo convite", "resume": "Reativar", "spam": "Spam", "rights": "Direitos autorais", "unsafe": "Conteúdo inadequado", "other": "Outro", "note": "Detalhes", "memberNotice": "Solicitação registrada. Consulte Comunidades para verificar o estado.", "inviteInvalid": "Convite inválido ou expirado.", "duplicate": "Registro duplicado.", "session": "Sessão encerrada. Entre novamente.", "inviteHelp": "Envie o código apenas aos convidados; validade conforme selecionado."}, "en-US": {"creator": "Creator", "mentor": "Mentor", "personal": "Personal", "email": "Invitee email (optional)", "days": "Days until expiry", "reject": "Reject", "rejected": "Rejected", "allowReapply": "Allow new invitation", "resume": "Reactivate", "spam": "Spam", "rights": "Copyright", "unsafe": "Unsafe content", "other": "Other", "note": "Details", "memberNotice": "Request recorded. Open Communities to check its status.", "inviteInvalid": "Invalid or expired invitation.", "duplicate": "Duplicate entry.", "session": "Session ended. Sign in again.", "inviteHelp": "Send the code only to invitees; expires as selected."}, "es-ES": {"creator": "Creador", "mentor": "Mentor", "personal": "Personal", "email": "Correo del invitado (opcional)", "days": "Días de validez", "reject": "Rechazar", "rejected": "Rechazado", "allowReapply": "Permitir nueva invitación", "resume": "Reactivar", "spam": "Spam", "rights": "Derechos de autor", "unsafe": "Contenido inapropiado", "other": "Otro", "note": "Detalles", "memberNotice": "Solicitud registrada. Consulta Comunidades para ver el estado.", "inviteInvalid": "Invitación inválida o caducada.", "duplicate": "Registro duplicado.", "session": "Sesión cerrada. Inicia sesión otra vez.", "inviteHelp": "Envía el código solo a invitados; vence según lo seleccionado."}, "fr-FR": {"creator": "Créateur", "mentor": "Mentor", "personal": "Personnel", "email": "E-mail de la personne invitée (facultatif)", "days": "Jours de validité", "reject": "Refuser", "rejected": "Refusé", "allowReapply": "Autoriser une nouvelle invitation", "resume": "Réactiver", "spam": "Spam", "rights": "Droits d’auteur", "unsafe": "Contenu inapproprié", "other": "Autre", "note": "Détails", "memberNotice": "Demande enregistrée. Consultez Communautés pour vérifier son état.", "inviteInvalid": "Invitation invalide ou expirée.", "duplicate": "Entrée en double.", "session": "Session terminée. Reconnectez-vous.", "inviteHelp": "Envoyez le code uniquement aux invités ; validité selon votre choix."}, "de-DE": {"creator": "Creator", "mentor": "Mentor", "personal": "Privat", "email": "E-Mail der eingeladenen Person (optional)", "days": "Gültigkeit in Tagen", "reject": "Ablehnen", "rejected": "Abgelehnt", "allowReapply": "Neue Einladung erlauben", "resume": "Reaktivieren", "spam": "Spam", "rights": "Urheberrechte", "unsafe": "Ungeeignete Inhalte", "other": "Andere", "note": "Details", "memberNotice": "Anfrage erfasst. Status in Communitys prüfen.", "inviteInvalid": "Ungültige oder abgelaufene Einladung.", "duplicate": "Doppelter Eintrag.", "session": "Sitzung beendet. Erneut anmelden.", "inviteHelp": "Code nur an Eingeladene senden; Gültigkeit wie ausgewählt."}, "it-IT": {"creator": "Creator", "mentor": "Mentore", "personal": "Personale", "email": "E-mail invitato (facoltativo)", "days": "Giorni di validità", "reject": "Rifiuta", "rejected": "Rifiutato", "allowReapply": "Consenti nuovo invito", "resume": "Riattiva", "spam": "Spam", "rights": "Diritto d’autore", "unsafe": "Contenuto inappropriato", "other": "Altro", "note": "Dettagli", "memberNotice": "Richiesta registrata. Controlla lo stato in Community.", "inviteInvalid": "Invito non valido o scaduto.", "duplicate": "Voce duplicata.", "session": "Sessione terminata. Accedi di nuovo.", "inviteHelp": "Invia il codice solo agli invitati; scade secondo la scelta."}}
const refinement:Record<Idioma,Record<string,string>>={
  "pt-BR": {
    "myCommunities": "Minhas comunidades",
    "privateSpace": "Privada",
    "emptyAdmin": "Crie um espaço de conhecimento ou participe com um convite.",
    "emptyMember": "Use um convite para participar de uma comunidade profissional.",
    "openCommunity": "Abrir comunidade",
    "pendingHelp": "Aguardando aprovação do administrador.",
    "overview": "Visão geral",
    "manage": "Gerenciar",
    "settings": "Configurações",
    "recent": "Conteúdos recentes",
    "publishMaterial": "Publicar material ou aviso",
    "editMaterial": "Editar material ou aviso",
    "noMaterials": "Nenhum conteúdo publicado ainda.",
    "noResults": "Nenhum resultado para estes filtros.",
    "noReports": "Nenhuma denúncia pendente.",
    "preferences": "Preferências",
    "cancel": "Cancelar"
  },
  "en-US": {
    "myCommunities": "My communities",
    "privateSpace": "Private",
    "emptyAdmin": "Create a knowledge space or join with an invitation.",
    "emptyMember": "Use an invitation to join a professional community.",
    "openCommunity": "Open community",
    "pendingHelp": "Waiting for administrator approval.",
    "overview": "Overview",
    "manage": "Manage",
    "settings": "Settings",
    "recent": "Recent content",
    "publishMaterial": "Publish material or announcement",
    "editMaterial": "Edit material or announcement",
    "noMaterials": "No content published yet.",
    "noResults": "No results for these filters.",
    "noReports": "No pending reports.",
    "preferences": "Preferences",
    "cancel": "Cancel"
  },
  "es-ES": {
    "myCommunities": "Mis comunidades",
    "privateSpace": "Privada",
    "emptyAdmin": "Crea un espacio de conocimiento o únete con una invitación.",
    "emptyMember": "Usa una invitación para unirte a una comunidad profesional.",
    "openCommunity": "Abrir comunidad",
    "pendingHelp": "Pendiente de aprobación del administrador.",
    "overview": "Resumen",
    "manage": "Gestionar",
    "settings": "Configuración",
    "recent": "Contenido reciente",
    "publishMaterial": "Publicar material o aviso",
    "editMaterial": "Editar material o aviso",
    "noMaterials": "Aún no hay contenido publicado.",
    "noResults": "No hay resultados para estos filtros.",
    "noReports": "No hay denuncias pendientes.",
    "preferences": "Preferencias",
    "cancel": "Cancelar"
  },
  "fr-FR": {
    "myCommunities": "Mes communautés",
    "privateSpace": "Privée",
    "emptyAdmin": "Créez un espace de connaissances ou rejoignez-le sur invitation.",
    "emptyMember": "Utilisez une invitation pour rejoindre une communauté professionnelle.",
    "openCommunity": "Ouvrir la communauté",
    "pendingHelp": "En attente de validation par l’administrateur.",
    "overview": "Vue d’ensemble",
    "manage": "Gérer",
    "settings": "Paramètres",
    "recent": "Contenus récents",
    "publishMaterial": "Publier un document ou une annonce",
    "editMaterial": "Modifier un document ou une annonce",
    "noMaterials": "Aucun contenu publié.",
    "noResults": "Aucun résultat pour ces filtres.",
    "noReports": "Aucun signalement en attente.",
    "preferences": "Préférences",
    "cancel": "Annuler"
  },
  "de-DE": {
    "myCommunities": "Meine Communitys",
    "privateSpace": "Privat",
    "emptyAdmin": "Erstelle einen Wissensraum oder tritt per Einladung bei.",
    "emptyMember": "Tritt per Einladung einer beruflichen Community bei.",
    "openCommunity": "Community öffnen",
    "pendingHelp": "Warte auf die Genehmigung der Verwaltung.",
    "overview": "Übersicht",
    "manage": "Verwalten",
    "settings": "Einstellungen",
    "recent": "Neue Inhalte",
    "publishMaterial": "Material oder Hinweis veröffentlichen",
    "editMaterial": "Material oder Hinweis bearbeiten",
    "noMaterials": "Noch keine Inhalte veröffentlicht.",
    "noResults": "Keine Ergebnisse für diese Filter.",
    "noReports": "Keine offenen Meldungen.",
    "preferences": "Einstellungen",
    "cancel": "Abbrechen"
  },
  "it-IT": {
    "myCommunities": "Le mie community",
    "privateSpace": "Privata",
    "emptyAdmin": "Crea uno spazio di conoscenza o partecipa con un invito.",
    "emptyMember": "Usa un invito per entrare in una community professionale.",
    "openCommunity": "Apri community",
    "pendingHelp": "In attesa di approvazione.",
    "overview": "Panoramica",
    "manage": "Gestisci",
    "settings": "Impostazioni",
    "recent": "Contenuti recenti",
    "publishMaterial": "Pubblica materiale o avviso",
    "editMaterial": "Modifica materiale o avviso",
    "noMaterials": "Nessun contenuto pubblicato.",
    "noResults": "Nessun risultato per questi filtri.",
    "noReports": "Nessuna segnalazione in sospeso.",
    "preferences": "Preferenze",
    "cancel": "Annulla"
  }
}
export function communityText(locale:Idioma,key:string){if(refinement[locale]?.[key])return refinement[locale][key];if(newer[locale]?.[key])return newer[locale][key];if(extra[locale]?.[key])return extra[locale][key];const i=keys.indexOf(key as typeof keys[number]);return i<0?rows[locale][keys.indexOf('unavailable')]:rows[locale][i]||rows['en-US'][i]}
export const sectors=['general','affiliate','creator','mentor','beauty','health','education','design','artist','business','services','personal'] as const

export function starterCategories(locale:Idioma,sector:string):string[]{const base=['resources','knowledge'];const other=sector==='affiliate'?['campaigns','opportunities']:['beauty','health','services','business'].includes(sector)?['suppliers','opportunities']:['projects','opportunities'];return [...base,...other].map(k=>communityText(locale,k))}
export function communityNotification(locale:Idioma,kind:string):{title:string;message:string}|null{const key=({'mp3c_request':'joinNotice','mp3c_decision':'memberNotice','mp3c_material':'materialNotice'} as Record<string,string>)[kind];return key?{title:communityText(locale,'title'),message:communityText(locale,key)}:null}
