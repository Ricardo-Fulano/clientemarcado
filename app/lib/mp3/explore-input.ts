import {countryOptions} from './country-options'
export const segments=['beauty','home','fashion','tech','education','music','services','other'] as const
export const roles=['creator','affiliate','mentor','business','professional'] as const
export const languages=['pt-BR','en-US','es-ES','fr-FR','de-DE','it-IT'] as const
export const reasons=['spam','misleading','abuse','other'] as const
export const simpleOps=['availability','settings','hide','blocks'] as const
const valid=(v:unknown,options:readonly string[])=>typeof v==='string'&&(v===''||options.includes(v))
const slug=(v:unknown)=>typeof v==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(v)
export function parseExploreCommand(raw:unknown):{op:string;data:Record<string,unknown>}|null{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null
 const r=raw as Record<string,unknown>,op=r.op;if(typeof op!=='string')return null
 if((simpleOps as readonly string[]).includes(op))return {op,data:{}}
 const {segment='',country='',language='',role='',q='',mode='all',page=0}=r
 if(op==='discover'||op==='publish'){
  if(!valid(segment,segments)||!valid(country,countryOptions)||!valid(language,languages))return null
  if(op==='publish')return valid(role,roles)&&r.consent===true&&typeof r.recognition==='boolean'?{op,data:{segment,country,language,role,consent:true,recognition:r.recognition}}:null
  if(typeof q!=='string'||q.length>80||/[\x00-\x1f\x7f]/.test(q)||!['all','follow','save'].includes(String(mode))||typeof mode!=='string'||typeof page!=='number'||!Number.isInteger(page)||page<0||page>19)return null
  return {op,data:{segment,country,language,q:q.trim(),mode,page}}
 }
 if(op==='unblock')return typeof r.id==='string'&&/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(r.id)?{op,data:{id:r.id}}:null
 if(!['follow','unfollow','save','unsave','block','report'].includes(op)||!slug(r.slug))return null
 if(op==='report'&&!reasons.includes(r.reason as typeof reasons[number]))return null
 return {op,data:{slug:r.slug,...(op==='report'?{reason:r.reason}:{})}}
}
