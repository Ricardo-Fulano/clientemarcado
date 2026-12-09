'use client'
import {useEffect,useState,useRef} from 'react'
import Link from 'next/link'
import {useIdiomaGlobal} from './IdiomaProviderGlobal'
import {readyText} from '../lib/mp3/b80def-copy'
import {marketNames} from '../lib/mp3/b80bc-link'
type Club={id:string;name:string;description:string}
type Offer={id:string;title:string;url:string;marketplace:string}
export default function MP3PublicClubs({clubId}:{clubId:string|null}){
 const {idioma}=useIdiomaGlobal(),t=(k:Parameters<typeof readyText>[1])=>readyText(idioma,k)
 const [club,setClub]=useState<Club|null>(null),[clubs,setClubs]=useState<Club[]>([]),[offers,setOffers]=useState<Offer[]>([]),[next,setNext]=useState<string|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(false),[done,setDone]=useState(false)
 const generation=useRef(0),pending=useRef(false)
 async function load(after:string|null=null){if(pending.current)return;pending.current=true;const g=generation.current;setBusy(true);setError(false);try{const q=new URLSearchParams();if(clubId)q.set('id',clubId);if(after)q.set('after',after);const r=await fetch('/api/mp3/community-clubs?'+q.toString(),{cache:'no-store'});const d=await r.json();if(!r.ok||!d.ok)throw Error();if(g!==generation.current)return;if(clubId){setClub(d.club);setOffers(old=>after?[...old,...d.items.filter((x:Offer)=>!old.some(y=>y.id===x.id))]:d.items)}else setClubs(old=>after?[...old,...d.items.filter((x:Club)=>!old.some(y=>y.id===x.id))]:d.items);setNext(d.next||null);setDone(true)}catch{if(g===generation.current){setError(true);setClub(null);setClubs([]);setOffers([]);setNext(null)}}finally{if(g===generation.current){pending.current=false;setBusy(false)}}}
 useEffect(()=>{generation.current++;pending.current=false;setClub(null);setClubs([]);setOffers([]);setNext(null);setDone(false);void load();return()=>{generation.current++;pending.current=false}},[clubId])
 return <div className="mp3-communities"><header className="mp3-hero"><h1>{club?.name||t('clubs')}</h1><p>{club?.description||t('browse')}</p>{clubId&&<Link href="/explorar/comunidades">{t('back')}</Link>}{club&&<p><Link href={'/painel/comunidades?community='+encodeURIComponent(club.id)}>{t('join')}</Link></p>}</header>{busy&&<p role="status">{t('loading')}</p>}{error&&<p role="alert">{t('error')} <button type="button" onClick={()=>void load()}>{t('more')}</button></p>}{done&&!error&&!clubs.length&&!offers.length&&<p>{t('empty')}</p>}<div className="mp3-card-grid">{clubs.map(c=><article className="mp3-panel" key={c.id}><h2>{c.name}</h2><p>{c.description}</p><Link href={'/explorar/comunidades?id='+encodeURIComponent(c.id)}>{t('share')}</Link></article>)}{offers.map(o=><article className="mp3-material-card" key={o.id}><small>{marketNames[o.marketplace]||o.marketplace}</small><h2>{o.title}</h2><a href={o.url} target="_blank" rel="sponsored nofollow noopener noreferrer">{t('offer')} ↗</a><p><small>{t('disclosure')}</small></p></article>)}</div>{next&&<button type="button" disabled={busy} onClick={()=>void load(next)}>{t('more')}</button>}</div>
}
