'use client'
import { otimizarImagemNova } from '@/app/lib/b135-media-upload'
import { useEffect, useState, useRef } from 'react'
import { useParams } from 'next/navigation'
import { supabase } from '../../../../lib/supabase'
import { chamarPreviewLink } from '../../../../lib/preview-link-cliente'
import Link from 'next/link'
import MP3Share,{type ShareItem} from '../../../../components/MP3Share'
import {inspectProductUrl} from '../../../../lib/mp3/commerce-url'
import {studioText} from '../../../../lib/mp3/studio-copy'
import { Share2, ArrowLeft, ArrowUp, ArrowDown, UploadCloud, Pencil, Trash2 } from 'lucide-react'
import PainelSidebar from '@/app/components/PainelSidebar'
import { podeUsarCatalogo, permiteCatalogoWhatsapp } from '../../../../lib/planos'


const TIPOS_DESTINO = ['link','whatsapp','youtube','youtube_shorts','spotify','hotmart','kiwify','shopee','shein','mercadolivre','instagram','tiktok','site','outros']


import { IDIOMAS } from '../../../../lib/i18n-global/idiomas'
import { useIdiomaGlobal } from '@/app/components/IdiomaProviderGlobal'
import { catalogo39 } from '@/app/lib/i18n-global/catalogo-39'
import { Preview39, price39 } from '../Preview39'
import '../catalogo-39.css'
import {smartText} from '../../../../components/MP3SmartImport'
import MP3Commerce from '../../../../components/MP3Commerce'
import '../../../comunidades/communities.css'
import {handoffId,handoffSuffix,handoffText,loadHandoff} from '../../../../lib/mp3/commerce-handoff'

export default function GerenciarItensDoCatalogo(){
  const {idioma}=useIdiomaGlobal()
  const [shareItem,setShareItem]=useState<ShareItem|null>(null)
  const t=catalogo39[idioma]
  const [mode,setMode]=useState<'edit'|'preview'>('edit')
  const [perfilPreview,setPerfilPreview]=useState<any>(null)
  const [busyAction,setBusyAction]=useState(false)
  const params = useParams()
  const catalogoId = String(params?.catalogoId || '')

  const [userId,setUserId]=useState('')
  const [planoTipo,setPlanoTipo]=useState('free')
  const [catalogo,setCatalogo]=useState<any>(null)
  const [itens,setItens]=useState<any[]>([])
  const [galerias,setGalerias]=useState<Record<string,any[]>>({}) // item_id -> [{id,imagem_url,ordem,is_capa}]
  const [enviandoGaleriaId,setEnviandoGaleriaId]=useState('')
  const [carregando,setCarregando]=useState(true)
  const [naoEncontrado,setNaoEncontrado]=useState(false)
  const [msg,setMsg]=useState('')
  const [salvandoId,setSalvandoId]=useState('')
  // Controla qual item esta em modo edicao - null significa que todos aparecem compactos.
  const [editandoId,setEditandoId]=useState<string|null>(null)
  const [enviandoImgId,setEnviandoImgId]=useState('')
  const [gerandoPreviaId,setGerandoPreviaId]=useState('')
  const [search,setSearch]=useState('')
  const fileRefs = useRef<Record<string,HTMLInputElement|null>>({})
  const galeriaFileRefs = useRef<Record<string,HTMLInputElement|null>>({})

  const [smartOpen,setSmartOpen]=useState(false)
  const [smartBusy,setSmartBusy]=useState(false),[smartNewRequest,setSmartNewRequest]=useState(0)
  const [handoffNote,setHandoffNote]=useState<'review'|'unavailable'|'existing'|null>(null)
  const [existingHref,setExistingHref]=useState('')
  useEffect(()=>{ setSmartOpen(false);setSmartBusy(false);setSmartNewRequest(0);if(catalogoId) load() },[catalogoId])

  async function load(sourceOverride?:string,finalizarNoCatalogo=false):Promise<void>{
    const {data:{user}}=await supabase.auth.getUser()
    if(!user){window.location.href='/login';return}
    setUserId(user.id)
    const [{data:cat},{data:perfil}]=await Promise.all([
      supabase.from('pagina_catalogos').select('*').eq('id',catalogoId).eq('user_id',user.id).maybeSingle(),
      supabase.from('perfis').select('*').eq('user_id',user.id).maybeSingle(),
    ])
    setPerfilPreview(perfil||null)
    setPlanoTipo(perfil?.plano_tipo||'free')
    if(!cat){setNaoEncontrado(true);setCarregando(false);return}
    setNaoEncontrado(false)
    setCatalogo(cat)
    const {data:its,error:itemsError}=await supabase.from('pagina_catalogo_itens').select('*').eq('catalogo_id',catalogoId).eq('user_id',user.id).order('ordem')
    setItens(its||[])
    setGalerias({})
    // Busca a galeria de TODOS os itens desse catalogo de uma vez (evita 1 consulta por item).
    // Itens sem nenhuma linha aqui continuam funcionando normalmente - so nao mostram galeria
    // extra, tratando a imagem_url de sempre como unica/capa.
    if(its&&its.length>0){
      const {data:imgs}=await supabase.from('catalogo_item_imagens').select('*').in('item_id',its.map((i:any)=>i.id)).eq('user_id',user.id).order('ordem')
      const agrupado:Record<string,any[]>={}
      ;(imgs||[]).forEach((img:any)=>{
        if(!agrupado[img.item_id])agrupado[img.item_id]=[]
        agrupado[img.item_id].push(img)
      })
      setGalerias(agrupado)
    }
    const source=sourceOverride||handoffId(window.location.hash)
    if(source&&podeUsarCatalogo(perfil?.plano_tipo||'free')){
      // Consume the one-shot hint only after authenticated catalog ownership was verified.
      window.history.replaceState(window.history.state,'',window.location.pathname+window.location.search)
      setHandoffNote(null);setExistingHref('')
      try{
        const {data:{session}}=await supabase.auth.getSession()
        const p=session?.user.id===user.id?await loadHandoff(source,session.access_token):null
        const {data:{user:current}}=await supabase.auth.getUser()
        if(!p||current?.id!==user.id)throw Error('unavailable')
        const {data:matches,error:matchError}=await supabase.from('pagina_catalogo_itens').select('id,catalogo_id').eq('user_id',user.id).eq('destino_url',p.url).limit(100)
        if(matchError)throw matchError
        const match=(matches||[]).find(m=>m.catalogo_id===catalogoId)||(matches||[])[0]
        if(match&&finalizarNoCatalogo&&match.catalogo_id===catalogoId&&p.customImage){
          const target=(its||[]).find(it=>it.id===match.id)
          if(target&&!target.ativo&&!target.imagem_url&&session?.user.id===user.id){
            const oldPhotos=await supabase.from('catalogo_item_imagens').select('id').eq('user_id',user.id).eq('item_id',target.id).limit(1)
            if(oldPhotos.error)throw Error('unavailable')
            if(!oldPhotos.data?.length){
              const res=await fetch(p.galleryCover?'/api/mp3/commerce-gallery':'/api/mp3/smart-import/image',{method:'POST',headers:{Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({op:'catalogCopy',id:p.id,catalog:catalogoId,rights:true,all:p.galleryCover===true}),cache:'no-store'})
              const media=await res.json();if(!res.ok||!media.ok||typeof media.image!=='string')throw Error('unavailable')
              const {data:{user:afterCopy}}=await supabase.auth.getUser();if(afterCopy?.id!==user.id)throw Error('unavailable')
              const update=await supabase.from('pagina_catalogo_itens').update({imagem_url:media.image}).eq('id',target.id).eq('catalogo_id',catalogoId).eq('user_id',user.id).eq('ativo',false).is('imagem_url',null).select('id').maybeSingle()
              if(update.error)throw Error('unavailable')
              if(update.data&&p.galleryCover&&Array.isArray(media.images)){
                const urls=[...new Set<string>(media.images.filter((v:unknown):v is string=>typeof v==='string'&&v.startsWith('https://')))].slice(0,8)
                if(urls.length>1){const result=await supabase.from('catalogo_item_imagens').insert(urls.map((u,j)=>({item_id:target.id,user_id:user.id,imagem_url:u,ordem:j,is_capa:j===0})));if(result.error)throw Error('unavailable')}
              }
              setEditandoId(null);setHandoffNote(null);setMsg(t.saved);await load();return
            }
          }
        }
        if(match){setHandoffNote('existing');if(match.catalogo_id===catalogoId){setEditandoId(finalizarNoCatalogo?null:match.id)}else{setExistingHref('/painel/perfil/catalogo/'+encodeURIComponent(match.catalogo_id)+handoffSuffix(source))}}
        else if(finalizarNoCatalogo){
          // The user already reviewed the unified form and explicitly saved to this catalog.
          // Only the in-page Save callback enables this path; URL handoffs still open review.
          if(itemsError||!session||session.user.id!==user.id)throw Error('unavailable')
          let image=p.image,images:string[]=[]
          if(p.customImage){
            const res=await fetch(p.galleryCover?'/api/mp3/commerce-gallery':'/api/mp3/smart-import/image',{method:'POST',headers:{Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({op:'catalogCopy',id:p.id,catalog:catalogoId,rights:true,all:p.galleryCover===true}),cache:'no-store'})
            const media=await res.json()
            if(!res.ok||!media.ok||typeof media.image!=='string')throw Error('unavailable')
            image=media.image
            if(p.galleryCover&&Array.isArray(media.images))images=[...new Set<string>(media.images.filter((u:unknown):u is string=>typeof u==='string'&&u.startsWith('https://')))].slice(0,8)
          }
          const {data:{user:afterCopy}}=await supabase.auth.getUser()
          if(afterCopy?.id!==user.id)throw Error('unavailable')
          // Recheck the exact original link after media processing; preserve existing items.
          const {data:again,error:againError}=await supabase.from('pagina_catalogo_itens').select('id,catalogo_id').eq('user_id',user.id).eq('destino_url',p.url).limit(1)
          if(againError)throw Error('unavailable')
          if(again?.length){setHandoffNote('existing');setEditandoId(null);if(again[0].catalogo_id!==catalogoId)setExistingHref('/painel/perfil/catalogo/'+encodeURIComponent(again[0].catalogo_id)+handoffSuffix(source));await load();return}
          const ordem=Math.max(-1,...(its||[]).map((item:any)=>Number(item.ordem)||0))+1
          const {data:saved,error:saveError}=await supabase.from('pagina_catalogo_itens').insert({user_id:user.id,catalogo_id:catalogoId,titulo:p.title.trim(),descricao_curta:p.body.trim()||null,descricao_completa:handoffText(idioma,'disclosure'),preco:null,preco_exibicao:p.price?'texto_personalizado':'nao_mostrar',preco_texto_personalizado:p.price||null,preco_anterior:null,selo_tipo:null,selo_texto:null,imagem_url:image||null,botao_texto:t.more,tipo_destino:'link',destino_url:p.url,whatsapp:null,mensagem_whatsapp:null,ativo:false,ordem}).select().single()
          if(saveError||!saved)throw Error('unavailable')
          if(images.length>1){
            const {error:galleryError}=await supabase.from('catalogo_item_imagens').insert(images.map((u,j)=>({item_id:saved.id,user_id:user.id,imagem_url:u,ordem:j,is_capa:j===0})))
            if(galleryError){setMsg(['Produto salvo oculto; algumas fotos não foram copiadas.','Product saved hidden; some photos were not copied.','Producto guardado oculto; algunas fotos no se copiaron.','Produit enregistré masqué ; certaines photos n’ont pas été copiées.','Produkt verborgen gespeichert; einige Fotos wurden nicht kopiert.','Prodotto salvato nascosto; alcune foto non sono state copiate.'][IDIOMAS.indexOf(idioma)]);setEditandoId(null);await load();return}
          }
          setEditandoId(null);setHandoffNote(null);setMsg(t.saved);await load();return
        }
        else{
          const novoId='novo-'+Date.now()
          setItens(prev=>[...prev,{id:novoId,user_id:user.id,catalogo_id:catalogoId,titulo:p.title,descricao_curta:p.body,descricao_completa:handoffText(idioma,'disclosure'),preco:'',preco_anterior:'',preco_exibicao:p.price?'texto_personalizado':'nao_mostrar',preco_texto_personalizado:p.price||'',selo_tipo:'',selo_texto:'',imagem_url:p.image||'',botao_texto:t.more,tipo_destino:'link',destino_url:p.url,whatsapp:'',mensagem_whatsapp:'',ativo:false,ordem:prev.length,_novo:true,_commerceHandoff:true,_commerceCustomImage:p.customImage,_commerceGalleryCover:p.galleryCover,_commerceProductId:p.id,_commerceUseGallery:true,_commerceB79:p.b79===true,_commerceOriginalUrl:p.url}])
          setEditandoId(novoId);setHandoffNote('review')
        }
      }catch{if(finalizarNoCatalogo){setMsg(['Não foi possível concluir no catálogo. O produto permanece em Meus produtos.','Could not finish in the catalog. The product remains in My products.','No se pudo finalizar en el catálogo. El producto permanece en Mis productos.','Impossible de finaliser dans le catalogue. Le produit reste dans Mes produits.','Im Katalog konnte nicht abgeschlossen werden. Das Produkt bleibt unter Meine Produkte.','Impossibile completare nel catalogo. Il prodotto rimane in I miei prodotti.'][IDIOMAS.indexOf(idioma)]);setEditandoId(null)}else setHandoffNote('unavailable')}
    }
    setCarregando(false)
  }

  async function validarSessao(){
    const {data:{user}}=await supabase.auth.getUser()
    if(!user){window.location.href='/login';return false}
    if(!podeUsarCatalogo(planoTipo)){setMsg(t.needPlan);return false}
    if(user.id!==userId){setMsg(t.session);return false}
    return true
  }

  function novoItem(raw=''){
    setSearch('')
    const novoId='novo-'+Date.now()
    setItens(prev=>[...prev,{id:novoId,user_id:userId,catalogo_id:catalogoId,titulo:'',descricao_curta:'',descricao_completa:'',preco:'',preco_anterior:'',preco_exibicao:'mostrar',preco_texto_personalizado:'',selo_tipo:'',selo_texto:'',imagem_url:'',botao_texto:t.more,tipo_destino:'link',destino_url:raw,whatsapp:'',mensagem_whatsapp:'',ativo:true,ordem:prev.length,_novo:true}])
    setEditandoId(novoId)
  }
  function mensagemPadrao(titulo:string){
    return `${t.waDefault} ${titulo||''}`
  }
  // Mesma logica de deteccao usada na API de previa (app/api/catalogo/preview-link), mas
  // rodando local/sincrono - nao precisa esperar rede so pra saber que "wa.me" e whatsapp.
  // Isso mantem o campo "Tipo de destino" preenchido corretamente por baixo dos panos, mesmo
  // que o cliente nunca veja/mexa nesse select (ele ficou escondido da tela principal).
  // Reconhece @usuario (so letras, numeros, pontos e underscore - sem espaco/barra, senao nao
  // e um handle valido) e transforma na URL completa do perfil - assim o cliente pode colar
  // so o @ que ja funciona.
  function normalizarLinkInstagram(valor:string):string{
    const v=(valor||'').trim()
    const m=v.match(/^@([a-zA-Z0-9_.]{1,30})$/)
    return m?`https://instagram.com/${m[1]}`:valor
  }
  // Reconhece um numero de telefone "cru" (sem link nenhum, so digitos/parenteses/espacos/
  // tracos) como WhatsApp - cobre o caso mais comum de uso real: o cliente so cola o proprio
  // numero, sem nenhum link "wa.me/" na frente.
  function ehNumeroWhatsappPuro(valor:string):boolean{
    const v=(valor||'').trim()
    if(!v)return false
    // So aceita como "numero puro" se o campo inteiro so tiver digitos, espacos, parenteses,
    // hifen ou "+" - qualquer outra coisa (letras, barras de link, etc) nao conta.
    if(!/^[\d\s()\-+]+$/.test(v))return false
    const digitos=v.replace(/\D/g,'')
    return digitos.length>=10&&digitos.length<=13
  }
  function detectarTipoLocal(url:string):string{
    const u=(url||'').toLowerCase()
    if(!u.trim())return 'link'
    if(u.includes('wa.me/')||u.includes('whatsapp.com'))return 'whatsapp'
    if(ehNumeroWhatsappPuro(url))return 'whatsapp'
    if(u.includes('youtube.com/shorts/'))return 'youtube_shorts'
    if(u.includes('youtube.com/watch')||u.includes('youtu.be/'))return 'youtube'
    if(u.includes('open.spotify.com')||u.includes('spotify.com'))return 'spotify'
    if(u.includes('hotmart.com'))return 'hotmart'
    if(u.includes('kiwify.com'))return 'kiwify'
    if(u.includes('shopee.com'))return 'shopee'
    if(u.includes('shein.com'))return 'shein'
    if(u.includes('mercadolivre.com')||u.includes('mercadolibre.com'))return 'mercadolivre'
    if(u.includes('instagram.com'))return 'instagram'
    if(u.includes('tiktok.com'))return 'tiktok'
    return 'site'
  }
  // Extrai o numero direto do proprio link de WhatsApp colado (wa.me/551199... ou
  // api.whatsapp.com/send?phone=551199...) - assim o cliente nao precisa preencher um campo
  // de numero separado, so cola o link que ja tem tudo junto.
  function extrairNumeroWhatsapp(url:string):string{
    // Links wa.me/message/CODIGO (WhatsApp Business) nunca tem numero de telefone extraivel -
    // e um link "curto" que aponta pra um numero configurado do lado do WhatsApp, sem
    // expor o numero na propria URL.
    if(/wa\.me\/message\//i.test(url||''))return ''
    const comLink=(url||'').match(/(?:wa\.me\/|phone=)(\d{8,15})/i)
    if(comLink)return comLink[1]
    // Sem link nenhum - o proprio campo e so o numero (ex: "11941059063", "(11) 94105-9063"
    // ou "+55 11 94105-9063") - so aceita se o campo inteiro for realmente so numero/formatacao.
    if(ehNumeroWhatsappPuro(url))return url.replace(/\D/g,'')
    return ''
  }
  function editarItem(id:string,campo:string,valor:any){
    setItens(prev=>prev.map(it=>{
      if(it.id!==id)return it
      const atualizado={...it,[campo]:valor}
      if(campo==='destino_url'&&it._commerceB79&&valor!==it._commerceOriginalUrl){atualizado._commerceCustomImage=false;atualizado._commerceGalleryCover=false;atualizado._commerceUseGallery=false}
      // Se o titulo mudou e a mensagem ainda esta "no automatico" (vazia ou igual ao padrao
      // gerado com o titulo ANTIGO), atualiza a mensagem junto. Se o usuario ja customizou a
      // mensagem manualmente (digitou algo diferente do padrao), nunca sobrescreve.
      if(campo==='titulo'){
        const mensagemAtual=(it.mensagem_whatsapp||'').trim()
        const aindaEhAutomatica=!mensagemAtual||Object.values(catalogo39).some(copy=>mensagemAtual===`${copy.waDefault} ${it.titulo||''}`.trim())
        if(aindaEhAutomatica){
          atualizado.mensagem_whatsapp=mensagemPadrao(valor)
        }
      }
      // Deteccao automatica de tipo ao editar o link - o cliente so cola o link, o sistema
      // decide por baixo dos panos se e WhatsApp, YouTube, Shopee, Instagram, etc.
      if(campo==='destino_url'&&!it._tipoManual){
        const valorNormalizado=normalizarLinkInstagram(valor)
        if(valorNormalizado!==valor)atualizado.destino_url=valorNormalizado
        const tipoDetectado=detectarTipoLocal(valorNormalizado)
        atualizado.tipo_destino=tipoDetectado
        if(tipoDetectado==='whatsapp'){
          const numero=extrairNumeroWhatsapp(valorNormalizado)
          if(numero)atualizado.whatsapp=numero
        }
      }
      return atualizado
    }))
  }
  // Usada só na Configuração avançada: quando o cliente escolhe o tipo manualmente, marca
  // o item pra detecção automática (em editarItem) parar de sobrescrever esse campo.
  function editarItem2ComTipoManual(id:string,novoTipo:string){
    setItens(prev=>prev.map(it=>it.id===id?{...it,tipo_destino:novoTipo,_tipoManual:true}:it))
  }

  async function gerarPrevia(it:any){
    if(!(await validarSessao()))return
    if(!it.destino_url?.trim()){setMsg(t.needUrl);return}
    setGerandoPreviaId(it.id)
    try{
      const dados=await chamarPreviewLink({url:it.destino_url.trim()})
      if(!dados.success){
        setMsg(t.importFail)
        // Mesmo quando a previa falha, se sobrou um nome legivel extraido da URL (fallback
        // do backend) e o titulo ainda estiver vazio, aproveita isso - nunca sobrescreve o
        // que o usuario ja tiver digitado.
        if(dados.titulo_fallback){
          setItens(prev=>prev.map(x=>x.id===it.id&&!x.titulo?.trim()?{...x,titulo:dados.titulo_fallback}:x))
        }
        setGerandoPreviaId('')
        setTimeout(()=>setMsg(''),6000)
        return
      }
      // Regra de seguranca: so preenche campos que ainda estao VAZIOS (nunca sobrescreve
      // o que o usuario ja digitou). O tipo_destino sempre atualiza - e o proposito
      // central da deteccao automatica, nao um "conteudo" que o usuario escreveu.
      const imagemJaExistia = !!it.imagem_url
      setItens(prev=>prev.map(x=>{
        if(x.id!==it.id)return x
        return {
          ...x,
          tipo_destino: dados.tipo_destino || x.tipo_destino,
          titulo: x.titulo?.trim() ? x.titulo : (dados.titulo || x.titulo),
          descricao_curta: x.descricao_curta?.trim() ? x.descricao_curta : (dados.descricao || x.descricao_curta),
          imagem_url: x.imagem_url ? x.imagem_url : (dados.imagem_url || x.imagem_url),
        }
      }))

      // Se vieram imagens extras da previa (galeria do anuncio) E o item nao tinha imagem
      // manual antes (pra nao misturar capa manual do usuario com fotos automaticas de
      // origem diferente), tenta adicionar essas extras na galeria de verdade. Precisa de
      // um ID real no banco pra isso - reaproveita o mesmo rascunho automatico ja usado
      // quando se envia a imagem principal manualmente, sem duplicar logica.
      if(!imagemJaExistia&&dados.imagem_url&&Array.isArray(dados.imagens_extras)&&dados.imagens_extras.length>0){
        let itemId=it.id
        if(itemId.startsWith('novo-')){
          const novoId=await salvarRascunhoSeNecessario(itemId,dados.imagem_url)
          if(novoId)itemId=novoId
        }
        if(!itemId.startsWith('novo-')){
          const galeriaAtual=galeriaEfetiva({id:itemId,imagem_url:dados.imagem_url})
          const jaTem=new Set(galeriaAtual.map((g:any)=>g.imagem_url))
          const extrasParaAdicionar=dados.imagens_extras.filter((u:string)=>!jaTem.has(u)).slice(0,8-galeriaAtual.length)
          if(extrasParaAdicionar.length>0){
            let ordemAtual=galeriaAtual.length>0?Math.max(...galeriaAtual.map((g:any)=>g.ordem))+1:1
            const inseridas:any[]=[]
            for(const urlExtra of extrasParaAdicionar){
              const {data:nova}=await supabase.from('catalogo_item_imagens').insert({item_id:itemId,user_id:userId,imagem_url:urlExtra,ordem:ordemAtual,is_capa:false}).select().single()
              if(nova)inseridas.push(nova)
              ordemAtual++
            }
            if(inseridas.length>0){
              setGalerias(prev=>({...prev,[itemId]:[...(prev[itemId]||[]),...inseridas]}))
            }
          }
        }
      }

      setMsg(t.importOk)
    }catch{
      setMsg(t.importFail)
    }
    setGerandoPreviaId('')
    setTimeout(()=>setMsg(''),5000)
  }

  const copyGalleryLabel=['Usar fotos de Meus produtos','Use photos from My products','Usar fotos de Mis productos','Utiliser les photos de Mes produits','Fotos aus Meine Produkte verwenden','Usa foto da I miei prodotti'][IDIOMAS.indexOf(idioma)]
  const copyGalleryConsent=['Autoriza copiar as fotos selecionadas para este catálogo?','Allow copying the selected photos to this catalog?','¿Autoriza copiar las fotos seleccionadas a este catálogo?','Autoriser la copie des photos sélectionnées dans ce catalogue ?','Ausgewählte Fotos in diesen Katalog kopieren?','Autorizzi la copia delle foto selezionate nel catalogo?'][IDIOMAS.indexOf(idioma)]
  async function copyCommerceImage(it:any){
    if(!(await validarSessao())||!window.confirm(it._commerceGalleryCover?copyGalleryConsent:smartText(idioma,'copyConsent')))return
    try{const {data:{session}}=await supabase.auth.getSession();if(!session||session.user.id!==userId)throw Error();const res=await fetch(it._commerceGalleryCover?'/api/mp3/commerce-gallery':'/api/mp3/smart-import/image',{method:'POST',headers:{Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({op:'catalogCopy',id:it._commerceProductId,catalog:catalogoId,rights:true,all:it._commerceGalleryCover===true}),cache:'no-store'});const d=await res.json();if(!res.ok||!d.ok||typeof d.image!=='string')throw Error();const {data:{user}}=await supabase.auth.getUser();if(user?.id!==userId)throw Error();editarItem(it.id,'imagem_url',d.image);const itemId=it._novo?await salvarRascunhoSeNecessario(it.id,d.image):it.id;if(!itemId)throw Error();if(it._commerceGalleryCover&&Array.isArray(d.images)&&d.images.length>1){const {data:old,error}=await supabase.from('catalogo_item_imagens').select('*').eq('user_id',userId).eq('item_id',itemId);if(error)throw Error();if(!old?.length){const rows=d.images.slice(0,8).map((u:string,j:number)=>({item_id:itemId,user_id:userId,imagem_url:u,ordem:j,is_capa:j===0}));const {data:added,error:ie}=await supabase.from('catalogo_item_imagens').insert(rows).select();if(ie)throw Error();setGalerias(prev=>({...prev,[itemId]:added||[]}))}}}catch{setMsg(t.error)}
  }
  async function uploadImagem(id:string,e:React.ChangeEvent<HTMLInputElement>){
    const file=e.target.files?.[0];if(!file)return
    if(!(await validarSessao()))return
    const allowedTypes=['image/jpeg','image/jpg','image/png','image/webp']
    if(!allowedTypes.includes(file.type)){setMsg(t.invalidImage);return}
    if(file.size>5*1024*1024){setMsg(t.sizeImage);return}
    setEnviandoImgId(id)
    const arquivo = await otimizarImagemNova(file, 'catalogo')
    const ext=arquivo.name.split('.').pop()?.toLowerCase()||'jpg'
    const path=`catalogo/${userId}-${Date.now()}.${ext}`
    const {error:uploadError}=await supabase.storage.from('fotos').upload(path,arquivo,{upsert:true,contentType:arquivo.type,cacheControl:'3600'})
    if(uploadError){setMsg(t.error);setEnviandoImgId('');return}
    const {data}=supabase.storage.from('fotos').getPublicUrl(path)
    editarItem(id,'imagem_url',data.publicUrl)
    // Se o item ainda nao existe no banco (ID temporario "novo-..."), salva um RASCUNHO
    // minimo automaticamente assim que a imagem principal for definida - isso da um ID
    // real ao item, desbloqueando a galeria imediatamente, sem exigir titulo/destino
    // preenchidos ainda (a validacao completa continua acontecendo normalmente no
    // "Salvar item" de sempre, que so faz UPDATE a partir daqui).
    if(id.startsWith('novo-')){
      await salvarRascunhoSeNecessario(id,data.publicUrl)
    }
    setEnviandoImgId('')
    if(fileRefs.current[id])fileRefs.current[id]!.value=''
  }

  // Insere um rascunho minimo no banco (sem validar titulo/destino, que sao exigidos so no
  // "Salvar item" de verdade) - existe so pra dar um ID real ao item e desbloquear a
  // galeria de imagens (que depende de item_id como chave estrangeira real).
  async function salvarRascunhoSeNecessario(idTemporario:string,imagemUrl:string):Promise<string|null>{
    const itemAtual=itens.find(x=>x.id===idTemporario)
    if(!itemAtual||!itemAtual._novo)return null
    // Mesma conversao de preco/selo ja usada em salvarItem, pra nao perder nada que o
    // usuario ja tenha preenchido antes de enviar a imagem principal.
    if(itemAtual._commerceHandoff){const {data:matches,error}=await supabase.from('pagina_catalogo_itens').select('id').eq('user_id',userId).eq('destino_url',itemAtual.destino_url).limit(1);if(error||matches?.length){setMsg(error?t.error:handoffText(idioma,'existing'));return null}}
    const payload={
      user_id:userId,catalogo_id:catalogoId,
      titulo:itemAtual.titulo?.trim()||'',
      descricao_curta:itemAtual.descricao_curta?.trim()||null,
      descricao_completa:itemAtual.descricao_completa?.trim()||null,
      preco: itemAtual.preco!==''&&itemAtual.preco!==null&&itemAtual.preco!==undefined ? parseFloat(String(itemAtual.preco).replace(',','.'))||null : null,
      preco_exibicao: itemAtual.preco_exibicao||'mostrar',
      preco_texto_personalizado: itemAtual.preco_exibicao==='texto_personalizado' ? (itemAtual.preco_texto_personalizado?.trim()||null) : null,
      preco_anterior: itemAtual.preco_exibicao==='mostrar'&&itemAtual.preco_anterior!==''&&itemAtual.preco_anterior!==null&&itemAtual.preco_anterior!==undefined ? parseFloat(String(itemAtual.preco_anterior).replace(',','.'))||null : null,
      selo_tipo: itemAtual.selo_tipo||null,
      selo_texto: itemAtual.selo_tipo==='outros' ? (itemAtual.selo_texto?.trim().slice(0,20)||null) : null,
      imagem_url:imagemUrl,
      botao_texto:itemAtual.botao_texto?.trim()||t.more,
      tipo_destino:itemAtual.tipo_destino||'link',
      destino_url:itemAtual.destino_url?.trim()||null,
      whatsapp:itemAtual.tipo_destino==='whatsapp'?(itemAtual.whatsapp?.trim()||null):null,
      mensagem_whatsapp:itemAtual.tipo_destino==='whatsapp'?(itemAtual.mensagem_whatsapp?.trim()||null):null,
      ativo:false, // rascunho comeca inativo - so fica visivel na pagina publica apos "Salvar item" de verdade
      ordem:itemAtual.ordem||0,
    }
    const {data,error}=await supabase.from('pagina_catalogo_itens').insert(payload).select().single()
    if(error){setMsg(t.error);return null}
    // Substitui o ID temporario pelo real, preservando tudo que ja estava preenchido
    // localmente (titulo/preco/selo que o usuario ja tenha digitado antes da imagem).
    // _novo precisa virar false aqui: o item ja existe de verdade no banco agora, entao o
    // proximo "Salvar item" precisa fazer UPDATE, nunca outro INSERT (senao duplicaria).
    // O rascunho e um retrato ANTIGO do item (montado com o estado de quando a funcao foi chamada), entao o que esta NA TELA e sempre
    // mais novo: a tela vence em todos os campos e do banco entra so o ID real (e created_at). O rascunho nasce com ativo=false
    // (invisivel na pagina publica ate o "Salvar"), mas isso NAO pode virar a escolha da pessoa. Antes o "...data" vencia: deixava o
    // item "Oculto" sozinho (e o "Salvar" gravava false) e apagava o titulo/descricao que a previa do link tinha acabado de preencher.
    setItens(prev=>prev.map(x=>x.id===idTemporario?{...data,...x,id:data.id,_novo:false}:x))
    // O item trocou de ID (temporario -> real do banco) - se ainda estava em edicao pelo ID
    // antigo, acompanha a troca. Sem isso, editandoId fica "orfao" apontando pro ID que nao
    // existe mais, e o card parece fechar sozinho mesmo sem o usuario clicar em Salvar/Voltar.
    setEditandoId(atual=>atual===idTemporario?(data.id as string):atual)
    return data.id as string
  }

  // Galeria efetiva de um item: se ja tem linhas reais em catalogo_item_imagens, usa elas.
  // Senao, "sintetiza" uma entrada unica a partir da imagem_url de sempre (item antigo, nunca
  // editado na galeria nova) - assim a tela sempre tem algo consistente pra mostrar, sem
  // precisar de nenhuma migracao de dados.
  function galeriaEfetiva(item:any):any[]{
    const real=galerias[item.id]
    if(real&&real.length>0)return real
    if(item.imagem_url)return [{id:'legado',imagem_url:item.imagem_url,ordem:0,is_capa:true,_legado:true}]
    return []
  }

  async function adicionarImagemGaleria(item:any,e:React.ChangeEvent<HTMLInputElement>){
    const file=e.target.files?.[0];if(!file)return
    if(!(await validarSessao()))return
    if(item.id.startsWith('novo-')){setMsg(t.needImage);return}
    const galeriaAtual=galeriaEfetiva(item)
    if(galeriaAtual.length>=8){setMsg(t.maxImages);return}
    const allowedTypes=['image/jpeg','image/jpg','image/png','image/webp']
    if(!allowedTypes.includes(file.type)){setMsg(t.invalidImage);return}
    if(file.size>5*1024*1024){setMsg(t.sizeImage);return}
    setEnviandoGaleriaId(item.id)
    const arquivo = await otimizarImagemNova(file, 'catalogo')
    const ext=arquivo.name.split('.').pop()?.toLowerCase()||'jpg'
    const path=`catalogo/${userId}-${Date.now()}.${ext}`
    const {error:uploadError}=await supabase.storage.from('fotos').upload(path,arquivo,{upsert:true,contentType:arquivo.type,cacheControl:'3600'})
    if(uploadError){setMsg(t.error);setEnviandoGaleriaId('');return}
    const {data:pub}=supabase.storage.from('fotos').getPublicUrl(path)

    // Se a galeria ainda era "legado" (so a imagem_url antiga, sem linha real na tabela nova),
    // materializa ela como a primeira linha real antes de inserir a nova - assim o item passa
    // a ter uma galeria de verdade, sem perder a capa que ja existia.
    const eraLegado=galeriaAtual.length===1&&galeriaAtual[0]._legado
    if(eraLegado){
      const {data:capaReal,error:erroCapa}=await supabase.from('catalogo_item_imagens').insert({
        item_id:item.id,user_id:userId,imagem_url:galeriaAtual[0].imagem_url,ordem:0,is_capa:true,
      }).select().single()
      if(erroCapa){setMsg(t.error);setEnviandoGaleriaId('');return}
      const {data:novaImg,error:erroNova}=await supabase.from('catalogo_item_imagens').insert({
        item_id:item.id,user_id:userId,imagem_url:pub.publicUrl,ordem:1,is_capa:false,
      }).select().single()
      if(erroNova){setMsg(t.error);setEnviandoGaleriaId('');return}
      setGalerias(prev=>({...prev,[item.id]:[capaReal,novaImg]}))
    } else {
      const proximaOrdem=galeriaAtual.length>0?Math.max(...galeriaAtual.map(g=>g.ordem))+1:0
      const {data:novaImg,error:erroNova}=await supabase.from('catalogo_item_imagens').insert({
        item_id:item.id,user_id:userId,imagem_url:pub.publicUrl,ordem:proximaOrdem,is_capa:galeriaAtual.length===0,
      }).select().single()
      if(erroNova){setMsg(t.error);setEnviandoGaleriaId('');return}
      setGalerias(prev=>({...prev,[item.id]:[...(prev[item.id]||[]),novaImg]}))
      // Se essa foi a primeira imagem real (item nunca teve nenhuma), ela vira a capa tambem
      // no campo antigo, pra manter tudo sincronizado.
      if(galeriaAtual.length===0){
        await supabase.from('pagina_catalogo_itens').update({imagem_url:pub.publicUrl}).eq('id',item.id).eq('user_id',userId)
        editarItem(item.id,'imagem_url',pub.publicUrl)
      }
    }
    setEnviandoGaleriaId('')
    if(galeriaFileRefs.current[item.id])galeriaFileRefs.current[item.id]!.value=''
  }

  async function removerImagemGaleria(item:any,imagem:any){
    if(!(await validarSessao()))return
    if(imagem._legado){
      // Remover a unica imagem "legado" e so limpar o campo mesmo, sem tabela nova envolvida.
      await supabase.from('pagina_catalogo_itens').update({imagem_url:null}).eq('id',item.id).eq('user_id',userId)
      editarItem(item.id,'imagem_url','')
      return
    }
    const {error}=await supabase.from('catalogo_item_imagens').delete().eq('id',imagem.id).eq('user_id',userId)
    if(error){setMsg(t.error);return}
    const restantes=(galerias[item.id]||[]).filter(g=>g.id!==imagem.id)
    // Se a imagem removida era a capa e ainda sobrou pelo menos 1 imagem, promove a primeira
    // restante como nova capa - o item nunca fica sem capa se tiver alguma imagem disponivel.
    if(imagem.is_capa&&restantes.length>0){
      const novaCapa=restantes[0]
      await supabase.from('catalogo_item_imagens').update({is_capa:true}).eq('id',novaCapa.id).eq('user_id',userId)
      await supabase.from('pagina_catalogo_itens').update({imagem_url:novaCapa.imagem_url}).eq('id',item.id).eq('user_id',userId)
      editarItem(item.id,'imagem_url',novaCapa.imagem_url)
      setGalerias(prev=>({...prev,[item.id]:restantes.map(g=>g.id===novaCapa.id?{...g,is_capa:true}:g)}))
    } else if(imagem.is_capa){
      await supabase.from('pagina_catalogo_itens').update({imagem_url:null}).eq('id',item.id).eq('user_id',userId)
      editarItem(item.id,'imagem_url','')
      setGalerias(prev=>({...prev,[item.id]:restantes}))
    } else {
      setGalerias(prev=>({...prev,[item.id]:restantes}))
    }
  }

  async function definirComoCapa(item:any,imagem:any){
    if(!(await validarSessao()))return
    if(imagem._legado||imagem.is_capa)return // ja e a capa, nada a fazer
    const atual=galerias[item.id]||[]
    await Promise.all([
      supabase.from('catalogo_item_imagens').update({is_capa:false}).eq('item_id',item.id).eq('user_id',userId),
      supabase.from('catalogo_item_imagens').update({is_capa:true}).eq('id',imagem.id).eq('user_id',userId),
    ])
    await supabase.from('pagina_catalogo_itens').update({imagem_url:imagem.imagem_url}).eq('id',item.id).eq('user_id',userId)
    editarItem(item.id,'imagem_url',imagem.imagem_url)
    setGalerias(prev=>({...prev,[item.id]:atual.map(g=>({...g,is_capa:g.id===imagem.id}))}))
  }

  async function moverImagemGaleria(item:any,imagem:any,direcao:'up'|'down'){
    if(!(await validarSessao()))return
    const lista=[...(galerias[item.id]||[])].sort((a,b)=>a.ordem-b.ordem)
    const idx=lista.findIndex(g=>g.id===imagem.id)
    const novoIdx=direcao==='up'?idx-1:idx+1
    if(novoIdx<0||novoIdx>=lista.length)return
    const a=lista[idx],b=lista[novoIdx]
    ;[a.ordem,b.ordem]=[b.ordem,a.ordem]
    setGalerias(prev=>({...prev,[item.id]:lista}))
    await Promise.all([
      supabase.from('catalogo_item_imagens').update({ordem:a.ordem}).eq('id',a.id).eq('user_id',userId),
      supabase.from('catalogo_item_imagens').update({ordem:b.ordem}).eq('id',b.id).eq('user_id',userId),
    ])
  }

  async function salvarItem(it:any){
    if(!(await validarSessao()))return
    if(!it.titulo?.trim()){setMsg(t.needTitle);return}
    if(it.tipo_destino==='whatsapp'&&!permiteCatalogoWhatsapp(planoTipo)){setMsg(t.waPlan);return}
    if(it.tipo_destino==='whatsapp'&&!it.whatsapp?.trim()){setMsg(t.needWa);return}
    if(it.tipo_destino!=='whatsapp'&&!it.destino_url?.trim()){setMsg(t.needUrl);return}
    if(it._novo&&it._commerceHandoff){const {data:matches,error}=await supabase.from('pagina_catalogo_itens').select('id').eq('user_id',userId).eq('destino_url',it.destino_url).limit(1);if(error||matches?.length){setMsg(error?t.error:handoffText(idioma,'existing'));return}}
    setSalvandoId(it.id)
    let reuseImages:string[]=[];let reuseCover:string|null=null
    if(it._novo&&it._commerceB79&&it._commerceGalleryCover&&it._commerceUseGallery!==false&&!it.imagem_url&&it.destino_url===it._commerceOriginalUrl){
      try{const {data:{session}}=await supabase.auth.getSession();if(!session||session.user.id!==userId)throw Error();
        const r=await fetch('/api/mp3/commerce-gallery',{method:'POST',headers:{Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({op:'catalogCopy',id:it._commerceProductId,catalog:catalogoId,rights:true,all:true}),cache:'no-store'});const d=await r.json();
        if(!r.ok||d.ok!==true||typeof d.image!=='string'||!Array.isArray(d.images))throw Error();
        const {data:{user:current}}=await supabase.auth.getUser();if(current?.id!==userId)throw Error();
        reuseCover=d.image;reuseImages=[...new Set<string>(d.images.filter((u:unknown):u is string=>typeof u==='string'&&u.startsWith('https://')))].slice(0,8)
      }catch{setMsg(t.error);setSalvandoId('');return}
    }
    const payload={
      user_id:userId,
      catalogo_id:catalogoId,
      titulo:it.titulo.trim(),
      descricao_curta:it.descricao_curta?.trim()||null,
      descricao_completa:it.descricao_completa?.trim()||null,
      preco: it.preco!==''&&it.preco!==null&&it.preco!==undefined ? parseFloat(String(it.preco).replace(',','.'))||null : null,
      preco_exibicao: it.preco_exibicao||'mostrar',
      preco_texto_personalizado: it.preco_exibicao==='texto_personalizado' ? (it.preco_texto_personalizado?.trim()||null) : null,
      preco_anterior: it.preco_exibicao==='mostrar'&&it.preco_anterior!==''&&it.preco_anterior!==null&&it.preco_anterior!==undefined ? parseFloat(String(it.preco_anterior).replace(',','.'))||null : null,
      selo_tipo: it.selo_tipo||null,
      selo_texto: it.selo_tipo==='outros' ? (it.selo_texto?.trim().slice(0,20)||null) : null,
      imagem_url:reuseCover||it.imagem_url||null,
      botao_texto:it.botao_texto?.trim()||t.more,
      tipo_destino:it.tipo_destino||'link',
      destino_url:it.destino_url?.trim()||null,
      whatsapp:it.tipo_destino==='whatsapp'?(it.whatsapp?.trim()||null):null,
      mensagem_whatsapp:it.tipo_destino==='whatsapp'?(it.mensagem_whatsapp?.trim()||null):null,
      ativo:!!it.ativo,
      ordem:it.ordem||0,
    }
    if(it._novo){
      const {data,error}=await supabase.from('pagina_catalogo_itens').insert(reuseCover?{...payload,ativo:false}:payload).select().single()
      if(error||!data){setMsg(t.error)}
      else if(reuseCover){
        let complete=true;
        if(reuseImages.length>1){const {error:galleryError}=await supabase.from('catalogo_item_imagens').insert(reuseImages.map((u,j)=>({item_id:data.id,user_id:userId,imagem_url:u,ordem:j,is_capa:j===0})));complete=!galleryError}
        if(complete&&payload.ativo){const {error:activationError}=await supabase.from('pagina_catalogo_itens').update({ativo:true}).eq('id',data.id).eq('user_id',userId).eq('catalogo_id',catalogoId);complete=!activationError}
        setEditandoId(null);setHandoffNote(null);await load();setMsg(complete?t.saved:t.error)
      }else{setItens(prev=>prev.map(x=>x.id===it.id?data:x));setMsg(t.saved);setEditandoId(null)}
    } else {
      const {error}=await supabase.from('pagina_catalogo_itens').update(payload).eq('id',it.id).eq('user_id',userId)
      if(error){setMsg(t.error)}
      else{setMsg(t.saved);setEditandoId(null)}
    }
    setSalvandoId('')
    setTimeout(()=>setMsg(''),3000)
  }

  // Botao Ativo/Oculto do CARTAO FECHADO. Antes ele so mudava o estado da tela (editarItem): o item PARECIA ativo, mas o banco
  // continuava com ativo=false e a mudanca sumia ao recarregar ou ao clicar em "Voltar" em qualquer item (load()).
  // Agora grava na hora, SO a coluna "ativo", no mesmo padrao do botao Ativo/Oculto do catalogo (tela de lista): a tela so muda
  // depois que o banco confirma. Item que ainda nao existe no banco ("novo-...") continua local e e gravado pelo "Salvar".
  async function alternarAtivoItem(it:any){
    if(it._novo){editarItem(it.id,'ativo',!it.ativo);return}
    if(!(await validarSessao()))return
    const novoValor=!it.ativo
    // Ativar publica o item na pagina: exige o mesmo minimo do "Salvar" (titulo e destino), para um rascunho incompleto nao ir ao ar.
    if(novoValor){
      if(it.tipo_destino==='whatsapp'&&!permiteCatalogoWhatsapp(planoTipo)){setMsg(t.waPlan);return}
      const faltando=!it.titulo?.trim()?'um título':(it.tipo_destino==='whatsapp'?(!it.whatsapp?.trim()?'o número de WhatsApp':''):(!it.destino_url?.trim()?'o link de destino':''))
      if(faltando){setMsg(t.invalidActive);setTimeout(()=>setMsg(''),4000);return}
    }
    const {error}=await supabase.from('pagina_catalogo_itens').update({ativo:novoValor}).eq('id',it.id).eq('user_id',userId)
    if(error){setMsg(t.error);setTimeout(()=>setMsg(''),4000);return}
    setItens(prev=>prev.map(x=>x.id===it.id?{...x,ativo:novoValor}:x))
    setMsg(novoValor?t.activeOk:t.hiddenOk)
    setTimeout(()=>setMsg(''),3000)
  }

  // Fecha a edicao sem salvar - item novo (nunca persistido) e removido; item existente
  // recarrega do banco pra descartar qualquer alteracao nao confirmada.
  function cancelarEdicao(it:any){
    if(it._novo){
      setItens(prev=>prev.filter(x=>x.id!==it.id))
    } else {
      setCarregando(true)
      void load()
    }
    setEditandoId(null)
  }

  async function excluirItem(id:string){
    if(!(await validarSessao()))return
    if(!window.confirm(t.confirmItem))return
    if(!id.startsWith('novo-')){
      const {error}=await supabase.from('pagina_catalogo_itens').delete().eq('id',id).eq('user_id',userId)
      if(error){setMsg(t.error);return}
    }
    setItens(prev=>prev.filter(it=>it.id!==id))
    if(editandoId===id)setEditandoId(null)
  }

  async function mover(id:string,direcao:'up'|'down'){
    if(!(await validarSessao()))return
    const idx=itens.findIndex(it=>it.id===id)
    if(idx<0)return
    const novoIdx=direcao==='up'?idx-1:idx+1
    if(novoIdx<0||novoIdx>=itens.length)return
    const copia=[...itens]
    ;[copia[idx],copia[novoIdx]]=[copia[novoIdx],copia[idx]]
    const comOrdem=copia.map((item,i)=>({...item,ordem:i}))
    setItens(comOrdem)
    for(const item of comOrdem){
      if(!item.id.startsWith('novo-')){
        await supabase.from('pagina_catalogo_itens').update({ordem:item.ordem}).eq('id',item.id).eq('user_id',userId)
      }
    }
  }


  async function runAction(action:()=>Promise<void>){if(busyAction)return;setBusyAction(true);try{await action()}catch{setMsg(t.error)}finally{setBusyAction(false);setSalvandoId('');setEnviandoImgId('');setEnviandoGaleriaId('');setGerandoPreviaId('')}}
  if(carregando)return <div className="mp39" role="status">{t.loading}</div>
  const busy=busyAction||!!(salvandoId||enviandoImgId||enviandoGaleriaId||gerandoPreviaId)
  const tipos:Record<string,string>={link:t.direct,whatsapp:'WhatsApp',youtube:'YouTube',youtube_shorts:'YouTube Shorts',spotify:'Spotify',hotmart:'Hotmart',kiwify:'Kiwify',shopee:'Shopee',shein:'Shein',mercadolivre:'Mercado Livre',instagram:'Instagram',tiktok:'TikTok',site:t.website,outros:t.other}
  const badges=[['',t.noBadge],['oferta',t.offer],['novo',t.new],['destaque',t.highlight],['promocao',t.promo],['patrocinado',t.sponsored],['lancamento',t.launch],['outros',t.custom]]
  const visible=itens.filter(it=>it.id===editandoId||!search.trim()||String(it.titulo||'').toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))
  return <div style={{display:'flex',minHeight:'100vh',width:'100%'}}><PainelSidebar tituloMobile={t.page}/><div className="psb-main"><main className="mp39"><div className="mp39-body">
    <Link className="mp39-back" href="/painel/perfil/catalogo"><ArrowLeft size={15}/>{t.page}</Link>
    {!podeUsarCatalogo(planoTipo)?<div className="mp39-card mp39-stack"><h2>{t.needPlan}</h2><Link className="mp39-btn mp39-primary" href="/painel/plano">{t.upgrade}</Link></div>:naoEncontrado?<div className="mp39-card">{t.notFound}</div>:<>
    <header className="mp39-header"><div className="mp39-grow"><h1>{catalogo?.titulo||t.page}</h1>{catalogo?.subtitulo&&<small>{catalogo.subtitulo}</small>}</div><div className="mp39-row">{perfilPreview?.slug&&<a className="mp39-btn" href={'/'+encodeURIComponent(perfilPreview.slug)} target="_blank" rel="noopener noreferrer">{t.viewPage} ↗</a>}<button className="mp39-primary" disabled={busy||smartBusy||!!editandoId} onClick={()=>{if(smartOpen)setSmartNewRequest(n=>n+1);else setSmartOpen(true)}}>+ {t.newItem}</button></div></header>
    {smartOpen&&<div className="mp3-communities" style={{minHeight:0,maxWidth:'none',padding:0,background:'transparent'}}><MP3Commerce key={catalogoId} catalogImportId={catalogoId} catalogNewRequest={smartNewRequest} onCatalogBusyChange={setSmartBusy} onCatalogSaved={async id=>{setBusyAction(true);setSmartOpen(false);setSearch('');try{await load(id,true)}catch{setMsg(t.error)}finally{setBusyAction(false)}}} onCatalogManual={raw=>{setSmartOpen(false);novoItem(raw||'')}} onCatalogCancel={()=>setSmartOpen(false)}/></div>}
    {msg&&<div className="mp39-msg" role="status">{msg}</div>}
    {handoffNote&&<div className="mp39-card mp39-stack" role="status"><strong>{handoffText(idioma,handoffNote)}</strong>{existingHref&&<a className="mp39-btn" href={existingHref}>{handoffText(idioma,'openExisting')} ›</a>}<Link href="/painel/produtos">{handoffText(idioma,'back')}</Link></div>}

    <div className="mp39-tabs"><button aria-pressed={mode==='edit'} onClick={()=>setMode('edit')}>{t.editMode}</button><button aria-pressed={mode==='preview'} onClick={()=>setMode('preview')}>{t.viewMode}</button></div>
    {shareItem&&<MP3Share product={shareItem} idioma={idioma} onClose={()=>setShareItem(null)}/>}
    <div className="mp39-grid" data-mode={mode}><div className="mp39-stack">
    {itens.length>0&&<input type="search" aria-label={t.search} placeholder={t.search} value={search} onChange={e=>setSearch(e.target.value)}/>}
    {!visible.length&&<div className="mp39-card">{itens.length?t.noResults:t.emptyItems}</div>}
    {visible.map(it=>{const i=itens.findIndex(x=>x.id===it.id), gallery=galeriaEfetiva(it), disabled=busy||!!editandoId, price=price39(it)
    if(editandoId!==it.id)return <div className="mp39-card mp39-cardhead" key={it.id}><div className="mp39-row mp39-grow mp39-product"><div className="mp39-thumb">{it.imagem_url&&<img src={it.imagem_url} alt=""/>}</div><div className="mp39-grow"><strong>{it.titulo||t.untitled}</strong>{price&&<div><small>{price}</small></div>}</div></div><div className="mp39-controls"><div className="mp39-arrows"><button disabled={disabled||i===0} aria-label={t.up} onClick={()=>runAction(()=>mover(it.id,'up'))}><ArrowUp size={14}/></button><button disabled={disabled||i===itens.length-1} aria-label={t.down} onClick={()=>runAction(()=>mover(it.id,'down'))}><ArrowDown size={14}/></button></div><button className="mp39-switch" role="switch" aria-checked={!!it.ativo} aria-label={it.ativo?t.active:t.hidden} disabled={disabled} onClick={()=>runAction(()=>alternarAtivoItem(it))}><span/></button>{it.ativo&&!it._novo&&inspectProductUrl(it.destino_url)&&<button className="mp39-icon" disabled={disabled} aria-label={studioText(idioma,'share')} title={studioText(idioma,'share')} onClick={()=>setShareItem({title:it.titulo||t.untitled,original_url:it.destino_url,price:price||null})}><Share2 size={16}/></button>}<button className="mp39-icon" disabled={disabled} aria-label={t.edit} title={t.edit} onClick={()=>setEditandoId(it.id)}><Pencil size={16}/></button><button className="mp39-icon" disabled={disabled} aria-label={t.delete} title={t.delete} onClick={()=>runAction(()=>excluirItem(it.id))}><Trash2 size={16}/></button></div></div>
    return <div className="mp39-card mp39-stack" key={it.id}><div className="mp39-row"><h2 className="mp39-grow">{it._novo?t.newItem:t.edit}</h2><button className="mp39-icon" disabled={busy} aria-label={t.close} onClick={()=>cancelarEdicao(it)}>×</button></div>
    <fieldset disabled={busy} className="mp39-stack"><div><label>{t.image}</label>{it.imagem_url&&<img className="mp39-image" src={it.imagem_url} alt=""/>}<button type="button" onClick={()=>fileRefs.current[it.id]?.click()}><UploadCloud size={15}/>{enviandoImgId===it.id?t.uploading:it.imagem_url?t.replace:t.upload}</button><input ref={el=>{fileRefs.current[it.id]=el}} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e=>void runAction(()=>uploadImagem(it.id,e))}/>{it._commerceB79&&it._commerceGalleryCover&&it._novo&&!it.imagem_url&&it.destino_url===it._commerceOriginalUrl?<label className="mp3-check"><input type="checkbox" checked={it._commerceUseGallery!==false} onChange={e=>editarItem(it.id,'_commerceUseGallery',e.target.checked)}/>{copyGalleryConsent}</label>:it._commerceCustomImage&&<button type="button" onClick={()=>runAction(()=>copyCommerceImage(it))}>{it._commerceGalleryCover?copyGalleryLabel:smartText(idioma,'copyImage')}</button>}<div><small>{t.imageHint}</small></div></div>
    <div><label htmlFor={'title-'+it.id}>{t.productName}</label><input id={'title-'+it.id} value={it.titulo||''} onChange={e=>editarItem(it.id,'titulo',e.target.value)}/></div>
    <div><label htmlFor={'dest-'+it.id}>{t.destination}</label><input id={'dest-'+it.id} value={it.destino_url||''} onChange={e=>editarItem(it.id,'destino_url',e.target.value)} placeholder="https://…"/><small>{t.linkHint}</small><div className="mp39-row" style={{marginTop:8}}><button type="button" onClick={()=>runAction(()=>gerarPrevia(it))}>{gerandoPreviaId===it.id?t.fetching:t.import}</button><small>{tipos[it.tipo_destino]||t.direct}</small></div></div>
    {it.tipo_destino==='whatsapp'&&!permiteCatalogoWhatsapp(planoTipo)&&<small>{t.waPlan}</small>}
    <div className="mp39-fields"><div><label>{t.priceMode}</label><select aria-label={t.priceMode} value={it.preco_exibicao||'mostrar'} onChange={e=>editarItem(it.id,'preco_exibicao',e.target.value)}><option value="mostrar">{t.showPrice}</option><option value="texto_personalizado">{t.custom}</option><option value="nao_mostrar">{t.noPrice}</option></select></div>{(it.preco_exibicao||'mostrar')==='mostrar'&&<div><label>{t.optionalPrice}</label><input aria-label={t.optionalPrice} inputMode="decimal" value={it.preco??''} onChange={e=>editarItem(it.id,'preco',e.target.value)}/></div>}{it.preco_exibicao==='texto_personalizado'&&<div><label>{t.custom}</label><input aria-label={t.custom} value={it.preco_texto_personalizado||''} onChange={e=>editarItem(it.id,'preco_texto_personalizado',e.target.value)}/></div>}</div>
    <details><summary>{t.optional}</summary><div className="mp39-stack"><div><label>{t.shortDesc}</label><textarea aria-label={t.shortDesc} value={it.descricao_curta||''} onChange={e=>editarItem(it.id,'descricao_curta',e.target.value)} rows={2}/></div><div><label>{t.longDesc}</label><textarea aria-label={t.longDesc} value={it.descricao_completa||''} onChange={e=>editarItem(it.id,'descricao_completa',e.target.value)} rows={3}/></div>{(it.preco_exibicao||'mostrar')==='mostrar'&&<div><label>{t.previous}</label><input aria-label={t.previous} inputMode="decimal" value={it.preco_anterior??''} onChange={e=>editarItem(it.id,'preco_anterior',e.target.value)}/></div>}<div><label>{t.badge}</label><select aria-label={t.badge} value={it.selo_tipo||''} onChange={e=>editarItem(it.id,'selo_tipo',e.target.value)}>{badges.map(([v,l])=><option value={v} key={v}>{l}</option>)}</select></div>{it.selo_tipo==='outros'&&<input aria-label={t.custom} maxLength={20} value={it.selo_texto||''} onChange={e=>editarItem(it.id,'selo_texto',e.target.value)}/>}<div><label>{t.button}</label><input aria-label={t.button} value={it.botao_texto||''} onChange={e=>editarItem(it.id,'botao_texto',e.target.value)}/></div><div><label>{t.manualType}</label><select aria-label={t.manualType} value={it.tipo_destino||'link'} onChange={e=>editarItem2ComTipoManual(it.id,e.target.value)}>{TIPOS_DESTINO.filter(v=>v!=='whatsapp'||permiteCatalogoWhatsapp(planoTipo)||it.tipo_destino==='whatsapp').map(v=><option value={v} key={v}>{tipos[v]}</option>)}</select></div>{it.tipo_destino==='whatsapp'&&<><div><label>{t.waNumber}</label><input aria-label={t.waNumber} value={it.whatsapp||''} onChange={e=>editarItem(it.id,'whatsapp',e.target.value)}/></div><div><label>{t.waMessage}</label><textarea aria-label={t.waMessage} value={it.mensagem_whatsapp||''} onChange={e=>editarItem(it.id,'mensagem_whatsapp',e.target.value)} placeholder={mensagemPadrao(it.titulo)} rows={2}/><small>{t.waHint}</small></div></>}</div></details>
    <details><summary>{t.gallery} · {gallery.length}/8</summary><div className="mp39-stack"><small>{t.galleryNote}</small>{it._novo?<small>{t.needImage}</small>:<><div className="mp39-gallery">{[...gallery].sort((a,b)=>a.ordem-b.ordem).map((img,j)=><div key={img.id}><img src={img.imagem_url} alt=""/>{img.is_capa?<small>{t.cover}</small>:<button onClick={()=>runAction(()=>definirComoCapa(it,img))}>{t.setCover}</button>}<div className="mp39-row" style={{flexWrap:'nowrap',gap:4}}><button disabled={j===0||img._legado} aria-label={t.up} onClick={()=>runAction(()=>moverImagemGaleria(it,img,'up'))}>←</button><button disabled={j===gallery.length-1||img._legado} aria-label={t.down} onClick={()=>runAction(()=>moverImagemGaleria(it,img,'down'))}>→</button></div><button onClick={()=>{if(window.confirm(t.removeImage))void runAction(()=>removerImagemGaleria(it,img))}}>{t.remove}</button></div>)}</div><button disabled={gallery.length>=8} onClick={()=>galeriaFileRefs.current[it.id]?.click()}><UploadCloud size={15}/>{enviandoGaleriaId===it.id?t.uploading:t.addImages}</button><input ref={el=>{galeriaFileRefs.current[it.id]=el}} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e=>void runAction(()=>adicionarImagemGaleria(it,e))}/></>}</div></details>
    <div className="mp39-row"><button className="mp39-switch" role="switch" aria-checked={!!it.ativo} aria-label={it.ativo?t.active:t.hidden} onClick={()=>editarItem(it.id,'ativo',!it.ativo)}><span/></button><small>{it.ativo?t.active:t.hidden}</small><div className="mp39-grow"/><button className="mp39-primary" onClick={()=>runAction(()=>salvarItem(it))}>{salvandoId===it.id?t.saving:t.save}</button></div></fieldset></div>
    })}</div><Preview39 perfil={perfilPreview} catalogos={[catalogo]} itens={itens} t={t} draft={!!editandoId}/></div></>}
  </div></main></div></div>
}
