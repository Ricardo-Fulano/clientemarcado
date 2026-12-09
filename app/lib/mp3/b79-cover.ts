import 'server-only'
import {createHash} from 'node:crypto'
import {mediaId} from './feed-media-input'
import {approvedImage,remotePublicationAllowed} from './universal-policy'
export const b79Enabled=()=>process.env.MP3_B79_ENABLED==='true'
export function coverAllowed(c:unknown):c is {slot:number;remote:boolean;source:string|null;original:string;owner:string;link:string;sha256?:string}{
 if(!c||typeof c!=='object')return false
 const x=c as Record<string,unknown>
 return mediaId(x.owner)&&mediaId(x.link)&&typeof x.slot==='number'&&Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=8&&typeof x.original==='string'&&typeof x.remote==='boolean'&&(!x.remote?x.source===null:typeof x.source==='string'&&remotePublicationAllowed(x.original)&&approvedImage(x.source,x.original,true))
}
export const coverPath=(c:{owner:string;link:string;slot:number;remote:boolean})=>`${c.owner}/${c.link}/${c.remote?'remote':'local'}-${c.slot}.webp`
export const coverHash=(b:Buffer)=>createHash('sha256').update(b).digest('hex')
export function validCoverBytes(b:Buffer){return b.length>=20&&b.length<=307200&&b.toString('ascii',0,4)==='RIFF'&&b.readUInt32LE(4)===b.length-8&&b.toString('ascii',8,12)==='WEBP'}
