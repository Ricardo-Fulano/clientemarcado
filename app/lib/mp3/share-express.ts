import {cleanFavorites,type Channel} from './share-favorites'
export type Progress={selected:Channel[];requested:Channel[];confirmed:Channel[];at:number;active:boolean}
const prefix='mp3.share.express.v2.'
const oldPrefix='mp3.share.express.v1.'
type Store=Pick<Storage,'getItem'|'setItem'|'removeItem'>
export const expressChannels:Channel[]=['WhatsApp','WhatsAppStatus','Stories']
const day=(at:number)=>{const d=new Date(at);return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`}
export function readProgress(store:Store,key:string,now=Date.now()):Progress|null{try{const v=JSON.parse(store.getItem(prefix+key)||store.getItem(oldPrefix+key)||'null');if(!v||typeof v.at!=='number'||!Number.isFinite(v.at)||v.at>now||day(v.at)!==day(now))return null;const selected=cleanFavorites(v.selected);return selected.length?{selected,requested:cleanFavorites(v.requested),confirmed:cleanFavorites(v.confirmed),at:v.at,active:v.active!==false}:null}catch{return null}}
export function writeProgress(store:Store,key:string,selected:Channel[],requested:Channel[],confirmed:Channel[]=[],active=true,now=Date.now()){try{const list=cleanFavorites(selected);if(!list.length)return;store.setItem(prefix+key,JSON.stringify({selected:list,requested:cleanFavorites(requested),confirmed:cleanFavorites(confirmed).filter(c=>requested.includes(c)),at:now,active}));store.removeItem(oldPrefix+key)}catch{}}
export function clearProgress(store:Store,key:string){try{store.removeItem(prefix+key);store.removeItem(oldPrefix+key)}catch{}}
// Store only destination identifiers and time, never the URL, media, caption or permissions.
export function browserProgress():Store{return {getItem(k){try{const v=window.localStorage.getItem(k);if(v!==null)return v}catch{}try{return window.sessionStorage.getItem(k)}catch{return null}},setItem(k,v){let ok=false;try{window.localStorage.setItem(k,v);ok=true}catch{}try{window.sessionStorage.setItem(k,v);ok=true}catch{}if(!ok)throw Error('storage')},removeItem(k){try{window.localStorage.removeItem(k)}catch{}try{window.sessionStorage.removeItem(k)}catch{}}}}
const confirmed=new Map<string,string>()
export function hasTextConsent(key:string,signature:string){return confirmed.get(key)===signature}
export function rememberTextConsent(key:string,signature:string){if(confirmed.size>=100)confirmed.clear();confirmed.set(key,signature)}
export function forgetTextConsent(key:string){confirmed.delete(key)}
