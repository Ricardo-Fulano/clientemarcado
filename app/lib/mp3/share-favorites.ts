// Device-local UI preference only. Never store consent, URLs, media, tokens or recipients.
export const favoriteChannels=['WhatsApp','WhatsAppStatus','Stories','Instagram','Facebook','Feed','Other','Telegram','TikTok','X','Threads','LinkedIn'] as const
export type Channel=typeof favoriteChannels[number]
const key='minipage.share.favorites.v1'
type StorageLike={getItem:(key:string)=>string|null;setItem:(key:string,value:string)=>void}
export function cleanFavorites(value:unknown):Channel[]{
 if(!Array.isArray(value))return []
 return [...new Set(value.filter((v):v is Channel=>typeof v==='string'&&(favoriteChannels as readonly string[]).includes(v)))]
}
export function readFavorites(storage:StorageLike):Channel[]{try{return cleanFavorites(JSON.parse(storage.getItem(key)||'[]'))}catch{return []}}
export function writeFavorites(storage:StorageLike,channels:unknown){storage.setItem(key,JSON.stringify(cleanFavorites(channels)))}
export function sameFavorites(a:Channel[],b:Channel[]){return a.length===b.length&&a.every(c=>b.includes(c))}
