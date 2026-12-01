import type { Idioma } from '../i18n-global/idiomas'
export const activities = ['general','affiliate','creator','mentor','artist','business','services','education','health','personal'] as const
export type Activity = typeof activities[number]
export function activityOf(value: unknown): Activity {return activities.includes(value as Activity) ? value as Activity : 'general'}
const labels: Record<Idioma, readonly string[]> = {
 'pt-BR':['Minha atividade','Geral','Afiliado','Criador de conteúdo','Mentor','Artista','Empresa','Serviços','Educação','Saúde','Pessoal','Organiza os atalhos neste dispositivo, sem mudar seu plano.'],
 'en-US':['My activity','General','Affiliate','Content creator','Mentor','Artist','Business','Services','Education','Health','Personal','Organizes shortcuts on this device without changing your plan.'],
 'es-ES':['Mi actividad','General','Afiliado','Creador de contenido','Mentor','Artista','Empresa','Servicios','Educación','Salud','Personal','Organiza los accesos en este dispositivo sin cambiar tu plan.'],
 'fr-FR':['Mon activité','Général','Affilié','Créateur de contenu','Mentor','Artiste','Entreprise','Services','Éducation','Santé','Personnel','Organise les raccourcis sur cet appareil sans modifier votre forfait.'],
 'de-DE':['Meine Tätigkeit','Allgemein','Affiliate','Content Creator','Mentor','Künstler','Unternehmen','Dienstleistungen','Bildung','Gesundheit','Privat','Ordnet die Schnellzugriffe auf diesem Gerät, ohne Ihren Tarif zu ändern.'],
 'it-IT':['La mia attività','Generale','Affiliato','Creator di contenuti','Mentore','Artista','Azienda','Servizi','Istruzione','Salute','Personale','Organizza le scorciatoie su questo dispositivo senza cambiare il piano.']
}
export function activityLabels(language: Idioma){return labels[language] || labels['pt-BR']}
const order: Record<Activity,readonly string[]> = {general:[],affiliate:['bag','link','video'],creator:['video','link','image'],mentor:['link','video','bag'],artist:['music','video','image'],business:['bag','link','user'],services:['user','link','star'],education:['video','link','image'],health:['user','link','star'],personal:['user','image','music']}
export function orderTools<T extends {i:string}>(tools: readonly T[],activity:Activity): T[] {
 const priority=order[activity]; const rank=(key:string)=>{const i=priority.indexOf(key);return i<0?priority.length:i}
 return [...tools].sort((a,b)=>rank(a.i)-rank(b.i))
}
