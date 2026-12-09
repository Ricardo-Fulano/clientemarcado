'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import {readUi} from '../lib/mp3/ui-read'
import { useIdiomaGlobal } from './IdiomaProviderGlobal'
import { inicioTexto } from '../lib/i18n-global/inicio-31'
import InicioSidebar from './InicioSidebar'
import './painel-sidebar-32.css'

type Props = { nome?: string; tituloMobile?: string }
type Conta = { nome: string; plano: string; profissional: boolean }

// Compatibilidade com as telas que ainda instanciam PainelSidebar individualmente.
// Mantém a assinatura original; as telas serão migradas sem duplicar o renderer.
export default function PainelSidebar({ nome = '' }: Props) {
  const { idioma } = useIdiomaGlobal()
  const [conta, setConta] = useState<Conta | null>(null)
  const [falha, setFalha] = useState(false)
  const [tentativa, setTentativa] = useState(0)
  useEffect(() => {
    let ativo = true
    setFalha(false)
    void (async () => {
      try {
        const { data: { user }, error } = await supabase.auth.getUser()
        if (error || !user) throw error || new Error('Sessão indisponível')
        const { data: { session } } = await supabase.auth.getSession()
        const token = session?.access_token
        if (!token || session?.user.id!==user.id) throw new Error('Sessão indisponível')
        const { data: perfil, error: erroPerfil } = await supabase.from('perfis').select('plano_tipo,nome_negocio').eq('user_id', user.id).maybeSingle()
        if (erroPerfil) throw erroPerfil
        let profissional = false
        let nomeProfissional = ''
        try {
          const res = await readUi('team',token)
          const vinculo = await res.json()
          profissional = res.ok && vinculo?.role === 'profissional' && Boolean(vinculo?.ativo)
          if (profissional) nomeProfissional = vinculo.nome_profissional || ''
          if (!res.ok && !perfil && res.status !== 404) throw new Error('Não foi possível verificar o vínculo')
        } catch (e) { if (!perfil) throw e }
        // Dono com perfil próprio mantém acesso à navegação se a consulta de equipe falhar.
        // O layout privado continua responsável por todos os bloqueios de rota.
        if (ativo) setConta({ nome: (profissional ? nomeProfissional : perfil?.nome_negocio) || nome || '', plano: perfil?.plano_tipo || 'free', profissional })
      } catch { if (ativo) setFalha(true) }
    })()
    return () => { ativo = false }
  }, [nome, tentativa])
  const t = (s: string) => inicioTexto(idioma, s)
  if (!conta) return <div className="mp-inicio mpi-legacy-nav"><aside className="mpi-sidebar mpi-nav-loading"><div className="mpi-brand"><img src="/brand/minipage-icone.svg" width="32" height="32" alt=""/><strong>MiniPage <span>Pro</span></strong></div><p role="status">{t(falha ? 'Não foi possível carregar sua MiniPage.' : 'Carregando...')}</p>{falha&&<button className="mpi-primary" onClick={()=>setTentativa(n=>n+1)}>{t('Tentar novamente')}</button>}</aside><header className="mpi-mobile-header"><strong>MiniPage Pro</strong><span role="status">{t(falha?'Não foi possível carregar sua MiniPage.':'Carregando...')}</span>{falha&&<button className="mpi-icon-button" onClick={()=>setTentativa(n=>n+1)}>{t('Tentar novamente')}</button>}</header></div>
  return <div className="mp-inicio mpi-legacy-nav"><InicioSidebar nome={conta.nome || nome || t('Seu negócio')} plano={conta.plano} profissional={conta.profissional} legacy /></div>
}
