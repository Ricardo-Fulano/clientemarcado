'use client'
import {useState} from 'react'
import {conversionPortal,neutralLink,quickText} from '../lib/mp3/b87m-quick'
import {inspectProductUrl} from '../lib/mp3/commerce-url'
export default function MP3ConvertLink({original,locale,disabled=false}:{original:string;locale:unknown;disabled?:boolean}){
 const [status,setStatus]=useState(''),portal=conversionPortal(original),neutral=neutralLink(original)
 const t=(k:Parameters<typeof quickText>[1])=>quickText(locale,k)
 if(!inspectProductUrl(original))return null
 return <div style={{display:'grid',gap:7,minWidth:0}}>
 <div style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'center'}}>
 {portal&&!disabled?<a className="mp87m-convert" href={portal} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">{t('generate')} ↗</a>:<small>{t('unsupported')}</small>}
 {neutral?<button type="button" disabled={disabled} onClick={async()=>{try{await navigator.clipboard.writeText(neutral);setStatus(t('copied'))}catch{setStatus(t('copyFailed'))}}}>{t('copySource')}</button>:<a href={original} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">{t('openSource')} ↗</a>}
 </div><small>{portal?t('assisted'):t('unsupported')}</small>{status&&<small role="status">{status}</small>}
 </div>
}
