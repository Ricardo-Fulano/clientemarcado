'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import PainelSidebar from '@/app/components/PainelSidebar'
import { permiteIntegracoesExternas } from '../../lib/planos'
import { CATALOGO_PROVEDORES, nomeDoProvedor, obterProvedorUI, type ProvedorUI } from '../../lib/integracoes/catalogo'
import type { AcaoConexao, ConexaoVisao, EstadoEfetivo, RespostaComToken, RespostaConexao, RespostaLista } from '../../lib/integracoes/conexoesTipos'

import { useIdiomaGlobal } from '@/app/components/IdiomaProviderGlobal'
import { texto44, type Chave44 } from '../../lib/i18n-global/integracoes-44'
const CSS = `
.mp44{min-height:100vh;background:#0B0A10;color:#F8F7FA;font-family:inherit;min-width:0;overflow-wrap:anywhere}
.mp44 *{box-sizing:border-box}
.mp44 .bdy{max-width:1140px;margin:auto;padding:30px 28px 100px;width:100%;min-width:0}
.mp44 h1{font-size:clamp(25px,3vw,34px);font-weight:800;line-height:1.2;margin:0;letter-spacing:-.035em}
.mp44 h2{font-size:17px;font-weight:700;margin:0 0 12px}
.mp44 h3{font-size:15px;font-weight:700;margin:0}
.mp44 p{margin:0;line-height:1.55}
.mp44 .muted{color:#B8B4C2;font-size:13px}
.mp44 .head,.mp44 .line,.mp44 .actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap;min-width:0}
.mp44 .head{justify-content:space-between;margin-bottom:20px}
.mp44 .line{justify-content:space-between}
.mp44 .stack{display:grid;gap:12px;min-width:0}
.mp44 .crd{background:#17151E;border:1px solid #302D38;border-radius:16px;padding:18px;min-width:0}
.mp44 .lbl{display:block;font-size:13px;color:#D1CDD8;margin-bottom:6px}
.mp44 .inp{display:block;width:100%;min-width:0;background:#100F16;border:1px solid #393541;border-radius:10px;padding:12px;color:#F8F7FA;font-size:14px;font-family:inherit;min-height:44px;color-scheme:dark}
.mp44 .mono{font-family:ui-monospace,Consolas,monospace}
.mp44 .btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;max-width:100%;min-height:42px;border:1px solid #393541;border-radius:10px;padding:9px 14px;font-size:13px;font-weight:650;cursor:pointer;font-family:inherit;text-decoration:none;white-space:normal;line-height:1.3;text-align:center;background:#24212B;color:#F8F7FA}
.mp44 .btn-p{background:#C9FA45!important;color:#10130B!important;border-color:#C9FA45!important}
.mp44 .btn-s{background:#24212B!important;color:#F8F7FA!important;border-color:#393541!important}
.mp44 .btn-d{background:#2C1B20!important;color:#FCA5A5!important;border-color:#5A3038!important}
.mp44 .btn[aria-pressed=true]{background:#22291A!important;color:#C9FA45!important;border-color:#536B25!important}
.mp44 .btn:disabled{opacity:.55;cursor:not-allowed}
.mp44 :is(button,a,input,summary):focus-visible{outline:2px solid #C9FA45!important;outline-offset:3px}
.mp44 details>summary{cursor:pointer;color:#F8F7FA;font-size:13px;font-weight:650;padding:5px 0;line-height:1.5}
.mp44 details[open]>summary{margin-bottom:12px}
.mp44 .form{display:grid;gap:12px;border-top:1px solid #302D38;padding-top:16px;margin-top:14px}
.mp44 .status{color:#C9FA45;font-size:12px;font-weight:650}
.mp44 .brands{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.mp44 .brands span{padding:7px 10px;border:1px solid #393541;border-radius:8px;color:#B8B4C2;font-size:12px}
.mp44 .warn{color:#F5CD80;font-size:13px;line-height:1.5}
.mp44 .error{color:#FCA5A5;font-size:13px}
.mp44 .split{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);gap:16px;align-items:start}
.mp44 .rowtitle{flex:1 1 180px;min-width:0;overflow-wrap:anywhere}
@media(max-width:800px){.mp44 .split{grid-template-columns:minmax(0,1fr)}}
@media(max-width:600px){.mp44 .bdy{padding:16px 12px 104px}.mp44 .crd{padding:14px}.mp44 .rowtitle{flex-basis:100%}.mp44 .head{align-items:stretch}.mp44 .actions>*{flex:1 1 110px;min-width:0}.mp44 .head>.btn{width:100%}.mp44 .line{align-items:flex-start}.mp44 .btn{min-height:44px}.mp44 .inp{font-size:16px}}
`

async function copiarTexto(t: string): Promise<boolean> {
  try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(t); return true } } catch { /* tenta o plano B */ }
  try {
    const ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'
    document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); document.body.removeChild(ta); return ok
  } catch { return false }
}
function tokenInformadoValido(t: string): boolean { const v = t.trim(); return v.length >= 16 && v.length <= 256 && /^[\x21-\x7E]+$/.test(v) }

async function chamar(metodo: string, caminho: string, corpo?: unknown): Promise<{ ok: boolean; status: number; dados: any }> {
  const { data: { session } } = await supabase.auth.getSession()
  const token = session?.access_token
  if (!token) { window.location.href = '/login'; return { ok: false, status: 401, dados: null } }
  let res: Response
  try { res = await fetch(caminho, { method: metodo, headers: { Authorization: 'Bearer ' + token, ...(corpo !== undefined ? { 'Content-Type': 'application/json' } : {}) }, body: corpo !== undefined ? JSON.stringify(corpo) : undefined, cache: 'no-store' }) } catch { return {ok:false,status:0,dados:null} }
  let dados: any = null
  try { dados = await res.json() } catch { dados = null }
  if (res.status === 401) window.location.href = '/login'
  return { ok: res.ok, status: res.status, dados }
}
const erros:Record<string,Chave44>={muitas_requisicoes:'rate',limite_tecnico:'limit',configuracao_seguranca:'server',conflito:'conflict',rotacao_recente:'recent',provedor_invalido:'unavailable',apelido_invalido:'invalidLabel',token_invalido:'invalidToken',plano_sem_acesso:'locked'}
const erroAPI=(d:any):Chave44=>typeof d?.codigo==='string'&&Object.prototype.hasOwnProperty.call(erros,d.codigo)?erros[d.codigo]:'error'
const estado: Record<EstadoEfetivo,Chave44> = {teste:'test',ativa:'active',pausada:'paused',suspensa_plano:'suspended',sem_token:'noToken'}
function CaixaCopiavel({rotulo,valor,id}:{rotulo:string;valor:string;id:string}) {
  const {idioma}=useIdiomaGlobal();const t=(k:Chave44)=>texto44(idioma,k)
  const [resultado,setResultado]=useState<boolean|null>(null)
  return <div className="stack"><label className="lbl" htmlFor={id}>{rotulo}</label><div className="actions"><input className="inp mono" id={id} value={valor} readOnly onFocus={e=>e.currentTarget.select()} style={{flex:'1 1 220px'}}/><button className="btn btn-s" onClick={async()=>setResultado(await copiarTexto(valor))}>{t(resultado===true?'copied':'copy')}</button></div>{resultado===false&&<p className="error" role="alert">{t('copyFail')}</p>}</div>
}
function CartaoConexao({c,permitido,ocupado,onAcao,onRotacionar,onRemover}:{c:ConexaoVisao;permitido:boolean;ocupado:boolean;onAcao:(id:string,acao:AcaoConexao,extra?:Record<string,unknown>)=>Promise<boolean>;onRotacionar:(id:string)=>Promise<void>;onRemover:(id:string)=>Promise<void>}){
  const {idioma}=useIdiomaGlobal();const t=(k:Chave44)=>texto44(idioma,k)
  const fmt=(v:string|null|undefined)=>v?new Date(v).toLocaleString(idioma,{dateStyle:'short',timeStyle:'short'}):'—'
  const [confirmar,setConfirmar]=useState<'ativar'|'rotacionar'|'remover'|null>(null)
  const [renomeando,setRenomeando]=useState(false);const [rotulo,setRotulo]=useState(c.label||'')
  async function confirmarAcao(){const a=confirmar;setConfirmar(null);if(a==='ativar')await onAcao(c.id,'ativar');else if(a==='rotacionar')await onRotacionar(c.id);else if(a==='remover')await onRemover(c.id)}
  return <article className="crd stack" data-conexao={c.id} data-provider={c.provider} data-estado={c.efetivo}>
    <div className="line"><div className="rowtitle"><h3>{nomeDoProvedor(c.provider)}{c.label?' · '+c.label:''}</h3><p className="muted" data-ultimo-evento>{c.last_event_at?t('last')+': '+fmt(c.last_event_at):t('noneEvent')}</p></div><span data-status className={c.efetivo==='ativa'?'status':c.efetivo==='teste'?'warn':'muted'}>{t(estado[c.efetivo])}</span></div>
    {c.efetivo==='teste'&&<p className="muted">{t('activateHelp')}</p>}
    {c.dropped_count>0&&<p className="warn" data-descartados>{t('dropped')}: {c.dropped_count}{c.last_dropped_at?' · '+fmt(c.last_dropped_at):''}</p>}
    {c.token.anterior_ate&&<p className="warn">{t('previous')}: {fmt(c.token.anterior_ate)}</p>}
    <div className="actions">
      {permitido&&c.status==='test'&&<button className="btn btn-p" disabled={ocupado} onClick={()=>setConfirmar('ativar')}>{t('activate')}</button>}
      {permitido&&c.status==='paused'&&<button className="btn btn-p" disabled={ocupado} onClick={()=>onAcao(c.id,'reativar')}>{t('resume')}</button>}
      {c.status!=='paused'&&<button className="btn btn-s" disabled={ocupado} onClick={()=>onAcao(c.id,'pausar')}>{t('pause')}</button>}
    </div>
    <details><summary>{t('advanced')}</summary><div className="stack"><p className="muted">{t('created')}: {fmt(c.created_at)}</p><CaixaCopiavel rotulo={t('webhookUrl')} valor={c.url} id={'url-'+c.id}/>{c.usa_token&&<p className="muted">{t(c.token.existe?'tokenSaved':'noToken')}</p>}
    {renomeando&&<div className="stack"><label className="lbl" htmlFor={'ap-'+c.id}>{t('label')}</label><input className="inp" id={'ap-'+c.id} value={rotulo} maxLength={60} onChange={e=>setRotulo(e.target.value)}/><div className="actions"><button className="btn btn-p" disabled={ocupado} onClick={async()=>{if(await onAcao(c.id,'renomear',{label:rotulo}))setRenomeando(false)}}>{t('save')}</button><button className="btn btn-s" onClick={()=>setRenomeando(false)}>{t('cancel')}</button></div></div>}
    <div className="actions">{!renomeando&&<button className="btn btn-s" disabled={ocupado} onClick={()=>{setRotulo(c.label||'');setRenomeando(true)}}>{t('rename')}</button>}{permitido&&c.usa_token&&<button className="btn btn-s" disabled={ocupado} onClick={()=>setConfirmar('rotacionar')}>{t('rotate')}</button>}{c.token.anterior_ate&&<button className="btn btn-s" disabled={ocupado} onClick={()=>{if(window.confirm(t('endPrevious')+'?'))onAcao(c.id,'encerrar_token_anterior')}}>{t('endPrevious')}</button>}<button className="btn btn-d" disabled={ocupado} onClick={()=>setConfirmar('remover')}>{t('remove')}</button></div></div></details>
    {confirmar&&<div role="alertdialog" aria-label={t('confirm')} className="form"><p className="warn">{t(confirmar==='ativar'?'activateHelp':confirmar==='rotacionar'?'rotateHelp':'removeHelp')}</p><div className="actions"><button className={confirmar==='remover'?'btn btn-d':'btn btn-p'} disabled={ocupado} onClick={confirmarAcao}>{t('confirm')}</button><button className="btn btn-s" onClick={()=>setConfirmar(null)}>{t('cancel')}</button></div></div>}
  </article>
}
type Etapa = 'lista' | 'escolher' | 'configurar' | 'resultado'
interface Resultado { conexao: ConexaoVisao; token: string | null; origem: 'criada' | 'rotacionada' }

export default function VendasExternas() {
  const { idioma }=useIdiomaGlobal()
  const t=(k:Chave44)=>texto44(idioma,k)
  const [carregando, setCarregando] = useState(true)
  const [erroCarga, setErroCarga] = useState<Chave44|''>('')
  const [dados, setDados] = useState<RespostaLista | null>(null)
  const [perfil, setPerfil] = useState<{ plano_tipo: string | null; status_acesso: string | null } | null>(null)
  const [aviso, setAviso] = useState<{ ok: boolean; texto: Chave44 } | null>(null)
  const [ocupadoId, setOcupadoId] = useState<string | null>(null)
  const [etapa, setEtapa] = useState<Etapa>('lista')
  const [provedorId, setProvedorId] = useState('')
  const [apelido, setApelido] = useState('')
  const [campos, setCampos] = useState<Record<string, string | boolean>>({})
  const [tokenModo, setTokenModo] = useState<'gerar' | 'informar'>('gerar')
  const [tokenInformado, setTokenInformado] = useState('')
  const [erroForm, setErroForm] = useState<Chave44|''>('')
  const [criando, setCriando] = useState(false)
  const [resultado, setResultado] = useState<Resultado | null>(null)

  useEffect(() => { carregar() }, [])

  async function carregar() {
    setErroCarga('')
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { window.location.href = '/login'; return }
    const [{ data: p }, r] = await Promise.all([
      supabase.from('perfis').select('plano_tipo, status_acesso').eq('user_id', user.id).maybeSingle(),
      chamar('GET', '/api/integracoes/conexoes'),
    ])
    setPerfil(p ? { plano_tipo: p.plano_tipo ?? null, status_acesso: p.status_acesso ?? null } : null)
    if (r.ok && r.dados) setDados(r.dados as RespostaLista)
    else if (r.status !== 401) setErroCarga(erroAPI(r.dados))
    setCarregando(false)
  }

  function trocar(conexao: ConexaoVisao) {
    setDados((d) => (d ? { ...d, conexoes: d.conexoes.map((x) => (x.id === conexao.id ? conexao : x)) } : d))
  }
  async function acao(id: string, a: AcaoConexao, extra?: Record<string, unknown>): Promise<boolean> {
    setAviso(null); setOcupadoId(id)
    const r = await chamar('PATCH', '/api/integracoes/conexoes/' + id, { acao: a, ...(extra ?? {}) })
    setOcupadoId(null)
    if (!r.ok) { setAviso({ ok: false, texto: erroAPI(r.dados) }); return false }
    trocar((r.dados as RespostaConexao).conexao)
    setAviso({ok:true,texto:'updated'})
    return true
  }
  async function rotacionar(id: string) {
    setAviso(null); setOcupadoId(id)
    const r = await chamar('POST', '/api/integracoes/conexoes/' + id + '/rotacionar', {})
    setOcupadoId(null)
    if (!r.ok) { setAviso({ ok: false, texto: erroAPI(r.dados) }); return }
    const resp = r.dados as RespostaComToken
    trocar(resp.conexao); setResultado({ conexao: resp.conexao, token: resp.token, origem: 'rotacionada' }); setEtapa('resultado')
  }
  async function remover(id: string) {
    setAviso(null); setOcupadoId(id)
    const r = await chamar('DELETE', '/api/integracoes/conexoes/' + id)
    setOcupadoId(null)
    if (!r.ok) { setAviso({ ok: false, texto: erroAPI(r.dados) }); return }
    setDados((d) => (d ? { ...d, conexoes: d.conexoes.filter((x) => x.id !== id) } : d))
    setAviso({ ok: true, texto: 'removed' })
  }

  const disponiveis: ProvedorUI[] = CATALOGO_PROVEDORES.filter(p => dados?.provedores.includes(p.id))
  const ui = obterProvedorUI(provedorId)

  function abrirAdicionar() { setAviso(null); setProvedorId(''); setApelido(''); setCampos({}); setTokenModo('gerar'); setTokenInformado(''); setErroForm(''); setResultado(null); setEtapa('escolher') }
  function escolher(id: string) { setProvedorId(id); setCampos({}); setErroForm(''); setEtapa('configurar') }
  async function gerar() {
    if (!ui || !disponiveis.some(p=>p.id===ui.id) || criando || ocupadoId!==null) return
    setErroForm('')
    if (ui.usaSegredo && tokenModo === 'informar' && !tokenInformadoValido(tokenInformado)) { setErroForm('invalidToken'); return }
    const config: Record<string, unknown> = {}
    for (const c of ui.campos) { const v = campos[c.chave]; if (c.tipo === 'booleano') config[c.chave] = v === true; else if (typeof v === 'string' && v.trim()) config[c.chave] = v.trim() }
    setCriando(true)
    const r = await chamar('POST', '/api/integracoes/conexoes', { provider: ui.id, label: apelido.trim() || undefined, config, ...(ui.usaSegredo && tokenModo === 'informar' ? { token: tokenInformado.trim() } : {}) })
    setCriando(false)
    if (!r.ok) { setErroForm(erroAPI(r.dados)); return }
    const resp = r.dados as RespostaComToken
    setDados((d) => (d ? { ...d, conexoes: [...d.conexoes, resp.conexao] } : d))
    setResultado({ conexao: resp.conexao, token: resp.token, origem: 'criada' }); setEtapa('resultado')
  }
  function concluir() { setResultado(null); setTokenInformado(''); setEtapa('lista') }

  const conexoes = dados?.conexoes ?? []
  const planoPermite = permiteIntegracoesExternas(perfil?.plano_tipo, perfil?.status_acesso)
  const permitido = planoPermite && Boolean(dados?.elegivel)
  const temConexoes = conexoes.length > 0
  return <div style={{display:'flex',minHeight:'100vh',background:'#0B0A10',width:'100%'}}><style dangerouslySetInnerHTML={{__html:CSS}}/><PainelSidebar tituloMobile={t('sales')}/><div className="psb-main"><main className="mp44"><div className="bdy stack">
  <header className="head"><div><a href="/painel/integracoes" className="muted">← {t('back')}</a><h1>{t('sales')}</h1><p className="muted">{t('salesDesc')}</p></div>{etapa==='lista'&&permitido&&!erroCarga&&<button className="btn btn-p" disabled={ocupadoId!==null} onClick={abrirAdicionar}>+ {t('add')}</button>}</header>
  {carregando?<p role="status" className="muted">{t('loading')}</p>:erroCarga?<div className="crd stack"><p className="error" role="alert">{t(erroCarga)}</p><button className="btn" onClick={()=>{setCarregando(true);carregar()}}>{t('retry')}</button></div>:<div className="split"><section className="stack">
  {!permitido&&!temConexoes?<div className="crd stack"><p>{t('locked')}</p><a className="btn btn-p" href="/painel/plano">{t('plans')}</a></div>:<>
  {!permitido&&temConexoes&&<p className="warn" role="status">{t('suspended')}</p>}
  {aviso&&<p className={aviso.ok?'status':'error'} role={aviso.ok?'status':'alert'}>{t(aviso.texto)}</p>}
  {etapa==='escolher'&&<section className="crd stack" data-etapa="escolher"><h2>{t('choose')}</h2>{disponiveis.map(p=><button key={p.id} data-provedor={p.id} className="btn btn-s" onClick={()=>escolher(p.id)}>{p.nome} ›</button>)}<button className="btn btn-s" onClick={concluir}>{t('cancel')}</button></section>}
  {etapa==='configurar'&&ui&&permitido&&<section className="crd stack" data-etapa="configurar"><h2>{t('setup')} · {ui.nome}</h2><label className="lbl" htmlFor="f-apelido">{t('label')}</label><input className="inp" id="f-apelido" value={apelido} maxLength={60} onChange={e=>setApelido(e.target.value)} autoComplete="off"/>
  {ui.campos.map(c=><div key={c.chave}>{c.tipo==='booleano'?<label><input type="checkbox" checked={campos[c.chave]===true} onChange={e=>setCampos(p=>({...p,[c.chave]:e.target.checked}))}/> {c.rotulo}</label>:<><label className="lbl" htmlFor={'c-'+c.chave}>{c.rotulo}</label><input className="inp" id={'c-'+c.chave} value={typeof campos[c.chave]==='string'?String(campos[c.chave]):''} placeholder={c.placeholder} onChange={e=>setCampos(p=>({...p,[c.chave]:e.target.value}))}/></>}{c.ajuda&&<p className="muted">{c.ajuda}</p>}</div>)}
  {ui.usaSegredo&&<fieldset style={{border:0,minWidth:0}} className="stack"><legend className="lbl">{ui.rotuloSegredo}</legend><label className="muted"><input type="radio" name="tokenModo" checked={tokenModo==='gerar'} onChange={()=>setTokenModo('gerar')}/> {t('newToken')}</label><label className="muted"><input type="radio" name="tokenModo" checked={tokenModo==='informar'} onChange={()=>setTokenModo('informar')}/> {t('ownToken')}</label>{tokenModo==='informar'&&<input className="inp mono" aria-label={ui.rotuloSegredo} type="password" value={tokenInformado} onChange={e=>setTokenInformado(e.target.value)} autoComplete="off" spellCheck={false}/>}</fieldset>}
  {erroForm&&<p className="error" role="alert">{t(erroForm)}</p>}<div className="actions"><button className="btn btn-p" disabled={criando} onClick={gerar}>{t(criando?'creating':'create')}</button><button className="btn btn-s" disabled={criando} onClick={()=>setEtapa('escolher')}>{t('previousStep')}</button></div></section>}
  {etapa==='resultado'&&resultado&&<section className="crd stack" data-etapa="resultado"><h2>{t(resultado.origem==='criada'?'ready':'newReady')} · {nomeDoProvedor(resultado.conexao.provider)}</h2><p className="muted">{t(resultado.origem==='criada'?'setupCopy':'rotateHelp')}</p><CaixaCopiavel rotulo={t('webhookUrl')} valor={resultado.conexao.url} id="r-url"/>{resultado.token!==null&&<><CaixaCopiavel rotulo="Token" valor={resultado.token} id="r-token"/><p className="warn" role="note">{t('keepToken')}</p></>}{resultado.origem==='criada'&&resultado.conexao.provider==='kiwify'&&<details open><summary>{t('steps')}</summary><ol style={{paddingLeft:20}} className="muted">{(['step1','step2','step3','step4'] as const).map(k=><li key={k}>{t(k)}</li>)}</ol><p className="muted">{t('eventNames')}: {obterProvedorUI('kiwify')?.eventos.join(', ')}</p><p className="warn">{t('kiwifyTest')}</p></details>}<button className="btn btn-p" onClick={concluir}>{t('done')}</button></section>}
  {etapa==='lista'&&conexoes.length===0&&<div className="crd"><p className="muted">{t('empty')}</p></div>}
  {etapa!=='resultado'&&conexoes.map(c=><CartaoConexao key={c.id} c={c} permitido={permitido} ocupado={ocupadoId!==null||criando||etapa!=='lista'} onAcao={acao} onRotacionar={rotacionar} onRemover={remover}/>)}
  </>}
  </section><aside className="stack"><article className="crd stack"><h3>{t('available')}</h3>{disponiveis.map(p=><div key={p.id}><p>{p.nome}</p><p className="muted">{p.id==='kiwify'?t('kiwifyDesc'):p.descricao}</p></div>)}</article><details className="crd"><summary>{t('how')}</summary><p className="muted">{t('howText')}</p></details><details className="crd"><summary>{t('international')}</summary><p className="muted">{t('candidates')}</p><div className="brands">{['Shopify','WooCommerce','Hotmart','Gumroad','PayPal'].map(n=><span key={n}>{n}</span>)}</div></details></aside></div>}
  </div></main></div></div>
}
