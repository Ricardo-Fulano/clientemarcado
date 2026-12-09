'use client'
import { useCallback, useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { supabase } from '../lib/supabase'
import {readUi,invalidateUiRead} from '../lib/mp3/ui-read'
import { useIdiomaGlobal } from './IdiomaProviderGlobal'
import { notificacoes51 } from '../lib/i18n-global/notificacoes-51'
import {communityNotification} from '../lib/mp3/communities-copy'
import type { Idioma } from '../lib/i18n-global/idiomas'
import './notificacoes-51.css'

type Notificacao = { id:string; tipo:string; titulo:string; mensagem:string; link:string|null; lida:boolean; created_at:string }
type Erro = 'loadError' | 'saveError' | null
const EVENTO = 'minipage:notificacoes-atualizadas'
function Icon({name,size=20}:{name:'bell'|'close'|'check'|'calendar'|'arrow'|'refresh';size?:number}) {
 const paths = {bell:<><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></>,close:<path d="m6 6 12 12M18 6 6 18"/>,check:<><path d="m3 12 4 4L17 6M11 16l10-10"/></>,calendar:<><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-12 5 2 2 4-4"/></>,arrow:<path d="m9 18 6-6-6-6"/>,refresh:<><path d="M20 7v5h-5M4 17v-5h5"/><path d="M5 9a8 8 0 0 1 13-4l2 2M4 17l2 2a8 8 0 0 0 13-4"/></>}
 return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>
}
function tempo(iso:string,idioma:Idioma){
 const data=new Date(iso); if(!Number.isFinite(data.getTime()))return notificacoes51[idioma].dateUnknown
 const min=Math.max(0,Math.floor((Date.now()-data.getTime())/60000)); const r=new Intl.RelativeTimeFormat(idioma,{numeric:'always',style:'short'})
 if(min<1)return notificacoes51[idioma].now
 if(min<60)return r.format(-min,'minute')
 if(min<1440)return r.format(-Math.floor(min/60),'hour')
 if(min<10080)return r.format(-Math.floor(min/1440),'day')
 return new Intl.DateTimeFormat(idioma,{day:'numeric',month:'short',...(data.getFullYear()!==new Date().getFullYear()?{year:'numeric'}:{})}).format(data)
}
export default function NotificacoesSino({alinhamento='right'}:{alinhamento?:'left'|'right'}){
 const {idioma}=useIdiomaGlobal();const t=notificacoes51[idioma];const id=useId()
 const [montado,setMontado]=useState(false),[aberto,setAberto]=useState(false),[notificacoes,setNotificacoes]=useState<Notificacao[]>([]),[naoLidas,setNaoLidas]=useState(0),[filtro,setFiltro]=useState<'all'|'unread'>('all'),[carregando,setCarregando]=useState(true),[erro,setErro]=useState<Erro>(null),[ocupado,setOcupado]=useState(false)
 const [pos,setPos]=useState({left:12,top:12})
 const sino=useRef<HTMLButtonElement>(null),dialog=useRef<HTMLDialogElement>(null),ativo=useRef(false),mutacao=useRef(false),versao=useRef(0),actor=useRef('')
 const carregar=useCallback(async(force=false)=>{
  if(mutacao.current||!ativo.current)return
  const atual=++versao.current
  try{
   const {data:{session}}=await supabase.auth.getSession();if(!session?.access_token||!ativo.current||atual!==versao.current)throw new Error('session');actor.current=session.user.id
   if(force)invalidateUiRead('notifications');const r=await readUi('notifications',session.access_token);if(!r.ok)throw new Error('request')
   const d=await r.json();if(!ativo.current||atual!==versao.current||mutacao.current)return
   setNotificacoes(Array.isArray(d.notificacoes)?d.notificacoes:[]);setNaoLidas(typeof d.naoLidas==='number'?d.naoLidas:0);setErro(e=>e==='loadError'?null:e)
  }catch{if(ativo.current&&atual===versao.current&&!mutacao.current)setErro('loadError')}
  finally{if(ativo.current&&atual===versao.current&&!mutacao.current)setCarregando(false)}
 },[])
 useEffect(()=>{ativo.current=true;setMontado(true);const visivel=()=>document.visibilityState==='visible'&&!!sino.current?.getClientRects().length;const atualizar=()=>{if(visivel())void carregar()};const initial=window.setTimeout(atualizar,0);const timer=window.setInterval(atualizar,60000);window.addEventListener(EVENTO,atualizar);document.addEventListener('visibilitychange',atualizar);let resizeTimer:ReturnType<typeof setTimeout>|undefined;const resize=()=>{if(resizeTimer)clearTimeout(resizeTimer);resizeTimer=setTimeout(atualizar,250)};window.addEventListener('resize',resize);let authTimer:ReturnType<typeof setTimeout>|undefined;const {data:{subscription}}=supabase.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT'||(actor.current&&session?.user.id!==actor.current)){++versao.current;actor.current='';setNotificacoes([]);setNaoLidas(0);setErro(null);setCarregando(false);dialog.current?.close()}if(session&&(event==='SIGNED_IN'||event==='INITIAL_SESSION')){if(authTimer)clearTimeout(authTimer);authTimer=setTimeout(atualizar,0)}});return()=>{ativo.current=false;++versao.current;window.clearTimeout(initial);if(authTimer)clearTimeout(authTimer);window.clearInterval(timer);window.removeEventListener(EVENTO,atualizar);document.removeEventListener('visibilitychange',atualizar);window.removeEventListener('resize',resize);if(resizeTimer)clearTimeout(resizeTimer);subscription.unsubscribe()}},[carregar])
 const posicionar=useCallback(()=>{const r=sino.current?.getBoundingClientRect();if(!r)return;const w=Math.min(420,window.innerWidth-24);const h=Math.min(540,window.innerHeight-24);const left=alinhamento==='left'?r.left:r.right-w;setPos({left:Math.max(12,Math.min(left,window.innerWidth-w-12)),top:Math.max(12,Math.min(r.bottom+10,window.innerHeight-h-12))})},[alinhamento])
 function abrir(){if(!dialog.current||dialog.current.open)return;posicionar();setFiltro('all');setAberto(true);dialog.current.showModal();void carregar(true)}
 function fechar(){dialog.current?.close();setAberto(false)}
 useEffect(()=>{if(!aberto)return;posicionar();window.addEventListener('resize',posicionar);window.addEventListener('scroll',posicionar,true);return()=>{window.removeEventListener('resize',posicionar);window.removeEventListener('scroll',posicionar,true)}},[aberto,posicionar])
 useEffect(()=>{if(!aberto)return;const anterior=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{document.body.style.overflow=anterior}},[aberto])
 async function marcar(n?:Notificacao){
  if(mutacao.current)return false
  if(n?.lida)return true
  mutacao.current=true;++versao.current;setOcupado(true);setErro(null)
  try{
   const {data:{session}}=await supabase.auth.getSession();if(!session?.access_token)throw new Error('session')
   const r=await fetch('/api/notificacoes/'+(n?'marcar-lida':'marcar-todas-lidas'),{method:'POST',headers:{Authorization:'Bearer '+session.access_token,...(n?{'Content-Type':'application/json'}:{})},...(n?{body:JSON.stringify({id:n.id})}:{})});if(!r.ok)throw new Error('request')
   invalidateUiRead('notifications');if(ativo.current&&actor.current===session.user.id){setNotificacoes(prev=>prev.map(x=>!n||x.id===n.id?{...x,lida:true}:x));setNaoLidas(prev=>n?Math.max(0,prev-1):0)}
   return true
  }catch{if(ativo.current)setErro('saveError');return false}
  finally{mutacao.current=false;if(ativo.current){setOcupado(false);setCarregando(false);window.dispatchEvent(new Event(EVENTO))}}
 }
 async function selecionar(n:Notificacao){if(!(await marcar(n)))return;if(n.link){fechar();window.location.href=n.link}}
 const lista=filtro==='unread'?notificacoes.filter(n=>!n.lida):notificacoes
 return <><span className="mp51-trigger"><button ref={sino} type="button" className="mp51-bell" aria-label={`${t.title}${naoLidas?` (${naoLidas})`:''}`} aria-haspopup="dialog" aria-expanded={aberto} onClick={abrir}><Icon name="bell" size={19}/>{naoLidas>0&&<span className="mp51-badge" aria-hidden="true">{naoLidas>9?'9+':naoLidas}</span>}</button></span>
 {montado&&createPortal(<dialog ref={dialog} className="mp51-dialog" aria-labelledby={id} style={{'--mp51-left':`${pos.left}px`,'--mp51-top':`${pos.top}px`} as CSSProperties} onClose={()=>{setAberto(false);sino.current?.focus({preventScroll:true})}} onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)fechar()}}}>
  <div className="mp51-head"><span className="mp51-head-icon"><Icon name="bell"/></span><div className="mp51-heading"><h2 id={id}>{t.title}</h2><p>{t.unread}: {naoLidas}</p></div><button type="button" className="mp51-close" aria-label={t.close} onClick={fechar}><Icon name="close"/></button></div>
  <div className="mp51-tools"><div className="mp51-filters" role="group" aria-label={t.title}><button type="button" aria-pressed={filtro==='all'} onClick={()=>setFiltro('all')}>{t.all}</button><button type="button" aria-pressed={filtro==='unread'} onClick={()=>setFiltro('unread')}>{t.unread}</button></div><button type="button" className="mp51-mark" disabled={ocupado||naoLidas===0} onClick={()=>void marcar()}><Icon name="check" size={17}/><span>{t.markAll}</span></button></div>
  {erro&&<div className="mp51-error" role="alert">{t[erro]}{erro==='loadError'&&<button type="button" onClick={()=>void carregar(true)}>{t.retry}</button>}</div>}
  <div className="mp51-list" aria-busy={carregando||ocupado}>
   {carregando?<p className="mp51-empty" role="status">{t.loading}</p>:lista.length===0?!erro&&<div className="mp51-empty"><Icon name="bell" size={26}/><p>{filtro==='unread'?t.emptyUnread:t.empty}</p></div>:lista.map(n=><article key={n.id} className={`mp51-item${n.lida?'':' mp51-unread'}`}><button type="button" disabled={ocupado} className="mp51-item-main" onClick={()=>void selecionar(n)}><span className="mp51-item-icon"><Icon name={/agend|atendimento|realizado|cancel|reagend/i.test(n.tipo||'')?'calendar':'bell'} size={19}/></span><span className="mp51-item-text"><strong>{communityNotification(idioma,n.tipo)?.title||n.titulo}</strong><span className="mp51-message">{communityNotification(idioma,n.tipo)?.message||n.mensagem}</span><time dateTime={n.created_at}>{tempo(n.created_at,idioma)}</time></span>{n.link&&<span className="mp51-arrow"><Icon name="arrow" size={16}/></span>}</button>{!n.lida&&<button type="button" className="mp51-read-one" disabled={ocupado} title={t.markOne} aria-label={`${t.markOne}: ${n.titulo}`} onClick={()=>void marcar(n)}><span/></button>}</article>)}
  </div><div className="mp51-footer">{t.recent}</div>
 </dialog>,document.body)}</>
}
