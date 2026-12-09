// B103A: deterministic proof only; never save or publish a candidate.
const tracking=/^(utm_[a-z0-9_]+|mmp_pid|uls_trackid|sp_atk|xptdk|gclid|fbclid|affiliate_id|af_id|sub_id|subid|share_channel|share_from|smtt|exp_group|gads_t_sig|is_from_login)$/i
export function canonicalShopee(raw:unknown):string|null{
 if(typeof raw!=='string'||raw.length>2048||/[\s\\<>"']/.test(raw)||/%(?:0[0-9a-f]|1[0-9a-f]|7f)/i.test(raw))return null
 try{const u=new URL(raw);if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash||!['shopee.com.br','www.shopee.com.br'].includes(u.hostname)||[...u.searchParams.keys()].some(k=>!tracking.test(k)))return null
 const m=u.pathname.match(/^\/product\/(\d{1,24})\/(\d{1,24})\/?$/)||u.pathname.match(/^\/[^/]+-i\.(\d{1,24})\.(\d{1,24})\/?$/)
 return m?`https://shopee.com.br/product/${m[1]}/${m[2]}`:null}catch{return null}
}
export function shortShopee(raw:unknown):raw is string{
 if(typeof raw!=='string'||raw.length>160||/[\s\\<>"']/.test(raw))return false
 try{const u=new URL(raw);return u.protocol==='https:'&&u.hostname==='s.shopee.com.br'&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash&&/^\/[A-Za-z0-9_-]{3,80}\/?$/.test(u.pathname)&&u.pathname.replace(/\/$/,'')!=='/an_redir'}catch{return false}
}
export function shopeeCandidate(destination:unknown,id:unknown):string|null{
 const product=canonicalShopee(destination);if(!product||typeof id!=='string'||!/^\d{11}$/.test(id))return null
 const u=new URL('https://s.shopee.com.br/an_redir');u.searchParams.set('origin_link',product);u.searchParams.set('affiliate_id',id);return u.href
}

// B104: a raw experimental redirect is not an official saved affiliate link.
export function isShopeeExperimental(raw:unknown):boolean{
 if(typeof raw!=='string')return false
 try{const u=new URL(raw);return u.hostname==='s.shopee.com.br'&&/^\/an_redir\/?$/i.test(decodeURIComponent(u.pathname))}catch{return false}
}
