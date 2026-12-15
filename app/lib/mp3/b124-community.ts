import {parseFeedCommand} from './feed-input'
export type CommunityControls={likes:boolean;comments:boolean;pinned:boolean}
const id=(x:unknown):x is string=>typeof x==='string'&&/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(x)
const controls=(x:unknown):x is CommunityControls=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===3&&['likes','comments','pinned'].every(k=>typeof (x as Record<string,unknown>)[k]==='boolean')
export function parseCommunityFeed(raw:unknown):{op:string;data:Record<string,unknown>}|null{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null
 const r=raw as Record<string,unknown>;if(!id(r.community))return null
 const base={community:r.community};
 if(r.op==='communityLike')return id(r.id)&&typeof r.enabled==='boolean'?{op:r.op,data:{...base,id:r.id,enabled:r.enabled}}:null
 if(r.op==='communitySettings')return id(r.id)&&controls(r.controls)?{op:r.op,data:{...base,id:r.id,controls:r.controls}}:null
 const parsed=parseFeedCommand(raw);if(!parsed)return null
 if(r.controls!==undefined){if(parsed.op!=='create'||!controls(r.controls))return null;parsed.data.controls=r.controls}
 return parsed
}
export function promptFields(s:string):string[]{return [...new Set(Array.from(s.matchAll(/\{\{([^{}\r\n]{1,60})\}\}/g),m=>m[1].trim()).filter(Boolean))].slice(0,10)}
export function fillPrompt(s:string,values:Record<string,string>):string{return s.replace(/\{\{([^{}\r\n]{1,60})\}\}/g,(whole,key:string)=>Object.hasOwn(values,key.trim())&&values[key.trim()].trim()?values[key.trim()].trim().slice(0,160):whole)}
