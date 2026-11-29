'use client'
import { useEffect, useRef, useState, type MouseEvent } from 'react'
import Link from 'next/link'
import { ArrowUp, ArrowDown, Camera, Check, ChevronRight, Copy, ExternalLink, Image, Link2, Lock, Music, Palette, Play, ShoppingBag, Star, Calendar, Images, LayoutGrid, UserRound } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { garantirPerfilNoServidor } from '../../lib/garantir-perfil-cliente'
import { permiteDestaques, permiteVideos, permiteAgendaEventos, obterLimiteCatalogos, podeUsarCatalogo, permiteSpotify, permiteAlbuns, permiteCardsVisuais, ehPlanoFree } from '../../lib/planos'
import { resolverOrdemPagina } from '../../lib/ordemPagina'
import PainelSidebar from '@/app/components/PainelSidebar'
import { useIdiomaGlobal } from '@/app/components/IdiomaProviderGlobal'
import { editorTexto } from '../../lib/i18n-global/editor-33'
import './editor-33.css'

type Dados = { nome:string; slug:string; bio:string; endereco:string; cidade:string; whatsapp:string; instagram:string }
const vazio:Dados={nome:'',slug:'',bio:'',endereco:'',cidade:'',whatsapp:'',instagram:''}
type Secao={id:string;titulo?:string;ativo?:boolean;formato?:string}
type Grupos={destaques:Secao[];cards:Secao[];videos:Secao[]}
const gruposVazios:Grupos={destaques:[],cards:[],videos:[]}
type Contagens=Record<string,Record<string,number>|null>
const tiposVideo=['minipage','agenda','loja','essencial','equipe']
const slugLimpo=(s:string)=>s.toLowerCase().replace(/\s+/g,'-').replace(/[^a-z0-9-]/g,'')
const texto=(v:unknown)=>typeof v==='string'?v:''
export default function Perfil(){
  const {idioma}=useIdiomaGlobal(); const t=(s:string)=>editorTexto(idioma,s)
  const [dados,setDados]=useState<Dados>(vazio), [base,setBase]=useState<Dados>(vazio)
  const [plano,setPlano]=useState('free'), [foto,setFoto]=useState(''), [capa,setCapa]=useState('')
  const [status,setStatus]=useState<'loading'|'ready'|'empty'|'error'>('loading')
  const [aba,setAba]=useState<'perfil'|'conteudo'|'ordem'>('perfil'), [mobile,setMobile]=useState<'editar'|'previa'>('editar')
  const [ordem,setOrdem]=useState<string[]>([]), [ordemBase,setOrdemBase]=useState<string[]>([]), [ordemOk,setOrdemOk]=useState(false)
  const [grupos,setGrupos]=useState<Grupos>(gruposVazios), [contagens,setContagens]=useState<Contagens>({})
  const [salvando,setSalvando]=useState(false), [msg,setMsg]=useState<{key:string;erro?:boolean;detail?:string}|null>(null), [copiado,setCopiado]=useState(false)
  const usuario=useRef(''), geracao=useRef(0), ocupado=useRef(false)
  const dirty=JSON.stringify(dados)!==JSON.stringify(base)||JSON.stringify(ordem)!==JSON.stringify(ordemBase)
  const mudar=(k:keyof Dados,v:string)=>setDados(d=>({...d,[k]:v}))
  async function load(){
    const g=++geracao.current; usuario.current=''; setStatus('loading'); setDados(vazio);setBase(vazio);setFoto('');setCapa('');setPlano('free');setOrdem([]);setOrdemBase([]);setOrdemOk(false);setGrupos(gruposVazios);setContagens({});setMsg(null);setCopiado(false)
    try{
      const {data:{user},error:authError}=await supabase.auth.getUser();if(g!==geracao.current)return
      if(authError&&!user){setStatus('error');return} if(!user){window.location.href='/login';return}
      usuario.current=user.id
      const {data:p,error}=await supabase.from('perfis').select('*').eq('user_id',user.id).maybeSingle();if(g!==geracao.current)return
      if(error){setStatus('error');return} if(!p){setStatus('empty');return}
      const d={nome:texto(p.nome_negocio),slug:texto(p.slug),bio:texto(p.pagina_descricao_curta||p.descricao),endereco:texto(p.endereco),cidade:texto(p.cidade||p.cidade_estado),whatsapp:texto(p.whatsapp),instagram:texto(p.instagram)}
      setDados(d);setBase(d);setPlano(p.plano_tipo||'free');setFoto(texto(p.foto_perfil_url));setCapa(texto(p.capa_url||p.imagem_capa||p.banner_url))
      const [sd,sc,sv,id,ic,iv]=await Promise.all([
        supabase.from('pagina_destaques_secoes').select('id,titulo,formato,ativo,ordem').eq('user_id',user.id).order('ordem'),
        supabase.from('pagina_cards_secoes').select('id,titulo,ativo,ordem').eq('user_id',user.id).order('ordem'),
        supabase.from('pagina_videos_secoes').select('id,titulo,ativo,ordem').eq('user_id',user.id).order('ordem'),
        supabase.from('pagina_destaques').select('secao_id,ativo').eq('user_id',user.id),
        supabase.from('pagina_cards').select('secao_id,ativo').eq('user_id',user.id),
        supabase.from('pagina_videos').select('secao_id,ativo').eq('user_id',user.id),
      ]);if(g!==geracao.current)return
      if(!sd.error&&!sc.error&&!sv.error&&sd.data&&sc.data&&sv.data){
        setGrupos({destaques:sd.data,cards:sc.data,videos:sv.data})
        const contar=(r:{error:unknown;data:any[]|null})=>{if(r.error||!r.data)return null;const m:Record<string,number>={};for(const x of r.data)if(x.ativo===true&&x.secao_id)m[x.secao_id]=(m[x.secao_id]||0)+1;return m}
        setContagens({destaques:contar(id),cards:contar(ic),videos:contar(iv)})
        const nova=resolverOrdemPagina(p.ordem_secoes_publicas,{destaques:sd.data.map((s:Secao)=>s.id),cards:sc.data.map((s:Secao)=>s.id),videos:sv.data.filter(()=>tiposVideo.includes(String(p.plano_tipo||'').trim().toLowerCase())).map((s:Secao)=>s.id)},{incluirGrupoVazio:true}).map(b=>b.chave)
        setOrdem(nova);setOrdemBase(nova);setOrdemOk(true)
      }
      setStatus('ready')
    }catch{if(g===geracao.current)setStatus('error')}
  }
  useEffect(()=>{
    void load();let timer:ReturnType<typeof setTimeout>|undefined
    const {data:l}=supabase.auth.onAuthStateChange((event,session)=>{
      if(event==='SIGNED_OUT'){++geracao.current;usuario.current='';setStatus('loading');window.location.href='/login';return}
      if(event!=='INITIAL_SESSION'&&session?.user?.id&&session.user.id!==usuario.current){++geracao.current;setStatus('loading');clearTimeout(timer);timer=setTimeout(()=>void load(),0)}
    })
    return()=>{++geracao.current;clearTimeout(timer);l.subscription.unsubscribe()}
  },[])
  useEffect(()=>{if(!dirty)return;const f=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=''};window.addEventListener('beforeunload',f);return()=>window.removeEventListener('beforeunload',f)},[dirty])
  function sair(e:MouseEvent<HTMLDivElement>){const a=e.target instanceof Element?e.target.closest('a[href]'):null;if(!a||a.getAttribute('target')==='_blank')return;const url=new URL(a.getAttribute('href')||'',window.location.href);if(url.origin!==window.location.origin||url.pathname===window.location.pathname)return;if(salvando||(dirty&&!window.confirm(t('Descartar alterações não salvas?')))){e.preventDefault();e.stopPropagation()}}
  async function sessao(){const id=usuario.current;const {data:{user}}=await supabase.auth.getUser();return id&&user?.id===id&&usuario.current===id?id:''}
  async function criar(){if(ocupado.current)return;ocupado.current=true;setSalvando(true);try{const id=await sessao();if(!id){setMsg({key:'Sessão alterada. Recarregue a página.',erro:true});return}const r=await garantirPerfilNoServidor();if(!r.ok){setMsg({key:'Não foi possível criar o perfil.',erro:true,detail:r.erro});return}if(!r.criado&&r.motivo==='PROFISSIONAL_DE_EQUIPE'){setMsg({key:'Esta conta não possui página própria.',erro:true});return}await load()}catch{setMsg({key:'Não foi possível criar o perfil.',erro:true})}finally{ocupado.current=false;setSalvando(false)}}
  async function salvar(){
    if(ocupado.current||status!=='ready'||!dirty)return
    if(!dados.nome.trim()||!slugLimpo(dados.slug)){setMsg({key:'Nome e endereço da página são obrigatórios.',erro:true});return}
    ocupado.current=true;setSalvando(true);setMsg(null);const g=geracao.current;const d={...dados,nome:dados.nome.trim(),slug:slugLimpo(dados.slug),bio:dados.bio.trim(),endereco:dados.endereco.trim(),cidade:dados.cidade.trim(),instagram:dados.instagram.trim(),whatsapp:dados.whatsapp.replace(/\D/g,'')};const o=ordem
    try{
      const id=await sessao();if(!id||g!==geracao.current){if(g===geracao.current)setMsg({key:'Sessão alterada. Recarregue a página.',erro:true});return}
      // Só escreve campos realmente editados; não regrava tema, agenda, mídia, promoções ou plano.
      const payload:Record<string,unknown>={}
      const mapa={nome:'nome_negocio',slug:'slug',endereco:'endereco',cidade:'cidade',whatsapp:'whatsapp',instagram:'instagram'} as const
      for(const k of Object.keys(mapa) as (keyof typeof mapa)[])if(dados[k]!==base[k])payload[mapa[k]]=d[k]||null
      if(dados.bio!==base.bio){payload.pagina_descricao_curta=d.bio||null;if(!d.bio)payload.descricao=null}
      const mudouOrdem=ordemOk&&JSON.stringify(o)!==JSON.stringify(ordemBase);if(mudouOrdem)payload.ordem_secoes_publicas=o
      if(Object.keys(payload).length){const {data,error}=await supabase.from('perfis').update(payload).eq('user_id',id).select('id').maybeSingle();if(g!==geracao.current)return;if(error||!data){setMsg({key:'Não foi possível salvar.',erro:true,detail:error?.message});return}}
      if(g!==geracao.current)return
      const novaBase={...base};for(const k of Object.keys(d) as (keyof Dados)[])if(dados[k]!==base[k])novaBase[k]=d[k]
      setBase(novaBase);setDados(novaBase);if(mudouOrdem)setOrdemBase(o);setMsg({key:'Alterações salvas.'})
    }catch{if(g===geracao.current)setMsg({key:'Não foi possível salvar.',erro:true})}finally{ocupado.current=false;setSalvando(false)}
  }
  const pub=base.slug?`https://minipage.pro/${base.slug}`:''
  async function copiar(){try{await navigator.clipboard.writeText(pub);setCopiado(true);setTimeout(()=>setCopiado(false),1800)}catch{setMsg({key:'Não foi possível copiar o link.',erro:true})}}
  const modulos=[
    {nome:'Aparência',href:'aparencia',icon:Palette,ok:true}, {nome:'Links',href:'links',icon:Link2,ok:true},
    {nome:'Destaques',href:'destaques',icon:Star,ok:permiteDestaques(plano)}, {nome:'Álbuns e fotos',href:'albuns',icon:Images,ok:permiteAlbuns(plano)},
    {nome:'Links visuais',href:'cards',icon:LayoutGrid,ok:permiteCardsVisuais(plano)}, {nome:'Vídeos',href:'videos',icon:Play,ok:permiteVideos(plano)},
    {nome:'Spotify',href:'spotify',icon:Music,ok:permiteSpotify(plano)}, {nome:'Agenda / Eventos',href:'eventos',icon:Calendar,ok:permiteAgendaEventos(plano)},
    {nome:'Catálogo',href:'catalogo',icon:ShoppingBag,ok:obterLimiteCatalogos(plano)>0},
  ]
  const nomes:Record<string,string>={destaques:'Destaques',albuns:'Álbuns e fotos',links:'Links',agenda:'Agenda / Eventos',catalogo:'Catálogo',videos:'Vídeos',cards:'Links visuais',spotify:'Spotify'}
  function linha(chave:string){
    const [tipo,id]=chave.split(':');const m=modulos.find(x=>x.nome===nomes[tipo]);let titulo=t(nomes[tipo]||tipo), aviso=(m&&!m.ok||tipo==='catalogo'&&!podeUsarCatalogo(plano))?t('Indisponível no plano'):'';let href=m?.href
    if(id&&['destaques','cards','videos'].includes(tipo)){const s=grupos[tipo as keyof Grupos].find(x=>x.id===id);titulo=s?.titulo?.trim()||t('Seção sem título');href=tipo+'/'+id;const c=contagens[tipo];if(!s||s.ativo!==true)aviso=t('Oculta na página');else if(!aviso&&c&&!(c[id]>0))aviso=t('Sem itens ativos')}
    else if(!id&&['destaques','cards'].includes(tipo))aviso=t('Nenhuma seção criada')
    return {titulo,aviso,href,ok:m?.ok!==false}
  }
  function mover(i:number,delta:number){if(!ordemOk||salvando)return;setOrdem(v=>{const j=i+delta;if(j<0||j>=v.length)return v;const a=[...v];[a[i],a[j]]=[a[j],a[i]];return a})}
  const campo=(k:keyof Dados,label:string,type='text')=><label className="mp33-field"><span>{t(label)}</span><input type={type} value={dados[k]} onChange={e=>mudar(k,e.target.value)} disabled={salvando}/></label>
  return <div className="mp33-root" onClickCapture={sair}><PainelSidebar nome={base.nome} tituloMobile={t('Minha MiniPage')}/><div className="psb-main"><main className="mp33">
    <header className="mp33-header"><div><h1>{t('Minha MiniPage')}</h1>{pub&&<div className="mp33-url"><span>{pub.replace('https://','')}</span><button type="button" title={t('Copiar link')} aria-label={t('Copiar link')} onClick={copiar}>{copiado?<Check size={16}/>:<Copy size={16}/>}</button><a href={pub} target="_blank" rel="noopener noreferrer" title={t('Ver página')} aria-label={t('Ver página')}><ExternalLink size={16}/></a></div>}</div>{status==='ready'&&<button type="button" className="mp33-save" onClick={salvar} disabled={salvando||!dirty}><Check size={18}/>{t(salvando?'Salvando...':'Salvar alterações')}</button>}</header>
    {msg&&<div className={'mp33-message'+(msg.erro?' error':'')} role={msg.erro?'alert':'status'}>{t(msg.key)}{msg.detail&&<small>{msg.detail}</small>}</div>}
    {status==='loading'&&<div className="mp33-card" role="status">{t('Carregando...')}</div>}
    {status==='error'&&<div className="mp33-card" role="alert">{t('Não foi possível carregar o perfil.')} <button className="mp33-secondary" onClick={load}>{t('Tentar novamente')}</button></div>}
    {status==='empty'&&<div className="mp33-card">{t('Esta conta não possui página própria.')} <button className="mp33-save" disabled={salvando} onClick={criar}>{t('Criar meu perfil')}</button></div>}
    {status==='ready'&&<>
    <div className="mp33-mobile-tabs"><button aria-pressed={mobile==='editar'} onClick={()=>setMobile('editar')}>{t('Editar')}</button><button aria-pressed={mobile==='previa'} onClick={()=>setMobile('previa')}>{t('Visualizar')}</button></div>
    <div className={'mp33-grid mp33-show-'+mobile}>
      <div className="mp33-edit"><nav className="mp33-tabs" aria-label={t('Ferramentas de edição')}>{([['perfil','Meu perfil'],['conteudo','Conteúdo'],['ordem','Organizar']] as const).map(([k,l])=><button key={k} aria-pressed={aba===k} onClick={()=>setAba(k)}>{t(l)}</button>)}</nav>
      {aba==='perfil'&&<>
        <Link href="/painel/perfil/importar-instagram" className="mp33-import"><Camera size={20}/><strong>{t('Importar Instagram')}</strong><ChevronRight size={18}/></Link>
        <section className="mp33-card"><div className="mp33-media">{!ehPlanoFree(plano)&&<Link href="/painel/perfil/aparencia" className="mp33-banner" aria-label={t('Alterar banner')}>{capa?<img src={capa} alt=""/>:<Image size={28}/>}<span><Camera size={15}/>{t('Alterar banner')}</span></Link>}<Link href="/painel/perfil/aparencia" className="mp33-photo"><span className="mp33-avatar">{foto?<img src={foto} alt=""/>:<UserRound size={25}/>}</span><span>{t('Alterar foto')}</span><ChevronRight size={16}/></Link></div>
          {campo('nome','Nome da página')}<label className="mp33-field"><span>{t('Endereço da página')}</span><div className="mp33-slug"><span>minipage.pro/</span><input value={dados.slug} onChange={e=>mudar('slug',slugLimpo(e.target.value))} disabled={salvando}/></div></label>
          <label className="mp33-field"><span>{t('Biografia')}</span><textarea rows={4} value={dados.bio} onChange={e=>mudar('bio',e.target.value)} disabled={salvando}/></label>
          <details className="mp33-extra"><summary>{t('Contato e localização')}<ChevronRight size={16}/></summary><div className="mp33-fields">{campo('whatsapp','WhatsApp','tel')}{campo('instagram','Instagram')}{campo('cidade','Cidade / Estado')}{campo('endereco','Endereço (opcional)')}</div></details>
        </section></>}
      {aba==='conteudo'&&<section className="mp33-card mp33-modules">{modulos.map(m=><Link key={m.href} href={m.ok?'/painel/perfil/'+m.href:'/painel/plano'} className="mp33-module"><span className="mp33-module-icon"><m.icon size={19}/></span><strong>{t(m.nome)}</strong>{m.ok?<ChevronRight size={18}/>:<Lock size={16} aria-label={t('Indisponível no plano')}/>}</Link>)}{permiteVideos(plano)&&<Link className="mp33-secondary" href="/painel/perfil/videos/importar">{t('Importar YouTube')}<ChevronRight size={16}/></Link>}{!permiteSpotify(plano)&&<Link className="mp33-secondary" href="/painel/perfil/links">{t('Adicionar link Spotify')}<ChevronRight size={16}/></Link>}</section>}
      {aba==='ordem'&&<section className="mp33-card mp33-order"><h2>{t('Ordem da página')}</h2>{!ordemOk?<p role="alert">{t('Não foi possível carregar as seções.')}</p>:ordem.map((k,i)=>{const l=linha(k);return <div className="mp33-order-row" key={k}><span className="mp33-num">{i+1}</span><div>{l.href&&l.ok?<Link href={'/painel/perfil/'+l.href}>{l.titulo}</Link>:<strong>{l.titulo}</strong>}{l.aviso&&<small>{l.aviso}</small>}</div><button disabled={i===0||salvando} aria-label={t('Mover para cima')} onClick={()=>mover(i,-1)}><ArrowUp size={17}/></button><button disabled={i===ordem.length-1||salvando} aria-label={t('Mover para baixo')} onClick={()=>mover(i,1)}><ArrowDown size={17}/></button></div>})}</section>}
      </div>
      <aside className="mp33-preview"><div className="mp33-card mp33-preview-card"><h2>{t('Prévia do perfil')}</h2><div className="mp33-phone"><div className="mp33-phone-screen">{!ehPlanoFree(plano)&&capa&&<img className="mp33-preview-cover" src={capa} alt=""/>}<div className="mp33-preview-body"><div className="mp33-preview-avatar">{foto?<img src={foto} alt=""/>:<UserRound size={32}/>}</div><h3>{dados.nome||t('Nome da página')}</h3>{dados.slug&&<p>@{dados.slug}</p>}{dados.bio&&<p className="mp33-preview-bio">{dados.bio}</p>}<div className="mp33-preview-social">{dados.instagram&&<span><Camera size={18}/></span>}{dados.whatsapp&&<span>WhatsApp</span>}</div>{(dados.cidade||dados.endereco)&&<p>{dados.endereco||dados.cidade}</p>}</div></div></div><p className="mp33-hint">{t('Prévia da identidade em edição. O tema e o conteúdo completo estão na página publicada.')}</p>{pub&&<a className="mp33-secondary" href={pub} target="_blank" rel="noopener noreferrer">{t('Ver página publicada')}<ExternalLink size={15}/></a>}</div></aside>
    </div></>}
  </main></div></div>
}
