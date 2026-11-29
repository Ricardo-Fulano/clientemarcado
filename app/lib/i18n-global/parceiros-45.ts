import type { Idioma } from "./idiomas"
const textos: Record<string, readonly string[]> = {
  "Meu painel de afiliado": [
    "My affiliate dashboard",
    "Mi panel de afiliado",
    "Mon espace affilié",
    "Mein Partner-Dashboard",
    "Il mio pannello affiliato"
  ],
  "Acompanhe suas indicações, comissões e repasses.": [
    "Track your referrals, commissions and payouts.",
    "Consulta tus referidos, comisiones y pagos.",
    "Suivez vos parrainages, commissions et versements.",
    "Verfolge deine Empfehlungen, Provisionen und Auszahlungen.",
    "Segui i tuoi referral, le commissioni e i pagamenti."
  ],
  "← Voltar ao painel": [
    "← Back to dashboard",
    "← Volver al panel",
    "← Retour au tableau de bord",
    "← Zurück zum Dashboard",
    "← Torna al pannello"
  ],
  "Parceria inativa": [
    "Inactive partnership",
    "Colaboración inactiva",
    "Partenariat inactif",
    "Inaktive Partnerschaft",
    "Collaborazione inattiva"
  ],
  "Novas indicações estão desabilitadas, mas seu histórico e repasses continuam disponíveis.": [
    "New referrals are disabled. Your history and payouts remain available.",
    "Los nuevos referidos están desactivados. Tu historial y pagos siguen disponibles.",
    "Les nouveaux parrainages sont désactivés. Votre historique et vos versements restent disponibles.",
    "Neue Empfehlungen sind deaktiviert. Verlauf und Auszahlungen bleiben verfügbar.",
    "I nuovi referral sono disattivati. Storico e pagamenti restano disponibili."
  ],
  "Seu link de indicação": [
    "Your referral link",
    "Tu enlace de referido",
    "Votre lien de parrainage",
    "Dein Empfehlungslink",
    "Il tuo link referral"
  ],
  "Cupom:": [
    "Code:",
    "Código:",
    "Code :",
    "Code:",
    "Codice:"
  ],
  "Copiar cupom": [
    "Copy code",
    "Copiar código",
    "Copier le code",
    "Code kopieren",
    "Copia codice"
  ],
  "Copiar link de indicação": [
    "Copy referral link",
    "Copiar enlace de referido",
    "Copier le lien de parrainage",
    "Empfehlungslink kopieren",
    "Copia link referral"
  ],
  "Cupom copiado!": [
    "Code copied!",
    "¡Código copiado!",
    "Code copié !",
    "Code kopiert!",
    "Codice copiato!"
  ],
  "Link copiado!": [
    "Link copied!",
    "¡Enlace copiado!",
    "Lien copié !",
    "Link kopiert!",
    "Link copiato!"
  ],
  "Comissão:": [
    "Commission:",
    "Comisión:",
    "Commission :",
    "Provision:",
    "Commissione:"
  ],
  "sobre pagamentos elegíveis recebidos": [
    "on eligible payments received",
    "sobre pagos elegibles recibidos",
    "sur les paiements éligibles reçus",
    "auf erhaltene berechtigte Zahlungen",
    "sui pagamenti idonei ricevuti"
  ],
  "Clientes indicados": [
    "Referred customers",
    "Clientes referidos",
    "Clients parrainés",
    "Geworbene Kunden",
    "Clienti segnalati"
  ],
  "Pagantes": [
    "Paying customers",
    "Clientes de pago",
    "Clients payants",
    "Zahlende Kunden",
    "Clienti paganti"
  ],
  "Comissão deste mês": [
    "This month's commission",
    "Comisión de este mes",
    "Commission du mois",
    "Provision dieses Monats",
    "Commissione del mese"
  ],
  "A receber": [
    "To receive",
    "Por recibir",
    "À recevoir",
    "Ausstehend",
    "Da ricevere"
  ],
  "Total recebido": [
    "Total received",
    "Total recibido",
    "Total reçu",
    "Insgesamt erhalten",
    "Totale ricevuto"
  ],
  "Desempenho por plano": [
    "Performance by plan",
    "Rendimiento por plan",
    "Performance par offre",
    "Leistung nach Tarif",
    "Risultati per piano"
  ],
  "Plano": [
    "Plan",
    "Plan",
    "Offre",
    "Tarif",
    "Piano"
  ],
  "Todos os planos": [
    "All plans",
    "Todos los planes",
    "Toutes les offres",
    "Alle Tarife",
    "Tutti i piani"
  ],
  "Clientes": [
    "Customers",
    "Clientes",
    "Clients",
    "Kunden",
    "Clienti"
  ],
  "Comissões": [
    "Commissions",
    "Comisiones",
    "Commissions",
    "Provisionen",
    "Commissioni"
  ],
  "Repasses": [
    "Payouts",
    "Pagos",
    "Versements",
    "Auszahlungen",
    "Pagamenti"
  ],
  "Nenhum cliente indicado ainda.": [
    "No referred customers yet.",
    "Aún no hay clientes referidos.",
    "Aucun client parrainé pour le moment.",
    "Noch keine geworbenen Kunden.",
    "Nessun cliente segnalato."
  ],
  "Plano escolhido:": [
    "Selected plan:",
    "Plan elegido:",
    "Offre choisie :",
    "Gewählter Tarif:",
    "Piano scelto:"
  ],
  "Pagamento registrado": [
    "Payment recorded",
    "Pago registrado",
    "Paiement enregistré",
    "Zahlung erfasst",
    "Pagamento registrato"
  ],
  "Sem pagamento confirmado para comissão": [
    "No confirmed payment for commission",
    "Sin pago confirmado para comisión",
    "Aucun paiement confirmé pour commission",
    "Keine bestätigte provisionsfähige Zahlung",
    "Nessun pagamento confermato per commissione"
  ],
  "Cadastro:": [
    "Registered:",
    "Registro:",
    "Inscription :",
    "Registrierung:",
    "Registrazione:"
  ],
  "· 1º pagamento:": [
    "· First payment:",
    "· Primer pago:",
    "· Premier paiement :",
    "· Erste Zahlung:",
    "· Primo pagamento:"
  ],
  "· Último:": [
    "· Last:",
    "· Último:",
    "· Dernier :",
    "· Letzte:",
    "· Ultimo:"
  ],
  "Nenhuma comissão gerada ainda.": [
    "No commissions earned yet.",
    "Aún no hay comisiones.",
    "Aucune commission générée.",
    "Noch keine Provisionen.",
    "Nessuna commissione generata."
  ],
  "· Pago:": [
    "· Paid:",
    "· Pagado:",
    "· Payé :",
    "· Bezahlt:",
    "· Pagato:"
  ],
  "· Ciclo:": [
    "· Cycle:",
    "· Ciclo:",
    "· Cycle :",
    "· Zyklus:",
    "· Ciclo:"
  ],
  "Nenhum repasse registrado ainda.": [
    "No payouts recorded yet.",
    "Aún no hay pagos registrados.",
    "Aucun versement enregistré.",
    "Noch keine Auszahlungen erfasst.",
    "Nessun pagamento registrato."
  ],
  "· Pago em": [
    "· Paid on",
    "· Pagado el",
    "· Payé le",
    "· Bezahlt am",
    "· Pagato il"
  ],
  "{n} de 12 pagamentos elegíveis": [
    "{n} of 12 eligible payments",
    "{n} de 12 pagos elegibles",
    "{n} sur 12 paiements éligibles",
    "{n} von 12 berechtigten Zahlungen",
    "{n} di 12 pagamenti idonei"
  ],
  "Pagamentos adicionais possíveis: {n}, se elegível.": [
    "Potential additional payments: {n}, if eligible.",
    "Pagos adicionales posibles: {n}, si cumple los requisitos.",
    "Paiements supplémentaires possibles : {n}, si éligible.",
    "Mögliche weitere Zahlungen: {n}, sofern berechtigt.",
    "Possibili pagamenti aggiuntivi: {n}, se idoneo."
  ],
  "Pagamentos anuais: {n}": [
    "Annual payments: {n}",
    "Pagos anuales: {n}",
    "Paiements annuels : {n}",
    "Jahreszahlungen: {n}",
    "Pagamenti annuali: {n}"
  ],
  "Elegível até {n}": [
    "Eligible until {n}",
    "Elegible hasta {n}",
    "Éligible jusqu'au {n}",
    "Berechtigt bis {n}",
    "Idoneo fino al {n}"
  ],
  "Comissões geradas: {n}": [
    "Commissions earned: {n}",
    "Comisiones generadas: {n}",
    "Commissions générées : {n}",
    "Erzeugte Provisionen: {n}",
    "Commissioni generate: {n}"
  ],
  "Ativo": [
    "Active",
    "Activo",
    "Actif",
    "Aktiv",
    "Attivo"
  ],
  "Em atraso": [
    "Overdue",
    "En mora",
    "En retard",
    "Überfällig",
    "In ritardo"
  ],
  "Cancelado": [
    "Canceled",
    "Cancelado",
    "Annulé",
    "Storniert",
    "Annullato"
  ],
  "Paga": [
    "Paid",
    "Pagada",
    "Payée",
    "Bezahlt",
    "Pagata"
  ],
  "Estornada": [
    "Reversed",
    "Revertida",
    "Annulée",
    "Rückgebucht",
    "Stornata"
  ],
  "Pendente": [
    "Pending",
    "Pendiente",
    "En attente",
    "Ausstehend",
    "In sospeso"
  ],
  "Mensal": [
    "Monthly",
    "Mensual",
    "Mensuel",
    "Monatlich",
    "Mensile"
  ],
  "Anual": [
    "Annual",
    "Anual",
    "Annuel",
    "Jährlich",
    "Annuale"
  ],
  "Sessão expirada. Faça login novamente.": [
    "Session expired. Please sign in again.",
    "Sesión caducada. Inicia sesión de nuevo.",
    "Session expirée. Reconnectez-vous.",
    "Sitzung abgelaufen. Bitte erneut anmelden.",
    "Sessione scaduta. Accedi di nuovo."
  ],
  "Não foi possível carregar seus dados.": [
    "Could not load your data.",
    "No se pudieron cargar tus datos.",
    "Impossible de charger vos données.",
    "Daten konnten nicht geladen werden.",
    "Impossibile caricare i dati."
  ],
  "Erro de conexão.": [
    "Connection error.",
    "Error de conexión.",
    "Erreur de connexion.",
    "Verbindungsfehler.",
    "Errore di connessione."
  ],
  "Parceiros": [
    "Partners",
    "Socios",
    "Partenaires",
    "Partner",
    "Partner"
  ],
  "Parceiros e indicações": [
    "Partners and referrals",
    "Socios y referidos",
    "Partenaires et parrainages",
    "Partner und Empfehlungen",
    "Partner e referral"
  ],
  "Acompanhe cadastros, pagantes e comissões dos seus parceiros.": [
    "Track partner signups, paying customers and commissions.",
    "Consulta registros, clientes de pago y comisiones de tus socios.",
    "Suivez les inscriptions, clients payants et commissions de vos partenaires.",
    "Verfolge Registrierungen, zahlende Kunden und Partnerprovisionen.",
    "Segui registrazioni, clienti paganti e commissioni dei partner."
  ],
  "+ Novo parceiro": [
    "+ New partner",
    "+ Nuevo socio",
    "+ Nouveau partenaire",
    "+ Neuer Partner",
    "+ Nuovo partner"
  ],
  "Regras do programa": [
    "Program rules",
    "Reglas del programa",
    "Règles du programme",
    "Programmregeln",
    "Regole del programma"
  ],
  "Comissões conforme o percentual cadastrado (20% padrão ou 30% estratégico); regras históricas preservadas. Planos anuais são cobrados à vista.": [
    "Commissions follow the registered rate (20% standard or 30% strategic); historical rules are preserved. Annual plans are billed upfront.",
    "Las comisiones siguen el porcentaje registrado (20% estándar o 30% estratégico); se conservan las reglas históricas. Los planes anuales se cobran por adelantado.",
    "Commissions selon le taux enregistré (20 % standard ou 30 % stratégique) ; règles historiques conservées. Les offres annuelles sont facturées d'avance.",
    "Provision nach hinterlegtem Satz (20 % Standard oder 30 % strategisch); bisherige Regeln bleiben erhalten. Jahrestarife werden im Voraus berechnet.",
    "Commissioni secondo la percentuale registrata (20% standard o 30% strategica); regole storiche conservate. I piani annuali sono addebitati in anticipo."
  ],
  "Valores pendentes e pagos incluem registros históricos, inclusive de parceiros inativos. Consulte os fechamentos e a situação de cada comissão antes de realizar repasses.": [
    "Pending and paid amounts include historical records, including inactive partners. Check settlements and each commission's status before paying out.",
    "Los importes pendientes y pagados incluyen el historial de socios inactivos. Revisa los cierres y cada comisión antes de pagar.",
    "Les montants en attente et payés incluent l'historique des partenaires inactifs. Vérifiez les clôtures et chaque commission avant de verser.",
    "Offene und bezahlte Beträge enthalten auch historische Daten inaktiver Partner. Prüfe Abrechnungen und Provisionen vor Auszahlungen.",
    "Gli importi in sospeso e pagati includono lo storico dei partner inattivi. Controlla i rendiconti e le commissioni prima dei pagamenti."
  ],
  "Parceiros ativos": [
    "Active partners",
    "Socios activos",
    "Partenaires actifs",
    "Aktive Partner",
    "Partner attivi"
  ],
  "Indicações pagantes": [
    "Paying referrals",
    "Referidos de pago",
    "Parrainages payants",
    "Zahlende Empfehlungen",
    "Referral paganti"
  ],
  "Comissão pendente": [
    "Pending commission",
    "Comisión pendiente",
    "Commission en attente",
    "Offene Provision",
    "Commissione in sospeso"
  ],
  "Comissão paga (histórico)": [
    "Paid commission (all time)",
    "Comisión pagada (histórico)",
    "Commission payée (historique)",
    "Bezahlte Provision (Verlauf)",
    "Commissione pagata (storico)"
  ],
  "Indicações": [
    "Referrals",
    "Referidos",
    "Parrainages",
    "Empfehlungen",
    "Referral"
  ],
  "Fechamentos": [
    "Settlements",
    "Cierres",
    "Clôtures",
    "Abrechnungen",
    "Rendiconti"
  ],
  "Lista de parceiros": [
    "Partner list",
    "Lista de socios",
    "Liste des partenaires",
    "Partnerliste",
    "Elenco partner"
  ],
  "Nenhum parceiro cadastrado ainda.": [
    "No partners registered yet.",
    "Aún no hay socios registrados.",
    "Aucun partenaire enregistré.",
    "Noch keine Partner registriert.",
    "Nessun partner registrato."
  ],
  "+ Cadastrar primeiro parceiro": [
    "+ Register first partner",
    "+ Registrar primer socio",
    "+ Ajouter le premier partenaire",
    "+ Ersten Partner registrieren",
    "+ Registra il primo partner"
  ],
  "Estratégico · 30%": [
    "Strategic · 30%",
    "Estratégico · 30%",
    "Stratégique · 30 %",
    "Strategisch · 30 %",
    "Strategico · 30%"
  ],
  "Padrão · 20%": [
    "Standard · 20%",
    "Estándar · 20%",
    "Standard · 20 %",
    "Standard · 20 %",
    "Standard · 20%"
  ],
  "Inativo": [
    "Inactive",
    "Inactivo",
    "Inactif",
    "Inaktiv",
    "Inattivo"
  ],
  "Cadastros": [
    "Signups",
    "Registros",
    "Inscriptions",
    "Registrierungen",
    "Registrazioni"
  ],
  "Pago": [
    "Paid",
    "Pagado",
    "Payé",
    "Bezahlt",
    "Pagato"
  ],
  "Ver detalhes": [
    "View details",
    "Ver detalles",
    "Voir les détails",
    "Details ansehen",
    "Vedi dettagli"
  ],
  "Copiar painel do parceiro": [
    "Copy partner dashboard link",
    "Copiar enlace del panel del socio",
    "Copier le lien du tableau de bord partenaire",
    "Partner-Dashboard-Link kopieren",
    "Copia link del pannello partner"
  ],
  "Desativar": [
    "Deactivate",
    "Desactivar",
    "Désactiver",
    "Deaktivieren",
    "Disattiva"
  ],
  "Ativar": [
    "Activate",
    "Activar",
    "Activer",
    "Aktivieren",
    "Attiva"
  ],
  "Parceiro": [
    "Partner",
    "Socio",
    "Partenaire",
    "Partner",
    "Partner"
  ],
  "Todos os parceiros": [
    "All partners",
    "Todos los socios",
    "Tous les partenaires",
    "Alle Partner",
    "Tutti i partner"
  ],
  "Período": [
    "Period",
    "Periodo",
    "Période",
    "Zeitraum",
    "Periodo"
  ],
  "Esta semana": [
    "This week",
    "Esta semana",
    "Cette semaine",
    "Diese Woche",
    "Questa settimana"
  ],
  "Mês passado": [
    "Last month",
    "Mes pasado",
    "Mois dernier",
    "Letzter Monat",
    "Mese scorso"
  ],
  "Personalizado": [
    "Custom",
    "Personalizado",
    "Personnalisé",
    "Benutzerdefiniert",
    "Personalizzato"
  ],
  "De": [
    "From",
    "Desde",
    "Du",
    "Von",
    "Da"
  ],
  "Até": [
    "To",
    "Hasta",
    "Au",
    "Bis",
    "A"
  ],
  "Nenhuma indicação registrada ainda.": [
    "No referrals recorded yet.",
    "Aún no hay referidos registrados.",
    "Aucun parrainage enregistré.",
    "Noch keine Empfehlungen erfasst.",
    "Nessun referral registrato."
  ],
  "Nenhuma indicação encontrada com esses filtros.": [
    "No referrals match these filters.",
    "No hay referidos con estos filtros.",
    "Aucun parrainage ne correspond aux filtres.",
    "Keine Empfehlungen für diese Filter.",
    "Nessun referral corrisponde ai filtri."
  ],
  "Pagante": [
    "Paying customer",
    "Cliente de pago",
    "Client payant",
    "Zahlender Kunde",
    "Cliente pagante"
  ],
  "Cadastro": [
    "Signup",
    "Registro",
    "Inscription",
    "Registrierung",
    "Registrazione"
  ],
  "Comissão": [
    "Commission",
    "Comisión",
    "Commission",
    "Provision",
    "Commissione"
  ],
  "Valor pago:": [
    "Amount paid:",
    "Importe pagado:",
    "Montant payé :",
    "Gezahlter Betrag:",
    "Importo pagato:"
  ],
  "Plano:": [
    "Plan:",
    "Plan:",
    "Offre :",
    "Tarif:",
    "Piano:"
  ],
  "/mês": [
    "/month",
    "/mes",
    "/mois",
    "/Monat",
    "/mese"
  ],
  "Fechamento mensal": [
    "Monthly settlement",
    "Cierre mensual",
    "Clôture mensuelle",
    "Monatsabrechnung",
    "Rendiconto mensile"
  ],
  "Acompanhe e confirme os repasses de comissão por parceiro e competência.": [
    "Review and confirm commission payouts by partner and settlement month.",
    "Consulta y confirma los pagos de comisiones por socio y mes.",
    "Suivez et confirmez les versements par partenaire et mois.",
    "Prüfe und bestätige Provisionen nach Partner und Abrechnungsmonat.",
    "Controlla e conferma i pagamenti per partner e mese."
  ],
  "Competência": [
    "Settlement month",
    "Mes de cierre",
    "Mois de clôture",
    "Abrechnungsmonat",
    "Mese di rendiconto"
  ],
  "Nenhuma competência": [
    "No settlement month",
    "Sin mes de cierre",
    "Aucun mois de clôture",
    "Kein Abrechnungsmonat",
    "Nessun mese di rendiconto"
  ],
  "Parceiros com pendência": [
    "Partners with pending payouts",
    "Socios con pagos pendientes",
    "Partenaires avec versements en attente",
    "Partner mit offenen Auszahlungen",
    "Partner con pagamenti in sospeso"
  ],
  "Comissões pendentes": [
    "Pending commissions",
    "Comisiones pendientes",
    "Commissions en attente",
    "Offene Provisionen",
    "Commissioni in sospeso"
  ],
  "Total a pagar": [
    "Total payable",
    "Total por pagar",
    "Total à payer",
    "Gesamtbetrag offen",
    "Totale da pagare"
  ],
  "Total pago": [
    "Total paid",
    "Total pagado",
    "Total payé",
    "Gesamtbetrag bezahlt",
    "Totale pagato"
  ],
  "Pendentes": [
    "Pending",
    "Pendientes",
    "En attente",
    "Ausstehend",
    "In sospeso"
  ],
  "Pagos": [
    "Paid",
    "Pagados",
    "Payés",
    "Bezahlt",
    "Pagati"
  ],
  "Buscar por nome ou cupom...": [
    "Search name or code...",
    "Buscar nombre o código...",
    "Rechercher nom ou code…",
    "Name oder Code suchen…",
    "Cerca nome o codice…"
  ],
  "Nenhum parceiro com movimento nesta competência.": [
    "No partner activity for this month.",
    "Ningún socio con actividad este mes.",
    "Aucune activité partenaire ce mois.",
    "Keine Partneraktivität in diesem Monat.",
    "Nessuna attività dei partner nel mese."
  ],
  "Pago + pendência complementar": [
    "Paid + remaining balance",
    "Pagado + saldo pendiente",
    "Payé + solde restant",
    "Bezahlt + Restbetrag",
    "Pagato + saldo residuo"
  ],
  "Pagas": [
    "Paid",
    "Pagadas",
    "Payées",
    "Bezahlt",
    "Pagate"
  ],
  "Último repasse": [
    "Last payout",
    "Último pago",
    "Dernier versement",
    "Letzte Auszahlung",
    "Ultimo pagamento"
  ],
  "Confirmar repasse": [
    "Confirm payout",
    "Confirmar pago",
    "Confirmer le versement",
    "Auszahlung bestätigen",
    "Conferma pagamento"
  ],
  "Comissão paga": [
    "Paid commission",
    "Comisión pagada",
    "Commission payée",
    "Bezahlte Provision",
    "Commissione pagata"
  ],
  "Resumo por plano": [
    "Summary by plan",
    "Resumen por plan",
    "Résumé par offre",
    "Übersicht nach Tarif",
    "Riepilogo per piano"
  ],
  "Mensal:": [
    "Monthly:",
    "Mensual:",
    "Mensuel :",
    "Monatlich:",
    "Mensile:"
  ],
  "· Anual:": [
    "· Annual:",
    "· Anual:",
    "· Annuel :",
    "· Jährlich:",
    "· Annuale:"
  ],
  "Cadastros:": [
    "Signups:",
    "Registros:",
    "Inscriptions :",
    "Registrierungen:",
    "Registrazioni:"
  ],
  "Pagantes:": [
    "Paying customers:",
    "Clientes de pago:",
    "Clients payants :",
    "Zahlende Kunden:",
    "Clienti paganti:"
  ],
  "Acesso ao painel de afiliado": [
    "Affiliate dashboard access",
    "Acceso al panel de afiliado",
    "Accès à l'espace affilié",
    "Zugang zum Partner-Dashboard",
    "Accesso al pannello affiliato"
  ],
  "Vínculo administrativo: verifique a conta MiniPage do parceiro e confirme em Vincular acesso. A conta autenticada vê somente seus próprios dados em /painel/afiliado; verificar o e-mail sozinho não concede acesso.": [
    "Verify the partner's MiniPage account, then confirm Link access. Signed-in partners see only their own data at /painel/afiliado. Email verification alone does not grant access.",
    "Verifica la cuenta MiniPage del socio y confirma Vincular acceso. El socio autenticado solo ve sus propios datos en /painel/afiliado. Verificar el correo no concede acceso.",
    "Vérifiez le compte MiniPage du partenaire, puis confirmez Lier l'accès. Le partenaire connecté ne voit que ses propres données sur /painel/afiliado. La vérification de l'e-mail ne suffit pas.",
    "Prüfe das MiniPage-Konto und bestätige Zugang verknüpfen. Angemeldete Partner sehen nur ihre eigenen Daten unter /painel/afiliado. Die E-Mail-Prüfung allein gewährt keinen Zugang.",
    "Verifica l'account MiniPage del partner e conferma Collega accesso. Il partner autenticato vede solo i propri dati in /painel/afiliado. La verifica dell'e-mail non concede accesso."
  ],
  "Acesso vinculado": [
    "Access linked",
    "Acceso vinculado",
    "Accès lié",
    "Zugang verknüpft",
    "Accesso collegato"
  ],
  "Sem acesso vinculado": [
    "No access linked",
    "Sin acceso vinculado",
    "Accès non lié",
    "Kein Zugang verknüpft",
    "Accesso non collegato"
  ],
  "Removendo...": [
    "Removing...",
    "Eliminando...",
    "Suppression…",
    "Wird entfernt…",
    "Rimozione…"
  ],
  "Desvincular acesso": [
    "Unlink access",
    "Desvincular acceso",
    "Dissocier l'accès",
    "Zugang trennen",
    "Scollega accesso"
  ],
  "E-mail da conta MiniPage:": [
    "MiniPage account email:",
    "Correo de la cuenta MiniPage:",
    "E-mail du compte MiniPage :",
    "E-Mail des MiniPage-Kontos:",
    "E-mail dell'account MiniPage:"
  ],
  "Verificando...": [
    "Checking...",
    "Verificando...",
    "Vérification…",
    "Wird geprüft…",
    "Verifica…"
  ],
  "Verificar conta": [
    "Verify account",
    "Verificar cuenta",
    "Vérifier le compte",
    "Konto prüfen",
    "Verifica account"
  ],
  "Esta conta já está vinculada a outro parceiro.": [
    "This account is already linked to another partner.",
    "Esta cuenta ya está vinculada a otro socio.",
    "Ce compte est déjà lié à un autre partenaire.",
    "Dieses Konto ist bereits mit einem anderen Partner verknüpft.",
    "Questo account è già collegato a un altro partner."
  ],
  "✓ Conta MiniPage encontrada —": [
    "✓ MiniPage account found —",
    "✓ Cuenta MiniPage encontrada —",
    "✓ Compte MiniPage trouvé —",
    "✓ MiniPage-Konto gefunden —",
    "✓ Account MiniPage trovato —"
  ],
  "Vinculando...": [
    "Linking...",
    "Vinculando...",
    "Association…",
    "Wird verknüpft…",
    "Collegamento…"
  ],
  "Vincular acesso": [
    "Link access",
    "Vincular acceso",
    "Lier l'accès",
    "Zugang verknüpfen",
    "Collega accesso"
  ],
  "Nenhuma conta MiniPage encontrada com este e-mail.": [
    "No MiniPage account found with this email.",
    "No se encontró una cuenta MiniPage con este correo.",
    "Aucun compte MiniPage trouvé avec cet e-mail.",
    "Kein MiniPage-Konto mit dieser E-Mail gefunden.",
    "Nessun account MiniPage trovato con questa e-mail."
  ],
  "O parceiro precisa criar uma conta na MiniPage Pro antes de receber acesso ao painel de afiliado. Peça para o parceiro criar a conta e depois tente novamente.": [
    "The partner must create a MiniPage Pro account before getting affiliate dashboard access. Ask them to sign up, then try again.",
    "El socio debe crear una cuenta MiniPage Pro antes de acceder al panel de afiliado. Pídele que se registre y vuelve a intentarlo.",
    "Le partenaire doit créer un compte MiniPage Pro avant d'accéder à l'espace affilié. Demandez-lui de s'inscrire, puis réessayez.",
    "Der Partner muss zuerst ein MiniPage-Pro-Konto erstellen. Bitte ihn um Registrierung und versuche es erneut.",
    "Il partner deve creare un account MiniPage Pro prima di accedere al pannello affiliato. Chiedigli di registrarsi e riprova."
  ],
  "A pagar": [
    "Payable",
    "Por pagar",
    "À payer",
    "Zu zahlen",
    "Da pagare"
  ],
  "Ver / Confirmar repasse": [
    "View / confirm payout",
    "Ver / confirmar pago",
    "Voir / confirmer le versement",
    "Auszahlung ansehen / bestätigen",
    "Vedi / conferma pagamento"
  ],
  "Comissões (": [
    "Commissions (",
    "Comisiones (",
    "Commissions (",
    "Provisionen (",
    "Commissioni ("
  ],
  "Pago:": [
    "Paid:",
    "Pagado:",
    "Payé :",
    "Bezahlt:",
    "Pagato:"
  ],
  "Indicações no período (": [
    "Referrals in period (",
    "Referidos del periodo (",
    "Parrainages sur la période (",
    "Empfehlungen im Zeitraum (",
    "Referral nel periodo ("
  ],
  "Nenhuma indicação neste período.": [
    "No referrals in this period.",
    "No hay referidos en este periodo.",
    "Aucun parrainage sur cette période.",
    "Keine Empfehlungen in diesem Zeitraum.",
    "Nessun referral nel periodo."
  ],
  "Não definido": [
    "Not defined",
    "No definido",
    "Non défini",
    "Nicht festgelegt",
    "Non definito"
  ],
  "Editar parceiro": [
    "Edit partner",
    "Editar socio",
    "Modifier le partenaire",
    "Partner bearbeiten",
    "Modifica partner"
  ],
  "Novo parceiro": [
    "New partner",
    "Nuevo socio",
    "Nouveau partenaire",
    "Neuer Partner",
    "Nuovo partner"
  ],
  "Nome do parceiro *": [
    "Partner name *",
    "Nombre del socio *",
    "Nom du partenaire *",
    "Partnername *",
    "Nome del partner *"
  ],
  "Cupom *": [
    "Code *",
    "Código *",
    "Code *",
    "Code *",
    "Codice *"
  ],
  "Letras e números, sem espaços.": [
    "Letters and numbers, no spaces.",
    "Letras y números, sin espacios.",
    "Lettres et chiffres, sans espaces.",
    "Buchstaben und Zahlen, keine Leerzeichen.",
    "Lettere e numeri, senza spazi."
  ],
  "Tipo de parceria": [
    "Partnership type",
    "Tipo de colaboración",
    "Type de partenariat",
    "Partnerschaftstyp",
    "Tipo di collaborazione"
  ],
  "Parceiro padrão — 20%": [
    "Standard partner — 20%",
    "Socio estándar — 20%",
    "Partenaire standard — 20 %",
    "Standardpartner — 20 %",
    "Partner standard — 20%"
  ],
  "Parceiro estratégico — 30%": [
    "Strategic partner — 30%",
    "Socio estratégico — 30%",
    "Partenaire stratégique — 30 %",
    "Strategischer Partner — 30 %",
    "Partner strategico — 30%"
  ],
  "recorrente sobre cada mensalidade paga pelos clientes indicados, por até 12 meses. A mudança vale somente para novas comissões; as já geradas continuam com o percentual original.": [
    "recurring on each monthly payment from referred customers, for up to 12 months. Changes apply to new commissions only; existing commissions keep their original rate.",
    "recurrente sobre cada mensualidad pagada por clientes referidos, hasta 12 meses. El cambio solo se aplica a comisiones nuevas; las anteriores mantienen su porcentaje.",
    "récurrente sur chaque mensualité payée par les clients parrainés, jusqu'à 12 mois. Le changement ne concerne que les nouvelles commissions ; les anciennes conservent leur taux.",
    "wiederkehrend auf jede Monatszahlung geworbener Kunden, bis zu 12 Monate. Änderungen gelten nur für neue Provisionen; bestehende behalten ihren Satz.",
    "ricorrente su ogni mensilità pagata dai clienti segnalati, fino a 12 mesi. Le modifiche valgono solo per nuove commissioni; le precedenti mantengono la percentuale originale."
  ],
  "Parceiro ativo": [
    "Active partner",
    "Socio activo",
    "Partenaire actif",
    "Aktiver Partner",
    "Partner attivo"
  ],
  "Salvar parceiro": [
    "Save partner",
    "Guardar socio",
    "Enregistrer le partenaire",
    "Partner speichern",
    "Salva partner"
  ],
  "Este parceiro não pode ser excluído": [
    "This partner cannot be deleted",
    "No se puede eliminar este socio",
    "Ce partenaire ne peut pas être supprimé",
    "Dieser Partner kann nicht gelöscht werden",
    "Questo partner non può essere eliminato"
  ],
  "Este parceiro possui indicações ou comissões vinculadas e não pode ser excluído permanentemente. Você pode desativá-lo para preservar o histórico.": [
    "This partner has linked referrals or commissions and cannot be permanently deleted. Deactivate to preserve the history.",
    "Este socio tiene referidos o comisiones vinculados y no puede eliminarse. Desactívalo para conservar el historial.",
    "Ce partenaire a des parrainages ou commissions associés et ne peut pas être supprimé. Désactivez-le pour conserver l'historique.",
    "Dieser Partner hat verknüpfte Empfehlungen oder Provisionen und kann nicht gelöscht werden. Deaktiviere ihn, um den Verlauf zu erhalten.",
    "Questo partner ha referral o commissioni collegati e non può essere eliminato. Disattivalo per conservare lo storico."
  ],
  "Desativar parceiro": [
    "Deactivate partner",
    "Desactivar socio",
    "Désactiver le partenaire",
    "Partner deaktivieren",
    "Disattiva partner"
  ],
  "Excluir parceiro?": [
    "Delete partner?",
    "¿Eliminar socio?",
    "Supprimer le partenaire ?",
    "Partner löschen?",
    "Eliminare il partner?"
  ],
  "Esta ação pode afetar vínculos e histórico de indicações. Confirme somente se tiver certeza.": [
    "This action may affect links and referral history. Confirm only if you are sure.",
    "Esta acción puede afectar vínculos e historial. Confirma solo si estás seguro.",
    "Cette action peut affecter les liens et l'historique. Confirmez uniquement si vous êtes sûr.",
    "Diese Aktion kann Verknüpfungen und Verlauf beeinflussen. Bestätige nur, wenn du sicher bist.",
    "Questa azione può influire sui collegamenti e sullo storico. Conferma solo se sei sicuro."
  ],
  "Excluindo...": [
    "Deleting...",
    "Eliminando...",
    "Suppression…",
    "Wird gelöscht…",
    "Eliminazione…"
  ],
  "Excluir parceiro": [
    "Delete partner",
    "Eliminar socio",
    "Supprimer le partenaire",
    "Partner löschen",
    "Elimina partner"
  ],
  "Confirmar repasse?": [
    "Confirm payout?",
    "¿Confirmar pago?",
    "Confirmer le versement ?",
    "Auszahlung bestätigen?",
    "Confermare il pagamento?"
  ],
  "Confirme somente após realizar o pagamento ao parceiro. Esta ação marcará as comissões desta competência como pagas.": [
    "Confirm only after paying the partner. This marks commissions for this month as paid.",
    "Confirma solo después de pagar al socio. Esto marca las comisiones de este mes como pagadas.",
    "Confirmez uniquement après avoir payé le partenaire. Les commissions du mois seront marquées comme payées.",
    "Bestätige erst nach Zahlung an den Partner. Die Provisionen dieses Monats werden als bezahlt markiert.",
    "Conferma solo dopo aver pagato il partner. Le commissioni del mese verranno contrassegnate come pagate."
  ],
  "· Total:": [
    "· Total:",
    "· Total:",
    "· Total :",
    "· Gesamt:",
    "· Totale:"
  ],
  "Confirmando...": [
    "Confirming...",
    "Confirmando...",
    "Confirmation…",
    "Wird bestätigt…",
    "Conferma…"
  ],
  "Repasse confirmado com sucesso": [
    "Payout confirmed successfully",
    "Pago confirmado correctamente",
    "Versement confirmé",
    "Auszahlung bestätigt",
    "Pagamento confermato"
  ],
  "Aguardando pagamento": [
    "Awaiting payment",
    "Esperando pago",
    "En attente de paiement",
    "Wartet auf Zahlung",
    "In attesa di pagamento"
  ],
  "Página local": [
    "Local page",
    "Página local",
    "Page locale",
    "Lokale Seite",
    "Pagina locale"
  ],
  "Cliente indicador": [
    "Referring customer",
    "Cliente que refiere",
    "Client parrain",
    "Empfehlender Kunde",
    "Cliente segnalante"
  ],
  "Parceiro comercial": [
    "Business partner",
    "Socio comercial",
    "Partenaire commercial",
    "Geschäftspartner",
    "Partner commerciale"
  ],
  "Outro": [
    "Other",
    "Otro",
    "Autre",
    "Sonstige",
    "Altro"
  ],
  "Buscar nome, cupom ou e-mail": [
    "Search name, code or email",
    "Buscar nombre, código o correo",
    "Rechercher nom, code ou e-mail",
    "Name, Code oder E-Mail suchen",
    "Cerca nome, codice o e-mail"
  ],
  "Buscar parceiro": [
    "Search partners",
    "Buscar socios",
    "Rechercher des partenaires",
    "Partner suchen",
    "Cerca partner"
  ],
  "Filtrar parceiros": [
    "Filter partners",
    "Filtrar socios",
    "Filtrer les partenaires",
    "Partner filtern",
    "Filtra partner"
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
  "Nenhum parceiro encontrado.": [
    "No partners found.",
    "No se encontraron socios.",
    "Aucun partenaire trouvé.",
    "Keine Partner gefunden.",
    "Nessun partner trovato."
  ],
  "Gerenciar parceiro": [
    "Manage partner",
    "Gestionar socio",
    "Gérer le partenaire",
    "Partner verwalten",
    "Gestisci partner"
  ],
  "Mais ações": [
    "More actions",
    "Más acciones",
    "Plus d'actions",
    "Weitere Aktionen",
    "Altre azioni"
  ],
  "Sessão expirada.": [
    "Session expired.",
    "Sesión caducada.",
    "Session expirée.",
    "Sitzung abgelaufen.",
    "Sessione scaduta."
  ],
  "Erro na operação.": [
    "Operation failed.",
    "Error en la operación.",
    "Échec de l'opération.",
    "Vorgang fehlgeschlagen.",
    "Operazione non riuscita."
  ],
  "Informe um e-mail.": [
    "Enter an email.",
    "Introduce un correo.",
    "Saisissez un e-mail.",
    "E-Mail eingeben.",
    "Inserisci un'e-mail."
  ],
  "Erro ao verificar conta.": [
    "Could not verify account.",
    "Error al verificar la cuenta.",
    "Impossible de vérifier le compte.",
    "Konto konnte nicht geprüft werden.",
    "Impossibile verificare l'account."
  ],
  "Erro ao vincular.": [
    "Could not link access.",
    "Error al vincular.",
    "Impossible de lier l'accès.",
    "Zugang konnte nicht verknüpft werden.",
    "Impossibile collegare l'accesso."
  ],
  "Erro ao desvincular.": [
    "Could not unlink access.",
    "Error al desvincular.",
    "Impossible de dissocier l'accès.",
    "Zugang konnte nicht getrennt werden.",
    "Impossibile scollegare l'accesso."
  ],
  "Não foi possível confirmar o repasse.": [
    "Could not confirm payout.",
    "No se pudo confirmar el pago.",
    "Impossible de confirmer le versement.",
    "Auszahlung konnte nicht bestätigt werden.",
    "Impossibile confermare il pagamento."
  ],
  "Erro de conexão ao confirmar o repasse.": [
    "Connection error while confirming payout.",
    "Error de conexión al confirmar el pago.",
    "Erreur de connexion lors de la confirmation.",
    "Verbindungsfehler bei der Bestätigung.",
    "Errore di connessione durante la conferma."
  ],
  "Preencha nome e cupom.": [
    "Enter name and code.",
    "Introduce nombre y código.",
    "Saisissez le nom et le code.",
    "Name und Code eingeben.",
    "Inserisci nome e codice."
  ],
  "Parceiro excluído.": [
    "Partner deleted.",
    "Socio eliminado.",
    "Partenaire supprimé.",
    "Partner gelöscht.",
    "Partner eliminato."
  ],
  "Link do painel autenticado copiado! Vincule a conta do parceiro antes de enviar.": [
    "Dashboard link copied! Link the partner account before sharing.",
    "¡Enlace del panel copiado! Vincula la cuenta antes de enviarlo.",
    "Lien du tableau de bord copié ! Liez le compte avant de l'envoyer.",
    "Dashboard-Link kopiert! Verknüpfe das Konto vor dem Teilen.",
    "Link del pannello copiato! Collega l'account prima di inviarlo."
  ],
  "Copiar link": [
    "Copy link",
    "Copiar enlace",
    "Copier le lien",
    "Link kopieren",
    "Copia link"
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
  "Fechar": [
    "Close",
    "Cerrar",
    "Fermer",
    "Schließen",
    "Chiudi"
  ],
  "Cancelar": [
    "Cancel",
    "Cancelar",
    "Annuler",
    "Abbrechen",
    "Annulla"
  ],
  "Carregando...": [
    "Loading...",
    "Cargando...",
    "Chargement…",
    "Wird geladen…",
    "Caricamento…"
  ],
  "Hoje": [
    "Today",
    "Hoy",
    "Aujourd'hui",
    "Heute",
    "Oggi"
  ],
  "Este mês": [
    "This month",
    "Este mes",
    "Ce mois",
    "Dieser Monat",
    "Questo mese"
  ],
  "Todo período": [
    "All time",
    "Todo el periodo",
    "Toute la période",
    "Gesamter Zeitraum",
    "Tutto il periodo"
  ],
  "Todos": [
    "All",
    "Todos",
    "Tous",
    "Alle",
    "Tutti"
  ],
  "Tipo": [
    "Type",
    "Tipo",
    "Type",
    "Typ",
    "Tipo"
  ],
  "E-mail": [
    "Email",
    "Correo electrónico",
    "E-mail",
    "E-Mail",
    "E-mail"
  ],
  "Não foi possível copiar.": [
    "Could not copy.",
    "No se pudo copiar.",
    "Impossible de copier.",
    "Kopieren fehlgeschlagen.",
    "Impossibile copiare."
  ],
  "Ex: Studio": [
    "E.g. Studio",
    "Ej. Studio",
    "Ex. Studio",
    "Z. B. Studio",
    "Es. Studio"
  ],
  "Ex: STUDIO": [
    "E.g. STUDIO",
    "Ej. STUDIO",
    "Ex. STUDIO",
    "Z. B. STUDIO",
    "Es. STUDIO"
  ],
  "Deseja marcar esta comissão como paga?": [
    "Mark this commission as paid?",
    "¿Marcar esta comisión como pagada?",
    "Marquer cette commission comme payée ?",
    "Diese Provision als bezahlt markieren?",
    "Contrassegnare la commissione come pagata?"
  ],
  "Marcar como cliente pagante?": [
    "Mark as paying customer?",
    "¿Marcar como cliente de pago?",
    "Marquer comme client payant ?",
    "Als zahlenden Kunden markieren?",
    "Contrassegnare come cliente pagante?"
  ],
  "WhatsApp": [
    "WhatsApp",
    "WhatsApp",
    "WhatsApp",
    "WhatsApp",
    "WhatsApp"
  ]
}
const idiomas = ["en-US","es-ES","fr-FR","de-DE","it-IT"]
export function texto45(idioma: Idioma, texto: string): string { const i = idiomas.indexOf(idioma); return i < 0 ? texto : (Object.prototype.hasOwnProperty.call(textos,texto) ? textos[texto]?.[i] : undefined) || texto }
export function moeda45(idioma: Idioma, valor: number): string { return new Intl.NumberFormat(idioma, {style:"currency",currency:"BRL"}).format(Number(valor)||0) }
export function competencia45(idioma: Idioma, competencia: string): string { const m = /^(\d{4})-(0[1-9]|1[0-2])(?:-01)?$/.exec(competencia); return m ? new Intl.DateTimeFormat(idioma,{month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(Date.UTC(Number(m[1]),Number(m[2])-1,1))) : competencia }
