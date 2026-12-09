import {parseCommunityCommand,validId,type Command} from './community-input'
import {collectiveIdentity,catalogHosts} from './b80a-identity'
export const materialTypes=['general','prompt','caption','banner','video','document','product'] as const
export type MaterialType=typeof materialTypes[number]
export function parseReadyCommand(input:unknown):Command|null{
 if(!input||typeof input!=='object'||Array.isArray(input))return null
 const x=input as Record<string,unknown>
 if(x.op==='club')return Object.keys(x).every(k=>['op','id','enabled'].includes(k))&&validId(x.id)&&typeof x.enabled==='boolean'?{op:'club',data:{id:x.id,enabled:x.enabled}}:null
 if(x.op!=='material')return parseCommunityCommand(input)
 const {materialType='general',reuse=false,publicOffer=false,...legacy}=x
 if(!materialTypes.includes(materialType as MaterialType)||typeof reuse!=='boolean'||typeof publicOffer!=='boolean')return null
 const parsed=parseCommunityCommand(legacy);if(!parsed)return null
 if(legacy.kind==='notice'&&(materialType!=='general'||reuse||publicOffer))return null
 if(reuse&&(!['prompt','caption'].includes(String(materialType))||!parsed.data.body))return null
 if(['prompt','caption'].includes(String(materialType))&&!parsed.data.body)return null
 if(['banner','video','document','product'].includes(String(materialType))&&!parsed.data.url)return null
 if(materialType==='product'&&!collectiveIdentity(parsed.data.url,'BR',catalogHosts))return null
 if(publicOffer&&materialType!=='product')return null
 return {...parsed,data:{...parsed.data,materialType,reuse,publicOffer}}
}
