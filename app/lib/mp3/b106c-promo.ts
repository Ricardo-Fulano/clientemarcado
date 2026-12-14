// B106C PROMO: optional, contributor-confirmed historical price. Never changes captured price.
export type PromoAmount={price:number|null;price_min?:number|null;price_max?:number|null}
const cents=(n:unknown):number|null=>typeof n==='number'&&Number.isFinite(n)&&n>0&&n<=1000000&&Math.abs(n*100-Math.round(n*100))<1e-6?Math.round(n*100):null
export function confirmedPrevious(captured:PromoAmount,reported:unknown,previous:unknown):number|null {
 const p=cents(captured.price),r=cents(reported),old=cents(previous)
 return p!==null&&r===p&&old!==null&&old>p&&captured.price_min==null&&captured.price_max==null?old/100:null
}
export function promoPercent(price:number|null,previous:number|null):number|null{
 const p=cents(price),old=cents(previous);return p!==null&&old!==null&&old>p?Math.floor((old-p)*100/old):null
}
