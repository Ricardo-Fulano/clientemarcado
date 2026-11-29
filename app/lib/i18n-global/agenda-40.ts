import type { Idioma } from './idiomas'
const textos: Record<string, [string,string,string,string,string]> = {
  "Aguardando confirmação": [
    "Awaiting confirmation",
    "Pendiente de confirmación",
    "En attente de confirmation",
    "Bestätigung ausstehend",
    "In attesa di conferma"
  ],
  "Mensagem enviada": [
    "Message sent",
    "Mensaje enviado",
    "Message envoyé",
    "Nachricht gesendet",
    "Messaggio inviato"
  ],
  "Cliente confirmou": [
    "Client confirmed",
    "Cliente confirmó",
    "Client confirmé",
    "Kunde hat bestätigt",
    "Cliente confermato"
  ],
  "Sem resposta": [
    "No reply",
    "Sin respuesta",
    "Sans réponse",
    "Keine Antwort",
    "Nessuna risposta"
  ],
  "Não vai comparecer": [
    "Will not attend",
    "No asistirá",
    "Ne viendra pas",
    "Kommt nicht",
    "Non verrà"
  ],
  "Remarcado": [
    "Rescheduled",
    "Reprogramado",
    "Reporté",
    "Verschoben",
    "Riprogrammato"
  ],
  "Pendente": [
    "Pending",
    "Pendiente",
    "En attente",
    "Ausstehend",
    "In attesa"
  ],
  "Confirmado": [
    "Confirmed",
    "Confirmado",
    "Confirmé",
    "Bestätigt",
    "Confermato"
  ],
  "Realizado": [
    "Completed",
    "Realizado",
    "Terminé",
    "Abgeschlossen",
    "Completato"
  ],
  "Cancelado": [
    "Canceled",
    "Cancelado",
    "Annulé",
    "Storniert",
    "Annullato"
  ],
  "Retorno": [
    "Follow-up",
    "Seguimiento",
    "Suivi",
    "Folgetermin",
    "Seguito"
  ],
  "Compareceu": [
    "Attended",
    "Asistió",
    "Présent",
    "Erschienen",
    "Presente"
  ],
  "Faltou": [
    "No-show",
    "No asistió",
    "Absent",
    "Nicht erschienen",
    "Assente"
  ],
  "Em atendimento": [
    "In progress",
    "En curso",
    "En cours",
    "Läuft",
    "In corso"
  ],
  "(estimado)": [
    "(estimated)",
    "(estimado)",
    "(estimé)",
    "(geschätzt)",
    "(stimato)"
  ],
  "Enviar confirmação": [
    "Send confirmation",
    "Enviar confirmación",
    "Envoyer confirmation",
    "Bestätigung senden",
    "Invia conferma"
  ],
  "✓ Realizado": [
    "✓ Completed",
    "✓ Realizado",
    "✓ Terminé",
    "✓ Abgeschlossen",
    "✓ Completato"
  ],
  "↩ Desfazer realizado": [
    "↩ Undo completion",
    "↩ Deshacer realización",
    "↩ Annuler la finalisation",
    "↩ Abschluss rückgängig",
    "↩ Annulla completamento"
  ],
  "⋯ Mais": [
    "⋯ More",
    "⋯ Más",
    "⋯ Plus",
    "⋯ Mehr",
    "⋯ Altro"
  ],
  "Confirmação": [
    "Confirmation",
    "Confirmación",
    "Confirmation",
    "Bestätigung",
    "Conferma"
  ],
  "Selecione um agendamento": [
    "Select an appointment",
    "Selecciona una cita",
    "Sélectionnez un rendez-vous",
    "Termin auswählen",
    "Seleziona un appuntamento"
  ],
  "Clique em um atendimento para ver detalhes.": [
    "Select an appointment to see details.",
    "Selecciona una cita para ver detalles.",
    "Sélectionnez un rendez-vous pour voir les détails.",
    "Termin auswählen, um Details zu sehen.",
    "Seleziona un appuntamento per vedere i dettagli."
  ],
  "Detalhes do agendamento": [
    "Appointment details",
    "Detalles de la cita",
    "Détails du rendez-vous",
    "Termindetails",
    "Dettagli appuntamento"
  ],
  "Contato": [
    "Contact",
    "Contacto",
    "Contact",
    "Kontakt",
    "Contatto"
  ],
  "Abrir WhatsApp": [
    "Open WhatsApp",
    "Abrir WhatsApp",
    "Ouvrir WhatsApp",
    "WhatsApp öffnen",
    "Apri WhatsApp"
  ],
  "Sem telefone": [
    "No phone",
    "Sin teléfono",
    "Sans téléphone",
    "Keine Telefonnummer",
    "Nessun telefono"
  ],
  "Copiar contato": [
    "Copy contact",
    "Copiar contacto",
    "Copier le contact",
    "Kontakt kopieren",
    "Copia contatto"
  ],
  "Atendimento": [
    "Appointment",
    "Cita",
    "Rendez-vous",
    "Termin",
    "Appuntamento"
  ],
  "Serviço": [
    "Service",
    "Servicio",
    "Service",
    "Leistung",
    "Servizio"
  ],
  "Profissional": [
    "Staff member",
    "Profesional",
    "Professionnel",
    "Mitarbeiter",
    "Professionista"
  ],
  "Data": [
    "Date",
    "Fecha",
    "Date",
    "Datum",
    "Data"
  ],
  "Horário": [
    "Time",
    "Hora",
    "Heure",
    "Uhrzeit",
    "Orario"
  ],
  "Valor estimado": [
    "Estimated price",
    "Precio estimado",
    "Prix estimé",
    "Geschätzter Preis",
    "Prezzo stimato"
  ],
  "Valor": [
    "Price",
    "Precio",
    "Prix",
    "Preis",
    "Prezzo"
  ],
  "Ações rápidas": [
    "Quick actions",
    "Acciones rápidas",
    "Actions rapides",
    "Schnellaktionen",
    "Azioni rapide"
  ],
  "✓ Confirmar": [
    "✓ Confirm",
    "✓ Confirmar",
    "✓ Confirmer",
    "✓ Bestätigen",
    "✓ Conferma"
  ],
  "Lembrete": [
    "Reminder",
    "Recordatorio",
    "Rappel",
    "Erinnerung",
    "Promemoria"
  ],
  "✗ Faltou": [
    "✗ No-show",
    "✗ No asistió",
    "✗ Absent",
    "✗ Nicht erschienen",
    "✗ Assente"
  ],
  "↩ Retorno": [
    "↩ Follow-up",
    "↩ Seguimiento",
    "↩ Suivi",
    "↩ Folgetermin",
    "↩ Seguito"
  ],
  "✕ Cancelar": [
    "✕ Cancel",
    "✕ Cancelar",
    "✕ Annuler",
    "✕ Stornieren",
    "✕ Annulla"
  ],
  "Carregando...": [
    "Loading...",
    "Cargando...",
    "Chargement...",
    "Wird geladen...",
    "Caricamento..."
  ],
  "Este recurso está disponível em planos com Agenda.": [
    "This feature is available on plans with scheduling.",
    "Esta función está disponible en planes con agenda.",
    "Cette fonction est disponible avec les offres Agenda.",
    "Diese Funktion ist in Tarifen mit Terminplanung verfügbar.",
    "Questa funzione è disponibile nei piani con agenda."
  ],
  "Sua MiniPage está ativa. Consulte os planos para usar a Agenda.": [
    "Your MiniPage is active. See plans to use scheduling.",
    "Tu MiniPage está activa. Consulta los planes para usar la agenda.",
    "Votre MiniPage est active. Consultez les offres pour utiliser l’agenda.",
    "Ihre MiniPage ist aktiv. Tarife für Terminplanung ansehen.",
    "La tua MiniPage è attiva. Consulta i piani per usare l’agenda."
  ],
  "Ver planos": [
    "View plans",
    "Ver planes",
    "Voir les offres",
    "Tarife ansehen",
    "Vedi piani"
  ],
  "Voltar ao início": [
    "Back to home",
    "Volver al inicio",
    "Retour à l’accueil",
    "Zur Startseite",
    "Torna alla home"
  ],
  "Agenda": [
    "Schedule",
    "Agenda",
    "Agenda",
    "Termine",
    "Agenda"
  ],
  "Cadastrar profissional": [
    "Add staff member",
    "Añadir profesional",
    "Ajouter un professionnel",
    "Mitarbeiter hinzufügen",
    "Aggiungi professionista"
  ],
  "+ Novo agendamento": [
    "+ New appointment",
    "+ Nueva cita",
    "+ Nouveau rendez-vous",
    "+ Neuer Termin",
    "+ Nuovo appuntamento"
  ],
  "Bloquear horário": [
    "Block time",
    "Bloquear horario",
    "Bloquer un créneau",
    "Zeit blockieren",
    "Blocca orario"
  ],
  "Horários": [
    "Hours",
    "Horarios",
    "Horaires",
    "Öffnungszeiten",
    "Orari"
  ],
  "Profissionais": [
    "Staff",
    "Profesionales",
    "Professionnels",
    "Mitarbeiter",
    "Professionisti"
  ],
  "Serviços": [
    "Services",
    "Servicios",
    "Services",
    "Leistungen",
    "Servizi"
  ],
  "Configure sua agenda para começar": [
    "Set up your schedule",
    "Configura tu agenda",
    "Configurez votre agenda",
    "Terminplanung einrichten",
    "Configura l’agenda"
  ],
  "Cadastre um profissional e configure os horários.": [
    "Add a staff member and set their hours.",
    "Añade un profesional y configura sus horarios.",
    "Ajoutez un professionnel et ses horaires.",
    "Mitarbeiter hinzufügen und Zeiten festlegen.",
    "Aggiungi un professionista e imposta gli orari."
  ],
  "Cadastre um serviço para receber agendamentos": [
    "Add a service to accept bookings",
    "Añade un servicio para recibir citas",
    "Ajoutez un service pour recevoir des rendez-vous",
    "Leistung hinzufügen, um Buchungen zu erhalten",
    "Aggiungi un servizio per ricevere prenotazioni"
  ],
  "Associe um serviço ativo a um profissional.": [
    "Assign an active service to a staff member.",
    "Asocia un servicio activo a un profesional.",
    "Associez un service actif à un professionnel.",
    "Aktive Leistung einem Mitarbeiter zuweisen.",
    "Associa un servizio attivo a un professionista."
  ],
  "Cadastrar serviço": [
    "Add service",
    "Añadir servicio",
    "Ajouter un service",
    "Leistung hinzufügen",
    "Aggiungi servizio"
  ],
  "Não foi possível verificar os serviços cadastrados. Atualize a página antes de ativar o agendamento online.": [
    "Could not verify services. Reload before enabling online booking.",
    "No se pudieron verificar los servicios. Recarga antes de activar las reservas.",
    "Impossible de vérifier les services. Actualisez avant d’activer la réservation.",
    "Leistungen konnten nicht geprüft werden. Vor Aktivierung neu laden.",
    "Impossibile verificare i servizi. Ricarica prima di attivare le prenotazioni."
  ],
  "Não foi possível verificar os profissionais cadastrados. Atualize a página antes de criar um agendamento.": [
    "Could not verify staff. Reload before booking.",
    "No se pudieron verificar los profesionales. Recarga antes de crear una cita.",
    "Impossible de vérifier les professionnels. Actualisez avant de réserver.",
    "Mitarbeiter konnten nicht geprüft werden. Vor Buchung neu laden.",
    "Impossibile verificare i professionisti. Ricarica prima di prenotare."
  ],
  "Agendamento online": [
    "Online booking",
    "Reservas online",
    "Réservation en ligne",
    "Online-Buchung",
    "Prenotazioni online"
  ],
  "✓ Exibição ativada": [
    "✓ Enabled",
    "✓ Activado",
    "✓ Activé",
    "✓ Aktiviert",
    "✓ Attivo"
  ],
  "Ativar agendamento online": [
    "Enable online booking",
    "Activar reservas online",
    "Activer la réservation en ligne",
    "Online-Buchung aktivieren",
    "Attiva prenotazioni online"
  ],
  "Título do botão": [
    "Button title",
    "Título del botón",
    "Titre du bouton",
    "Schaltflächentitel",
    "Titolo del pulsante"
  ],
  "Agendar agora": [
    "Book now",
    "Reservar ahora",
    "Réserver maintenant",
    "Jetzt buchen",
    "Prenota ora"
  ],
  "Descrição curta do botão": [
    "Short button description",
    "Descripción breve del botón",
    "Description courte du bouton",
    "Kurze Beschreibung",
    "Descrizione breve del pulsante"
  ],
  "Rápido, prático e seguro": [
    "Fast, easy and secure",
    "Rápido, práctico y seguro",
    "Rapide, simple et sûr",
    "Schnell, einfach und sicher",
    "Rapido, semplice e sicuro"
  ],
  "Salvando...": [
    "Saving...",
    "Guardando...",
    "Enregistrement...",
    "Wird gespeichert...",
    "Salvataggio..."
  ],
  "Salvar botão de agendamento": [
    "Save booking button",
    "Guardar botón de reserva",
    "Enregistrer le bouton",
    "Buchungsschaltfläche speichern",
    "Salva pulsante di prenotazione"
  ],
  "Hoje": [
    "Today",
    "Hoy",
    "Aujourd’hui",
    "Heute",
    "Oggi"
  ],
  "Confirmações enviadas": [
    "Confirmations sent",
    "Confirmaciones enviadas",
    "Confirmations envoyées",
    "Bestätigungen gesendet",
    "Conferme inviate"
  ],
  "Realizados": [
    "Completed",
    "Realizados",
    "Terminés",
    "Abgeschlossen",
    "Completati"
  ],
  "Pendentes até hoje": [
    "Pending through today",
    "Pendientes hasta hoy",
    "En attente à ce jour",
    "Bis heute ausstehend",
    "In attesa fino a oggi"
  ],
  "Semana": [
    "Week",
    "Semana",
    "Semaine",
    "Woche",
    "Settimana"
  ],
  "Todos": [
    "All",
    "Todos",
    "Tous",
    "Alle",
    "Tutti"
  ],
  "Status": [
    "Status",
    "Estado",
    "Statut",
    "Status",
    "Stato"
  ],
  "Todos os status": [
    "All statuses",
    "Todos los estados",
    "Tous les statuts",
    "Alle Status",
    "Tutti gli stati"
  ],
  "Todos profissionais": [
    "All staff",
    "Todos los profesionales",
    "Tous les professionnels",
    "Alle Mitarbeiter",
    "Tutti i professionisti"
  ],
  "Nenhum atendimento hoje": [
    "No appointments today",
    "No hay citas hoy",
    "Aucun rendez-vous aujourd’hui",
    "Keine Termine heute",
    "Nessun appuntamento oggi"
  ],
  "Horário bloqueado": [
    "Blocked time",
    "Horario bloqueado",
    "Créneau bloqué",
    "Gesperrte Zeit",
    "Orario bloccato"
  ],
  "Motivo:": [
    "Reason:",
    "Motivo:",
    "Motif :",
    "Grund:",
    "Motivo:"
  ],
  "Anterior": [
    "Previous",
    "Anterior",
    "Précédent",
    "Zurück",
    "Precedente"
  ],
  "Próxima": [
    "Next",
    "Siguiente",
    "Suivant",
    "Weiter",
    "Successiva"
  ],
  "Livre": [
    "Available",
    "Libre",
    "Disponible",
    "Frei",
    "Libero"
  ],
  "Ver ↓": [
    "View ↓",
    "Ver ↓",
    "Voir ↓",
    "Ansehen ↓",
    "Vedi ↓"
  ],
  "Nenhum agendamento neste dia.": [
    "No appointments on this day.",
    "No hay citas este día.",
    "Aucun rendez-vous ce jour.",
    "Keine Termine an diesem Tag.",
    "Nessun appuntamento in questo giorno."
  ],
  "Buscar cliente, telefone, serviço ou profissional...": [
    "Search client, phone, service or staff...",
    "Buscar cliente, teléfono, servicio o profesional...",
    "Rechercher client, téléphone, service ou professionnel...",
    "Kunde, Telefon, Leistung oder Mitarbeiter suchen...",
    "Cerca cliente, telefono, servizio o professionista..."
  ],
  "7 dias": [
    "7 days",
    "7 días",
    "7 jours",
    "7 Tage",
    "7 giorni"
  ],
  "30 dias": [
    "30 days",
    "30 días",
    "30 jours",
    "30 Tage",
    "30 giorni"
  ],
  "Este mês": [
    "This month",
    "Este mes",
    "Ce mois",
    "Dieser Monat",
    "Questo mese"
  ],
  "Este ano": [
    "This year",
    "Este año",
    "Cette année",
    "Dieses Jahr",
    "Quest’anno"
  ],
  "Todo período": [
    "All time",
    "Todo el período",
    "Toute la période",
    "Gesamter Zeitraum",
    "Tutto il periodo"
  ],
  "· Use a busca para encontrar clientes antigos": [
    "· Use search to find previous clients",
    "· Busca para encontrar clientes anteriores",
    "· Recherchez les anciens clients",
    "· Frühere Kunden über die Suche finden",
    "· Cerca i clienti precedenti"
  ],
  "Nenhum agendamento encontrado": [
    "No appointments found",
    "No se encontraron citas",
    "Aucun rendez-vous trouvé",
    "Keine Termine gefunden",
    "Nessun appuntamento trovato"
  ],
  "Tente outro período ou limpe a busca.": [
    "Try another period or clear the search.",
    "Prueba otro período o borra la búsqueda.",
    "Essayez une autre période ou effacez la recherche.",
    "Anderen Zeitraum wählen oder Suche löschen.",
    "Prova un altro periodo o cancella la ricerca."
  ],
  "Carregar mais": [
    "Load more",
    "Cargar más",
    "Charger plus",
    "Mehr laden",
    "Carica altri"
  ],
  "Ações do atendimento": [
    "Appointment actions",
    "Acciones de la cita",
    "Actions du rendez-vous",
    "Terminaktionen",
    "Azioni appuntamento"
  ],
  "Resgatar cliente": [
    "Reconnect with client",
    "Recuperar cliente",
    "Recontacter le client",
    "Kunden erneut kontaktieren",
    "Ricontatta il cliente"
  ],
  "Status do atendimento": [
    "Appointment status",
    "Estado de la cita",
    "Statut du rendez-vous",
    "Terminstatus",
    "Stato appuntamento"
  ],
  "Atendimento já realizado": [
    "Appointment already completed",
    "Cita ya realizada",
    "Rendez-vous déjà terminé",
    "Termin bereits abgeschlossen",
    "Appuntamento già completato"
  ],
  "Desfazer realizado": [
    "Undo completion",
    "Deshacer realización",
    "Annuler la finalisation",
    "Abschluss rückgängig",
    "Annulla completamento"
  ],
  "✓ Marcar como realizado": [
    "✓ Mark completed",
    "✓ Marcar como realizado",
    "✓ Marquer terminé",
    "✓ Als abgeschlossen markieren",
    "✓ Segna completato"
  ],
  "Cliente marcado como faltou": [
    "Client marked as no-show",
    "Cliente marcado como ausente",
    "Client marqué absent",
    "Kunde als nicht erschienen markiert",
    "Cliente segnato assente"
  ],
  "Marcar como faltou": [
    "Mark no-show",
    "Marcar ausencia",
    "Marquer absent",
    "Als nicht erschienen markieren",
    "Segna assente"
  ],
  "Atendimento cancelado": [
    "Appointment canceled",
    "Cita cancelada",
    "Rendez-vous annulé",
    "Termin storniert",
    "Appuntamento annullato"
  ],
  "Cancelar atendimento": [
    "Cancel appointment",
    "Cancelar cita",
    "Annuler le rendez-vous",
    "Termin stornieren",
    "Annulla appuntamento"
  ],
  "Continuidade": [
    "Follow-up",
    "Seguimiento",
    "Suivi",
    "Nachbereitung",
    "Seguito"
  ],
  "Criar retorno": [
    "Create follow-up",
    "Crear seguimiento",
    "Créer un suivi",
    "Folgetermin erstellen",
    "Crea seguito"
  ],
  "Reserve um período indisponível na agenda.": [
    "Block an unavailable period.",
    "Bloquea un período no disponible.",
    "Bloquez une période indisponible.",
    "Nicht verfügbaren Zeitraum sperren.",
    "Blocca un periodo non disponibile."
  ],
  "Data *": [
    "Date *",
    "Fecha *",
    "Date *",
    "Datum *",
    "Data *"
  ],
  "Horário inicial *": [
    "Start time *",
    "Hora inicial *",
    "Heure de début *",
    "Startzeit *",
    "Ora iniziale *"
  ],
  "Horário final *": [
    "End time *",
    "Hora final *",
    "Heure de fin *",
    "Endzeit *",
    "Ora finale *"
  ],
  "Todos os profissionais": [
    "All staff",
    "Todos los profesionales",
    "Tous les professionnels",
    "Alle Mitarbeiter",
    "Tutti i professionisti"
  ],
  "Motivo": [
    "Reason",
    "Motivo",
    "Motif",
    "Grund",
    "Motivo"
  ],
  "Ex: almoço, reunião, compromisso...": [
    "E.g. lunch, meeting, commitment...",
    "Ej.: almuerzo, reunión, compromiso...",
    "Ex. : déjeuner, réunion...",
    "Z. B. Mittagessen, Besprechung...",
    "Es.: pranzo, riunione..."
  ],
  "Cancelar": [
    "Cancel",
    "Cancelar",
    "Annuler",
    "Abbrechen",
    "Annulla"
  ],
  "Salvar bloqueio": [
    "Save blocked time",
    "Guardar bloqueo",
    "Enregistrer le blocage",
    "Sperrzeit speichern",
    "Salva blocco"
  ],
  "Serviço não informado": [
    "Service not specified",
    "Servicio no indicado",
    "Service non renseigné",
    "Leistung nicht angegeben",
    "Servizio non specificato"
  ],
  "Não informado": [
    "Not specified",
    "No indicado",
    "Non renseigné",
    "Nicht angegeben",
    "Non specificato"
  ],
  "Cliente sem nome": [
    "Unnamed client",
    "Cliente sin nombre",
    "Client sans nom",
    "Kunde ohne Namen",
    "Cliente senza nome"
  ],
  "Negócio": [
    "Business",
    "Negocio",
    "Entreprise",
    "Unternehmen",
    "Attività"
  ],
  "Agendamentos": [
    "Appointments",
    "Citas",
    "Rendez-vous",
    "Termine",
    "Appuntamenti"
  ],
  "Resultados": [
    "Results",
    "Resultados",
    "Résultats",
    "Ergebnisse",
    "Risultati"
  ],
  "Sessão expirada. Entre novamente.": [
    "Session expired. Sign in again.",
    "Sesión caducada. Inicia sesión de nuevo.",
    "Session expirée. Reconnectez-vous.",
    "Sitzung abgelaufen. Erneut anmelden.",
    "Sessione scaduta. Accedi di nuovo."
  ],
  "Erro ao atualizar status. Tente novamente.": [
    "Could not update status. Try again.",
    "No se pudo actualizar el estado. Inténtalo de nuevo.",
    "Impossible de mettre à jour le statut. Réessayez.",
    "Status konnte nicht aktualisiert werden. Erneut versuchen.",
    "Impossibile aggiornare lo stato. Riprova."
  ],
  "Status atualizado!": [
    "Status updated!",
    "¡Estado actualizado!",
    "Statut mis à jour !",
    "Status aktualisiert!",
    "Stato aggiornato!"
  ],
  "Cliente sem WhatsApp cadastrado.": [
    "Client has no WhatsApp number.",
    "Cliente sin WhatsApp registrado.",
    "Client sans numéro WhatsApp.",
    "Keine WhatsApp-Nummer hinterlegt.",
    "Cliente senza numero WhatsApp."
  ],
  "Telefone não informado": [
    "Phone not specified",
    "Teléfono no indicado",
    "Téléphone non renseigné",
    "Telefon nicht angegeben",
    "Telefono non specificato"
  ],
  "Contato copiado!": [
    "Contact copied!",
    "¡Contacto copiado!",
    "Contact copié !",
    "Kontakt kopiert!",
    "Contatto copiato!"
  ],
  "Não foi possível copiar": [
    "Could not copy",
    "No se pudo copiar",
    "Impossible de copier",
    "Kopieren fehlgeschlagen",
    "Impossibile copiare"
  ],
  "Preencha data e horários.": [
    "Enter the date and times.",
    "Completa la fecha y las horas.",
    "Renseignez la date et les heures.",
    "Datum und Zeiten eingeben.",
    "Inserisci data e orari."
  ],
  "Horário final deve ser maior que o inicial.": [
    "End time must be after start time.",
    "La hora final debe ser posterior a la inicial.",
    "L’heure de fin doit suivre l’heure de début.",
    "Endzeit muss nach der Startzeit liegen.",
    "L’ora finale deve seguire quella iniziale."
  ],
  "Sessão expirada.": [
    "Session expired.",
    "Sesión caducada.",
    "Session expirée.",
    "Sitzung abgelaufen.",
    "Sessione scaduta."
  ],
  "Erro ao bloquear horário.": [
    "Could not block time.",
    "No se pudo bloquear el horario.",
    "Impossible de bloquer le créneau.",
    "Zeit konnte nicht gesperrt werden.",
    "Impossibile bloccare l’orario."
  ],
  "Horário bloqueado com sucesso.": [
    "Time blocked successfully.",
    "Horario bloqueado correctamente.",
    "Créneau bloqué.",
    "Zeit erfolgreich gesperrt.",
    "Orario bloccato."
  ],
  "Não foi possível verificar os profissionais. Atualize a página.": [
    "Could not verify staff. Reload the page.",
    "No se pudieron verificar los profesionales. Recarga la página.",
    "Impossible de vérifier les professionnels. Actualisez la page.",
    "Mitarbeiter konnten nicht geprüft werden. Seite neu laden.",
    "Impossibile verificare i professionisti. Ricarica la pagina."
  ],
  "Não foi possível verificar os serviços. Atualize a página.": [
    "Could not verify services. Reload the page.",
    "No se pudieron verificar los servicios. Recarga la página.",
    "Impossible de vérifier les services. Actualisez la page.",
    "Leistungen konnten nicht geprüft werden. Seite neu laden.",
    "Impossibile verificare i servizi. Ricarica la pagina."
  ],
  "Cadastre e ative pelo menos um serviço antes de disponibilizar o agendamento online.": [
    "Add and enable at least one service before enabling online booking.",
    "Añade y activa al menos un servicio antes de activar reservas online.",
    "Ajoutez et activez au moins un service avant la réservation en ligne.",
    "Vor Online-Buchungen mindestens eine Leistung hinzufügen und aktivieren.",
    "Aggiungi e attiva almeno un servizio prima delle prenotazioni online."
  ],
  "Cadastre e ative pelo menos um profissional antes de disponibilizar o agendamento online.": [
    "Add and enable at least one staff member before enabling online booking.",
    "Añade y activa al menos un profesional antes de activar reservas online.",
    "Ajoutez et activez au moins un professionnel avant la réservation en ligne.",
    "Vor Online-Buchungen mindestens einen Mitarbeiter hinzufügen und aktivieren.",
    "Aggiungi e attiva almeno un professionista prima delle prenotazioni online."
  ],
  "Sua sessão mudou. Recarregue a página antes de salvar.": [
    "Your session changed. Reload before saving.",
    "Tu sesión cambió. Recarga antes de guardar.",
    "Votre session a changé. Actualisez avant d’enregistrer.",
    "Ihre Sitzung hat sich geändert. Vor dem Speichern neu laden.",
    "La sessione è cambiata. Ricarica prima di salvare."
  ],
  "Não foi possível salvar. Verifique se a nova coluna foi criada no Supabase.": [
    "Could not save. Check the database setup.",
    "No se pudo guardar. Comprueba la configuración de la base de datos.",
    "Impossible d’enregistrer. Vérifiez la base de données.",
    "Speichern fehlgeschlagen. Datenbankkonfiguration prüfen.",
    "Impossibile salvare. Verifica la configurazione del database."
  ],
  "Configuração da agenda pública salva!": [
    "Online booking settings saved!",
    "¡Configuración de reservas guardada!",
    "Paramètres de réservation enregistrés !",
    "Online-Buchungseinstellungen gespeichert!",
    "Impostazioni prenotazioni salvate!"
  ],
  "Não foi possível salvar a configuração. Tente novamente.": [
    "Could not save settings. Try again.",
    "No se pudo guardar la configuración. Inténtalo de nuevo.",
    "Impossible d’enregistrer les paramètres. Réessayez.",
    "Einstellungen konnten nicht gespeichert werden. Erneut versuchen.",
    "Impossibile salvare le impostazioni. Riprova."
  ],
  "Confirma que este atendimento foi realizado? Ele entrará no resumo financeiro de serviços realizados.": [
    "Confirm completion? This appointment will be included in the financial summary.",
    "¿Confirmas que se realizó la cita? Se incluirá en el resumen financiero.",
    "Confirmer la réalisation ? Ce rendez-vous sera inclus dans le bilan financier.",
    "Abschluss bestätigen? Der Termin wird in der Finanzübersicht erfasst.",
    "Confermi il completamento? L’appuntamento sarà incluso nel riepilogo finanziario."
  ],
  "Desfazer realizado e voltar o atendimento para pendente? O resumo financeiro será recalculado.": [
    "Undo completion and return to pending? The financial summary will be recalculated.",
    "¿Deshacer y volver a pendiente? Se recalculará el resumen financiero.",
    "Annuler la finalisation et revenir en attente ? Le bilan financier sera recalculé.",
    "Abschluss rückgängig machen? Die Finanzübersicht wird neu berechnet.",
    "Annullare il completamento e tornare in attesa? Il riepilogo finanziario verrà ricalcolato."
  ],
  "Desfazer realizado e voltar o atendimento para pendente?": [
    "Undo completion and return to pending?",
    "¿Deshacer y volver a pendiente?",
    "Annuler la finalisation et revenir en attente ?",
    "Abschluss rückgängig machen und auf ausstehend setzen?",
    "Annullare il completamento e tornare in attesa?"
  ],
  "Deseja desfazer o status de realizado e voltar este atendimento para pendente?": [
    "Undo completion and return to pending?",
    "¿Deshacer y volver a pendiente?",
    "Annuler la finalisation et revenir en attente ?",
    "Abschluss rückgängig machen und auf ausstehend setzen?",
    "Annullare il completamento e tornare in attesa?"
  ],
  "Configurações": [
    "Settings",
    "Configuración",
    "Paramètres",
    "Einstellungen",
    "Impostazioni"
  ]
}
const indices: Record<Exclude<Idioma,'pt-BR'>,number> = {'en-US':0,'es-ES':1,'fr-FR':2,'de-DE':3,'it-IT':4}
export function agenda40Texto(idioma:Idioma,texto:string):string { return idioma==='pt-BR'?texto:textos[texto]?.[indices[idioma]]??texto }
