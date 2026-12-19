'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import PainelSidebar from '../../components/PainelSidebar'
import { useIdiomaGlobal } from '../../components/IdiomaProviderGlobal'
import { inadimplencia26Extra, inadimplencia26Copy } from '../../lib/i18n-global/inadimplencia-26'
import { planos46 } from '../../lib/i18n-global/planos-46'
import { B133_LOJA, B133_PRO, b133Text } from '../../lib/i18n-global/b133-plan-copy'
import { textoCheckout } from '../../lib/i18n-global/checkout-copy'
import { consultarPrecoInternacionalUnico } from '../../lib/billing/stripe/catalogo-internacional-unico'
import { normalizarPlano, obterNomePlano, obterLimiteProfissionais, obterLimiteCatalogos, permiteFinanceiro, type PlanoTipo } from '../../lib/planos'
import './premium-46.css'

const WPP='5511941059063'
const ORDER: PlanoTipo[]=['free','minipage','agenda','loja','essencial','equipe']
type FeatureKey = 'freeFeature'|'basicLinks'|'basicStats'|'premium'|'media'|'analytics'|'leads'|'bookings'|'products'|'productStats'|'finance'|'team'
const FEATURES: Record<PlanoTipo, readonly FeatureKey[]>={free:['freeFeature','basicLinks','basicStats'],minipage:['premium','media','analytics'],agenda:['bookings','finance'],loja:['products','productStats','leads'],essencial:[],equipe:['team']} as const
const STATUS = {ativo:['active','good'],trial:['trial','neutral'],em_atraso:['overdue','warning'],bloqueado:['blocked','danger'],cancelado:['cancelled','danger'],aguardando_pagamento:['pending','warning']} as const
const wpp=(msg:string)=>`https://wa.me/${WPP}?text=${encodeURIComponent(msg)}`
type Cycle='mensal'|'anual'
type Market='BR'|'INTL'

export default function MeuPlano(){
  const {idioma}=useIdiomaGlobal()
  const c=planos46(idioma), extra=inadimplencia26Extra(idioma)
  // B133: only the displayed benefits change; the plan IDs, checkout and permissions stay untouched.
  const displayedFeatures=(target:PlanoTipo): {key:string;label:string}[]=>{
    const baseline=FEATURES[target].filter(k=>target!=='loja'||k!=='products').map(k=>({key:k,label:c[k]}))
    const added=target==='loja'?B133_LOJA:target==='essencial'?B133_PRO:[]
    const commercial=added.map(k=>({key:'b133-'+k,label:b133Text(idioma,k)}))
    return [...commercial,...baseline]
  }
  const [loading,setLoading]=useState(true)
  const [perfil,setPerfil]=useState<any>(null)
  const [count,setCount]=useState<number|null>(null)
  const [error,setError]=useState(false)
  const [reload,setReload]=useState(0)
  const [downgrade,setDowngrade]=useState(false)
  const [selected,setSelected]=useState<PlanoTipo|null>(null)
  const [returned,setReturned]=useState(false)
  const [market,setMarket]=useState<Market|null>(null)
  const [cycle,setCycle]=useState<Cycle>('mensal')
  useEffect(()=>{
    const p=new URLSearchParams(window.location.search)
    const interest=p.get('interesse')
    if(interest&&ORDER.slice(0,5).includes(interest as PlanoTipo))setSelected(interest as PlanoTipo)
    setReturned(p.get('stripe_return')==='success')
    const m=p.get('market')?.toUpperCase(), country=p.get('country')?.toUpperCase()
    if(m==='BR'||m==='INTL')setMarket(m)
    else if(country)setMarket(country==='BR'?'BR':'INTL')
    if(p.get('cycle')==='anual')setCycle('anual')
  },[])
  useEffect(()=>{
    let alive=true
    setLoading(true);setError(false);setPerfil(null);setCount(null)
    async function load(){
      try{
        const {data:{user},error:authError}=await supabase.auth.getUser()
        if(!alive)return
        if(!user){if(authError)throw authError;window.location.assign('/login');return}
        const {data:p,error:e}=await supabase.from('perfis').select('*').eq('user_id',user.id).single()
        if(!alive)return
        if(e||!p||!ORDER.includes(p.plano_tipo))throw Error('PROFILE_UNAVAILABLE')
        setPerfil(p)
        if(p.id){const {data:profs,error:pe}=await supabase.from('profissionais').select('id').eq('perfil_id',p.id);if(alive&&!pe)setCount(profs?.length||0)}
      }catch{if(alive)setError(true)}finally{if(alive)setLoading(false)}
    }
    void load();return()=>{alive=false}
  },[reload])
  const plan=perfil?normalizarPlano(perfil.plano_tipo):null
  const status=perfil?STATUS[perfil.status_acesso as keyof typeof STATUS]:undefined
  const limit=plan?obterLimiteProfissionais(plan):0
  const catalogs=plan?obterLimiteCatalogos(plan):0
  const finance=plan!==null&&permiteFinanceiro(plan)
  const late=plan==='free'&&perfil?.motivo_downgrade==='inadimplencia'
  const existing=!!(perfil?.primeiro_pagamento_confirmado||perfil?.gateway||perfil?.gateway_customer_id||perfil?.gateway_subscription_id||perfil?.mp_subscription_id)
  const canStart=plan==='free'&&!late&&!existing&&['ativo','aguardando_pagamento'].includes(perfil?.status_acesso)
  const date=(iso:string)=>{const d=new Date(iso);return Number.isFinite(d.getTime())?d.toLocaleDateString(idioma):'—'}
  const support=(target?:PlanoTipo)=>wpp(target?`Olá! Quero solicitar a mudança do meu plano do MiniPage Pro para ${obterNomePlano(target)}.`:'Olá! Preciso de ajuda com minha assinatura da MiniPage Pro.')
  function action(target:PlanoTipo){
    if(target===plan)return <span className="mp46-current">{c.current}</span>
    if(late)return <a className="mp46-btn" href={wpp('Olá! Preciso regularizar minha assinatura existente da MiniPage Pro.')} target="_blank" rel="noopener noreferrer">{extra[0]}</a>
    if(canStart&&target!=='free'&&!market)return <button className="mp46-btn" disabled type="button">{c.billingMarket}</button>
    if(canStart&&target!=='free')return <Link className="mp46-btn primary" href={`/painel/contratar?plan=${target}&cycle=${cycle}${market?`&market=${market}`:''}`}>{c.choose}</Link>
    if(plan&&target==='minipage'&&ORDER.indexOf(plan)>ORDER.indexOf(target))return <button className="mp46-btn" type="button" onClick={()=>{if(count===null||count>0){setDowngrade(true);return}setDowngrade(false);window.open(support(target),'_blank','noopener,noreferrer')}}>{c.change}</button>
    return <a className="mp46-btn" href={support(target)} target="_blank" rel="noopener noreferrer">{plan&&ORDER.indexOf(target)>ORDER.indexOf(plan)?c.upgrade:c.change}</a>
  }
  return <div style={{display:'flex',minHeight:'100vh',background:'#0B0A10',width:'100%',fontFamily:'system-ui,-apple-system,sans-serif'}}>
    <PainelSidebar nome={perfil?.nome_negocio||''} tituloMobile={c.title}/>
    <div className="psb-main"><main className="mp46-plan">
      <header className="mp46-heading"><h1>{c.title}</h1><p>{c.subtitle}</p></header>
      {loading?<p role="status">{textoCheckout(idioma,36)}</p>:error||!plan?<section className="mp46-panel" role="alert"><p>{extra[1]}</p><button className="mp46-btn" onClick={()=>setReload(n=>n+1)}>{extra[2]}</button></section>:<>
        <section className="mp46-panel mp46-current-panel">
          <div className="mp46-row"><div><p className="mp46-muted">{c.current}</p><h2>{obterNomePlano(plan)}</h2></div>{plan==='free'&&perfil.status_acesso==='ativo'?<span className="mp46-status good">{c.free}</span>:<span className={`mp46-status ${status?.[1]||'neutral'}`}>{status?c[status[0]]:c.unknown}</span>}</div>
          {late&&<div className="mp46-notice" role="status"><strong>{inadimplencia26Copy(idioma)[0]}</strong><p>{inadimplencia26Copy(idioma)[1]}</p><a className="mp46-btn primary" href={wpp('Olá! Preciso regularizar minha assinatura existente da MiniPage Pro.')} target="_blank" rel="noopener noreferrer">{extra[0]}</a></div>}
          <dl className="mp46-facts">
            {plan!=='free'&&['mensal','anual'].includes(perfil.billing_cycle)&&<div><dt>{c.cycle}</dt><dd>{textoCheckout(idioma,perfil.billing_cycle==='anual'?33:32)}</dd></div>}
            {plan!=='free'&&perfil.plano_ativo_ate&&<div><dt>{c.until}</dt><dd>{date(perfil.plano_ativo_ate)}</dd></div>}
            <div><dt>{c.catalogs}</dt><dd>{catalogs===Infinity?c.unlimited:catalogs}</dd></div>
            {finance&&<div><dt>{c.finance}</dt><dd><Link href="/painel/financeiro" style={{color:"#C9FA45"}}>{c.openFinance}</Link></dd></div>}
            {limit>0&&<div><dt>{c.professionals}</dt><dd>{count===null?`— / ${limit}`:`${count} ${c.of} ${limit}`}</dd></div>}
          </dl>
          {plan!=='free'&&<p className="mp46-muted">{c.priceUnknown}</p>}
          <details className="mp46-details"><summary>{c.features}</summary><ul className="mp46-features">{ORDER.slice(0,ORDER.indexOf(plan)+1).flatMap(displayedFeatures).filter(f=>plan==='free'||!['basicLinks','basicStats'].includes(f.key)).map(f=><li key={f.key}>{f.label}</li>)}</ul></details>
        </section>
        {returned&&<p className="mp46-notice" role="status">{c.returnNote}</p>}
        <section className="mp46-panel mp46-compare">
          <h2>{c.compare}</h2><p className="mp46-muted">{c.reference}</p>
          <div className="mp46-controls"><div><p className="mp46-muted">{c.billingMarket}</p><div className="mp46-switch">{(['BR','INTL'] as const).map((m,i)=><button key={m} type="button" aria-pressed={market===m} onClick={()=>setMarket(m)}>{textoCheckout(idioma,i)}</button>)}</div></div><div><p className="mp46-muted">{c.cycle}</p><div className="mp46-switch">{(['mensal','anual'] as const).map((v,i)=><button key={v} type="button" aria-pressed={cycle===v} onClick={()=>setCycle(v)}>{textoCheckout(idioma,32+i)}</button>)}</div></div></div>
          <div className="mp46-plan-grid">{ORDER.filter(p=>p!=='equipe'||p===plan).map((p)=>{
            const i=ORDER.indexOf(p), price=market&&p!=='free'&&p!=='equipe'?consultarPrecoInternacionalUnico(p,cycle,market==='BR'?'BR':'US'):null
            return <article className={`mp46-offer ${p===plan?'is-current':''} ${p===selected?'is-selected':''} ${p==='loja'?'is-shop':p==='essencial'?'is-pro':p==='equipe'?'is-legacy':''}`} key={p}>
              <div className="mp46-row"><h3>{obterNomePlano(p)}</h3>{p===selected&&p!==plan&&<small>{c.selected}</small>}</div>
              {p==='free'?<strong className="mp46-price">{c.free}</strong>:p==='equipe'?<span className="mp46-muted">{c.legacy}</span>:price?<div><strong className="mp46-price">{new Intl.NumberFormat(idioma,{style:'currency',currency:price.currency,currencyDisplay:'code'}).format(price.amountMinor/100)}</strong><p className="mp46-muted">{textoCheckout(idioma,cycle==='anual'?5:4)}</p></div>:<p className="mp46-muted">{market?textoCheckout(idioma,6):c.billingMarket}</p>}
              {(p==='loja'||p==='essencial')&&<div className="mp46-premium-pitch"><strong>{b133Text(idioma,p==='loja'?'lojaHeadline':'proHeadline')}</strong><p>{b133Text(idioma,p==='loja'?'lojaAudience':'proAudience')}</p></div>}
              {i>0&&<p className="mp46-muted">{c.includes} {obterNomePlano(ORDER[i-1])}</p>}
              <ul className="mp46-features">{displayedFeatures(p).map(f=><li key={f.key}>{f.label}</li>)}{p!=='loja'&&p!=='essencial'&&permiteFinanceiro(p)&&!FEATURES[p].includes("finance")&&<li>{c.finance}</li>}{p!=='loja'&&p!=='essencial'&&obterLimiteProfissionais(p)>0&&<li>{c.upToProfessionals.replace("{n}",String(obterLimiteProfissionais(p)))}</li>}</ul>
              <div className="mp46-action">{action(p)}</div>
            </article>
          })}</div>
          {downgrade&&<div className="mp46-notice" role="alert"><p>{count===null?extra[1]:c.downgrade}</p><a className="mp46-btn" href={support('minipage')} target="_blank" rel="noopener noreferrer">{c.support}</a></div>}
        </section>
        <section className="mp46-panel"><h2>{c.manage}</h2><p className="mp46-muted">{c.supportNote}</p><div className="mp46-switch"><Link className="mp46-btn" href="/painel/suporte">{c.support}</Link><a className="mp46-btn" href={support()} target="_blank" rel="noopener noreferrer">WhatsApp</a></div></section>
      </>}
    </main></div>
  </div>
}
