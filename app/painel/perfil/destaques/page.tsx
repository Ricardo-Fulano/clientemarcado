'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase'
import Link from 'next/link'
import { ArrowLeft, ArrowUp, ArrowDown, Pencil, Trash2 } from 'lucide-react'
import PainelSidebar from '@/app/components/PainelSidebar'
import { obterLimiteSecoesDestaques } from '../../../lib/planos'

import { useIdiomaGlobal } from '@/app/components/IdiomaProviderGlobal'
import { destaques36 } from '@/app/lib/i18n-global/destaques-36'
import { Preview36 } from './Preview36'
import './destaques-36.css'

export default function ListaSecoesDestaques(){
  const {idioma}=useIdiomaGlobal()
  const t=destaques36[idioma]
  const [mode,setMode]=useState<'edit'|'preview'>('edit')
  const [perfilPreview,setPerfilPreview]=useState<any>(null)
  const [userId,setUserId]=useState('')
  const [planoTipo,setPlanoTipo]=useState('free')
  const [secoes,setSecoes]=useState<any[]>([])
  const [itensPreview,setItensPreview]=useState<any[]>([])
  const [contagemItens,setContagemItens]=useState<Record<string,number>>({})
  const [carregando,setCarregando]=useState(true)
  const [msg,setMsg]=useState('')
  const [editando,setEditando]=useState<any>(null)
  const [tituloForm,setTituloForm]=useState('')
  const [subtituloForm,setSubtituloForm]=useState('')
  const [salvando,setSalvando]=useState(false)

  useEffect(()=>{load()},[])

  async function load(){
    const {data:{user}}=await supabase.auth.getUser()
    if(!user){window.location.href='/login';return}
    setUserId(user.id)
    const [{data:perfil},{data:secs}]=await Promise.all([
      supabase.from('perfis').select('*').eq('user_id',user.id).maybeSingle(),
      supabase.from('pagina_destaques_secoes').select('*').eq('user_id',user.id).order('ordem'),
    ])
    setPerfilPreview(perfil||null)
    if(perfil?.plano_tipo) setPlanoTipo(perfil.plano_tipo)
    const listaSecoes=secs||[]
    setSecoes(listaSecoes)

    if(listaSecoes.length>0){
      const {data:todosItens,error:erroItens}=await supabase.from('pagina_destaques').select('id,secao_id,titulo,descricao,imagem_url,ativo,ordem,preco,preco_exibicao,preco_texto_personalizado,texto_botao,url').eq('user_id',user.id).order('ordem')
      if(erroItens){setMsg(t.error)}
      setItensPreview(todosItens||[])
      const contagem:Record<string,number>={}
      ;(todosItens||[]).forEach((it:any)=>{ if(it.secao_id) contagem[it.secao_id]=(contagem[it.secao_id]||0)+1 })
      setContagemItens(contagem)
    }
    setCarregando(false)
  }

  async function validarSessao(){
    const {data:{user}}=await supabase.auth.getUser()
    if(!user){window.location.href='/login';return false}
    if(user.id!==userId){setMsg(t.session);return false}
    return true
  }

  function abrirNovo(){
    const limite=obterLimiteSecoesDestaques(planoTipo)
    if(secoes.length>=limite){
      setMsg(t.limit)
      setTimeout(()=>setMsg(''),6000)
      return
    }
    setEditando({novo:true})
    setTituloForm('')
    setSubtituloForm('')
  }
  function abrirEditar(sec:any){
    setEditando(sec)
    setTituloForm(sec.titulo||'')
    setSubtituloForm(sec.subtitulo||'')
  }
  function fecharForm(){
    setEditando(null)
    setTituloForm('')
    setSubtituloForm('')
  }

  async function salvarSecao(){
    if(!(await validarSessao()))return
    if(!tituloForm.trim()){setMsg(t.needTitle);return}
    setSalvando(true)
    if(editando.novo){
      const limite=obterLimiteSecoesDestaques(planoTipo)
      if(secoes.length>=limite){
        setMsg(t.limit)
        setSalvando(false)
        return
      }
      const payload={user_id:userId,titulo:tituloForm.trim(),subtitulo:subtituloForm.trim()||null,ativo:true,ordem:secoes.length}
      const {data,error}=await supabase.from('pagina_destaques_secoes').insert(payload).select().single()
      if(error){setMsg(t.error)}
      else{setSecoes(prev=>[...prev,data]);setMsg(t.created);fecharForm()}
    } else {
      const payload={titulo:tituloForm.trim(),subtitulo:subtituloForm.trim()||null}
      const {error}=await supabase.from('pagina_destaques_secoes').update(payload).eq('id',editando.id).eq('user_id',userId)
      if(error){setMsg(t.error)}
      else{setSecoes(prev=>prev.map(s=>s.id===editando.id?{...s,...payload}:s));setMsg(t.saved);fecharForm()}
    }
    setSalvando(false)
    setTimeout(()=>setMsg(''),3000)
  }

  async function toggleAtivo(sec:any){
    if(!(await validarSessao()))return
    const {error}=await supabase.from('pagina_destaques_secoes').update({ativo:!sec.ativo}).eq('id',sec.id).eq('user_id',userId)
    if(error){setMsg(t.error);return}
    setSecoes(prev=>prev.map(s=>s.id===sec.id?{...s,ativo:!s.ativo}:s))
  }

  async function excluirSecao(sec:any){
    if(!(await validarSessao()))return
    const qtdItens=contagemItens[sec.id]||0
    // Nao promete mais cascade delete (que nunca existiu de verdade - so gerava erro tecnico
    // de foreign key) - agora bloqueia de proposito, pedindo pro dono esvaziar a secao antes.
    if(qtdItens>0){
      setMsg(t.notEmpty)
      setTimeout(()=>setMsg(''),6000)
      return
    }
    if(!window.confirm(t.confirmSection))return
    const {error}=await supabase.from('pagina_destaques_secoes').delete().eq('id',sec.id).eq('user_id',userId)
    if(error){
      // Defesa extra: se por algum motivo ainda vier erro de foreign key (ex: contagem
      // desatualizada), nunca mostra o erro tecnico cru pro usuario.
      if(error.message.includes('foreign key')||error.message.includes('violates')){
        setMsg(t.notEmpty)
      } else {
        setMsg(t.error)
      }
      return
    }
    setSecoes(prev=>prev.filter(s=>s.id!==sec.id))
  }

  async function mover(id:string,direcao:'up'|'down'){
    if(!(await validarSessao()))return
    const idx=secoes.findIndex(s=>s.id===id)
    if(idx<0)return
    const novoIdx=direcao==='up'?idx-1:idx+1
    if(novoIdx<0||novoIdx>=secoes.length)return
    const copia=[...secoes]
    ;[copia[idx],copia[novoIdx]]=[copia[novoIdx],copia[idx]]
    const comOrdem=copia.map((item,i)=>({...item,ordem:i}))
    setSecoes(comOrdem)
    for(const item of comOrdem){
      const {error}=await supabase.from('pagina_destaques_secoes').update({ordem:item.ordem}).eq('id',item.id).eq('user_id',userId)
      if(error){await load();setMsg(t.error);return}
    }
  }

  if(carregando)return <div className="mp36" role="status">{t.loading}</div>
  const limite=obterLimiteSecoesDestaques(planoTipo)
  const previewSections=secoes.map(s=>editando&&!editando.novo&&s.id===editando.id?{...s,titulo:tituloForm,subtitulo:subtituloForm}:s)
  return <div style={{display:'flex',minHeight:'100vh',width:'100%'}}><PainelSidebar tituloMobile={t.page}/><div className="psb-main"><main className="mp36"><div className="mp36-body">
    <Link className="mp36-back" href="/painel/perfil"><ArrowLeft size={15}/>{t.profile}</Link>
    <header className="mp36-header"><h1>{t.page}</h1><div className="mp36-row"><>{perfilPreview?.slug&&<a className="mp36-btn" href={'/'+encodeURIComponent(perfilPreview.slug)} target="_blank" rel="noopener noreferrer">{t.viewPage} ↗</a>}</><button className="mp36-primary" disabled={!!editando||salvando} onClick={abrirNovo}>+ {t.newSection}</button></div></header>
    {msg&&<div className="mp36-msg" role="status">{msg}</div>}
    {Number.isFinite(limite)&&<div className="mp36-row mp36-limit"><small>{secoes.length} / {limite}</small>{secoes.length>=limite&&<Link className="mp36-btn" href="/painel/plano">{t.upgrade}</Link>}</div>}
    <div className="mp36-tabs"><button aria-pressed={mode==='edit'} onClick={()=>setMode('edit')}>{t.editMode}</button><button aria-pressed={mode==='preview'} onClick={()=>setMode('preview')}>{t.viewMode}</button></div>
    <div className="mp36-grid" data-mode={mode}><div className="mp36-stack">
    {editando&&<div className="mp36-card mp36-stack"><div className="mp36-row"><h2 className="mp36-grow">{editando.novo?t.newSection:t.editSection}</h2><button className="mp36-icon" aria-label={t.close} disabled={salvando} onClick={fecharForm}>×</button></div><div><label htmlFor="mp36-title">{t.title}</label><input id="mp36-title" value={tituloForm} onChange={e=>setTituloForm(e.target.value)} autoFocus/></div><details open={subtituloForm?true:undefined}><summary>{t.optional}</summary><div><label htmlFor="mp36-subtitle">{t.subtitle}</label><input id="mp36-subtitle" value={subtituloForm} onChange={e=>setSubtituloForm(e.target.value)}/></div></details><div className="mp36-row mp36-actions"><button className="mp36-primary" disabled={salvando} onClick={salvarSecao}>{salvando?t.saving:t.save}</button></div></div>}
    {!secoes.length&&!editando&&<div className="mp36-card">{t.emptySections}</div>}
    {secoes.map((sec,i)=><div className="mp36-card mp36-stack" key={sec.id}><div className="mp36-row"><div className="mp36-arrows"><button disabled={!!editando||i===0} onClick={()=>mover(sec.id,'up')} aria-label={t.up}><ArrowUp size={14}/></button><button disabled={!!editando||i===secoes.length-1} onClick={()=>mover(sec.id,'down')} aria-label={t.down}><ArrowDown size={14}/></button></div><div className="mp36-grow"><strong>{sec.titulo}</strong>{sec.subtitulo&&<div><small>{sec.subtitulo}</small></div>}<div><small>{contagemItens[sec.id]||0} · {t.page}</small></div></div><div className="mp36-row mp36-item-actions"><button className="mp36-switch" role="switch" aria-checked={!!sec.ativo} aria-label={sec.ativo?t.active:t.hidden} disabled={!!editando} onClick={()=>toggleAtivo(sec)}><span/></button><button className="mp36-icon" aria-label={t.edit} title={t.edit} disabled={!!editando} onClick={()=>abrirEditar(sec)}><Pencil size={16}/></button><button className="mp36-icon mp36-danger" aria-label={t.delete} title={t.delete} disabled={!!editando} onClick={()=>excluirSecao(sec)}><Trash2 size={16}/></button></div></div><Link className="mp36-btn" href={`/painel/perfil/destaques/${sec.id}`}>{t.manage} ›</Link></div>)}
    </div><Preview36 perfil={perfilPreview} secoes={previewSections} itens={itensPreview} t={t} draft={!!editando}/></div></div></main></div></div>
}
