'use client'
import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import {Search,ArrowUpRight} from 'lucide-react'
import {supabase} from '../lib/supabase'
import {IDIOMAS,normalizarIdioma} from '../lib/i18n-global/idiomas'
import {marketNames} from '../lib/mp3/b80bc-link'
const labels={
 products:['Produtos','Products','Productos','Produits','Produkte','Prodotti'],
 people:['Pessoas','People','Personas','Personnes','Personen','Persone'],
 prompt:['O que você procura?','What are you looking for?','¿Qué buscas?','Que recherchez-vous ?','Was suchst du?','Cosa cerchi?'],
 search:['Buscar','Search','Buscar','Rechercher','Suchen','Cerca'],
 intro:['Encontre ofertas publicadas por criadores. Preço e disponibilidade no marketplace.','Find offers posted by creators. Check price and availability on the marketplace.','Encuentra ofertas de creadores. Consulta precio y disponibilidad en el marketplace.','Découvrez les offres des créateurs. Prix et disponibilité sur le site marchand.','Finde Angebote von Creatorn. Preis und Verfügbarkeit auf dem Marktplatz.','Trova offerte dei creator. Prezzo e disponibilità sul marketplace.'],
 offer:['Ver oferta','View offer','Ver oferta','Voir l’offre','Angebot ansehen','Vedi offerta'],
 disclosure:['Link comissionado','Affiliate link','Enlace de afiliado','Lien affilié','Affiliate-Link','Link affiliato'],
 more:['Mais resultados','More results','Más resultados','Plus de résultats','Weitere Ergebnisse','Altri risultati'],
 empty:['Nenhuma oferta pública encontrada.','No public offers found.','No se encontraron ofertas públicas.','Aucune offre publique trouvée.','Keine öffentlichen Angebote gefunden.','Nessuna offerta pubblica trovata.'],
 loading:['Buscando…','Searching…','Buscando…','Recherche…','Suche…','Ricerca…'],
 error:['Busca indisponível. Tente novamente.','Search unavailable. Try again.','Búsqueda no disponible. Inténtalo de nuevo.','Recherche indisponible. Réessayez.','Suche nicht verfügbar. Versuche es erneut.','Ricerca non disponibile. Riprova.']
} as const
export const offerLabel=(locale:unknown,k:keyof typeof labels)=>labels[k][IDIOMAS.indexOf(normalizarIdioma(locale))]
type Offer={id:string;title:string;marketplace:string;slug:string;name:string;url:string}
export default function MP3PublicOffers({locale,publicPage}:{locale:unknown;publicPage:boolean}){
 const t=(k:keyof typeof labels)=>offerLabel(locale,k)
 const [q,setQ]=useState(''),[term,setTerm]=useState(''),[items,setItems]=useState<Offer[]>([]),[next,setNext]=useState<string|null>(null),[busy,setBusy]=useState(false),[searched,setSearched]=useState(false),[error,setError]=useState(false);const lock=useRef(false),generation=useRef(0)
 useEffect(()=>{const {data:{subscription}}=supabase.auth.onAuthStateChange((event)=>{if(event==='SIGNED_OUT'||event==='SIGNED_IN'||event==='USER_UPDATED'){generation.current++;setItems([]);setNext(null);setSearched(false);setError(false)}});return()=>{generation.current++;subscription.unsubscribe()}},[])
 async function find(more=false){const query=more?term:q.trim();if(lock.current||query.length<2)return;lock.current=true;const gen=generation.current;setBusy(true);setError(false);if(!more){setItems([]);setNext(null);setSearched(false)}try{const {data:{session}}=await supabase.auth.getSession();if(!publicPage&&!session)throw Error('session');const r=await fetch('/api/mp3/commerce-public',{method:'POST',headers:{'Content-Type':'application/json',...(session?{Authorization:'Bearer '+session.access_token}:{})},body:JSON.stringify({q:query,after:more?next:null}),cache:'no-store'});const d=await r.json();if(!r.ok||!d.ok)throw Error('unavailable');const current=(await supabase.auth.getSession()).data.session;if(gen!==generation.current||current?.user.id!==session?.user.id)return;setItems(old=>more?[...old,...d.items.filter((x:Offer)=>!old.some(y=>y.id===x.id))]:d.items);setNext(d.next||null);setTerm(query);setSearched(true)}catch{if(gen===generation.current){setItems([]);setNext(null);setError(true)}}finally{lock.current=false;setBusy(false)}}
 return <section><p>{t('intro')}</p><form onSubmit={e=>{e.preventDefault();void find()}} className="ex-search"><input aria-label={t('prompt')} placeholder={t('prompt')} maxLength={80} value={q} onChange={e=>setQ(e.target.value)}/><button className="mp3-primary" disabled={busy||q.trim().length<2}><Search size={18}/>{t('search')}</button></form>{busy&&<p role="status">{t('loading')}</p>}{error&&<p role="alert">{t('error')}</p>}{searched&&!busy&&!error&&!items.length&&<p>{t('empty')}</p>}<div className="ex-grid" style={{marginTop:14}}>{items.map(o=><article className="ex-card" key={o.id}><small>{marketNames[o.marketplace]||o.marketplace}</small><h3>{o.title}</h3><Link href={'/'+o.slug}>{o.name||'@'+o.slug}</Link><a href={o.url} target="_blank" rel="sponsored nofollow noopener noreferrer">{t('offer')} <ArrowUpRight size={16}/></a><small>{t('disclosure')}</small></article>)}</div>{next&&<div className="ex-footer"><button disabled={busy} onClick={()=>void find(true)}>{t('more')}</button></div>}</section>
}
