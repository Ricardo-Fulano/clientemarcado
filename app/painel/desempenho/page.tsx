'use client'
import { useEffect, useState, useRef } from 'react'
import Link from 'next/link'
import { supabase } from '../../lib/supabase'
import PainelSidebar from '@/app/components/PainelSidebar'
import { permiteDestaques, permiteVideos, obterLimiteCatalogos, permiteCatalogoWhatsapp, permiteIntegracoesExternas } from '../../lib/planos'
import { gerarCsvBlob, gerarXlsxBlob, montarNomeArquivo, baixarArquivo } from '../../lib/exportarDesempenho'
import DesempenhoVendasExternas, { rotuloDoItem } from '@/app/components/DesempenhoVendasExternas'
import { carregarVendasExternas, LIMITE_CONVERSOES, type DadosVendas } from '../../lib/integracoes/carregarVendas'
import { cliquesVsVendas, montarVendasExport, resumirVendas } from '../../lib/integracoes/resumo'
import { nomeDoProvedor } from '../../lib/integracoes/catalogo'
import { tipoDeItemRotulo } from '../../lib/integracoes/textosVendas'

import { useIdiomaGlobal } from '@/app/components/IdiomaProviderGlobal'
import { desempenho43, type ChaveDesempenho43 } from '../../lib/i18n-global/desempenho-43'
import './desempenho-43.css'
import { leads43b } from '../../lib/i18n-global/leads-43b'

type T = (key: ChaveDesempenho43) => string

type Periodo = '7d' | '30d' | 'mes' | 'tudo'

const OPCOES_PERIODO: { valor: Periodo; label: string }[] = [
  { valor: '7d', label: 'Últimos 7 dias' },
  { valor: '30d', label: 'Últimos 30 dias' },
  { valor: 'mes', label: 'Este mês' },
  { valor: 'tudo', label: 'Todo o período' },
]

// Limite defensivo pra "todo o periodo" nao trazer um volume enorme de linhas de uma vez -
// primeira versao do dashboard, sem paginacao/agregacao no banco ainda.
const LIMITE_EVENTOS_TUDO = 5000

function calcularDataInicio(periodo: Periodo): string | null {
  const agora = new Date()
  if (periodo === '7d') { const d = new Date(agora); d.setDate(d.getDate() - 7); return d.toISOString() }
  if (periodo === '30d') { const d = new Date(agora); d.setDate(d.getDate() - 30); return d.toISOString() }
  if (periodo === 'mes') { const d = new Date(agora.getFullYear(), agora.getMonth(), 1); return d.toISOString() }
  return null // 'tudo' - sem filtro de data
}

function agruparPorTitulo(eventos: any[], tipo: string, top = 5, semTitulo = "(sem título)") {
  const contagem: Record<string, number> = Object.create(null)
  eventos.filter(e => e.tipo_evento === tipo).forEach(e => {
    const titulo = e.item_titulo || semTitulo
    contagem[titulo] = (contagem[titulo] || 0) + 1
  })
  return Object.entries(contagem)
    .map(([titulo, qtd]) => ({ titulo, qtd }))
    .sort((a, b) => b.qtd - a.qtd)
    .slice(0, top)
}

function RankingCard({ titulo, itens, t, nf }: { titulo: string; itens: { titulo: string; qtd: number }[]; t: T; nf: (n: number) => string }) {
 return <section className="crd mp43-card"><h2>{titulo}</h2>{itens.length===0?<p className="mp43-muted">{t('empty')}</p>:itens.map((it,i)=><div className="mp43-rank" key={i}><div><span>{it.titulo}</span><strong>{nf(it.qtd)}</strong></div><div className="mp43-track"><i style={{width:`${it.qtd/Math.max(1,itens[0].qtd)*100}%`}}/></div></div>)}</section>
}
function CardBloqueado({titulo,t}:{titulo:string;t:T}) {return <section className="crd mp43-card"><h2>{titulo}</h2><p className="mp43-muted">{t('locked')}</p><Link className="mp43-link" href="/painel/plano">{t('plans')} →</Link></section>}

export default function Desempenho() {
  const { idioma } = useIdiomaGlobal()
  const t: T = key => desempenho43(idioma,key)
  const nf = (n:number) => new Intl.NumberFormat(idioma).format(n)
  const [tab,setTab] = useState<'overview'|'content'|'sales'>('overview')
  const [erro,setErro] = useState(false)
  const [parcial,setParcial] = useState(false)
  const [leadsParcial,setLeadsParcial] = useState(false)
  const [periodoCarregado,setPeriodoCarregado] = useState<Periodo|null>(null)
  const seq = useRef(0)
  const [carregando, setCarregando] = useState(true)
  const [perfil, setPerfil] = useState<any>(null)
  const [adminClientes,setAdminClientes] = useState(false)
  const [eventos, setEventos] = useState<any[]>([])
  const [periodo, setPeriodo] = useState<Periodo>('30d')
  const [copiado, setCopiado] = useState(false)
  const [leads, setLeads] = useState<any[]>([])
  const [inicioCarregado, setInicioCarregado] = useState<string | null>(null)
  const [menuExportar, setMenuExportar] = useState(false)
  const [exportando, setExportando] = useState(false)
  const [erroExportar, setErroExportar] = useState('')
  const [vendas, setVendas] = useState<DadosVendas | null>(null)
  const [vendasErro, setVendasErro] = useState(false)

  useEffect(() => { void carregar(); return () => {seq.current++} }, [periodo])

  async function carregar() {
    const id=++seq.current
    setCarregando(true); setErro(false); setMenuExportar(false)
    try {
      const {data:{user},error:authError}=await supabase.auth.getUser()
      if(id!==seq.current)return
      if(!user){if(authError)throw authError;window.location.href='/login';return}
      // Acesso visual apenas; a API administrativa continua sendo a autoridade.
      setAdminClientes((user.email||'').toLowerCase()==='misteriosoviaje@gmail.com')
      const {data:p,error:perfilErro}=await supabase.from('perfis').select('user_id, slug, nome_negocio, plano_tipo, status_acesso').eq('user_id',user.id).maybeSingle()
      if(perfilErro)throw perfilErro
      if(!p)throw new Error('Perfil não encontrado')
      const dataInicio=calcularDataInicio(periodo)
      const lista:any[]=[]
      // Paginação explícita: o limite padrão do PostgREST pode ser menor que 5000.
      let total:number|null=null
      const lote=500
      for(let offset=0;offset<LIMITE_EVENTOS_TUDO;offset+=lote){
        let q=supabase.from('mini_page_eventos').select('tipo_evento, item_titulo, item_id, created_at',{count:'exact'}).eq('user_id',user.id)
        if(dataInicio)q=q.gte('created_at',dataInicio)
        const {data,error,count}=await q.order('created_at',{ascending:false}).range(offset,offset+lote-1)
        if(id!==seq.current)return
        if(error)throw error
        total=count
        lista.push(...(data||[]))
        if(!data||data.length<lote||(total!==null&&lista.length>=total))break
      }
      let contatos:any[]=[]; let contatosParciais=false
      if(permiteCatalogoWhatsapp(p.plano_tipo)){
        const {data,error,count}=await supabase.from('minipage_leads').select('email, item_titulo, origem, created_at',{count:'exact'}).eq('user_id',user.id).order('created_at',{ascending:false}).limit(1000)
        if(error)throw error
        contatos=data||[];contatosParciais=count===null?contatos.length>=1000:count>contatos.length
      }
      let dadosVendas:DadosVendas|null=null;let falhaVendas=false
      if(permiteIntegracoesExternas(p.plano_tipo,p.status_acesso)){
        try{dadosVendas=await carregarVendasExternas(supabase,user.id,dataInicio)}catch{falhaVendas=true}
      }
      if(id!==seq.current)return
      setPerfil(p);setInicioCarregado(dataInicio);setEventos(lista);setLeads(contatos);setVendas(dadosVendas);setVendasErro(falhaVendas);setParcial(total===null?lista.length>=LIMITE_EVENTOS_TUDO:total>lista.length);setLeadsParcial(contatosParciais);setPeriodoCarregado(periodo)
    }catch(e){if(id===seq.current){console.error('Desempenho',e);setErro(true);setPeriodoCarregado(null)}}finally{if(id===seq.current)setCarregando(false)}
  }

  const pubUrl = perfil?.slug ? `https://minipage.pro/${perfil.slug}` : ''

  async function copiarLink() {
    if(!pubUrl)return
    try{await navigator.clipboard.writeText(pubUrl);setCopiado(true);setTimeout(()=>setCopiado(false),2000)}catch{setErroExportar('copyError')}
  }

  const totalPageViews = eventos.filter(e => e.tipo_evento === 'page_view').length
  const cliquesTotais = eventos.filter(e => e.tipo_evento !== 'page_view').length
  const cliquesWhatsapp = eventos.filter(e => e.tipo_evento === 'whatsapp_click').length
  const taxaClique = totalPageViews > 0 ? (cliquesTotais / totalPageViews) * 100 : 0

  const topLinks = agruparPorTitulo(eventos, 'link_rapido_click', 5, t('untitled'))
  const topDestaques = agruparPorTitulo(eventos, 'destaque_click', 5, t('untitled'))
  const topVideos = agruparPorTitulo(eventos, 'video_click', 5, t('untitled'))
  const topCatalogo = agruparPorTitulo(eventos, 'catalogo_click', 5, t('untitled'))
  const topWhatsapp = agruparPorTitulo(eventos, 'whatsapp_click', 5, t('untitled'))
  const topSocial = agruparPorTitulo(eventos, 'social_click', 5, t('untitled'))

  const planoAtual = perfil?.plano_tipo
  const exportacaoPermitida = ['minipage','loja','essencial','equipe'].includes(String(planoAtual ?? '').trim().toLowerCase()) && !['aguardando_pagamento','bloqueado','cancelado'].includes(String(perfil?.status_acesso ?? '').trim().toLowerCase())
  const vendasPermitido = permiteIntegracoesExternas(planoAtual, perfil?.status_acesso)
  const leadsPeriodo = inicioCarregado ? leads.filter(l => l.created_at && new Date(l.created_at) >= new Date(inicioCarregado)) : leads
  const pronto = !carregando && !erro && periodoCarregado === periodo
  const topAgenda = agruparPorTitulo(eventos,'agendar_click',5,t('untitled'))

  // Exportacao (CSV / XLSX): usa SO os dados que a tela ja carregou (mesmo periodo, mesmo user_id da consulta acima) - nenhuma consulta nova.
  async function exportar(formato: 'csv' | 'xlsx') {
    if (!pronto) return
    if (!exportacaoPermitida) {
      setMenuExportar(false)
      setErroExportar('exportLocked')
      return
    }
    setMenuExportar(false)
    setErroExportar('')
    setExportando(true)
    try {
      const geradoEm = new Date()
      const inicio = inicioCarregado ? new Date(inicioCarregado) : null
      // O card "Leads capturados" da tela mostra o total historico; na exportacao os leads respeitam o periodo selecionado.
      const leadsPeriodo = inicio ? leads.filter(l => l.created_at && new Date(l.created_at) >= inicio) : leads
      const rk = (tipo: string, permitido: boolean) => ({ permitido, itens: permitido ? agruparPorTitulo(eventos, tipo, Infinity, t('untitled')) : [] })
      const dados = {
        periodo,
        periodoLabel: t(periodo),
        inicio,
        geradoEm,
        pubUrl,
        visualizacoes: totalPageViews,
        cliquesTotais,
        cliquesWhatsapp,
        taxaClique,
        leadsPermitido: permiteCatalogoWhatsapp(planoAtual),
        leads: leadsPeriodo,
        leadsTotalHistorico: leads.length,
        rankings: {
          links: rk('link_rapido_click', true),
          social: rk('social_click', true),
          destaques: rk('destaque_click', permiteDestaques(planoAtual)),
          videos: rk('video_click', permiteVideos(planoAtual)),
          catalogo: rk('catalogo_click', obterLimiteCatalogos(planoAtual) > 0),
          whatsapp: rk('whatsapp_click', permiteCatalogoWhatsapp(planoAtual)),
        },
        limiteEventos: parcial ? Math.max(1,eventos.length) : LIMITE_EVENTOS_TUDO,
        eventosCarregados: eventos.length,
        vendasExternas: montarVendasExport(
          vendasPermitido && vendas ? resumirVendas(vendas.linhas, vendas.titulos) : null,
          vendasPermitido && vendas ? cliquesVsVendas(vendas.linhas, eventos, { eventosTruncados: parcial || eventos.length >= LIMITE_EVENTOS_TUDO }, vendas.titulos) : [],
          { permitido: vendasPermitido, temConexoes: (vendas?.conexoes.total ?? 0) > 0, testes: vendas?.testes ?? 0, truncado: vendas?.truncado ?? false, limite: LIMITE_CONVERSOES, nomeProvedor: nomeDoProvedor, rotuloItem: rotuloDoItem, rotuloTipo: tipoDeItemRotulo },
        ),
      }
      const blob = formato === 'csv' ? gerarCsvBlob(dados) : await gerarXlsxBlob(dados)
      baixarArquivo(blob, montarNomeArquivo(periodo, geradoEm, formato))
    } catch (e) {
      console.error('Falha ao exportar o desempenho', e)
      setErroExportar('exportError')
      setTimeout(() => setErroExportar(''), 6000)
    } finally {
      setExportando(false)
    }
  }

  // Séries diárias/semanais/mensais derivadas somente dos eventos carregados.
  const buckets = new Map<string,{v:number;c:number;date:Date}>()
  const dates = eventos.map(e=>new Date(e.created_at)).filter(d=>Number.isFinite(d.getTime()))
  const oldest = dates.reduce((m,d)=>d<m?d:m,new Date())
  const first = inicioCarregado && !parcial ? new Date(inicioCarregado) : oldest
  const today = new Date(); const span = Math.max(0,(today.getTime()-first.getTime())/86400000)
  const monthly=span>120
  function bucketDate(d:Date){return monthly?new Date(d.getFullYear(),d.getMonth(),1):new Date(d.getFullYear(),d.getMonth(),d.getDate())}
  const cursor=bucketDate(first)
  // Avoid unbounded history; older loaded data remains in totals/rankings.
  const startLimit=new Date(today.getFullYear()-10,today.getMonth(),1)
  if(cursor<startLimit)cursor.setTime(startLimit.getTime())
  for(let i=0;cursor<=today&&i<3700;i++){
    const date=new Date(cursor);buckets.set(String(date.getTime()),{v:0,c:0,date})
    if(monthly)cursor.setMonth(cursor.getMonth()+1);else cursor.setDate(cursor.getDate()+1)
  }
  eventos.forEach(e=>{const b=buckets.get(String(bucketDate(new Date(e.created_at)).getTime()));if(b){if(e.tipo_evento==='page_view')b.v++;else b.c++}})
  const series=Array.from(buckets.values()); const max=Math.max(1,...series.map(b=>Math.max(b.v,b.c)))
  const path=(k:'v'|'c')=>series.map((b,i)=>`${i===0?'M':'L'}${12+(i/Math.max(1,series.length-1))*576},${116-b[k]/max*100}`).join(' ')
  const dateLabel=(d:Date)=>d.toLocaleDateString(idioma,monthly?{month:'short',year:'2-digit'}:{day:'numeric',month:'short'})
  const metric=(label:string,val:string,detail?:string)=><section className="crd mp43-card mp43-metric"><p className="mp43-muted">{label}</p><strong>{val}</strong>{detail&&<p className="mp43-muted">{detail}</p>}</section>
  return <div className="mp43-shell"><PainelSidebar nome={perfil?.nome_negocio} tituloMobile={t('title')}/><div className="psb-main"><main className="mp43">
    <header className="mp43-head"><div><h1>{t('title')}</h1><p className="mp43-muted">{t('subtitle')}</p></div>{exportacaoPermitida&&<div className="mp43-export"><button className="mp43-btn" type="button" aria-expanded={menuExportar} disabled={!pronto||exportando} onClick={()=>setMenuExportar(v=>!v)}>{exportando?t('exporting'):t('export')+' ▾'}</button>{menuExportar&&<div className="mp43-menu" onKeyDown={e=>{if(e.key==='Escape')setMenuExportar(false)}}><button className="mp43-btn" onClick={()=>void exportar('csv')}>CSV</button><button className="mp43-btn" onClick={()=>void exportar('xlsx')}>Excel (.xlsx)</button></div>}</div>}</header>
    {adminClientes&&<div className="mp43-actions"><Link href="/painel/desempenho/leads?aba=clientes" className="mp43-btn">{leads43b(idioma,'admin')} · {leads43b(idioma,'clients')} →</Link></div>}
    {erroExportar&&<p role="alert" className="mp43-error">{t(erroExportar as ChaveDesempenho43)}</p>}
    <nav className="mp43-tabs" aria-label={t('title')}>{(['overview','content','sales'] as const).map(x=><button key={x} type="button" aria-pressed={tab===x} className="mp43-tab" onClick={()=>setTab(x)}>{t(x)}</button>)}</nav>
    <div className="mp43-filters">{OPCOES_PERIODO.map(o=><button key={o.valor} type="button" className="mp43-btn" aria-pressed={periodo===o.valor} onClick={()=>setPeriodo(o.valor)}>{t(o.valor)}</button>)}</div>
    {carregando||(!erro&&!pronto)?<section className="crd mp43-card" role="status">{t('loading')}</section>:erro?<section className="crd mp43-card" role="alert"><p>{t('error')}</p><button className="mp43-btn" onClick={()=>void carregar()}>{t('retry')}</button></section>:<>
      {parcial&&<p role="status" className="mp43-notice">{t('partial')}</p>}
      {tab==='overview'&&<>
        <div className="mp43-metrics">{metric(t('views'),nf(totalPageViews))}{metric(t('clicks'),nf(cliquesTotais))}{metric(t('ratio'),totalPageViews?nf(Math.round(taxaClique*10)/10):'—')}</div>
        <p className="mp43-muted">{t('ratioNote')}</p>
        <section className="crd mp43-card"><h2>{t('trend')}</h2>{eventos.length===0?<p className="mp43-muted">{t('noTrend')}</p>:<><div className="mp43-legend"><span><i/>{t('views')}</span><span><i/>{t('clicks')}</span></div><svg className="mp43-chart" viewBox="0 0 600 136" role="img" aria-label={t('trend')}>
          {[16,66,116].map(y=><line key={y} x1="12" x2="588" y1={y} y2={y} stroke="#393640" strokeDasharray="4 5"/>)}<path d={path('v')} stroke="#C9FA45" strokeWidth="3" fill="none" strokeLinejoin="round"/><path d={path('c')} stroke="#A5A1B0" strokeWidth="2" fill="none" strokeLinejoin="round"/>{series.length===1&&<><circle cx="12" cy={116-series[0].v/max*100} r="4" fill="#C9FA45"/><circle cx="12" cy={116-series[0].c/max*100} r="3" fill="#A5A1B0"/></>}</svg><div className="mp43-axis"><span>{series[0]?dateLabel(series[0].date):''}</span><span>{series.length>1?dateLabel(series[series.length-1].date):''}</span></div><details className="mp43-data"><summary>{t('trend')} · {t('views')} / {t('clicks')}</summary><div className="mp43-scroll">{series.map(b=><div key={b.date.getTime()}><span>{dateLabel(b.date)}</span><span>{nf(b.v)} / {nf(b.c)}</span></div>)}</div></details></>}</section>
        <div className="mp43-rankings">{metric(t('wa'),nf(cliquesWhatsapp))}{permiteCatalogoWhatsapp(planoAtual)?<section className="crd mp43-card mp43-metric"><p className="mp43-muted">{t('leads')}</p><strong>{nf(leadsPeriodo.length)}</strong><p className="mp43-muted">{t('historical')}: {nf(leads.length)}</p>{leadsParcial&&<p className="mp43-notice">{t('leadsPartial')}</p>}<Link className="mp43-link" href="/painel/desempenho/leads">{t('manageLeads')} →</Link></section>:<CardBloqueado titulo={t('leads')} t={t}/>}</div>
        {!eventos.length&&<section className="crd mp43-card"><h2>{t('noData')}</h2><p className="mp43-muted">{t('share')}</p>{pubUrl&&<div className="mp43-actions"><button className="mp43-btn" onClick={()=>void copiarLink()}>{copiado?t('copied'):t('copy')}</button><a className="mp43-btn" href={pubUrl} target="_blank" rel="noreferrer">{t('viewPage')} ↗</a></div>}</section>}
      </>}
      {tab==='content'&&<><p className="mp43-muted">{t('clickNote')}</p><div className="mp43-rankings"><RankingCard titulo={t('links')} itens={topLinks} t={t} nf={nf}/><RankingCard titulo={t('social')} itens={topSocial} t={t} nf={nf}/>{permiteDestaques(planoAtual)?<RankingCard titulo={t('highlights')} itens={topDestaques} t={t} nf={nf}/>:<CardBloqueado titulo={t('highlights')} t={t}/>}{permiteVideos(planoAtual)?<RankingCard titulo={t('videos')} itens={topVideos} t={t} nf={nf}/>:<CardBloqueado titulo={t('videos')} t={t}/>}{obterLimiteCatalogos(planoAtual)>0?<RankingCard titulo={t('catalog')} itens={topCatalogo} t={t} nf={nf}/>:<CardBloqueado titulo={t('catalog')} t={t}/>}{permiteCatalogoWhatsapp(planoAtual)?<RankingCard titulo={t('wa')} itens={topWhatsapp} t={t} nf={nf}/>:<CardBloqueado titulo={t('wa')} t={t}/>}{topAgenda.length>0&&<RankingCard titulo={t('booking')} itens={topAgenda} t={t} nf={nf}/>}</div></>}
      {tab==='sales'&&<DesempenhoVendasExternas permitido={vendasPermitido} carregando={false} erro={vendasErro} aoTentarDeNovo={carregar} periodoLabel={t(periodo)} dados={vendas} eventos={eventos} limiteEventos={parcial?Math.max(1,eventos.length):LIMITE_EVENTOS_TUDO}/>}
    </>}
  </main></div></div>
}
