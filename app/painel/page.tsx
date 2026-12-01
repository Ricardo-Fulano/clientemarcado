'use client'
import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import {supabase} from '../lib/supabase'
import {publicarSmartImportPendente} from '../lib/smart-import-pendente'
import {permiteAlbuns,podeUsarCatalogo,obterNomePlano} from '../lib/planos'
import {useIdiomaGlobal} from '../components/IdiomaProviderGlobal'
import {inicioTexto} from '../lib/i18n-global/inicio-31'
import InicioSidebar from '../components/InicioSidebar'
import InicioIcon from '../components/InicioIcon'
import NotificacoesSino from '../components/NotificacoesSino'
import './inicio-31.css'
import {activities,activityOf,activityLabels,orderTools,type Activity} from '../lib/mp3/activity'

type Perfil={nome_negocio?:string|null,slug?:string|null,plano_tipo?:string|null,status_acesso?:string|null,foto_perfil_url?:string|null,pagina_descricao_curta?:string|null,descricao?:string|null}
type QRFactory=(typeNumber:number,level:string)=>{addData:(text:string)=>void,make:()=>void,createDataURL:(cellSize?:number,margin?:number)=>string}
export default function Home(){
 const {idioma}=useIdiomaGlobal();const t=(s:string)=>inicioTexto(idioma,s)
 const [perfil,setPerfil]=useState<Perfil|null>(null),[loading,setLoading]=useState(true),[failed,setFailed]=useState(false)
 const [importMsg,setImportMsg]=useState(''),[notice,setNotice]=useState(''),[reload,setReload]=useState(0),[qr,setQr]=useState(''),[qrFailed,setQrFailed]=useState(false)
 const [activity,setActivity]=useState<Activity>('general'),[activityUser,setActivityUser]=useState('')
 const activityText=activityLabels(idioma)
 function changeActivity(value:string){const next=activityOf(value);setActivity(next);if(activityUser){try{localStorage.setItem('mp3_activity_'+activityUser,next)}catch{}}}
 const qrDialog=useRef<HTMLDialogElement>(null)
 const running=useRef(false)
 useEffect(()=>{if(running.current)return;running.current=true;void load()},[])
 async function load(){
  try{
   setLoading(true);setFailed(false)
   const {data:{user}}=await supabase.auth.getUser();if(!user){window.location.href='/login';return}
   const {data:p,error}=await supabase.from('perfis').select('*').eq('user_id',user.id).maybeSingle();if(error)throw error
   // Preserva redirecionamentos da base publicada: afiliado puro e onboarding por usuário.
   const incompleto=!p?.foto_perfil_url&&!(p?.pagina_descricao_curta||p?.descricao)
   if(incompleto){
    if(!p){try{const {data:{session}}=await supabase.auth.getSession();const token=session?.access_token;if(token){const r=await fetch('/api/afiliado/me',{headers:{Authorization:'Bearer '+token}});const d=await r.json();if(r.ok&&d?.afiliado===true){window.location.href='/painel/afiliado';return}}}catch{/* preserva fluxo de onboarding */}}
    let visto=false;try{visto=localStorage.getItem(`minipage_onboarding_visto_${user.id}`)==='1'}catch{}
    if(!visto){window.location.href='/painel/criar-minipage';return}
   }
   setActivityUser(user.id);setActivity('general');try{setActivity(activityOf(localStorage.getItem('mp3_activity_'+user.id)))}catch{}
   setPerfil(p)
   // Mantém processamento de Smart Import antes de montar a prévia real.
   if(permiteAlbuns(p?.plano_tipo)&&!['bloqueado','cancelado','aguardando_pagamento','em_atraso'].includes(String(p?.status_acesso||''))){
    try{const n=await publicarSmartImportPendente(user.id);if(n)setImportMsg('Fotos e vídeos selecionados foram processados. Confira sua MiniPage.')}
    catch{setImportMsg('Não foi possível concluir a verificação das mídias importadas. Recarregue o painel para tentar novamente. Seu plano e seus conteúdos existentes foram preservados.')}
   }
  }catch{setFailed(true)}finally{setLoading(false)}
 }
 const nome=perfil?.nome_negocio||t('Seu negócio'),plano=perfil?.plano_tipo||'free',slug=perfil?.slug?.trim()||''
 const slugPath=slug?'/'+encodeURIComponent(slug):'',pubUrl=slugPath?'https://minipage.pro'+slugPath:''
 async function copiar(){if(!pubUrl)return;try{await navigator.clipboard.writeText(pubUrl);setNotice('Link copiado!')}catch{setNotice('Não foi possível copiar. Selecione o endereço e copie manualmente.')}}
 async function compartilhar(){if(!pubUrl)return;if(navigator.share){try{await navigator.share({title:nome,url:pubUrl});return}catch(e){if(e instanceof Error&&e.name==='AbortError')return}}await copiar()}
 async function abrirQr(){
  qrDialog.current?.showModal();if(qr)return;setQrFailed(false)
  try{
   // Usa biblioteca já versionada no projeto; nenhuma requisição a serviço de QR externo.
   const mod=await import('../lib/vendor/qrcode-generator.mjs') as unknown as {default?:QRFactory,qrcode?:QRFactory}
   const factory=mod.default||mod.qrcode;if(typeof factory!=='function')throw new Error('QR indisponível')
   const code=factory(0,'M');code.addData(pubUrl);code.make();setQr(code.createDataURL(6,24))
  }catch{setQrFailed(true)}
 }
 const personalizar=[{l:'Meu perfil',i:'user',h:'/painel/perfil'},{l:'Aparência',i:'palette',h:'/painel/perfil/aparencia'},{l:'Links',i:'link',h:'/painel/perfil/links'},{l:'Destaques',i:'star',h:'/painel/perfil/destaques'},{l:'Álbuns e fotos',i:'image',h:'/painel/perfil/albuns',allowed:permiteAlbuns(plano)},{l:'Vídeos',i:'video',h:'/painel/perfil/videos'},{l:'Spotify',i:'music',h:'/painel/perfil/spotify'},{l:'Catálogo',i:'bag',h:'/painel/perfil/catalogo',allowed:podeUsarCatalogo(plano)}]
 if(loading||failed)return <div className="mp-inicio mpi-loading"><div><img src="/brand/minipage-icone.svg" width="44" height="44" alt="MiniPage Pro"/><p role="status">{t(failed?'Não foi possível carregar sua MiniPage.':'Carregando...')}</p>{failed&&<button className="mpi-primary" onClick={()=>void load()}>{t('Tentar novamente')}</button>}</div></div>
 return <div className="mp-inicio">
  <InicioSidebar nome={nome} plano={plano}/>
  <main className="mpi-main">
   <header className="mpi-titlebar"><div><p className="mpi-eyebrow">{t('Início')}</p><h1>{t('Minha MiniPage')}</h1><p className="mpi-subtitle">{t('Sua presença digital, em um só lugar.')}</p></div><div className="mpi-desktop-actions"><NotificacoesSino/><Link className="mpi-avatar" href="/painel/alterar-senha" aria-label={t('Conta e acesso')}>{nome.charAt(0).toUpperCase()||'M'}</Link></div></header>
   {pubUrl&&<section className="mpi-address" aria-label={t('Seu endereço')}><div className="mpi-address-main"><span className="mpi-address-icon"><InicioIcon name="link"/></span><div className="mpi-address-text"><p>{t('Seu endereço')}</p><input aria-label={t('Seu endereço')} value={pubUrl.replace('https://','')} readOnly onFocus={e=>e.currentTarget.select()}/></div><button className="mpi-icon-button" onClick={copiar} title={t('Copiar link')} aria-label={t('Copiar link')}><InicioIcon name="copy"/></button></div><div className="mpi-address-actions"><button onClick={compartilhar}><InicioIcon name="share"/><span>{t('Compartilhar')}</span></button><button onClick={abrirQr}><InicioIcon name="qr"/><span>{t('QR Code')}</span></button><a href={slugPath}><InicioIcon name="link"/><span>{t('Ver página')}</span></a></div></section>}
   {notice&&<p className="mpi-notice" role="status">{t(notice)}</p>}
   {importMsg&&<p className="mpi-notice" role="status">{t(importMsg)}</p>}
   <div className="mpi-workspace">
    <section className="mpi-preview-panel"><div className="mpi-panel-heading"><div><span className="mpi-eyebrow">{t('Página pública')}</span><h2>{t('Prévia da página')}</h2></div>{slug&&<button className="mpi-icon-button" onClick={()=>setReload(n=>n+1)} title={t('Atualizar prévia')} aria-label={t('Atualizar prévia')}><InicioIcon name="refresh"/></button>}</div>
     {slug?<><div className="mpi-device"><div className="mpi-device-top"><span/><span/></div><iframe key={`${slug}-${reload}`} title={t('Prévia da página')} src={slugPath} referrerPolicy="same-origin" className="mpi-preview-frame" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"/><div className="mpi-device-bottom"><span/></div></div><Link href="/painel/perfil" className="mpi-primary mpi-edit"><InicioIcon name="edit"/>{t('Editar MiniPage')}</Link><a className="mpi-preview-hint" href={slugPath}>{t('Abra a página para conferir todos os detalhes.')}</a></>:<div className="mpi-empty"><InicioIcon name="link" size={36}/><p>{t('Sua página ainda não tem um endereço.')}</p><Link className="mpi-primary" href="/painel/criar-minipage">{t('Crie sua MiniPage')}</Link></div>}
    </section>
    <section className="mpi-customize"><div className="mpi-panel-heading"><div><span className="mpi-eyebrow">{t('Identidade e conteúdo')}</span><h2>{t('Personalizar')}</h2><p>{t('Edite o conteúdo e a aparência da sua página.')}</p></div></div><div style={{marginBottom:12,minWidth:0}}><label htmlFor="mp3-activity" style={{display:'block',fontSize:13,marginBottom:6}}>{activityText[0]}</label><select id="mp3-activity" value={activity} onChange={e=>changeActivity(e.target.value)} aria-describedby="mp3-activity-help" style={{width:'100%',maxWidth:'100%',background:'#0B0A10',color:'#FFFFFF',border:'1px solid #595660',borderRadius:8,padding:10,fontSize:14}}>{activities.map((a,i)=><option key={a} value={a}>{activityText[i+1]}</option>)}</select><small id="mp3-activity-help" style={{display:'block',marginTop:6,color:'#bcbac3',overflowWrap:'anywhere'}}>{activityText[11]}</small></div><div className="mpi-tools">{orderTools(personalizar,activity).map(x=><Link className="mpi-tool" key={x.h} href={x.allowed===false?'/painel/plano':x.h}><span className="mpi-tool-icon"><InicioIcon name={x.i}/></span><span className="mpi-tool-label">{t(x.l)}{x.allowed===false&&<small>{t('Disponível em outros planos')}</small>}</span><InicioIcon name={x.allowed===false?'lock':'chevron'} size={17}/></Link>)}</div><div className="mpi-plan"><div><small>{t('Plano atual')}</small><strong>{obterNomePlano(plano)}</strong></div><Link href="/painel/plano">{t('Gerenciar plano')}<InicioIcon name="chevron" size={16}/></Link></div></section>
   </div>
  </main>
  <dialog className="mpi-qr-dialog" ref={qrDialog} aria-label={t('QR Code')}><div className="mpi-dialog-head"><h2>{t('QR Code')}</h2><button className="mpi-icon-button" onClick={()=>qrDialog.current?.close()} aria-label={t('Fechar')}><InicioIcon name="close"/></button></div><p>{t('Escaneie para abrir sua MiniPage.')}</p>{qr?<img className="mpi-qr-image" src={qr} alt={t('QR Code')}/>:<p role="status">{t(qrFailed?'Não foi possível carregar o QR Code.':'Carregando...')}</p>}<Link className="mpi-primary" href="/painel/cartao">{t('Abrir cartão digital')}</Link></dialog>
 </div>
}
