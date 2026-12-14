'use client'
import { useEffect, useState, useRef } from 'react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import SeletorIdiomaGlobal from './SeletorIdiomaGlobal'
import { supabase } from '../lib/supabase'
import {readUi} from '../lib/mp3/ui-read'
import { useIdiomaGlobal } from './IdiomaProviderGlobal'
import { inicioTexto } from '../lib/i18n-global/inicio-31'
import NotificacoesSino from './NotificacoesSino'
import InicioIcon from './InicioIcon'
import {shopsText} from '../lib/mp3/b90-shops'
import {communityText} from '../lib/mp3/communities-copy'
import {feedText} from '../lib/mp3/feed-copy'
import {exploreText} from '../lib/mp3/explore-copy'
import { permiteFinanceiro, permiteAgenda, podeUsarProfissionais } from '../lib/planos'
// Navegação compartilhada pelo início e pelas páginas legadas; as permissões reais continuam no layout e no backend.
const ADMIN_IDS=['618aedd1-f174-4419-b4b2-b81b8dd1c47e','f2203e3c-9d23-4635-9d14-b990b5198b8a']
type Item={h:string,l:string,i:string,show?:boolean}
export default function InicioSidebar({nome,plano,profissional=false,legacy=false}:{nome:string,plano:string,profissional?:boolean,legacy?:boolean}){
 const {idioma}=useIdiomaGlobal(); const t=(s:string)=>inicioTexto(idioma,s)
 const router=useRouter(); const path=usePathname(); const dialog=useRef<HTMLDialogElement>(null)
 const [communities,setCommunities]=useState(false)
 const [commerce,setCommerce]=useState(false)
 const [explore,setExplore]=useState(false)
 const [feed,setFeed]=useState(false)
 const [admin,setAdmin]=useState(false); const [afiliado,setAfiliado]=useState(false); const [ready,setReady]=useState(false)
 useEffect(()=>{let alive=true,actor='';const {data:{subscription}}=supabase.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT'||(actor&&session?.user.id!==actor)){alive=false;setAdmin(false);setAfiliado(false);setFeed(false);setCommerce(false);setExplore(false);setCommunities(false);setReady(false)}}); (async()=>{try{
   const {data:{user}}=await supabase.auth.getUser(); if(!user||!alive)return
   actor=user.id;setAdmin(ADMIN_IDS.includes(user.id))
   const {data:{session}}=await supabase.auth.getSession(); const token=session?.user.id===actor?session.access_token:undefined
   if(token&&alive){if(process.env.NEXT_PUBLIC_MP3_FEED_NAV_ENABLED==='true')void readUi('feed',token).then(async r=>{const d=await r.json();if(alive&&r.ok&&d.available===true)setFeed(true)}).catch(()=>{});if(process.env.NEXT_PUBLIC_MP3_EXPLORE_NAV_ENABLED==='true')void readUi('explore',token).then(async r=>{const d=await r.json();if(alive&&r.ok&&d.available===true)setExplore(true)}).catch(()=>{});if(process.env.NEXT_PUBLIC_MP3_COMMERCE_NAV_ENABLED==='true')void readUi('commerce',token).then(async r=>{const d=await r.json();if(alive&&r.ok&&d.available===true&&d.commercial===true)setCommerce(true)}).catch(()=>{});if(process.env.NEXT_PUBLIC_MP3_COMMUNITIES_NAV_ENABLED==='true')void readUi('communities',token).then(async r=>{const d=await r.json();if(alive&&r.ok&&d.available===true)setCommunities(true)}).catch(()=>{});const r=await readUi('affiliate',token);const d=await r.json();if(alive&&r.ok&&d?.afiliado===true)setAfiliado(true)}
 }catch{/* menu de afiliado permanece oculto se não confirmado */}finally{if(alive)setReady(true)}})();return()=>{alive=false;subscription.unsubscribe()}},[])
 const ativo=(href:string)=>href==='/painel'?path===href:path===href||path.startsWith(href+'/')||(href==='/painel/produtos'&&(path==='/painel/minhas-lojas'||path==='/painel/commerce'||path.startsWith('/painel/commerce/')))
 useEffect(()=>{dialog.current?.close()},[path])
 const items: {title?:string; links:Item[]}[]=profissional?[{links:[{h:'/painel/minha-agenda',l:'Minha agenda',i:'calendar'},{h:'/painel/meu-desempenho',l:'Meu desempenho',i:'chart'},{h:'/painel/alterar-senha',l:'Alterar senha',i:'settings'}]}]:[
  {links:[{h:'/painel',l:'Início',i:'home'},{h:'/painel/feed',l:'mp3-feed',i:'menu',show:feed},{h:'/painel/comunidades',l:'mp3-communities',i:'users',show:communities},{h:'/painel/produtos',l:'mp3-commerce',i:'package',show:commerce},{h:'/painel/explorar',l:'mp3-explore',i:'search',show:explore}]},
  {title:'MINHA MINIPAGE',links:[{h:'/painel/perfil',l:'Minha MiniPage',i:'edit'},{h:'/painel/cartao',l:'Meu cartão',i:'card'},{h:'/painel/desempenho',l:'Desempenho',i:'chart'},{h:'/painel/integracoes',l:'Integrações',i:'link'},{h:'/painel/vendas-externas',l:'Vendas externas',i:'bag'}]},
  {title:'GESTÃO',links:[{h:'/painel/agendamentos',l:'Agenda',i:'calendar',show:permiteAgenda(plano)},{h:'/painel/financeiro',l:'Financeiro',i:'chart',show:permiteFinanceiro(plano)},{h:'/painel/servicos',l:'Serviços',i:'settings',show:permiteAgenda(plano)},{h:'/painel/profissionais',l:'Profissionais',i:'users',show:podeUsarProfissionais(plano)}]},
  {title:'AFILIADOS',links:[{h:'/painel/afiliado',l:'Meu painel de afiliado',i:'users',show:afiliado}]},
  {title:'CONTA',links:[{h:'/painel/parceiros',l:'Parceiros',i:'users',show:admin},{h:'/painel/plano',l:'Meu plano',i:'card'},{h:'/painel/alterar-senha',l:'Conta e acesso',i:'settings'},{h:'/painel/suporte',l:'Suporte',i:'help'}]}
 ]
 async function sair(){await supabase.auth.signOut();router.push('/login')}
 const nav=(mobile=false)=><nav aria-label={t('Menu')} className="mpi-nav">{items.map((g,index)=>{const links=g.links.filter(x=>x.show!==false);return links.length>0&&<div key={index} className="mpi-nav-group">{g.title&&<p>{t(g.title)}</p>}{links.map(x=><Link key={x.h} href={x.h} onClick={()=>mobile&&dialog.current?.close()} aria-current={ativo(x.h)?'page':undefined} className={ativo(x.h)?'mpi-nav-link mpi-active':'mpi-nav-link'}><InicioIcon name={x.i} size={19}/><span>{x.l==='mp3-feed'?feedText(idioma,'feed'):x.l==='mp3-explore'?exploreText(idioma,'title'):x.l==='mp3-communities'?communityText(idioma,'title'):x.l==='mp3-commerce'?shopsText(idioma,'title'):t(x.l)}</span></Link>)}</div>})}</nav>
 const brand=<span className="mpi-brand"><img src="/brand/minipage-icone.svg" width="32" height="32" alt=""/><strong>MiniPage <span>Pro</span></strong></span>
 const account=<Link href="/painel/alterar-senha" className="mpi-account" title={t('Conta e acesso')}><span className="mpi-avatar">{nome.charAt(0).toUpperCase()||'M'}</span><span className="mpi-account-label"><strong>{nome}</strong><small>{t('Minha conta')}</small></span></Link>
 return <>
  <aside className="mpi-sidebar"><div className="mpi-sidebar-brand">{brand}{legacy&&ready&&<NotificacoesSino alinhamento="left"/>}</div>{nav()}<div className="mpi-sidebar-foot">{account}<button className="mpi-signout" onClick={sair}><InicioIcon name="exit" size={18}/>{t('Sair')}</button></div></aside>
  <header className="mpi-mobile-header">{brand}<div className="mpi-header-actions">{ready&&<NotificacoesSino/>}<Link className="mpi-avatar" href="/painel/alterar-senha" aria-label={t('Conta e acesso')}>{nome.charAt(0).toUpperCase()||'M'}</Link></div></header>
  <nav className="mpi-bottom" aria-label={t('Menu')}>{(profissional?[{h:'/painel/minha-agenda',l:'Minha agenda',i:'calendar'},{h:'/painel/meu-desempenho',l:'Meu desempenho',i:'chart'},{h:'/painel/alterar-senha',l:'Alterar senha',i:'settings'}]:[{h:'/painel',l:'Início',i:'home'},{h:'/painel/perfil',l:'Editar',i:'edit'},{h:'/painel/desempenho',l:'Desempenho',i:'chart'}]).map(x=><Link key={x.h} href={x.h} aria-current={ativo(x.h)?'page':undefined}><InicioIcon name={x.i}/><span>{x.l==='mp3-feed'?feedText(idioma,'feed'):x.l==='mp3-explore'?exploreText(idioma,'title'):x.l==='mp3-communities'?communityText(idioma,'title'):x.l==='mp3-commerce'?shopsText(idioma,'title'):t(x.l)}</span></Link>)}<button onClick={()=>dialog.current?.showModal()} aria-label={t('Abrir menu')} aria-current={!(profissional?['/painel/minha-agenda','/painel/meu-desempenho','/painel/alterar-senha']:['/painel','/painel/perfil','/painel/desempenho']).some(ativo)?'page':undefined}><InicioIcon name="menu"/><span>{t('Menu')}</span></button></nav>
  <dialog ref={dialog} className="mpi-menu-dialog" aria-label={t('Menu')}><div className="mpi-dialog-head">{brand}<button className="mpi-icon-button" onClick={()=>dialog.current?.close()} aria-label={t('Fechar')}><InicioIcon name="close"/></button></div>{nav(true)}<div className="mpi-menu-language"><SeletorIdiomaGlobal compacto /></div><div className="mpi-sidebar-foot">{account}<button className="mpi-signout" onClick={sair}><InicioIcon name="exit" size={18}/>{t('Sair')}</button></div></dialog>
 </>
}
