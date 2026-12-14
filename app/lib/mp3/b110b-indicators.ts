// B110B: optional listing observations, never commercial copy or public payloads.
export type ProductIndicators={rating?:number;reviews?:number;reviewsKind?:'exact'|'more'|'compact';sold?:number;soldKind?:'exact'|'more'|'compact'}
export function productIndicators(raw:unknown):ProductIndicators|null{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null
 const x=raw as Record<string,unknown>,out:ProductIndicators={};const count=(n:unknown):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0&&n<=1_000_000_000
 if(typeof x.rating==='number'&&Number.isFinite(x.rating)&&x.rating>=1&&x.rating<=5&&!(x.reviews===0))out.rating=x.rating
 if(count(x.reviews)){out.reviews=x.reviews;if(x.reviewsKind==='compact'||x.reviewsKind==='more')out.reviewsKind=x.reviewsKind}
 if(count(x.sold)&&['exact','more','compact'].includes(String(x.soldKind))&&(x.sold>0||x.soldKind==='exact')){out.sold=x.sold;out.soldKind=x.soldKind as ProductIndicators['soldKind']}
 return Object.keys(out).length?out:null
}
