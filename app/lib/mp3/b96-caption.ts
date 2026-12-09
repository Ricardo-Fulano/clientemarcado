// Shorten at a word boundary without rewriting or inventing product claims.
export function shortOfferTitle(raw:string,max=78){const s=raw.replace(/\s+/g,' ').trim();if(Array.from(s).length<=max)return s;const cut=Array.from(s).slice(0,max-1).join('');const space=cut.lastIndexOf(' ');return (space>max/2?cut.slice(0,space):cut).trimEnd()+'\u2026'}
