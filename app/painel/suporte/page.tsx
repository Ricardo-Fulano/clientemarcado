'use client'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Sparkles, Send, MessageCircle, ChevronDown, ShieldCheck, BookOpen, RotateCcw } from 'lucide-react'
import PainelSidebar from '@/app/components/PainelSidebar'
import { useIdiomaGlobal } from '@/app/components/IdiomaProviderGlobal'
import { supabase } from '@/app/lib/supabase'
import { suporte47 } from '@/app/lib/i18n-global/suporte-47'
import './suporte-47.css'
type Msg={role:'user'|'assistant';content:string}
const humanLink='https://wa.me/5511941059063'
export default function Suporte(){
  const {idioma}=useIdiomaGlobal(); const t=suporte47[idioma]
  const [messages,setMessages]=useState<Msg[]>([])
  const [draft,setDraft]=useState(''); const [busy,setBusy]=useState(false)
  const [available,setAvailable]=useState<boolean|null>(null)
  const [error,setError]=useState<'offline'|'limit'|'error'|'login'|null>(null)
  const locked=useRef(false); const bottom=useRef<HTMLDivElement>(null)
  useEffect(()=>{let mounted=true; void(async()=>{try{const {data:{session}}=await supabase.auth.getSession(); if(!session){if(mounted)window.location.assign('/login');return}const r=await fetch('/api/suporte/ia',{headers:{Authorization:`Bearer ${session.access_token}`},cache:'no-store'}); if(mounted){if(r.status===401){setError('login');setAvailable(false);return}const data=await r.json();if(mounted)setAvailable(r.ok&&data.enabled===true)}}catch{if(mounted)setAvailable(false)}})();return()=>{mounted=false}},[])
  useEffect(()=>{if(messages.length)bottom.current?.scrollIntoView({block:'nearest'})},[messages,busy])
  async function send(e:FormEvent){e.preventDefault(); const content=draft.trim(); if(!content||locked.current||available!==true||content.length>1200)return
    locked.current=true;setBusy(true);setError(null); const next:Msg[]=[...messages,{role:'user',content}];setMessages(next.slice(-20));setDraft('')
    try{const {data:{session}}=await supabase.auth.getSession();if(!session){setError('login');setDraft(content);setMessages(messages);return}
      const context=next.slice(-5).map(m=>({role:m.role,content:m.content.slice(0,1200)}))
      const r=await fetch('/api/suporte/ia',{method:'POST',headers:{Authorization:`Bearer ${session.access_token}`,'Content-Type':'application/json'},body:JSON.stringify({idioma,messages:context})})
      const data=await r.json();if(!r.ok||typeof data.answer!=='string'){setError(r.status===429?'limit':r.status===401?'login':r.status===503?'offline':'error');setDraft(content);setMessages(messages);return}
      setMessages([...next,{role:'assistant' as const,content:data.answer}].slice(-20))
    }catch{setError('error');setDraft(content);setMessages(messages)}finally{locked.current=false;setBusy(false)}
  }
  return <div className="mp47-shell"><PainelSidebar tituloMobile={t.title}/><main className="psb-main"><div className="mp47">
    <header><p className="mp47-kicker">{t.subtitle}</p><h1>{t.title}</h1></header>
    <div className="mp47-grid"><section className="mp47-card mp47-chat" aria-label={t.assistant}>
      <div className="mp47-heading"><span className="mp47-icon mp47-accent"><Sparkles size={21}/></span><div><h2>{t.assistant}</h2><p>{t.ready}</p></div>{messages.length>0&&<button className="mp47-secondary mp47-clear" type="button" disabled={busy} onClick={()=>{setMessages([]);setDraft('');setError(null)}}><RotateCcw size={14}/>{t.clear}</button>}</div>
      <div className="mp47-conversation" aria-live="polite" aria-busy={busy}><div className="mp47-bubble"><small>{t.ai}</small><p>{t.intro}</p></div>{messages.map((m,i)=><div key={i} className={'mp47-bubble '+(m.role==='user'?'mp47-user':'')}><small>{m.role==='user'?t.you:t.ai}</small><p>{m.content}</p></div>)}{busy&&<p role="status" className="mp47-muted">{t.waiting}</p>}<div ref={bottom}/></div>
      {messages.length===0&&available===true&&<div className="mp47-suggestions">{t.faq.slice(0,4).map(([q])=><button key={q} type="button" className="mp47-secondary" onClick={()=>setDraft(q)}>{q}</button>)}</div>}
      {available===false&&<p className="mp47-notice" role="status">{t.offline}</p>}{error&&<p className="mp47-notice" role="alert">{t[error]}</p>}
      <form onSubmit={send} className="mp47-form"><label className="mp47-sr" htmlFor="mp47-question">{t.placeholder}</label><textarea id="mp47-question" rows={2} maxLength={1200} disabled={busy||available!==true} placeholder={t.placeholder} value={draft} onChange={e=>setDraft(e.target.value)}/><button type="submit" disabled={busy||available!==true||!draft.trim()} className="mp47-primary"><Send size={17}/><span>{t.send}</span></button></form>
      <div className="mp47-privacy"><ShieldCheck size={16}/><p>{t.privacy} <a href="/politica-de-privacidade" target="_blank" rel="noreferrer">{t.policy}</a></p></div>
    </section><aside className="mp47-aside"><section className="mp47-card"><div className="mp47-heading"><span className="mp47-icon"><BookOpen size={20}/></span><h2>{t.help}</h2></div><div className="mp47-faq">{t.faq.map(([q,a])=><details key={q}><summary>{q}<ChevronDown size={16}/></summary><p>{a}</p></details>)}</div></section>
    <section className="mp47-card"><div className="mp47-heading"><span className="mp47-icon"><MessageCircle size={20}/></span><h2>{t.human}</h2></div><p className="mp47-human-desc">{t.humanDesc}</p><a className="mp47-secondary mp47-contact" href={humanLink} target="_blank" rel="noreferrer"><MessageCircle size={16}/>{t.contact}</a></section></aside></div>
  </div></main></div>
}
