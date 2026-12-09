import {videoLink} from './video-link'
export const publicKinds=['product','event','service','release','campaign','update'] as const
export const privateKinds=['discussion','question','poll'] as const
export const feedViews=['following','discover','opportunities','saved','mine'] as const
export type FeedView=typeof feedViews[number]
export function feedView(value:unknown):FeedView{return typeof value==='string'&&feedViews.includes(value as FeedView)?value as FeedView:'discover'}
export const reportReasons=['spam','misleading','abuse','rights','other'] as const
const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(v)
const plain=(v:unknown,max:number,min=0):v is string=>typeof v==='string'&&v.trim().length>=min&&v.trim().length<=max&&!/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(v)&&!/(https?:\/\/|www\.|[\w.%+-]+@[\w.-]+\.[a-z]{2,})/i.test(v)
export function parseFeedCommand(raw:unknown):{op:string;data:Record<string,unknown>}|null{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null
 const r=raw as Record<string,unknown>,op=r.op,c=r.community
 if(typeof op!=='string'||(c!==undefined&&c!==null&&!uuid(c)))return null
 const data:Record<string,unknown>={community:c??null};const kinds:readonly string[]=c?privateKinds:publicKinds
 const page=()=>typeof r.page==='number'&&Number.isInteger(r.page)&&r.page>=0&&r.page<=49?r.page:r.page===undefined?0:null
 if(op==='availability')return {op,data}
 if(op==='list'||op==='queue'||op==='comments'){
  const p=page();if(p===null)return null;data.page=p
  if(op==='list'){const q=r.q??'',kind=r.kind??'',cat=r.category??null;if(typeof q!=='string'||q.length>80||/[\x00-\x1f\x7f]/.test(q)||typeof kind!=='string'||(kind!==''&&!kinds.includes(kind))||(cat!==null&&(!c||!uuid(cat))))return null;const tab=r.tab??'following';if(typeof tab!=='string'||!feedViews.includes(tab as FeedView)||(c&&tab==='mine'))return null;Object.assign(data,{q:q.trim(),kind,category:cat,tab})}
  if(op==='comments'){if(!uuid(r.id))return null;data.id=r.id}
  return {op,data}
 }
 if(op==='create'){
  const {kind,title,body='',category=null,options=[]}=r
  if(typeof kind!=='string'||!kinds.includes(kind)||!plain(title,120,1)||!plain(body,1500)||r.consent!==true||(category!==null&&(!c||!uuid(category)))||!Array.isArray(options))return null
  if(kind==='poll'){if(options.length<2||options.length>4||!options.every(x=>plain(x,80,1)&&!x.includes('@'))||new Set(options.map(x=>x.trim().toLowerCase())).size!==options.length)return null}else if(options.length)return null
  const video=r.videoUrl==null||r.videoUrl===''?null:videoLink(r.videoUrl);if(r.videoUrl!=null&&r.videoUrl!==''&&(!video||c))return null
  return {op,data:{...data,videoUrl:video,kind,title:title.trim(),body:body.trim(),category,options:options.map(x=>x.trim()),consent:true,discoverable:!c&&r.discoverable===true}}
 }
 if(!uuid(r.id))return null;data.id=r.id
 if(op==='react')return !c&&['like','save'].includes(String(r.reaction))&&typeof r.enabled==='boolean'&&(r.emoji===undefined||(r.reaction==='like'&&['like','love','wow','fire','adore'].includes(String(r.emoji))))?{op,data:{...data,reaction:r.reaction,enabled:r.enabled,...(r.emoji===undefined?{}:{emoji:r.emoji})}}:null
 if(op==='commentReact')return !c&&uuid(r.commentId)&&typeof r.enabled==='boolean'?{op,data:{...data,commentId:r.commentId,enabled:r.enabled}}:null
 if(op==='remove')return {op,data}
 if(op==='comment')return plain(r.body,500,1)&&(r.parentId==null||(!c&&uuid(r.parentId)))?{op,data:{...data,body:r.body.trim(),...(r.parentId==null?{}:{parentId:r.parentId})}}:null
 if(op==='vote')return c&&typeof r.choice==='number'&&Number.isInteger(r.choice)&&r.choice>=0&&r.choice<=3?{op,data:{...data,choice:r.choice}}:null
 if(op==='removeComment')return uuid(r.commentId)?{op,data:{...data,commentId:r.commentId}}:null
 if(op==='report')return reportReasons.includes(r.reason as typeof reportReasons[number])&&(r.commentId===undefined||r.commentId===null||uuid(r.commentId))?{op,data:{...data,reason:r.reason,commentId:r.commentId??null}}:null
 if(op==='decide'){const report=r.reportId??null;return ((report===null&&!c&&['approve','reject'].includes(String(r.decision)))||(uuid(report)&&['dismiss','remove'].includes(String(r.decision))))?{op,data:{...data,reportId:report,decision:r.decision}}:null}
 return null
}
