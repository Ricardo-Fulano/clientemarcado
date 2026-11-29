'use client'
import { useEffect, useState, useRef } from 'react'
import { supabase } from '../../lib/supabase'
import { CHAVE_IDIOMA, IDIOMAS, NOMES_IDIOMAS, normalizarIdioma, type Idioma } from '../../lib/i18n-global/idiomas'
import { getAgendar40B } from '../../lib/i18n-global/agendar-40b'
import { useParams, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Sun, Clock, Moon, Scissors, Sparkles, ClipboardList, ClipboardCheck, CalendarCheck, FileText, HeartPulse, ShieldPlus, Stethoscope, Check, Copy, Download, CalendarX2 } from 'lucide-react'
import { resolverTema, getTema } from '../../lib/tema-publico'
import { permiteAgendamentoAutomatico } from '../../lib/planos'

export default function Agendar() {
  const [idioma, setIdioma] = useState<Idioma>('pt-BR')
  useEffect(() => {
    let salvo: string | null = null
    try { salvo = localStorage.getItem(CHAVE_IDIOMA) } catch {}
    setIdioma(normalizarIdioma(salvo || navigator.language))
  }, [])
  const t = getAgendar40B(idioma)
  function mudarIdioma(valor: string) {
    const novo = normalizarIdioma(valor)
    setIdioma(novo)
    try { localStorage.setItem(CHAVE_IDIOMA, novo) } catch {}
  }

  const params = useParams()
  const searchParams = useSearchParams()
  // Aceita tanto /gabigasparotti/agendar quanto /@gabigasparotti/agendar (link curto do
  // minipage.pro) — mesmo perfil. IMPORTANTE: useParams() do lado do navegador pode devolver
  // o segmento ainda codificado (ex: "%40gabigasparotti" em vez de "@gabigasparotti"), por
  // isso decodificamos antes de remover o @ — sem isso, o "@" nunca era encontrado.
  const slug = decodeURIComponent((params.slug as string) || '').replace(/^@/, '')
  const [perfil, setPerfil] = useState<any>(null)
  const [servicos, setServicos] = useState<any[]>([])
  const [profissionais, setProfissionais] = useState<any[]>([])
  const [etapa, setEtapa] = useState(1)
  const [servicoId, setServicoId] = useState('')
  const [profissionalId, setProfissionalId] = useState('')
  const [dataSelecionada, setDataSelecionada] = useState('')
  const [horarioSelecionado, setHorarioSelecionado] = useState('')
  const [clienteNome, setClienteNome] = useState('')
  const [clienteTelefone, setClienteTelefone] = useState('')
  const [sucesso, setSucesso] = useState(false)
  const [erro, setErro] = useState('')
  const [loading, setLoading] = useState(false)
  const [carregandoInicial, setCarregandoInicial] = useState(true)
  const [mesAtual, setMesAtual] = useState(new Date())
  const [horariosDisponiveis, setHorariosDisponiveis] = useState<string[]>([])
  const [carregandoHorarios, setCarregandoHorarios] = useState(false)
  const consultaHorarios = useRef(0)

  useEffect(() => {
    async function carregar() {
      const { data: p } = await supabase.from('perfis_publicos').select('*').eq('slug', slug).single()
      if (!p) {
        console.error('[agendar] Perfil não encontrado para slug:', slug)
        setCarregandoInicial(false)
        setErro(t.paginaNaoEncontrada)
        return
      }
      setPerfil(p)
      // REGRAS DE PLANO: Agenda, Loja, Pro e Equipe podem receber agendamentos, conforme acesso real e RLS.
      if (!permiteAgendamentoAutomatico(p.plano_tipo)) { setCarregandoInicial(false); return }
      const { data: s } = await supabase.from('servicos').select('*').eq('user_id', p.user_id)
      setServicos(s || [])
      const { data: pr } = await supabase.from('profissionais').select('*').eq('user_id', p.user_id)
      setProfissionais(pr || [])
      const servicoParam = searchParams.get('servico')
      if (servicoParam && s && s.find((sv: any) => sv.id === servicoParam)) {
        setServicoId(servicoParam); setEtapa(2)
      }
      setCarregandoInicial(false)
    }
    carregar()
  }, [slug])

  useEffect(() => {
    if (dataSelecionada && profissionalId && servicoId) carregarHorarios()
  }, [dataSelecionada, profissionalId, servicoId])

  async function carregarHorarios() {
    const consulta = ++consultaHorarios.current
    setCarregandoHorarios(true); setHorarioSelecionado('')
    // Etapa 1: opcao somente para TESTES LOCAIS. Nao altera reservas nem RLS.
    // NUNCA publicar com o antigo INSERT aberto. Etapa 2: RPC transacional + RLS.
    if (process.env.NEXT_PUBLIC_AGENDA_DISPONIBILIDADE_SEGURA === '1') {
      try {
        const query = new URLSearchParams({ slug, data: dataSelecionada, servico_id: servicoId, profissional_id: profissionalId })
        const resp = await fetch('/api/publico/agenda-disponibilidade?' + query.toString(), { cache: 'no-store' })
        if (!resp.ok) throw new Error('Agenda indisponivel')
        const dados = await resp.json()
        if (!Array.isArray(dados.horarios)) throw new Error('Retorno invalido')
        if (consulta !== consultaHorarios.current) return
        setHorariosDisponiveis(dados.horarios.filter((h: unknown) => typeof h === 'string'))
      } catch (e) {
        console.error('[agenda] Nao foi possivel consultar horarios seguros:', e)
        if (consulta === consultaHorarios.current) { setHorariosDisponiveis([]); setErro(t.erroAoAgendar) }
      } finally { if (consulta === consultaHorarios.current) setCarregandoHorarios(false) }
      return
    }
    const servico = servicos.find(s => s.id === servicoId)
    const duracaoServico = servico?.duracao_minutos || 30
    const intervalo = perfil?.intervalo_agenda || 30
    const horaAbertura = perfil?.hora_abertura || '08:00'
    const horaFechamento = perfil?.hora_fechamento || '18:00'
    const { data: bloqueios } = await supabase.from('bloqueios').select('*').eq('user_id', perfil.user_id).eq('data', dataSelecionada)
    const bloqueiosAtivos = (bloqueios || []).filter((b: any) => !b.profissional_id || b.profissional_id === profissionalId)
    const { data: ags } = await supabase.from('agendamentos').select('data_hora, servico_id').eq('profissional_id', profissionalId).gte('data_hora', dataSelecionada + 'T00:00:00').lte('data_hora', dataSelecionada + 'T23:59:59').neq('status', 'cancelado')
    const [hAb, mAb] = horaAbertura.split(':').map(Number)
    const [hFech, mFech] = horaFechamento.split(':').map(Number)
    const inicioMin = hAb * 60 + mAb; const fimMin = hFech * 60 + mFech
    const ocupados: { inicio: number; fim: number }[] = []
    for (const ag of ags || []) {
      const d = new Date(ag.data_hora); const min = d.getHours() * 60 + d.getMinutes()
      const dur = servicos.find(s => s.id === ag.servico_id)?.duracao_minutos || 30
      ocupados.push({ inicio: min, fim: min + dur })
    }
    const horarios: string[] = []
    for (let min = inicioMin; min + duracaoServico <= fimMin; min += intervalo) {
      const conflito = ocupados.some(oc => min < oc.fim && min + duracaoServico > oc.inicio)
      if (!conflito) { const h = Math.floor(min/60).toString().padStart(2,'0'); const m = (min%60).toString().padStart(2,'0'); horarios.push(h+':'+m) }
    }
    const agora = new Date(); const antecedencia = perfil?.antecedencia_minima || 0
    const finais = horarios.filter(h => {
      const dataHorario = new Date(dataSelecionada + 'T' + h + ':00')
      if ((dataHorario.getTime() - agora.getTime()) / 60000 < antecedencia) return false
      const [hh, mm] = h.split(':').map(Number); const minHorario = hh * 60 + mm
      return !bloqueiosAtivos.some((b: any) => {
        const [bhi, bmi] = b.hora_inicio.split(':').map(Number); const [bhf, bmf] = b.hora_fim.split(':').map(Number)
        return minHorario < bhf * 60 + bmf && minHorario + duracaoServico > bhi * 60 + bmi
      })
    })
    if (consulta === consultaHorarios.current) { setHorariosDisponiveis(finais); setCarregandoHorarios(false) }
  }

  function aplicarMascaraTelefone(valor: string) {
    const nums = valor.replace(/\D/g, '').slice(0, 11)
    if (nums.length > 10) return '(' + nums.slice(0,2) + ') ' + nums.slice(2,7) + '-' + nums.slice(7)
    if (nums.length > 6) return '(' + nums.slice(0,2) + ') ' + nums.slice(2,6) + '-' + nums.slice(6)
    if (nums.length > 2) return '(' + nums.slice(0,2) + ') ' + nums.slice(2)
    if (nums.length > 0) return '(' + nums
    return ''
  }

  async function handleAgendar() {
    setErro('')
    if (!permiteAgendamentoAutomatico(perfil?.plano_tipo)) { setErro(t.agendaNaoDisponivel); return }
    if (!clienteNome) { setErro(t.informeSeuNome); return }
    if (!clienteTelefone || clienteTelefone.replace(/\D/g,'').length < 10) { setErro(t.informeSeuWhatsapp); return }
    // O preço precisa ser persistido junto ao agendamento, não consultado depois
    // no cadastro do serviço (que pode ser reajustado).
    const servicoEscolhido = servicos.find(s => s.id === servicoId)
    if (!servicoEscolhido || !profissionalId || !dataSelecionada || !horarioSelecionado) {
      setErro(t.selecioneDataEHorario); return
    }
    const precoSelecionado = servicoEscolhido.preco
    const valorHistorico = precoSelecionado === null || precoSelecionado === undefined || precoSelecionado === ''
      ? null : Number(precoSelecionado)
    if (valorHistorico !== null && (!Number.isFinite(valorHistorico) || valorHistorico < 0)) {
      setErro(t.erroAoAgendar); return
    }
    setLoading(true)
    if (process.env.NEXT_PUBLIC_AGENDA_CONFIRMACAO_SEGURA === '1') {
      try {
        const resposta = await fetch('/api/publico/agenda-confirmar', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            slug, servico_id: servicoId, profissional_id: profissionalId,
            data: dataSelecionada, horario: horarioSelecionado,
            cliente_nome: clienteNome, cliente_telefone: clienteTelefone,
          }),
        })
        if (!resposta.ok) {
          setLoading(false)
          if (resposta.status === 409) {
            setErro(t.conflict)
            setEtapa(3)
            await carregarHorarios()
          } else {
            setErro(t.erroAoAgendar)
          }
          return
        }
      } catch {
        setLoading(false)
        setErro(t.erroAoAgendar)
        return
      }
    } else {
      // Caminho anterior preservado somente enquanto a transicao de RPC/RLS nao termina.
      // NAO publicar com ele aberto: desligar INSERT anon apos migrar o fluxo.
      const { error } = await supabase.from('agendamentos').insert({
        user_id: perfil.user_id, servico_id: servicoId, profissional_id: profissionalId,
        data_hora: dataSelecionada + 'T' + horarioSelecionado + ':00',
        cliente_nome: clienteNome, cliente_telefone: clienteTelefone,
        valor: valorHistorico,
      })
      if (error) { setLoading(false); setErro(t.erroAoAgendar); return }
    }
    setLoading(false)
    setSucesso(true)
    // Notificacao (best-effort): se falhar, nao afeta o agendamento, que ja foi criado acima
    fetch('/api/publico/notificar-agendamento', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: perfil.user_id, servico_id: servicoId, profissional_id: profissionalId, data_hora: dataSelecionada + 'T' + horarioSelecionado + ':00', cliente_nome: clienteNome }),
    }).catch(() => {})
  }

  function baixarAgendaICS() {
    const inicio = new Date(dataSelecionada + 'T' + horarioSelecionado + ':00')
    const fim = new Date(inicio.getTime() + (servicoSelecionado?.duracao_minutos || 30) * 60000)
    const fmt = (d: Date) => d.toISOString().replace(/[-:]/g,'').split('.')[0] + 'Z'
    const ics = ['BEGIN:VCALENDAR','VERSION:2.0','BEGIN:VEVENT','DTSTART:'+fmt(inicio),'DTEND:'+fmt(fim),
      'SUMMARY:'+(servicoSelecionado?.nome||'')+' - '+(perfil?.nome_negocio||''),
      'DESCRIPTION:Profissional: '+(profissionalSelecionado?.nome||''),
      'END:VEVENT','END:VCALENDAR'].join('\r\n')
    const blob = new Blob([ics],{type:'text/calendar'})
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href=url; a.download='agendamento.ics'; a.click()
    URL.revokeObjectURL(url)
  }

// ✅ Gera PDF premium via window.open (mesma estratégia do PDF de orçamento)
  function baixarConfirmacaoPDF() {
    const nomeCliente = clienteNome || t.cliente
    const dataFormatada = formatarData(dataSelecionada)
    const dataEmissao = new Date().toLocaleDateString(idioma, { day: '2-digit', month: '2-digit', year: 'numeric' })
    const horaEmissao = new Date().toLocaleTimeString(idioma, { hour: '2-digit', minute: '2-digit' })
    const agora = new Date().toLocaleString(idioma, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    const nomeNegocio = perfil?.nome_negocio || t.estabelecimento
    const endereco = perfil?.endereco || ''
    const wppRaw = (perfil?.whatsapp || '').replace(/\D/g, '')
    const whatsapp = wppRaw ? `(${wppRaw.slice(0,2)}) ${wppRaw.slice(2,7)}-${wppRaw.slice(7)}` : ''
    const servNome = servicoSelecionado?.nome || ''
    const profNome = profissionalSelecionado?.nome || ''
    const precoRaw = servicoSelecionado?.preco
    const valor = formatarPreco(precoRaw)
    const nomeArquivo = 'confirmacao-agendamento-' + nomeCliente.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,'-').replace(/[^a-z0-9-]/g,'') + '-' + dataSelecionada

    const esc = (valor: unknown) => String(valor??'').replace(/[&<>"']/g,c=>(({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'} as Record<string,string>)[c]||c))
    const html = `<!DOCTYPE html>
<html lang="${idioma}">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${t.comprovanteDeAgendamento} - ${esc(nomeNegocio)}</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;background:#fff;color:#1E293B;font-size:14px;line-height:1.5}
  @media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
  .page{max-width:800px;margin:0 auto;padding:0}
  .hdr{background:linear-gradient(135deg,#EC4899 0%,#D946EF 50%,#8B5CF6 100%);padding:32px 40px;position:relative;overflow:hidden}
  .hdr::after{content:'';position:absolute;top:-60px;right:-60px;width:200px;height:200px;border-radius:50%;background:rgba(255,255,255,.05)}
  .hdr::before{content:'';position:absolute;bottom:-40px;left:40px;width:120px;height:120px;border-radius:50%;background:rgba(255,255,255,.04)}
  .hdr-inner{position:relative;z-index:1;display:flex;justify-content:space-between;align-items:flex-start;gap:20px}
  .hdr-left h1{font-size:26px;font-weight:800;color:#fff;letter-spacing:-0.03em;margin-bottom:3px}
  .hdr-left .doc-type{font-size:13px;color:rgba(255,255,255,.65);font-weight:500;margin-bottom:12px}
  .hdr-right{text-align:right;flex-shrink:0}
  .hdr-right .doc-label{font-size:10px;font-weight:700;color:rgba(255,255,255,.5);text-transform:uppercase;letter-spacing:.08em;margin-bottom:4px}
  .hdr-right .doc-date{font-size:14px;font-weight:700;color:#fff}
  .hdr-right .doc-time{font-size:11px;color:rgba(255,255,255,.5);margin-top:2px}
  .status-badge{display:inline-flex;align-items:center;gap:6px;padding:5px 14px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:.04em;margin-top:10px;background:rgba(255,255,255,.22);color:#fff;border:1px solid rgba(255,255,255,.35)}
  .status-dot{width:6px;height:6px;border-radius:50%;background:#fff;flex-shrink:0}
  .body{padding:0 40px 40px}
  .section{margin-top:28px}
  .section-title{font-size:10px;font-weight:700;color:#94A3B8;text-transform:uppercase;letter-spacing:.1em;margin-bottom:10px;padding-bottom:6px;border-bottom:1.5px solid #E2E8F0}
  .highlight-box{background:linear-gradient(135deg,#FDF2F8,#FAF5FF);border:1.5px solid #FBCFE8;border-radius:14px;padding:20px 24px;display:flex;justify-content:space-between;align-items:center;gap:16px}
  .hl-label{font-size:10px;font-weight:700;color:#DB2777;text-transform:uppercase;letter-spacing:.08em;margin-bottom:4px}
  .hl-value{font-size:22px;font-weight:900;color:#1E293B;letter-spacing:-0.02em}
  .hl-sub{font-size:12px;color:#8B5CF6;margin-top:3px;font-weight:600}
  .valor-label{font-size:10px;font-weight:700;color:#DB2777;text-transform:uppercase;letter-spacing:.08em;margin-bottom:2px;text-align:right}
  .valor-value{font-size:22px;font-weight:900;color:#DB2777;text-align:right}
  .info-grid{display:grid;grid-template-columns:1fr 1fr;gap:0;border:1px solid #E2E8F0;border-radius:12px;overflow:hidden}
  .info-cell{padding:14px 18px;border-bottom:1px solid #F1F5F9}
  .info-cell:nth-last-child(-n+2){border-bottom:none}
  .info-cell:nth-child(odd){border-right:1px solid #F1F5F9}
  .info-label{font-size:10px;font-weight:700;color:#94A3B8;text-transform:uppercase;letter-spacing:.08em;margin-bottom:4px}
  .info-value{font-size:14px;font-weight:700;color:#1E293B}
  .info-value.purple{color:#8B5CF6}
  .info-value.blue{color:#DB2777}
  .info-value.green{color:#DB2777}
  .estab-box{background:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;padding:18px 20px}
  .estab-nome{font-size:15px;font-weight:800;color:#1E293B;margin-bottom:10px}
  .estab-row{font-size:12px;color:#475569;margin-bottom:5px;display:flex;align-items:flex-start;gap:6px}
  .obs-box{background:#FDF2F8;border:1px solid #FBCFE8;border-radius:10px;padding:14px 18px}
  .obs-text{font-size:12px;color:#9D174D;line-height:1.6}
  .footer{margin-top:32px;padding:16px 40px;background:#F8FAFC;border-top:1.5px solid #E2E8F0;display:flex;justify-content:space-between;align-items:center}
  .footer-brand{font-size:12px;font-weight:700;color:#8B5CF6}
  .footer-right{font-size:11px;color:#94A3B8;text-align:right}
  @media print{
    body{margin:0}
    .page{max-width:100%}
    @page{margin:10mm;size:A4}
  }
</style>
</head>
<body>
<div class="page">
  <div class="hdr">
    <div class="hdr-inner">
      <div class="hdr-left">
        <h1>${esc(nomeNegocio)}</h1>
        <div class="doc-type">${t.comprovanteDeAgendamento}</div>
        <span class="status-badge"><span class="status-dot"></span>${t.agendamentoConfirmado}</span>
      </div>
      <div class="hdr-right">
        <div class="doc-label">${t.emitidoEm}</div>
        <div class="doc-date">${esc(dataEmissao)}</div>
        <div class="doc-time">${esc(horaEmissao)}</div>
      </div>
    </div>
  </div>

  <div class="body">

    <div class="section">
      <div class="section-title">${t.dataEHorarioDoAtendimento}</div>
      <div class="highlight-box">
        <div>
          <div class="hl-label">${t.dataEHorario}</div>
          <div class="hl-value">${esc(dataFormatada)} \u00b7 ${esc(horarioSelecionado)}</div>
          <div class="hl-sub">${esc(servNome)}</div>
        </div>
        ${valor ? `<div><div class="valor-label">${t.valor}</div><div class="valor-value">${esc(valor)}</div></div>` : ''}
      </div>
    </div>

    <div class="section">
      <div class="section-title">${t.informacoesDoAgendamento}</div>
      <div class="info-grid">
        <div class="info-cell">
          <div class="info-label">${t.cliente}</div>
          <div class="info-value">${esc(nomeCliente)}</div>
        </div>
        <div class="info-cell">
          <div class="info-label">${t.whatsapp}</div>
          <div class="info-value">${esc(clienteTelefone || '\u2014')}</div>
        </div>
        <div class="info-cell">
          <div class="info-label">${t.servico}</div>
          <div class="info-value purple">${esc(servNome)}</div>
        </div>
        <div class="info-cell">
          <div class="info-label">${t.profissional}</div>
          <div class="info-value">${esc(profNome || '\u2014')}</div>
        </div>
        <div class="info-cell">
          <div class="info-label">${t.data}</div>
          <div class="info-value blue">${esc(dataFormatada)}</div>
        </div>
        <div class="info-cell">
          <div class="info-label">${t.horario}</div>
          <div class="info-value blue">${esc(horarioSelecionado)}</div>
        </div>
        ${valor ? `<div class="info-cell" style="grid-column:1/-1">
          <div class="info-label">${t.valorDoServico}</div>
          <div class="info-value green">${esc(valor)}</div>
        </div>` : ''}
      </div>
    </div>

    <div class="section">
      <div class="section-title">${t.estabelecimento}</div>
      <div class="estab-box">
        <div class="estab-nome">${esc(nomeNegocio)}</div>
        ${endereco ? `<div class="estab-row"><span>\ud83d\udccd</span><span>${esc(endereco)}</span></div>` : ''}
        ${whatsapp ? `<div class="estab-row"><span>\ud83d\udcf1</span><span>${esc(whatsapp)}</span></div>` : ''}
      </div>
    </div>

    <div class="section">
      <div class="obs-box">
        <div class="obs-text">\u2139\ufe0f ${t.receiptNote}</div>
      </div>
    </div>

    <div class="section" style="margin-top:36px">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:40px">
        <div>
          <div style="border-top:1.5px solid #CBD5E1;padding-top:8px">
            <div style="font-size:11px;color:#94A3B8">${esc(nomeNegocio)}</div>
            <div style="font-size:10px;color:#CBD5E1;margin-top:2px">${t.assinaturaCarimbo}</div>
          </div>
        </div>
        <div>
          <div style="border-top:1.5px solid #CBD5E1;padding-top:8px">
            <div style="font-size:11px;color:#94A3B8">${esc(nomeCliente)}</div>
            <div style="font-size:10px;color:#CBD5E1;margin-top:2px">${t.assinaturaDoCliente}</div>
          </div>
        </div>
      </div>
    </div>

  </div>

  <div class="footer">
    <div class="footer-brand">MiniPage Pro \u00b7 ${t.generated} ${esc(agora)}</div>
    <div class="footer-right">${t.receiptDisclaimer}</div>
  </div>
</div>
</body>
</html>`

    const iframe = document.createElement('iframe')
    iframe.style.position = 'fixed'
    iframe.style.right = '0'
    iframe.style.bottom = '0'
    iframe.style.width = '0'
    iframe.style.height = '0'
    iframe.style.border = '0'
    iframe.style.opacity = '0'
    document.body.appendChild(iframe)
    const doc = iframe.contentDocument || iframe.contentWindow?.document
    if (!doc) { document.body.removeChild(iframe); return }
    doc.open()
    doc.write(html)
    doc.close()
    setTimeout(() => {
      iframe.contentWindow?.focus()
      iframe.contentWindow?.print()
      setTimeout(() => { if (document.body.contains(iframe)) document.body.removeChild(iframe) }, 2000)
    }, 600)
  }


  const tema = getTema(resolverTema(perfil?.public_theme || perfil?.tema_publico || perfil?.tema_cor || 'modelo2'))
  const G = tema.accent
  // Escolhe texto de alto contraste sem alterar a cor de destaque do tema.
  const rgb = /^#[0-9a-f]{6}$/i.test(G) ? [1,3,5].map(i=>parseInt(G.slice(i,i+2),16)/255) : null
  const luminancia = rgb ? rgb.map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4).reduce((acc,c,i)=>acc+c*[.2126,.7152,.0722][i],0) : null
  const textoAcao = luminancia===null ? tema.btnText : luminancia>.179 ? '#000000' : '#FFFFFF'
  const formatarPreco = (preco: unknown) => preco===null||preco===undefined||preco===''||!Number.isFinite(Number(preco)) ? t.consult : new Intl.NumberFormat(idioma,{style:'currency',currency:'BRL'}).format(Number(preco))
  const profissionaisElegiveis = servicos.find(s=>s.id===servicoId)?.profissionais_ids?.length>0 ? profissionais.filter(p=>(servicos.find(s=>s.id===servicoId)?.profissionais_ids||[]).includes(p.id)) : profissionais
  const cor = tema.accent
  const servicoSelecionado = servicos.find(s => s.id === servicoId)
  const profissionalSelecionado = profissionais.find(p => p.id === profissionalId)
  const todayStr = new Date().toISOString().split('T')[0]
  const linkWppEstabelecimento = perfil?.whatsapp
    ? 'https://wa.me/55' + perfil.whatsapp.replace(/\D/g,'') + '?text=' + encodeURIComponent(t.contactMessage)
    : null
  const hoje = new Date(); hoje.setHours(0,0,0,0)
  const diasNoMes = new Date(mesAtual.getFullYear(), mesAtual.getMonth()+1, 0).getDate()
  const primeiroDiaMes = new Date(mesAtual.getFullYear(), mesAtual.getMonth(), 1).getDay()
  const diasFunc: number[] = perfil?.dias_funcionamento || [1,2,3,4,5,6]

  function isDiaDisponivel(dia: number) {
    const data = new Date(mesAtual.getFullYear(), mesAtual.getMonth(), dia)
    return data >= hoje && diasFunc.includes(data.getDay())
  }
  function formatarData(dataStr: string) { if(!dataStr)return ''; return new Date(dataStr+'T12:00:00').toLocaleDateString(idioma,{day:'2-digit',month:'2-digit',year:'numeric'}) }
  function formatarDataExtenso(dataStr: string) {
    const [ano,mes,dia]=dataStr.split('-')
    return new Date(parseInt(ano),parseInt(mes)-1,parseInt(dia)).toLocaleDateString(idioma,{weekday:'long',day:'2-digit',month:'long'})
  }

  const horariosManha = horariosDisponiveis.filter(h => parseInt(h) < 12)
  const horariosTarde = horariosDisponiveis.filter(h => parseInt(h) >= 12 && parseInt(h) < 18)
  const horariosNoite = horariosDisponiveis.filter(h => parseInt(h) >= 18)
  const nomeEtapas = [t.atendimento,t.profissional,t.dataEHorario,t.seusDados]

  const css = `
    *{box-sizing:border-box;margin:0;padding:0}
    html,body{overflow-x:hidden;width:100%;max-width:100%}
    .page{min-height:100vh;background:radial-gradient(ellipse at top,${tema.soft},transparent 50%),${tema.bg};color:${tema.text};font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
    .header{border-bottom:1px solid ${tema.cardBorder};padding:14px 20px;display:flex;align-items:center;background:${tema.headerBg};backdrop-filter:blur(20px);position:sticky;top:0;z-index:10}
    .header-back{color:${tema.textMuted};text-decoration:none;font-size:14px;display:flex;align-items:center;gap:4px;min-width:60px;font-weight:500;transition:color .15s}
    .header-back:hover{color:${tema.textMuted}}
    .header-title{flex:1;text-align:center;font-size:15px;font-weight:800;color:${tema.text};letter-spacing:-0.01em}
    .header-spacer{min-width:60px}
    .container{max-width:680px;margin:0 auto;padding:24px 16px 60px}
    .container-wide{max-width:980px;margin:0 auto;padding:24px 16px 60px}
    @media(min-width:768px){.container{padding:40px 32px 100px;max-width:720px}.container-wide{padding:40px 32px 100px;max-width:1040px}}
    .steps-wrap{margin-bottom:28px}
    .steps-track{display:flex;align-items:center;margin-bottom:10px}
    .step-dot{width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;flex-shrink:0;transition:all .2s}
    .step-dot.done{background:${G};color:${tema.btnText};box-shadow:0 0 16px ${tema.glow}}
    .step-dot.active{background:${G};color:${tema.btnText};box-shadow:0 0 20px ${tema.glow}}
    .step-dot.idle{background:${tema.surface2};color:${tema.textMuted};border:1px solid ${tema.cardBorder}}
    .step-line{flex:1;height:2px;margin:0 6px;border-radius:1px;transition:background .2s}
    .step-labels{display:flex;justify-content:space-between}
    .step-label{font-size:10px;letter-spacing:.02em}
    .section-title{font-size:22px;font-weight:800;color:${tema.text};letter-spacing:-0.03em;margin-bottom:6px}
    .section-sub{font-size:14px;color:${tema.textMuted};margin-bottom:24px;line-height:1.5}
    .servico-list{display:flex;flex-direction:column;gap:10px}
    .servico-card{display:flex;align-items:center;gap:16px;background:radial-gradient(circle at top left,${tema.soft},transparent 55%),${tema.card};border:1.5px solid ${tema.cardBorder};border-radius:16px;padding:18px 16px 18px 20px;cursor:pointer;text-align:left;width:100%;position:relative;overflow:hidden;transition:all .18s;-webkit-tap-highlight-color:transparent}
    .servico-card:hover{border-color:${tema.border};box-shadow:0 8px 32px rgba(0,0,0,.28),0 0 0 1px ${tema.soft};transform:translateY(-1px)}
    .servico-card.sel{border-color:${tema.accent};box-shadow:0 0 0 1px ${tema.glow},0 10px 36px ${tema.soft};background:radial-gradient(circle at top left,${tema.soft},transparent 55%),${tema.card}}
    .servico-accent{position:absolute;top:0;left:0;bottom:0;width:3px;background:${G};border-radius:0 2px 2px 0}
    .servico-icon{width:46px;height:46px;border-radius:13px;background:${tema.soft};border:1px solid ${tema.border};display:flex;align-items:center;justify-content:center;flex-shrink:0}
    .servico-nome{font-weight:700;font-size:15px;color:${tema.text};margin-bottom:3px;line-height:1.3}
    .servico-desc{font-size:12px;color:${tema.textMuted};margin-bottom:7px;line-height:1.5}
    .servico-meta{display:flex;align-items:center;gap:8px;font-size:12px;color:${tema.textMuted}}
    .servico-meta-sep{width:3px;height:3px;border-radius:50%;background:${tema.cardBorder};flex-shrink:0}
    .servico-preco{color:${tema.accent};font-weight:700;font-size:13px}
    .servico-dur{display:flex;align-items:center;gap:3px;color:${tema.textMuted}}
    .servico-arrow{width:28px;height:28px;border-radius:8px;background:${tema.soft};border:1px solid ${tema.border};display:flex;align-items:center;justify-content:center;flex-shrink:0;color:${tema.accent};font-size:16px;transition:all .15s}
    .servico-card:hover .servico-arrow{background:${tema.soft};border-color:${tema.glow}}
    .prof-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin-bottom:24px}
    @media(min-width:480px){.prof-grid{grid-template-columns:repeat(3,1fr)}}
    @media(min-width:768px){.prof-grid{grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:14px}}
    .prof-card{display:flex;flex-direction:column;align-items:center;gap:12px;background:radial-gradient(circle at top,${tema.soft},transparent 60%),${tema.card};border:1px solid ${tema.cardBorder};border-radius:18px;padding:24px 16px;cursor:pointer;text-align:center;transition:all .18s;-webkit-tap-highlight-color:transparent}
    .prof-card:hover{border-color:${tema.glow};transform:translateY(-2px);box-shadow:0 8px 32px rgba(0,0,0,.25)}
    .prof-card.sel{border-color:${tema.accent};box-shadow:0 0 0 1px ${tema.border},0 8px 32px ${tema.border};background:radial-gradient(circle at top,${tema.soft},transparent 60%),${tema.card}}
    .prof-avatar-img{width:72px;height:72px;border-radius:50%;object-fit:cover}
    .prof-avatar-letra{width:72px;height:72px;border-radius:50%;background:${tema.soft};display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:800;color:${tema.accent}}
    .prof-nome{font-size:14px;font-weight:700;color:${tema.text};margin-bottom:3px}
    .prof-cargo{font-size:12px;color:${tema.textMuted}}
    .resumo-strip{display:grid;grid-template-columns:repeat(2,1fr);background:radial-gradient(circle at top left,${tema.soft},transparent 60%),${tema.card};border:1px solid ${tema.cardBorder};border-radius:16px;padding:16px 20px;margin-bottom:18px;gap:12px}
    @media(min-width:768px){.resumo-strip{grid-template-columns:repeat(4,1fr)}}
    .resumo-label{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:${tema.textMuted};margin-bottom:4px}
    .resumo-valor{font-size:13px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .etapa3-cols{display:flex;flex-direction:column;gap:14px;margin-bottom:16px}
    @media(min-width:768px){.etapa3-cols{display:grid;grid-template-columns:1fr 1fr;gap:18px;align-items:start}}
    .cal-wrap{background:radial-gradient(circle at top left,${tema.soft},transparent 60%),${tema.card};border:1px solid ${tema.cardBorder};border-radius:18px;padding:20px}
    .cal-header{display:flex;align-items:center;justify-content:space-between;margin-bottom:16px}
    .cal-nav{background:${tema.surface2};border:1px solid ${tema.cardBorder};border-radius:10px;padding:8px 16px;color:${tema.textMuted};cursor:pointer;font-size:16px;line-height:1;transition:all .15s;-webkit-tap-highlight-color:transparent}
    .cal-nav:hover{border-color:${tema.glow};color:${tema.text}}
    .cal-mes{font-weight:700;font-size:14px;text-transform:capitalize;color:${tema.text}}
    .cal-dow{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;margin-bottom:8px}
    .cal-dow-label{text-align:center;font-size:11px;font-weight:700;color:${tema.cardBorder};padding:4px 0}
    .cal-days{display:grid;grid-template-columns:repeat(7,1fr);gap:3px}
    .dia{padding:10px 2px;border-radius:10px;font-size:13px;font-weight:500;cursor:default;border:1px solid transparent;text-align:center;background:transparent;color:${tema.cardBorder};transition:all .15s;-webkit-tap-highlight-color:transparent;font-family:inherit}
    .dia.disp{color:${tema.textMuted};background:${tema.mode === 'light' ? 'rgba(0,0,0,.035)' : 'rgba(255,255,255,.04)'};cursor:pointer;font-weight:600}
    .dia.disp:hover{background:${tema.soft};color:${tema.text};border-color:${tema.border}}
    .dia.hoje{border-color:${tema.border};color:${tema.accent};font-weight:700}
    .dia.sel{background:${G}!important;color:${tema.btnText}!important;border-color:transparent!important;font-weight:700;box-shadow:0 4px 12px ${tema.glow}}
    .horarios-wrap{background:radial-gradient(circle at top left,${tema.soft},transparent 60%),${tema.card};border:1px solid ${tema.cardBorder};border-radius:18px;padding:20px;min-height:200px}
    .horarios-data-label{font-size:13px;font-weight:600;color:${tema.textMuted};margin-bottom:16px;padding-bottom:14px;border-bottom:1px solid ${tema.cardBorder};text-transform:capitalize}
    .periodo-label-row{display:flex;align-items:center;gap:5px;margin-bottom:8px}
    .periodo-label{font-size:10px;font-weight:700;color:${tema.textMuted};text-transform:uppercase;letter-spacing:.09em}
    .horarios-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:16px}
    @media(min-width:400px){.horarios-grid{grid-template-columns:repeat(4,1fr)}}
    .h-btn{padding:12px 4px;border-radius:10px;font-size:14px;font-weight:600;cursor:pointer;border:1px solid ${tema.cardBorder};text-align:center;background:${tema.surface2};color:${tema.textMuted};transition:all .15s;width:100%;font-family:inherit;-webkit-tap-highlight-color:transparent}
    .h-btn:hover{border-color:${tema.border};color:${tema.text};background:${tema.soft}}
    .h-btn.sel{background:${G};border-color:transparent;color:${tema.btnText};box-shadow:0 0 0 2px ${tema.glow}}
    .nav-row{display:flex;gap:10px}
    .btn-voltar{flex:1;background:${tema.surface2};border:1px solid ${tema.cardBorder};border-radius:14px;padding:14px;font-size:14px;font-weight:600;color:${tema.textMuted};cursor:pointer;transition:all .15s;font-family:inherit;-webkit-tap-highlight-color:transparent}
    .btn-voltar:hover{border-color:${tema.cardBorder};color:${tema.textMuted}}
    .btn-continuar{flex:2;border:none;border-radius:14px;padding:14px;font-size:15px;font-weight:700;cursor:pointer;font-family:inherit;transition:all .2s;-webkit-tap-highlight-color:transparent}
    .btn-continuar.on{background:${G};color:${tema.btnText};box-shadow:0 8px 24px ${tema.glow}}
    .btn-continuar.off{background:${tema.soft};color:${tema.cardBorder};cursor:not-allowed}
    .btn-confirmar{flex:2;background:${G};border:none;border-radius:14px;padding:14px;font-size:15px;font-weight:700;color:${tema.btnText};cursor:pointer;box-shadow:0 8px 24px ${tema.glow};font-family:inherit;transition:opacity .15s;-webkit-tap-highlight-color:transparent}
    .btn-link-voltar{font-size:13px;color:${tema.textMuted};background:none;border:none;cursor:pointer;padding:4px 0;font-family:inherit;transition:color .15s}
    .btn-link-voltar:hover{color:${tema.textMuted}}
    .input-field{width:100%;background:${tema.surface2};border:1px solid ${tema.cardBorder};border-radius:14px;padding:14px 16px;color:${tema.text};font-size:16px;outline:none;box-sizing:border-box;transition:border-color .15s,box-shadow .15s;font-family:inherit}
    .input-field:focus{border-color:${tema.accent};box-shadow:0 0 0 3px ${tema.soft}}
    .input-field::placeholder{color:${tema.cardBorder}}
    .input-label{font-size:11px;font-weight:700;color:${tema.textMuted};text-transform:uppercase;letter-spacing:.08em;display:block;margin-bottom:8px}
    .resumo-card{background:radial-gradient(circle at top left,${tema.soft},transparent 50%),${tema.card};border:1px solid ${tema.cardBorder};border-radius:18px;padding:20px 22px;margin-bottom:24px}
    .resumo-card-title{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.10em;color:${tema.textMuted};margin-bottom:16px}
    .resumo-row{display:flex;justify-content:space-between;align-items:center}
    .resumo-row-label{font-size:13px;color:${tema.textMuted}}
    .resumo-row-valor{font-size:13px;font-weight:700}
    .resumo-divider{border:none;border-top:1px solid ${tema.cardBorder};margin:10px 0}
    .sucesso-wrap{min-height:100vh;background:radial-gradient(ellipse at top,${tema.soft},transparent 50%),${tema.bg};display:flex;align-items:center;justify-content:center;padding:24px;font-family:inherit}
    .sucesso-inner{max-width:460px;width:100%;text-align:center}
    .sucesso-icon{width:72px;height:72px;border-radius:50%;background:rgba(34,197,94,.10);border:1px solid rgba(34,197,94,.25);display:flex;align-items:center;justify-content:center;margin:0 auto 24px;font-size:32px}
    .sucesso-title{font-size:24px;font-weight:800;color:${tema.text};letter-spacing:-0.03em;margin-bottom:8px}
    .sucesso-sub{font-size:14px;color:${tema.textMuted};margin-bottom:28px;line-height:1.7}
    .sucesso-actions{display:flex;flex-direction:column;gap:10px}
    .btn-wpp{display:inline-flex;align-items:center;justify-content:center;gap:8px;background:#25D366;color:#fff;font-weight:700;padding:14px 28px;border-radius:14px;text-decoration:none;font-size:14px;transition:opacity .15s}
    .btn-ics{display:inline-flex;align-items:center;justify-content:center;gap:8px;background:${tema.surface2};color:${tema.textMuted};font-weight:600;padding:14px 28px;border-radius:14px;font-size:14px;border:1px solid ${tema.cardBorder};cursor:pointer;font-family:inherit}
    .btn-pdf{display:inline-flex;align-items:center;justify-content:center;gap:8px;background:linear-gradient(135deg,${tema.border},${tema.soft});color:${tema.accent2};font-weight:700;padding:14px 28px;border-radius:14px;font-size:14px;border:1px solid ${tema.border};cursor:pointer;font-family:inherit;transition:all .18s}
    .btn-pdf:hover{background:linear-gradient(135deg,${tema.glow},${tema.border});border-color:${tema.accent}}
    .btn-inicio{display:inline-flex;align-items:center;justify-content:center;background:${G};color:${tema.btnText};font-weight:700;padding:14px 28px;border-radius:14px;text-decoration:none;font-size:14px;box-shadow:0 8px 24px ${tema.border}}
    .erro-msg{font-size:13px;color:#EF4444;margin-top:10px}
    .horarios-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:140px;gap:8px}
    .horarios-placeholder{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:160px;gap:10px}
    /* 40B — visual da agenda pública, baseado exclusivamente no tema da slug. */
    .page,.sucesso-wrap{background:${tema.bg};color:${tema.text};min-height:100dvh;line-height:1.5}
    .page button,.sucesso-wrap button,.page select{font-family:inherit;font-size:inherit}
    .header{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr) minmax(0,1fr);gap:12px;max-width:none;padding:14px clamp(12px,4vw,40px);background:${tema.headerBg};border-bottom:1px solid ${tema.cardBorder}}
    .header-back{min-width:0;min-height:44px;justify-self:start;gap:7px;color:${tema.text};font-size:14px;overflow-wrap:anywhere}
    .header-title{font-size:16px;font-weight:700;overflow-wrap:anywhere;line-height:1.3}
    .header-sub{display:block;font-size:12px;color:${tema.textMuted};font-weight:400;margin-top:4px}
    .header-spacer{min-width:0;justify-self:end;color:${tema.textMuted}}
    .container,.container-wide{padding:28px 18px 32px;max-width:740px;min-width:0}
    .container-wide{max-width:980px}
    .steps-wrap{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));margin:0 0 32px;gap:8px;list-style:none}
    .step-item{position:relative;min-width:0;display:flex;flex-direction:column;align-items:center;gap:7px;text-align:center}
    .step-item:not(:last-child)::after{content:'';position:absolute;top:15px;left:calc(50% + 22px);width:calc(100% - 36px);height:1px;background:${tema.cardBorder}}
    .step-item.complete:not(:last-child)::after{background:${tema.accent}}
    .step-dot{width:32px;height:32px;font-size:13px;box-shadow:none!important}
    .step-dot.active,.step-dot.done{background:${G};color:${textoAcao}}
    .step-dot.idle{color:${tema.textMuted};background:${tema.surface2}}
    .step-label{font-size:11px;line-height:1.3;color:${tema.textMuted};overflow-wrap:break-word;hyphens:auto;letter-spacing:0}
    .step-item.current .step-label{color:${tema.text};font-weight:700}
    .section-title{font-size:clamp(24px,4vw,34px);font-weight:750;line-height:1.2;letter-spacing:-.035em;margin-bottom:8px;overflow-wrap:break-word}
    .section-sub{font-size:14px;color:${tema.textMuted};margin-bottom:22px;line-height:1.5}
    .servico-list{gap:9px}
    .servico-card,.prof-card,.cal-wrap,.horarios-wrap,.resumo-card,.resumo-strip{background:${tema.card};border:1px solid ${tema.cardBorder};box-shadow:none;border-radius:16px;min-width:0}
    .servico-card{padding:15px;gap:12px;min-height:78px;align-items:center}
    .servico-card.sel,.prof-card.sel{background:${tema.card};border-color:${tema.accent};box-shadow:0 0 0 1px ${tema.accent}}
    .servico-card:hover,.prof-card:hover{border-color:${tema.accent};box-shadow:none;transform:none}
    .servico-accent{display:none}
    .servico-icon{width:44px;height:44px;border:0;background:${tema.soft};border-radius:12px}
    .servico-nome{font-size:16px;line-height:1.35;margin-bottom:4px;overflow-wrap:anywhere}
    .servico-desc{margin:3px 0 6px;font-size:13px;overflow-wrap:anywhere}
    .servico-meta{flex-wrap:wrap;gap:8px;font-size:13px}
    .servico-preco{font-size:15px;font-weight:750;color:${tema.text};white-space:normal;overflow-wrap:anywhere}
    .servico-arrow,.servico-card:hover .servico-arrow{width:24px;height:32px;background:transparent;border:0;color:${tema.textMuted};font-size:24px}
    .prof-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
    .prof-card{padding:18px 12px;gap:10px;min-width:0}
    .prof-nome,.prof-cargo{overflow-wrap:anywhere}
    .resumo-strip{grid-template-columns:repeat(2,minmax(0,1fr));padding:15px;gap:14px}
    .resumo-valor{white-space:normal;overflow:visible;overflow-wrap:anywhere;line-height:1.4}
    .resumo-label,.resumo-card-title,.input-label,.periodo-label{letter-spacing:0;text-transform:none;font-size:12px}
    .cal-wrap,.horarios-wrap{padding:16px}
    .cal-header{gap:6px}.cal-mes{text-align:center;line-height:1.3;overflow-wrap:anywhere}
    .cal-nav{min-width:40px;min-height:44px;padding:8px;flex-shrink:0;font-size:20px!important}
    .cal-days,.cal-dow{grid-template-columns:repeat(7,minmax(0,1fr));gap:3px}
    .cal-dow-label{font-size:10px;color:${tema.textMuted};overflow-wrap:anywhere}
    .dia{min-height:40px;font-size:13px!important;padding:4px 0;color:${tema.textMuted};opacity:.45}
    .dia.disp,.dia.sel{opacity:1}.dia.disp{color:${tema.text}}
    .dia.sel,.h-btn.sel,.btn-continuar.on,.btn-confirmar,.btn-inicio{background:${G}!important;color:${textoAcao}!important;box-shadow:none}
    .horarios-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
    .h-btn{min-height:44px;font-size:14px!important;color:${tema.text}}
    .nav-row{gap:10px;align-items:stretch;flex-wrap:wrap}
    .nav-row button{min-height:48px;min-width:0;overflow-wrap:break-word;line-height:1.4;font-size:14px!important}
    .btn-continuar.off{color:${tema.textMuted};background:${tema.surface2};opacity:.65}
    .btn-link-voltar{min-height:44px;font-size:14px!important}
    .resumo-card{padding:18px;text-align:left}
    .resumo-row{gap:12px;align-items:flex-start}.resumo-row-label{flex:1;min-width:0;overflow-wrap:anywhere}.resumo-row-valor{flex:1;min-width:0;text-align:right;overflow-wrap:anywhere}
    .input-field{min-height:48px;font-size:16px!important}.input-field::placeholder{color:${tema.textMuted};opacity:.8}
    .input-label{color:${tema.text};font-weight:600}
    .sucesso-wrap{padding:24px 16px;align-items:flex-start}.sucesso-inner{padding-top:20px;max-width:500px}
    .sucesso-icon{background:${tema.soft};border:1px solid ${tema.cardBorder};color:${tema.text};margin-bottom:16px}
    .btn-wpp,.btn-ics,.btn-pdf{background:${tema.card};color:${tema.text};border:1px solid ${tema.cardBorder};box-shadow:none;font-size:14px!important;min-height:48px;white-space:normal;text-align:center;overflow-wrap:anywhere}
    .btn-pdf:hover,.btn-ics:hover,.btn-wpp:hover{background:${tema.surface2};border-color:${tema.accent}}
    .booking-footer{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:14px;max-width:980px;margin:0 auto;padding:12px 16px 30px;color:${tema.textMuted};font-size:12px}
    .booking-footer select{max-width:100%;font-size:13px!important;color:${tema.text};background:${tema.surface2};border:1px solid ${tema.cardBorder};border-radius:8px;padding:8px;min-height:40px;color-scheme:${tema.mode}}
    .booking-empty{padding:24px;background:${tema.card};border:1px solid ${tema.cardBorder};border-radius:16px;color:${tema.textMuted};text-align:center}
    .page :focus-visible,.sucesso-wrap :focus-visible{outline:2px solid ${tema.accent};outline-offset:3px}
    @media(min-width:768px){.container,.container-wide{padding-top:42px;padding-bottom:44px}.prof-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.resumo-strip{grid-template-columns:repeat(4,minmax(0,1fr))}.horarios-grid{grid-template-columns:repeat(4,minmax(0,1fr))}}
    @media(max-width:380px){.header{padding:10px 12px;gap:7px;grid-template-columns:minmax(0,1fr) minmax(0,2.5fr) 24px}.header-title{font-size:14px}.header-sub{font-size:11px}.container,.container-wide{padding:22px 12px 28px}.steps-wrap{gap:3px;margin-bottom:24px}.step-label{font-size:10px}.servico-card{padding:12px;gap:9px}.servico-icon{width:36px;height:36px}.servico-nome{font-size:15px}.servico-preco{font-size:14px}.servico-arrow{width:18px}.cal-wrap,.horarios-wrap,.resumo-card{padding:12px}.nav-row{flex-direction:column-reverse}.nav-row button{width:100%}.prof-avatar-img,.prof-avatar-letra{width:58px;height:58px}}
    @media(prefers-reduced-motion:reduce){.page *,.sucesso-wrap *{transition:none!important;scroll-behavior:auto!important}}

  `

  const [copiado, setCopiado] = useState(false)

  function copiarConfirmacao() {
    const texto = [
      t.agendamentoConfirmado,
      '',
      t.cliente + ': ' + clienteNome,
      t.servico + ': ' + (servicoSelecionado?.nome||''),
      t.profissional + ': ' + (profissionalSelecionado?.nome||''),
      t.data + ': ' + formatarData(dataSelecionada),
      t.horario + ': ' + horarioSelecionado,
      t.valor + ': ' + formatarPreco(servicoSelecionado?.preco),
      '',
      perfil?.nome_negocio || '',
      perfil?.endereco ? perfil.endereco : '',
      '',
      t.agendamentoFeitoPeloClienteMarcado,
    ].filter(Boolean).join('\n')
    navigator.clipboard.writeText(texto)
      .then(() => { setCopiado(true); setTimeout(() => setCopiado(false), 2500) })
      .catch(() => {
        try {
          const el = document.createElement('textarea')
          el.value = texto; el.style.position = 'fixed'; el.style.opacity = '0'
          document.body.appendChild(el); el.select()
          document.execCommand('copy'); document.body.removeChild(el)
          setCopiado(true); setTimeout(() => setCopiado(false), 2500)
        } catch(e) { console.error('Erro ao copiar:', e) }
      })
  }

  function getServicoIcone(s: {nome:string,categoria?:string,descricao?:string}) {
    const txt = [s.nome, s.categoria||'', s.descricao||''].join(' ').toLowerCase()
    const sz = 20
    if (/corte|barba|cabelo|barbearia|cabeleirei|platina|mecha|progressiva|alisam|relaxam/.test(txt)) return <Scissors size={sz}/>
    if (/colora|escova|hidrataç|hidratac|mechas|luzes|reflexo|tinta/.test(txt)) return <Sparkles size={sz}/>
    if (/retorno|reavalia|acompan|revisão|revisao|follow/.test(txt)) return <CalendarCheck size={sz}/>
    if (/avalia|consul|diagnos|triagem|primeira.*vez|anamese|anamnese/.test(txt)) return <ClipboardCheck size={sz}/>
    if (/orçamento|orcamento|proposta|plano.*trat|plano.*paga/.test(txt)) return <FileText size={sz}/>
    if (/limpeza|clarea|branquea|peeling|esfoliação|esfoliacao|profilax/.test(txt)) return <Sparkles size={sz}/>
    if (/restaur|obtura|canal|endodon|cirur|extração|extracao|implant|enxerto/.test(txt)) return <ShieldPlus size={sz}/>
    if (/prótese|protese|reabilit|coroa|faceta|lente|inlay|onlay/.test(txt)) return <Stethoscope size={sz}/>
    if (/estet|facial|botox|harmoniz|preench|massag|drenag|corporal|sobrancelha|depilaç|depilac/.test(txt)) return <HeartPulse size={sz}/>
    if (/odonto|dent|bucal|oral/.test(txt)) return <ClipboardList size={sz}/>
    return <CalendarCheck size={sz}/>
  }

  if (carregandoInicial) return (
    <div style={{minHeight:'100vh',background:tema.bg,display:'flex',alignItems:'center',justifyContent:'center',fontFamily:'-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif'}}>
      <p style={{color:tema.textMuted,fontSize:'14px'}}>{t.carregando}</p>
    </div>
  )

  if (!perfil || !permiteAgendamentoAutomatico(perfil.plano_tipo)) return (
    <div style={{minHeight:'100vh',background:tema.bg,display:'flex',alignItems:'center',justifyContent:'center',fontFamily:'-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif',padding:'24px'}}>
      <div style={{maxWidth:'420px',textAlign:'center',background:tema.card,border:`1.5px solid ${tema.border}`,borderRadius:'22px',padding:'44px 32px'}}>
        <p style={{fontSize:'19px',fontWeight:800,color:tema.text,marginBottom:'10px'}}>{perfil?t.agendaNaoDisponivel:t.paginaNaoEncontrada}</p>
        <p style={{fontSize:'14px',color:tema.textMuted,lineHeight:1.6,marginBottom:'26px'}}>{t.notAvailableHelp}</p>
        <Link href={`/${slug}`} style={{display:'inline-block',background:G,color:textoAcao,border:'1px solid rgba(255,255,255,.12)',borderRadius:'12px',padding:'12px 24px',fontSize:'14px',fontWeight:700,textDecoration:'none'}}>{t.voltarParaMinipage}</Link>
      </div>
    </div>
  )

  if (sucesso) return (
    <div className="sucesso-wrap" lang={idioma}>
      <style>{css}</style>
      <div className="sucesso-inner">
        <div className="sucesso-icon"><Check size={36} strokeWidth={2.5}/></div>
        <h1 className="sucesso-title">{t.agendamentoConfirmado}</h1>
        <p className="sucesso-sub">{clienteNome ? <>{t.obrigado} <strong style={{color:tema.text}}>{clienteNome}</strong>! {t.horarioRegistradoComSucesso}</> : <>{t.horarioRegistradoComSucesso}</>}</p>
        <div className="resumo-card">
          <p className="resumo-card-title">{t.resumoDoAgendamento}</p>
          {[
            {label:t.atendimento,valor:servicoSelecionado?.nome,cor:tema.text},
            {label:t.profissional,valor:profissionalSelecionado?.nome,cor:tema.text},
            {label:t.data,valor:formatarData(dataSelecionada),cor:tema.text},
            {label:t.horario,valor:horarioSelecionado,cor:tema.text},
            {label:t.valor,valor:formatarPreco(servicoSelecionado?.preco),cor:tema.text},
          ].map((item,idx,arr)=>(
            <div key={item.label}>
              <div className="resumo-row">
                <span className="resumo-row-label">{item.label}</span>
                <span className="resumo-row-valor" style={{color:item.cor}}>{item.valor}</span>
              </div>
              {idx<arr.length-1&&<hr className="resumo-divider"/>}
            </div>
          ))}
        </div>
        <div className="sucesso-actions">
          {linkWppEstabelecimento && (
            <a href={linkWppEstabelecimento} target="_blank" rel="noopener noreferrer" className="btn-wpp">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
              {t.contact}
            </a>
          )}
          <button onClick={copiarConfirmacao} className="btn-ics" style={{background:copiado?'rgba(34,197,94,.12)':undefined,borderColor:copiado?'rgba(34,197,94,.30)':undefined,color:copiado?'#22C55E':undefined}}>
            {copiado ? <><Check size={16}/> {t.copied}</> : <><Copy size={16}/> {t.copy}</>}
          </button>
          <button onClick={baixarConfirmacaoPDF} className="btn-pdf">
            <Download size={16}/> {t.receipt}
          </button>
          <Link href={'/'+slug} className="btn-inicio">{t.voltarAoInicio}</Link>
        </div>
      </div>
    </div>
  )

  const Steps = () => (
    <ol className="steps-wrap" aria-label={t.booking}>
      {nomeEtapas.map((nome,i)=>(
        <li key={i} className={'step-item'+(etapa===i+1?' current':etapa>i+1?' complete':'')} aria-current={etapa===i+1?'step':undefined}>
          <div className={`step-dot ${etapa>i+1?'done':etapa===i+1?'active':'idle'}`}>{etapa>i+1?<Check size={15}/>:i+1}</div>
          <span className="step-label">{nome}</span>
        </li>
      ))}
    </ol>
  )
  const rodape = <footer className="booking-footer"><span>MiniPage Pro</span><select aria-label={t.language} value={idioma} onChange={e=>mudarIdioma(e.target.value)}>{IDIOMAS.map(i=><option key={i} value={i}>{NOMES_IDIOMAS[i]}</option>)}</select></footer>

  return (
    <main className="page" lang={idioma}>
      <style>{css}</style>
      <div className="header">
        <Link href={'/'+slug} className="header-back"><span aria-hidden="true">‹</span> {t.voltar}</Link>
        <p className="header-title">{perfil?.nome_negocio}<span className="header-sub">{t.booking}</span></p>
        <div className="header-spacer"><CalendarCheck size={22}/></div>
      </div>
      {etapa===1&&(
        <div className="container">
          <Steps/>
          <h2 className="section-title">{t.selecioneOAtendimento}</h2>
          <p className="section-sub">{t.chooseService}</p>
          <div className="servico-list">
            {servicos.length===0&&<p className="booking-empty">{t.noServices}</p>}
            {servicos.map(s=>(
              <button key={s.id} onClick={()=>{if(servicoId!==s.id){consultaHorarios.current++;setCarregandoHorarios(false);setProfissionalId('');setDataSelecionada('');setHorarioSelecionado('');setHorariosDisponiveis([])}setErro('');setServicoId(s.id);setEtapa(2)}} className={'servico-card'+(servicoId===s.id?' sel':'')}>
                <div className="servico-accent"/>
                <div className="servico-icon" style={{color:tema.accent}}>{getServicoIcone(s)}</div>
                <div style={{flex:1,minWidth:0}}>
                  <p className="servico-nome">{s.nome}</p>
                  {s.descricao?.trim()&&<p className="servico-desc">{s.descricao}</p>}
                  <div className="servico-meta">
                    {s.duracao_minutos&&(<span className="servico-dur"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>{s.duracao_minutos} min</span>)}
                    {s.duracao_minutos&&<span className="servico-meta-sep"/>}
                    <span className="servico-preco">{formatarPreco(s.preco)}</span>
                  </div>
                </div>
                <div className="servico-arrow">›</div>
              </button>
            ))}
          </div>
        </div>
      )}
      {etapa===2&&(
        <div className="container">
          <Steps/>
          <h2 className="section-title">{t.escolhaOProfissional}</h2>
          <p className="section-sub">{t.comQuemDesejaSerAtendido}</p>
          <div className="prof-grid">
            {profissionaisElegiveis.length===0&&<p className="booking-empty" style={{gridColumn:'1/-1'}}>{t.noProfessionals}</p>}
            {profissionaisElegiveis.map(p=>(
              <button key={p.id} onClick={()=>{if(profissionalId!==p.id){consultaHorarios.current++;setCarregandoHorarios(false);setDataSelecionada('');setHorarioSelecionado('');setHorariosDisponiveis([])}setErro('');setProfissionalId(p.id);setEtapa(3)}} className={'prof-card'+(profissionalId===p.id?' sel':'')}>
                {p.foto_url
                  ?<img src={p.foto_url} alt={p.nome} className="prof-avatar-img" style={{border:profissionalId===p.id?`2px solid ${tema.accent}`:`2px solid ${tema.cardBorder}`}}/>
                  :<div className="prof-avatar-letra" style={{border:profissionalId===p.id?`2px solid ${tema.accent}`:`2px solid ${tema.border}`}}>{p.nome.charAt(0).toUpperCase()}</div>
                }
                <div><p className="prof-nome">{p.nome}</p><p className="prof-cargo">{p.cargo||t.profissional}</p></div>
              </button>
            ))}
          </div>
          <button onClick={()=>setEtapa(1)} className="btn-link-voltar">{t.voltar}</button>
        </div>
      )}
      {etapa===3&&(
        <div className="container-wide">
          <Steps/>
          <h2 className="section-title">{t.dataEHorario}</h2>
          <p className="section-sub">{t.escolhaOMelhorHorarioDisponivel}</p>
          <div className="resumo-strip">
            {[
              {label:t.atendimento,valor:servicoSelecionado?.nome,cor:tema.text},
              {label:t.profissional,valor:profissionalSelecionado?.nome,cor:tema.text},
              {label:t.duracao,valor:(servicoSelecionado?.duracao_minutos||30)+' min',cor:tema.text},
              {label:t.valor,valor:formatarPreco(servicoSelecionado?.preco),cor:tema.text},
            ].map(item=>(
              <div key={item.label}>
                <p className="resumo-label">{item.label}</p>
                <p className="resumo-valor" style={{color:item.cor}}>{item.valor}</p>
              </div>
            ))}
          </div>
          <div className="etapa3-cols">
            <div className="cal-wrap">
              <div className="cal-header">
                <button className="cal-nav" aria-label={t.previousMonth} onClick={()=>setMesAtual(new Date(mesAtual.getFullYear(),mesAtual.getMonth()-1,1))}>‹</button>
                <p className="cal-mes">{mesAtual.toLocaleDateString(idioma,{month:'long',year:'numeric'})}</p>
                <button className="cal-nav" aria-label={t.nextMonth} onClick={()=>setMesAtual(new Date(mesAtual.getFullYear(),mesAtual.getMonth()+1,1))}>›</button>
              </div>
              <div className="cal-dow">{Array.from({length:7},(_,i)=>new Date(2024,0,7+i).toLocaleDateString(idioma,{weekday:'short'})).map((d,i)=><div key={i} className="cal-dow-label">{d}</div>)}</div>
              <div className="cal-days">
                {Array.from({length:primeiroDiaMes}).map((_,i)=><div key={'e'+i}/>)}
                {Array.from({length:diasNoMes}).map((_,i)=>{
                  const dia=i+1
                  const dataStr=mesAtual.getFullYear()+'-'+String(mesAtual.getMonth()+1).padStart(2,'0')+'-'+String(dia).padStart(2,'0')
                  const disponivel=isDiaDisponivel(dia)
                  const selecionado=dataSelecionada===dataStr
                  const ehHoje=dataStr===todayStr
                  let cls='dia'
                  if(selecionado)cls+=' sel'
                  else if(disponivel&&ehHoje)cls+=' disp hoje'
                  else if(disponivel)cls+=' disp'
                  return <button key={dia} disabled={!disponivel} aria-pressed={selecionado} aria-label={formatarDataExtenso(dataStr)} onClick={()=>{if(disponivel&&dataSelecionada!==dataStr){consultaHorarios.current++;setCarregandoHorarios(true);setHorariosDisponiveis([]);setErro('');setHorarioSelecionado('');setDataSelecionada(dataStr)}}} className={cls}>{dia}</button>
                })}
              </div>
            </div>
            <div className="horarios-wrap">
              {!dataSelecionada&&<div className="horarios-placeholder"><p style={{fontSize:'13px',color:tema.textMuted,textAlign:'center',lineHeight:1.6}}>{t.selecioneUmaData}</p></div>}
              {dataSelecionada&&(
                <>
                  <p className="horarios-data-label">{formatarDataExtenso(dataSelecionada)}</p>
                  {carregandoHorarios&&<div className="horarios-empty"><p style={{fontSize:'13px',color:tema.textMuted}}>{t.buscandoHorarios}</p></div>}
                  {!carregandoHorarios&&horariosDisponiveis.length===0&&<div className="horarios-empty"><CalendarX2 size={28} style={{opacity:.4,color:tema.textMuted}}/><p style={{fontSize:'13px',color:tema.textMuted,textAlign:'center',lineHeight:1.6}}>{t.nenhumHorarioDisponivel}</p></div>}
                  {!carregandoHorarios&&horariosDisponiveis.length>0&&(
                    <div>
                      {[
                        {label:t.manha,icon:<Sun size={11} color={tema.textMuted}/>,lista:horariosManha},
                        {label:t.tarde,icon:<Clock size={11} color={tema.textMuted}/>,lista:horariosTarde},
                        {label:t.noite,icon:<Moon size={11} color={tema.textMuted}/>,lista:horariosNoite},
                      ].filter(p=>p.lista.length>0).map(periodo=>(
                        <div key={periodo.label} style={{marginBottom:'16px'}}>
                          <div className="periodo-label-row">{periodo.icon}<span className="periodo-label">{periodo.label}</span></div>
                          <div className="horarios-grid">
                            {periodo.lista.map(h=><button key={h} aria-pressed={horarioSelecionado===h} onClick={()=>{setErro('');setHorarioSelecionado(h)}} className={'h-btn'+(horarioSelecionado===h?' sel':'')}>{h}</button>)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
          <div className="nav-row">
            <button onClick={()=>setEtapa(2)} className="btn-voltar">{t.voltar}</button>
            <button onClick={()=>{if(!dataSelecionada||!horarioSelecionado){setErro(t.selecioneDataEHorario);return}setErro('');setEtapa(4)}} disabled={carregandoHorarios||!dataSelecionada||!horarioSelecionado} className={'btn-continuar '+(dataSelecionada&&horarioSelecionado?'on':'off')}>{t.continuar}</button>
          </div>
          {erro&&<p className="erro-msg">{erro}</p>}
        </div>
      )}
      {etapa===4&&(
        <div className="container">
          <Steps/>
          <h2 className="section-title">{t.seusDados}</h2>
          <p className="section-sub">{t.finalizeSeuAgendamento}</p>
          <div className="resumo-card">
            <p className="resumo-card-title">{t.resumoDoAgendamento}</p>
            {[
              {label:t.atendimento,valor:servicoSelecionado?.nome,cor:tema.text},
              {label:t.profissional,valor:profissionalSelecionado?.nome,cor:tema.text},
              {label:t.data,valor:formatarData(dataSelecionada),cor:tema.text},
              {label:t.horario,valor:horarioSelecionado,cor:tema.text},
              {label:t.valor,valor:formatarPreco(servicoSelecionado?.preco),cor:tema.text},
            ].map((item,idx,arr)=>(
              <div key={item.label}>
                <div className="resumo-row"><span className="resumo-row-label">{item.label}</span><span className="resumo-row-valor" style={{color:item.cor}}>{item.valor}</span></div>
                {idx<arr.length-1&&<hr className="resumo-divider"/>}
              </div>
            ))}
          </div>
          <div style={{display:'flex',flexDirection:'column',gap:'18px',marginBottom:'24px'}}>
            <div>
              <label htmlFor="booking-name" className="input-label">{t.seuNome} *</label>
              <input id="booking-name" autoComplete="name" type="text" placeholder={t.namePlaceholder} value={clienteNome} onChange={e=>setClienteNome(e.target.value)} className="input-field"/>
            </div>
            <div>
              <label htmlFor="booking-phone" className="input-label">{t.whatsapp} *</label>
              <input id="booking-phone" autoComplete="tel" type="tel" placeholder="(11) 99999-9999" value={clienteTelefone} onChange={e=>setClienteTelefone(aplicarMascaraTelefone(e.target.value))} className="input-field"/>
              <p style={{fontSize:'12px',color:tema.textMuted,marginTop:'6px'}}>{t.usadoApenasParaContato}</p>
            </div>
          </div>
          {erro&&<p className="erro-msg" style={{marginBottom:'12px'}}>{erro}</p>}
          <div className="nav-row">
            <button onClick={()=>setEtapa(3)} className="btn-voltar">{t.voltar}</button>
            <button onClick={handleAgendar} disabled={loading} className="btn-confirmar" style={{opacity:loading ? 0.7 : 1}}>{loading?t.confirmando:t.confirmarAgendamento}</button>
          </div>
        </div>
      )}
      {rodape}
    </main>
  )
}
