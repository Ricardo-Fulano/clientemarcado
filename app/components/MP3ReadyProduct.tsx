'use client'
import {useState} from 'react'
import {collectiveIdentity,catalogHosts} from '../lib/mp3/b80a-identity'
import {canonicalProduct,matchesProduct} from '../lib/mp3/b80bc-link'
import {sharedOfferHash} from '../lib/mp3/shared-offer'
import {readyText} from '../lib/mp3/b80def-copy'
export default function MP3ReadyProduct({url,title,locale}:{url:string;title:string;locale:unknown}){
 const [own,setOwn]=useState(''),[confirmed,setConfirmed]=useState(false)
 const p=collectiveIdentity(url,'BR',catalogHosts);if(!p)return null
 const identity={marketplace:p.market,country:p.country,external:p.external,host:p.host},canonical=canonicalProduct(identity);if(!canonical)return null
 const t=(k:Parameters<typeof readyText>[1])=>readyText(locale,k),valid=matchesProduct(own,identity)
 return <details className="mp3-panel"><summary>{t('own')}</summary><a href={canonical} target="_blank" rel="noopener noreferrer">{t('openProduct')} ↗</a><label className="mp3-field">{t('paste')}<input value={own} maxLength={2048} type="url" onChange={e=>{setOwn(e.target.value);setConfirmed(false)}}/></label>{own&&!valid&&<small>{t('mismatch')}</small>}<label className="mp3-check"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>{t('confirm')}</label><button type="button" className="mp3-primary" disabled={!valid||!confirmed} onClick={()=>{if(valid&&confirmed)window.location.assign('/painel/commerce/importar'+sharedOfferHash({url:own,title,price:'',description:'',country:'BR'}))}}>{t('import')}</button></details>
}
