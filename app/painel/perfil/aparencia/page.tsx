'use client'
import { useEffect, useState, useRef } from 'react'
import { supabase } from '../../../lib/supabase'
import Link from 'next/link'
import { ArrowLeft, ArrowDown, Lock, UserRound, Camera, Check, ExternalLink } from 'lucide-react'
import PainelSidebar from '@/app/components/PainelSidebar'
import { useIdiomaGlobal } from '@/app/components/IdiomaProviderGlobal'
import { aparenciaTexto, type AparenciaChave } from '../../../lib/i18n-global/aparencia-34'
import { getTema } from '../../../lib/tema-publico'
import './aparencia-34.css'
import { obterLimiteModelosCor, ehPlanoFree, permiteCatalogoWhatsapp } from '../../../lib/planos'
import { TEMAS_MINIPAGE } from '../../../lib/temasMiniPage'
import ThemePreviewCard from '../../../components/ThemePreviewCard'
import MP3BannerStudio from '../../../components/MP3BannerStudio'
import {b86Text} from '../../../lib/mp3/b8586'
import {refineText} from '../../../lib/mp3/b87a-copy'
import { CAPA_VIDEO_MAX_INPUT, permiteNovoVideoCapa, exigePermissaoVideoCapa } from '../../../lib/b135c-video-capa'


// Compatibilidade com valores antigos salvos no banco (nao apaga dados, so traduz visualmente)
const TEMA_LEGADO: Record<string,string> = {padrao:'modelo1', beleza:'modelo2', barbearia:'modelo3', minimal:'modelo4', saude:'modelo5'}
function resolverTema(id:string){ return TEMA_LEGADO[id] || id }

const TEMAS=TEMAS_MINIPAGE

const BANNERS_PRONTOS=Array.from({length:14},(_,i)=>`/banners/prontos/banner-${String(i+1).padStart(2,'0')}.webp`)

// Reduz o peso de banners novos sem cortar a imagem ou alterar sua proporcao.
// Usa WebP (inclusive para preservar transparencia) e so substitui o original
// quando a conversao realmente produzir um arquivo menor.
async function otimizarBanner(file: File, maxDimensao: number): Promise<File> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      const escala = Math.min(1, maxDimensao / Math.max(img.naturalWidth, img.naturalHeight))
      const largura = Math.max(1, Math.round(img.naturalWidth * escala))
      const altura = Math.max(1, Math.round(img.naturalHeight * escala))
      const canvas = document.createElement('canvas')
      canvas.width = largura
      canvas.height = altura
      const ctx = canvas.getContext('2d')
      if (!ctx) { reject(new Error('Canvas indisponivel')); return }
      ctx.drawImage(img, 0, 0, largura, altura)
      canvas.toBlob(blob => {
        if (!blob || blob.type !== 'image/webp') {
          resolve(file) // navegador sem suporte: mantem o original
          return
        }
        if (blob.size >= file.size) { resolve(file); return }
        const nome = file.name.replace(/\.[^.]+$/, '') + '.webp'
        resolve(new File([blob], nome, { type: 'image/webp' }))
      }, 'image/webp', 0.82)
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Imagem invalida')) }
    img.src = url
  })
}

export default function GerenciarAparencia(){
  const {idioma}=useIdiomaGlobal()
  const t=(key:AparenciaChave)=>aparenciaTexto(idioma,key)
  const [aba,setAba]=useState<'temas'|'identidade'|'personalizar'>('temas')
  const [mobile,setMobile]=useState<'editar'|'previa'>('editar')
  const [studioRequest,setStudioRequest]=useState(0)
  const [nome,setNome]=useState(''), [slug,setSlug]=useState('')
  const [erroLoad,setErroLoad]=useState(false), [ocupado,setOcupado]=useState(false)
  const [base,setBase]=useState<Record<string,unknown>|null>(null)
  const trava=useRef(false)
  const [userId,setUserId]=useState('')
  const [planoTipo,setPlanoTipo]=useState('free')
  const [novoVideoPermitido,setNovoVideoPermitido]=useState(false)
  const [carregando,setCarregando]=useState(true)
  const [salvando,setSalvando]=useState(false)
  const [msg,setMsg]=useState('')

  const [capUrl,setCapUrl]=useState('')
  const [capUrlOriginal,setCapUrlOriginal]=useState('')
  const [bannerMobilePosicao,setBannerMobilePosicao]=useState('padrao')
  const [bannerMobileZoom,setBannerMobileZoom]=useState('normal')
  const [bannerTipo,setBannerTipo]=useState('imagem') // 'imagem' | 'video'
  const [bannerVideoUrl,setBannerVideoUrl]=useState('')
  
  const [topoMobileTipo,setTopoMobileTipo]=useState('imagem') // 'imagem' | 'video'
  const [topoMobileUrl,setTopoMobileUrl]=useState('')
  const [topoMobileUrlOriginal,setTopoMobileUrlOriginal]=useState('')
  const [,setEnviandoTopoMobile]=useState(false)
  const [captacaoLeadsAtiva,setCaptacaoLeadsAtiva]=useState(false)
  const [publicTheme,setPublicTheme]=useState('modelo2')
  const [layoutSlug,setLayoutSlug]=useState<'padrao'|'imersivo'>('padrao')
  const imgRef=useRef<HTMLInputElement>(null)
  const videoRef=useRef<HTMLInputElement>(null)
  const topoMobileRef=useRef<HTMLInputElement>(null)
  const capaMobileCardRef=useRef<HTMLElement>(null)
  const [,setEnviandoVideo]=useState(false)
  const [fotoPerfilUrl,setFotoPerfilUrl]=useState('')
  const [descCurta,setDescCurta]=useState('')
  const [tituloBotaoAgenda,setTituloBotaoAgenda]=useState('')
  const [mostrarAgenda,setMostrarAgenda]=useState(true)
  const fotoRef=useRef<HTMLInputElement>(null)

  useEffect(()=>{void load()},[])

  async function load(){
    setCarregando(true);setErroLoad(false);setBase(null);setMsg('')
    try {
    const {data:{user},error:authError}=await supabase.auth.getUser()
    if(authError&&!user){setMsg('Erro ao carregar: '+authError.message);setErroLoad(true);setCarregando(false);return}
    if(!user){window.location.href='/login';return}
    setUserId(user.id)
    const {data:p,error}=await supabase.from('perfis').select('*').eq('user_id',user.id).maybeSingle()
    if(error||!p){setMsg(error?'Erro ao carregar: '+error.message:'Perfil não encontrado.');setErroLoad(true);setCarregando(false);return}
    if(p){
      setNovoVideoPermitido(permiteNovoVideoCapa(p,user.id))
      setPlanoTipo(p.plano_tipo||'free');setNome(p.nome_negocio||'');setSlug(p.slug||'')
      setCapUrl(p.capa_url||p.imagem_capa||'')
      setCapUrlOriginal(p.capa_url||p.imagem_capa||'')
      setBannerMobilePosicao(p.banner_mobile_position||'padrao')
      setBannerMobileZoom(p.banner_mobile_zoom||'normal')
      setBannerTipo(p.banner_tipo||'imagem')
      setBannerVideoUrl(p.banner_video_url||'')
      setTopoMobileTipo(p.topo_mobile_tipo||'imagem')
      setCaptacaoLeadsAtiva(!!p.captacao_leads_ativa)
      setTopoMobileUrl(p.topo_mobile_url||'')
      setTopoMobileUrlOriginal(p.topo_mobile_url||'')
      if(p.public_theme||p.tema_publico||p.tema_cor) setPublicTheme(resolverTema(p.public_theme||p.tema_publico||p.tema_cor||'modelo2'))
      setLayoutSlug(p.layout_slug==='imersivo'?'imersivo':'padrao')
      setFotoPerfilUrl(p.foto_perfil_url||'')
      setDescCurta(p.pagina_descricao_curta||p.descricao||'')
      setTituloBotaoAgenda(p.pagina_titulo_botao_agenda||'')
      setMostrarAgenda(p.pagina_mostrar_agenda!==false)
    }
    setCarregando(false)
    }catch(err){setMsg('Erro ao carregar: '+(err instanceof Error?err.message:String(err)));setErroLoad(true);setCarregando(false)}
  }

  async function validarSessao(){
    const {data:{user}}=await supabase.auth.getUser()
    if(!user){window.location.href='/login';return false}
    if(user.id!==userId){setMsg('A sessão mudou. Recarregue a página antes de salvar.');return false}
    return true
  }

  async function validarNovoVideoCapa(){
    if(!(await validarSessao()))return false
    const {data:p,error}=await supabase.from('perfis')
      .select('user_id,plano_tipo,status_acesso,modalidade_acesso,primeiro_pagamento_confirmado')
      .eq('user_id',userId).maybeSingle()
    if(error||!p){setNovoVideoPermitido(false);setMsg('Não foi possível confirmar o acesso ao vídeo de capa.');return false}
    const allowed=permiteNovoVideoCapa(p,userId)
    setNovoVideoPermitido(allowed)
    if(!allowed)setMsg('Vídeo exclusivo do MiniPage Pro.')
    return allowed
  }

  function mensagemErroVideo(erro:unknown){
    const code=erro instanceof Error?erro.message:''
    if(code==='B135C_VIDEO_ENTRADA')return 'Use um MP4 de até 15 segundos e 25 MB.'
    if(code==='B135C_VIDEO_TAMANHO')return 'O vídeo otimizado excede 3 MB. Escolha um vídeo mais curto ou menor.'
    return 'Não foi possível processar o vídeo.'
  }

  async function uploadCapa(e:React.ChangeEvent<HTMLInputElement>){
    const file=e.target.files?.[0];if(!file)return
    await salvarCapaArquivo(file)
  }
  async function salvarCapaArquivo(file:File):Promise<boolean>{
    if(ehPlanoFree(planoTipo)||!(await validarSessao()))return false

    const allowedTypes=['image/jpeg','image/jpg','image/png','image/webp']
    if(!allowedTypes.includes(file.type)){setMsg('Envie uma imagem JPG, PNG ou WEBP.');return false}
    if(file.size>5*1024*1024){setMsg('A imagem deve ter no máximo 5MB.');return false}

    let arquivo: File
    try {
      arquivo = await otimizarBanner(file, 1920)
    } catch {
      setMsg('Não foi possível processar a imagem.');return false
    }
    const ext=arquivo.type==='image/webp'?'webp':(arquivo.name.split('.').pop()?.toLowerCase()||'jpg')
    const path=`capas/${userId}-${Date.now()}.${ext}`
    const {error:uploadError}=await supabase.storage.from('fotos').upload(path,arquivo,{upsert:true,contentType:arquivo.type,cacheControl:'3600'})
    if(uploadError){setMsg('Erro no upload: '+uploadError.message);return false}

    const {data}=supabase.storage.from('fotos').getPublicUrl(path)
    const imageUrl=data.publicUrl

    // Mesmo comportamento de antes: a capa ja e salva no banco assim que o upload termina,
    // sem depender do botao "Salvar aparencia" (os demais campos dessa pagina sim dependem).
    const {error:updateError}=await supabase.from('perfis').update({capa_url:imageUrl}).eq('user_id',userId)
    if(updateError){setMsg('Erro ao salvar: '+updateError.message);return false}
    setCapUrl(imageUrl)
    setBase(b=>b?{...b,capa_url:imageUrl}:b)
    setMsg('Capa enviada!')
    if(imgRef.current)imgRef.current.value=''
    return true
  }
  async function aplicarBannerStudio(file:File){
    if(trava.current||ehPlanoFree(planoTipo))return false
    trava.current=true;setOcupado(true)
    try{return await salvarCapaArquivo(file)}catch{setMsg('Erro no upload: Studio');return false}finally{trava.current=false;setOcupado(false)}
  }

  async function uploadCapaVideo(e:React.ChangeEvent<HTMLInputElement>){
    const fileOriginal=e.target.files?.[0];if(!fileOriginal)return
    if(!(await validarNovoVideoCapa()))return
    if(fileOriginal.type!=='video/mp4'){setMsg('Envie um vídeo no formato MP4.');return}
    if(fileOriginal.size>CAPA_VIDEO_MAX_INPUT){setMsg('O vídeo deve ter no máximo 25MB.');return}

    setEnviandoVideo(true)
    try {
      setMsg('Preparando vídeo…')
      // Comprime antes do upload. Em caso de erro, nao envia o original silenciosamente.
      const { comprimirVideo } = await import('@/lib/video/comprimirVideo')
      const arquivo = await comprimirVideo(fileOriginal)
      if(!(await validarNovoVideoCapa()))return

      const path=`capas/${userId}-${Date.now()}.mp4`
      const {error:uploadError}=await supabase.storage.from('fotos').upload(path,arquivo,{upsert:false,contentType:'video/mp4',cacheControl:'86400'})
      if(uploadError){setMsg('Erro no upload: '+uploadError.message);return}

      const {data}=supabase.storage.from('fotos').getPublicUrl(path)
      setBannerVideoUrl(data.publicUrl)
      setMsg('Vídeo enviado com sucesso!')
    } catch (erro) {
      console.error('[MiniPage video] Upload desktop cancelado:', erro)
      setMsg(mensagemErroVideo(erro))
    } finally {
      setEnviandoVideo(false)
      if(videoRef.current)videoRef.current.value=''
    }
  }

  async function uploadTopoMobile(e:React.ChangeEvent<HTMLInputElement>){
    const file=e.target.files?.[0];if(!file)return
    if(!(await validarSessao()))return

    if(topoMobileTipo==='video'&&!(await validarNovoVideoCapa()))return

    if(topoMobileTipo==='video'){
      if(file.type!=='video/mp4'){setMsg('Envie um vídeo no formato MP4.');return}
      if(file.size>CAPA_VIDEO_MAX_INPUT){setMsg('O vídeo deve ter no máximo 25MB.');return}
    } else {
      const allowedTypes=['image/jpeg','image/jpg','image/png','image/webp']
      if(!allowedTypes.includes(file.type)){setMsg('Envie uma imagem JPG, PNG ou WEBP.');return}
      if(file.size>5*1024*1024){setMsg('A imagem deve ter no máximo 5MB.');return}
    }

    setEnviandoTopoMobile(true)
    try {
      let arquivo: File = file
      if(topoMobileTipo==='video') {
        setMsg('Preparando vídeo…')
        const { comprimirVideo } = await import('@/lib/video/comprimirVideo')
        arquivo = await comprimirVideo(file)
        if(!(await validarNovoVideoCapa()))return
      } else {
        try {
          arquivo = await otimizarBanner(file, 1600)
        } catch {
          setMsg('Não foi possível processar a imagem.')
          return
        }
      }

      const ext=topoMobileTipo==='video'?'mp4':(arquivo.type==='image/webp'?'webp':(arquivo.name.split('.').pop()?.toLowerCase()||'jpg'))
      const path=`topo-mobile/${userId}-${Date.now()}.${ext}`
      const {error:uploadError}=await supabase.storage.from('fotos').upload(path,arquivo,{upsert:topoMobileTipo!=='video',contentType:arquivo.type,cacheControl:topoMobileTipo==='video'?'86400':'3600'})
      if(uploadError){setMsg('Erro no upload: '+uploadError.message);return}

      const {data}=supabase.storage.from('fotos').getPublicUrl(path)
      setTopoMobileUrl(data.publicUrl)
      if(topoMobileTipo==='video'){
      setMsg('Vídeo enviado com sucesso!')
      }
    } catch (erro) {
      console.error('[MiniPage video] Upload mobile cancelado:', erro)
      setMsg(mensagemErroVideo(erro))
    } finally {
      setEnviandoTopoMobile(false)
      if(topoMobileRef.current)topoMobileRef.current.value=''
    }
  }

  // Comprime a imagem no navegador ANTES do upload - redimensiona pra no maximo 800x800px
  // (suficiente mesmo em telas retina pro tamanho recomendado de 400x400) e converte pra
  // JPEG com qualidade 85%. Resolve na raiz o problema de preview do WhatsApp: fotos
  // originais grandes/complexas viravam PNG pesado (as vezes 2MB+) mesmo depois de
  // redimensionadas na API do Supabase, e o WhatsApp so mostra preview com imagem se o
  // arquivo final for menor que ~600KB. Convertendo sempre pra JPEG aqui, a foto de perfil
  // nunca mais sai pesada, independente do que o cliente enviar.
  function comprimirImagem(file: File): Promise<File> {
    return new Promise((resolve, reject) => {
      const img = new Image()
      const url = URL.createObjectURL(file)
      img.onload = () => {
        URL.revokeObjectURL(url)
        const MAX = 800
        let { width, height } = img
        if (width > MAX || height > MAX) {
          if (width > height) { height = Math.round(height * (MAX / width)); width = MAX }
          else { width = Math.round(width * (MAX / height)); height = MAX }
        }
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) { reject(new Error('Canvas não suportado')); return }
        ctx.drawImage(img, 0, 0, width, height)
        canvas.toBlob((blob) => {
          if (!blob) { reject(new Error('Falha ao comprimir imagem')); return }
          resolve(new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' }))
        }, 'image/jpeg', 0.85)
      }
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Não foi possível ler a imagem')) }
      img.src = url
    })
  }

  async function uploadFotoPerfil(e:React.ChangeEvent<HTMLInputElement>){
    const fileOriginal=e.target.files?.[0];if(!fileOriginal)return
    if(!(await validarSessao()))return
    const allowedTypes=['image/jpeg','image/jpg','image/png','image/webp']
    if(!allowedTypes.includes(fileOriginal.type)){setMsg('Envie uma imagem JPG, PNG ou WEBP.');return}
    if(fileOriginal.size>5*1024*1024){setMsg('A imagem deve ter no máximo 5MB.');return}

    const {data:userData}=await supabase.auth.getUser()
    if(!userData?.user){setMsg('Sua sessão expirou. Faça login novamente.');return}

    let file: File
    try {
      file = await comprimirImagem(fileOriginal)
    } catch {
      setMsg('Não foi possível processar a imagem.')
      return
    }

    const path=`perfis/${userId}-${Date.now()}.jpg`

    const {error:uploadError}=await supabase.storage.from('fotos').upload(path,file,{upsert:true,contentType:'image/jpeg',cacheControl:'3600'})
    if(uploadError){setMsg('Erro no upload: '+uploadError.message);return}

    const {data}=supabase.storage.from('fotos').getPublicUrl(path)

    const {error:updateError}=await supabase.from('perfis').update({foto_perfil_url:data.publicUrl}).eq('user_id',userId)
    if(updateError){setMsg('Erro ao salvar: '+updateError.message);return}

    setFotoPerfilUrl(data.publicUrl)
    setBase(b=>b?{...b,foto_perfil_url:data.publicUrl}:b)
    setMsg('Foto de perfil salva com sucesso!')
  }

  function dadosAparencia(){
    // Protecao extra: mesmo que o state tenha ficado com 'video' por algum motivo (ex: o
    // cliente era pago e virou Free depois), nunca salva video pra conta Free - sempre
    // forca 'imagem' nesse caso, protegendo contra o bloqueio ser so visual.
    const bannerTipoFinal = ehPlanoFree(planoTipo) ? 'imagem' : bannerTipo
    // Protecao extra: 'imersivo' so faz sentido com video de capa real - se a conta virou Free
    // depois, ou o video foi removido, o layout salvo cai pra 'padrao' automaticamente, mesmo
    // que o state local ainda mostre 'imersivo' por algum motivo. A slug ja tem esse mesmo
    // fallback embutido, isso e so uma segunda camada de seguranca.
    const layoutSlugFinal = (layoutSlug === 'imersivo' && bannerTipoFinal === 'video' && bannerVideoUrl.trim()) ? 'imersivo' : 'padrao'
    const topoMobileTipoFinal = ehPlanoFree(planoTipo) ? 'imagem' : topoMobileTipo
    // Protecao extra: para Free, capa e topo mobile sempre preservam o valor ORIGINAL
    // carregado do banco, mesmo que o state local tenha sido alterado de alguma forma (a UI
    // ja bloqueia edicao, isso e so uma segunda camada de seguranca).
    const capUrlFinal = ehPlanoFree(planoTipo) ? capUrlOriginal : capUrl
    const topoMobileUrlFinal = ehPlanoFree(planoTipo) ? topoMobileUrlOriginal : topoMobileUrl
    return {
      capa_url:capUrlFinal||null,
      banner_mobile_position:bannerMobilePosicao,
      banner_mobile_zoom:bannerMobileZoom,
      public_theme:publicTheme,
      layout_slug:layoutSlugFinal,
      banner_tipo:bannerTipoFinal,
      banner_video_url:bannerTipoFinal==='video'?(bannerVideoUrl.trim()||null):null,
      topo_mobile_tipo:topoMobileTipoFinal,
      captacao_leads_ativa: permiteCatalogoWhatsapp(planoTipo) ? captacaoLeadsAtiva : false,
      topo_mobile_url:topoMobileUrlFinal.trim()||null,
      foto_perfil_url:fotoPerfilUrl||null,
      pagina_titulo_botao_agenda:tituloBotaoAgenda.trim()||null,
      pagina_mostrar_agenda:mostrarAgenda,
    }
  }
  const dados=dadosAparencia()
  useEffect(()=>{if(!carregando&&!erroLoad&&base===null)setBase(dados)},[carregando,erroLoad,base])
  const dirty=base!==null&&Object.entries(dados).some(([k,v])=>v!==base[k])
  useEffect(()=>{if(!dirty)return;const f=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=''};window.addEventListener('beforeunload',f);return()=>window.removeEventListener('beforeunload',f)},[dirty])
  async function salvarAparencia(){
    if(!base||!dirty||trava.current)return
    trava.current=true;setSalvando(true)
    try{
      if(!(await validarSessao()))return
      if(exigePermissaoVideoCapa(base,dados)&&!(await validarNovoVideoCapa()))return
      const delta=Object.fromEntries(Object.entries(dados).filter(([k,v])=>v!==base[k]))
      const {error}=await supabase.from('perfis').update(delta).eq('user_id',userId)
      if(error){setMsg('Erro ao salvar: '+error.message);return}
      setBase(dados);setMsg('Aparência salva com sucesso!')
    }catch(e){setMsg('Erro ao salvar: '+(e instanceof Error?e.message:String(e)))}finally{setSalvando(false);trava.current=false}
  }
  async function enviar(e:React.ChangeEvent<HTMLInputElement>, fn:(e:React.ChangeEvent<HTMLInputElement>)=>Promise<void>){
    if(trava.current)return
    trava.current=true;setOcupado(true)
    const input=e.currentTarget
    try{await fn(e)}catch(err){setMsg('Erro no upload: '+(err instanceof Error?err.message:String(err)))}finally{input.value='';trava.current=false;setOcupado(false)}
  }
  const free=ehPlanoFree(planoTipo), busy=ocupado||salvando, tema=getTema(publicTheme)
  const videoDisponivel=!free&&bannerTipo==='video'&&!!bannerVideoUrl.trim()
  const mediaUrl=free?'':(topoMobileUrl||(videoDisponivel?bannerVideoUrl:capUrl))
  const mediaTipo=topoMobileUrl?topoMobileTipo:(videoDisponivel?'video':'imagem')
  const pos:Record<string,string>={padrao:'50% 50%',centro:'50% 50%',topo:'50% 0%',esquerda:'0% 50%',direita:'100% 50%',inferior:'50% 100%'}
  const zoom:Record<string,number>={normal:1.15,medio:1.30,alto:1.45}
  const aviso=(msg:string)=>{const prefixos=['Erro ao carregar: ','Erro no upload: ','Erro ao salvar: '] as const;const prefixo=prefixos.find(k=>msg.startsWith(k));return prefixo?t(prefixo)+msg.slice(prefixo.length):t(msg as AparenciaChave)}
  const sair=(e:React.MouseEvent<HTMLAnchorElement>)=>{if(busy||(dirty&&!window.confirm(t('Descartar alterações não salvas?'))))e.preventDefault()}
  const opcoesMidia=(valor:string,alterar:(v:string)=>void)=><div className="mp34-options"><button type="button" disabled={busy} aria-pressed={valor==='imagem'} onClick={()=>alterar('imagem')}>{t('Imagem')}</button><button type="button" disabled={busy||!novoVideoPermitido} aria-pressed={valor==='video'} onClick={()=>alterar('video')}>{!novoVideoPermitido&&<Lock size={13}/>} {t('Vídeo')}</button></div>
  const avisoVideo=(valor:string,url:string)=>!novoVideoPermitido?<p className="mp34-hint">{t(valor==='video'&&url?'Seu vídeo atual será mantido. Para trocar por outro, use o MiniPage Pro.':'Vídeo exclusivo do MiniPage Pro.')} <Link href="/painel/plano?interesse=essencial" onClick={sair} style={{color:'#C9FA45',fontWeight:700}}>{t('Ver planos')}</Link></p>:null
  const seletor=(key:AparenciaChave,lista:[string,AparenciaChave][],valor:string,alterar:(v:string)=>void)=><label className="mp34-field">{t(key)}<select value={valor} onChange={e=>alterar(e.target.value)} disabled={busy}>{lista.map(([id,k])=><option key={id} value={id}>{t(k)}</option>)}</select></label>
  const midia=(url:string,tipo:string,vertical=false)=>url?<div className={'mp34-media'+(vertical?' vertical':'')}>{tipo==='video'?<video src={url} muted loop autoPlay playsInline/>:<img src={url} alt=""/>}</div>:null
  const editorCapaMobile=()=><>{opcoesMidia(topoMobileTipo,v=>{if(v!==topoMobileTipo){setTopoMobileTipo(v);setTopoMobileUrl('')}})}{avisoVideo(topoMobileTipo,topoMobileUrl)}{midia(topoMobileUrl,topoMobileTipo,true)}<div className="mp34-actions"><button type="button" disabled={busy||(topoMobileTipo==='video'&&!novoVideoPermitido)} onClick={()=>{if(topoMobileTipo!=='video'||novoVideoPermitido)topoMobileRef.current?.click()}}>{t(busy?'Enviando…':topoMobileTipo==='video'?'Enviar vídeo MP4':'Enviar imagem')}</button>{topoMobileUrl&&<button type="button" disabled={busy} onClick={()=>setTopoMobileUrl('')}>{t('Remover')}</button>}</div>{topoMobileTipo==='video'&&novoVideoPermitido&&<p className="mp34-hint">{t('MP4 · até 15 s · envio até 25 MB · otimizado')}</p>}<input ref={topoMobileRef} type="file" accept={topoMobileTipo==='video'?'video/mp4':'image/jpeg,image/png,image/webp'} onChange={e=>void enviar(e,uploadTopoMobile)} hidden/>{topoMobileTipo==='imagem'&&<p className="mp34-hint">{t('JPG, PNG ou WEBP · até 5 MB')}</p>}<p className="mp34-hint">{t('Para aplicar a capa Mobile, clique em Salvar alterações.')}</p></>
  return <div className="mp34-shell"><PainelSidebar tituloMobile={t('Aparência')}/><div className="psb-main"><main className="mp34">
    <Link href="/painel/perfil" className="mp34-back" onClick={sair}><ArrowLeft size={16}/>{t('Voltar ao editor')}</Link>
    <header className="mp34-header"><h1>{t('Aparência')}</h1><div className="mp34-actions" style={{flexWrap:'wrap',justifyContent:'flex-end'}}>{!free&&!carregando&&!erroLoad&&process.env.NEXT_PUBLIC_MP3_B85_ENABLED==='true'&&<button type="button" disabled={busy} onClick={()=>{setAba('identidade');setMobile('editar');setBannerTipo('imagem');setStudioRequest(n=>n+1)}}>{b86Text(idioma,'studio')}</button>}<button type="button" className="mp34-save" onClick={salvarAparencia} disabled={!dirty||busy||erroLoad||carregando}><Check size={18}/>{t(salvando?'Salvando…':'Salvar alterações')}</button></div></header>
    {msg&&<div className="mp34-status" role="status">{aviso(msg)}</div>}
    {carregando?<section className="mp34-card">{t('Carregando…')}</section>:erroLoad?<section className="mp34-card"><button type="button" onClick={load}>{t('Tentar novamente')}</button></section>:<>
      <nav className="mp34-mobile-switch" aria-label={t('Prévia da aparência')}>{(['editar','previa'] as const).map((id,i)=><button key={id} type="button" aria-pressed={mobile===id} onClick={()=>setMobile(id)}>{t(i===0?'Editar':'Visualizar')}</button>)}</nav>
      <div className={'mp34-grid mp34-mobile-'+mobile}>
      <div className="mp34-editor">
        <nav className="mp34-tabs" aria-label={t('Aparência')}>{([['temas','Temas'],['identidade','Identidade'],['personalizar','Personalizar']] as const).map(([id,key])=><button key={id} type="button" aria-pressed={aba===id} onClick={()=>setAba(id)} disabled={busy}>{t(key)}</button>)}</nav>
        {aba==='temas'&&<section className="mp34-card"><h2>{t('Escolha seu tema')}</h2><div className="mp34-themes">{TEMAS.map(model=>{const bloqueado=(parseInt(model.id.replace('modelo',''),10)||0)>obterLimiteModelosCor(planoTipo)&&publicTheme!==model.id;return <ThemePreviewCard key={model.id} tema={model} selecionado={publicTheme===model.id} bloqueado={bloqueado||busy} badge={publicTheme===model.id?<span className="mp34-theme-tag">{t('Ativo')}</span>:bloqueado?<span className="mp34-theme-tag locked"><Lock size={11}/>{t('Bloqueado')}</span>:undefined} onClick={()=>setPublicTheme(model.id)}/>})}</div></section>}
        {aba==='identidade'&&<>
          <section className="mp34-card"><h2>{t('Foto de perfil')}</h2><div className="mp34-photo"><div className="mp34-avatar">{fotoPerfilUrl?<img src={fotoPerfilUrl} alt=""/>:<UserRound size={32}/>}</div><div className="mp34-actions"><button type="button" onClick={()=>fotoRef.current?.click()} disabled={busy}><Camera size={16}/>{t('Enviar foto')}</button>{fotoPerfilUrl&&<button type="button" disabled={busy} onClick={()=>setFotoPerfilUrl('')}>{t('Remover')}</button>}</div></div><input ref={fotoRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>void enviar(e,uploadFotoPerfil)} hidden/><p className="mp34-hint">{t('JPG, PNG ou WEBP · até 5 MB')}</p></section>
          <section className="mp34-card"><div className="mp34-actions" style={{justifyContent:'space-between'}}><h2>{t('Capa / Desktop · 16:9')}</h2>{!free&&<button type="button" disabled={busy} style={{color:'#C9FA45'}} onClick={()=>{capaMobileCardRef.current?.focus({preventScroll:true});capaMobileCardRef.current?.scrollIntoView({block:'start'})}}><ArrowDown size={16}/>{t('Capa do celular · 4:5')}</button>}</div>{free?<><p className="mp34-hint">{t('Recursos de capa disponíveis nos planos pagos.')}</p><Link className="mp34-link" onClick={sair} href="/painel/plano"><Lock size={15}/>{t('Ver planos')}</Link></>:<>
            {opcoesMidia(bannerTipo,setBannerTipo)}{avisoVideo(bannerTipo,bannerVideoUrl)}
            {midia(bannerTipo==='video'?bannerVideoUrl:capUrl,bannerTipo)}
            <div className="mp34-actions"><button type="button" disabled={busy||(bannerTipo==='video'&&!novoVideoPermitido)} onClick={()=>bannerTipo==='video'&&novoVideoPermitido?videoRef.current?.click():bannerTipo==='imagem'?imgRef.current?.click():undefined}><Camera size={16}/>{t(busy?'Enviando…':bannerTipo==='video'?'Enviar vídeo MP4':'Enviar imagem')}</button>{(bannerTipo==='video'?bannerVideoUrl:capUrl)&&<button type="button" disabled={busy} onClick={()=>bannerTipo==='video'?setBannerVideoUrl(''):setCapUrl('')}>{t('Remover')}</button>}</div>
            <p className="mp34-hint">{t(bannerTipo==='video'?'MP4 · até 15 s · envio até 25 MB · otimizado':'JPG, PNG ou WEBP · até 5 MB')}</p>
            <input ref={imgRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>void enviar(e,uploadCapa)} hidden/><input ref={videoRef} type="file" accept="video/mp4" onChange={e=>void enviar(e,uploadCapaVideo)} hidden/>
            {bannerTipo==='imagem'&&process.env.NEXT_PUBLIC_MP3_B85_ENABLED==='true'&&<><MP3BannerStudio focusRequest={studioRequest} locale={idioma} name={nome} busy={busy} onApply={aplicarBannerStudio}/>{studioRequest>0&&<small>{refineText(idioma,'studioSwitch')}</small>}</>}
            {bannerTipo==='imagem'&&<details className="mp34-details"><summary>{t('Banners prontos')}</summary><div className="mp34-banners">{BANNERS_PRONTOS.map((b,i)=><button type="button" key={b} aria-label={`${t('Capa')} ${i+1}`} aria-pressed={capUrl===b} onClick={()=>setCapUrl(b)} disabled={busy}><img src={b} alt="" loading="lazy"/></button>)}</div></details>}
            {bannerTipo==='video'&&<details className="mp34-details"><summary>{t('Configurações avançadas')}</summary><label className="mp34-field">{t('URL do vídeo')}<input value={bannerVideoUrl} onChange={e=>setBannerVideoUrl(e.target.value)} disabled={busy||!novoVideoPermitido} placeholder="https://…/video.mp4"/></label></details>}
          </>}</section>
          {!free&&<section className="mp34-card" ref={capaMobileCardRef} tabIndex={-1} aria-labelledby="mp34-capa-mobile-titulo" style={{scrollMarginTop:20}}>
            <h2 id="mp34-capa-mobile-titulo">{t('Capa / Mobile · 4:5')}</h2>
            <p className="mp34-hint">{t('Opcional. Sem capa exclusiva para celular, será usada a capa Desktop.')}</p>
            {editorCapaMobile()}
            {base!==null&&(dados.topo_mobile_tipo!==base.topo_mobile_tipo||dados.topo_mobile_url!==base.topo_mobile_url)&&<button type="button" className="mp34-save" style={{alignSelf:'flex-start',maxWidth:'100%'}} onClick={salvarAparencia} disabled={!dirty||busy||erroLoad||carregando}><Check size={18}/>{t(salvando?'Salvando…':'Salvar alterações')}</button>}
          </section>}
          <Link className="mp34-card mp34-import" href="/painel/perfil/importar-instagram" onClick={sair}><Camera size={20}/><div><strong>{t('Importar Instagram')}</strong><p className="mp34-hint">{t('Importar pelo perfil')}</p></div><ExternalLink size={16}/></Link>
          <p className="mp34-hint">{t('Foto de perfil e imagem da capa Desktop são salvas no envio. Para as demais mudanças, clique em Salvar alterações.')}</p>
        </>}
        {aba==='personalizar'&&<>
          {!free&&<section className="mp34-card"><h2>{t('Layout da página')}</h2><div className="mp34-options"><button type="button" aria-pressed={layoutSlug==='padrao'||!videoDisponivel} onClick={()=>setLayoutSlug('padrao')} disabled={busy}>{t('Padrão')}</button><button type="button" aria-pressed={layoutSlug==='imersivo'&&videoDisponivel} disabled={!videoDisponivel||busy} onClick={()=>setLayoutSlug('imersivo')}>{t('Fundo imersivo')}</button></div>{!videoDisponivel&&<p className="mp34-hint">{t('Requer vídeo de capa.')}</p>}
          <details className="mp34-details"><summary>{t('Enquadramento no celular')}</summary><div className="mp34-fields">{seletor('Posição',[['padrao','Padrão'],['centro','Centro'],['topo','Topo'],['esquerda','Esquerda'],['direita','Direita'],['inferior','Inferior']],bannerMobilePosicao,setBannerMobilePosicao)}{seletor('Zoom',[['normal','Normal'],['medio','Médio'],['alto','Alto']],bannerMobileZoom,setBannerMobileZoom)}</div></details>
          <details className="mp34-details"><summary>{t('Topo exclusivo no celular')}</summary><p className="mp34-hint">{t('Opcional · proporção 4:5')}</p>{editorCapaMobile()}</details></section>}
          <section className="mp34-card"><details className="mp34-details first"><summary>{t('Configurações avançadas')}</summary><label className="mp34-toggle"><span>{t('Agenda na página')}</span><input type="checkbox" checked={mostrarAgenda} onChange={e=>setMostrarAgenda(e.target.checked)} disabled={busy}/></label><label className="mp34-field">{t('Texto do botão de agendar')}<input value={tituloBotaoAgenda} onChange={e=>setTituloBotaoAgenda(e.target.value)} placeholder={t('Agendar agora')} disabled={busy}/></label><label className="mp34-toggle"><span>{t('Solicitar e-mail no catálogo')}{!permiteCatalogoWhatsapp(planoTipo)&&<Lock size={13}/>}</span><input type="checkbox" checked={captacaoLeadsAtiva&&permiteCatalogoWhatsapp(planoTipo)} disabled={busy||!permiteCatalogoWhatsapp(planoTipo)} onChange={e=>setCaptacaoLeadsAtiva(e.target.checked)}/></label><Link className="mp34-link" href="/painel/desempenho/leads" onClick={sair}>{t('Gerenciar formulário de contato')}<ExternalLink size={14}/></Link></details></section>
        </>}
      </div>
      <aside className="mp34-preview mp34-card"><h2>{t('Prévia da aparência')}</h2><div className="mp34-phone"><div className="mp34-public" style={{background:tema.bg,color:tema.text}}>
        {!free&&<div className="mp34-hero" style={{background:tema.card}}>{mediaUrl&&(mediaTipo==='video'?<video src={mediaUrl} muted loop autoPlay playsInline style={{objectPosition:pos[bannerMobilePosicao],transform:`scale(${zoom[bannerMobileZoom]||1.15})`}}/>:<img src={mediaUrl} alt="" style={{objectPosition:pos[bannerMobilePosicao],transform:`scale(${zoom[bannerMobileZoom]||1.15})`}}/>)}</div>}
        <div className="mp34-public-body">{(free||!mediaUrl)&&<div className="mp34-avatar" style={{border:`2px solid ${tema.accent}`,background:tema.surface2}}>{fotoPerfilUrl?<img src={fotoPerfilUrl} alt=""/>:<UserRound size={30}/>}</div>}<strong>{nome}</strong><small style={{color:tema.textMuted}}>@{slug}</small>{descCurta&&<p>{descCurta}</p>}<div className="mp34-example" style={{background:tema.card,borderColor:tema.cardBorder}}>{t('Exemplo de link')}</div>{mostrarAgenda&&tituloBotaoAgenda&&<div className="mp34-example" style={{background:tema.accent,color:tema.btnText}}>{tituloBotaoAgenda}</div>}</div></div></div><p className="mp34-hint mp34-preview-note">{t('Prévia ilustrativa da identidade e do tema; o conteúdo completo está na página pública.')}</p>{slug&&<a href={'/'+encodeURIComponent(slug)} target="_blank" rel="noopener noreferrer" className="mp34-link">{t('Ver página')}<ExternalLink size={15}/></a>}</aside>
      </div>
    </>}
  </main></div></div>
}
