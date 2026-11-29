'use client'
import { useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
import ConfigInscricaoSlug from '../../../components/ConfigInscricaoSlug'
import { supabase } from '../../../lib/supabase'
import PainelSidebar from '@/app/components/PainelSidebar'
import AlterarPlanoModal from '@/app/components/AlterarPlanoModal'
import { formatarContatoAdmin, linkContatoAdmin } from '../../../lib/contato-admin'

import { useIdiomaGlobal } from '@/app/components/IdiomaProviderGlobal'
import { leads43b, type ChaveLeads43B } from '../../../lib/i18n-global/leads-43b'
import './leads-43b.css'
type T = (chave: ChaveLeads43B) => string

// Botao "WhatsApp" da lista de clientes: abre a conversa em wa.me. A mensagem so vem PREENCHIDA (e so para quem esta
// aguardando_pagamento) - o envio e sempre manual. So aparece se o cliente tem um contato privado valido salvo no cadastro;
// contas antigas (sem o campo) ficam sem botao.
function BotaoWhatsappCliente({ c }: { c: any }) {
  const href = linkContatoAdmin(c)
  if (!href) return null
  const destaque = c.status_acesso === 'aguardando_pagamento'
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="mp43b-btn" data-prioridade={destaque}>WhatsApp</a>
  )
}

// Mesmo email usado como fonte de verdade na API /api/admin/clientes - aqui so controla
// se a ABA aparece na tela (UX). A protecao REAL fica 100% na API, validada de novo la
// dentro, mesmo que alguem tente forcar a aba a aparecer via DevTools.
const EMAIL_AUTORIZADO = 'misteriosoviaje@gmail.com'

type PeriodoLeads = 'hoje' | 'semana' | '30d' | 'tudo'
const OPCOES_PERIODO_LEADS: { valor: PeriodoLeads; label: ChaveLeads43B }[] = [
  { valor: 'hoje', label: 'today' },
  { valor: 'semana', label: 'week' },
  { valor: '30d', label: 'month30' },
  { valor: 'tudo', label: 'all' },
]
const statusConhecidos = ['ativo','trial','pagante','inativo','cancelado','bloqueado','aguardando_pagamento','em_atraso']
function calcularDataInicioLeads(periodo: PeriodoLeads): Date | null {
  const agora = new Date()
  if (periodo === 'hoje') { const d = new Date(agora); d.setHours(0, 0, 0, 0); return d }
  if (periodo === 'semana') { const d = new Date(agora); d.setDate(d.getDate() - 7); return d }
  if (periodo === '30d') { const d = new Date(agora); d.setDate(d.getDate() - 30); return d }
  return null // 'tudo'
}

// Pagina dedicada de leads - substitui o modal pequeno que existia antes em /painel/desempenho.
// Reutiliza a MESMA query (mesmos campos, mesmo filtro explicito por user_id) e as MESMAS
// funcoes de copiar que ja existiam no modal - nao inventa nada novo na captura/consulta,
// so move a visualizacao pra uma pagina com espaco de verdade (busca + rolagem), essencial
// pra contas com centenas/milhares de leads.
export default function LeadsCapturados() {
  const { idioma } = useIdiomaGlobal()
  const t: T = k => leads43b(idioma, k)
  const nf = (n:number) => new Intl.NumberFormat(idioma).format(n)
  const formatarData = (iso:string) => {const d=new Date(iso);return Number.isFinite(d.getTime()) ? d.toLocaleString(idioma,{dateStyle:'short',timeStyle:'short'}) : '—'}
  const origemLabel = (l:any) => l.origem === 'pagina_publica' ? t('pageSignup') : l.origem === 'catalogo' ? (l.item_titulo ? `${t('catalog')}: ${l.item_titulo}` : t('catalog')) : (l.origem || t('page'))
  const statusLabel = (s?:string|null) => s ? (statusConhecidos.includes(s) ? t(s as ChaveLeads43B) : s) : t('unknown')
  const [erroLeads,setErroLeads]=useState(false)
  const [parcial,setParcial]=useState(false)
  const [limiteLeads,setLimiteLeads]=useState(50)
  const [limiteClientes,setLimiteClientes]=useState(30)
  const [erroCopia,setErroCopia]=useState(false)
  const copiarSeguro=async(texto:string, ok:()=>void)=>{setErroCopia(false);try{await navigator.clipboard.writeText(texto);ok()}catch{setErroCopia(true)}}

  const [carregando, setCarregando] = useState(true)
  const [leads, setLeads] = useState<any[]>([])
  const [busca, setBusca] = useState('')
  const [periodo, setPeriodo] = useState<PeriodoLeads>('30d')
  const [copiado, setCopiado] = useState('')
  const [copiadoIndividual, setCopiadoIndividual] = useState<number | null>(null)

  // Controle da aba "Clientes cadastrados" - so aparece pro e-mail autorizado.
  const [emailLogado, setEmailLogado] = useState('')
  const [aba, setAba] = useState<'leads' | 'clientes'>('leads')
  const [clientes, setClientes] = useState<any[]>([])
  const [carregandoClientes, setCarregandoClientes] = useState(false)
  const [erroClientes, setErroClientes] = useState('')
  const [buscaClientes, setBuscaClientes] = useState('')
  const [filtroStatus, setFiltroStatus] = useState<'todos' | 'ativos' | 'inativos'>('todos')
  const [filtroPlanoCliente, setFiltroPlanoCliente] = useState<string>('todos')
  const [filtroPeriodoCliente, setFiltroPeriodoCliente] = useState<PeriodoLeads | '7d' | 'mes'>('tudo')
  const [copiadoClientes, setCopiadoClientes] = useState('')
  const [copiadoClienteIndividual, setCopiadoClienteIndividual] = useState<number | null>(null)
  const [clienteAlterandoPlano, setClienteAlterandoPlano] = useState<any>(null)

  const podeVerClientes = emailLogado.toLowerCase() === EMAIL_AUTORIZADO.toLowerCase()

  useEffect(() => { carregar() }, [])
  useEffect(() => { if (aba === 'clientes' && podeVerClientes && clientes.length === 0 && !carregandoClientes && !erroClientes) carregarClientes() }, [aba, podeVerClientes])

  async function carregar() {
    setCarregando(true);setErroLeads(false);setParcial(false)
    try {
      const {data:{user},error:authError}=await supabase.auth.getUser()
      if(authError)throw authError
      if(!user){window.location.href='/login';return}
      setEmailLogado(user.email||'')
      if((user.email||'').toLowerCase()===EMAIL_AUTORIZADO.toLowerCase() && new URLSearchParams(window.location.search).get('aba')==='clientes')setAba('clientes')
      const rows:any[]=[];let total:number|null=null
      for(let offset=0;offset<5000;offset+=500){
        const {data,error,count}=await supabase.from('minipage_leads').select('email,item_titulo,origem,created_at',{count:'exact'}).eq('user_id',user.id).order('created_at',{ascending:false}).range(offset,offset+499)
        if(error)throw error
        total=count;rows.push(...(data||[]))
        if(!data||data.length<500||(total!==null&&rows.length>=total))break
      }
      setLeads(rows);setParcial(total===null?rows.length>=5000:total>rows.length)
    }catch{setErroLeads(true);setLeads([])}finally{setCarregando(false)}
  }

  // So chamada quando o dono clica na aba "Clientes cadastrados" (nunca automaticamente),
  // evitando buscar dados sensiveis sem necessidade. A API valida de novo o e-mail antes
  // de devolver qualquer dado - esse fetch so funciona de verdade pro e-mail autorizado.
  async function carregarClientes() {
    if(!podeVerClientes)return
    setCarregandoClientes(true)
    setErroClientes('')
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) { setErroClientes('erro'); setCarregandoClientes(false); return }
    try {
      const res = await fetch('/api/admin/clientes', { headers: { Authorization: `Bearer ${session.access_token}` } })
      const dados = await res.json()
      if (!res.ok) { setErroClientes('erro'); setCarregandoClientes(false); return }
      setClientes(dados.clientes || [])
    } catch {
      setErroClientes('erro')
    }
    setCarregandoClientes(false)
  }

  const leadsFiltrados = useMemo(() => {
    const dataInicio = calcularDataInicioLeads(periodo)
    const porPeriodo = dataInicio ? leads.filter(l => new Date(l.created_at) >= dataInicio) : leads

    const termo = busca.trim().toLowerCase()
    if (!termo) return porPeriodo
    return porPeriodo.filter(l =>
      l.email?.toLowerCase().includes(termo) ||
      l.item_titulo?.toLowerCase().includes(termo) ||
      l.origem?.toLowerCase().includes(termo)
    )
  }, [leads, busca, periodo])

  const clientesFiltrados = useMemo(() => {
    let lista = clientes

    if (filtroStatus === 'ativos') lista = lista.filter(c => c.status_acesso === 'ativo' || c.status_acesso === 'pagante' || c.status_acesso === 'trial')
    if (filtroStatus === 'inativos') lista = lista.filter(c => c.status_acesso === 'inativo' || c.status_acesso === 'cancelado' || c.status_acesso === 'bloqueado')

    if (filtroPlanoCliente !== 'todos') lista = lista.filter(c => c.plano_tipo === filtroPlanoCliente)

    if (filtroPeriodoCliente !== 'tudo') {
      const agora = new Date()
      let dataInicio: Date | null = null
      if (filtroPeriodoCliente === 'hoje') { dataInicio = new Date(agora); dataInicio.setHours(0, 0, 0, 0) }
      else if (filtroPeriodoCliente === '7d') { dataInicio = new Date(agora); dataInicio.setDate(dataInicio.getDate() - 7) }
      else if (filtroPeriodoCliente === '30d') { dataInicio = new Date(agora); dataInicio.setDate(dataInicio.getDate() - 30) }
      else if (filtroPeriodoCliente === 'mes') { dataInicio = new Date(agora.getFullYear(), agora.getMonth(), 1) }
      if (dataInicio) lista = lista.filter(c => c.created_at && new Date(c.created_at) >= dataInicio!)
    }

    const termo = buscaClientes.trim().toLowerCase()
    if (!termo) return lista
    return lista.filter(c =>
      c.nome_pagina?.toLowerCase().includes(termo) ||
      c.email?.toLowerCase().includes(termo) ||
      c.slug?.toLowerCase().includes(termo) ||
      c.plano_nome?.toLowerCase().includes(termo)
    )
  }, [clientes, buscaClientes, filtroStatus, filtroPlanoCliente, filtroPeriodoCliente])

  async function copiarEmailCliente(c: any, idx: number) {
    await copiarSeguro(c.email || '',()=>{setCopiadoClienteIndividual(idx);setTimeout(()=>setCopiadoClienteIndividual(null),1500)})
  }
  async function copiarTodosEmailsClientes() {
    const texto = clientesFiltrados.map(c => c.email).filter(Boolean).join('\n')
    await copiarSeguro(texto,()=>{setCopiadoClientes('ok');setTimeout(()=>setCopiadoClientes(''),2000)})
  }

  async function copiarSomenteEmails() {
    const texto = leadsFiltrados.map(l => l.email).join('\n')
    await copiarSeguro(texto,()=>{setCopiado('emails');setTimeout(()=>setCopiado(''),2000)})
  }
  async function copiarTodos() {
    const texto = leadsFiltrados.map(l => `${l.email} - ${origemLabel(l)} - ${formatarData(l.created_at)}`).join('\n')
    await copiarSeguro(texto,()=>{setCopiado('todos');setTimeout(()=>setCopiado(''),2000)})
  }
  async function copiarIndividual(l: any, idx: number) {
    await copiarSeguro(l.email,()=>{setCopiadoIndividual(idx);setTimeout(()=>setCopiadoIndividual(null),1500)})
  }
  function exportarCSV() {
    const cabecalho = [t('email'),t('source'),t('catalog'),t('date')].join(',')+'\n'
    const linhas = leadsFiltrados.map(l => {
      const item = l.origem === 'catalogo' ? (l.item_titulo || '') : ''
      // Escapa aspas duplas e envolve em aspas campos que podem ter virgula
      const esc = (v: string) => { const raw=String(v||'');const safe=/^[\s]*[=+@-]|^[\t\r\n]/.test(raw)?"'"+raw:raw;return '"'+safe.replace(/"/g,'""')+'"' }
      return [esc(l.email), esc(l.origem || ''), esc(item), esc(formatarData(l.created_at))].join(',')
    }).join('\n')
    const blob = new Blob([cabecalho + linhas], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `leads-minipage-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  useEffect(()=>{setLimiteLeads(50);setCopiadoIndividual(null)},[busca,periodo])
  useEffect(()=>{setLimiteClientes(30);setCopiadoClienteIndividual(null)},[buscaClientes,filtroStatus,filtroPlanoCliente,filtroPeriodoCliente])
  const statusAtivo=(c:any)=>['ativo','pagante','trial'].includes(c.status_acesso)
  const meta=(label:string,value:any)=><div className="mp43b-id"><span className="mp43b-muted">{label}</span><strong>{value||'—'}</strong></div>
  return <div className="mp43b-shell"><PainelSidebar tituloMobile={t('leads')}/><div className="psb-main"><main className="mp43b">
    <Link href="/painel/desempenho" className="mp43b-back">← {t('back')}</Link>
    <header className="mp43b-head"><div><h1>{t(aba==='leads'?'leads':'clients')}</h1><p className="mp43b-muted">{t(aba==='leads'?'leadSub':'clientSub')}</p></div></header>
    {podeVerClientes&&<nav className="mp43b-tabs" aria-label={t('admin')}><button type="button" className="mp43b-btn" aria-pressed={aba==='leads'} onClick={()=>setAba('leads')}>{t('leads')}</button><button type="button" className="mp43b-btn" aria-pressed={aba==='clientes'} onClick={()=>setAba('clientes')}>{t('clients')}</button></nav>}
    {erroCopia&&<p role="alert" className="mp43b-error">{t('copyError')}</p>}
    {aba==='leads'&&<>
      <details className="mp43b-card"><summary>{t('settings')}</summary><ConfigInscricaoSlug/></details>
      <section className="mp43b-card"><div className="mp43b-row">{OPCOES_PERIODO_LEADS.map(o=><button type="button" className="mp43b-btn" key={o.valor} aria-pressed={periodo===o.valor} onClick={()=>setPeriodo(o.valor)}>{t(o.label)}</button>)}</div><input className="mp43b-input" type="search" aria-label={t('searchLead')} placeholder={t('searchLead')} value={busca} onChange={e=>setBusca(e.target.value)}/>
        {!carregando&&!erroLeads&&<><p className="mp43b-muted">{t('count')}: {nf(leadsFiltrados.length)} / {nf(leads.length)}</p><div className="mp43b-tools"><button className="mp43b-btn" disabled={!leadsFiltrados.length} onClick={copiarSomenteEmails}>{copiado==='emails'?t('copied'):t('copyEmails')}</button><button className="mp43b-btn" disabled={!leadsFiltrados.length} onClick={copiarTodos}>{copiado==='todos'?t('copied'):t('copyAll')}</button><button className="mp43b-btn" disabled={!leadsFiltrados.length} onClick={exportarCSV}>{t('export')}</button></div></>}
      </section>
      {carregando?<p role="status" className="mp43b-muted">{t('loading')}</p>:erroLeads?<section className="mp43b-card" role="alert"><p className="mp43b-error">{t('error')}</p><button className="mp43b-btn" onClick={()=>void carregar()}>{t('retry')}</button></section>:<>
        {parcial&&<p role="status" className="mp43b-muted">{t('partial')}</p>}
        {leadsFiltrados.length===0?<section className="mp43b-card mp43b-empty">{t('empty')}</section>:<div className="mp43b-list">{leadsFiltrados.slice(0,limiteLeads).map((l,i)=><article key={i} className="mp43b-entry"><div className="mp43b-id"><strong>{l.email}</strong><span className="mp43b-muted">{origemLabel(l)}</span></div><div className="mp43b-meta"><span>{formatarData(l.created_at)}</span></div><div className="mp43b-actions"><button className="mp43b-btn" onClick={()=>copiarIndividual(l,i)}>{copiadoIndividual===i?t('copied'):t('copy')}</button></div></article>)}</div>}
        {leadsFiltrados.length>limiteLeads&&<button className="mp43b-btn mp43b-more" onClick={()=>setLimiteLeads(n=>n+50)}>{t('more')}</button>}
      </>}
    </>}
    {aba==='clientes'&&podeVerClientes&&<>
      <section className="mp43b-card"><input className="mp43b-input" type="search" aria-label={t('searchClient')} placeholder={t('searchClient')} value={buscaClientes} onChange={e=>setBuscaClientes(e.target.value)}/><div className="mp43b-filters">
        <label>{t('status')}<select className="mp43b-input" value={filtroStatus} onChange={e=>setFiltroStatus(e.target.value as typeof filtroStatus)}><option value="todos">{t('allStatus')}</option><option value="ativos">{t('active')}</option><option value="inativos">{t('inactive')}</option></select></label>
        <label>{t('plan')}<select className="mp43b-input" value={filtroPlanoCliente} onChange={e=>setFiltroPlanoCliente(e.target.value)}><option value="todos">{t('allPlans')}</option>{[['free','MiniPage Free'],['minipage','MiniPage'],['agenda','MiniPage Agenda'],['loja','MiniPage Loja'],['essencial','MiniPage Pro'],['equipe','MiniPage Equipe']].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
        <label>{t('date')}<select className="mp43b-input" value={filtroPeriodoCliente} onChange={e=>setFiltroPeriodoCliente(e.target.value as typeof filtroPeriodoCliente)}>{([['hoje','today'],['7d','week'],['30d','month30'],['mes','month'],['tudo','all']] as const).map(([v,l])=><option key={v} value={v}>{t(l)}</option>)}</select></label>
      </div>{!carregandoClientes&&!erroClientes&&<div className="mp43b-tools"><p className="mp43b-muted">{t('count')}: {nf(clientesFiltrados.length)} / {nf(clientes.length)}</p><button className="mp43b-btn" disabled={!clientesFiltrados.length} onClick={copiarTodosEmailsClientes}>{copiadoClientes?t('copied'):t('copyEmails')}</button></div>}</section>
      {carregandoClientes?<p role="status" className="mp43b-muted">{t('loading')}</p>:erroClientes?<section className="mp43b-card" role="alert"><p className="mp43b-error">{t('error')}</p><button className="mp43b-btn" onClick={()=>void carregarClientes()}>{t('retry')}</button></section>:clientesFiltrados.length===0?<section className="mp43b-card mp43b-empty">{t('empty')}</section>:<div className="mp43b-list">{clientesFiltrados.slice(0,limiteClientes).map((c,i)=><article className="mp43b-entry mp43b-client" key={c.user_id||i}>
        <div className="mp43b-id"><strong>{c.nome_pagina||c.email||'—'}</strong><span className="mp43b-muted">{c.email||'—'}</span><span className="mp43b-status" data-active={statusAtivo(c)}>{statusLabel(c.status_acesso)}</span>{formatarContatoAdmin(c.whatsapp)&&<span className="mp43b-muted">WhatsApp: {formatarContatoAdmin(c.whatsapp)}</span>}</div>
        <div className="mp43b-client-meta">{meta(t('plan'),c.plano_nome||t('unknown'))}{meta('MiniPage',c.slug)}{meta(t('signup'),c.created_at?formatarData(c.created_at):'—')}{meta(t('source'),c.origem)}</div>
        <div className="mp43b-actions"><BotaoWhatsappCliente c={c}/><button className="mp43b-btn" onClick={()=>copiarEmailCliente(c,i)} disabled={!c.email}>{copiadoClienteIndividual===i?t('copied'):t('copy')}</button>{c.slug&&<a className="mp43b-btn" href={`https://minipage.pro/${encodeURIComponent(c.slug)}`} target="_blank" rel="noreferrer">{t('open')}</a>}<button className="mp43b-btn" onClick={()=>setClienteAlterandoPlano(c)}>{t('change')}</button></div>
      </article>)}</div>}
      {!carregandoClientes&&!erroClientes&&clientesFiltrados.length>limiteClientes&&<button className="mp43b-btn mp43b-more" onClick={()=>setLimiteClientes(n=>n+30)}>{t('more')}</button>}
    </>}
  </main></div>{podeVerClientes&&clienteAlterandoPlano&&<AlterarPlanoModal cliente={clienteAlterandoPlano} onFechar={alterou=>{setClienteAlterandoPlano(null);if(alterou)carregarClientes()}}/>}</div>
}
