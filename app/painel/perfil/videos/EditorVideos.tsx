'use client'
import { otimizarImagemNova } from '@/app/lib/b135-media-upload'
import '../midia-38.css'
import { midia38 } from '@/app/lib/i18n-global/midia-38'
import { useIdiomaGlobal } from '@/app/components/IdiomaProviderGlobal'
import { useEffect, useState, useRef } from 'react'
import { supabase } from '../../../lib/supabase'
import { chamarPreviewLink } from '../../../lib/preview-link-cliente'
import Link from 'next/link'
import { ArrowLeft, ArrowUp, ArrowDown, Pencil, Trash2, PlayCircle } from 'lucide-react'
import PainelSidebar from '@/app/components/PainelSidebar'
import VerMiniPageButton from '@/app/components/VerMiniPageButton'
import { ehPlanoFree } from '../../../lib/planos'

const G = '#C9FA45'


const FORMATO_RATIO_PAINEL:Record<string,string>={'16:9':'16/9','9:16':'9/16','4:3':'4/3','1:1':'1/1'}

export default function GerenciarVideos({ secaoId }: { secaoId?: string }){
  const {idioma}=useIdiomaGlobal()
  const t=(v:string)=>midia38(idioma,v)
  const [visualizar,setVisualizar]=useState(false)
  const [userId,setUserId]=useState('')
  const [planoTipo,setPlanoTipo]=useState('free')
  const [secaoTitulo,setSecaoTitulo]=useState('')
  const [videos,setVideos]=useState<any[]>([])
  const [carregando,setCarregando]=useState(true)
  const [msg,setMsg]=useState('')
  const [salvandoId,setSalvandoId]=useState('')
  // Controla qual video esta em modo edicao - null significa que todos aparecem compactos.
  const [editandoId,setEditandoId]=useState<string|null>(null)
  const [uploadingId,setUploadingId]=useState('')
  const [gerandoCapaId,setGerandoCapaId]=useState('')
  const imgRef=useRef<HTMLInputElement>(null)

  useEffect(()=>{load()},[])

  async function load(){
    const {data:{user}}=await supabase.auth.getUser()
    if(!user){window.location.href='/login';return}
    setUserId(user.id)
    const [{data:perfil,error:erroPerfil},{data:secao,error:erroSecao}]=await Promise.all([
      supabase.from('perfis').select('plano_tipo,status_acesso').eq('user_id',user.id).maybeSingle(),
      secaoId ? supabase.from('pagina_videos_secoes').select('id,titulo').eq('user_id',user.id).eq('id',secaoId).maybeSingle() : Promise.resolve({data:null,error:null}),
    ])
    if (erroPerfil || !perfil) { setMsg(t("Não foi possível confirmar seu plano.")); setCarregando(false); return }
    const pago = ['minipage','agenda','loja','essencial','equipe'].includes((perfil.plano_tipo || '').trim().toLowerCase())
      && !['aguardando_pagamento','bloqueado','cancelado'].includes(perfil.status_acesso || 'ativo')
    if (secaoId && (!pago || erroSecao || !secao)) {
      setMsg(t("Esta seção não está disponível para sua conta.")); setCarregando(false); return
    }
    setPlanoTipo(secaoId ? perfil.plano_tipo : 'free')
    if (secao) setSecaoTitulo(secao.titulo)
    const query = supabase.from('pagina_videos').select('*').eq('user_id',user.id).order('ordem')
    const {data,error} = await (secaoId ? query.eq('secao_id',secaoId) : query)
    if(error){setMsg(t("Erro ao carregar vídeos: ")+error.message);setCarregando(false);return}
    setVideos(data||[])
    setCarregando(false)
  }

  async function validarSessao(){
    const {data:{user}}=await supabase.auth.getUser()
    if(!user){window.location.href='/login';return false}
    if(user.id!==userId){setMsg(t("A sessão mudou. Recarregue a página antes de salvar."));return false}
    return true
  }

  function normalizarUrl(valor:string):string{
    let v=(valor||'').trim()
    if(!v)return ''
    const markdown=v.match(/\[([^\]]*)\]\(([^)]+)\)/)
    if(markdown){v=(markdown[2]||markdown[1]||'').trim()}
    else{v=v.replace(/^\[+|\]+$/g,'').trim()}
    if(!v)return ''
    if(!/^https?:\/\//i.test(v)){v='https://'+v.replace(/^\/+/,'')}
    return v
  }
  function detectarVideo(url:string){
    const u=(url||'').toLowerCase()
    if(u.includes('youtube.com/shorts/'))return {plataforma:'youtube',formato:'9:16'}
    if(u.includes('youtu.be/')||u.includes('youtube.com'))return {plataforma:'youtube',formato:'16:9'}
    if(u.includes('instagram.com/reel'))return {plataforma:'instagram',formato:'9:16'}
    if(u.includes('instagram.com/p/'))return {plataforma:'instagram',formato:'1:1'}
    if(u.includes('instagram.com'))return {plataforma:'instagram',formato:'9:16'}
    if(u.includes('tiktok.com'))return {plataforma:'tiktok',formato:'9:16'}
    if(u.includes('vimeo.com'))return {plataforma:'vimeo',formato:'16:9'}
    return {plataforma:'outro',formato:'16:9'}
  }
  function formatoLabel(formato:string){
    if(formato==='9:16')return t("Formato detectado: vídeo vertical")
    if(formato==='1:1')return t("Formato detectado: vídeo quadrado")
    if(formato==='4:3'||formato==='16:9')return t("Formato detectado: vídeo horizontal")
    return t("Formato detectado automaticamente. Se a prévia não ficar boa, ajuste em Configurações avançadas.")
  }
  function thumbYoutube(url:string){
    const m=(url||'').match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{6,})/)
    return m?`https://img.youtube.com/vi/${m[1]}/hqdefault.jpg`:''
  }
  function labelPlaceholderPainel(v:{plataforma?:string;formato?:string}){
    if(v.plataforma==='instagram')return v.formato==='1:1'?t("Post do Instagram"):t("Reels do Instagram")
    if(v.plataforma==='tiktok')return t("Vídeo do TikTok")
    if(v.plataforma==='vimeo')return t("Vídeo")
    return t("Conteúdo em vídeo")
  }
  // O banco tambem valida a plataforma e o limite do Free (trigger ja aplicado).
  // Esta checagem melhora a experiencia, sem depender dela para seguranca.
  function youtubePermitidoNoFree(url: string): boolean {
    return /^https?:\/\/(?:(?:www|m)\.)?youtube\.com\/watch\?([^#]*&)?v=[a-zA-Z0-9_-]{11}([&#]|$)/i.test(url)
      || /^https?:\/\/(?:(?:www|m)\.)?youtube\.com\/(shorts|embed|live)\/[a-zA-Z0-9_-]{11}([/?#]|$)/i.test(url)
      || /^https?:\/\/youtu\.be\/[a-zA-Z0-9_-]{11}([/?#]|$)/i.test(url)
  }
  const planoFree = ehPlanoFree(planoTipo)
  const videosPersistidos = videos.filter(v => !v._novo)
  const freeAtingiuLimite = planoFree && videosPersistidos.length >= 1

  // A API existente usa oEmbed. A imagem pode funcionar mesmo quando o titulo
  // nao e retornado, portanto a busca nunca e obrigatoria para salvar.
  const urlVideoEmEdicao = videos.find(v => v.id === editandoId)?.url_video || ''
  const [buscandoTituloId, setBuscandoTituloId] = useState('')
  const [avisoTitulo, setAvisoTitulo] = useState<{ id: string; texto: string } | null>(null)
  const tentativasAutomaticas = useRef<Set<string>>(new Set())

  // Mesmo comportamento do modulo Destaques: usa a API de previa existente
  // e preenche apenas campos vazios. O titulo continua opcional.
  async function buscarTituloVideo(id: string, urlOriginal: string) {
    const url = normalizarUrl(urlOriginal)
    if (!url || !/^https?:\/\//i.test(url)) {
      setAvisoTitulo({ id, texto: t("Cole um link válido antes de gerar a prévia.") })
      return
    }
    setBuscandoTituloId(id)
    setAvisoTitulo(null)
    try {
      const dados = await chamarPreviewLink({ url })
      const titulo = typeof dados?.titulo === 'string' ? dados.titulo.trim() : ''
      const tituloFallback = typeof dados?.titulo_fallback === 'string' ? dados.titulo_fallback.trim() : ''
      const imagem = typeof dados?.imagem_url === 'string' ? dados.imagem_url.trim() : ''
      if (dados?.success || tituloFallback) {
        setVideos(prev => prev.map(v => {
          if (v.id !== id || normalizarUrl(v.url_video) !== url) return v
          return {
            ...v,
            titulo: v.titulo?.trim() ? v.titulo : (titulo || tituloFallback || v.titulo),
            thumbnail_url: v.thumbnail_url?.trim() ? v.thumbnail_url : (imagem || v.thumbnail_url),
          }
        }))
      }
      if (dados?.success && titulo) {
        setAvisoTitulo({ id, texto: t("Prévia encontrada! O título e a capa são preenchidos apenas se estiverem vazios.") })
      } else if (dados?.success && imagem) {
        setAvisoTitulo({ id, texto: t("A capa foi encontrada, mas o título não foi disponibilizado. Você pode deixar o campo vazio.") })
      } else {
        setAvisoTitulo({ id, texto: dados?.message || t("Não foi possível buscar a prévia. Você pode preencher manualmente ou salvar sem título.") })
      }
    } catch {
      setAvisoTitulo({ id, texto: t("Não foi possível buscar a prévia agora. Você pode salvar sem título.") })
    } finally {
      setBuscandoTituloId(atual => atual === id ? '' : atual)
    }
  }

  useEffect(() => {
    if (!editandoId) return
    const url = normalizarUrl(urlVideoEmEdicao)
    if (!youtubePermitidoNoFree(url)) return
    const chave = `${editandoId}|${url}`
    if (tentativasAutomaticas.current.has(chave)) return
    tentativasAutomaticas.current.add(chave)
    const timer = setTimeout(() => {
      const v = videos.find(item => item.id === editandoId)
      if (v && !v.titulo?.trim() && normalizarUrl(v.url_video) === url) {
        void buscarTituloVideo(editandoId, url)
      }
    }, 650)
    return () => clearTimeout(timer)
  }, [editandoId, urlVideoEmEdicao])

  function novoVideo(){
    if (planoFree && videos.length >= 1) {
      setMsg(t("Seu plano Free inclui 1 video do YouTube. Para adicionar mais, conheca o MiniPage."))
      return
    }
    if(secaoId && !secaoTitulo){setMsg(t("Seção inválida."));return}
    const novoId='novo-'+Date.now()
    setVideos(prev=>[{id:novoId,user_id:userId,titulo:'',descricao:'',url_video:'',plataforma:'youtube',thumbnail_url:'',formato:'16:9',link_destino:'',texto_cta:'',texto_botao_video:t('Assistir vídeo'),ordem:prev.length,ativo:true,secao_id:secaoId||null,_novo:true},...prev])
    setEditandoId(novoId)
  }
  function editarVideo(id:string,campo:string,valor:any){
    setVideos(prev=>prev.map(v=>{
      if(v.id!==id)return v
      const atualizado={...v,[campo]:valor}
      if(campo==='url_video'){
        const det=detectarVideo(valor)
        atualizado.plataforma=det.plataforma
        atualizado.formato=det.formato
      }
      return atualizado
    }))
  }

  // Reaproveita a mesma API criada pro Catalogo (ja detecta YouTube/Vimeo/Open Graph
  // generico). Pra YouTube isso ja acontece automaticamente sem precisar de botao (via
  // thumbYoutube), entao esse botao ajuda principalmente Vimeo e paginas com Open Graph -
  // Instagram/TikTok tendem a bloquear e continuam precisando de capa manual mesmo assim.
  async function gerarCapaAutomatica(v:any){
    if(!v.url_video?.trim()){setMsg(t("Cole o link do vídeo antes de gerar a capa."));return}
    setGerandoCapaId(v.id)
    try{
      const dados=await chamarPreviewLink({url:v.url_video.trim()})
      if(!dados.success||!dados.imagem_url){
        setMsg(dados.origemCliente?dados.message:t("Não foi possível gerar a capa automaticamente. Você pode enviar uma manualmente."))
      }else{
        editarVideo(v.id,'thumbnail_url',dados.imagem_url)
        setMsg(t("Capa encontrada! Revise antes de salvar."))
      }
    }catch{
      setMsg(t("Não foi possível gerar a capa automaticamente. Você pode enviar uma manualmente."))
    }
    setGerandoCapaId('')
    setTimeout(()=>setMsg(''),5000)
  }
  async function salvarVideo(v:any){
    if(!(await validarSessao()))return
    const urlVideoNorm=normalizarUrl(v.url_video)
    const linkDestinoNorm=normalizarUrl(v.link_destino)
    if(!urlVideoNorm||!/^https?:\/\//i.test(urlVideoNorm)){setMsg(t("Informe um link de vídeo válido."));return}
    if(v.link_destino?.trim()&&(!linkDestinoNorm||!/^https?:\/\//i.test(linkDestinoNorm))){setMsg(t("Informe um link de destino válido."));return}
    if (planoFree) {
      if (!youtubePermitidoNoFree(urlVideoNorm)) {
        setMsg(t("No Free, use um link valido de video do YouTube (watch, Shorts ou youtu.be)."))
        return
      }
      if (v._novo) {
        // Nao conta rascunhos e consulta o banco para nao depender so do estado local.
        const { count, error: erroContagem } = await supabase
          .from('pagina_videos').select('id', { count: 'exact', head: true }).eq('user_id', userId)
        if (erroContagem) {
          setMsg(t("Nao foi possivel confirmar o limite de videos. Tente novamente."))
          return
        }
        if ((count ?? 0) >= 1) {
          setMsg(t("Seu video gratuito ja esta cadastrado. Faca upgrade para adicionar outro."))
          await load()
          return
        }
      }
    }
    setSalvandoId(v.id)
    const payload={
      user_id:userId,
      titulo:v.titulo?.trim()||'',
      descricao:v.descricao?.trim()||null,
      url_video:urlVideoNorm,
      plataforma:v.plataforma||detectarVideo(urlVideoNorm).plataforma,
      thumbnail_url:v.thumbnail_url?.trim()||null,
      formato:v.formato||'16:9',
      link_destino:linkDestinoNorm||null,
      texto_cta:linkDestinoNorm?(v.texto_cta?.trim()||t("Saiba mais")):null,
      texto_botao_video:v.texto_botao_video?.trim()||t("Assistir vídeo"),
      ordem:v.ordem||0,
      ativo:!!v.ativo,
      ...(secaoId ? { secao_id:secaoId } : {}),
    }
    if(v._novo){
      const {data,error}=await supabase.from('pagina_videos').insert(payload).select().single()
      if(error){setMsg(error.message.includes('VIDEO_FREE_LIMITE_1')?t("Seu plano Free permite apenas 1 video. Conheca os planos pagos."):error.message.includes('VIDEO_FREE_SOMENTE_YOUTUBE')?t("O Free aceita apenas links validos do YouTube."):t("Erro ao salvar vídeo: ")+error.message)}
      else{setVideos(prev=>prev.map(x=>x.id===v.id?data:x));setMsg(t("Vídeo salvo!"));setEditandoId(null)}
    } else {
      const query=supabase.from('pagina_videos').update(payload).eq('id',v.id).eq('user_id',userId)
      const {error}=await (secaoId?query.eq('secao_id',secaoId):query)
      if(error){setMsg(error.message.includes('VIDEO_FREE_LIMITE_1')?t("Seu plano Free permite apenas 1 video. Conheca os planos pagos."):error.message.includes('VIDEO_FREE_SOMENTE_YOUTUBE')?t("O Free aceita apenas links validos do YouTube."):t("Erro ao salvar vídeo: ")+error.message)}
      else{setMsg(t("Vídeo salvo!"));setEditandoId(null)}
    }
    setSalvandoId('')
    setTimeout(()=>setMsg(''),3000)
  }
  // Fecha a edicao sem salvar - item novo (nunca persistido) e removido; item existente
  // recarrega do banco pra descartar qualquer alteracao nao confirmada.
  function cancelarEdicao(v:any){
    if(v._novo){
      setVideos(prev=>prev.filter(x=>x.id!==v.id))
    } else {
      load()
    }
    setEditandoId(null)
  }
  async function alternarVisibilidade(v:any){
    if(!(await validarSessao()))return
    const query=supabase.from('pagina_videos').update({ativo:!v.ativo}).eq('id',v.id).eq('user_id',userId)
    const {error}=await (secaoId?query.eq('secao_id',secaoId):query)
    if(error){setMsg(t("Erro ao alterar visibilidade: ")+error.message);return}
    editarVideo(v.id,'ativo',!v.ativo)
  }
  async function excluirVideo(id:string){
    if(!(await validarSessao()))return
    if(!id.startsWith('novo-')){
      if(!window.confirm(t('Excluir este vídeo?')))return
      const query=supabase.from('pagina_videos').delete().eq('id',id).eq('user_id',userId)
      const {error}=await (secaoId?query.eq('secao_id',secaoId):query)
      if(error){setMsg(t("Erro ao excluir: ")+error.message);return}
    }
    setVideos(prev=>prev.filter(v=>v.id!==id))
    if(editandoId===id)setEditandoId(null)
  }
  async function mover(id:string,direcao:'up'|'down'){
    if(!(await validarSessao()))return
    const idx=videos.findIndex(v=>v.id===id)
    if(idx<0)return
    const novoIdx=direcao==='up'?idx-1:idx+1
    if(novoIdx<0||novoIdx>=videos.length)return
    const copia=[...videos]
    ;[copia[idx],copia[novoIdx]]=[copia[novoIdx],copia[idx]]
    const comOrdem=copia.map((item,i)=>({...item,ordem:i}))
    setVideos(comOrdem)
    for(const item of comOrdem){
      if(!item.id.startsWith('novo-')){
        const {error}=await supabase.from('pagina_videos').update({ordem:item.ordem}).eq('id',item.id).eq('user_id',userId)
        if(error){setMsg(t('Erro ao reordenar. Recarregando...'));await load();return}
      }
    }
  }
  async function uploadCapaVideo(e:React.ChangeEvent<HTMLInputElement>){
    const file=e.target.files?.[0];const id=uploadingId
    if(!file||!id){setUploadingId('');return}
    if(!(await validarSessao()))return
    const allowedTypes=['image/jpeg','image/jpg','image/png','image/webp']
    if(!allowedTypes.includes(file.type)){setMsg(t("Envie uma imagem JPG, PNG ou WEBP."));setUploadingId('');e.target.value='';return}
    if(file.size>5*1024*1024){setMsg(t("A imagem deve ter no máximo 5MB."));setUploadingId('');e.target.value='';return}
    const arquivo = await otimizarImagemNova(file, 'video')
    const ext=arquivo.name.split('.').pop()?.toLowerCase()||'png'
    const path=`videos/${userId}-${Date.now()}.${ext}`
    const {error:uploadError}=await supabase.storage.from('fotos').upload(path,arquivo,{upsert:true,contentType:arquivo.type,cacheControl:'3600'})
    if(uploadError){setMsg(t("Erro no upload: ")+uploadError.message);setUploadingId('');if(imgRef.current)imgRef.current.value='';return}
    const {data}=supabase.storage.from('fotos').getPublicUrl(path)
    editarVideo(id,'thumbnail_url',data.publicUrl)
    setMsg(t("Capa enviada! Clique em \"Salvar\" no vídeo pra confirmar."))
    setTimeout(()=>setMsg(''),3500)
    setUploadingId('')
    if(imgRef.current)imgRef.current.value=''
  }

  if(secaoId && !secaoTitulo && !carregando) return <div style={{background:'#0B0A10',color:'#FFFFFF',minHeight:'100vh',padding:32}}>{msg || t("Seção não encontrada.")} <Link href='/painel/perfil/videos' style={{color:'#D5D0DE'}}>{t("Voltar")}</Link></div>

  if(carregando)return(<div style={{minHeight:'100vh',background:'#0B0A10',display:'flex',alignItems:'center',justifyContent:'center',fontFamily:'system-ui'}}><p style={{color:'#BDB7C6',fontSize:'14px'}}>{t("Carregando...")}</p></div>)

  return(
    <div style={{display:'flex',minHeight:'100vh',background:'#0B0A10',fontFamily:'-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif',overflowX:'hidden',width:'100%'}}>
      <PainelSidebar tituloMobile={t("Vídeos")}/>
      <div className="psb-main mp38">
        <div className="pg"><div className="bdy">

          {msg&&(
            <div style={{position:'fixed',top:'20px',left:'50%',transform:'translateX(-50%)',background:'#24212B',border:'1px solid #403B48',borderRadius:'10px',padding:'10px 20px',zIndex:99,color:'#FFFFFF',fontSize:'13px',fontWeight:700,backdropFilter:'blur(20px)',whiteSpace:'normal',maxWidth:'90vw'}}>
              {msg}
            </div>
          )}

          <Link href={secaoId ? '/painel/perfil/videos' : '/painel/perfil'} style={{display:'inline-flex',alignItems:'center',gap:'6px',fontSize:'13px',color:'#BDB7C6',textDecoration:'none',marginBottom:'18px'}}><ArrowLeft size={15}/> {secaoId ? t("Voltar para Seções de Vídeos") : t("Voltar para Configurações")}</Link>

          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:'12px',marginBottom:'8px'}}>
            <p style={{fontSize:'32px',fontWeight:800,color:'#FFFFFF',letterSpacing:'-0.02em'}}>{secaoId ? `${t("Vídeos")} — ${secaoTitulo}` : t("Vídeos da página")}</p>
            <div style={{display:'flex',gap:'10px',flexWrap:'wrap'}}>
              <VerMiniPageButton/>
              {freeAtingiuLimite ? (
                <Link href="/painel/plano" style={{background:G,color:'#0B0A10',border:'1px solid rgba(255,255,255,.12)',borderRadius:'10px',padding:'10px 18px',fontSize:'13px',fontWeight:700,textDecoration:'none'}}>{t("Desbloquear mais vídeos")}</Link>
              ) : (
                <button type="button" onClick={novoVideo} style={{background:G,color:'#0B0A10',border:'1px solid rgba(255,255,255,.12)',borderRadius:'10px',padding:'10px 18px',fontSize:'13px',fontWeight:700,cursor:'pointer',fontFamily:'inherit'}}>{t("+ Novo vídeo")}</button>
              )}
            </div>
          </div>
          {planoFree && (
            <div className="crd" style={{padding:'14px 16px',marginBottom:'16px',border:'1px solid rgba(139,92,246,.30)'}}>
              <p style={{color:'#FFFFFF',fontSize:'13px',fontWeight:700}}>{t("Seu Free inclui 1 vídeo do YouTube")}</p>
              <p style={{color:'#BDB7C6',fontSize:'12px',marginTop:'6px'}}>{t("Divulgue sua música, lançamento ou conteúdo. Para publicar vários vídeos e organizar seções, faça upgrade para MiniPage.")}</p>
              {freeAtingiuLimite && <Link href="/painel/plano" style={{color:'#D5D0DE',fontSize:'12px',fontWeight:700,display:'inline-block',marginTop:'10px'}}>{t("Conhecer planos e adicionar mais vídeos")}</Link>}
            </div>
          )}
          <p style={{fontSize:'13px',color:'#BDB7C6',marginBottom:'4px'}}>{planoFree ? t("Cole o link de um vídeo do YouTube (inclusive Shorts).") : t("Cole o link de um vídeo do YouTube, Instagram, TikTok ou outra plataforma. O formato ideal é detectado automaticamente.")}</p>
          

          {videos.length===0&&<p style={{fontSize:'13px',color:'#BDB7C6',padding:'12px 0'}}>{t("Nenhum vídeo cadastrado ainda. Adicione vídeos para destacar conteúdos, cursos, mentorias ou produtos na sua página.")}</p>}

          <div className="mp38-tabs"><button type="button" aria-pressed={!visualizar} onClick={()=>setVisualizar(false)}>{t('Editar')}</button><button type="button" aria-pressed={visualizar} onClick={()=>setVisualizar(true)}>{t('Visualizar')}</button></div><div className={`mp38-columns ${visualizar?'mp38-show-preview':'mp38-show-edit'}`}><div style={{display:'flex',flexDirection:'column',gap:'12px'}}>
            {videos.map((v,i)=>{
              const emEdicao=editandoId===v.id

              // ===== CARD COMPACTO (padrao de exibicao) =====
              if(!emEdicao){
                return (
                  <div key={v.id} className="crd mp38-item" style={{padding:'14px 16px',display:'flex',alignItems:'center',gap:'12px',border:'1px solid rgba(201,250,69,.20)'}}>
                    <div style={{display:'flex',flexDirection:'column',gap:'3px',flexShrink:0}}>
                      <button type="button" onClick={()=>mover(v.id,'up')} disabled={i===0} style={{width:'22px',height:'22px',borderRadius:'6px',background:'#24212B',border:'1px solid #302D38',color:i===0?'#6A6075':'#BDB7C6',cursor:i===0?'not-allowed':'pointer',display:'flex',alignItems:'center',justifyContent:'center'}}><ArrowUp size={12}/></button>
                      <button type="button" onClick={()=>mover(v.id,'down')} disabled={i===videos.length-1} style={{width:'22px',height:'22px',borderRadius:'6px',background:'#24212B',border:'1px solid #302D38',color:i===videos.length-1?'#6A6075':'#BDB7C6',cursor:i===videos.length-1?'not-allowed':'pointer',display:'flex',alignItems:'center',justifyContent:'center'}}><ArrowDown size={12}/></button>
                    </div>
                    {v.thumbnail_url ? (
                      <img src={v.thumbnail_url} alt="" style={{width:'52px',height:'52px',borderRadius:'10px',objectFit:'cover',flexShrink:0}}/>
                    ) : (
                      <div style={{width:'52px',height:'52px',borderRadius:'10px',background:'rgba(255,255,255,.04)',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}><PlayCircle size={20} color="#BDB7C6"/></div>
                    )}
                    <div style={{flex:1,minWidth:0}}>
                      <p style={{fontSize:'14px',fontWeight:700,color:'#FFFFFF',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{v.titulo||t("Vídeo sem título")}</p>
                      <p style={{fontSize:'12px',color:'#BDB7C6',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{formatoLabel(v.formato)}{v.descricao?` · ${v.descricao}`:''}</p>
                    </div>
                    <button type="button" role="switch" aria-label={t("Ativo")} aria-checked={!!v.ativo} onClick={()=>alternarVisibilidade(v)} style={{background:v.ativo?'rgba(34,197,94,.14)':'#302D38',border:'1px solid '+(v.ativo?'rgba(34,197,94,.25)':'#302D38'),borderRadius:10,padding:'6px 12px',fontSize:11,fontWeight:700,color:v.ativo?'#22C55E':'#BDB7C6',cursor:'pointer',fontFamily:'inherit',flexShrink:0}}>{v.ativo?t("Ativo"):t("Oculto")}</button>
                    <div style={{display:'flex',gap:'6px',flexShrink:0}}>
                      <button type="button" onClick={()=>setEditandoId(v.id)} title={t("Editar")} aria-label={t("Editar")} style={{width:'32px',height:'32px',borderRadius:'8px',background:'#24212B',border:'1px solid #302D38',color:'#BDB7C6',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center'}}><Pencil size={14}/></button>
                      <button type="button" onClick={()=>excluirVideo(v.id)} title={t("Excluir")} aria-label={t("Excluir")} style={{width:'32px',height:'32px',borderRadius:'8px',background:'rgba(239,68,68,.10)',border:'1px solid rgba(239,68,68,.25)',color:'#EF4444',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center'}}><Trash2 size={14}/></button>
                    </div>
                  </div>
                )
              }

              // ===== FORMULARIO COMPLETO (so o item em edicao) =====
              return (
              <div key={v.id} className="crd mp38-edit" style={{padding:'16px',display:'flex',gap:'12px',border:'1px solid rgba(201,250,69,.20)'}}>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{marginBottom:'10px'}}><label className="lbl">{t("Título (opcional)")}</label><input className="inp" autoFocus={!!v._novo} value={v.titulo||''} onChange={e=>editarVideo(v.id,'titulo',e.target.value)} placeholder={t("Deixe vazio para usar apenas a capa")}/>
                    
</div>
                  
                  <div style={{marginBottom:'6px'}}>
                    <label className="lbl">{t("Link do vídeo")}</label>
                    <input className="inp" value={v.url_video||''} onChange={e=>editarVideo(v.id,'url_video',e.target.value)} placeholder={planoFree ? "https://www.youtube.com/watch?v=..." : "https://youtube.com/... / Reels / TikTok"}/>
                    {v.url_video && <p style={{fontSize:'11px',color:'#22C55E',marginTop:'6px'}}>✓ {formatoLabel(v.formato)}</p>}
                    {!v.url_video && <p style={{fontSize:'11px',color:'#BDB7C6',marginTop:'6px'}}>{planoFree ? t("No Free, use somente links do YouTube.") : t("Cole o link do YouTube, Reels, TikTok, Vimeo etc. O formato ideal é detectado automaticamente.")}</p>}
                    <button type="button" onClick={()=>buscarTituloVideo(v.id,v.url_video)} disabled={buscandoTituloId===v.id || !v.url_video?.trim()} style={{background:'#24212B',border:'1px solid #302D38',color:'#D5D0DE',borderRadius:'8px',padding:'7px 14px',fontSize:'12px',fontWeight:700,cursor:buscandoTituloId===v.id?'wait':'pointer',fontFamily:'inherit',opacity:buscandoTituloId===v.id || !v.url_video?.trim() ? .6 : 1,marginTop:'9px'}}>{buscandoTituloId===v.id?t("Buscando prévia..."):t("Gerar prévia pelo link")}</button>
                    {avisoTitulo && avisoTitulo.id===v.id && <p style={{fontSize:'11px',color:'#BDB7C6',marginTop:'7px'}}>{avisoTitulo.texto}</p>}
                  </div>
                  {v.url_video && (
                    <div style={{marginBottom:'14px'}}>
                      <p className="lbl" style={{marginBottom:'8px'}}>{t("Prévia")}</p>
                      <div style={{width: v.formato==='9:16'?'140px':v.formato==='1:1'?'170px':'240px', aspectRatio: FORMATO_RATIO_PAINEL[v.formato||'16:9'], borderRadius:'12px', overflow:'hidden', position:'relative', background:'#17151E', border:'1px solid rgba(201,250,69,.24)'}}>
                        {(v.thumbnail_url||thumbYoutube(v.url_video)) ? (
                          <img src={v.thumbnail_url||thumbYoutube(v.url_video)} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/>
                        ) : (
                          <div style={{width:'100%',height:'100%',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:'6px',padding:'8px',textAlign:'center'}}>
                            <div style={{width:'32px',height:'32px',borderRadius:'999px',background:'rgba(255,255,255,.22)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'13px',color:'#fff'}}>▶</div>
                            <span style={{fontSize:'10px',color:'#fff',fontWeight:700}}>{labelPlaceholderPainel(v)}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                  <details className="mp38-extra"><summary>{t("Opções adicionais")}</summary><div style={{marginBottom:'10px'}}><label className="lbl">{t("Descrição (opcional)")}</label><input className="inp" value={v.descricao||''} onChange={e=>editarVideo(v.id,'descricao',e.target.value)} placeholder={t("Ex: Veja como funciona a mentoria para profissionais da beleza.")}/></div><div className="fg2" style={{marginBottom:'10px'}}>
                    <div><label className="lbl">{t("Texto do botão de assistir")}</label><input className="inp" value={v.texto_botao_video||''} onChange={e=>editarVideo(v.id,'texto_botao_video',e.target.value)} placeholder={t("Assistir vídeo")}/></div>
                    <div>
                      <label className="lbl">{t("Capa do vídeo (opcional)")}</label>
                      <div style={{display:'flex',alignItems:'center',gap:'10px',marginBottom:'8px'}}>
                        {v.thumbnail_url && <img src={v.thumbnail_url} alt="" style={{width:'36px',height:'36px',borderRadius:'8px',objectFit:'cover',flexShrink:0,border:'1px solid #302D38'}}/>}
                        <button type="button" onClick={()=>{setUploadingId(v.id);imgRef.current?.click()}} style={{background:'#24212B',border:'1px solid rgba(201,250,69,.24)',borderRadius:'10px',padding:'10px 14px',fontSize:'12px',fontWeight:600,color:'#FFFFFF',cursor:'pointer',fontFamily:'inherit',flex:1}}>
                          {uploadingId===v.id?t("Enviando..."):v.thumbnail_url?t("Trocar capa"):t("Enviar capa")}
                        </button>
                      </div>
                      <button type="button" onClick={()=>gerarCapaAutomatica(v)} disabled={gerandoCapaId===v.id} style={{background:'#24212B',border:'1px solid #302D38',color:'#D5D0DE',borderRadius:'8px',padding:'7px 14px',fontSize:'12px',fontWeight:700,cursor:gerandoCapaId===v.id?'wait':'pointer',fontFamily:'inherit',opacity:gerandoCapaId===v.id?.7:1,width:'100%'}}>{gerandoCapaId===v.id?t("Buscando capa..."):t("Gerar capa automática pelo link")}</button>
                      
                      
                    </div>
                  </div>
                  <div className="fg2" style={{marginBottom:'10px'}}>
                    <div><label className="lbl">{t("Link de destino (comercial, opcional)")}</label><input className="inp" value={v.link_destino||''} onChange={e=>editarVideo(v.id,'link_destino',e.target.value)} placeholder={t("Ex: link da mentoria, curso ou WhatsApp")}/></div>
                    {v.link_destino ? (
                      <div><label className="lbl">{t("Texto do botão de destino (CTA)")}</label><input className="inp" value={v.texto_cta||''} onChange={e=>editarVideo(v.id,'texto_cta',e.target.value)} placeholder={t("Ex: Quero participar")}/></div>
                    ) : <div/>}
                  </div>
                  </details><div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:'8px',flexWrap:'wrap'}}>
                    <button type="button" role="switch" aria-label={t("Ativo")} aria-checked={!!v.ativo} onClick={()=>editarVideo(v.id,'ativo',!v.ativo)} style={{background:v.ativo?'rgba(34,197,94,.14)':'#302D38',border:'1px solid '+(v.ativo?'rgba(34,197,94,.25)':'#302D38'),borderRadius:10,padding:'6px 14px',fontSize:12,fontWeight:700,color:v.ativo?'#22C55E':'#BDB7C6',cursor:'pointer',fontFamily:'inherit'}}>{v.ativo?t("Ativo"):t("Oculto")}</button>
                    <div style={{display:'flex',gap:'8px'}}>
                      <button type="button" onClick={()=>cancelarEdicao(v)} style={{background:'#24212B',border:'1px solid #302D38',color:'#BDB7C6',borderRadius:'8px',padding:'8px 14px',fontSize:'12px',fontWeight:600,cursor:'pointer',fontFamily:'inherit'}}>{t("Voltar")}</button>
                      <button type="button" onClick={()=>excluirVideo(v.id)} style={{background:'rgba(239,68,68,.10)',border:'1px solid rgba(239,68,68,.25)',color:'#EF4444',borderRadius:'8px',padding:'8px 14px',fontSize:'12px',fontWeight:600,cursor:'pointer',fontFamily:'inherit'}}>{t("Excluir")}</button>
                      <button type="button" onClick={()=>salvarVideo(v)} disabled={salvandoId===v.id} style={{background:G,color:'#0B0A10',border:'1px solid rgba(255,255,255,.12)',borderRadius:'8px',padding:'8px 16px',fontSize:'12px',fontWeight:700,cursor:'pointer',fontFamily:'inherit',opacity:salvandoId===v.id?.7:1}}>{salvandoId===v.id?t("Salvando..."):t("Salvar")}</button>
                    </div>
                  </div>
                </div>
              </div>
              )
            })}
          </div>
          <aside className="mp38-preview"><h2>{t('Prévia dos vídeos')}</h2><div className="mp38-phone">{videos.filter(v=>v.ativo&&v.url_video).map(v=><div key={v.id} className="mp38-preview-video"><div style={{aspectRatio:FORMATO_RATIO_PAINEL[v.formato||'16:9']||'16/9',maxWidth:v.formato==='9:16'?145:'100%',margin:'0 auto',position:'relative',background:'#25232D',borderRadius:10,overflow:'hidden'}}>{(v.thumbnail_url||thumbYoutube(v.url_video))&&<img src={v.thumbnail_url||thumbYoutube(v.url_video)} alt=""/>}<span><PlayCircle size={24}/></span></div>{v.titulo&&<p>{v.titulo}</p>}</div>)}{!videos.some(v=>v.ativo&&v.url_video)&&<p>{t('Nenhum vídeo visível.')}</p>}</div><small>{t('Prévia do conteúdo. Salve para publicar.')}</small></aside></div>
          <input ref={imgRef} type="file" accept="image/*" onChange={uploadCapaVideo} style={{display:'none'}}/>

        </div></div>
      </div>
    </div>
  )
}
