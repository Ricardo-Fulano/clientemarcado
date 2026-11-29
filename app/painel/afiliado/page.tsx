'use client'
import { useEffect, useState, type ReactNode } from 'react'
import PainelSidebar from '../../components/PainelSidebar'
import InicioIcon from '../../components/InicioIcon'
import { useIdiomaGlobal } from '../../components/IdiomaProviderGlobal'
import { texto45, competencia45, moeda45 } from '../../lib/i18n-global/parceiros-45'
import '../parceiros-premium-45.css'
import './afiliado-premium-45a1.css'
import { supabase } from '../../lib/supabase'
import { normalizarPlano, obterNomePlano } from '../../lib/planos'

export default function PainelAfiliado() {
  const { idioma } = useIdiomaGlobal()
  const tr = (text: string) => texto45(idioma, text)
const fBRL = (v: number) => moeda45(idioma, v)
const fData = (iso: string | null) => iso ? new Date(iso).toLocaleDateString(idioma) : '—'

function labelCompetencia(competencia: string) { return competencia45(idioma, competencia) }

function labelStatusAcesso(s: string | null) {
  if (s === 'ativo') return { texto: 'Ativo', cor: '#22C55E', bg: 'rgba(34,197,94,.12)', borda: 'rgba(34,197,94,.24)' }
  if (s === 'em_atraso') return { texto: 'Em atraso', cor: '#FACC15', bg: 'rgba(250,204,21,.12)', borda: 'rgba(250,204,21,.28)' }
  if (s === 'cancelado') return { texto: 'Cancelado', cor: '#F87171', bg: 'rgba(248,113,113,.12)', borda: 'rgba(248,113,113,.28)' }
  return null
}

function labelStatusComissao(s: string) {
  if (s === 'paga') return { texto: 'Paga', cor: '#22C55E' }
  if (s === 'estornada') return { texto: 'Estornada', cor: '#F87171' }
  return { texto: 'Pendente', cor: '#FACC15' }
}

function labelCiclo(cicloCobranca: string | null) {
  if (cicloCobranca === 'mensal') return 'Mensal'
  if (cicloCobranca === 'anual') return 'Anual'
  return '—'
}

// Texto principal de progresso/elegibilidade - so mostra "X de 12" quando o ciclo mensal e
// conhecido com certeza (nunca inferido). Anual nunca usa contagem de mensalidades.
function textoProgresso(ind: any): { principal: string; secundario: string | null } {
  const qtd = ind.comissoesValidasGeradas
  if (ind.cicloCobranca === 'mensal') {
    const restantes = Math.max(12 - qtd, 0)
    return {
      principal: tr('{n} de 12 pagamentos elegíveis').replace('{n}', String(qtd)),
      secundario: tr('Pagamentos adicionais possíveis: {n}, se elegível.').replace('{n}', String(restantes)),
    }
  }
  if (ind.cicloCobranca === 'anual') {
    return {
      principal: tr('Pagamentos anuais: {n}').replace('{n}', String(qtd)),
      secundario: ind.elegivelAteExclusivo ? tr('Elegível até {n}').replace('{n}', fData(ind.elegivelAteExclusivo)) : null,
    }
  }
  // Ciclo desconhecido (registros antigos/teste, ou billing_cycle ainda nao preenchido no
  // momento do pagamento) - contagem generica, nunca nomeada como "mensalidades".
  return { principal: tr('Comissões geradas: {n}').replace('{n}', String(qtd)), secundario: null }
}


  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [dados, setDados] = useState<any>(null)
  const [aba, setAba] = useState<'clientes' | 'comissoes' | 'repasses'>('clientes')
  const [msgCopiado, setMsgCopiado] = useState('')
  // Ajuste 2: so mostra "Voltar ao painel" se o usuario TEM MiniPage - senao /painel
  // redirecionaria de volta pra ca (guard da Fase 4C.41-42), criando loop.
  const [temMiniPage, setTemMiniPage] = useState<boolean | null>(null)
  // Ajuste 3: filtro compartilhado entre Clientes e Comissoes; nunca filtra Repasses
  // (agregado por parceiro+competencia, pode ter varios planos misturados).
  const [filtroPlano, setFiltroPlano] = useState<'all' | 'minipage' | 'agenda' | 'loja' | 'essencial' | 'equipe'>('all')

  useEffect(() => { carregar(); verificarMiniPage() }, [])

  async function verificarMiniPage() {
    // Mesmo padrao ja usado no PainelSidebar (supabase.from('perfis')...) - checagem do
    // proprio perfil do usuario logado, nao relacionado a seguranca de parceiros.
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setTemMiniPage(false); return }
      const { data: perfil } = await supabase.from('perfis').select('id').eq('user_id', user.id).maybeSingle()
      setTemMiniPage(!!perfil)
    } catch {
      setTemMiniPage(false)
    }
  }

  async function carregar() {
    setCarregando(true)
    setErro('')
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) { setErro('Sessão expirada. Faça login novamente.'); setCarregando(false); return }
      const res = await fetch('/api/afiliado', { headers: { Authorization: `Bearer ${token}` } })
      const json = await res.json()
      if (!res.ok) { setErro(json?.error || 'Não foi possível carregar seus dados.'); setCarregando(false); return }
      setDados(json)
    } catch (e: any) {
      setErro('Erro de conexão.')
    }
    setCarregando(false)
  }

  async function copiar(texto: string, msg: string) {
    try { await navigator.clipboard.writeText(texto); setMsgCopiado(msg) } catch { setMsgCopiado('Não foi possível copiar.') }
    setTimeout(() => setMsgCopiado(''), 2500)
  }

  // Afiliados sem MiniPage mantêm a experiência independente: /painel pode redirecionar para cá.
  // Para contas com perfil próprio, reutiliza exatamente a navegação do restante do Dashboard.
  function shell(content: ReactNode) {
    return <div className="mp45a-shell">
      {temMiniPage === true && <PainelSidebar tituloMobile={tr("Meu painel de afiliado")} />}
      <div className={temMiniPage === true ? 'psb-main' : 'mp45a-standalone'}>
        <main className="mp45-aff mp45a-content">{content}</main>
      </div>
    </div>
  }

  if (carregando || temMiniPage === null) {
    return shell(
      <div aria-busy="true">
        <div style={{ height: '26px', width: '220px', background: 'rgba(255,255,255,.05)', borderRadius: '8px', marginBottom: '28px' }} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: '12px' }}>
          {[0, 1, 2, 3, 4].map(i => <div key={i} style={{ height: '84px', background: 'rgba(23,21,30,.6)', border: '1.5px solid rgba(201,250,69,.16)', borderRadius: '16px' }} />)}
        </div>
      </div>
    )
  }

  if (erro) {
    return shell(
      <div role="alert" className="mp45a-error">
        <p style={{ fontSize: '18px', fontWeight: 800, color: '#F8F4F7', marginBottom: '10px' }}>{tr("Meu painel de afiliado")}</p>
        <p style={{ fontSize: '14px', color: '#F87171' }}>{tr(erro)}</p>
      </div>
    )
  }

  if (!dados) return shell(null)

  const { parceiro, resumo, indicacoes, comissoes, repasses } = dados

  // Ajuste 5-8: desempenho por plano - so agrega dados que ja pertencem a este afiliado
  // (indicacoes/comissoes ja vieram filtradas por parceiro_id no backend). Pagante = mesma
  // regra financeira ja consolidada (comissao valida), nunca is_pagante legado.
  const comissoesValidasPorIndicacao = new Set(
    comissoes.filter((c: any) => c.status === 'pendente' || c.status === 'paga').map((c: any) => c.indicacaoId)
  )
  const desempenhoPorPlano = (['minipage', 'agenda', 'loja', 'essencial', 'equipe'] as const).map(chave => {
    const indicadosDoPlano = indicacoes.filter((i: any) => normalizarPlano(i.planoTipo) === chave)
    const pagantesDoPlano = indicadosDoPlano.filter((i: any) => comissoesValidasPorIndicacao.has(i.id)).length
    const comissaoDoPlano = comissoes
      .filter((c: any) => normalizarPlano(c.planoTipo) === chave && (c.status === 'pendente' || c.status === 'paga'))
      .reduce((a: number, c: any) => a + Number(c.valorComissao || 0), 0)
    return { chave, nome: obterNomePlano(chave), indicados: indicadosDoPlano.length, pagantes: pagantesDoPlano, comissao: comissaoDoPlano }
  }).filter(p => p.indicados > 0) // nao poluir com planos sem nenhum indicado

  // Ajuste 3-4: filtro compartilhado - nunca aplicado a repasses.
  const indicacoesFiltradas = filtroPlano === 'all' ? indicacoes : indicacoes.filter((i: any) => normalizarPlano(i.planoTipo) === filtroPlano)
  const comissoesFiltradas = filtroPlano === 'all' ? comissoes : comissoes.filter((c: any) => normalizarPlano(c.planoTipo) === filtroPlano)
  const linkIndicacao = `${typeof window !== 'undefined' ? window.location.origin : ''}/?cupom=${encodeURIComponent(parceiro.cupom)}`

  return shell(
    <>
      <header className="mp45a-heading">
        <div><h1 className="mp45-title">{tr("Meu painel de afiliado")}</h1>
        <p>{tr("Acompanhe suas indicações, comissões e repasses.")}</p></div>
      </header>

      {!parceiro.ativo && (
        <div style={{ background: 'rgba(250,204,21,.08)', border: '1px solid rgba(250,204,21,.28)', borderRadius: '12px', padding: '12px 16px', marginBottom: '18px' }}>
          <p style={{ fontSize: '13px', fontWeight: 700, color: '#FACC15', marginBottom: '2px' }}>{tr("Parceria inativa")}</p>
          <p style={{ fontSize: '12.5px', color: '#BDB9C5' }}>{tr("Novas indicações estão desabilitadas, mas seu histórico e repasses continuam disponíveis.")}</p>
        </div>
      )}

      <div className="mp45a-overview">
      <section className="mp45-linkbox mp45a-referral">
        <div className="mp45a-cardheading"><span className="mp45a-icon"><InicioIcon name="link" /></span><h2>{parceiro.ativo ? tr("Seu link de indicação") : tr("Cupom:").replace(/:$/, '')}</h2></div>
        {parceiro.ativo && <code className="mp45-url">{linkIndicacao}</code>}
        <div className="mp45-actions">
        <span className="mp45a-coupon">{parceiro.ativo && <span>{tr("Cupom:")}{' '}</span>}{parceiro.cupom}</span>
        {parceiro.ativo && <button className="btn-s" onClick={() => copiar(parceiro.cupom, "Cupom copiado!")}><InicioIcon name="copy" size={15}/>{tr("Copiar cupom")}</button>}
        {parceiro.ativo && <button className="mp45-primary" onClick={() => copiar(linkIndicacao, "Link copiado!")}><InicioIcon name="copy" size={16}/>{tr("Copiar link de indicação")}</button>}
        </div>
        {msgCopiado && <span role="status" style={{ fontSize: '12px', color: msgCopiado === 'Não foi possível copiar.' ? '#F87171' : '#22C55E' }}>{tr(msgCopiado)}</span>}
        {/* Somente leitura. percentualComissao ja vem resolvido pela rota (exatamente 0.2, 0.3 ou null).
            Qualquer outro valor (inclusive null) nao exibe nada - sem fallback para 20% ou 30%. */}
        {(parceiro.percentualComissao === 0.2 || parceiro.percentualComissao === 0.3) && (
          <p className="mp45a-rate">{tr("Comissão:")}{' '}{parceiro.percentualComissao === 0.3 ? '30%' : '20%'} {tr("sobre pagamentos elegíveis recebidos")}</p>
        )}
      </section>
      <section className="mp45a-balance">
        <div className="mp45a-cardheading"><span className="mp45a-icon"><InicioIcon name="card" /></span><h2>{tr("A receber")}</h2></div>
        <strong>{fBRL(resumo.aReceber)}</strong>
        <div className="mp45a-balance-foot"><span>{tr("Total recebido")}</span><b>{fBRL(resumo.totalRecebido)}</b></div>
      </section>
      </div>

      <div className="mp45a-kpis">
        {[
          { l: tr("Clientes indicados"), v: String(resumo.totalIndicados), i: 'users' },
          { l: tr("Pagantes"), v: String(resumo.pagantes), i: 'user' },
          { l: tr("Comissão deste mês"), v: fBRL(resumo.comissaoDesteMes), i: 'calendar' },
        ].map(k => (
          <section key={k.l} className="mp45a-kpi">
            <div className="mp45a-cardheading"><span className="mp45a-icon"><InicioIcon name={k.i} size={18}/></span><span>{k.l}</span></div>
            <strong>{k.v}</strong>
          </section>
        ))}
      </div>

      {/* A API ainda nao retorna status_acesso confiavel para clientes indicados. Nao exibir zeros enganadores. */}

      {/* Desempenho por plano - compacto, nao compete visualmente com os cards principais */}
      {desempenhoPorPlano.length > 0 && (
        <details className="mp45-details"><summary>{tr("Desempenho por plano")}</summary>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,155px),1fr))', gap: '8px', paddingTop: '12px' }}>
            {desempenhoPorPlano.map(p => (
              <div key={p.chave} style={{ minWidth: 0, background: 'rgba(23,21,30,.5)', border: '1px solid #302D38', borderRadius: '10px', padding: '10px 12px' }}>
                <p style={{ fontSize: '12px', fontWeight: 700, color: '#F8F4F7', marginBottom: '4px' }}>{p.nome}</p>
                <p style={{ fontSize: '11px', color: '#BDB9C5' }}>{tr('Indicações')}: {p.indicados} · {tr('Pagantes')}: {p.pagantes}</p>
                <p style={{ fontSize: '12px', color: '#C9FA45', fontWeight: 700 }}>{fBRL(p.comissao)}</p>
              </div>
            ))}
          </div>
        </details>
      )}

      {/* Abas */}
      <div className="mp45a-history">
      <div className="mp45a-tabs">
        {(['clientes', 'comissoes', 'repasses'] as const).map(a => (
          <button key={a} onClick={() => setAba(a)}
            className="mp45-tab" aria-pressed={aba === a}
            style={{ padding: '8px 18px', borderRadius: '10px', border: '1px solid ' + (aba === a ? '#536B25' : '#302D38'), cursor: 'pointer', fontFamily: 'inherit', fontSize: '13px', fontWeight: 600, background: aba === a ? '#22291A' : '#17151E', color: aba === a ? '#C9FA45' : '#BDB9C5' }}>
            <InicioIcon name={a === 'clientes' ? 'users' : a === 'comissoes' ? 'chart' : 'card'} size={17}/>
            {a === 'clientes' ? tr("Clientes") : a === 'comissoes' ? tr("Comissões") : tr("Repasses")}
          </button>
        ))}
      </div>

      {aba !== 'repasses' && (
      <div style={{ marginBottom: '14px' }}>
        <label htmlFor="mp45a-plan" style={{ display: 'block', fontSize: '10px', fontWeight: 700, color: '#BDB9C5', textTransform: 'uppercase' as const, letterSpacing: '.05em', marginBottom: '5px' }}>{tr("Plano")}</label>
        <select id="mp45a-plan" value={filtroPlano} onChange={e => setFiltroPlano(e.target.value as any)}
          style={{ background: 'rgba(23,21,30,.92)', border: '1px solid #302D38', borderRadius: '10px', padding: '8px 12px', color: '#F8F4F7', fontSize: '13px', fontFamily: 'inherit' }}>
          <option value="all">{tr("Todos os planos")}</option>
          {(['minipage', 'agenda', 'loja', 'essencial', 'equipe'] as const).map(chave => (
            <option key={chave} value={chave}>{obterNomePlano(chave)}</option>
          ))}
        </select>
      </div>
      )}

      {aba === 'clientes' && (
        indicacoesFiltradas.length === 0 ? (
          <p style={{ fontSize: '13px', color: '#BDB9C5', padding: '20px 0', textAlign: 'center' as const }}>{tr("Nenhum cliente indicado ainda.")}</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {indicacoesFiltradas.map((ind: any) => {
              const st = labelStatusAcesso(ind.statusAcesso)
              return (
                <div key={ind.id} className="mp45a-record" style={{ border: '1px solid #302D38', borderRadius: '14px', padding: '14px 16px', background: 'rgba(23,21,30,.5)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                    <div>
                      <p style={{ fontSize: '14px', fontWeight: 700, color: '#F8F4F7' }}>{ind.nomeNegocio || ind.nomeResponsavel || '—'}</p>
                      <div style={{ display: 'flex', gap: '6px', marginTop: '4px', flexWrap: 'wrap' }}>
                        <span className="badge" style={{ background: 'rgba(201,250,69,.12)', border: '1px solid rgba(201,250,69,.26)', color: '#C9FA45' }}>{tr("Plano escolhido:")}{' '}{ind.planoTipo ? obterNomePlano(normalizarPlano(ind.planoTipo)) : '—'}</span>
                        {ind.primeiroPagamento ? <span className="badge" style={{ background: 'rgba(34,197,94,.12)', color: '#22C55E' }}>{tr("Pagamento registrado")}</span> : <span className="badge" style={{ background: 'rgba(250,204,21,.12)', color: '#FACC15' }}>{tr("Sem pagamento confirmado para comissão")}</span>}
                        {st && <span className="badge" style={{ background: st.bg, border: `1px solid ${st.borda}`, color: st.cor }}>{tr(st.texto)}</span>}
                      </div>
                      <p style={{ fontSize: '11px', color: '#BDB9C5', marginTop: '6px' }}>{tr("Cadastro:")}{' '}{fData(ind.createdAt)} {tr("· 1º pagamento:")}{' '}{fData(ind.primeiroPagamento)} {tr("· Último:")}{' '}{fData(ind.ultimoPagamento)}</p>
                    </div>
                    <div className="mp45-aff-amount" style={{ textAlign: 'right' as const, maxWidth: '220px' }}>
                      {(() => {
                        const prog = textoProgresso(ind)
                        return (
                          <>
                            <p style={{ fontSize: '11px', color: '#BDB9C5' }}>{prog.principal}</p>
                            {prog.secundario && <p style={{ fontSize: '10px', color: '#A39EAC', marginTop: '1px' }}>{prog.secundario}</p>}
                          </>
                        )
                      })()}
                      <p style={{ fontSize: '14px', color: '#C9FA45', fontWeight: 800, marginTop: '2px' }}>{fBRL(ind.comissaoAcumulada)}</p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )
      )}

      {aba === 'comissoes' && (
        comissoesFiltradas.length === 0 ? (
          <p style={{ fontSize: '13px', color: '#BDB9C5', padding: '20px 0', textAlign: 'center' as const }}>{tr("Nenhuma comissão gerada ainda.")}</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {comissoesFiltradas.map((c: any) => {
              const st = labelStatusComissao(c.status)
              return (
                <div key={c.id} className="mp45a-record" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', padding: '12px 14px', border: '1px solid #302D38', borderRadius: '12px', background: 'rgba(23,21,30,.4)', flexWrap: 'wrap' }}>
                  <div>
                    <p style={{ fontSize: '12px', color: '#F8F4F7', fontWeight: 600 }}>{fData(c.dataPagamentoCliente)} · {obterNomePlano(normalizarPlano(c.planoTipo))}</p>
                    <p style={{ fontSize: '11px', color: '#BDB9C5' }}>{labelCompetencia(c.competencia)} {tr("· Pago:")}{' '}{fBRL(Number(c.valorPago))} {tr("· Ciclo:")}{' '}{tr(labelCiclo(c.cicloCobranca))}</p>
                  </div>
                  <div style={{ textAlign: 'right' as const }}>
                    <p style={{ fontSize: '13px', color: '#C9FA45', fontWeight: 700 }}>{fBRL(Number(c.valorComissao))}</p>
                    <p style={{ fontSize: '11px', color: st.cor }}>{tr(st.texto)}</p>
                  </div>
                </div>
              )
            })}
          </div>
        )
      )}

      {aba === 'repasses' && (
        repasses.length === 0 ? (
          <p style={{ fontSize: '13px', color: '#BDB9C5', padding: '20px 0', textAlign: 'center' as const }}>{tr("Nenhum repasse registrado ainda.")}</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {repasses.map((r: any) => (
              <div key={r.id} className="mp45a-record" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', padding: '12px 14px', border: '1px solid #302D38', borderRadius: '12px', background: 'rgba(23,21,30,.4)', flexWrap: 'wrap' }}>
                <div>
                  <p style={{ fontSize: '13px', fontWeight: 700, color: '#F8F4F7' }}>{labelCompetencia(r.competencia)}</p>
                  <p style={{ fontSize: '11px', color: '#BDB9C5' }}>{tr('Comissões')}: {r.qtdComissoes} {tr("· Pago em")}{' '}{fData(r.dataRepasse)}</p>
                </div>
                <p style={{ fontSize: '14px', color: '#22C55E', fontWeight: 800 }}>{fBRL(Number(r.valorTotal))}</p>
              </div>
            ))}
          </div>
        )
      )}
      </div>
    </>
  )
}
