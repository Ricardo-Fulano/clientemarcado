'use client'
import '../../midia-38.css'
import { midia38 } from '@/app/lib/i18n-global/midia-38'
import { useIdiomaGlobal } from '@/app/components/IdiomaProviderGlobal'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { supabase } from '../../../../lib/supabase'
import Link from 'next/link'
import { ArrowLeft, ArrowUp, ArrowDown, Trash2, Pencil } from 'lucide-react'
import PainelSidebar from '@/app/components/PainelSidebar'
import VerMiniPageButton from '@/app/components/VerMiniPageButton'
import { parseSpotifyUrl, SPOTIFY_TIPO_LABEL } from '../../../../lib/spotify'

const G = '#C9FA45'


export default function GerenciarSecaoSpotify() {
  const {idioma}=useIdiomaGlobal()
  const t=(v:string)=>midia38(idioma,v)
  const [visualizar,setVisualizar]=useState(false)
  const params = useParams()
  const secaoId = params?.secaoId as string
  const [userId, setUserId] = useState('')
  const [secao, setSecao] = useState<any>(null)
  const [itens, setItens] = useState<any[]>([])
  const [carregando, setCarregando] = useState(true)
  const [msg, setMsg] = useState('')
  const [editandoId, setEditandoId] = useState<string | null>(null)

  useEffect(() => { load() }, [])

  async function load() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { window.location.href = '/login'; return }
    setUserId(user.id)
    const [{ data: sec }, { data: its }] = await Promise.all([
      supabase.from('pagina_spotify_secoes').select('*').eq('id', secaoId).eq('user_id', user.id).maybeSingle(),
      supabase.from('pagina_spotify_itens').select('*').eq('secao_id', secaoId).eq('user_id', user.id).order('ordem'),
    ])
    if (!sec) { window.location.href = '/painel/perfil/spotify'; return }
    setSecao(sec)
    setItens(its || [])
    setCarregando(false)
  }

  async function validarSessao() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { window.location.href = '/login'; return false }
    if (user.id !== userId) { setMsg(t("A sessão mudou. Recarregue a página antes de salvar.")); return false }
    return true
  }

  function novoItem() {
    const novoId = 'novo-' + Date.now()
    setItens(prev => [...prev, { id: novoId, secao_id: secaoId, user_id: userId, spotify_url: '', ativo: true, ordem: prev.length, _novo: true }])
    setEditandoId(novoId)
  }

  function editarItem(id: string, valor: string) {
    setItens(prev => prev.map(it => it.id === id ? { ...it, spotify_url: valor } : it))
  }

  async function salvarItem(it: any) {
    if (!(await validarSessao())) return
    const parse = parseSpotifyUrl(it.spotify_url)
    if (!parse.valido) { setMsg(t("Este link do Spotify não é compatível.")); return }
    const payload = { secao_id: secaoId, user_id: userId, spotify_url: it.spotify_url.trim(), ativo: !!it.ativo, ordem: it.ordem || 0 }
    if (it._novo) {
      const { data, error } = await supabase.from('pagina_spotify_itens').insert(payload).select().single()
      if (error) { setMsg(t("Erro ao salvar: ") + error.message) }
      else { setItens(prev => prev.map(x => x.id === it.id ? data : x)); setMsg(t("Conteúdo salvo!")); setEditandoId(null) }
    } else {
      const { error } = await supabase.from('pagina_spotify_itens').update(payload).eq('id', it.id).eq('user_id', userId)
      if (error) { setMsg(t("Erro ao salvar: ") + error.message) }
      else { setMsg(t("Conteúdo salvo!")); setEditandoId(null) }
    }
    setTimeout(() => setMsg(''), 3000)
  }

  function voltarItem(id: string) {
    if (id.startsWith('novo-')) setItens(prev => prev.filter(it => it.id !== id))
    else void load()
    setEditandoId(null)
  }

  async function excluirItem(id: string) {
    if (!(await validarSessao())) return
    if (!id.startsWith('novo-')) {
      if (!window.confirm(t("Excluir este conteúdo?"))) return
      const { error } = await supabase.from('pagina_spotify_itens').delete().eq('id', id).eq('user_id', userId)
      if (error) { setMsg(t("Erro ao excluir: ") + error.message); return }
    }
    setItens(prev => prev.filter(it => it.id !== id))
    if (editandoId === id) setEditandoId(null)
  }

  async function toggleAtivo(it: any) {
    if (!(await validarSessao())) return
    const { error } = await supabase.from('pagina_spotify_itens').update({ ativo: !it.ativo }).eq('id', it.id).eq('user_id', userId)
    if (error) { setMsg(t("Erro: ") + error.message); return }
    setItens(prev => prev.map(x => x.id === it.id ? { ...x, ativo: !x.ativo } : x))
  }

  async function mover(id: string, direcao: 'up' | 'down') {
    if(!(await validarSessao()))return
    const idx = itens.findIndex(it => it.id === id)
    if (idx < 0) return
    const novoIdx = direcao === 'up' ? idx - 1 : idx + 1
    if (novoIdx < 0 || novoIdx >= itens.length) return
    const copia = [...itens]
    ;[copia[idx], copia[novoIdx]] = [copia[novoIdx], copia[idx]]
    const comOrdem = copia.map((item, i) => ({ ...item, ordem: i }))
    setItens(comOrdem)
    for (const item of comOrdem) {
      if (!item.id.startsWith('novo-')) {
        const {error}=await supabase.from('pagina_spotify_itens').update({ ordem: item.ordem }).eq('id', item.id).eq('user_id', userId)
        if(error){setMsg(t('Erro ao reordenar. Recarregando...'));await load();return}
      }
    }
  }

  if (carregando) return (<div style={{ minHeight: '100vh', background: '#0B0A10', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'system-ui' }}><p style={{ color: '#BDB7C6', fontSize: '14px' }}>{t("Carregando...")}</p></div>)

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0B0A10', fontFamily: '-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif', overflowX: 'hidden', width: '100%' }}>
      <PainelSidebar tituloMobile="Spotify" />
      <div className="psb-main mp38">
        <div className="pg"><div className="bdy">

          {msg && (
            <div style={{ position: 'fixed', top: '20px', left: '50%', transform: 'translateX(-50%)', background: '#24212B', border: '1px solid #403B48', borderRadius: '10px', padding: '10px 20px', zIndex: 99, color: '#FFFFFF', fontSize: '13px', fontWeight: 700, backdropFilter: 'blur(20px)', maxWidth: '90vw', textAlign: 'center' }}>
              {msg}
            </div>
          )}

          <Link href="/painel/perfil/spotify" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: '#BDB7C6', textDecoration: 'none', marginBottom: '18px' }}><ArrowLeft size={15} /> {t("Voltar para Spotify")}</Link>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '8px' }}>
            <p style={{ fontSize: '32px', fontWeight: 800, color: '#F8F4F7', letterSpacing: '-0.02em' }}>{secao?.titulo || t("Seção")}</p>
            <div style={{ display: 'flex', gap: '10px' }}>
              <VerMiniPageButton />
              <button type="button" onClick={novoItem} style={{ background: G, color: '#0B0A10', border: '1px solid rgba(255,255,255,.12)', borderRadius: '10px', padding: '10px 18px', fontSize: '13px', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>{t("+ Novo conteúdo")}</button>
            </div>
          </div>
          <p style={{ fontSize: '12px', color: '#BDB7C6', marginBottom: '24px' }}>{t("Cole o link de uma música, álbum, playlist, artista ou podcast do Spotify.")}</p>

          {itens.length === 0 && <p style={{ fontSize: '13px', color: '#BDB7C6', padding: '12px 0' }}>{t("Nenhum conteúdo adicionado ainda.")}</p>}

          <div className="mp38-tabs"><button type="button" aria-pressed={!visualizar} onClick={()=>setVisualizar(false)}>{t('Editar')}</button><button type="button" aria-pressed={visualizar} onClick={()=>setVisualizar(true)}>{t('Visualizar')}</button></div><div className={`mp38-columns ${visualizar?'mp38-show-preview':'mp38-show-edit'}`}><div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {itens.map((it, i) => {
              const emEdicao = editandoId === it.id
              const parse = parseSpotifyUrl(it.spotify_url)
              return (
                <div key={it.id} className={emEdicao?"crd mp38-edit":"crd mp38-item"} style={{ padding: emEdicao ? '16px' : '10px 14px', display: 'flex', gap: '12px', alignItems: emEdicao ? 'flex-start' : 'center' }}>
                  <div className="mp38-order" hidden={emEdicao} style={{ display: emEdicao?'none':'flex', flexDirection: 'column', gap: '4px', flexShrink: 0 }}>
                    <button type="button" onClick={() => mover(it.id, 'up')} disabled={i === 0} style={{ width: '24px', height: '24px', borderRadius: '7px', background: '#24212B', border: '1px solid #302D38', color: i === 0 ? '#4A3F4E' : '#BDB7C6', cursor: i === 0 ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ArrowUp size={12} /></button>
                    <button type="button" onClick={() => mover(it.id, 'down')} disabled={i === itens.length - 1} style={{ width: '24px', height: '24px', borderRadius: '7px', background: '#24212B', border: '1px solid #302D38', color: i === itens.length - 1 ? '#4A3F4E' : '#BDB7C6', cursor: i === itens.length - 1 ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ArrowDown size={12} /></button>
                  </div>

                  {!emEdicao ? (
                    <>
                      <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(29,185,84,.12)', border: '1px solid rgba(29,185,84,.25)', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px' }}>🎵</div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ fontSize: '13px', fontWeight: 600, color: '#F8F4F7', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{parse.valido ? `Spotify — ${t(SPOTIFY_TIPO_LABEL[parse.tipo])}` : t("Link inválido")}</p>
                        <p style={{ fontSize: '10px', color: '#AAA6B3', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{it.spotify_url}</p>
                      </div>
                      <button type="button" role="switch" aria-label={t("Ativo")} aria-checked={!!it.ativo} onClick={() => toggleAtivo(it)} style={{ background: it.ativo ? 'rgba(34,197,94,.14)' : '#302D38', border: '1px solid ' + (it.ativo ? 'rgba(34,197,94,.25)' : '#302D38'), borderRadius: 10, padding: '6px 12px', fontSize: 11, fontWeight: 700, color: it.ativo ? '#22C55E' : '#BDB7C6', cursor: 'pointer', fontFamily: 'inherit', flexShrink: 0 }}>{it.ativo ? t("Ativo") : t("Oculto")}</button>
                      <button type="button" onClick={() => setEditandoId(it.id)} title={t("Editar")} aria-label={t("Editar")} style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#24212B', border: '1px solid #302D38', color: '#BDB7C6', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Pencil size={14} /></button>
                      <button type="button" onClick={() => excluirItem(it.id)} title={t("Excluir")} aria-label={t("Excluir")} style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(239,68,68,.10)', border: '1px solid rgba(239,68,68,.25)', color: '#EF4444', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Trash2 size={14} /></button>
                    </>
                  ) : (
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ marginBottom: '8px' }}>
                        <label className="lbl">{t("Cole o link do Spotify")}</label>
                        <input className="inp" autoFocus value={it.spotify_url || ''} onChange={e => editarItem(it.id, e.target.value)} placeholder="https://open.spotify.com/..." />
                        
                      </div>
                      {it.spotify_url?.trim() && (
                        parse.valido ? (
                          <p style={{ fontSize: '11px', color: '#22C55E', fontWeight: 700, marginBottom: '12px' }}>{t("Destino reconhecido: Spotify —")} {t(SPOTIFY_TIPO_LABEL[parse.tipo])}</p>
                        ) : (
                          <p style={{ fontSize: '11px', color: '#EF4444', fontWeight: 700, marginBottom: '12px' }}>{t("Este link do Spotify não é compatível.")}</p>
                        )
                      )}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '8px', flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button type="button" onClick={() => voltarItem(it.id)} style={{ background: '#24212B', border: '1px solid #302D38', color: '#BDB7C6', borderRadius: '8px', padding: '8px 14px', fontSize: '12px', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>{t("Voltar")}</button>
                          <button type="button" onClick={() => excluirItem(it.id)} style={{ background: 'rgba(239,68,68,.10)', border: '1px solid rgba(239,68,68,.25)', color: '#EF4444', borderRadius: '8px', padding: '8px 14px', fontSize: '12px', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>{t("Excluir")}</button>
                          <button type="button" onClick={() => salvarItem(it)} style={{ background: G, color: '#0B0A10', border: '1px solid rgba(255,255,255,.12)', borderRadius: '8px', padding: '8px 16px', fontSize: '12px', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>{t("Salvar")}</button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div><aside className="mp38-preview"><h2>{t('Prévia do Spotify')}</h2><div className="mp38-phone">{itens.filter(it=>it.ativo).map(it=>{const p=parseSpotifyUrl(it.spotify_url);return p.valido?<div className="mp38-spotify-preview" key={it.id}><span>♫</span><div><strong>Spotify — {t(SPOTIFY_TIPO_LABEL[p.tipo])}</strong><small>{it.spotify_url}</small></div></div>:null})}{!itens.some(it=>it.ativo&&parseSpotifyUrl(it.spotify_url).valido)&&<p>{t('Nenhum conteúdo visível.')}</p>}</div><small>{t('Prévia do conteúdo. Salve para publicar.')}</small></aside></div>

        </div></div>
      </div>
    </div>
  )
}
