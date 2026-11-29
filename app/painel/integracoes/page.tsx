'use client'
import { useEffect, useState } from 'react'
import IntegracoesIA from './IntegracoesIA'
import { supabase } from '../../lib/supabase'
import PainelSidebar from '@/app/components/PainelSidebar'
import { ehMetaPixelIdValido, ehGa4IdValido, normalizarMetaPixelId, normalizarGa4Id } from '../../lib/pixelsPublicos'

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

type Chave = 'meta_pixel_id' | 'ga4_measurement_id'
const MSG_INVALIDO:Record<Chave,Chave44>={meta_pixel_id:'metaInvalid',ga4_measurement_id:'gaInvalid'}
export default function Integracoes() {
  const { idioma } = useIdiomaGlobal()
  const t = (k: Chave44) => texto44(idioma,k)
  const [aberto,setAberto] = useState<Chave|null>(null)
  const [filtro,setFiltro] = useState<'all'|'configured'>('all')
  const [userId, setUserId] = useState('')
  const [planoTipo, setPlanoTipo] = useState<string | null>(null)
  const [statusAcesso, setStatusAcesso] = useState<string | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [erroCarga,setErroCarga] = useState(false)
  const [salvo, setSalvo] = useState<Record<Chave, string | null>>({ meta_pixel_id: null, ga4_measurement_id: null })
  const [campo, setCampo] = useState<Record<Chave, string>>({ meta_pixel_id: '', ga4_measurement_id: '' })
  const [ocupado, setOcupado] = useState<Chave | null>(null)
  const [msg, setMsg] = useState<{ chave: Chave; ok: boolean; texto: Chave44 } | null>(null)

  useEffect(() => { carregar() }, [])

  async function carregar() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { window.location.href = '/login'; return }
    setUserId(user.id)
    setErroCarga(false)
    const { data, error } = await supabase.from('perfis').select('meta_pixel_id, ga4_measurement_id, plano_tipo, status_acesso').eq('user_id', user.id).maybeSingle()
    if(error || !data){setErroCarga(true);setCarregando(false);return}
    setPlanoTipo(data?.plano_tipo ?? null)
    setStatusAcesso(data?.status_acesso ?? null)
    const meta = data?.meta_pixel_id || null
    const ga = data?.ga4_measurement_id || null
    setSalvo({ meta_pixel_id: meta, ga4_measurement_id: ga })
    setCampo({ meta_pixel_id: meta || '', ga4_measurement_id: ga || '' })
    setCarregando(false)
  }

  // Grava SO a coluna escolhida, SO na linha do usuario logado, e confere que 1 linha foi mesmo atualizada
  // (a RLS pode bloquear sem devolver erro). O banco ainda tem CHECK de formato: nada alem de ID valido entra.
  async function gravar(chave: Chave, valor: string | null) {
    if (!integracoesPermitidas) {
      setMsg({ chave, ok: false, texto: 'locked' })
      return
    }
    setMsg(null)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { window.location.href = '/login'; return }
    if (user.id !== userId) { setMsg({ chave, ok: false, texto: 'changed' }); return }
    setOcupado(chave)
    const { data, error } = await supabase.from('perfis').update({ [chave]: valor }).eq('user_id', userId).select('user_id')
    setOcupado(null)
    if (error) {
      const formato = (error as any).code === '23514' || /check constraint/i.test(error.message || '')
      setMsg({ chave, ok: false, texto: formato ? MSG_INVALIDO[chave] : 'error' })
      return
    }
    if (!data || data.length !== 1) { setMsg({ chave, ok: false, texto: 'error' }); return }
    setSalvo(prev => ({ ...prev, [chave]: valor }))
    setCampo(prev => ({ ...prev, [chave]: valor || '' }))
    setMsg({ chave, ok: true, texto: valor ? 'saved' : 'removed' })
  }

  function salvar(chave: Chave) {
    const valor = chave === 'meta_pixel_id' ? normalizarMetaPixelId(campo[chave]) : normalizarGa4Id(campo[chave])
    const valido = chave === 'meta_pixel_id' ? ehMetaPixelIdValido(valor) : ehGa4IdValido(valor)
    if (!valido) { setMsg({ chave, ok: false, texto: MSG_INVALIDO[chave] }); return }
    gravar(chave, valor)
  }

  const integracoesPermitidas = ['minipage','loja','essencial','equipe'].includes(String(planoTipo ?? '').trim().toLowerCase()) && !['aguardando_pagamento','bloqueado','cancelado'].includes(String(statusAcesso ?? '').trim().toLowerCase())

  const blocos: {chave:Chave;titulo:string;rotulo:string;exemplo:string;desc:Chave44;ajuda:Chave44}[] = [
    {chave:'meta_pixel_id',titulo:'Meta Pixel',rotulo:'Pixel ID',exemplo:'123456789012345',desc:'metaDesc',ajuda:'metaHelp'},
    {chave:'ga4_measurement_id',titulo:'Google Analytics 4',rotulo:'Measurement ID',exemplo:'G-XXXXXXXXXX',desc:'gaDesc',ajuda:'gaHelp'},
  ]
  return <div style={{display:'flex',minHeight:'100vh',width:'100%',background:'#0B0A10'}}>
    <style dangerouslySetInnerHTML={{__html:CSS}}/><PainelSidebar tituloMobile={t('title')}/>
    <div className="psb-main"><main className="mp44"><div className="bdy stack">
      <header className="head"><div><h1>{t('title')}</h1><p className="muted">{t('subtitle')}</p></div></header>
      <div className="split"><section className="stack"><h2>{t('marketing')}</h2>
      {carregando ? <p role="status" className="muted">{t('loading')}</p> : erroCarga ? <div className="crd stack"><p role="alert" className="error">{t('error')}</p><button className="btn" onClick={()=>{setCarregando(true);carregar()}}>{t('retry')}</button></div> : <>
          {!integracoesPermitidas ? <div className="crd stack"><p>{t('locked')}</p><a className="btn btn-p" href="/painel/plano">{t('plans')}</a></div> : <>
          <div className="actions">{(['all','configured'] as const).map(f=><button type="button" key={f} className="btn" aria-pressed={filtro===f} onClick={()=>setFiltro(f)}>{t(f)}</button>)}</div>
          {blocos.filter(b=>filtro==='all'||salvo[b.chave]).map(b=>{const conectado=!!salvo[b.chave];const m=msg?.chave===b.chave?msg:null;return <article className="crd" key={b.chave} data-bloco={b.chave}>
            <div className="line"><div className="rowtitle"><h3>{b.titulo}</h3><p className="muted">{t(b.desc)}</p></div><span data-status className={conectado?'status':'muted'}>{t(conectado?'configured':'unconfigured')}</span><button type="button" className="btn btn-s" aria-expanded={aberto===b.chave} disabled={ocupado!==null} onClick={()=>{setAberto(aberto===b.chave?null:b.chave);setCampo(prev=>({...prev,[b.chave]:salvo[b.chave]||''}));setMsg(null)}}>{t(aberto===b.chave?'cancel':conectado?'manage':'configure')}</button></div>
            {aberto===b.chave && <div className="form"><div><label className="lbl" htmlFor={'in-'+b.chave}>{b.rotulo}</label><input className="inp mono" id={'in-'+b.chave} value={campo[b.chave]} onChange={e=>setCampo(prev=>({...prev,[b.chave]:e.target.value}))} placeholder={b.exemplo} autoComplete="off" spellCheck={false} maxLength={40} disabled={ocupado!==null}/></div><p className="muted">{t(b.ajuda)}</p>{m&&<p role={m.ok?'status':'alert'} className={m.ok?'status':'error'}>{t(m.texto)}</p>}<div className="actions"><button className="btn btn-p" disabled={ocupado!==null} onClick={()=>salvar(b.chave)}>{t(ocupado===b.chave?'saving':'save')}</button>{conectado&&<button className="btn btn-d" disabled={ocupado!==null} onClick={()=>{if(window.confirm(t('remove')+' '+b.titulo+'?'))gravar(b.chave,null)}}>{t('remove')}</button>}</div></div>}
          </article>})}
          {filtro==='configured'&&!Object.values(salvo).some(Boolean)&&<p className="muted">{t('empty')}</p>}
          </>}
          <details className="crd"><summary>{t('privacy')}</summary><p className="muted">{t('consent')}</p><p className="muted" style={{marginTop:8}}>{t('events')}</p></details>
        </>}
        </section>
        <aside className="stack"><IntegracoesIA/><article className="crd stack"><h3>{t('sales')}</h3><p className="muted">{t('salesDesc')}</p><a className="btn btn-s" href="/painel/vendas-externas">{t('open')}</a></article></aside>
      </div>
    </div></main></div>
  </div>
}
