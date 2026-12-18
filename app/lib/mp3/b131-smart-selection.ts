// B131: deterministic selection over authorized, already loaded offer pages.
export const SMART_SALES=1, SMART_COMMISSION=2, SMART_COMPETITION=4
export type SmartOffer={id:string;market:string;expires:string;indicators?:{sold?:number;soldKind?:string}|null}
export type SmartQuote={rate:number;kind:string;scope:string;observedAt:string;validUntil:string;price?:number;amount?:number}
function knownSales(x:SmartOffer){const sold=x.indicators?.sold;return typeof sold==='number'&&Number.isSafeInteger(sold)&&sold>=0&&['exact','more','compact'].includes(x.indicators?.soldKind||'')?sold:null}
function knownQuote(x:SmartOffer,q:SmartQuote|undefined,now:number):q is SmartQuote{return x.market==='shopee'&&!!q&&q.kind==='total'&&['account','reference'].includes(q.scope)&&Number.isFinite(q.rate)&&q.rate>=0&&q.rate<=100&&Number.isFinite(Date.parse(q.observedAt))&&Date.parse(q.observedAt)<=now&&Number.isFinite(Date.parse(q.validUntil))&&Date.parse(q.validUntil)>now}
// No verified affiliate-count source exists in B131B. Never infer competition from sales.
export function smartMissing(x:SmartOffer,q:SmartQuote|undefined,mask:number,now=Date.now()):number{
 let missing=mask&SMART_COMPETITION
 if((mask&SMART_SALES)&&knownSales(x)===null)missing|=SMART_SALES
 if((mask&SMART_COMMISSION)&&!knownQuote(x,q,now))missing|=SMART_COMMISSION
 return missing
}
export function smartScore(x:SmartOffer,q:SmartQuote|undefined,mask:number,now=Date.now()):number|null{
 if(!Number.isFinite(Date.parse(x.expires))||Date.parse(x.expires)<=now)return null
 if(!mask)return 0
 const missing=smartMissing(x,q,mask,now);let score=0,n=0
 if((mask&SMART_SALES)&&!(missing&SMART_SALES)){const sold=knownSales(x)!;if(sold<100)return null;score+=Math.min(1,Math.log10(sold)/5);n++}
 if((mask&SMART_COMMISSION)&&knownQuote(x,q,now)){const gain=typeof q.price==='number'&&Number.isFinite(q.price)&&q.price>0?q.price*q.rate/100:0;if(q.rate<10&&gain<10)return null;score+=Math.max(Math.min(1,q.rate/40),Math.min(1,gain/40));n++}
 // Missing data is neither a pass nor a failure. Require at least one verified match.
 // A result satisfying more selected criteria always ranks above a partial match.
 return n?n+score/n/2:null
}
export function smartRank<T extends SmartOffer>(items:readonly T[],quotes:Record<string,SmartQuote>,mask:number,key:(x:T)=>string,now=Date.now()):T[]{
 const seen=new Set<string>();return items.map(x=>({x,score:smartScore(x,quotes[x.id],mask,now)})).filter((v):v is {x:T;score:number}=>v.score!==null).sort((a,b)=>b.score-a.score||a.x.id.localeCompare(b.x.id)).flatMap(({x})=>{const k=key(x);if(seen.has(k)||seen.has(x.id))return [];seen.add(k);seen.add(x.id);return [x]})
}
const HISTORY_MAX=20000
const validKey=(v:unknown):v is string=>typeof v==='string'&&/^(?:[a-f0-9-]{36}|shopee:[0-9]+:[0-9]+|ml:MLB[0-9]+)$/i.test(v)
export function smartRead(storage:Pick<Storage,'getItem'>,actor:string):string[]{try{const raw:unknown=JSON.parse(storage.getItem('mp131-selected:'+actor)||'[]');return Array.isArray(raw)?[...new Set(raw.filter(validKey))].slice(-HISTORY_MAX):[]}catch{return []}}
export function smartRecord(storage:Pick<Storage,'getItem'|'setItem'>,actor:string,keys:string[]):boolean{try{const next=new Set(keys.filter(validKey));storage.setItem('mp131-selected:'+actor,JSON.stringify([...smartRead(storage,actor).filter(x=>!next.has(x)),...next].slice(-HISTORY_MAX)));return true}catch{return false}}

// B131F4: bounded round-robin over supported marketplaces, with independent offsets.
export type SmartMarket='shopee'|'mercadolivre'
export type SmartScan={markets:SmartMarket[];offsets:Record<SmartMarket,number>;done:Record<SmartMarket,boolean>;counts:Partial<Record<SmartMarket,number>>;turn:number}
export function smartScanStart(market:string):SmartScan{
 const markets:SmartMarket[]=market==='shopee'||market==='mercadolivre'?[market]:['shopee','mercadolivre'];
 return {markets,offsets:{shopee:0,mercadolivre:0},done:{shopee:false,mercadolivre:false},counts:{},turn:0}
}
export function smartScanNext(s:SmartScan):{market:SmartMarket;offset:number}|null{
 for(let n=0;n<s.markets.length;n++){const i=(s.turn+n)%s.markets.length,m=s.markets[i];if(!s.done[m]&&s.offsets[m]<=5000)return {market:m,offset:s.offsets[m]}}return null
}
export function smartScanAdvance(s:SmartScan,market:SmartMarket,length:number,hasMore:boolean,count:number):SmartScan{
 const pos=s.offsets[market]+length;return {...s,offsets:{...s.offsets,[market]:pos},done:{...s.done,[market]:!hasMore||length<=0||pos>5000},counts:{...s.counts,[market]:count},turn:(s.markets.indexOf(market)+1)%s.markets.length}
}
export function smartScanCount(s:SmartScan):number{return s.markets.reduce((n,m)=>n+(s.counts[m]??0),0)}
