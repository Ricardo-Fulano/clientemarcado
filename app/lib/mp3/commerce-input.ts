import {validId} from './community-input'
import {inspectProductUrl} from './commerce-url'
const badText=/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/
function txt(v:unknown,max:number,required=false){if(typeof v!=='string')return null;const s=v.trim();return s.length<=max&&(!required||s.length>0)&&!badText.test(s)?s:null}
const countryCodes=new Set('AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(' '))
const country=(v:unknown):v is string=>typeof v==='string'&&countryCodes.has(v)
export function parseCommerceCommand(x:unknown){
 if(!x||typeof x!=='object'||Array.isArray(x))return null
 const a=x as Record<string,unknown>,op=a.op;if(typeof op!=='string')return null
 const only=(...keys:string[])=>Object.keys(a).every(k=>k==='op'||keys.includes(k));const id=validId(a.id)?a.id:null,community=validId(a.community)?a.community:null
 const title=txt(a.title,120,true),body=txt(a.body,2000),product=inspectProductUrl(a.url)
 if(op==='collection')return only('title')&&title?{op,data:{title}}:null
 if(op==='collectionBatch'){
  const ids=a.ids;
  return only('title','ids')&&title&&Array.isArray(ids)&&ids.length>=1&&ids.length<=100&&ids.every(validId)&&new Set(ids.map(x=>x.toLowerCase())).size===ids.length?{op,data:{title,ids:ids.map(x=>x.toLowerCase())}}:null
 }
 if(op==='archive'||op==='restore')return only('id')&&id?{op,data:{id}}:null
 if(op==='save'){
  const collection=a.collection===null?null:validId(a.collection)?a.collection:undefined
  if(!only('id','collection','title','body','country','url','rights','catalog','campaignItem')||(a.id!==null&&!id)||collection===undefined||!title||body===null||!country(a.country)||!product||a.rights!==true||(a.catalog!==null&&!validId(a.catalog))||(a.campaignItem!==null&&!validId(a.campaignItem)))return null
  return {op,data:{id,collection,title,body,country:a.country,...product,catalog:a.catalog,campaignItem:a.campaignItem}}
 }
 if(op==='suggest')return only('community','title','body','country','url','rights','allowOriginal')&&community&&title&&body!==null&&country(a.country)&&product&&a.rights===true&&typeof a.allowOriginal==='boolean'?{op,data:{community,title,body,country:a.country,...product,allowOriginal:a.allowOriginal}}:null
 if(op==='decision')return only('community','id','decision')&&community&&id&&typeof a.decision==='string'&&['approved','rejected'].includes(a.decision)?{op,data:{community,id,decision:a.decision}}:null
 if(op==='campaign')return only('community','title','body')&&community&&title&&body!==null?{op,data:{community,title,body}}:null
 if(op==='campaignState')return only('community','id','state')&&community&&id&&typeof a.state==='string'&&['active','archived'].includes(a.state)?{op,data:{community,id,state:a.state}}:null
 if(op==='campaignItem')return only('community','id','suggestion','link','mode')&&community&&id&&(a.suggestion===null||validId(a.suggestion))&&(a.link===null||validId(a.link))&&((a.mode==='original'&&a.suggestion!==null&&a.link===null)||(a.mode==='own'&&a.link!==null))?{op,data:{community,id,suggestion:a.suggestion,link:a.link,mode:a.mode}}:null
 return null
}
