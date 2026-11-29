'use client'
import { useEffect, useState, useRef } from 'react'
import { supabase } from '../../../lib/supabase'
import Link from 'next/link'
import { ArrowLeft, ArrowUp, ArrowDown, Pencil, Trash2, Mail, MapPin, Link2, Music, Plus, X, Check, UserRound } from 'lucide-react'
import PainelSidebar from '@/app/components/PainelSidebar'
import VerMiniPageButton from '@/app/components/VerMiniPageButton'
import { useIdiomaGlobal } from '../../../components/IdiomaProviderGlobal'
import { links35 } from '../../../lib/i18n-global/links-35'
import { getTema } from '../../../lib/tema-publico'
import './links-35.css'
import { LINK_IMAGE_BUCKET, linkImageUrl } from '../../../lib/link-imagem'
import LinkImagem from '../../../components/LinkImagem'
import { obterLimiteLinksRapidos } from '../../../lib/planos'
import { PLATAFORMAS_LINK, normalizarInstagram, normalizarFacebook, detectarTipoPorUrl, detectarTipoPorTitulo, escolherTipoDoIcone } from '../../../lib/plataformasLinks'
import { MARCAS, detectarOrigemDoLink, rotuloDaMarca, iconeDaMarca, corDaMarcaParaTema, escolhaManualValida } from '../../../lib/marcas'
import IconeMarca from '../../../components/IconeMarca'

// Icone compacto por tipo de link, so pra identificacao visual rapida no card - nao precisa
// ser tao elaborado quanto os icones da pagina publica. lucide-react (v1.47+) removeu os
// icones de marca/logo (Instagram, Youtube, Facebook nao existem mais como export) - por
// isso os SVGs de marca sao customizados aqui, reaproveitando exatamente os mesmos paths
// ja usados na pagina publica (slug) pra garantir fidelidade visual identica.
function IconePlataforma({ tipo }: { tipo: string }) {
  const tamanho = 18
  // marcas com icone verificado (Simple Icons, CC0): mesmo desenho da pagina publica, cor da marca com contraste no painel escuro
  const marca = iconeDaMarca(tipo)
  if (marca) return <span style={{ color: corDaMarcaParaTema(marca.cor, 'dark'), display: 'inline-flex' }}><IconeMarca id={tipo} size={tamanho} /></span>
  if (tipo === 'minipage') return <IconeMarca id="minipage" size={tamanho} />
  switch (tipo) {
    case 'whatsapp': return (
      <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="#22C55E">
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
      </svg>
    )
    case 'instagram': return (
      <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="#C4B5FD" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
      </svg>
    )
    case 'threads': return (
      <svg width={tamanho} height={tamanho} viewBox="0 0 16 16" fill="#FFFFFF">
        <path d="M6.321 6.016c-.27-.18-1.166-.802-1.166-.802.756-1.081 1.753-1.502 3.132-1.502.975 0 1.803.327 2.394.948s.928 1.509 1.005 2.644q.492.207.905.484c1.109.745 1.719 1.86 1.719 3.137 0 2.716-2.226 5.075-6.256 5.075C4.594 16 1 13.987 1 7.994 1 2.034 4.482 0 8.044 0 9.69 0 13.55.243 15 5.036l-1.36.353C12.516 1.974 10.163 1.43 8.006 1.43c-3.565 0-5.582 2.171-5.582 6.79 0 4.143 2.254 6.343 5.63 6.343 2.777 0 4.847-1.443 4.847-3.556 0-1.438-1.208-2.127-1.27-2.127-.236 1.234-.868 3.31-3.644 3.31-1.618 0-3.013-1.118-3.013-2.582 0-2.09 1.984-2.847 3.55-2.847.586 0 1.294.04 1.663.114 0-.637-.54-1.728-1.9-1.728-1.25 0-1.566.405-1.967.868ZM8.716 8.19c-2.04 0-2.304.87-2.304 1.416 0 .878 1.043 1.168 1.6 1.168 1.02 0 2.067-.282 2.232-2.423a6.2 6.2 0 0 0-1.528-.161"/>
      </svg>
    )
    case 'telegram': return (
      <svg width={tamanho} height={tamanho} viewBox="0 0 16 16" fill="#26A5E4">
        <path d="M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0M8.287 5.906q-1.168.486-4.666 2.01-.567.225-.595.442c-.03.243.275.339.69.47l.175.055c.408.133.958.288 1.243.294q.39.008.868-.32 3.269-2.206 3.374-2.235c.05-.014.12-.03.166.02s.042.121.037.147c-.03.129-1.227 1.241-1.846 1.817-.193.18-.33.307-.358.336a8 8 0 0 1-.188.186c-.38.366-.664.64.015 1.088.327.216.589.393.85.571.284.194.568.387.936.629q.14.093.27.187c.331.236.63.448.997.414.214-.02.435-.22.547-.82.265-1.417.786-4.486.906-5.751a1.4 1.4 0 0 0-.013-.315.34.34 0 0 0-.114-.217.53.53 0 0 0-.31-.093c-.3.005-.763.166-2.984 1.09"/>
      </svg>
    )
    case 'youtube': return (
      <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="#FF0000">
        <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.2 31.2 0 0 0 0 12a31.2 31.2 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.2 31.2 0 0 0 24 12a31.2 31.2 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6z"/>
      </svg>
    )
    case 'youtube_music': return (
      <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="#FF0000">
        <circle cx="12" cy="12" r="10.5"/><circle cx="12" cy="12" r="6.2" fill="#fff"/><circle cx="12" cy="12" r="2.2"/><path d="M10.5 9.3v5.4l4.6-2.7z" fill="#FF0000"/>
      </svg>
    )
    case 'facebook': return (
      <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="#1877F2">
        <path d="M22 12a10 10 0 1 0-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.4h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.4v7A10 10 0 0 0 22 12z"/>
      </svg>
    )
    case 'tiktok': return (
      <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="#FFFFFF">
        <path d="M16.6 5.82s.51.5 0 0A4.278 4.278 0 0 1 15.54 3h-3.09v12.4a2.592 2.592 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48z"/>
      </svg>
    )
    case 'spotify': return <Music size={tamanho} color="#1DB954" />
    case 'email': return <Mail size={tamanho} color="#FFFFFF" />
    case 'endereco': return <MapPin size={tamanho} color="#FFFFFF" />
    default: return <Link2 size={tamanho} color="#C5BCD1" />
  }
}

export default function GerenciarLinks(){
  const {idioma}=useIdiomaGlobal()
  const t=links35[idioma]
  const lock=useRef(false)
  const original=useRef<any>(null)
  const [perfil,setPerfil]=useState<any>(null)
  const [falha,setFalha]=useState(false)
  const [mobile,setMobile]=useState<'edit'|'preview'>('edit')
  const [extras,setExtras]=useState(false)
  const [imagemOk,setImagemOk]=useState(false)
  const [pendente,setPendente]=useState<{id:string;file:File;url:string}|null>(null)
  const [erro,setErro]=useState(false)
  const [userId,setUserId]=useState('')
  const [planoTipo,setPlanoTipo]=useState('free')
  const [links,setLinks]=useState<any[]>([])
  const [carregando,setCarregando]=useState(true)
  const [msg,setMsg]=useState('')
  const [salvandoId,setSalvandoId]=useState('')
  // Controla qual card esta em modo edicao - null significa que todos aparecem compactos.
  const [editandoId,setEditandoId]=useState<string|null>(null)
  // A escolha manual do icone depende da coluna opcional pagina_links.icone_marca (SQL separado). Sem a coluna, o recurso fica desabilitado (nunca finge que salvou).
  const [iconeManualOk,setIconeManualOk]=useState(false)
  const MARCAS_COM_ICONE=MARCAS.filter(m=>iconeDaMarca(m.id)).map(m=>({id:m.id,rotulo:m.rotulo})).concat([{id:'minipage',rotulo:'MiniPage Pro'}])
  // Mesmo criterio da pagina publica (URL > titulo > tipo; escolha manual vence): a previa mostra exatamente o que o visitante vera
  const iconeDoLink=(l:any):string=>escolherTipoDoIcone(detectarTipoPorUrl(l.url)||detectarTipoPorTitulo(l.titulo)||l.tipo||'outro',l.icone_marca)

  useEffect(()=>{load()},[])
  useEffect(()=>{supabase.from('pagina_links').select('imagem_path').limit(1).then(({error})=>setImagemOk(!error))},[])
  useEffect(()=>()=>{if(pendente)URL.revokeObjectURL(pendente.url)},[pendente])
  function selecionarImagem(id:string,file:File|undefined){
    if(!file||salvandoId)return
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024){setErro(true);setMsg(t.invalidImage);return}
    setPendente({id,file,url:URL.createObjectURL(file)})
  }
  async function prepararImagem(file:File):Promise<Blob>{
    const url=URL.createObjectURL(file)
    try{const img=new Image();img.src=url;await img.decode();if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>40_000_000)throw Error('image')
      const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;const ctx=canvas.getContext('2d');if(!ctx)throw Error('canvas');const side=Math.min(img.naturalWidth,img.naturalHeight);ctx.drawImage(img,(img.naturalWidth-side)/2,(img.naturalHeight-side)/2,side,side,0,0,256,256);return await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b&&b.type==='image/webp'?resolve(b):reject(Error('webp')),'image/webp',.86))
    }finally{URL.revokeObjectURL(url)}
  }
  useEffect(()=>{supabase.from('pagina_links').select('icone_marca').limit(1).then(({error})=>setIconeManualOk(!error))},[])

  async function load(){
    try{
    const {data:{user}}=await supabase.auth.getUser()
    if(!user){window.location.href='/login';return}
    setUserId(user.id)
    const [lista,conta]=await Promise.all([
      supabase.from('pagina_links').select('*').eq('user_id',user.id).order('ordem'),
      supabase.from('perfis').select('*').eq('user_id',user.id).maybeSingle(),
    ])
    if(lista.error||conta.error||!conta.data){setFalha(true);setCarregando(false);return}
    setFalha(false);setPerfil(conta.data);setPlanoTipo(conta.data.plano_tipo||'free')
    const data=lista.data
    // Pro tipo email, a URL fica salva como "mailto:..." no banco (formato final que o link publico
    // usa) - mas na tela de edicao o usuario so deve ver/mexer no email puro, sem esse prefixo.
    const tratados=(data||[]).map((l:any)=> l.tipo==='email' && l.url?.startsWith('mailto:') ? {...l,url:l.url.replace('mailto:','')} : l)
    setLinks(tratados)
    setCarregando(false)
    }catch{setFalha(true);setCarregando(false)}
  }

  async function validarSessao(){
    const {data:{user}}=await supabase.auth.getUser()
    if(!user){window.location.href='/login';return false}
    if(user.id!==userId){setErro(true);setMsg(t.session);return false}
    return true
  }

  function novoLink(){
    if(lock.current||editandoId||falha)return
    setPendente(null);setExtras(false);original.current=null
    const limite=obterLimiteLinksRapidos(planoTipo)
    if(links.length>=limite){
      setErro(true);setMsg(t.limit.replace('{n}',String(limite)))
      
      return
    }
    const novoId='novo-'+Date.now()
    setLinks(prev=>[...prev,{id:novoId,user_id:userId,tipo:'outro',titulo:'',descricao:'',url:'',ativo:true,ordem:Math.max(-1,...prev.map(l=>Number(l.ordem)||0))+1,_novo:true}])
    setMobile('edit');setEditandoId(novoId)
  }
  function editarLink(id:string,campo:string,valor:any){
    setLinks(prev=>prev.map(l=>l.id===id?{...l,[campo]:valor}:l))
  }
  function montarLinkWhatsapp(valor:string){
    const v=(valor||'').trim()
    if(!v)return ''
    if(v.startsWith('http://')||v.startsWith('https://'))return v
    const somenteDigitos=v.replace(/\D/g,'')
    const temLetra=/[a-zA-Z]/.test(v)
    if(temLetra){
      const usuario=v.replace('@','').trim()
      return `https://wa.me/${usuario}`
    }
    if(somenteDigitos){
      const numero=v.startsWith('+')||somenteDigitos.startsWith('55')?somenteDigitos:`55${somenteDigitos}`
      return `https://wa.me/${numero}`
    }
    return v
  }
  // Deteccao de plataforma pela URL - usada so como SUGESTAO (nunca troca o tipo sozinha). Agora pelo HOSTNAME (modulo central de marcas); so sugere tipos que existem no seletor.
  function detectarTipoPelaUrl(url:string):string|null{
    const m=detectarOrigemDoLink(url).marca
    return m&&PLATAFORMAS_LINK.some(p=>p.id===m)?m:null
  }
  function emailValido(e:string){return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((e||'').trim())}
  async function executar(id:string,fn:()=>Promise<void>){
    if(lock.current||falha)return
    lock.current=true;setSalvandoId(id);setMsg('');setErro(true)
    try{if(await validarSessao())await fn()}catch{setMsg(t.saveError)}finally{lock.current=false;setSalvandoId('')}
  }
  async function salvarLink(l:any){
    if(!l.titulo?.trim()){setErro(true);setMsg(t.needTitle);return}
    if(l.tipo==='email'&&!emailValido(l.url)){setErro(true);setMsg(t.needEmail);return}
    if(!l.url?.trim()){setErro(true);setMsg(t.needLink);return}
    await executar(l.id,async()=>{
      let urlFinal=l.url.trim()
      if(l.tipo==='whatsapp')urlFinal=montarLinkWhatsapp(l.url)
      else if(l.tipo==='email')urlFinal=`mailto:${l.url.trim()}`
      else if(l.tipo==='instagram')urlFinal=normalizarInstagram(l.url)
      else if(l.tipo==='facebook')urlFinal=normalizarFacebook(l.url)
      let imagemPath=l.imagem_path||null
      if(imagemOk&&pendente&&pendente.id===l.id){
        try{const blob=await prepararImagem(pendente.file);if(!(await validarSessao()))throw Error('session');const path=`${userId}/${crypto.randomUUID()}.webp`;const {error}=await supabase.storage.from(LINK_IMAGE_BUCKET).upload(path,blob,{contentType:'image/webp',upsert:false,cacheControl:'3600'});if(error)throw error;imagemPath=path}catch{setMsg(t.imageError);return}
      }
      const payload={...(imagemOk?{imagem_path:imagemPath}:{}),user_id:userId,tipo:l.tipo||'outro',titulo:l.titulo.trim(),descricao:l.descricao?.trim()||null,url:urlFinal,ativo:!!l.ativo,ordem:l.ordem||0,...(iconeManualOk?{icone_marca:escolhaManualValida(l.icone_marca)||null}:{})}
      const result=l._novo?await supabase.from('pagina_links').insert(payload).select().single():await supabase.from('pagina_links').update(payload).eq('id',l.id).eq('user_id',userId).select().single()
      if(result.error||!result.data){setMsg(t.saveError);return}
      const d=result.data;const exibicao=d.tipo==='email'&&d.url?.startsWith('mailto:')?{...d,url:d.url.slice(7)}:d
      setLinks(prev=>prev.map(x=>x.id===l.id?exibicao:x));setPendente(null);setEditandoId(null);original.current=null;setErro(false);setMsg(t.saved)
    })
  }
  async function alternar(l:any){
    if(editandoId)return
    await executar(l.id,async()=>{
      const {data,error}=await supabase.from('pagina_links').update({ativo:!l.ativo}).eq('id',l.id).eq('user_id',userId).select('id,ativo').single()
      if(error||!data){setMsg(t.saveError);return}
      editarLink(l.id,'ativo',data.ativo);setErro(false);setMsg(t.saved)
    })
  }
  async function excluirLink(id:string){
    if(editandoId||lock.current||!window.confirm(t.confirmDelete))return
    await executar(id,async()=>{
      const {data,error}=await supabase.from('pagina_links').delete().eq('id',id).eq('user_id',userId).select('id').single()
      if(error||!data){setMsg(t.deleteError);return}
      setLinks(prev=>prev.filter(l=>l.id!==id));setErro(false);setMsg(t.deleted)
    })
  }
  async function mover(id:string,direcao:'up'|'down'){
    if(editandoId||lock.current)return
    const idx=links.findIndex(l=>l.id===id), destino=idx+(direcao==='up'?-1:1)
    if(idx<0||destino<0||destino>=links.length)return
    const copia=[...links];[copia[idx],copia[destino]]=[copia[destino],copia[idx]]
    await executar(id,async()=>{
      const comOrdem=copia.map((l,i)=>({...l,ordem:i}))
      for(const item of comOrdem){
        if(links.find(l=>l.id===item.id)?.ordem===item.ordem)continue
        const {data,error}=await supabase.from('pagina_links').update({ordem:item.ordem}).eq('id',item.id).eq('user_id',userId).select('id').single()
        if(error||!data){await load();setMsg(t.orderError);return}
      }
      setLinks(comOrdem);setErro(false);setMsg(t.saved)
    })
  }
  function abrir(l:any){if(lock.current||editandoId)return;original.current={...l};setPendente(null);setExtras(false);setEditandoId(l.id);setMsg('')}
  function cancelarEdicao(l:any){
    if(lock.current)return
    const anterior=original.current
    setLinks(prev=>l._novo?prev.filter(x=>x.id!==l.id):prev.map(x=>x.id===l.id&&anterior?anterior:x));setPendente(null);original.current=null;setEditandoId(null);setMsg('')
  }
  const busy=!!salvandoId
  const tema=getTema(({padrao:'modelo1',beleza:'modelo2',barbearia:'modelo3',minimal:'modelo4',saude:'modelo5'} as Record<string,string>)[perfil?.public_theme||perfil?.tema_publico||perfil?.tema_cor]||perfil?.public_theme||perfil?.tema_publico||perfil?.tema_cor||'modelo2')
  const tipoLabel=(id:string,label:string)=>({site:t.site,curso:t.course,mentoria:t.mentoring,secreto:t.secret,outro:t.other,endereco:t.addressType,email:t.emailType} as Record<string,string>)[id]||label
  const previewLinks=links.filter(l=>l.ativo&&l.titulo?.trim())
  useEffect(()=>{if(!msg||erro)return;const timer=setTimeout(()=>setMsg(''),3000);return()=>clearTimeout(timer)},[msg,erro])

  return <div className="mp35-root">
    <PainelSidebar tituloMobile={t.links}/>
    <main className="psb-main"><div className="mp35-page">
      <Link className="mp35-back" href="/painel/perfil"><ArrowLeft size={16}/>{t.backSettings}</Link>
      <header className="mp35-head"><h1>{t.links}</h1><div className="mp35-actions"><Link className="mp35-btn" href="/painel/perfil/pix">{t.pix}</Link><VerMiniPageButton label={t.view} localPreview/><button className="mp35-btn mp35-primary" type="button" disabled={busy||!!editandoId||carregando||falha} onClick={novoLink}><Plus size={18}/>{t.new}</button></div></header>
      {msg&&<div className={'mp35-msg '+(erro?'mp35-error':'')} role={erro?'alert':'status'}>{msg}<button className="mp35-icon" type="button" aria-label={t.close} onClick={()=>setMsg('')}><X size={16}/></button></div>}
      {carregando?<p role="status" className="mp35-note">{t.loading}</p>:falha?<div role="alert" className="mp35-card">{t.loadError} <button className="mp35-btn" onClick={()=>void load()}>{t.retry}</button></div>:<>
      <div className="mp35-mobile-tabs"><button type="button" aria-pressed={mobile==='edit'} onClick={()=>setMobile('edit')}>{t.edit}</button><button type="button" aria-pressed={mobile==='preview'} onClick={()=>setMobile('preview')}>{t.preview}</button></div>
      <div className={'mp35-grid mp35-show-'+mobile}>
        <section className="mp35-list" aria-label={t.links}>
          {!links.length&&<div className="mp35-card mp35-note">{t.empty}</div>}
          {links.map((l,i)=>{
            const emEdicao=editandoId===l.id, disabled=busy||!!editandoId
            const sugerido=(l.tipo==='outro'||!l.tipo)?detectarTipoPelaUrl(l.url||''):null
            const sugestao=rotuloDaMarca(detectarOrigemDoLink(l.url||'').marca||'')||(l.tipo&&l.tipo!=='outro'?rotuloDaMarca(l.tipo):null)
            const imagem=pendente && pendente.id===l.id?pendente.url:linkImageUrl(l.imagem_path,userId)
            const icone=<LinkImagem src={imagem}><IconePlataforma tipo={iconeDoLink(l)}/></LinkImagem>
            if(!emEdicao)return <article className="mp35-card mp35-row" key={l.id}>
              <div className="mp35-order"><button className="mp35-icon" type="button" title={t.up} aria-label={t.up} disabled={disabled||i===0} onClick={()=>void mover(l.id,'up')}><ArrowUp size={15}/></button><button className="mp35-icon" type="button" title={t.down} aria-label={t.down} disabled={disabled||i===links.length-1} onClick={()=>void mover(l.id,'down')}><ArrowDown size={15}/></button></div>
              <div className="mp35-thumb">{icone}</div><div className="mp35-info"><strong>{l.titulo||t.untitled}</strong>{l.descricao&&<small>{l.descricao}</small>}</div>
              <div className="mp35-row-actions"><button className="mp35-switch" type="button" role="switch" aria-checked={!!l.ativo} aria-label={t.visibility+' '+(l.titulo||'')} title={l.ativo?t.active:t.hidden} disabled={disabled} onClick={()=>void alternar(l)}><span/></button><button className="mp35-icon" type="button" aria-label={t.edit} title={t.edit} disabled={disabled} onClick={()=>abrir(l)}><Pencil size={16}/></button><button className="mp35-icon mp35-delete" type="button" aria-label={t.delete} title={t.delete} disabled={disabled} onClick={()=>void excluirLink(l.id)}><Trash2 size={16}/></button></div>
            </article>
            return <article className="mp35-card mp35-edit" key={l.id}>
              <div className="mp35-edit-head"><div className="mp35-thumb">{icone}</div><strong>{l._novo?t.new:t.edit}</strong><button className="mp35-icon" type="button" disabled={busy} title={t.cancel} aria-label={t.cancel} onClick={()=>cancelarEdicao(l)}><X size={18}/></button></div>
              <fieldset disabled={busy}><div className="mp35-fields"><label>{t.kind}<select value={l.tipo||'outro'} onChange={e=>editarLink(l.id,'tipo',e.target.value)}>{PLATAFORMAS_LINK.map(p=><option key={p.id} value={p.id}>{tipoLabel(p.id,p.label)}</option>)}</select></label><label>{t.title}<input autoFocus={!!l._novo} value={l.titulo||''} onChange={e=>editarLink(l.id,'titulo',e.target.value)} placeholder={t.title}/></label></div>
              <label>{l.tipo==='whatsapp'?t.whatsapp:l.tipo==='endereco'?t.address:l.tipo==='email'?t.email:l.tipo==='secreto'?t.destination:t.url}<input type={l.tipo==='email'?'email':'text'} value={l.url||''} onChange={e=>editarLink(l.id,'url',e.target.value)} placeholder={l.tipo==='whatsapp'?'+00 123456789':l.tipo==='endereco'?t.address:l.tipo==='email'?'name@example.com':l.tipo==='instagram'?'@username':'https://...'}/></label>
              {l.tipo==='whatsapp'&&<small className="mp35-note">{t.whatsHelp}</small>}
              {sugerido&&<button className="mp35-btn mp35-suggestion" type="button" onClick={()=>editarLink(l.id,'tipo',sugerido)}>{t.suggest.replace('{name}',rotuloDaMarca(sugerido)||sugerido)}</button>}
              {!l.titulo?.trim()&&sugestao&&<button className="mp35-btn mp35-suggestion" type="button" onClick={()=>editarLink(l.id,'titulo',sugestao)}>{t.useTitle.replace('{name}',sugestao)}</button>}
              <details className="mp35-extras" open={extras} onToggle={e=>setExtras(e.currentTarget.open)}><summary>{t.options}</summary><div className="mp35-extra-fields">
              <label>{t.description}<input value={l.descricao||''} onChange={e=>editarLink(l.id,'descricao',e.target.value)}/></label>
              <label>{t.icon}<select disabled={!iconeManualOk} value={l.icone_marca||''} onChange={e=>editarLink(l.id,'icone_marca',e.target.value||null)}><option value="">{t.auto}</option><option value="generico">{t.generic}</option>{MARCAS_COM_ICONE.map(m=><option key={m.id} value={m.id}>{m.rotulo}</option>)}</select></label>{!iconeManualOk&&<small className="mp35-note">{t.iconPending}</small>}
              <div className="mp35-label">{t.image}</div><div className="mp35-image-actions"><div className="mp35-thumb mp35-thumb-large">{icone}</div><label className="mp35-btn mp35-upload" aria-disabled={!imagemOk}>{imagem?t.replace:t.upload}<input type="file" aria-label={t.upload} accept="image/jpeg,image/png,image/webp" disabled={!imagemOk} onChange={e=>{selecionarImagem(l.id,e.currentTarget.files?.[0]);e.currentTarget.value=''}}/></label>{(pendente?.id===l.id||l.imagem_path)&&<button className="mp35-btn" type="button" disabled={!imagemOk} onClick={()=>{setPendente(null);editarLink(l.id,'imagem_path',null)}}>{t.remove}</button>}</div><small className="mp35-note">{imagemOk?'JPG, PNG, WebP · 5 MB':t.imagePending}</small>
              </div></details>
              <div className="mp35-edit-footer"><button type="button" className="mp35-switch-label" role="switch" aria-checked={!!l.ativo} onClick={()=>editarLink(l.id,'ativo',!l.ativo)}><span className="mp35-switch" data-active={!!l.ativo}><span/></span>{l.ativo?t.active:t.hidden}</button><button className="mp35-btn mp35-primary" type="button" onClick={()=>void salvarLink(l)}><Check size={17}/>{busy?t.saving:t.save}</button></div></fieldset>
            </article>
          })}
        </section>
        <aside className="mp35-card mp35-preview"><h2>{t.preview}</h2><div className="mp35-phone"><div className="mp35-public" style={{background:tema.bg,color:tema.text}}><div className="mp35-avatar" style={{background:tema.surface2,borderColor:tema.accent}}>{perfil?.foto_perfil_url?<img src={perfil.foto_perfil_url} alt=""/>:<UserRound size={28}/>}</div><strong>{perfil?.nome_negocio||''}</strong>{perfil?.slug&&<small style={{color:tema.textMuted}}>@{perfil.slug}</small>}<div className="mp35-public-links">{previewLinks.map(l=><div className="mp35-public-link" style={{background:tema.card,borderColor:tema.cardBorder}} key={l.id}><div className="mp35-thumb"><LinkImagem src={pendente && pendente.id===l.id?pendente.url:linkImageUrl(l.imagem_path,userId)}><IconePlataforma tipo={iconeDoLink(l)}/></LinkImagem></div><div><strong>{l.titulo}</strong>{l.descricao&&<small style={{color:tema.textMuted}}>{l.descricao}</small>}</div></div>)}</div>{!previewLinks.length&&<small style={{color:tema.textMuted}}>{t.empty}</small>}</div></div><p className="mp35-note">{editandoId?t.draftPreview:t.previewNote}</p></aside>
      </div></>}
    </div></main></div>
}
