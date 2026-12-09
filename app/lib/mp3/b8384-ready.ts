import {IDIOMAS,normalizarIdioma} from '../i18n-global/idiomas'
import {studioTemplate} from './studio-templates'
const labels={
 queue:['Fila de ofertas','Offer queue','Cola de ofertas','File d’offres','Angebotsliste','Coda offerte'],
 queueHelp:['Selecione produtos da sua biblioteca e compartilhe um por vez. Nada é enviado automaticamente.','Choose products from your library and share one at a time. Nothing is sent automatically.','Elige productos de tu biblioteca y comparte uno a la vez. No hay envíos automáticos.','Choisissez vos produits et partagez-les un par un. Aucun envoi automatique.','Wähle eigene Produkte und teile sie einzeln. Kein automatischer Versand.','Scegli i tuoi prodotti e condividili uno alla volta. Nessun invio automatico.'],
 choose:['Escolher produto','Choose product','Elegir producto','Choisir un produit','Produkt auswählen','Scegli prodotto'],
 add:['Adicionar','Add','Añadir','Ajouter','Hinzufügen','Aggiungi'],
 addVisible:['Adicionar seleção atual (até 20)','Add current selection (up to 20)','Añadir selección actual (hasta 20)','Ajouter la sélection (20 max.)','Aktuelle Auswahl hinzufügen (max. 20)','Aggiungi selezione (max 20)'],
 prepare:['Preparar divulgação','Prepare share','Preparar difusión','Préparer le partage','Teilen vorbereiten','Prepara condivisione'],
 remove:['Retirar da fila','Remove from queue','Quitar de la cola','Retirer de la file','Aus Liste entfernen','Rimuovi dalla coda'],
 empty:['Nenhum produto na fila.','No products queued.','No hay productos en cola.','Aucun produit en attente.','Keine Produkte in der Liste.','Nessun prodotto in coda.'],
 local:['Fila temporária desta sessão; retirar não confirma envio.','Temporary session queue; removing does not confirm delivery.','Cola temporal de sesión; quitar no confirma envío.','File temporaire ; retirer ne confirme pas l’envoi.','Temporäre Liste; Entfernen bestätigt keinen Versand.','Coda temporanea; rimuovere non conferma l’invio.'],
 ready:['Legenda pronta','Ready caption','Texto listo','Légende prête','Fertiger Text','Testo pronto'],
 original:['Texto salvo','Saved text','Texto guardado','Texte enregistré','Gespeicherter Text','Testo salvato'],
 recommend:['Recomendação','Recommendation','Recomendación','Recommandation','Empfehlung','Consiglio'],
 offer:['Confira a oferta','Check the offer','Ver oferta','Voir l’offre','Angebot ansehen','Scopri offerta'],
 short:['Direto ao ponto','Short and direct','Breve y directo','Court et direct','Kurz und direkt','Breve e diretto'],
 niches:['Escolha um nicho','Choose a niche','Elige un nicho','Choisir une catégorie','Kategorie auswählen','Scegli una categoria'],
 signals:['Recomendações aprovadas na MiniPage, não vendas ou comissões. Sem amostra suficiente, não há indicação de tendência.','Approved MiniPage recommendations, not sales or commissions. No trend without enough data.','Recomendaciones aprobadas, no ventas ni comisiones. Sin datos suficientes no hay tendencia.','Recommandations approuvées, pas des ventes ni commissions. Pas de tendance sans données suffisantes.','Genehmigte Empfehlungen, keine Verkäufe oder Provisionen. Ohne ausreichende Daten kein Trend.','Consigli approvati, non vendite o commissioni. Nessuna tendenza senza dati sufficienti.'],
 collective:['Pesquisa coletiva','Collective search','Búsqueda colectiva','Recherche collective','Gemeinsame Suche','Ricerca collettiva'],
} as const
export const ready84Text=(locale:unknown,k:keyof typeof labels)=>labels[k][IDIOMAS.indexOf(normalizarIdioma(locale))]
export const queueLimit=20
export function queueAdd(current:readonly string[],incoming:readonly string[],allowed:readonly string[]){const permitted=new Set(allowed);return [...new Set([...current,...incoming])].filter(id=>permitted.has(id)).slice(0,queueLimit)}
export type ReadyStyle='recommend'|'offer'|'short'
export function readyCaption(locale:unknown,style:ReadyStyle,title:string){const safe=title.replace(/(?:https?:\/\/|www\.)[^\s]+/gi,'').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,120);if(!safe)return '';return style==='short'?safe:studioTemplate(normalizarIdioma(locale),style,safe)}
