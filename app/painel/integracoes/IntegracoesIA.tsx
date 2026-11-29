'use client'
// Etapa 3D: conexoes de IA da conta. Usa SOMENTE mcp_grants_list e mcp_grant_revoke (identidade por auth.uid() dentro do banco).
// Nao le tabelas mcp, nao usa service_role, nao reimplementa regra de plano (o banco informa o status).
import { useCallback, useEffect, useState } from 'react'
import { useIdiomaGlobal } from '@/app/components/IdiomaProviderGlobal'
import { textoIA, type ChaveIA } from '../../lib/i18n-global/ia-44-1'
import { supabase } from '../../lib/supabase'
import { ESCOPOS, listarConexoes, revogarConexao, type ConsentDeps, type Conexao } from '../../lib/oauthConsent'

const MCP_URL = 'https://mcp.minipage.pro/mcp'

const deps: ConsentDeps = {
  temSessao: async () => {
    const { data, error } = await supabase.auth.getUser()
    return !error && !!data.user
  },
  rpc: async (fn, args) => {
    const { data, error } = await supabase.rpc(fn, args)
    return { data, error }
  },
}

const STATUS: Record<Conexao['status'], { texto: ChaveIA; cor: string }> = {
  active: { texto: 'active', cor: '#C9FA45' },
  suspended_beta: { texto: 'beta', cor: '#FCD34D' },
  suspended_plan: { texto: 'plan', cor: '#FCD34D' },
  desconhecido: { texto: 'unknown', cor: '#B8B4C2' },
}

export default function IntegracoesIA() {
  const { idioma } = useIdiomaGlobal()
  const t = (k: ChaveIA) => textoIA(idioma, k)
  const fmtData = (iso: string) => new Date(iso).toLocaleDateString(idioma)
  const [guiaAberto, setGuiaAberto] = useState(false)
  const [copia, setCopia] = useState<ChaveIA | ''>('')
  const [carregando, setCarregando] = useState(true)
  const [conexoes, setConexoes] = useState<Conexao[]>([])
  const [erro, setErro] = useState<ChaveIA | ''>('')
  const [aviso, setAviso] = useState<ChaveIA | ''>('')
  const [confirmando, setConfirmando] = useState<string | null>(null)
  const [revogando, setRevogando] = useState<string | null>(null)

  const carregar = useCallback(async () => {
    const { data, error } = await supabase.auth.getUser()
    if (error || !data.user) {
      window.location.assign('/login')
      return
    }
    const r = await listarConexoes(deps).catch(() => null)
    if (!r) { setErro('loadError'); setCarregando(false); return }
    if (r.tipo === 'login') {
      window.location.assign('/login')
      return
    }
    if (r.tipo === 'erro') setErro('loadError')
    else {
      setConexoes(r.conexoes)
      setErro('')
    }
    setCarregando(false)
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  async function copiarEndereco() {
    try {
      await navigator.clipboard.writeText(MCP_URL)
      setCopia('copied')
    } catch {
      setCopia('copyFailed')
    }
  }

  async function revogar(id: string) {
    if (revogando) return
    setRevogando(id)
    setAviso('')
    const r = await revogarConexao(id, deps).catch(() => 'erro' as const)
    setRevogando(null)
    setConfirmando(null)
    if (r === 'login') {
      window.location.assign('/login')
      return
    }
    if (r === 'erro') {
      setErro('revokeError')
      return
    }
    setErro('')
    setAviso(r === 'ok' ? 'revoked' : 'already')
    await carregar()
  }

  return <section id="ia" className="stack" style={{scrollMarginTop: 90}} aria-labelledby="mp44-ia-title">
    <h2 id="mp44-ia-title">{t('title')}</h2>
    <div className="crd stack">
      <h3>{t('connectTitle')}</h3>
      <p className="muted">{t('connectIntro')}</p>
      <button type="button" className={guiaAberto ? 'btn btn-s' : 'btn btn-p'} aria-expanded={guiaAberto} aria-controls="mp44-mcp-guide" onClick={()=>{setGuiaAberto(v=>!v);setCopia('')}}>{t(guiaAberto?'closeGuide':'connect')}</button>
      <div id="mp44-mcp-guide" hidden={!guiaAberto}>
        {guiaAberto && <div className="stack" style={{borderTop:'1px solid #302D38',paddingTop:14,minWidth:0}}>
          <p className="muted">{t('eligibility')}</p>
          <label className="lbl" htmlFor="mp44-mcp-url">{t('endpoint')}</label>
          <input id="mp44-mcp-url" className="inp mono" type="text" value={MCP_URL} readOnly spellCheck={false} onFocus={e=>e.currentTarget.select()} style={{minWidth:0,width:'100%',boxSizing:'border-box'}}/>
          <button type="button" className="btn btn-s" onClick={()=>void copiarEndereco()}>{t('copyUrl')}</button>
          {copia && <p role="status" className={copia==='copied'?'status':'muted'}>{t(copia)}</p>}
          <div className="stack" style={{borderTop:'1px solid #302D38',paddingTop:12}}>
            <h3>ChatGPT</h3><p className="muted">{t('chatgptHelp')}</p>
            <a className="btn btn-s" href="https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt" target="_blank" rel="noopener noreferrer">{t('docs')} · ChatGPT</a>
          </div>
          <div className="stack" style={{borderTop:'1px solid #302D38',paddingTop:12}}>
            <h3>Claude</h3><p className="muted">{t('claudeHelp')}</p>
            <a className="btn btn-s" href="https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp" target="_blank" rel="noopener noreferrer">{t('docs')} · Claude</a>
          </div>
          <p className="muted">{t('authorize')}</p>
          <div className="stack" style={{borderTop:'1px solid #302D38',paddingTop:12}}><h3>{t('sample')}</h3><p className="muted">{t('samplePrompt')}</p></div>
        </div>}
      </div>
    </div>
    <div className="crd stack">
      <h3>{t('apps')}</h3>
      <p className="muted">{t('description')}</p>
      <button type="button" className="btn btn-s" disabled={carregando||revogando!==null} onClick={()=>{setCarregando(true);void carregar()}}>{t('refresh')}</button>
      {aviso && <p role="status" className="status">{t(aviso)}</p>}
      {erro && <div className="stack"><p role="alert" className="error">{t(erro)}</p>{erro === 'loadError' && <button type="button" className="btn btn-s" onClick={()=>{setCarregando(true);void carregar()}}>{t('retry')}</button>}</div>}
      {carregando ? <p role="status" className="muted">{t('loading')}</p> : conexoes.length === 0 ? (!erro && <div style={{borderTop:'1px solid #302D38',paddingTop:12}}><p>{t('empty')}</p><p className="muted">{t('emptyHelp')}</p></div>) : conexoes.map(c => {
        const status = STATUS[c.status] || STATUS.desconhecido
        return <article key={c.id} className="stack" style={{borderTop:'1px solid #302D38',paddingTop:14,minWidth:0}}>
          <div className="line"><div className="rowtitle"><h3>{c.cliente}</h3><p style={{color:status.cor,fontSize:12}}>{t(status.texto)}</p></div>
            {confirmando === c.id ? <div className="actions"><button type="button" className="btn btn-d" disabled={revogando!==null} onClick={()=>void revogar(c.id)}>{t(revogando===c.id?'revoking':'confirm')}</button><button type="button" className="btn btn-s" disabled={revogando!==null} onClick={()=>setConfirmando(null)}>{t('cancel')}</button></div> : <button type="button" className="btn btn-s" disabled={revogando!==null} onClick={()=>{setConfirmando(c.id);setAviso('')}}>{t('revoke')}</button>}
          </div>
          <details><summary>{t('permissions')}</summary>
            {c.escopos.length>0 && <div className="stack"><p className="muted">{t('scopeNote')}</p><ul lang="pt-BR" style={{paddingInlineStart:20,margin:0}}>{c.escopos.map(e=><li key={e} className="muted"><strong>{ESCOPOS[e].titulo}.</strong> {ESCOPOS[e].texto}</li>)}</ul></div>}
            <div className="stack muted" style={{marginTop:10}}>{c.criadaEm&&<p>{t('connected')}: {fmtData(c.criadaEm)}</p>}<p>{c.ultimoUso?`${t('lastUse')}: ${fmtData(c.ultimoUso)}`:t('unused')}</p><p>{t('count')}: {c.consultas7d.toLocaleString(idioma)}</p></div>
          </details>
        </article>
      })}
    </div>
  </section>
}
