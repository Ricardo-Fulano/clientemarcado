'use client'
import { useEffect, useRef, useState } from 'react'
import { supabase } from '../../../lib/supabase'
import Link from 'next/link'
import { ArrowLeft, ArrowUp, ArrowDown, Pencil, Trash2 } from 'lucide-react'
import PainelSidebar from '@/app/components/PainelSidebar'
import { obterLimiteCatalogos, podeUsarCatalogo } from '../../../lib/planos'


import { useIdiomaGlobal } from '@/app/components/IdiomaProviderGlobal'
import { catalogo39 } from '@/app/lib/i18n-global/catalogo-39'
import { Preview39 } from './Preview39'
import './catalogo-39.css'
import {handoffId,handoffSuffix,handoffText} from '../../../lib/mp3/commerce-handoff'

export default function ListaCatalogos(){
  const {idioma}=useIdiomaGlobal()
  const t=catalogo39[idioma]
  const [mode,setMode]=useState<'edit'|'preview'>('edit')
  const [perfilPreview,setPerfilPreview]=useState<any>(null)
  const [busyAction,setBusyAction]=useState(false)
  const [userId,setUserId]=useState('')
  const [planoTipo,setPlanoTipo]=useState('free')
  const [catalogos,setCatalogos]=useState<any[]>([])
  const [itensPreview,setItensPreview]=useState<any[]>([])
  const [contagemItens,setContagemItens]=useState<Record<string,number>>({})
  const [carregando,setCarregando]=useState(true)
  const [msg,setMsg]=useState('')
  const [editando,setEditando]=useState<any>(null)
  const [tituloForm,setTituloForm]=useState('')
  const [subtituloForm,setSubtituloForm]=useState('')
  const [salvando,setSalvando]=useState(false)

  const [handoff,setHandoff]=useState<string|null>(null)
  const [createFromCommerce,setCreateFromCommerce]=useState(false)
  const createOpened=useRef(false)
  useEffect(()=>{const id=handoffId(window.location.hash);setHandoff(id);setCreateFromCommerce(!!id&&new URLSearchParams(window.location.hash.slice(1)).get('newCatalog')==='1');load()},[])
  useEffect(()=>{if(!carregando&&handoff&&createFromCommerce&&!createOpened.current&&podeUsarCatalogo(planoTipo)){createOpened.current=true;abrirNovo()}},[carregando,handoff,createFromCommerce,planoTipo])

  async function load(){
    const {data:{user}}=await supabase.auth.getUser()
    if(!user){window.location.href='/login';return}
    setUserId(user.id)
    const [{data:perfil},{data:cats}]=await Promise.all([
      supabase.from('perfis').select('*').eq('user_id',user.id).maybeSingle(),
      supabase.from('pagina_catalogos').select('*').eq('user_id',user.id).order('ordem'),
    ])
    setPerfilPreview(perfil||null)
    setPlanoTipo(perfil?.plano_tipo||'free')
    const listaCatalogos=cats||[]
    setCatalogos(listaCatalogos)

    if(listaCatalogos.length>0){
      const {data:todosItens}=await supabase.from('pagina_catalogo_itens').select('*').order('ordem').eq('user_id',user.id)
      setItensPreview(todosItens||[])
      const contagem:Record<string,number>={}
      ;(todosItens||[]).forEach((it:any)=>{ contagem[it.catalogo_id]=(contagem[it.catalogo_id]||0)+1 })
      setContagemItens(contagem)
    }
    setCarregando(false)
  }

  async function validarSessao(){
    const {data:{user}}=await supabase.auth.getUser()
    if(!user){window.location.href='/login';return false}
    if(!podeUsarCatalogo(planoTipo)){setMsg(t.needPlan);return false}
    if(user.id!==userId){setMsg(t.session);return false}
    return true
  }

  function abrirNovo(){
    const limite=obterLimiteCatalogos(planoTipo)
    if(catalogos.length>=limite){
      setMsg(t.limit)
      setTimeout(()=>setMsg(''),6000)
      return
    }
    setEditando({novo:true})
    setTituloForm('')
    setSubtituloForm('')
  }
  function abrirEditar(cat:any){
    setEditando(cat)
    setTituloForm(cat.titulo||'')
    setSubtituloForm(cat.subtitulo||'')
  }
  function fecharForm(){
    setEditando(null)
    setTituloForm('')
    setSubtituloForm('')
  }

  async function salvarCatalogo(){
    if(!(await validarSessao()))return
    if(!tituloForm.trim()){setMsg(t.needTitle);return}
    setSalvando(true)
    if(editando.novo){
      const limite=obterLimiteCatalogos(planoTipo)
      if(catalogos.length>=limite){
        setMsg(t.limit)
        setSalvando(false)
        return
      }
      const payload={user_id:userId,titulo:tituloForm.trim(),subtitulo:subtituloForm.trim()||null,ativo:true,ordem:catalogos.length}
      const {data,error}=await supabase.from('pagina_catalogos').insert(payload).select().single()
      if(error){setMsg(t.error)}
      else{setCatalogos(prev=>[...prev,data]);setMsg(t.created);fecharForm();if(handoff&&createFromCommerce&&data?.id){window.location.assign('/painel/perfil/catalogo/'+encodeURIComponent(data.id)+handoffSuffix(handoff));return}}
    } else {
      const payload={titulo:tituloForm.trim(),subtitulo:subtituloForm.trim()||null}
      const {error}=await supabase.from('pagina_catalogos').update(payload).eq('id',editando.id).eq('user_id',userId)
      if(error){setMsg(t.error)}
      else{setCatalogos(prev=>prev.map(c=>c.id===editando.id?{...c,...payload}:c));setMsg(t.saved);fecharForm()}
    }
    setSalvando(false)
    setTimeout(()=>setMsg(''),3000)
  }

  async function toggleAtivo(cat:any){
    if(!(await validarSessao()))return
    const {error}=await supabase.from('pagina_catalogos').update({ativo:!cat.ativo}).eq('id',cat.id).eq('user_id',userId)
    if(error){setMsg(t.error);return}
    setCatalogos(prev=>prev.map(c=>c.id===cat.id?{...c,ativo:!c.ativo}:c))
  }

  async function excluirCatalogo(cat:any){
    if(!(await validarSessao()))return
    if(!window.confirm(t.confirmSection))return
    const {error}=await supabase.from('pagina_catalogos').delete().eq('id',cat.id).eq('user_id',userId)
    if(error){setMsg(t.error);return}
    setCatalogos(prev=>prev.filter(c=>c.id!==cat.id))
  }

  async function mover(id:string,direcao:'up'|'down'){
    if(!(await validarSessao()))return
    const idx=catalogos.findIndex(c=>c.id===id)
    if(idx<0)return
    const novoIdx=direcao==='up'?idx-1:idx+1
    if(novoIdx<0||novoIdx>=catalogos.length)return
    const copia=[...catalogos]
    ;[copia[idx],copia[novoIdx]]=[copia[novoIdx],copia[idx]]
    const comOrdem=copia.map((item,i)=>({...item,ordem:i}))
    setCatalogos(comOrdem)
    for(const item of comOrdem){
      await supabase.from('pagina_catalogos').update({ordem:item.ordem}).eq('id',item.id).eq('user_id',userId)
    }
  }


  async function runAction(action:()=>Promise<void>){if(busyAction)return;setBusyAction(true);try{await action()}catch{setMsg(t.error)}finally{setBusyAction(false);setSalvando(false)}}
  if(carregando)return <div className="mp39" role="status">{t.loading}</div>
  const allowed=podeUsarCatalogo(planoTipo), limite=obterLimiteCatalogos(planoTipo), busy=busyAction||salvando
  const preview=catalogos.map(c=>editando&&!editando.novo&&c.id===editando.id?{...c,titulo:tituloForm,subtitulo:subtituloForm}:c)
  return <div style={{display:'flex',minHeight:'100vh',width:'100%'}}><PainelSidebar tituloMobile={t.page}/><div className="psb-main"><main className="mp39"><div className="mp39-body">
    <Link className="mp39-back" href="/painel/perfil"><ArrowLeft size={15}/>{t.profile}</Link>
    <header className="mp39-header"><h1>{t.page}</h1>{allowed&&<div className="mp39-row">{perfilPreview?.slug&&<a className="mp39-btn" href={'/'+encodeURIComponent(perfilPreview.slug)} target="_blank" rel="noopener noreferrer">{t.viewPage} ↗</a>}<button className="mp39-primary" disabled={busy||!!editando} onClick={abrirNovo}>+ {t.newSection}</button></div>}</header>
    {msg&&<div className="mp39-msg" role="status">{msg}</div>}
    {allowed&&handoff&&<div className="mp39-card mp39-stack"><strong>{handoffText(idioma,'choose')}</strong><Link href="/painel/produtos">{handoffText(idioma,'back')}</Link></div>}
    {!allowed?<div className="mp39-card mp39-stack"><h2>{t.needPlan}</h2><p>{t.planDesc}</p><Link className="mp39-btn mp39-primary" href="/painel/plano">{t.upgrade}</Link></div>:<>
    {Number.isFinite(limite)&&<small>{catalogos.length} / {limite}</small>}
    <div className="mp39-tabs"><button aria-pressed={mode==='edit'} onClick={()=>setMode('edit')}>{t.editMode}</button><button aria-pressed={mode==='preview'} onClick={()=>setMode('preview')}>{t.viewMode}</button></div>
    <div className="mp39-grid" data-mode={mode}><div className="mp39-stack">
    {editando&&<div className="mp39-card mp39-stack"><div className="mp39-row"><h2 className="mp39-grow">{editando.novo?t.newSection:t.editSection}</h2><button className="mp39-icon" disabled={busy} aria-label={t.close} onClick={fecharForm}>×</button></div><div><label htmlFor="cat-title">{t.title}</label><input id="cat-title" value={tituloForm} autoFocus onChange={e=>setTituloForm(e.target.value)}/></div><details><summary>{t.optional}</summary><div><label htmlFor="cat-subtitle">{t.subtitle}</label><input id="cat-subtitle" value={subtituloForm} onChange={e=>setSubtituloForm(e.target.value)}/></div></details><div className="mp39-row mp39-actions"><button className="mp39-primary" disabled={busy} onClick={()=>runAction(salvarCatalogo)}>{salvando?t.saving:t.save}</button></div></div>}
    {!catalogos.length&&!editando&&<div className="mp39-card">{t.emptySections}</div>}
    {catalogos.map((c,i)=><div className="mp39-card mp39-stack" key={c.id}><div className="mp39-cardhead"><div className="mp39-grow"><strong>{c.titulo}</strong>{c.subtitulo&&<div><small>{c.subtitulo}</small></div>}<small>{contagemItens[c.id]||0} · {t.products}</small></div><div className="mp39-controls"><div className="mp39-arrows"><button disabled={busy||!!editando||i===0} aria-label={t.up} onClick={()=>runAction(()=>mover(c.id,'up'))}><ArrowUp size={14}/></button><button disabled={busy||!!editando||i===catalogos.length-1} aria-label={t.down} onClick={()=>runAction(()=>mover(c.id,'down'))}><ArrowDown size={14}/></button></div><button className="mp39-switch" role="switch" aria-checked={!!c.ativo} aria-label={c.ativo?t.active:t.hidden} disabled={busy||!!editando} onClick={()=>runAction(()=>toggleAtivo(c))}><span/></button><button className="mp39-icon" disabled={busy||!!editando} aria-label={t.edit} title={t.edit} onClick={()=>abrirEditar(c)}><Pencil size={16}/></button><button className="mp39-icon" disabled={busy||!!editando} aria-label={t.delete} title={t.delete} onClick={()=>runAction(()=>excluirCatalogo(c))}><Trash2 size={16}/></button></div></div>{!editando&&!busy&&(handoff?<a className="mp39-btn" href={'/painel/perfil/catalogo/'+encodeURIComponent(c.id)+handoffSuffix(handoff)}>{handoffText(idioma,'mini')} ›</a>:<Link className="mp39-btn" href={'/painel/perfil/catalogo/'+encodeURIComponent(c.id)}>{t.manage} ›</Link>)}</div>)}
    </div><Preview39 perfil={perfilPreview} catalogos={preview.filter(c=>c.ativo).filter(c=>itensPreview.some(it=>it.catalogo_id===c.id&&it.ativo)).slice(0,limite)} itens={itensPreview} t={t} draft={!!editando}/></div></>}
  </div></main></div></div>
}
