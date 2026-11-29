'use client'
import '../midia-38.css'
import { midia38 } from '@/app/lib/i18n-global/midia-38'
import { useIdiomaGlobal } from '@/app/components/IdiomaProviderGlobal'
import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase'
import Link from 'next/link'
import { ArrowLeft, ArrowUp, ArrowDown } from 'lucide-react'
import PainelSidebar from '@/app/components/PainelSidebar'
import VerMiniPageButton from '@/app/components/VerMiniPageButton'
import { permiteSpotify } from '../../../lib/planos'

const G='#C9FA45'


export default function ListaSpotify() {
  const {idioma}=useIdiomaGlobal()
  const t=(v:string)=>midia38(idioma,v)
  const [userId, setUserId] = useState('')
  const [secoes, setSecoes] = useState<any[]>([])
  const [contagemItens, setContagemItens] = useState<Record<string, number>>({})
  const [carregando, setCarregando] = useState(true)
  const [msg, setMsg] = useState('')
  const [editando, setEditando] = useState<any>(null)
  const [tituloForm, setTituloForm] = useState('')
  const [subtituloForm, setSubtituloForm] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [importando, setImportando] = useState(false)

  useEffect(() => { load() }, [])

  async function load() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { window.location.href = '/login'; return }
    setUserId(user.id)
    const { data: secs } = await supabase.from('pagina_spotify_secoes').select('*').eq('user_id', user.id).order('ordem')
    const listaSecoes = secs || []
    setSecoes(listaSecoes)

    if (listaSecoes.length > 0) {
      const { data: todosItens } = await supabase.from('pagina_spotify_itens').select('secao_id').eq('user_id', user.id)
      const contagem: Record<string, number> = {}
      ;(todosItens || []).forEach((it: any) => { if (it.secao_id) contagem[it.secao_id] = (contagem[it.secao_id] || 0) + 1 })
      setContagemItens(contagem)
    }
    setCarregando(false)
  }

  async function validarSessao() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { window.location.href = '/login'; return false }
    if (user.id !== userId) { setMsg(t("A sessão mudou. Recarregue a página antes de salvar.")); return false }
    return true
  }

  // CTA de importacao: aproveita a secao atual e abre o gerenciador real de links Spotify.
  // Sem secao, abre formulario local; cancelar nao grava nada.
  // Nao solicita OAuth Spotify: a inclusao disponivel hoje e feita por link.
  async function importarSpotify() {
    if (importando) return
    setImportando(true)
    setMsg('')
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser()
      if (authError || !user || user.id !== userId) {
        setMsg(t("Sua sessão mudou. Entre novamente antes de importar conteúdo."))
        return
      }
      const { data: perfil, error: erroPlano } = await supabase.from('perfis')
        .select('plano_tipo').eq('user_id', user.id).maybeSingle()
      if (erroPlano || !perfil) { setMsg(t("Não foi possível verificar seu plano.")); return }
      if (!permiteSpotify(perfil.plano_tipo)) {
        setMsg(t("O player Spotify requer um plano compatível. No Free, adicione o link na seção Links."))
        return
      }
      // Busca no banco para evitar criar secao duplicada se o painel estiver desatualizado.
      const { data: existentes, error: erroConsulta } = await supabase.from('pagina_spotify_secoes')
        .select('id').eq('user_id', user.id).order('ordem').limit(1)
      if (erroConsulta) { setMsg(t("Não foi possível consultar suas seções Spotify.")); return }
      const id = existentes?.[0]?.id
      if (!id) {
        setEditando({ novo: true, importar: true })
        setTituloForm('Spotify')
        setSubtituloForm('')
        setMsg(t("Confirme a criação da seção para adicionar seus conteúdos."))
        return
      }
      window.location.assign('/painel/perfil/spotify/' + encodeURIComponent(String(id)))
    } catch {
      setMsg(t("Não foi possível abrir a importação. Tente novamente."))
    } finally {
      setImportando(false)
    }
  }

  function abrirNovo() {
    setEditando({ novo: true })
    setTituloForm('')
    setSubtituloForm('')
  }
  function abrirEditar(sec: any) {
    setEditando(sec)
    setTituloForm(sec.titulo || '')
    setSubtituloForm(sec.subtitulo || '')
  }
  function fecharForm() {
    setEditando(null)
    setTituloForm('')
    setSubtituloForm('')
  }

  async function salvarSecao() {
    if (!(await validarSessao())) return
    if (!tituloForm.trim()) { setMsg(t("Dê um título para a seção.")); return }
    setSalvando(true)
    if (editando.novo) {
      const payload = { user_id: userId, titulo: tituloForm.trim(), subtitulo: subtituloForm.trim() || null, ativo: true, ordem: secoes.length }
      const { data, error } = await supabase.from('pagina_spotify_secoes').insert(payload).select().single()
      if (error) { setMsg(t("Erro ao criar seção: ") + error.message) }
      else { setSecoes(prev => [...prev, data]); setMsg(t("Seção criada!")); if(editando.importar && data?.id) { window.location.assign('/painel/perfil/spotify/' + encodeURIComponent(String(data.id))); return } fecharForm() }
    } else {
      const payload = { titulo: tituloForm.trim(), subtitulo: subtituloForm.trim() || null }
      const { error } = await supabase.from('pagina_spotify_secoes').update(payload).eq('id', editando.id).eq('user_id', userId)
      if (error) { setMsg(t("Erro ao salvar: ") + error.message) }
      else { setSecoes(prev => prev.map(s => s.id === editando.id ? { ...s, ...payload } : s)); setMsg(t("Seção salva!")); fecharForm() }
    }
    setSalvando(false)
    setTimeout(() => setMsg(''), 3000)
  }

  async function toggleAtivo(sec: any) {
    if (!(await validarSessao())) return
    const { error } = await supabase.from('pagina_spotify_secoes').update({ ativo: !sec.ativo }).eq('id', sec.id).eq('user_id', userId)
    if (error) { setMsg(t("Erro: ") + error.message); return }
    setSecoes(prev => prev.map(s => s.id === sec.id ? { ...s, ativo: !s.ativo } : s))
  }

  async function excluirSecao(sec: any) {
    if (!(await validarSessao())) return
    // Itens da secao sao excluidos em cascade pelo banco (on delete cascade), mesmo
    // padrao ja usado em Cards/Albuns/Destaques.
    if (!window.confirm(`${t("Excluir a seção")} "${sec.titulo}"? ${t("Todos os conteúdos desta seção também serão excluídos.")}`)) return
    const { error } = await supabase.from('pagina_spotify_secoes').delete().eq('id', sec.id).eq('user_id', userId)
    if (error) { setMsg(t("Erro ao excluir: ") + error.message); return }
    setSecoes(prev => prev.filter(s => s.id !== sec.id))
  }

  async function mover(id: string, direcao: 'up' | 'down') {
    if(!(await validarSessao()))return
    const idx = secoes.findIndex(s => s.id === id)
    if (idx < 0) return
    const novoIdx = direcao === 'up' ? idx - 1 : idx + 1
    if (novoIdx < 0 || novoIdx >= secoes.length) return
    const copia = [...secoes]
    ;[copia[idx], copia[novoIdx]] = [copia[novoIdx], copia[idx]]
    const comOrdem = copia.map((item, i) => ({ ...item, ordem: i }))
    setSecoes(comOrdem)
    for (const item of comOrdem) {
      const {error}=await supabase.from('pagina_spotify_secoes').update({ ordem: item.ordem }).eq('id', item.id).eq('user_id', userId)
        if(error){setMsg(t('Erro ao reordenar. Recarregando...'));await load();return}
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

          <Link href="/painel/perfil" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: '#BDB7C6', textDecoration: 'none', marginBottom: '18px' }}><ArrowLeft size={15} /> {t("Voltar para Configurações")}</Link>

          <p style={{ fontSize: '32px', fontWeight: 800, color: '#FFFFFF', letterSpacing: '-0.02em', marginBottom: '8px' }}>Spotify</p>
          

          <section className="crd" style={{padding:'18px',marginBottom:'22px',display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:14}}>
            <div style={{flex:'1 1 240px',minWidth:0}}>
              
              <p style={{fontSize:13,color:'#BDB7C6',lineHeight:1.6}}>{t("Adicione músicas, álbuns, playlists e podcasts usando o link do Spotify. Não é necessário conectar sua conta.")}</p>
            </div>
            <button type="button" onClick={()=>void importarSpotify()} disabled={importando} style={{background:G,color:'#0B0A10',border:0,borderRadius:10,padding:'12px 18px',fontWeight:800,fontSize:13,cursor:importando?'wait':'pointer',opacity:importando?.65:1,fontFamily:'inherit',flexShrink:0}}>{importando?t("Abrindo…"):t("Importar Spotify")}</button>
          </section>

          {editando && (
            <div className="crd" style={{ padding: '18px', marginBottom: '20px' }}>
              <p style={{ fontSize: '14px', fontWeight: 700, color: '#FFFFFF', marginBottom: '14px' }}>{editando.novo ? t("Nova seção") : t("Editar seção")}</p>
              <div className="fg2" style={{ marginBottom: '14px' }}>
                <div><label className="lbl">{t("Título *")}</label><input className="inp" autoFocus value={tituloForm} onChange={e => setTituloForm(e.target.value)} placeholder={t("Ex: Ouça agora")} /></div>
                <div><label className="lbl">{t("Subtítulo (opcional)")}</label><input className="inp" value={subtituloForm} onChange={e => setSubtituloForm(e.target.value)} placeholder={t("Ex: Meus lançamentos")} /></div>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button type="button" onClick={fecharForm} style={{ background: '#24212B', border: '1px solid #302D38', color: '#BDB7C6', borderRadius: '8px', padding: '9px 16px', fontSize: '12px', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>{t("Voltar")}</button>
                <button type="button" onClick={salvarSecao} disabled={salvando} style={{ background: G, color: '#0B0A10', border: '1px solid rgba(255,255,255,.12)', borderRadius: '8px', padding: '9px 18px', fontSize: '12px', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', opacity: salvando ? .7 : 1 }}>{salvando ? t("Salvando...") : t("Salvar seção")}</button>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
            <p style={{ fontSize: '15px', fontWeight: 700, color: '#FFFFFF' }}>{t("Suas seções")}</p>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <VerMiniPageButton />
              <button type="button" onClick={abrirNovo} style={{ background: G, color: '#0B0A10', border: '1px solid rgba(255,255,255,.12)', borderRadius: '10px', padding: '10px 18px', fontSize: '13px', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>{t("+ Nova seção")}</button>
            </div>
          </div>

          {secoes.length === 0 && <p style={{ fontSize: '13px', color: '#BDB7C6', padding: '12px 0' }}>{t("Nenhuma seção cadastrada.")}</p>}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {secoes.map((sec, i) => {
              const qtdItens = contagemItens[sec.id] || 0
              return (
                <div key={sec.id} className="crd mp38-section" style={{ padding: '16px', display: 'flex', gap: '12px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flexShrink: 0, paddingTop: '2px' }}>
                    <button type="button" onClick={() => mover(sec.id, 'up')} disabled={i === 0} style={{ width: '28px', height: '28px', borderRadius: '8px', background: '#24212B', border: '1px solid #302D38', color: i === 0 ? '#4A3F4E' : '#BDB7C6', cursor: i === 0 ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ArrowUp size={14} /></button>
                    <button type="button" onClick={() => mover(sec.id, 'down')} disabled={i === secoes.length - 1} style={{ width: '28px', height: '28px', borderRadius: '8px', background: '#24212B', border: '1px solid #302D38', color: i === secoes.length - 1 ? '#4A3F4E' : '#BDB7C6', cursor: i === secoes.length - 1 ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ArrowDown size={14} /></button>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: '15px', fontWeight: 700, color: '#FFFFFF', marginBottom: '2px' }}>{sec.titulo}</p>
                    {sec.subtitulo && <p style={{ fontSize: '12px', color: '#BDB7C6', marginBottom: '6px' }}>{sec.subtitulo}</p>}
                    <p style={{fontSize:12,color:'#AAA6B3',marginBottom:10}}>{qtdItens} {t('Conteúdos')}</p>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <Link href={`/painel/perfil/spotify/${sec.id}`} style={{ background: '#24212B', color: '#FFFFFF', borderRadius: '8px', padding: '8px 14px', fontSize: '12px', fontWeight: 700, textDecoration: 'none', fontFamily: 'inherit' }}>{t("Gerenciar conteúdos")}</Link>
                      <button type="button" onClick={() => abrirEditar(sec)} style={{ background: '#24212B', border: '1px solid #302D38', color: '#BDB7C6', borderRadius: '8px', padding: '8px 14px', fontSize: '12px', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>{t("Editar")}</button>
                      <button type="button" role="switch" aria-label={t("Ativo")} aria-checked={!!sec.ativo} onClick={() => toggleAtivo(sec)} style={{ background: sec.ativo ? 'rgba(34,197,94,.14)' : '#302D38', border: '1px solid ' + (sec.ativo ? 'rgba(34,197,94,.25)' : '#302D38'), borderRadius: 8, padding: '8px 14px', fontSize: 12, fontWeight: 700, color: sec.ativo ? '#22C55E' : '#BDB7C6', cursor: 'pointer', fontFamily: 'inherit' }}>{sec.ativo ? t("Ativo") : t("Oculto")}</button>
                      <button type="button" onClick={() => excluirSecao(sec)} style={{ background: 'rgba(239,68,68,.10)', border: '1px solid rgba(239,68,68,.25)', color: '#EF4444', borderRadius: '8px', padding: '8px 14px', fontSize: '12px', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>{t("Excluir")}</button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

        </div></div>
      </div>
    </div>
  )
}
