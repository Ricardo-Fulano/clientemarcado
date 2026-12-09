// Fixed labels in the visitor's six languages; no translation service.
const words={
 followers:['Seguidores','Followers','Seguidores','Abonnés','Follower','Follower'],
 following:['Seguindo','Following','Siguiendo','Abonnements','Gefolgt','Seguiti'],
 follow:['Seguir','Follow','Seguir','Suivre','Folgen','Segui'],
 unfollow:['Deixar de seguir','Unfollow','Dejar de seguir','Se désabonner','Entfolgen','Smetti di seguire'],
 posts:['Publicações','Posts','Publicaciones','Publications','Beiträge','Pubblicazioni'],
 recent:['Publicações recentes','Recent posts','Publicaciones recientes','Publications récentes','Neueste Beiträge','Pubblicazioni recenti'],
 close:['Recolher','Collapse','Contraer','Réduire','Einklappen','Comprimi'],
 empty:['Ainda não há publicações disponíveis.','No posts available yet.','Aún no hay publicaciones disponibles.','Aucune publication disponible.','Noch keine Beiträge verfügbar.','Nessun post disponibile.'],
 feed:['Abrir Feed','Open Feed','Abrir Feed','Ouvrir le fil','Feed öffnen','Apri Feed'],
 settings:['Minha visibilidade','My visibility','Mi visibilidad','Ma visibilité','Meine Sichtbarkeit','La mia visibilità'],
 error:['Não foi possível concluir. Tente novamente.','Could not complete. Try again.','No se pudo completar. Inténtalo de nuevo.','Impossible de terminer. Réessayez.','Nicht abgeschlossen. Erneut versuchen.','Impossibile completare. Riprova.'],
 video:['Assistir vídeo','Watch video','Ver vídeo','Voir la vidéo','Video ansehen','Guarda video'],
 loading:['Carregando…','Loading…','Cargando…','Chargement…','Laden…','Caricamento…'],
 links:["Links", "Links", "Enlaces", "Liens", "Links", "Link"],
 next:["Mais publicações", "More posts", "Más publicaciones", "Plus de publications", "Weitere Beiträge", "Altri post"],
 previous:["Anteriores", "Previous", "Anteriores", "Précédentes", "Zurück", "Precedenti"],
 open:["Abrir publicação", "Open post", "Abrir publicación", "Ouvrir la publication", "Beitrag öffnen", "Apri post"],
 exclusive:["Só seguidores", "Followers only", "Solo seguidores", "Abonnés uniquement", "Nur Follower", "Solo follower"],
 collapse:["Fechar publicação", "Close post", "Cerrar publicación", "Fermer la publication", "Beitrag schließen", "Chiudi post"],
 page:["Página", "Page", "Página", "Page", "Seite", "Pagina"],
} as const
export type SlugSocialKey=keyof typeof words
export function slugSocialText(lang:string,key:SlugSocialKey){const i=['pt','en','es','fr','de','it'].indexOf(lang.toLowerCase().split('-')[0]);return words[key][i<0?0:i]}
