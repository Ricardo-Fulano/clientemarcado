import 'server-only'
import type {SupabaseClient} from '@supabase/supabase-js'
import {coverPath} from './b79-cover'
export const sharedEnabled=()=>process.env.MP3_B79H_ENABLED==='true'
export const sharedHosts=()=> (process.env.MP3_B79H_ALLOWED_HOSTS||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean)
export type SharedRef={link_id:string;owner_id:string;original_url:string;slot:number;path:string}
export const refKey=(id:string,slot:number)=>id+':'+slot
export async function sharedRefs(client:SupabaseClient,owner:string,ids?:string[]){
 const result=new Map<string,SharedRef>();if(ids&&!ids.length)return result
 // Always resolve previously adopted references, even after new adoption is disabled.
 const batches=ids?Array.from({length:Math.ceil(ids.length/100)},(_,i)=>ids.slice(i*100,(i+1)*100)):[undefined];
 for(const batch of batches){let q=client.from('mp79h_refs').select('link_id,owner_id,original_url,slot,path').eq('owner_id',owner);if(batch)q=q.in('link_id',batch);
 const {data,error}=await q.limit(batch?batch.length*8:800);
 if(error){if(!sharedEnabled()&&['42P01','PGRST205'].includes(error.code))return result;throw Error('unavailable')}
 for(const r of (data||[]) as SharedRef[]){if(r.owner_id!==owner||!/^b79h\/[0-9a-f-]{36}\/[0-9a-f]{64}\.webp$/.test(r.path))throw Error('unavailable');result.set(refKey(r.link_id,r.slot),r)}}return result
}
export function resolvedPath(refs:Map<string,SharedRef>,c:{owner:string;link:string;slot:number;remote:boolean;original:string}){
 const r=refs.get(refKey(c.link,c.slot));if(r){if(r.owner_id!==c.owner||r.original_url!==c.original||c.remote)throw Error('denied');return r.path}return coverPath(c)
}
export async function resolvedCoverPath(client:SupabaseClient,c:{owner:string;link:string;slot:number;remote:boolean;original:string}){return resolvedPath(await sharedRefs(client,c.owner,[c.link]),c)}

// readImage and recheckCover are already authorized by the Feed RPC. Never accept a path from the browser.
export function feedReadPath(c:{owner:string;link:string;slot:number;remote:boolean;sha256?:string;sharedPath?:unknown}){
 if(c.sharedPath==null)return coverPath(c)
 if(c.remote||typeof c.sharedPath!=='string'||!/^b79h\/[0-9a-f-]{36}\/[0-9a-f]{64}\.webp$/.test(c.sharedPath)||!c.sha256||!c.sharedPath.endsWith('/'+c.sha256+'.webp'))throw Error('denied')
 return c.sharedPath
}
