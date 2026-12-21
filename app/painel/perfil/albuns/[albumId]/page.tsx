'use client'
import { otimizarImagemNova } from '@/app/lib/b135-media-upload'
import { useEffect, useRef, useState } from 'react'
import { useParams } from 'next/navigation'
import { supabase } from '../../../../lib/supabase'
import Link from 'next/link'
import { ArrowLeft, ArrowUp, ArrowDown, UploadCloud, Trash2, Pencil } from 'lucide-react'
import PainelSidebar from '@/app/components/PainelSidebar'
import VerMiniPageButton from '@/app/components/VerMiniPageButton'



import {useIdiomaGlobal} from '@/app/components/IdiomaProviderGlobal'
import {albuns37} from '@/app/lib/i18n-global/albuns-37'
import {Preview37} from '../Preview37'
import '../albuns-37.css'
export default function GerenciarAlbum() {
  const {idioma}=useIdiomaGlobal();const t=albuns37[idioma]
  const [mode,setMode]=useState<'edit'|'preview'>('edit')
  const [perfilPreview,setPerfilPreview]=useState<any>(null)
  const [busy,setBusy]=useState(false)
  const actionLock=useRef(false)
  const original=useRef<any>(null)
  async function run(fn:()=>Promise<unknown>){if(actionLock.current)return;actionLock.current=true;setBusy(true);try{await fn()}catch{setMsg(t.error)}finally{actionLock.current=false;setBusy(false)}}
  const params = useParams()
  const albumId = params?.albumId as string
  const [userId, setUserId] = useState('')
  const [album, setAlbum] = useState<any>(null)
  const [fotos, setFotos] = useState<any[]>([])
  const [carregando, setCarregando] = useState(true)
  const [msg, setMsg] = useState('')
  const [editandoId, setEditandoId] = useState<string | null>(null)
  const [uploadingId, setUploadingId] = useState('')
  const imgRef = useRef<HTMLInputElement>(null)

  useEffect(() => { load() }, [])

  async function load() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { window.location.href = '/login'; return }
    setUserId(user.id)
    const {data:perfil}=await supabase.from('perfis').select('*').eq('user_id',user.id).maybeSingle();setPerfilPreview(perfil||null)
    const [{ data: alb }, { data: fts }] = await Promise.all([
      supabase.from('pagina_albuns').select('*').eq('id', albumId).eq('user_id', user.id).maybeSingle(),
      supabase.from('pagina_album_fotos').select('*').eq('album_id', albumId).eq('user_id', user.id).order('ordem'),
    ])
    if (!alb) { window.location.href = '/painel/perfil/albuns'; return }
    setAlbum(alb)
    setFotos(fts || [])
    setCarregando(false)
  }

  async function validarSessao() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { window.location.href = '/login'; return false }
    if (user.id !== userId) { setMsg(t.session); return false }
    return true
  }


  function novaFoto() {
    original.current=null
    const novoId = 'novo-' + Date.now()
    setFotos(prev => [...prev, { id: novoId, album_id: albumId, user_id: userId, imagem_url: '', titulo: '', descricao: '', ativo: true, ordem: Math.max(-1,...prev.map(x=>Number(x.ordem)||0))+1, _novo: true }])
    setEditandoId(novoId)
  }
  function editarFoto(id: string, campo: string, valor: any) {
    setFotos(prev => prev.map(f => f.id === id ? { ...f, [campo]: valor } : f))
  }

  async function salvarFoto(f: any) {
    if (!(await validarSessao())) return
    if (!f.imagem_url) { setMsg(t.needImage); return }
    const payload = { album_id: albumId, user_id: userId, imagem_url: f.imagem_url, titulo: f.titulo?.trim() || null, descricao: f.descricao?.trim() || null, ativo: !!f.ativo, ordem: f.ordem || 0 }
    if (f._novo) {
      const { data, error } = await supabase.from('pagina_album_fotos').insert(payload).select().single()
      if (error) { setMsg(t.error) }
      else { setFotos(prev => prev.map(x => x.id === f.id ? data : x)); setMsg(t.saved); setEditandoId(null) }
    } else {
      const { error } = await supabase.from('pagina_album_fotos').update(payload).eq('id', f.id).eq('user_id', userId)
      if (error) { setMsg(t.error) }
      else { setMsg(t.saved); setEditandoId(null) }
    }
    setTimeout(() => setMsg(''), 3000)
  }

  function voltarFoto(id: string) {
    if (id.startsWith('novo-')) setFotos(prev => prev.filter(f => f.id !== id))
    else if(original.current?.id===id) setFotos(prev=>prev.map(f=>f.id===id?original.current:f))
    original.current=null;setEditandoId(null)
  }

  async function excluirFoto(id: string) {
    if (!(await validarSessao())) return
    if (!id.startsWith('novo-')) {
      if (!window.confirm(t.deletePhoto)) return
      const { error } = await supabase.from('pagina_album_fotos').delete().eq('id', id).eq('user_id', userId)
      if (error) { setMsg(t.error); return }
    }
    setFotos(prev => prev.filter(f => f.id !== id))
    if (editandoId === id) setEditandoId(null)
  }

  async function toggleAtivo(f: any) {
    if (!(await validarSessao())) return
    const { error } = await supabase.from('pagina_album_fotos').update({ ativo: !f.ativo }).eq('id', f.id).eq('user_id', userId)
    if (error) { setMsg(t.error); return }
    setFotos(prev => prev.map(x => x.id === f.id ? { ...x, ativo: !x.ativo } : x))
  }

  async function mover(id: string, direcao: 'up' | 'down') {
    if (!(await validarSessao())) return
    const idx = fotos.findIndex(f => f.id === id)
    if (idx < 0) return
    const novoIdx = direcao === 'up' ? idx - 1 : idx + 1
    if (novoIdx < 0 || novoIdx >= fotos.length) return
    const copia = [...fotos]
    ;[copia[idx], copia[novoIdx]] = [copia[novoIdx], copia[idx]]
    const comOrdem = copia.map((item, i) => ({ ...item, ordem: i }))
    setFotos(comOrdem)
    for (const item of comOrdem) {
      if (!item.id.startsWith('novo-')) {
        const {error}=await supabase.from('pagina_album_fotos').update({ ordem: item.ordem }).eq('id', item.id).eq('user_id', userId);if(error){setMsg(t.error);await load();return}
      }
    }
  }

  const uploadTarget=useRef('')
  function abrirUpload(id: string) { uploadTarget.current=id; imgRef.current?.click() }

  // Mesmo padrao ja aprovado em Destaques: se a foto ainda for um rascunho novo (_novo),
  // salva um registro tecnico no banco pra obter um ID real (necessario pra manter tudo
  // organizado), MAS preserva editandoId sincronizado com o novo ID e nunca mostra mensagem
  // de conclusao - so "Imagem enviada", igual ja resolvido no bug de Destaques/Catalogo.
  async function salvarRascunhoSeNecessario(idTemporario: string, imagemUrl: string): Promise<string | null> {
    const fotoAtual = fotos.find(x => x.id === idTemporario)
    if (!fotoAtual || !fotoAtual._novo) return null
    const payload = { album_id: albumId, user_id: userId, imagem_url: imagemUrl, titulo: null, descricao: null, ativo: fotoAtual.ativo, ordem: fotoAtual.ordem || 0 }
    const { data, error } = await supabase.from('pagina_album_fotos').insert(payload).select().single()
    if (error) { setMsg(t.error); return null }
    original.current=data
    setFotos(prev => prev.map(x => x.id === idTemporario ? { ...data, ...x, id:data.id, imagem_url:imagemUrl, _novo: false } : x))
    // Sincroniza editandoId pro novo ID real, se ainda apontava pro ID temporario - sem
    // isso o card pareceria fechar sozinho (mesmo bug ja corrigido em Destaques/Catalogo).
    setEditandoId(atual => atual === idTemporario ? (data.id as string) : atual)
    setMsg(t.imageReady)
    setTimeout(() => setMsg(''), 4000)
    return data.id as string
  }

  async function uploadImagem(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; const id = uploadTarget.current; e.target.value=''
    if (!file || !id) return
    if (!(await validarSessao())) return
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
    if (!allowedTypes.includes(file.type)) { setMsg(t.fileType); return }
    if (file.size > 5 * 1024 * 1024) { setMsg(t.fileSize); return }
    setUploadingId(id)
    const arquivo = await otimizarImagemNova(file, 'album')
    const ext = arquivo.name.split('.').pop()?.toLowerCase() || 'png'
    const path = `album-fotos/${userId}-${Date.now()}.${ext}`
    const { error: uploadError } = await supabase.storage.from('fotos').upload(path, arquivo, { upsert: true, contentType: arquivo.type, cacheControl: '3600' })
    if (uploadError) { setMsg(t.error); setUploadingId(''); if (imgRef.current) imgRef.current.value = ''; return }
    const { data } = supabase.storage.from('fotos').getPublicUrl(path)
    editarFoto(id, 'imagem_url', data.publicUrl)
    if (id.startsWith('novo-')) {
      await salvarRascunhoSeNecessario(id, data.publicUrl)
    } else {
      setMsg(t.imageReady)
      setTimeout(() => setMsg(''), 3500)
    }
    setUploadingId('')
    if (imgRef.current) imgRef.current.value = ''
  }

  if(carregando)return <div className="mp37" style={{padding:24}}>{t.loading}</div>
  const f=fotos.find(x=>x.id===editandoId)
  const disabled=busy||!!uploadingId
  return <div style={{display:'flex',minHeight:'100vh',background:'#0B0A10',width:'100%'}}><PainelSidebar tituloMobile={album?.titulo||t.album}/><main className="psb-main"><div className="mp37"><div className="mp37-body">
  <Link href="/painel/perfil/albuns" className="mp37-back"><ArrowLeft size={15}/>{t.albums}</Link>
  <header className="mp37-header"><h1>{album?.titulo||t.album}</h1><div className="mp37-row"><VerMiniPageButton/><button className="mp37-primary" disabled={disabled||!!f} onClick={novaFoto}>+ {t.newPhoto}</button></div></header>
  {msg&&<div role="status" className="mp37-msg">{msg}</div>}
  <div className="mp37-tabs"><button aria-pressed={mode==='edit'} onClick={()=>setMode('edit')}>{t.edit}</button><button aria-pressed={mode==='preview'} onClick={()=>setMode('preview')}>{t.preview}</button></div>
  <div className="mp37-grid" data-mode={mode}><div className="mp37-stack">
  <div className="mp37-card mp37-row"><div className="mp37-grow"><strong>{t.photos} · {fotos.filter(x=>!x._novo).length}</strong><div><small>{album?.formato_exibicao==='grade'?t.grid:t.carousel} · {album?.proporcao||'1:1'}</small></div></div><Link className="mp37-btn" href={`/painel/perfil/albuns?editar=${encodeURIComponent(albumId)}`}>{t.settings}</Link><Link className="mp37-btn" href={`/painel/perfil/importar-instagram?fotos=1&album=${encodeURIComponent(albumId)}`}>{t.import}</Link></div>
  {f&&<section className="mp37-card mp37-stack mp37-photo-edit"><div className="mp37-row"><strong className="mp37-grow">{f._novo?t.newPhoto:t.editPhoto}</strong><button disabled={disabled} onClick={()=>voltarFoto(f.id)}>{t.close}</button></div>{f.imagem_url&&<img src={f.imagem_url} alt={f.titulo||''}/>}<button disabled={disabled} onClick={()=>abrirUpload(f.id)}><UploadCloud size={16}/>{uploadingId===f.id?t.uploading:f.imagem_url?t.replace:t.upload}</button><small>JPG · PNG · WebP · 5 MB</small><details><summary>{t.options}</summary><div className="mp37-stack"><label>{t.optionalTitle}<input value={f.titulo||''} disabled={disabled} onChange={e=>editarFoto(f.id,'titulo',e.target.value)}/></label><label>{t.caption}<textarea value={f.descricao||''} disabled={disabled} onChange={e=>editarFoto(f.id,'descricao',e.target.value)} rows={2}/></label></div></details><div className="mp37-row"><button className="mp37-switch" role="switch" aria-checked={!!f.ativo} aria-label={f.ativo?t.active:t.hidden} disabled={disabled} onClick={()=>editarFoto(f.id,'ativo',!f.ativo)}><span/></button><small className="mp37-grow">{f.ativo?t.active:t.hidden}</small><button disabled={disabled} onClick={()=>voltarFoto(f.id)}>{t.cancel}</button><button className="mp37-primary" disabled={disabled||!f.imagem_url} onClick={()=>void run(()=>salvarFoto(f))}>{busy?t.saving:t.save}</button></div></section>}
  {!fotos.length&&<div className="mp37-card">{t.emptyPhotos}</div>}
  <div className="mp37-photo-grid">{fotos.map((x,i)=><article className="mp37-card" key={x.id}>{x.imagem_url?<img src={x.imagem_url} alt={x.titulo||''} loading="lazy"/>:<div style={{aspectRatio:'1',background:'#24212b',borderRadius:8}}/>}{x.titulo&&<div className="mp37-grow" style={{marginTop:8}}>{x.titulo}</div>}<div className="mp37-row"><button className="mp37-icon" title={t.up} aria-label={t.up} disabled={disabled||!!f||i===0} onClick={()=>void run(()=>mover(x.id,'up'))}><ArrowUp size={15}/></button><button className="mp37-icon" title={t.down} aria-label={t.down} disabled={disabled||!!f||i===fotos.length-1} onClick={()=>void run(()=>mover(x.id,'down'))}><ArrowDown size={15}/></button><button className="mp37-switch" role="switch" aria-checked={!!x.ativo} aria-label={x.ativo?t.active:t.hidden} title={x.ativo?t.active:t.hidden} disabled={disabled||!!f} onClick={()=>void run(()=>toggleAtivo(x))}><span/></button><button className="mp37-icon" aria-label={t.edit} title={t.edit} disabled={disabled||!!f} onClick={()=>{original.current={...x};setEditandoId(x.id);window.scrollTo({top:0,behavior:'smooth'})}}><Pencil size={15}/></button><button className="mp37-icon mp37-danger" aria-label={t.remove} title={t.remove} disabled={disabled||!!f} onClick={()=>void run(()=>excluirFoto(x.id))}><Trash2 size={15}/></button></div></article>)}</div>
  <input ref={imgRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{void run(async()=>{try{await uploadImagem(e)}finally{setUploadingId('')}})}} hidden/>
  </div><Preview37 perfil={perfilPreview} albuns={album?[album]:[]} fotos={fotos} t={t}/></div></div></div></main></div>
}
