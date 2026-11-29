import type { Idioma } from './idiomas'
const textos: Record<string,[string,string,string,string,string]> = {
  "Serviços": [
    "Services",
    "Servicios",
    "Services",
    "Dienstleistungen",
    "Servizi"
  ],
  "serviços": [
    "services",
    "servicios",
    "services",
    "Dienstleistungen",
    "servizi"
  ],
  "ativos": [
    "active",
    "activos",
    "actifs",
    "aktiv",
    "attivi"
  ],
  "Profissionais": [
    "Professionals",
    "Profesionales",
    "Professionnels",
    "Fachkräfte",
    "Professionisti"
  ],
  "Agenda e horários": [
    "Schedule and hours",
    "Agenda y horarios",
    "Agenda et horaires",
    "Terminplan und Zeiten",
    "Agenda e orari"
  ],
  "Organize seus serviços e preços.": [
    "Manage your services and prices.",
    "Organiza tus servicios y precios.",
    "Gérez vos services et tarifs.",
    "Verwalten Sie Leistungen und Preise.",
    "Organizza servizi e prezzi."
  ],
  "Organize sua equipe de atendimento.": [
    "Manage your service team.",
    "Organiza tu equipo de atención.",
    "Organisez votre équipe.",
    "Verwalten Sie Ihr Team.",
    "Organizza il tuo team."
  ],
  "Responsável pelos atendimentos.": [
    "Person responsible for appointments.",
    "Responsable de las citas.",
    "Responsable des rendez-vous.",
    "Für Termine zuständige Person.",
    "Responsabile degli appuntamenti."
  ],
  "Novo servico": [
    "New service",
    "Nuevo servicio",
    "Nouveau service",
    "Neue Leistung",
    "Nuovo servizio"
  ],
  "Editar servico": [
    "Edit service",
    "Editar servicio",
    "Modifier le service",
    "Leistung bearbeiten",
    "Modifica servizio"
  ],
  "Nome do servico *": [
    "Service name *",
    "Nombre del servicio *",
    "Nom du service *",
    "Leistungsname *",
    "Nome del servizio *"
  ],
  "Valor (R$)": [
    "Price (R$)",
    "Precio (R$)",
    "Prix (R$)",
    "Preis (R$)",
    "Prezzo (R$)"
  ],
  "— opcional": [
    "— optional",
    "— opcional",
    "— facultatif",
    "— optional",
    "— facoltativo"
  ],
  "Duracao": [
    "Duration",
    "Duración",
    "Durée",
    "Dauer",
    "Durata"
  ],
  "Profissionais que realizam esse servico": [
    "Service providers",
    "Profesionales que prestan este servicio",
    "Professionnels assurant ce service",
    "Zuständige Fachkräfte",
    "Professionisti del servizio"
  ],
  "Nenhum profissional cadastrado ainda.": [
    "No professionals yet.",
    "Aún no hay profesionales.",
    "Aucun professionnel pour le moment.",
    "Noch keine Fachkräfte.",
    "Nessun professionista registrato."
  ],
  "Descricao (opcional)": [
    "Description (optional)",
    "Descripción (opcional)",
    "Description (facultative)",
    "Beschreibung (optional)",
    "Descrizione (facoltativa)"
  ],
  "Salvar servico": [
    "Save service",
    "Guardar servicio",
    "Enregistrer le service",
    "Leistung speichern",
    "Salva servizio"
  ],
  "Novo profissional": [
    "New professional",
    "Nuevo profesional",
    "Nouveau professionnel",
    "Neue Fachkraft",
    "Nuovo professionista"
  ],
  "Editar profissional": [
    "Edit professional",
    "Editar profesional",
    "Modifier le professionnel",
    "Fachkraft bearbeiten",
    "Modifica professionista"
  ],
  "Adicionar profissional": [
    "Add professional",
    "Añadir profesional",
    "Ajouter un professionnel",
    "Fachkraft hinzufügen",
    "Aggiungi professionista"
  ],
  "Cadastrar responsável": [
    "Add responsible person",
    "Registrar responsable",
    "Ajouter un responsable",
    "Verantwortliche Person hinzufügen",
    "Aggiungi responsabile"
  ],
  "Adicionar primeiro profissional": [
    "Add first professional",
    "Añadir primer profesional",
    "Ajouter le premier professionnel",
    "Erste Fachkraft hinzufügen",
    "Aggiungi primo professionista"
  ],
  "Nome *": [
    "Name *",
    "Nombre *",
    "Nom *",
    "Name *",
    "Nome *"
  ],
  "Nome completo...": [
    "Full name...",
    "Nombre completo...",
    "Nom complet...",
    "Vollständiger Name...",
    "Nome completo..."
  ],
  "Cargo / Função": [
    "Role",
    "Cargo / función",
    "Fonction",
    "Funktion",
    "Ruolo"
  ],
  "Foto do profissional (opcional)": [
    "Photo (optional)",
    "Foto (opcional)",
    "Photo (facultative)",
    "Foto (optional)",
    "Foto (facoltativa)"
  ],
  "Clique para enviar uma foto": [
    "Upload a photo",
    "Subir una foto",
    "Importer une photo",
    "Foto hochladen",
    "Carica una foto"
  ],
  "Proporção 1:1 · JPG, PNG ou WEBP · Máx. 3 MB": [
    "1:1 ratio · JPG, PNG or WEBP · Max. 3 MB",
    "Proporción 1:1 · JPG, PNG o WEBP · Máx. 3 MB",
    "Format 1:1 · JPG, PNG ou WEBP · Max. 3 Mo",
    "Format 1:1 · JPG, PNG oder WEBP · Max. 3 MB",
    "Formato 1:1 · JPG, PNG o WEBP · Max. 3 MB"
  ],
  "Contato (opcional)": [
    "Contact (optional)",
    "Contacto (opcional)",
    "Contact (facultatif)",
    "Kontakt (optional)",
    "Contatto (facoltativo)"
  ],
  "Profissional ativo": [
    "Active professional",
    "Profesional activo",
    "Professionnel actif",
    "Fachkraft aktiv",
    "Professionista attivo"
  ],
  "Profissionais cadastrados": [
    "Registered professionals",
    "Profesionales registrados",
    "Professionnels inscrits",
    "Registrierte Fachkräfte",
    "Professionisti registrati"
  ],
  "Profissionais cadastrados:": [
    "Registered professionals:",
    "Profesionales registrados:",
    "Professionnels inscrits :",
    "Registrierte Fachkräfte:",
    "Professionisti registrati:"
  ],
  "Para alterar o profissional, use Editar abaixo.": [
    "To change the professional, select Edit below.",
    "Para cambiar el profesional, pulsa Editar.",
    "Pour modifier le professionnel, cliquez sur Modifier.",
    "Zum Ändern wählen Sie Bearbeiten.",
    "Per modificare, seleziona Modifica."
  ],
  "Nenhum profissional cadastrado": [
    "No professionals registered",
    "No hay profesionales registrados",
    "Aucun professionnel inscrit",
    "Keine Fachkräfte registriert",
    "Nessun professionista registrato"
  ],
  "Nenhum profissional encontrado": [
    "No professionals found",
    "No se encontraron profesionales",
    "Aucun professionnel trouvé",
    "Keine Fachkräfte gefunden",
    "Nessun professionista trovato"
  ],
  "Nenhum servico cadastrado": [
    "No services found",
    "No hay servicios",
    "Aucun service trouvé",
    "Keine Leistungen gefunden",
    "Nessun servizio trovato"
  ],
  "Cadastre um serviço para começar.": [
    "Add a service to get started.",
    "Añade un servicio para empezar.",
    "Ajoutez un service pour commencer.",
    "Fügen Sie eine Leistung hinzu.",
    "Aggiungi un servizio per iniziare."
  ],
  "Tente outro termo.": [
    "Try another search.",
    "Prueba otro término.",
    "Essayez un autre terme.",
    "Versuchen Sie einen anderen Suchbegriff.",
    "Prova un altro termine."
  ],
  "Cadastre o responsável pelos serviços e agendamentos online.": [
    "Add the person responsible for services and online bookings.",
    "Registra al responsable de los servicios y citas en línea.",
    "Ajoutez le responsable des services et réservations.",
    "Fügen Sie die für Online-Termine zuständige Person hinzu.",
    "Aggiungi il responsabile dei servizi e delle prenotazioni."
  ],
  "Cadastre profissionais para organizar agenda, serviços, horários e atendimentos.": [
    "Add professionals to manage appointments and services.",
    "Registra profesionales para gestionar citas y servicios.",
    "Ajoutez des professionnels pour gérer les rendez-vous et services.",
    "Fügen Sie Fachkräfte für Termine und Leistungen hinzu.",
    "Aggiungi professionisti per gestire appuntamenti e servizi."
  ],
  "Buscar profissional, função ou cargo...": [
    "Search professionals or roles...",
    "Buscar profesional o cargo...",
    "Rechercher un professionnel ou une fonction...",
    "Fachkraft oder Funktion suchen...",
    "Cerca professionista o ruolo..."
  ],
  "Buscar servico, categoria ou profissional...": [
    "Search services, categories or professionals...",
    "Buscar servicio, categoría o profesional...",
    "Rechercher service, catégorie ou professionnel...",
    "Leistung, Kategorie oder Fachkraft suchen...",
    "Cerca servizio, categoria o professionista..."
  ],
  "Todos os profissionais": [
    "All professionals",
    "Todos los profesionales",
    "Tous les professionnels",
    "Alle Fachkräfte",
    "Tutti i professionisti"
  ],
  "Gratuito": [
    "Free",
    "Gratis",
    "Gratuit",
    "Kostenlos",
    "Gratuito"
  ],
  "Voltar à agenda": [
    "Back to schedule",
    "Volver a la agenda",
    "Retour à l’agenda",
    "Zurück zum Terminplan",
    "Torna all’agenda"
  ],
  "← Voltar à agenda": [
    "← Back to schedule",
    "← Volver a la agenda",
    "← Retour à l’agenda",
    "← Zurück zum Terminplan",
    "← Torna all’agenda"
  ],
  "Defina sua disponibilidade.": [
    "Set your availability.",
    "Define tu disponibilidad.",
    "Définissez vos disponibilités.",
    "Legen Sie Ihre Verfügbarkeit fest.",
    "Imposta la tua disponibilità."
  ],
  "Dias e horários de atendimento": [
    "Working days and hours",
    "Días y horarios de atención",
    "Jours et horaires de travail",
    "Arbeitstage und Arbeitszeiten",
    "Giorni e orari di lavoro"
  ],
  "Configurações da agenda": [
    "Schedule settings",
    "Configuración de agenda",
    "Paramètres de l’agenda",
    "Termineinstellungen",
    "Impostazioni agenda"
  ],
  "Intervalo entre horários": [
    "Time slot interval",
    "Intervalo entre horarios",
    "Intervalle des créneaux",
    "Zeitfensterintervall",
    "Intervallo tra orari"
  ],
  "Antecedência mínima": [
    "Minimum notice",
    "Antelación mínima",
    "Délai minimum",
    "Mindestvorlauf",
    "Preavviso minimo"
  ],
  "Abertura geral": [
    "Default opening time",
    "Apertura general",
    "Ouverture par défaut",
    "Standard-Öffnungszeit",
    "Apertura predefinita"
  ],
  "Fechamento geral": [
    "Default closing time",
    "Cierre general",
    "Fermeture par défaut",
    "Standard-Schließzeit",
    "Chiusura predefinita"
  ],
  "Salvar agenda": [
    "Save schedule",
    "Guardar agenda",
    "Enregistrer l’agenda",
    "Terminplan speichern",
    "Salva agenda"
  ],
  "Sem duração": [
    "No duration",
    "Sin duración",
    "Sans durée",
    "Ohne Dauer",
    "Senza durata"
  ],
  "Sem restrição": [
    "No restriction",
    "Sin restricción",
    "Sans restriction",
    "Keine Einschränkung",
    "Nessuna restrizione"
  ],
  "1 hora": [
    "1 hour",
    "1 hora",
    "1 heure",
    "1 Stunde",
    "1 ora"
  ],
  "1 hora antes": [
    "1 hour before",
    "1 hora antes",
    "1 heure avant",
    "1 Stunde vorher",
    "1 ora prima"
  ],
  "2 horas antes": [
    "2 hours before",
    "2 horas antes",
    "2 heures avant",
    "2 Stunden vorher",
    "2 ore prima"
  ],
  "4 horas antes": [
    "4 hours before",
    "4 horas antes",
    "4 heures avant",
    "4 Stunden vorher",
    "4 ore prima"
  ],
  "1 dia antes": [
    "1 day before",
    "1 día antes",
    "1 jour avant",
    "1 Tag vorher",
    "1 giorno prima"
  ],
  "Dom": [
    "Sun",
    "Dom",
    "Dim",
    "So",
    "Dom"
  ],
  "Seg": [
    "Mon",
    "Lun",
    "Lun",
    "Mo",
    "Lun"
  ],
  "Ter": [
    "Tue",
    "Mar",
    "Mar",
    "Di",
    "Mar"
  ],
  "Qua": [
    "Wed",
    "Mié",
    "Mer",
    "Mi",
    "Mer"
  ],
  "Qui": [
    "Thu",
    "Jue",
    "Jeu",
    "Do",
    "Gio"
  ],
  "Sex": [
    "Fri",
    "Vie",
    "Ven",
    "Fr",
    "Ven"
  ],
  "Sáb": [
    "Sat",
    "Sáb",
    "Sam",
    "Sa",
    "Sab"
  ],
  "até": [
    "to",
    "a",
    "à",
    "bis",
    "alle"
  ],
  "de": [
    "of",
    "de",
    "sur",
    "von",
    "di"
  ],
  "Resumo financeiro dos atendimentos": [
    "Appointment financial summary",
    "Resumen financiero de citas",
    "Bilan financier des rendez-vous",
    "Finanzübersicht der Termine",
    "Riepilogo economico degli appuntamenti"
  ],
  "Valores dos procedimentos marcados como realizados. Não representa pagamentos recebidos.": [
    "Values of completed services, not payments received.",
    "Valores de servicios realizados, no pagos recibidos.",
    "Montants des prestations réalisées, pas des paiements reçus.",
    "Werte erbrachter Leistungen, keine Zahlungseingänge.",
    "Valori dei servizi eseguiti, non pagamenti ricevuti."
  ],
  "Consultar mês": [
    "Choose month",
    "Consultar mes",
    "Choisir le mois",
    "Monat auswählen",
    "Seleziona mese"
  ],
  "Mês e ano (últimos 24 meses)": [
    "Month and year (last 24 months)",
    "Mes y año (últimos 24 meses)",
    "Mois et année (24 derniers mois)",
    "Monat und Jahr (letzte 24 Monate)",
    "Mese e anno (ultimi 24 mesi)"
  ],
  "Consultando atendimentos...": [
    "Loading appointments...",
    "Consultando citas...",
    "Chargement des rendez-vous...",
    "Termine werden geladen...",
    "Caricamento appuntamenti..."
  ],
  "Atendimentos realizados": [
    "Completed appointments",
    "Citas realizadas",
    "Rendez-vous effectués",
    "Abgeschlossene Termine",
    "Appuntamenti completati"
  ],
  "Valor dos serviços realizados": [
    "Value of completed services",
    "Valor de servicios realizados",
    "Montant des prestations réalisées",
    "Wert erbrachter Leistungen",
    "Valore dei servizi eseguiti"
  ],
  "Nenhum atendimento realizado neste período.": [
    "No completed appointments in this period.",
    "No hay citas realizadas en este período.",
    "Aucun rendez-vous effectué sur cette période.",
    "Keine abgeschlossenen Termine in diesem Zeitraum.",
    "Nessun appuntamento completato nel periodo."
  ],
  "Procedimento": [
    "Service",
    "Servicio",
    "Prestation",
    "Leistung",
    "Servizio"
  ],
  "Qtd.": [
    "Qty.",
    "Cant.",
    "Qté",
    "Anz.",
    "Qtà"
  ],
  "Valor": [
    "Amount",
    "Importe",
    "Montant",
    "Betrag",
    "Importo"
  ],
  "Mês": [
    "Month",
    "Mes",
    "Mois",
    "Monat",
    "Mese"
  ],
  "Atenção:": [
    "Note:",
    "Atención:",
    "Attention :",
    "Hinweis:",
    "Attenzione:"
  ],
  "atendimento(s) sem valor registrado não foram somados. O total monetário é parcial.": [
    "appointment(s) without a recorded amount were excluded. The total is partial.",
    "cita(s) sin importe registrado no se sumaron. El total es parcial.",
    "rendez-vous sans montant enregistré exclus. Le total est partiel.",
    "Termine ohne erfassten Betrag wurden nicht summiert. Die Summe ist unvollständig.",
    "appuntamenti senza importo registrato esclusi. Il totale è parziale."
  ],
  "atendimento(s) usam o preço atual do cadastro do serviço. Alterações de preço podem modificar esses totais históricos; não são valores congelados na data do atendimento.": [
    "appointment(s) use the current service price. Price changes may affect historical totals; these amounts were not fixed at the appointment date.",
    "cita(s) usan el precio actual del servicio. Los cambios pueden modificar los totales históricos; no son importes fijados en la fecha de la cita.",
    "rendez-vous utilisent le tarif actuel. Les changements peuvent modifier les totaux historiques ; les montants ne sont pas figés à la date du rendez-vous.",
    "Termine verwenden den aktuellen Preis. Preisänderungen können historische Summen ändern; die Beträge wurden nicht zum Terminzeitpunkt fixiert.",
    "appuntamenti usano il prezzo corrente. Le variazioni possono modificare i totali storici; gli importi non sono fissati alla data dell’appuntamento."
  ],
  "Serviço não identificado": [
    "Unidentified service",
    "Servicio no identificado",
    "Service non identifié",
    "Unbekannte Leistung",
    "Servizio non identificato"
  ],
  "Deixe vazio para retornos, avaliações ou atendimentos sem cobrança.": [
    "Leave blank for free visits or assessments.",
    "Deja vacío para citas o evaluaciones gratuitas.",
    "Laissez vide pour les visites gratuites.",
    "Für kostenlose Termine leer lassen.",
    "Lascia vuoto per visite gratuite."
  ],
  "Detalhes extras sobre o servico ou procedimento...": [
    "Additional service details...",
    "Detalles adicionales del servicio...",
    "Détails supplémentaires du service...",
    "Weitere Leistungsdetails...",
    "Dettagli aggiuntivi del servizio..."
  ],
  "Ex: Alongamento de unhas, Design de sobrancelhas, Limpeza de pele...": [
    "e.g. manicure, facial, brow styling...",
    "Ej.: manicura, limpieza facial...",
    "Ex. : manucure, soin du visage...",
    "Z. B. Maniküre, Gesichtsbehandlung...",
    "Es. manicure, trattamento viso..."
  ],
  "Ex: Cabeleireiro, Dentista, Esteticista...": [
    "e.g. stylist, dentist, beautician...",
    "Ej.: peluquero, dentista, esteticista...",
    "Ex. : coiffeur, dentiste, esthéticien...",
    "Z. B. Friseur, Zahnarzt, Kosmetiker...",
    "Es. parrucchiere, dentista, estetista..."
  ],
  "Opções adicionais": [
    "Additional options",
    "Opciones adicionales",
    "Options supplémentaires",
    "Weitere Optionen",
    "Opzioni aggiuntive"
  ],
  "E-mail de acesso": [
    "Login email",
    "Correo de acceso",
    "E-mail de connexion",
    "Login-E-Mail",
    "E-mail di accesso"
  ],
  "Senha temporária": [
    "Temporary password",
    "Contraseña temporal",
    "Mot de passe temporaire",
    "Temporäres Passwort",
    "Password temporanea"
  ],
  "Entendi, já anotei": [
    "I have saved it",
    "Ya lo he anotado",
    "Je l’ai noté",
    "Ich habe es notiert",
    "L’ho annotato"
  ],
  "🔑 Acesso criado para": [
    "🔑 Access created for",
    "🔑 Acceso creado para",
    "🔑 Accès créé pour",
    "🔑 Zugang erstellt für",
    "🔑 Accesso creato per"
  ],
  "🔑 Criar acesso": [
    "🔑 Create access",
    "🔑 Crear acceso",
    "🔑 Créer un accès",
    "🔑 Zugang erstellen",
    "🔑 Crea accesso"
  ],
  "✏ Editar": [
    "Edit",
    "Editar",
    "Modifier",
    "Bearbeiten",
    "Modifica"
  ],
  "Copie e envie esses dados com segurança. Por segurança, a senha não ficará salva em lugar nenhum — se perder, será necessário gerar um novo acesso.": [
    "Copy and share these details securely. The password will not be stored here; if lost, a new access must be created.",
    "Copia y envía estos datos de forma segura. La contraseña no se guardará aquí; si se pierde, crea un nuevo acceso.",
    "Copiez et transmettez ces données de manière sécurisée. Le mot de passe ne sera pas conservé ici ; en cas de perte, créez un nouvel accès.",
    "Kopieren und teilen Sie diese Daten sicher. Das Passwort wird hier nicht gespeichert; bei Verlust muss ein neuer Zugang erstellt werden.",
    "Copia e invia questi dati in modo sicuro. La password non verrà conservata qui; se persa, crea un nuovo accesso."
  ],
  "A profissional poderá alterar essa senha após o primeiro acesso, em \"Alterar senha\" no menu dela.": [
    "The professional can change the password after the first login.",
    "El profesional puede cambiar la contraseña tras el primer acceso.",
    "Le professionnel peut modifier le mot de passe après la première connexion.",
    "Die Fachkraft kann das Passwort nach der ersten Anmeldung ändern.",
    "Il professionista può cambiare la password dopo il primo accesso."
  ],
  "Criando...": [
    "Creating...",
    "Creando...",
    "Création...",
    "Wird erstellt...",
    "Creazione..."
  ],
  "Profissionais disponíveis a partir do Plano Agenda.": [
    "Professionals available from the Agenda plan.",
    "Profesionales disponibles desde el plan Agenda.",
    "Professionnels disponibles dès le forfait Agenda.",
    "Fachkräfte ab dem Agenda-Tarif verfügbar.",
    "Professionisti disponibili dal piano Agenda."
  ],
  "Cadastre o responsável pelos agendamentos no plano Agenda, Loja ou Pro. Financeiro e gestão administrativa exigem outros recursos.": [
    "Add the appointment manager with Agenda, Loja or Pro. Other features require suitable plans.",
    "Registra al responsable con Agenda, Loja o Pro. Otras funciones requieren planes adecuados.",
    "Ajoutez un responsable avec Agenda, Loja ou Pro. Les autres fonctions nécessitent un forfait adapté.",
    "Fügen Sie eine zuständige Person mit Agenda, Loja oder Pro hinzu. Weitere Funktionen erfordern passende Tarife.",
    "Aggiungi un responsabile con Agenda, Loja o Pro. Altre funzioni richiedono piani adeguati."
  ],
  "Este recurso está disponível no Plano Profissional.": [
    "This feature requires an eligible plan.",
    "Esta función requiere un plan compatible.",
    "Cette fonction nécessite un forfait compatible.",
    "Diese Funktion erfordert einen geeigneten Tarif.",
    "Questa funzione richiede un piano compatibile."
  ],
  "Sua MiniPage está ativa, mas agenda, clientes, financeiro e relatórios fazem parte de um plano com mais recursos.": [
    "Your MiniPage is active. Upgrade for scheduling features.",
    "Tu MiniPage está activa. Mejora tu plan para gestionar citas.",
    "Votre MiniPage est active. Changez de forfait pour gérer les rendez-vous.",
    "Ihre MiniPage ist aktiv. Ein Upgrade ermöglicht Terminverwaltung.",
    "La tua MiniPage è attiva. Passa a un piano con agenda."
  ],
  "Informe o nome do servico.": [
    "Enter the service name.",
    "Introduce el nombre del servicio.",
    "Saisissez le nom du service.",
    "Geben Sie den Leistungsnamen ein.",
    "Inserisci il nome del servizio."
  ],
  "Selecione pelo menos um profissional para este servico.": [
    "Select at least one professional for this service.",
    "Selecciona al menos un profesional.",
    "Sélectionnez au moins un professionnel.",
    "Wählen Sie mindestens eine Fachkraft.",
    "Seleziona almeno un professionista."
  ],
  "Erro ao salvar servico.": [
    "Could not save service.",
    "No se pudo guardar el servicio.",
    "Impossible d’enregistrer le service.",
    "Leistung konnte nicht gespeichert werden.",
    "Impossibile salvare il servizio."
  ],
  "Servico atualizado!": [
    "Service updated!",
    "¡Servicio actualizado!",
    "Service mis à jour !",
    "Leistung aktualisiert!",
    "Servizio aggiornato!"
  ],
  "Servico cadastrado!": [
    "Service added!",
    "¡Servicio registrado!",
    "Service ajouté !",
    "Leistung hinzugefügt!",
    "Servizio aggiunto!"
  ],
  "Excluir este servico?": [
    "Delete this service?",
    "¿Eliminar este servicio?",
    "Supprimer ce service ?",
    "Diese Leistung löschen?",
    "Eliminare questo servizio?"
  ],
  "Agenda salva com sucesso!": [
    "Schedule saved!",
    "¡Agenda guardada!",
    "Agenda enregistré !",
    "Terminplan gespeichert!",
    "Agenda salvata!"
  ],
  "A sessão mudou. Recarregue a página antes de salvar.": [
    "Session changed. Reload before saving.",
    "La sesión cambió. Recarga antes de guardar.",
    "La session a changé. Rechargez avant d’enregistrer.",
    "Sitzung geändert. Vor dem Speichern neu laden.",
    "Sessione cambiata. Ricarica prima di salvare."
  ],
  "Erro ao salvar: ": [
    "Could not save: ",
    "Error al guardar: ",
    "Erreur d’enregistrement : ",
    "Speicherfehler: ",
    "Errore di salvataggio: "
  ],
  "Complete o perfil do negócio antes de cadastrar profissionais.": [
    "Complete your business profile first.",
    "Completa primero el perfil del negocio.",
    "Complétez d’abord le profil de votre entreprise.",
    "Vervollständigen Sie zuerst Ihr Geschäftsprofil.",
    "Completa prima il profilo dell’attività."
  ],
  "O limite do seu plano foi atingido. Voce pode editar o responsavel cadastrado.": [
    "Plan limit reached. You can edit the existing professional.",
    "Límite del plan alcanzado. Puedes editar el responsable.",
    "Limite du forfait atteinte. Vous pouvez modifier le responsable.",
    "Tariflimit erreicht. Sie können die vorhandene Fachkraft bearbeiten.",
    "Limite del piano raggiunto. Puoi modificare il responsabile."
  ],
  "⚠ Informe o nome.": [
    "Enter a name.",
    "Introduce un nombre.",
    "Saisissez un nom.",
    "Geben Sie einen Namen ein.",
    "Inserisci un nome."
  ],
  "⚠ Perfil do negócio não encontrado. Salve o perfil primeiro.": [
    "Business profile not found. Save your profile first.",
    "Perfil no encontrado. Guárdalo primero.",
    "Profil introuvable. Enregistrez-le d’abord.",
    "Geschäftsprofil nicht gefunden. Speichern Sie es zuerst.",
    "Profilo non trovato. Salvalo prima."
  ],
  "Seu plano nao permite cadastrar profissionais.": [
    "Your plan does not allow adding professionals.",
    "Tu plan no permite registrar profesionales.",
    "Votre forfait ne permet pas d’ajouter des professionnels.",
    "Ihr Tarif erlaubt keine Fachkräfte.",
    "Il piano non consente di aggiungere professionisti."
  ],
  "Sessao expirada. Entre novamente.": [
    "Session expired. Sign in again.",
    "Sesión caducada. Inicia sesión de nuevo.",
    "Session expirée. Reconnectez-vous.",
    "Sitzung abgelaufen. Erneut anmelden.",
    "Sessione scaduta. Accedi di nuovo."
  ],
  "Sessao expirada.": [
    "Session expired.",
    "Sesión caducada.",
    "Session expirée.",
    "Sitzung abgelaufen.",
    "Sessione scaduta."
  ],
  "Sessão expirada. Faça login novamente.": [
    "Session expired. Sign in again.",
    "Sesión caducada. Inicia sesión de nuevo.",
    "Session expirée. Reconnectez-vous.",
    "Sitzung abgelaufen. Erneut anmelden.",
    "Sessione scaduta. Accedi di nuovo."
  ],
  "Nao foi possivel conferir o limite de profissionais. Tente novamente.": [
    "Could not check the professional limit. Try again.",
    "No se pudo verificar el límite. Inténtalo de nuevo.",
    "Impossible de vérifier la limite. Réessayez.",
    "Limit konnte nicht geprüft werden. Erneut versuchen.",
    "Impossibile verificare il limite. Riprova."
  ],
  "Profissional atualizado! ✓": [
    "Professional updated! ✓",
    "¡Profesional actualizado! ✓",
    "Professionnel mis à jour ! ✓",
    "Fachkraft aktualisiert! ✓",
    "Professionista aggiornato! ✓"
  ],
  "Profissional cadastrado! ✓": [
    "Professional added! ✓",
    "¡Profesional registrado! ✓",
    "Professionnel ajouté ! ✓",
    "Fachkraft hinzugefügt! ✓",
    "Professionista aggiunto! ✓"
  ],
  "Nao foi possivel remover o profissional.": [
    "Could not remove professional.",
    "No se pudo eliminar el profesional.",
    "Impossible de supprimer le professionnel.",
    "Fachkraft konnte nicht gelöscht werden.",
    "Impossibile rimuovere il professionista."
  ],
  "Removido.": [
    "Removed.",
    "Eliminado.",
    "Supprimé.",
    "Entfernt.",
    "Rimosso."
  ],
  "Nao foi possivel alterar o status.": [
    "Could not change status.",
    "No se pudo cambiar el estado.",
    "Impossible de modifier le statut.",
    "Status konnte nicht geändert werden.",
    "Impossibile modificare lo stato."
  ],
  "Profissional desativado.": [
    "Professional disabled.",
    "Profesional desactivado.",
    "Professionnel désactivé.",
    "Fachkraft deaktiviert.",
    "Professionista disattivato."
  ],
  "Profissional ativado.": [
    "Professional enabled.",
    "Profesional activado.",
    "Professionnel activé.",
    "Fachkraft aktiviert.",
    "Professionista attivato."
  ],
  "Login individual para profissionais está disponível no Plano Equipe.": [
    "Individual professional login is available on the Team plan.",
    "El acceso individual está disponible en el plan Equipe.",
    "La connexion individuelle est disponible avec le forfait Equipe.",
    "Einzelzugänge sind im Equipe-Tarif verfügbar.",
    "L’accesso individuale è disponibile nel piano Equipe."
  ],
  "⚠ Informe um e-mail válido.": [
    "Enter a valid email.",
    "Introduce un correo válido.",
    "Saisissez un e-mail valide.",
    "Geben Sie eine gültige E-Mail ein.",
    "Inserisci un’e-mail valida."
  ],
  "Erro ao criar acesso.": [
    "Could not create access.",
    "No se pudo crear el acceso.",
    "Impossible de créer l’accès.",
    "Zugang konnte nicht erstellt werden.",
    "Impossibile creare l’accesso."
  ],
  "Erro ao criar acesso. Tente novamente.": [
    "Could not create access. Try again.",
    "No se pudo crear el acceso. Inténtalo de nuevo.",
    "Impossible de créer l’accès. Réessayez.",
    "Zugang konnte nicht erstellt werden. Erneut versuchen.",
    "Impossibile creare l’accesso. Riprova."
  ],
  "Erro ao atualizar: ": [
    "Update failed: ",
    "Error al actualizar: ",
    "Erreur de mise à jour : ",
    "Aktualisierungsfehler: ",
    "Errore di aggiornamento: "
  ],
  "Erro ao cadastrar: ": [
    "Could not add: ",
    "Error al registrar: ",
    "Erreur d’ajout : ",
    "Fehler beim Hinzufügen: ",
    "Errore di registrazione: "
  ],
  "Não foi possível consultar o resumo. Entre novamente na sua conta.": [
    "Could not load the summary. Sign in again.",
    "No se pudo consultar el resumen. Vuelve a iniciar sesión.",
    "Impossible de consulter le bilan. Reconnectez-vous.",
    "Übersicht konnte nicht geladen werden. Erneut anmelden.",
    "Impossibile consultare il riepilogo. Accedi di nuovo."
  ],
  "Selecione um mês dos últimos 24 meses.": [
    "Select a month from the last 24 months.",
    "Selecciona un mes de los últimos 24 meses.",
    "Sélectionnez un mois des 24 derniers mois.",
    "Wählen Sie einen Monat der letzten 24 Monate.",
    "Seleziona un mese degli ultimi 24 mesi."
  ],
  "Não foi possível carregar os atendimentos deste período.": [
    "Could not load appointments for this period.",
    "No se pudieron cargar las citas del período.",
    "Impossible de charger les rendez-vous de cette période.",
    "Termine für diesen Zeitraum konnten nicht geladen werden.",
    "Impossibile caricare gli appuntamenti del periodo."
  ],
  "O período possui muitos registros. Não foi possível conferir o total completo.": [
    "Too many records to verify the complete total.",
    "Demasiados registros para verificar el total completo.",
    "Trop d’enregistrements pour vérifier le total complet.",
    "Zu viele Datensätze zur Prüfung der vollständigen Summe.",
    "Troppi record per verificare il totale completo."
  ],
  "Remover profissional?": [
    "Remove professional?",
    "¿Eliminar profesional?",
    "Supprimer le professionnel ?",
    "Fachkraft entfernen?",
    "Rimuovere professionista?"
  ],
  "Ele pode estar vinculado a agendamentos existentes.": [
    "They may be linked to existing appointments.",
    "Puede estar vinculado a citas existentes.",
    "Il peut être lié à des rendez-vous existants.",
    "Die Fachkraft kann mit bestehenden Terminen verknüpft sein.",
    "Potrebbe essere collegato ad appuntamenti esistenti."
  ],
  "Limite de profissionais do plano:": [
    "Professional limit for this plan:",
    "Límite de profesionales del plan:",
    "Limite de professionnels du forfait :",
    "Fachkräftelimit des Tarifs:",
    "Limite di professionisti del piano:"
  ],
  "Ativos": [
    "Active",
    "Activos",
    "Actifs",
    "Aktiv",
    "Attivi"
  ],
  "Inativos": [
    "Inactive",
    "Inactivos",
    "Inactifs",
    "Inaktiv",
    "Inattivi"
  ],
  "Ativo": [
    "Active",
    "Activo",
    "Actif",
    "Aktiv",
    "Attivo"
  ],
  "Inativo": [
    "Inactive",
    "Inactivo",
    "Inactif",
    "Inaktiv",
    "Inattivo"
  ],
  "Todos": [
    "All",
    "Todos",
    "Tous",
    "Alle",
    "Tutti"
  ],
  "Ativar": [
    "Enable",
    "Activar",
    "Activer",
    "Aktivieren",
    "Attiva"
  ],
  "Desativar": [
    "Disable",
    "Desactivar",
    "Désactiver",
    "Deaktivieren",
    "Disattiva"
  ],
  "Editar": [
    "Edit",
    "Editar",
    "Modifier",
    "Bearbeiten",
    "Modifica"
  ],
  "Excluir": [
    "Delete",
    "Eliminar",
    "Supprimer",
    "Löschen",
    "Elimina"
  ],
  "Cancelar": [
    "Cancel",
    "Cancelar",
    "Annuler",
    "Abbrechen",
    "Annulla"
  ],
  "Confirmar": [
    "Confirm",
    "Confirmar",
    "Confirmer",
    "Bestätigen",
    "Conferma"
  ],
  "Salvar alterações": [
    "Save changes",
    "Guardar cambios",
    "Enregistrer les modifications",
    "Änderungen speichern",
    "Salva modifiche"
  ],
  "Salvando...": [
    "Saving...",
    "Guardando...",
    "Enregistrement...",
    "Wird gespeichert...",
    "Salvataggio..."
  ],
  "Carregando...": [
    "Loading...",
    "Cargando...",
    "Chargement...",
    "Wird geladen...",
    "Caricamento..."
  ],
  "Ver planos": [
    "View plans",
    "Ver planes",
    "Voir les forfaits",
    "Tarife ansehen",
    "Vedi piani"
  ],
  "Voltar ao início": [
    "Back to home",
    "Volver al inicio",
    "Retour à l’accueil",
    "Zurück zur Startseite",
    "Torna alla home"
  ],
  "E-mail": [
    "Email",
    "Correo electrónico",
    "E-mail",
    "E-Mail",
    "E-mail"
  ],
  "WhatsApp": [
    "WhatsApp",
    "WhatsApp",
    "WhatsApp",
    "WhatsApp",
    "WhatsApp"
  ],
  "Agenda": [
    "Schedule",
    "Agenda",
    "Agenda",
    "Terminplan",
    "Agenda"
  ],
  "Hoje": [
    "Today",
    "Hoy",
    "Aujourd’hui",
    "Heute",
    "Oggi"
  ],
  "Semana": [
    "Week",
    "Semana",
    "Semaine",
    "Woche",
    "Settimana"
  ],
  "cadastrado": [
    "registered",
    "registrado",
    "inscrit",
    "registriert",
    "registrato"
  ],
  "cadastrados": [
    "registered",
    "registrados",
    "inscrits",
    "registriert",
    "registrati"
  ]
}
const indices: Record<Exclude<Idioma,'pt-BR'>,number> = {'en-US':0,'es-ES':1,'fr-FR':2,'de-DE':3,'it-IT':4}
export function texto41(idioma: Idioma, texto: string): string {
 if(idioma==='pt-BR') return texto.replace(/\bServico\b/g,'Serviço').replace(/\bservico\b/g,'serviço').replace(/\bDuracao\b/g,'Duração').replace(/\bDescricao\b/g,'Descrição').replace(/\bSessao\b/g,'Sessão').replace(/\bNao\b/g,'Não').replace(/\bpossivel\b/g,'possível'); const i=indices[idioma]; if(Object.prototype.hasOwnProperty.call(textos,texto))return textos[texto][i]; for(const prefixo of ['Erro ao salvar: ','Erro ao atualizar: ','Erro ao cadastrar: ']) if(texto.startsWith(prefixo))return textos[prefixo][i]+texto.slice(prefixo.length); return texto;
}
