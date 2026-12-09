import {IDIOMAS,normalizarIdioma} from '../i18n-global/idiomas'
const copy={
 title:['Compartilhar rápido','Quick share','Compartir rápido','Partage rapide','Schnell teilen','Condivisione rapida'],
 native:['Mais aplicativos','More apps','Más aplicaciones','Autres applications','Weitere Apps','Altre app'],
 advanced:['Mais opções e personalização','More options and customization','Más opciones y personalización','Plus d’options et personnalisation','Weitere Optionen und Anpassung','Altre opzioni e personalizzazione'],
 photo:['Usar foto salva','Use saved photo','Usar foto guardada','Utiliser la photo enregistrée','Gespeichertes Foto verwenden','Usa foto salvata'],
 media:['Compartilhar mídia e legenda','Share media and caption','Compartir archivo y texto','Partager le média et le texte','Medium und Text teilen','Condividi file e testo'],
 preparing:['Preparando arquivo…','Preparing file…','Preparando archivo…','Préparation du fichier…','Datei wird vorbereitet…','Preparazione file…'],
 ready:['Arquivo pronto','File ready','Archivo listo','Fichier prêt','Datei bereit','File pronto'],
 rights:['Tenho autorização para compartilhar esta mídia fora da MiniPage.','I have permission to share this media outside MiniPage.','Tengo permiso para compartir este archivo fuera de MiniPage.','Je suis autorisé à partager ce média hors de MiniPage.','Ich darf dieses Medium außerhalb von MiniPage teilen.','Ho il permesso di condividere questo file fuori da MiniPage.'],
 fallback:['Seu dispositivo não aceita este compartilhamento. Baixe a mídia e copie a legenda.','Your device cannot share this content. Download the media and copy the caption.','Tu dispositivo no permite compartir este contenido. Descarga el archivo y copia el texto.','Votre appareil ne permet pas ce partage. Téléchargez le média et copiez le texte.','Dein Gerät unterstützt dieses Teilen nicht. Medium herunterladen und Text kopieren.','Il dispositivo non supporta questa condivisione. Scarica il file e copia il testo.'],
 fail:['Não foi possível preparar o arquivo. Reabra o produto ou use o link.','Could not prepare the file. Reopen the product or use the link.','No se pudo preparar el archivo. Reabre el producto o usa el enlace.','Impossible de préparer le fichier. Rouvrez le produit ou utilisez le lien.','Datei konnte nicht vorbereitet werden. Produkt erneut öffnen oder Link verwenden.','Impossibile preparare il file. Riapri il prodotto o usa il link.'],
 textOnly:['Somente texto e link','Text and link only','Solo texto y enlace','Texte et lien uniquement','Nur Text und Link','Solo testo e link'],
 appNote:['Confirme o envio no aplicativo. Alguns apps não mantêm a legenda ou o link; copie-os se necessário.','Confirm sending in the app. Some apps drop the caption or link; copy them if needed.','Confirma el envío en la app. Algunas apps omiten el texto o enlace; cópialos si es necesario.','Confirmez l’envoi dans l’app. Certaines apps ignorent le texte ou le lien ; copiez-les si nécessaire.','Versand in der App bestätigen. Manche Apps übernehmen Text oder Link nicht; bei Bedarf kopieren.','Conferma l’invio nell’app. Alcune app omettono testo o link; copiali se necessario.'],
 opened:['Compartilhamento acionado','Share opened','Compartir iniciado','Partage lancé','Teilen geöffnet','Condivisione avviata'],
 remove:['Retirar mídia','Remove media','Quitar archivo','Retirer le média','Medium entfernen','Rimuovi file'],
 choose:['Escolher outra foto','Choose another photo','Elegir otra foto','Choisir une autre photo','Anderes Foto auswählen','Scegli un’altra foto'],
} as const
export const b80Text=(locale:unknown,k:keyof typeof copy)=>copy[k][IDIOMAS.indexOf(normalizarIdioma(locale))]
