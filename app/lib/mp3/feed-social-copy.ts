import {normalizarIdioma} from '../i18n-global/idiomas'
import {segments} from './explore-input'
const copy={
 showcase:['Vitrine','Showcase','Vitrina','Vitrine','Auswahl','Vetrina'],
 ownPage:['Abrir minha MiniPage','Open my MiniPage','Abrir mi MiniPage','Ouvrir ma MiniPage','Meine MiniPage öffnen','Apri la mia MiniPage'],
 communitiesShort:['Comunidades','Communities','Comunidades','Communautés','Communitys','Community'],
 filters:["Filtrar", "Filter", "Filtrar", "Filtrer", "Filtern", "Filtra"],
 noMatches:["Nenhum resultado", "No results", "Sin resultados", "Aucun résultat", "Keine Ergebnisse", "Nessun risultato"],
 tryOther:["Experimente outra busca ou filtro.", "Try another search or filter.", "Prueba otra búsqueda o filtro.", "Essayez une autre recherche ou un autre filtre.", "Versuche eine andere Suche oder einen anderen Filter.", "Prova un’altra ricerca o un altro filtro."],
 clear:["Limpar filtros", "Clear filters", "Borrar filtros", "Effacer les filtres", "Filter löschen", "Cancella filtri"],
 emptySaved:["Seus salvos ficam aqui", "Your saved posts go here", "Tus guardados aparecen aquí", "Vos enregistrements sont ici", "Hier sind deine gespeicherten Beiträge", "Qui trovi i post salvati"],
 savedHint:["Salve publicações interessantes para encontrar depois.", "Save interesting posts to find them later.", "Guarda publicaciones interesantes para encontrarlas después.", "Enregistrez les publications intéressantes pour les retrouver.", "Speichere interessante Beiträge für später.", "Salva i post interessanti per ritrovarli."],
 emptyFollowing:["Novidades de quem você segue", "Updates from people you follow", "Novedades de quienes sigues", "Actualités des profils suivis", "Neues von gefolgten Profilen", "Novità dei profili seguiti"],
 followingHint:["Encontre pessoas e acompanhe suas publicações.", "Find people and follow their updates.", "Encuentra personas y sigue sus publicaciones.", "Trouvez des personnes et suivez leurs publications.", "Finde Personen und folge ihren Beiträgen.", "Trova persone e segui i loro post."],
 emptyOffers:["Vitrine sem publicações por enquanto", "No showcase posts yet", "Aún no hay publicaciones en la vitrina", "Aucune publication en vitrine", "Noch keine Beiträge in der Auswahl", "Nessun post in vetrina"],
 offersHint:["Explore outras publicações enquanto chegam novidades.", "Explore other posts while new ones arrive.", "Explora otras publicaciones mientras llegan novedades.", "Explorez d’autres publications en attendant les nouveautés.", "Entdecke weitere Beiträge, bis es Neues gibt.", "Esplora altri post in attesa di novità."],
 emptyDiscover:["Descubra novas conexões", "Discover new connections", "Descubre nuevas conexiones", "Découvrez de nouvelles connexions", "Entdecke neue Kontakte", "Scopri nuove connessioni"],
 discoverHint:["Encontre criadores e profissionais para acompanhar.", "Find creators and professionals to follow.", "Encuentra creadores y profesionales para seguir.", "Trouvez des créateurs et des professionnels à suivre.", "Finde Kreative und Profis, denen du folgen möchtest.", "Trova creator e professionisti da seguire."],
 posts:['Publicações','Posts','Publicaciones','Publications','Beiträge','Post'],
 people:['Pessoas','People','Personas','Personnes','Personen','Persone'],
} as const
export type SocialKey=keyof typeof copy
const locales=['pt-BR','en-US','es-ES','fr-FR','de-DE','it-IT']
export function socialText(locale:unknown,k:SocialKey){return copy[k][Math.max(0,locales.indexOf(normalizarIdioma(locale)))]||copy[k][0]}
export type Person={slug:string;name:string;segment:typeof segments[number]|'';followed:boolean}
export function profileHref(v:unknown):string|null{return typeof v==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(v)?'/'+v:null}
// Only render the fields of the existing opt-in discovery API that this UI needs.
export function parsePeople(v:unknown):Person[]|null{
 if(!Array.isArray(v)||v.length>20)return null
 const items:Person[]=[];const seen=new Set<string>()
 for(const raw of v){if(!raw||typeof raw!=='object')return null;const {slug,name,segment,followed}=raw
  if(typeof slug!=='string'||!profileHref(slug)||typeof name!=='string'||!name.trim()||name.length>240||typeof followed!=='boolean'||typeof segment!=='string'||(segment!==''&&!(segments as readonly string[]).includes(segment)))return null
  if(!seen.has(slug)){seen.add(slug);items.push({slug,name,segment:segment as Person['segment'],followed})}
 }return items
}
