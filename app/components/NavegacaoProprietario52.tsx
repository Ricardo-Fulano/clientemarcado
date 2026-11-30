'use client'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { emPreviaInterna43 } from '../lib/preview-interna-43'
import { definirModo52, limparModo52, urlPublica52, type Modo52 } from '../lib/navegacao-interna-52'
import { navegacao52 } from '../lib/i18n-global/navegacao-52'
import { useIdiomaGlobal } from './IdiomaProviderGlobal'
import RegistrarPageView from './RegistrarPageView'
import RegistradorDeCliques from './RegistradorDeCliques'
import PixelsPublicos from './PixelsPublicos'
import './navegacao-52.css'

export function CompartilharPublico52({ slug, nome, idioma, className }: { slug: string; nome: string; idioma: string; className?: string }) {
  const t = navegacao52(idioma)
  const [copiado, setCopiado] = useState(false)
  useEffect(() => {
    if (!copiado) return
    const id = window.setTimeout(() => setCopiado(false), 2500)
    return () => window.clearTimeout(id)
  }, [copiado])
  async function compartilhar() {
    const url = urlPublica52(slug)
    if (navigator.share) {
      try { await navigator.share({ title: nome, url }); return }
      catch (e) { if (e instanceof Error && e.name === 'AbortError') return }
    }
    try { await navigator.clipboard.writeText(url); setCopiado(true) }
    catch { window.prompt(t.copiar, url) }
  }
  return <button type="button" className={className} onClick={() => void compartilhar()}>
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 10.5 6.6-4M8.7 13.5l6.6 4"/></svg>
    <span aria-live="polite">{copiado ? t.copiado : t.compartilhar}</span>
  </button>
}

type Props = { perfilId: string; slug: string; nome: string; idiomaVisitante: string; permitirPixels: boolean; metaPixelId?: string | null; ga4Id?: string | null }
export function NavegacaoProprietario52(props: Props) {
  const { perfilId, slug, nome, idiomaVisitante, permitirPixels, metaPixelId, ga4Id } = props
  const { idioma } = useIdiomaGlobal()
  const t = navegacao52(idioma)
  const [resultado, setResultado] = useState<{ perfilId: string; modo: Modo52 } | null>(null)
  const modo: Modo52 = resultado?.perfilId === perfilId ? resultado.modo : 'pendente'
  const barra = useRef<HTMLElement>(null)
  const [altura, setAltura] = useState(0)

  useLayoutEffect(() => {
    definirModo52(perfilId, modo)
    return () => limparModo52(perfilId)
  }, [perfilId, modo])

  useEffect(() => {
    let vivo = true
    let sessaoConhecida = false
    let usuarioAtual: string | null = null
    const concluir = (m: Modo52) => { if (vivo) setResultado({ perfilId, modo: m }) }
    if (emPreviaInterna43()) { concluir('previa'); return }
    async function verificar() {
      try {
        const { data, error } = await supabase.auth.getSession()
        if (!vivo) return
        if (error) { concluir('indisponivel'); return }
        usuarioAtual = data.session?.user.id ?? null
        sessaoConhecida = true
        if (!data.session) { concluir('visitante'); return }
        // getUser valida a identidade no Auth. O perfil privado e consultado somente
        // pelo id da pagina e pelo uid autenticado; nenhuma permissao vem da URL.
        const { data: auth, error: authError } = await supabase.auth.getUser()
        if (!vivo) return
        if (authError || !auth.user) { concluir('indisponivel'); return }
        const { data: proprio, error: perfilError } = await supabase.from('perfis').select('id').eq('id', perfilId).eq('user_id', auth.user.id).maybeSingle()
        if (!vivo) return
        if (perfilError) { concluir('indisponivel'); return }
        concluir(proprio?.id === perfilId ? 'proprietario' : 'visitante')
      } catch { concluir('indisponivel') }
    }
    // Recarregar somente quando a identidade muda, inclusive logout em outra aba.
    // Evita manter controles ou scripts de tracking de uma sessao anterior.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!vivo || !sessaoConhecida) return
      if ((event === 'SIGNED_IN' || event === 'SIGNED_OUT') && (session?.user.id ?? null) !== usuarioAtual) {
        definirModo52(perfilId, 'pendente')
        window.location.reload()
      }
    })
    void verificar()
    return () => { vivo = false; subscription.unsubscribe() }
  }, [perfilId])

  useLayoutEffect(() => {
    if (modo !== 'proprietario' || !barra.current) return
    const el = barra.current
    const medir = () => setAltura(el.offsetHeight)
    medir()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(medir) : null
    ro?.observe(el)
    window.addEventListener('resize', medir)
    return () => { ro?.disconnect(); window.removeEventListener('resize', medir) }
  }, [modo])

  if (modo === 'visitante') return <>
    <RegistrarPageView perfilId={perfilId}/>
    <RegistradorDeCliques perfilId={perfilId}/>
    {permitirPixels && <PixelsPublicos slug={slug} metaPixelId={metaPixelId} ga4Id={ga4Id} idioma={idiomaVisitante}/>}
  </>
  if (modo !== 'proprietario') return null
  return <>
    <div aria-hidden="true" style={{ height: altura || 76 }}/>
    <header ref={barra} className="mp52-bar" aria-label={t.nav}>
      <div className="mp52-inner">
        <div className="mp52-brand"><img src="/brand/minipage-icone.svg" width="28" height="28" alt=""/><div><strong>MiniPage <b>Pro</b></strong><small>{t.privado}</small></div></div>
        <nav className="mp52-actions" aria-label={t.nav}>
          <span className="mp52-active" aria-current="page"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/></svg>{t.pagina}</span>
          <a href="/painel" className="mp52-control"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3" fill="#17151e"/><circle cx="15" cy="17" r="3" fill="#17151e"/></svg>{t.painel}</a>
          <CompartilharPublico52 slug={slug} nome={nome} idioma={idioma} className="mp52-control mp52-share"/>
        </nav>
      </div>
    </header>
  </>
}
