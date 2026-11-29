import type { Idioma } from './idiomas'
const textos: Record<string, string[]> = {
  "Início": [
    "Home",
    "Inicio",
    "Accueil",
    "Start",
    "Home"
  ],
  "MINHA MINIPAGE": [
    "MY MINIPAGE",
    "MI MINIPAGE",
    "MA MINIPAGE",
    "MEINE MINIPAGE",
    "LA MIA MINIPAGE"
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
  "Agenda": [
    "Appointments",
    "Agenda",
    "Agenda",
    "Termine",
    "Agenda"
  ],
  "Clientes": [
    "Clients",
    "Clientes",
    "Clients",
    "Kunden",
    "Clienti"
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
  "CONTA": [
    "ACCOUNT",
    "CUENTA",
    "COMPTE",
    "KONTO",
    "ACCOUNT"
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
  "Atendimentos realizados": [
    "Completed appointments",
    "Citas realizadas",
    "Rendez-vous effectués",
    "Abgeschlossene Termine",
    "Appuntamenti completati"
  ],
  "Faturamento estimado": [
    "Estimated revenue",
    "Facturación estimada",
    "Chiffre d’affaires estimé",
    "Geschätzter Umsatz",
    "Fatturato stimato"
  ],
  "Valor médio": [
    "Average value",
    "Valor medio",
    "Valeur moyenne",
    "Durchschnittswert",
    "Valore medio"
  ],
  "Resumo por serviço": [
    "By service",
    "Por servicio",
    "Par service",
    "Nach Leistung",
    "Per servizio"
  ],
  "Mês": [
    "Month",
    "Mes",
    "Mois",
    "Monat",
    "Mese"
  ],
  "Carregando...": [
    "Loading...",
    "Cargando...",
    "Chargement...",
    "Lädt...",
    "Caricamento..."
  ],
  "Não foi possível carregar os dados.": [
    "Could not load data.",
    "No se pudieron cargar los datos.",
    "Impossible de charger les données.",
    "Daten konnten nicht geladen werden.",
    "Impossibile caricare i dati."
  ],
  "Tentar novamente": [
    "Try again",
    "Reintentar",
    "Réessayer",
    "Erneut versuchen",
    "Riprova"
  ],
  "Nenhum atendimento realizado neste período.": [
    "No completed appointments in this period.",
    "No hay citas realizadas en este período.",
    "Aucun rendez-vous effectué sur cette période.",
    "Keine abgeschlossenen Termine in diesem Zeitraum.",
    "Nessun appuntamento completato nel periodo."
  ],
  "Voltar à agenda": [
    "Back to appointments",
    "Volver a la agenda",
    "Retour à l’agenda",
    "Zurück zu Terminen",
    "Torna all’agenda"
  ],
  "Valores dos serviços realizados. Não comprova recebimento.": [
    "Values of completed services. Does not confirm payment.",
    "Valores de servicios realizados. No confirma el cobro.",
    "Valeur des prestations effectuées. Ne confirme pas le paiement.",
    "Wert abgeschlossener Leistungen. Kein Zahlungsnachweis.",
    "Valore dei servizi completati. Non conferma il pagamento."
  ],
  "Serviço": [
    "Service",
    "Servicio",
    "Service",
    "Leistung",
    "Servizio"
  ],
  "Atendimentos": [
    "Appointments",
    "Citas",
    "Rendez-vous",
    "Termine",
    "Appuntamenti"
  ],
  "Valor": [
    "Value",
    "Valor",
    "Valeur",
    "Wert",
    "Valore"
  ],
  "Sem valor informado": [
    "No value entered",
    "Sin valor informado",
    "Aucun montant renseigné",
    "Kein Betrag angegeben",
    "Nessun importo inserito"
  ]
}
const ordem = ['en-US','es-ES','fr-FR','de-DE','it-IT']
export function painelTexto(idioma: Idioma, texto: string) { return textos[texto]?.[ordem.indexOf(idioma)] ?? texto }
