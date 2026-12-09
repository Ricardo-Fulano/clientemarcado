import 'server-only'
export const offerPhotoBucket='mp100-offer-photos'
export function localOfferImage(raw:unknown):raw is string{
 if(typeof raw!=='string'||raw.length>2048)return false
 try{const base=new URL(process.env.NEXT_PUBLIC_SUPABASE_URL||''),u=new URL(raw);return base.protocol==='https:'&&u.origin===base.origin&&!u.username&&!u.password&&!u.search&&!u.hash&&/^\/storage\/v1\/object\/public\/mp100-offer-photos\/[0-9a-f-]{36}\/[0-9a-f]{64}\.webp$/.test(u.pathname)}catch{return false}
}
