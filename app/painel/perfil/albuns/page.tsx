'use client'
import { otimizarImagemNova } from '@/app/lib/b135-media-upload'
import { useEffect, useRef, useState } from 'react'
import { supabase } from '../../../lib/supabase'
import Link from 'next/link'
import { ArrowLeft, ArrowUp, ArrowDown, Pencil, Trash2 } from 'lucide-react'
import { permiteAlbuns } from '../../../lib/planos'
import PainelSidebar from '@/app/components/PainelSidebar'
import VerMiniPageButton from '@/app/components/VerMiniPageButton'

type MidiaInstagram = { id: string; tipo: string; imagem: string; link: string; legenda: string }
const PROPORCOES = ['1:1', '4:5', '3:4', '16:9'] as const


import {useIdiomaGlobal} from '@/app/components/IdiomaProviderGlobal'
import {albuns37} from '@/app/lib/i18n-global/albuns-37'
import {Preview37} from './Preview37'
import './albuns-37.css'
export default function ListaAlbuns() {
  const {idioma}=useIdiomaGlobal(); const t=albuns37[idioma]
  const [mode,setMode]=useState<'edit'|'preview'>('edit')
  const [perfilPreview,setPerfilPreview]=useState<any>(null)
  const [fotosPreview,setFotosPreview]=useState<any[]>([])
  const [busy,setBusy]=useState(false)
  const actionLock=useRef(false)
  async function run(fn:()=>Promise<unknown>){if(actionLock.current)return;actionLock.current=true;setBusy(true);try{await fn()}catch{setMsg(t.error)}finally{actionLock.current=false;setBusy(false);setSalvando(false)}}
  const [userId, setUserId] = useState('')
  const [podeEditarAlbuns, setPodeEditarAlbuns] = useState(false)
  const [igAberto, setIgAberto] = useState(false)
  const [igCarregando, setIgCarregando] = useState(false)
  const [igSalvando, setIgSalvando] = useState(false)
  const [igErro, setIgErro] = useState('')
  const [igPerfil, setIgPerfil] = useState('')
  const [igMidias, setIgMidias] = useState<MidiaInstagram[]>([])
  const [igSelecionadas, setIgSelecionadas] = useState<string[]>([])
  const [albumDestino, setAlbumDestino] = useState('')
  const [formatoForm, setFormatoForm] = useState<'carrossel'|'grade'>('carrossel')
  const [formatoDisponivel, setFormatoDisponivel] = useState(false)
  const [albuns, setAlbuns] = useState<any[]>([])
  const [contagemFotos, setContagemFotos] = useState<Record<string, number>>({})
  const [carregando, setCarregando] = useState(true)
  const [msg, setMsg] = useState('')
  const [editando, setEditando] = useState<any>(null)
  const [tituloForm, setTituloForm] = useState('')
  const [subtituloForm, setSubtituloForm] = useState('')
  const [proporcaoForm, setProporcaoForm] = useState<typeof PROPORCOES[number]>('1:1')
  const [salvando, setSalvando] = useState(false)
  const [enviandoCapaId, setEnviandoCapaId] = useState('')
  const capaFileRefs = useRef<Record<string, HTMLInputElement | null>>({})

  useEffect(() => { void load() }, [])
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const status = params.get('instagram')
    if (!status) { if (params.get('importar') === 'instagram') window.location.replace('/painel/perfil/importar-instagram?fotos=1'); return }
    params.delete('instagram')
    window.history.replaceState(null, '', window.location.pathname + (params.toString() ? '?' + params.toString() : ''))
    setIgAberto(true)
    if (status === 'conectado') void carregarInstagram()
    else setIgErro(t.error)
  }, [])

  async function load() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { window.location.href = '/login'; return }
    setUserId(user.id)
    const { data: perfil } = await supabase.from('perfis').select('*').eq('user_id', user.id).maybeSingle()
    setPerfilPreview(perfil||null)
    setPodeEditarAlbuns(permiteAlbuns(perfil?.plano_tipo))
    // Consulta somente-leitura: permite instalar o código ANTES da migração sem quebrar a edição normal.
    const { error: erroFormato } = await supabase.from('pagina_albuns').select('formato_exibicao').eq('user_id',user.id).limit(1)
    setFormatoDisponivel(!erroFormato)
    const { data: albs } = await supabase.from('pagina_albuns').select('*').eq('user_id', user.id).order('ordem')
    const listaAlbuns = albs || []
    setAlbuns(listaAlbuns)
    const params=new URLSearchParams(window.location.search)
    const editId=params.get('editar');const chosen=listaAlbuns.find(a=>String(a.id)===editId)
    if(chosen){abrirEditar(chosen);params.delete('editar');window.history.replaceState(null,'',window.location.pathname+(params.toString()?'?'+params.toString():''))}
    setAlbumDestino(atual => listaAlbuns.some((a: any) => a.id === atual) ? atual : String(listaAlbuns[0]?.id || ''))

    if (listaAlbuns.length > 0) {
      const { data: todasFotos, error: erroFotosPreview } = await supabase.from('pagina_album_fotos').select('id,album_id,imagem_url,titulo,ativo,ordem').eq('user_id', user.id).order('ordem')
      if(erroFotosPreview)setMsg(t.error)
      setFotosPreview(todasFotos||[])
      const contagem: Record<string, number> = {}
      ;(todasFotos || []).forEach((f: any) => { if (f.album_id) contagem[f.album_id] = (contagem[f.album_id] || 0) + 1 })
      setContagemFotos(contagem)
    } else {setFotosPreview([]);setContagemFotos({})}
    setCarregando(false)
  }

  async function validarSessao() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { window.location.href = '/login'; return false }
    if (user.id !== userId) { setMsg(t.session); return false }
    return true
  }

  async function obterToken() {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session?.access_token) throw new Error(t.login)
    return session.access_token
  }

  async function conectarInstagram() {
    if (!podeEditarAlbuns) { setIgErro(t.locked); return }
    setIgErro('')
    setIgCarregando(true)
    try {
      const token = await obterToken()
      const atual=await fetch('/api/smart-import/instagram/perfil', {headers:{Authorization:`Bearer ${token}`},cache:'no-store'})
      if (atual.ok) {
        const json=await atual.json().catch(()=>null)
        if (Array.isArray(json?.midias)) {
          setIgPerfil(typeof json?.perfil?.username === 'string' ? json.perfil.username : '')
          setIgMidias((json.midias as MidiaInstagram[]).filter(m=> /^\d+$/.test(m.id) && ['IMAGE','CAROUSEL_ALBUM'].includes(m.tipo)))
          setIgSelecionadas((json.midias as MidiaInstagram[]).filter(m=>/^\d+$/.test(m.id) && ['IMAGE','CAROUSEL_ALBUM'].includes(m.tipo)).slice(0,6).map(m=>m.id))
          setIgAberto(true)
          setIgCarregando(false)
          return
        }
      }
      const response = await fetch('/api/smart-import/instagram/iniciar', {
        method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ destino: '/painel/perfil/albuns' }), cache: 'no-store'
      })
      const json = await response.json().catch(() => null)
      if (!response.ok || typeof json?.url !== 'string') throw new Error( t.error)
      window.location.assign(json.url)
    } catch (e) { setIgErro(e instanceof Error ? e.message : t.error); setIgCarregando(false) }
  }

  async function carregarInstagram() {
    setIgAberto(true)
    setIgCarregando(true)
    setIgErro('')
    try {
      const token = await obterToken()
      const response = await fetch('/api/smart-import/instagram/perfil', { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' })
      const json = await response.json().catch(() => null)
      if (!response.ok || !Array.isArray(json?.midias)) throw new Error( t.error)
      setIgPerfil(typeof json?.perfil?.username === 'string' ? json.perfil.username : '')
      setIgMidias((json.midias as MidiaInstagram[]).filter(m =>
        /^\d+$/.test(m.id) && ['IMAGE', 'CAROUSEL_ALBUM'].includes(m.tipo) && typeof m.imagem === 'string'
      ))
      setIgSelecionadas((json.midias as MidiaInstagram[]).filter(m=>/^\d+$/.test(m.id) && ['IMAGE','CAROUSEL_ALBUM'].includes(m.tipo)).slice(0,6).map(m=>m.id))
    } catch (e) { setIgErro(e instanceof Error ? e.message : t.error) }
    finally { setIgCarregando(false) }
  }

  async function importarFotosInstagram() {
    if (igSalvando || !albumDestino || !igSelecionadas.length) return
    setIgSalvando(true)
    setIgErro('')
    let salvas = 0
    let ignoradas = 0
    try {
      if (!(await validarSessao())) throw new Error(t.session)
      // Nunca confiar apenas na restrição de interface: consultar o plano atual antes de escrever.
      const { data: perfil, error: erroPlano } = await supabase.from('perfis').select('plano_tipo').eq('user_id', userId).maybeSingle()
      if (erroPlano || !permiteAlbuns(perfil?.plano_tipo)) throw new Error(t.locked)
      const { data: album, error: erroAlbum } = await supabase.from('pagina_albuns')
        .select('id').eq('id', albumDestino).eq('user_id', userId).maybeSingle()
      if (erroAlbum || !album) throw new Error(t.validAlbum)
      const { data: fotosExistentes, error: erroFotos } = await supabase.from('pagina_album_fotos')
        .select('imagem_url,album_id,ordem').eq('user_id', userId)
      if (erroFotos) throw new Error(t.error)
      const urls = new Set((fotosExistentes || []).map((f: { imagem_url?: string | null }) => f.imagem_url || ''))
      let ordem = Math.max(-1,...(fotosExistentes||[]).filter(f=>f.album_id===albumDestino).map(f=>Number(f.ordem)||0))+1
      const token = await obterToken()
      const selected = igMidias.filter(m => igSelecionadas.includes(m.id))
      for (const post of selected) {
        const r = await fetch(`/api/smart-import/instagram/midia?midiaId=${encodeURIComponent(post.id)}`,
          { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' })
        if (!r.ok) {
          throw new Error(t.error)
        }
        const blob = await r.blob()
        const tipos: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
        const ext = tipos[blob.type]
        if (!ext || !blob.size || blob.size > 8 * 1024 * 1024) throw new Error(t.error)
        const path = `album-fotos/${userId}-instagram-${post.id}.${ext}`
        const storage = supabase.storage.from('fotos')
        const publicUrl = storage.getPublicUrl(path).data.publicUrl
        if (urls.has(publicUrl)) { ignoradas++; continue }
        const { error: uploadError } = await storage.upload(path, blob, { contentType: blob.type, upsert: false, cacheControl: '3600' })
        if (uploadError) throw new Error(t.error)
        const { error: insertError } = await supabase.from('pagina_album_fotos').insert({
          user_id: userId, album_id: albumDestino, imagem_url: publicUrl,
          titulo: igPerfil ? `Instagram @${igPerfil}` : 'Instagram',
          descricao: (post.legenda||'').slice(0, 500) || null, ativo: true, ordem
        })
        if (insertError) {
          await storage.remove([path]) // desfaz somente a imagem recém-enviada por esta tentativa
          throw new Error(t.error)
        }
        urls.add(publicUrl)
        salvas++
        ordem++
      }
      setIgSelecionadas([])
      setMsg(`${t.added}: ${salvas} · ${t.skipped}: ${ignoradas}`)
      await load()
    } catch (e) {
      setIgErro(`${t.added}: ${salvas} · ${t.error}`)
      await load()
    } finally { setIgSalvando(false) }
  }

  function abrirNovo() {
    setEditando({ novo: true })
    setTituloForm('')
    setSubtituloForm('')
    setProporcaoForm('1:1')
    setFormatoForm('carrossel')
  }
  function abrirEditar(alb: any) {
    setEditando(alb)
    if(typeof window!=='undefined')window.scrollTo({top:0,behavior:'smooth'})
    setTituloForm(alb.titulo || '')
    setSubtituloForm(alb.subtitulo || '')
    setProporcaoForm(alb.proporcao || '1:1')
    setFormatoForm(alb.formato_exibicao === 'grade' ? 'grade' : 'carrossel')
  }
  function fecharForm() {
    setEditando(null)
    setTituloForm('')
    setSubtituloForm('')
    setProporcaoForm('1:1')
    setFormatoForm('carrossel')
  }

  async function salvarAlbum() {
    if (!(await validarSessao())) return
    if (!tituloForm.trim()) { setMsg(t.needTitle); return }
    setSalvando(true)
    if (editando.novo) {
      const payload = { user_id: userId, titulo: tituloForm.trim(), subtitulo: subtituloForm.trim() || null, proporcao: proporcaoForm, ...(formatoDisponivel ? {formato_exibicao:formatoForm} : {}), ativo: true, ordem: Math.max(-1,...albuns.map(a=>Number(a.ordem)||0))+1 }
      const { data, error } = await supabase.from('pagina_albuns').insert(payload).select().single()
      if (error) { setMsg(t.error) }
      else { setAlbuns(prev => [...prev, data]); setAlbumDestino(atual=>atual||String(data.id)); setMsg(t.created); fecharForm() }
    } else {
      const payload = { titulo: tituloForm.trim(), subtitulo: subtituloForm.trim() || null, proporcao: proporcaoForm, ...(formatoDisponivel ? {formato_exibicao:formatoForm} : {}) }
      const { error } = await supabase.from('pagina_albuns').update(payload).eq('id', editando.id).eq('user_id', userId)
      if (error) { setMsg(t.error) }
      else { setAlbuns(prev => prev.map(a => a.id === editando.id ? { ...a, ...payload } : a)); setMsg(t.saved); fecharForm() }
    }
    setSalvando(false)
    setTimeout(() => setMsg(''), 3000)
  }

  async function toggleAtivo(alb: any) {
    if (!(await validarSessao())) return
    const { error } = await supabase.from('pagina_albuns').update({ ativo: !alb.ativo }).eq('id', alb.id).eq('user_id', userId)
    if (error) { setMsg(t.error); return }
    setAlbuns(prev => prev.map(a => a.id === alb.id ? { ...a, ativo: !a.ativo } : a))
  }

  async function excluirAlbum(alb: any) {
    if (!(await validarSessao())) return
    // Fotos do album sao excluidas em cascade pelo banco (on delete cascade) - nao precisa
    // bloquear a exclusao pedindo pra esvaziar antes, diferente de Destaques/Catalogo.
    if (!window.confirm(t.deleteAlbum + " — " + alb.titulo)) return
    const { error } = await supabase.from('pagina_albuns').delete().eq('id', alb.id).eq('user_id', userId)
    if (error) { setMsg(t.error); return }
    setAlbuns(prev => prev.filter(a => a.id !== alb.id))
    setFotosPreview(prev=>prev.filter(f=>f.album_id!==alb.id))
    setAlbumDestino(prev=>prev===alb.id?String(albuns.find(a=>a.id!==alb.id)?.id||''):prev)
  }

  async function mover(id: string, direcao: 'up' | 'down') {
    if (!(await validarSessao())) return
    const idx = albuns.findIndex(a => a.id === id)
    if (idx < 0) return
    const novoIdx = direcao === 'up' ? idx - 1 : idx + 1
    if (novoIdx < 0 || novoIdx >= albuns.length) return
    const copia = [...albuns]
    ;[copia[idx], copia[novoIdx]] = [copia[novoIdx], copia[idx]]
    const comOrdem = copia.map((item, i) => ({ ...item, ordem: i }))
    setAlbuns(comOrdem)
    for (const item of comOrdem) {
      const {error}=await supabase.from('pagina_albuns').update({ ordem: item.ordem }).eq('id', item.id).eq('user_id', userId); if(error){setMsg(t.error);await load();return}
    }
  }

  function abrirUploadCapa(id: string) { capaFileRefs.current[id]?.click() }
  async function uploadCapa(id: string, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value=''
    if (!file) return
    if (!(await validarSessao())) return
    setEnviandoCapaId(id)
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
    if (!allowedTypes.includes(file.type)) { setMsg(t.fileType); setEnviandoCapaId(''); return }
    if (file.size > 5 * 1024 * 1024) { setMsg(t.fileSize); setEnviandoCapaId(''); return }
    const arquivo = await otimizarImagemNova(file, 'album')
    const ext = arquivo.name.split('.').pop()?.toLowerCase() || 'png'
    const path = `albuns/${userId}-${Date.now()}.${ext}`
    const { error: uploadError } = await supabase.storage.from('fotos').upload(path, arquivo, { upsert: true, contentType: arquivo.type, cacheControl: '3600' })
    if (uploadError) { setMsg(t.error); setEnviandoCapaId(''); return }
    const { data: pub } = supabase.storage.from('fotos').getPublicUrl(path)
    const { error: updateError } = await supabase.from('pagina_albuns').update({ capa_url: pub.publicUrl }).eq('id', id).eq('user_id', userId)
    if (updateError) { setMsg(t.error); setEnviandoCapaId(''); return }
    setAlbuns(prev => prev.map(a => a.id === id ? { ...a, capa_url: pub.publicUrl } : a))
    setMsg(t.coverSaved)
    setTimeout(() => setMsg(''), 3000)
    setEnviandoCapaId('')
    if (capaFileRefs.current[id]) capaFileRefs.current[id]!.value = ''
  }

  if(carregando)return <div className="mp37" style={{padding:24}}>{t.loading}</div>
  const previewAlbums=albuns.map(a=>editando&&!editando.novo&&a.id===editando.id?{...a,titulo:tituloForm,subtitulo:subtituloForm,proporcao:proporcaoForm,formato_exibicao:formatoForm}:a)
  const disabled=busy||salvando||igSalvando||!!enviandoCapaId
  return <div style={{display:'flex',minHeight:'100vh',background:'#0B0A10',width:'100%'}}><PainelSidebar tituloMobile={t.albums}/><main className="psb-main"><div className="mp37"><div className="mp37-body">
    <Link className="mp37-back" href="/painel/perfil"><ArrowLeft size={15}/>{t.profile}</Link>
    <header className="mp37-header"><h1>{t.albums}</h1><div className="mp37-row"><VerMiniPageButton/><button className="mp37-primary" disabled={disabled||!!editando} onClick={abrirNovo}>+ {t.newAlbum}</button></div></header>
    {msg&&<div role="status" className="mp37-msg">{msg}</div>}
    <div className="mp37-tabs"><button aria-pressed={mode==='edit'} onClick={()=>setMode('edit')}>{t.edit}</button><button aria-pressed={mode==='preview'} onClick={()=>setMode('preview')}>{t.preview}</button></div>
    <div className="mp37-grid" data-mode={mode}><div className="mp37-stack">
    <div className="mp37-card mp37-row"><div className="mp37-grow"><strong>{t.importPhoto}</strong></div>{podeEditarAlbuns?<Link className="mp37-btn" href="/painel/perfil/importar-instagram?fotos=1">{t.import} →</Link>:<Link className="mp37-btn" href="/painel/plano">{t.locked}</Link>}</div>
    {igAberto&&podeEditarAlbuns&&<div className="mp37-card mp37-stack"><div className="mp37-row"><strong className="mp37-grow">{t.import}</strong><button onClick={()=>setIgAberto(false)} disabled={igSalvando}>{t.close}</button></div><small>{t.consent}</small><div className="mp37-row"><button onClick={()=>void conectarInstagram()} disabled={igCarregando||igSalvando}>{t.connect}</button><button onClick={()=>void carregarInstagram()} disabled={igCarregando||igSalvando}>{t.refresh}</button></div>{igCarregando&&<small>{t.loading}</small>}{igErro&&<p role="alert">{igErro}</p>}{igMidias.length>0&&<><strong>{igPerfil?'@'+igPerfil+' · ':''}{t.selectPhotos} ({igSelecionadas.length})</strong><div className="mp37-import-grid">{igMidias.map(m=><button key={m.id} aria-pressed={igSelecionadas.includes(m.id)} disabled={igSalvando} onClick={()=>setIgSelecionadas(prev=>prev.includes(m.id)?prev.filter(id=>id!==m.id):[...prev,m.id])}><img src={m.imagem} alt={m.legenda||'Instagram'} loading="lazy"/>{igSelecionadas.includes(m.id)&&<b>✓</b>}</button>)}</div><label>{t.selectAlbum}<select disabled={igSalvando} value={albumDestino} onChange={e=>setAlbumDestino(e.target.value)}>{!albuns.length&&<option value="">{t.createFirst}</option>}{albuns.map(a=><option key={a.id} value={a.id}>{a.titulo}</option>)}</select></label><button className="mp37-primary" disabled={igSalvando||!albumDestino||!igSelecionadas.length} onClick={()=>void run(importarFotosInstagram)}>{igSalvando?t.importing:t.importSelected} ({igSelecionadas.length})</button></>}</div>}
    {editando&&<section className="mp37-card mp37-stack"><div className="mp37-row"><strong className="mp37-grow">{editando.novo?t.newAlbum:t.editAlbum}</strong><button disabled={disabled} onClick={fecharForm}>{t.close}</button></div><label>{t.title}<input autoFocus value={tituloForm} disabled={disabled} onChange={e=>setTituloForm(e.target.value)}/></label><div><label>{t.format}</label><div className="mp37-format">{(['carrossel','grade'] as const).map(m=><button key={m} disabled={disabled||(!formatoDisponivel&&m==='grade')} aria-pressed={formatoForm===m} onClick={()=>setFormatoForm(m)}>{m==='grade'?t.grid:t.carousel}</button>)}</div>{!formatoDisponivel&&<small>{t.gridUnavailable}</small>}</div><details><summary>{t.options}</summary><div className="mp37-stack"><label>{t.subtitle}<input value={subtituloForm} disabled={disabled} onChange={e=>setSubtituloForm(e.target.value)}/></label><div><label>{t.ratio}</label><div className="mp37-format">{PROPORCOES.map(p=><button key={p} aria-pressed={proporcaoForm===p} disabled={disabled} onClick={()=>setProporcaoForm(p)}>{p}</button>)}</div><small>{t.ratioNote}</small></div></div></details><div className="mp37-edit-bar"><button disabled={disabled} onClick={fecharForm}>{t.cancel}</button><button className="mp37-primary" disabled={disabled||!tituloForm.trim()} onClick={()=>void run(salvarAlbum)}>{salvando?t.saving:t.save}</button></div></section>}
    {!albuns.length&&!editando&&<div className="mp37-card"><p>{t.empty}</p></div>}
    {albuns.map((a,i)=>{const images=[...new Set([a.capa_url,...fotosPreview.filter(f=>f.album_id===a.id).map(f=>f.imagem_url)].filter(Boolean))].slice(0,3) as string[];return <article className="mp37-card" key={a.id}><div className="mp37-coverstrip">{[0,1,2].map(n=>images[n]?<img key={n} src={images[n]} alt="" loading="lazy"/>:<span key={n}>—</span>)}</div><div className="mp37-row"><div className="mp37-arrows"><button aria-label={t.up} title={t.up} disabled={disabled||!!editando||i===0} onClick={()=>void run(()=>mover(a.id,'up'))}><ArrowUp size={15}/></button><button aria-label={t.down} title={t.down} disabled={disabled||!!editando||i===albuns.length-1} onClick={()=>void run(()=>mover(a.id,'down'))}><ArrowDown size={15}/></button></div><div className="mp37-grow"><strong>{a.titulo}</strong><div><small>{contagemFotos[a.id]||0} · {t.photos} · {a.formato_exibicao==='grade'?t.grid:t.carousel}</small></div></div><button role="switch" aria-checked={!!a.ativo} aria-label={a.ativo?t.active:t.hidden} title={a.ativo?t.active:t.hidden} className="mp37-switch" disabled={disabled||!!editando} onClick={()=>void run(()=>toggleAtivo(a))}><span/></button><button className="mp37-icon" title={t.edit} aria-label={t.edit} disabled={disabled||!!editando} onClick={()=>abrirEditar(a)}><Pencil size={16}/></button><button className="mp37-icon mp37-danger" title={t.remove} aria-label={t.remove} disabled={disabled||!!editando} onClick={()=>void run(()=>excluirAlbum(a))}><Trash2 size={16}/></button></div><div className="mp37-row" style={{marginTop:12}}><Link className="mp37-btn" href={`/painel/perfil/albuns/${a.id}`}>{t.manage} →</Link><button disabled={disabled||!!editando} onClick={()=>abrirUploadCapa(a.id)}>{enviandoCapaId===a.id?t.uploading:t.uploadCover}</button><input ref={el=>{capaFileRefs.current[a.id]=el}} type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{void run(async()=>{try{await uploadCapa(a.id,e)}finally{setEnviandoCapaId('')}})}} hidden/></div></article>})}
    </div><Preview37 perfil={perfilPreview} albuns={previewAlbums} fotos={fotosPreview} t={t}/></div>
  </div></div></main></div>
}
