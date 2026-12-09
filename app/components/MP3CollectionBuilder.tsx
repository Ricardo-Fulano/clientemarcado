'use client'
import {useState} from 'react'
import {Check, FolderOpen, Search} from 'lucide-react'
import type {Idioma} from '../lib/i18n-global/idiomas'
import {collectionText} from '../lib/mp3/collection-copy'
import {commerceText} from '../lib/mp3/commerce-copy'
import './mp3-collection-builder.css'
type Item={id:string;title:string;marketplace:string;collection_id:string|null;state:string}
export default function MP3CollectionBuilder({idioma,products,busy,onCancel,onCreate}:{idioma:Idioma;products:Item[];busy:boolean;onCancel:()=>void;onCreate:(title:string,ids:string[])=>void}){
 const t=(k:Parameters<typeof collectionText>[1])=>collectionText(idioma,k),c=(k:string)=>commerceText(idioma,k)
 const [name,setName]=useState(''),[query,setQuery]=useState(''),[ids,setIds]=useState<string[]>([]),[review,setReview]=useState(false)
 const active=products.filter(p=>p.state==='active'),selected=active.filter(p=>ids.includes(p.id)),visible=active.filter(p=>(p.title+' '+p.marketplace).toLocaleLowerCase(idioma).includes(query.trim().toLocaleLowerCase(idioma)))
 const valid=!!name.trim()&&name.trim().length<=120&&selected.length===ids.length&&selected.length<=100
 const toggle=(id:string)=>setIds(old=>old.includes(id)?old.filter(x=>x!==id):old.length<100?[...old,id]:old)
 return <section className="mp3-panel mp3cb" aria-label={t('create')}>
  <div className="mp3cb-head"><FolderOpen size={20}/><h2>{review?t('preview'):t('create')}</h2></div>
  <form onSubmit={e=>{e.preventDefault();if(!busy&&valid){if(review)onCreate(name.trim(),selected.map(x=>x.id));else setReview(true)}}}>
   {!review?<><label className="mp3-field"><span>{c('name')}</span><input value={name} onChange={e=>setName(e.target.value)} maxLength={120} required disabled={busy}/></label>
    <p className="mp3cb-note">{active.length?t('hint'):t('noProducts')}</p>
    {active.length>0&&<><label className="mp3cb-search"><Search size={16}/><input type="search" aria-label={t('search')} placeholder={t('search')} value={query} onChange={e=>setQuery(e.target.value)} maxLength={120} disabled={busy}/></label>
    <div className="mp3cb-toolbar"><strong>{t('selected')}: {selected.length}</strong><button type="button" disabled={busy||!visible.length} onClick={()=>setIds(old=>Array.from(new Set([...old,...visible.map(p=>p.id)])).slice(0,100))}>{t('all')}</button><button type="button" disabled={busy||!ids.length} onClick={()=>setIds([])}>{t('clear')}</button></div>
    <div className="mp3cb-list">{visible.length?visible.map(p=><button key={p.id} className="mp3cb-item" type="button" aria-pressed={ids.includes(p.id)} disabled={busy} onClick={()=>toggle(p.id)}><span className="mp3cb-check">{ids.includes(p.id)&&<Check size={15}/>}</span><span><strong>{p.title}</strong><small>{p.marketplace}</small></span></button>):<p>{t('empty')}</p>}</div></>}
   </>:<><h3 className="mp3cb-title">{name.trim()}</h3><p>{t('selected')}: {selected.length}</p>{selected.length>0&&<ol className="mp3cb-preview">{selected.map(p=><li key={p.id}>{p.title}</li>)}</ol>}{selected.some(p=>p.collection_id)&&<p role="note" className="mp3cb-note">{t('move')}</p>}<p className="mp3cb-note">{t('private')}</p></>}
   <div className="mp3-actions"><button type="submit" className="mp3-primary" disabled={busy||!valid}>{review?t('create'):t('preview')}</button><button type="button" disabled={busy} onClick={review?()=>setReview(false):onCancel}>{review?t('back'):c('cancel')}</button></div>
  </form>
 </section>
}
