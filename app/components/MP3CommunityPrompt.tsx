'use client'
import {useState} from 'react'
import {promptFields,fillPrompt} from '../lib/mp3/b124-community'
import {b124Text} from '../lib/mp3/b124-copy'
export default function MP3CommunityPrompt({body,locale}:{body:string;locale:string}){
 const fields=promptFields(body),[values,setValues]=useState<Record<string,string>>({}),[status,setStatus]=useState('');
 const t=(k:Parameters<typeof b124Text>[1])=>b124Text(locale,k)
 if(!fields.length)return null
 const preview=fillPrompt(body,values)
 return <details className="mp124-prompt"><summary>{t('personalize')}</summary><div className="mp3-form">{fields.map(key=><label className="mp3-field" key={key}>{key}<input value={Object.hasOwn(values,key)?values[key]:''} maxLength={160} onChange={e=>{setValues(old=>({...old,[key]:e.target.value}));setStatus('')}}/></label>)}<label className="mp3-field">{t('preview')}<textarea rows={5} readOnly value={preview}/></label><button type="button" className="mp3-primary" onClick={()=>void navigator.clipboard.writeText(preview).then(()=>setStatus(t('copied'))).catch(()=>setStatus(t('copyError')))}>{t('copyPrompt')}</button><small>{t('copyHint')}</small>{status&&<small role="status">{status}</small>}</div></details>
}
