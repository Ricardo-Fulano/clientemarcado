import {normalizarIdioma,IDIOMAS} from '../i18n-global/idiomas'
const labels={
 settings:['Interações da publicação','Post interactions','Interacciones de la publicación','Interactions de la publication','Beitragsinteraktionen','Interazioni del post'],
 likes:['Permitir curtidas','Allow likes','Permitir Me gusta','Autoriser les mentions J’aime','Likes erlauben','Consenti Mi piace'],
 comments:['Permitir comentários','Allow comments','Permitir comentarios','Autoriser les commentaires','Kommentare erlauben','Consenti commenti'],
 pinned:['Fixar publicação','Pin post','Fijar publicación','Épingler la publication','Beitrag anheften','Fissa post'],
 pinnedLabel:['Fixada','Pinned','Fijada','Épinglée','Angeheftet','Fissato'],
 like:['Curtir','Like','Me gusta','J’aime','Gefällt mir','Mi piace'],
 unlike:['Descurtir','Unlike','Quitar Me gusta','Retirer J’aime','Like entfernen','Non mi piace più'],
 closed:['Comentários encerrados','Comments closed','Comentarios cerrados','Commentaires fermés','Kommentare geschlossen','Commenti chiusi'],
 changed:['As permissões mudaram. Atualize a publicação.','Permissions changed. Refresh the post.','Los permisos cambiaron. Actualiza la publicación.','Les autorisations ont changé. Actualisez la publication.','Berechtigungen geändert. Beitrag aktualisieren.','Permessi modificati. Aggiorna il post.'],
 personalize:['Personalizar prompt','Customize prompt','Personalizar prompt','Personnaliser le prompt','Prompt personalisieren','Personalizza prompt'],
 promptHint:['Use {{nome}} ou {{nicho}} para criar campos editáveis no prompt.','Use {{name}} or {{niche}} to create editable prompt fields.','Usa {{nombre}} o {{nicho}} para crear campos editables.','Utilisez {{nom}} ou {{niche}} pour créer des champs modifiables.','Verwende {{Name}} oder {{Nische}} für bearbeitbare Felder.','Usa {{nome}} o {{nicchia}} per creare campi modificabili.'],
 copyPrompt:['Copiar meu prompt','Copy my prompt','Copiar mi prompt','Copier mon prompt','Meinen Prompt kopieren','Copia il mio prompt'],
 preview:['Prévia do prompt','Prompt preview','Vista previa del prompt','Aperçu du prompt','Prompt-Vorschau','Anteprima del prompt'],
 copyHint:['O texto é copiado para usar na IA de sua preferência.','Copy the text to use in your preferred AI.','Copia el texto para usarlo en tu IA preferida.','Copiez le texte pour utiliser votre IA préférée.','Kopiere den Text für deine bevorzugte KI.','Copia il testo per la tua IA preferita.'],
 copied:['Prompt copiado','Prompt copied','Prompt copiado','Prompt copié','Prompt kopiert','Prompt copiato'],
 copyError:['Não foi possível copiar','Could not copy','No se pudo copiar','Copie impossible','Kopieren fehlgeschlagen','Impossibile copiare'],
 save:['Salvar','Save','Guardar','Enregistrer','Speichern','Salva'],
 cancel:['Cancelar','Cancel','Cancelar','Annuler','Abbrechen','Annulla'],
} as const
export function b124Text(locale:string,k:keyof typeof labels){return labels[k][Math.max(0,IDIOMAS.indexOf(normalizarIdioma(locale)))]}
