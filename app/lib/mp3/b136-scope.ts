// B136: explicit public/private intent. Legacy administrator calls stay intact.
export const b136Uuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)
export type B136Scope='legacy'|'shared'|'community'
export function b136Scope(admin:boolean,enabled:boolean,scope:unknown,community:unknown):B136Scope|null{
 if(scope===undefined)return admin&&(community===undefined||b136Uuid(community))?'legacy':null
 if(!enabled)return null
 if(scope==='shared'&&community===undefined)return 'shared'
 if(scope==='community'&&b136Uuid(community))return 'community'
 return null
}
export function b136PrivateId(url:unknown):string|null{
 if(typeof url!=='string')return null
 const match=/^https:\/\/minipage\.pro\/painel\/produtos\?ofertaPrivada=([0-9a-f-]{36})$/i.exec(url)
 return match&&b136Uuid(match[1])?match[1]:null
}
export function b136PrivatePath(url:unknown):string|null{
 const id=b136PrivateId(url);return id?'/painel/produtos?ofertaPrivada='+id:null
}

export type B136PrivateView={price:number|null;price_min?:number|null;price_max?:number|null;id:string;material_id:string;community_id:string;market:'shopee'|'mercadolivre';title:string;image:string|null;expires:string;previous:number|null;couponPrice:number|null}
