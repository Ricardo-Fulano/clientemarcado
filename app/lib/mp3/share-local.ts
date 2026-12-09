import {inspectProductUrl} from './commerce-url'
export const shareChannels=['WhatsApp','Telegram','Instagram','TikTok','Facebook','X','Threads','LinkedIn'] as const
export const mediaLimit=100*1024*1024
export function incomingLink(...values:unknown[]):string|null {
 const urls=new Set<string>()
 for(const v of values){if(typeof v!=='string'||v.length>8192)continue;for(const m of v.matchAll(/https:\/\/[^\s<>"']+/g)){if(inspectProductUrl(m[0]))urls.add(m[0])}}
 return urls.size===1?[...urls][0]:null
}
export function shareMessage(caption:string,url:string){return [caption.trim(),inspectProductUrl(url)?url:''].filter(Boolean).join('\n\n')}
export function mediaAllowed(f:{type:string;size:number}){return /^(image\/(png|jpeg|webp)|video\/(mp4|webm|quicktime))$/.test(f.type)&&f.size>0&&f.size<=mediaLimit}
export function shareDestination(channel:string,message:string,url:string){
 const q=encodeURIComponent(message),u=encodeURIComponent(url)
 if(!inspectProductUrl(url))return null
 if(channel==='WhatsApp')return 'https://wa.me/?text='+q
 if(channel==='Telegram')return 'https://t.me/share/url?url='+u+'&text='+encodeURIComponent(message.endsWith('\n\n'+url)?message.slice(0,-url.length-2):message===url?'':message)
 if(channel==='Facebook')return 'https://www.facebook.com/sharer/sharer.php?u='+u
 if(channel==='X')return 'https://twitter.com/intent/tweet?text='+q
 if(channel==='LinkedIn')return 'https://www.linkedin.com/sharing/share-offsite/?url='+u
 return null
}
