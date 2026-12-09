import { createHash, randomBytes } from 'node:crypto'
export const segments=['general','affiliate','creator','mentor','beauty','design','artist','business','services','education','health','personal'] as const
const uuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export const validId=(s:unknown):s is string=>typeof s==='string'&&uuidPattern.test(s)
const digest=(s:string)=>createHash('sha256').update(s,'utf8').digest('hex')
export const newInvite=()=>randomBytes(32).toString('base64url')
export const inviteHash=(s:string)=>digest(s)
export const emailHash=(tokenHash:string,email:string)=>digest(tokenHash+':'+email.trim().toLowerCase())
const tokenPattern=/^[A-Za-z0-9_-]{43}$/
const control=/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/
function text(x:unknown,max:number,required=false):string|null{
 if(typeof x!=='string')return null
 const v=x.trim();return v.length<=max&&(!required||v.length>0)&&!control.test(v)?v:null
}
export function materialUrl(x:unknown):string|null|undefined{
 if(x===null||x==='')return null
 if(typeof x!=='string'||x.length>2048||control.test(x)||/[\r\n\t]/.test(x)||x.includes('\\')||!x.startsWith('https://'))return undefined
 try{const u=new URL(x);if(u.protocol!=='https:'||u.username||u.password||!u.hostname||!u.hostname.includes('.')||u.hostname==='localhost'||u.hostname.endsWith('.localhost'))return undefined;return x}catch{return undefined}
}
export type Command={op:string;data:Record<string,unknown>;token?:string}
export function parseCommunityCommand(input:unknown):Command|null{
 if(!input||typeof input!=='object'||Array.isArray(input))return null
 const x=input as Record<string,unknown>;const op=x.op;if(typeof op!=='string')return null
 const only=(...keys:string[])=>Object.keys(x).every(k=>['op',...keys].includes(k))
 const id=validId(x.id)?x.id:null
 const target=validId(x.target)?x.target:null
 if(op==='discoverOpen')return only()?{op,data:{}}:null
 if(op==='joinOpen')return only('id')&&id?{op,data:{id}}:null
 if(op==='notify')return only('enabled')&&typeof x.enabled==='boolean'?{op,data:{enabled:x.enabled}}:null
 if(op==='join')return only('token')&&typeof x.token==='string'&&tokenPattern.test(x.token)?{op,data:{tokenHash:inviteHash(x.token)}}:null
 if(op==='create'||op==='update'){
  const name=text(x.name,100,true),description=text(x.description,1500),segment=x.segment
  if((x.openAccess!==undefined&&typeof x.openAccess!=='boolean')||!only(...(op==='update'?['id']:[]),'name','description','segment',...(op==='create'?['openAccess']:[]))||(op==='update'&&!id)||name===null||description===null||!segments.includes(segment as typeof segments[number]))return null
  return {op,data:{...(id?{id}:{}),name,description,segment,...(op==='create'?{openAccess:x.openAccess===true}:{})}}
 }
 if(!id)return null
 if(op==='leave')return only('id')?{op,data:{id}}:null
 if(op==='invite'){
  const email=text(x.email,254),max=x.maxUses,days=x.days
  if(!only('id','email','maxUses','days','approval')||email===null||(email!==''&&(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||/[^\x21-\x7e]/.test(email)))||typeof max!=='number'||!Number.isInteger(max)||max<1||max>100||typeof days!=='number'||!Number.isInteger(days)||days<1||days>7||typeof x.approval!=='boolean'||(email!==''&&max!==1))return null
  const token=newInvite(),tokenHash=inviteHash(token)
  return {op,token,data:{id,tokenHash,emailHash:email?emailHash(tokenHash,email):null,maxUses:max,days,approval:x.approval}}
 }
 if(['revokeInvite','removeMaterial','resolveReport'].includes(op))return only('id','target')&&target?{op,data:{id,target}}:null
 if(op==='member')return only('id','target','decision')&&target&&['approve','reject','suspend','resume','remove','allowReapply','moderator','member'].includes(String(x.decision))&&typeof x.decision==='string'?{op,data:{id,target,decision:x.decision}}:null
 if(op==='category'){
  const name=text(x.name,80,true)
  return only('id','target','name')&&(x.target===null||target)&&name!==null?{op,data:{id,target,name}}:null
 }
 if(op==='material'){
  const title=text(x.title,120,true),body=text(x.body,4000),url=materialUrl(x.url),category=validId(x.category)?x.category:null
  if(!only('id','target','category','kind','title','body','url','rights')||(x.target!==null&&!target)||(x.category!==null&&!category)||!['material','notice'].includes(String(x.kind))||typeof x.kind!=='string'||title===null||body===null||url===undefined||(!body&&!url)||x.rights!==true)return null
  return {op,data:{id,target,category,kind:x.kind,title,body,url,rights:true}}
 }
 if(op==='report'){
  const note=text(x.note,500)
  return only('id','target','reason','note')&&target&&typeof x.reason==='string'&&['spam','rights','unsafe','other'].includes(x.reason)&&note!==null?{op,data:{id,target,reason:x.reason,note}}:null
 }
 return null
}
