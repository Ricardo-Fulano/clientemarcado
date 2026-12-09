import {IDIOMAS,normalizarIdioma} from '../i18n-global/idiomas'
const labels={
 studio:['Criar banner','Create banner','Crear banner','Créer une bannière','Banner erstellen','Crea banner'],
 template:['Modelo','Template','Modelo','Modèle','Vorlage','Modello'],
 headline:['Título','Headline','Título','Titre','Titel','Titolo'],
 subtitle:['Subtítulo','Subtitle','Subtítulo','Sous-titre','Untertitel','Sottotitolo'],
 color:['Cor de destaque','Accent color','Color de acento','Couleur d’accent','Akzentfarbe','Colore accento'],
 photo:['Foto própria (opcional)','Own photo (optional)','Foto propia (opcional)','Photo personnelle (facultative)','Eigenes Foto (optional)','Foto propria (opzionale)'],
 removePhoto:['Remover foto','Remove photo','Quitar foto','Retirer la photo','Foto entfernen','Rimuovi foto'],
 download:['Baixar banner','Download banner','Descargar banner','Télécharger','Banner laden','Scarica banner'],
 apply:['Aplicar como capa','Apply as cover','Aplicar como portada','Appliquer en couverture','Als Titelbild verwenden','Applica come copertina'],
 rights:['Tenho autorização para usar a imagem.','I have permission to use the image.','Tengo permiso para usar la imagen.','Je suis autorisé à utiliser cette image.','Ich darf das Bild verwenden.','Ho il permesso di usare l’immagine.'],
 error:['Não foi possível concluir. Tente novamente.','Could not complete. Try again.','No se pudo completar. Inténtalo de nuevo.','Impossible de terminer. Réessayez.','Nicht abgeschlossen. Erneut versuchen.','Impossibile completare. Riprova.'],
 applied:['Capa aplicada.','Cover applied.','Portada aplicada.','Couverture appliquée.','Titelbild angewendet.','Copertina applicata.'],
 queue:['Fila salva','Saved queue','Cola guardada','File enregistrée','Gespeicherte Liste','Coda salvata'],
 refresh:['Atualizar','Refresh','Actualizar','Actualiser','Aktualisieren','Aggiorna'],
 schedule:['Agendar no Feed','Schedule to Feed','Programar en Feed','Planifier dans le fil','Im Feed planen','Pianifica nel Feed'],
 date:['Data e hora local','Local date and time','Fecha y hora local','Date et heure locales','Lokales Datum und Uhrzeit','Data e ora locale'],
 consent:['Autorizo publicar este produto com meu link no Feed público, sem foto.','I authorize posting this product with my link in the public Feed, without a photo.','Autorizo publicar este producto con mi enlace en el Feed público, sin foto.','J’autorise la publication de ce produit avec mon lien dans le fil public, sans photo.','Ich erlaube den öffentlichen Feed-Beitrag mit meinem Link, ohne Foto.','Autorizzo la pubblicazione del prodotto con il mio link nel Feed pubblico, senza foto.'],
 pending:['Na fila','Queued','En cola','En file','In Warteschlange','In coda'],
 scheduled:['Agendado','Scheduled','Programado','Planifié','Geplant','Pianificato'],
 published:['Enviado ao Feed','Sent to Feed','Enviado al Feed','Envoyé au fil','An Feed gesendet','Inviato al Feed'],
 failed:['Não publicado','Not published','No publicado','Non publié','Nicht veröffentlicht','Non pubblicato'],
 cancel:['Cancelar agendamento','Cancel schedule','Cancelar programación','Annuler la planification','Planung abbrechen','Annulla pianificazione'],
 noSchedule:['Agendamento ainda não habilitado. Compartilhe manualmente.','Scheduling is not enabled yet. Share manually.','La programación no está habilitada. Comparte manualmente.','Planification non activée. Partagez manuellement.','Planung noch nicht aktiviert. Manuell teilen.','Pianificazione non attiva. Condividi manualmente.'],
 note:['Sem disparos externos. A fila fica na sua conta.','No external sending. The queue stays in your account.','Sin envíos externos. La cola queda en tu cuenta.','Aucun envoi externe. La file reste dans votre compte.','Kein externer Versand. Die Liste bleibt in deinem Konto.','Nessun invio esterno. La coda resta nel tuo account.'],
 unavailable:['Produto indisponível ou alterado.','Product unavailable or changed.','Producto no disponible o modificado.','Produit indisponible ou modifié.','Produkt nicht verfügbar oder geändert.','Prodotto non disponibile o modificato.'],
 timing:['Agende de 5 minutos a 30 dias. Intervalo mínimo de 15 minutos; a execução pode atrasar.','Schedule 5 minutes to 30 days ahead. At least 15 minutes apart; execution may be delayed.','Programa de 5 minutos a 30 días. Intervalo mínimo de 15 minutos; puede haber retrasos.','Planifiez de 5 minutes à 30 jours. Intervalle minimal de 15 minutes ; retard possible.','Plane 5 Minuten bis 30 Tage im Voraus. Mindestens 15 Minuten Abstand; Verzögerungen möglich.','Pianifica da 5 minuti a 30 giorni. Almeno 15 minuti tra gli invii; possibili ritardi.'],
 loading:['Carregando…','Loading…','Cargando…','Chargement…','Laden…','Caricamento…'],
} as const
export const b86Text=(locale:unknown,key:keyof typeof labels)=>labels[key][IDIOMAS.indexOf(normalizarIdioma(locale))]
export const studioThemes=[
 {name:['Casa','Home','Hogar','Maison','Wohnen','Casa'],bg:'#EDE4D5',ink:'#39291E',accent:'#8C583D'},
 {name:['Maternidade','Maternity','Maternidad','Maternité','Mutterschaft','Maternità'],bg:'#F4DDE4',ink:'#502D3E',accent:'#A74870'},
 {name:['Moda','Fashion','Moda','Mode','Mode','Moda'],bg:'#211820',ink:'#FFFFFF',accent:'#E8B88B'},
 {name:['Tecnologia','Technology','Tecnología','Technologie','Technik','Tecnologia'],bg:'#101C35',ink:'#FFFFFF',accent:'#70E1D5'},
 {name:['Beleza','Beauty','Belleza','Beauté','Beauty','Bellezza'],bg:'#EEE2F4',ink:'#44244F',accent:'#8B4B91'},
 {name:['Ofertas','Deals','Ofertas','Offres','Angebote','Offerte'],bg:'#0B0A10',ink:'#FFFFFF',accent:'#C9FA45'},
] as const
export const themeName=(locale:unknown,i:number)=>studioThemes[i]?.name[IDIOMAS.indexOf(normalizarIdioma(locale))]||''
export const safeBannerText=(v:string,n:number)=>v.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,n)
export function scheduleISO(v:string,now=Date.now()):string|null{if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(v))return null;const d=new Date(v);const ms=d.getTime();if(!Number.isFinite(ms)||ms<now+300000||ms>now+30*86400000)return null;const pad=(n:number)=>String(n).padStart(2,'0');if(`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`!==v)return null;return d.toISOString()}
