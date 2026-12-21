'use client'
import { otimizarImagemNova } from '@/app/lib/b135-media-upload'
import { useEffect, useState, useRef } from 'react'
import { useParams } from 'next/navigation'
import { supabase } from '../../../../lib/supabase'
import { chamarPreviewLink } from '../../../../lib/preview-link-cliente'
import Link from 'next/link'
import { ArrowLeft, ArrowUp, ArrowDown, UploadCloud, Pencil, Trash2 } from 'lucide-react'
import PainelSidebar from '@/app/components/PainelSidebar'
import BloqueioPorPlano from '@/app/components/BloqueioPorPlano'
import { permiteDestaques } from '../../../../lib/planos'


import { useIdiomaGlobal } from '@/app/components/IdiomaProviderGlobal'
import { destaques36 } from '@/app/lib/i18n-global/destaques-36'
import { Preview36 } from '../Preview36'
import '../destaques-36.css'

export default function GerenciarDestaques(){
  const {idioma}=useIdiomaGlobal()
  const t=destaques36[idioma]
  const [mode,setMode]=useState<'edit'|'preview'>('edit')
  const [perfilPreview,setPerfilPreview]=useState<any>(null)
  const params = useParams()
  const secaoId = String(params?.secaoId || '')
  const [secao,setSecao] = useState<any>(null)
  const [userId,setUserId]=useState('')
  const [planoTipo,setPlanoTipo]=useState('free')
  const [formato,setFormato]=useState<'vertical'|'carrossel'|'grade'>('vertical')
  const [salvandoFormato,setSalvandoFormato]=useState(false)
  const [destaques,setDestaques]=useState<any[]>([])
  const [carregando,setCarregando]=useState(true)
  const [msg,setMsg]=useState('')
  const [salvandoId,setSalvandoId]=useState('')
  const [gerandoPreviaId,setGerandoPreviaId]=useState('')
  const [uploadingId,setUploadingId]=useState('')
  const uploadTarget=useRef('')
  const imgRef=useRef<HTMLInputElement>(null)
  const [galeriasDestaque,setGaleriasDestaque]=useState<Record<string,any[]>>({}) // destaque_id -> [{id,imagem_url,ordem,is_capa}]
  const [enviandoGaleriaId,setEnviandoGaleriaId]=useState('')
  const galeriaFileRefs=useRef<Record<string,HTMLInputElement|null>>({})
  // Controla qual destaque esta em modo edicao - null significa que todos aparecem compactos.
  const [editandoId,setEditandoId]=useState<string|null>(null)

  useEffect(()=>{ if(secaoId) load() },[secaoId])

  async function load(){
    const {data:{user}}=await supabase.auth.getUser()
    if(!user){window.location.href='/login';return}
    setUserId(user.id)
    const [{data},{data:perfil},{data:secaoData}]=await Promise.all([
      supabase.from('pagina_destaques').select('*').eq('secao_id',secaoId).eq('user_id',user.id).order('ordem'),
      supabase.from('perfis').select('*').eq('user_id',user.id).maybeSingle(),
      supabase.from('pagina_destaques_secoes').select('*').eq('id',secaoId).eq('user_id',user.id).maybeSingle(),
    ])
    setPerfilPreview(perfil||null)
    if(perfil?.plano_tipo) setPlanoTipo(perfil.plano_tipo)
    const formatoSecao = secaoData?.formato
    setFormato(formatoSecao==='grade'?'grade':(formatoSecao==='horizontal'||formatoSecao==='carrossel')?'carrossel':'vertical')
    setSecao(secaoData||null)
    setDestaques(data||[])
    setGaleriasDestaque({})
    // Busca a galeria de TODOS os destaques dessa secao de uma vez (evita 1 consulta por
    // destaque) - mesmo padrao ja usado no Catalogo.
    if(data&&data.length>0){
      const {data:imgs}=await supabase.from('destaque_imagens').select('*').in('destaque_id',data.map((d:any)=>d.id)).eq('user_id',user.id).order('ordem')
      const agrupado:Record<string,any[]>={}
      ;(imgs||[]).forEach((img:any)=>{
        if(!agrupado[img.destaque_id])agrupado[img.destaque_id]=[]
        agrupado[img.destaque_id].push(img)
      })
      setGaleriasDestaque(agrupado)
    }
    setCarregando(false)
  }

  async function validarSessao(){
    const {data:{user}}=await supabase.auth.getUser()
    if(!user){window.location.href='/login';return false}
    if(user.id!==userId){setMsg(t.session);return false}
    return true
  }

  function selecionarFormato(novoFormato:'vertical'|'carrossel'|'grade'){
    setFormato(novoFormato) // so muda a selecao visual - nao salva ainda
  }

  async function salvarFormato(){
    if(!(await validarSessao()))return
    setSalvandoFormato(true)
    const {error}=await supabase.from('pagina_destaques_secoes').update({formato}).eq('id',secaoId).eq('user_id',userId)
    if(error){setMsg(t.error)}
    else{setSecao((prev:any)=>({...prev,formato}));setMsg(t.saved);setTimeout(()=>setMsg(''),3000)}
    setSalvandoFormato(false)
  }

  function novoDestaque(){
    const novoId='novo-'+Date.now()
    setDestaques(prev=>[...prev,{id:novoId,user_id:userId,secao_id:secaoId,titulo:'',descricao:'',texto_botao:t.more,url:'',imagem_url:'',ativo:true,ordem:prev.length,preco:'',preco_anterior:'',preco_exibicao:'nao_mostrar',preco_texto_personalizado:'',selo_tipo:'',selo_texto:'',_novo:true}])
    setEditandoId(novoId)
  }
  function editarDestaque(id:string,campo:string,valor:any){
    setDestaques(prev=>prev.map(d=>d.id===id?{...d,[campo]:valor}:d))
  }
  function normalizarLinkDestaque(valor:string):string{
    const v=(valor||'').trim()
    if(!v)return ''
    const soDigitos=v.replace(/\D/g,'')
    const pareceTelefone=/^[\d\s()+-]+$/.test(v)&&soDigitos.length>=10&&soDigitos.length<=13
    if(pareceTelefone){
      const comDDI=soDigitos.length<=11?'55'+soDigitos:soDigitos
      return `https://wa.me/${comDDI}`
    }
    let u=v
    const markdown=u.match(/\[([^\]]*)\]\(([^)]+)\)/)
    if(markdown){u=(markdown[2]||markdown[1]||'').trim()}
    else{u=u.replace(/^\[+|\]+$/g,'').trim()}
    if(!u)return ''
    if(!/^https?:\/\//i.test(u)){u='https://'+u.replace(/^\/+/,'')}
    return u
  }
  // Galeria efetiva de um destaque: se ja tem linhas reais em destaque_imagens, usa elas.
  // Senao, "sintetiza" uma entrada unica a partir da imagem_url de sempre (destaque antigo,
  // nunca editado na galeria nova) - assim a tela sempre tem algo consistente pra mostrar,
  // sem precisar de nenhuma migracao de dados. Mesmo padrao ja usado no Catalogo.
  function galeriaEfetivaDestaque(d:any):any[]{
    const real=galeriasDestaque[d.id]
    if(real&&real.length>0)return real
    if(d.imagem_url)return [{id:'legado',imagem_url:d.imagem_url,ordem:0,is_capa:true,_legado:true}]
    return []
  }

  async function adicionarImagemGaleriaDestaque(d:any,e:React.ChangeEvent<HTMLInputElement>){
    const file=e.target.files?.[0];e.target.value='';if(!file)return
    if(!(await validarSessao()))return
    if(d.id.startsWith('novo-')){setMsg(t.needImage);return}
    const galeriaAtual=galeriaEfetivaDestaque(d)
    if(galeriaAtual.length>=8){setMsg(t.maxImages);return}
    const allowedTypes=['image/jpeg','image/jpg','image/png','image/webp']
    if(!allowedTypes.includes(file.type)){setMsg(t.invalidImage);return}
    if(file.size>5*1024*1024){setMsg(t.sizeImage);return}
    setEnviandoGaleriaId(d.id)
    const arquivo = await otimizarImagemNova(file, 'destaque')
    const ext=arquivo.name.split('.').pop()?.toLowerCase()||'jpg'
    const path=`destaques/${userId}-${Date.now()}.${ext}`
    const {error:uploadError}=await supabase.storage.from('fotos').upload(path,arquivo,{upsert:true,contentType:arquivo.type,cacheControl:'3600'})
    if(uploadError){setMsg(t.error);setEnviandoGaleriaId('');return}
    const {data:pub}=supabase.storage.from('fotos').getPublicUrl(path)

    // Se a galeria ainda era "legado" (so a imagem_url antiga, sem linha real na tabela
    // nova), materializa ela como a primeira linha real antes de inserir a nova.
    const eraLegado=galeriaAtual.length===1&&galeriaAtual[0]._legado
    if(eraLegado){
      const {data:capaReal,error:erroCapa}=await supabase.from('destaque_imagens').insert({
        destaque_id:d.id,user_id:userId,imagem_url:galeriaAtual[0].imagem_url,ordem:0,is_capa:true,
      }).select().single()
      if(erroCapa){setMsg(t.error);setEnviandoGaleriaId('');return}
      const {data:novaImg,error:erroNova}=await supabase.from('destaque_imagens').insert({
        destaque_id:d.id,user_id:userId,imagem_url:pub.publicUrl,ordem:1,is_capa:false,
      }).select().single()
      if(erroNova){setMsg(t.error);setEnviandoGaleriaId('');return}
      setGaleriasDestaque(prev=>({...prev,[d.id]:[capaReal,novaImg]}))
    } else {
      const proximaOrdem=galeriaAtual.length>0?Math.max(...galeriaAtual.map(g=>g.ordem))+1:0
      const {data:novaImg,error:erroNova}=await supabase.from('destaque_imagens').insert({
        destaque_id:d.id,user_id:userId,imagem_url:pub.publicUrl,ordem:proximaOrdem,is_capa:galeriaAtual.length===0,
      }).select().single()
      if(erroNova){setMsg(t.error);setEnviandoGaleriaId('');return}
      setGaleriasDestaque(prev=>({...prev,[d.id]:[...(prev[d.id]||[]),novaImg]}))
      if(galeriaAtual.length===0){
        await supabase.from('pagina_destaques').update({imagem_url:pub.publicUrl}).eq('id',d.id).eq('user_id',userId)
        editarDestaque(d.id,'imagem_url',pub.publicUrl)
      }
    }
    setEnviandoGaleriaId('')
    if(galeriaFileRefs.current[d.id])galeriaFileRefs.current[d.id]!.value=''
  }

  async function removerImagemGaleriaDestaque(d:any,imagem:any){
    if(!(await validarSessao()))return
    if(imagem._legado){
      await supabase.from('pagina_destaques').update({imagem_url:null}).eq('id',d.id).eq('user_id',userId)
      editarDestaque(d.id,'imagem_url','')
      return
    }
    const {error}=await supabase.from('destaque_imagens').delete().eq('id',imagem.id).eq('user_id',userId)
    if(error){setMsg(t.error);return}
    const restantes=(galeriasDestaque[d.id]||[]).filter(g=>g.id!==imagem.id)
    if(imagem.is_capa&&restantes.length>0){
      const novaCapa=restantes[0]
      await supabase.from('destaque_imagens').update({is_capa:true}).eq('id',novaCapa.id).eq('user_id',userId)
      await supabase.from('pagina_destaques').update({imagem_url:novaCapa.imagem_url}).eq('id',d.id).eq('user_id',userId)
      editarDestaque(d.id,'imagem_url',novaCapa.imagem_url)
      setGaleriasDestaque(prev=>({...prev,[d.id]:restantes.map(g=>g.id===novaCapa.id?{...g,is_capa:true}:g)}))
    } else if(imagem.is_capa){
      await supabase.from('pagina_destaques').update({imagem_url:null}).eq('id',d.id).eq('user_id',userId)
      editarDestaque(d.id,'imagem_url','')
      setGaleriasDestaque(prev=>({...prev,[d.id]:restantes}))
    } else {
      setGaleriasDestaque(prev=>({...prev,[d.id]:restantes}))
    }
  }

  async function definirComoCapaDestaque(d:any,imagem:any){
    if(!(await validarSessao()))return
    if(imagem._legado||imagem.is_capa)return
    const atual=galeriasDestaque[d.id]||[]
    await Promise.all([
      supabase.from('destaque_imagens').update({is_capa:false}).eq('destaque_id',d.id).eq('user_id',userId),
      supabase.from('destaque_imagens').update({is_capa:true}).eq('id',imagem.id).eq('user_id',userId),
    ])
    await supabase.from('pagina_destaques').update({imagem_url:imagem.imagem_url}).eq('id',d.id).eq('user_id',userId)
    editarDestaque(d.id,'imagem_url',imagem.imagem_url)
    setGaleriasDestaque(prev=>({...prev,[d.id]:atual.map(g=>({...g,is_capa:g.id===imagem.id}))}))
  }

  async function moverImagemGaleriaDestaque(d:any,imagem:any,direcao:'up'|'down'){
    if(!(await validarSessao()))return
    const lista=[...(galeriasDestaque[d.id]||[])].sort((a,b)=>a.ordem-b.ordem)
    const idx=lista.findIndex(g=>g.id===imagem.id)
    const novoIdx=direcao==='up'?idx-1:idx+1
    if(novoIdx<0||novoIdx>=lista.length)return
    const a=lista[idx],b=lista[novoIdx]
    ;[a.ordem,b.ordem]=[b.ordem,a.ordem]
    setGaleriasDestaque(prev=>({...prev,[d.id]:lista}))
    await Promise.all([
      supabase.from('destaque_imagens').update({ordem:a.ordem}).eq('id',a.id).eq('user_id',userId),
      supabase.from('destaque_imagens').update({ordem:b.ordem}).eq('id',b.id).eq('user_id',userId),
    ])
  }

  // Reutiliza a MESMA API ja usada no Catalogo (/api/catalogo/preview-link) - nao duplica
  // logica de deteccao de plataforma/fallback Shopee, so aplica o resultado nos campos do
  // destaque. Trabalha 100% em estado local - nunca obriga salvar o destaque antes, mesmo
  // que ele ainda seja novo (id "novo-...").
  async function gerarPreviaDestaque(d:any){
    if(!(await validarSessao()))return
    if(!d.url?.trim()){setMsg(t.needUrl);return}
    setGerandoPreviaId(d.id)
    try{
      const dados=await chamarPreviewLink({url:d.url.trim()})
      if(!dados.success){
        setMsg(t.importFail)
        // Mesmo com a previa falhando, aproveita o fallback de titulo pela URL (ja trata
        // Shopee de forma especial no backend) - so preenche se o titulo estiver vazio.
        if(dados.titulo_fallback){
          setDestaques(prev=>prev.map(x=>x.id===d.id&&!x.titulo?.trim()?{...x,titulo:dados.titulo_fallback}:x))
        }
        setGerandoPreviaId('')
        setTimeout(()=>setMsg(''),6000)
        return
      }
      // Mesma regra de seguranca do Catalogo: so preenche campos VAZIOS, nunca sobrescreve
      // o que o usuario ja digitou/enviou manualmente.
      const imagemJaExistia=!!d.imagem_url
      setDestaques(prev=>prev.map(x=>{
        if(x.id!==d.id)return x
        return {
          ...x,
          titulo: x.titulo?.trim() ? x.titulo : (dados.titulo || x.titulo),
          descricao: x.descricao?.trim() ? x.descricao : (dados.descricao || x.descricao),
          imagem_url: x.imagem_url ? x.imagem_url : (dados.imagem_url || x.imagem_url),
        }
      }))

      // Se vieram imagens extras da previa E o destaque nao tinha imagem manual antes,
      // tenta adicionar essas extras na galeria de verdade - mesma logica ja aplicada e
      // testada no Catalogo, agora que Destaques tambem tem tabela propria de galeria
      // (destaque_imagens).
      if(!imagemJaExistia&&dados.imagem_url&&Array.isArray(dados.imagens_extras)&&dados.imagens_extras.length>0){
        let destaqueId=d.id
        if(destaqueId.startsWith('novo-')){
          const novoId=await salvarRascunhoSeNecessario(destaqueId,dados.imagem_url)
          if(novoId)destaqueId=novoId
        }
        if(!destaqueId.startsWith('novo-')){
          const galeriaAtual=galeriaEfetivaDestaque({id:destaqueId,imagem_url:dados.imagem_url})
          const jaTem=new Set(galeriaAtual.map((g:any)=>g.imagem_url))
          const extrasParaAdicionar=dados.imagens_extras.filter((u:string)=>!jaTem.has(u)).slice(0,8-galeriaAtual.length)
          if(extrasParaAdicionar.length>0){
            let ordemAtual=galeriaAtual.length>0?Math.max(...galeriaAtual.map((g:any)=>g.ordem))+1:1
            const inseridas:any[]=[]
            for(const urlExtra of extrasParaAdicionar){
              const {data:nova}=await supabase.from('destaque_imagens').insert({destaque_id:destaqueId,user_id:userId,imagem_url:urlExtra,ordem:ordemAtual,is_capa:false}).select().single()
              if(nova)inseridas.push(nova)
              ordemAtual++
            }
            if(inseridas.length>0){
              setGaleriasDestaque(prev=>({...prev,[destaqueId]:[...(prev[destaqueId]||[]),...inseridas]}))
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

  async function salvarDestaque(d:any){
    if(!(await validarSessao()))return
    setSalvandoId(d.id)
    const payload={user_id:userId,secao_id:secaoId,titulo:d.titulo?.trim()||'',descricao:d.descricao?.trim()||null,texto_botao:d.texto_botao?.trim()||t.more,url:normalizarLinkDestaque(d.url)||null,imagem_url:d.imagem_url?.trim()||null,ativo:!!d.ativo,ordem:d.ordem||0,
      preco: d.preco_exibicao==='mostrar'&&d.preco!==''&&d.preco!==null&&d.preco!==undefined ? parseFloat(String(d.preco).replace(',','.'))||null : null,
      preco_anterior: d.preco_exibicao==='mostrar'&&d.preco_anterior!==''&&d.preco_anterior!==null&&d.preco_anterior!==undefined ? parseFloat(String(d.preco_anterior).replace(',','.'))||null : null,
      preco_exibicao: d.preco_exibicao||'nao_mostrar',
      preco_texto_personalizado: d.preco_exibicao==='texto_personalizado' ? (d.preco_texto_personalizado?.trim()||null) : null,
      selo_tipo: d.selo_tipo||null,
      selo_texto: d.selo_tipo==='outros' ? (d.selo_texto?.trim().slice(0,20)||null) : null,
    }
    if(d._novo){
      const {data,error}=await supabase.from('pagina_destaques').insert(payload).select().single()
      if(error){setMsg(t.error)}
      else{setDestaques(prev=>prev.map(x=>x.id===d.id?data:x));setMsg(t.saved);setEditandoId(null)}
    } else {
      const {error}=await supabase.from('pagina_destaques').update(payload).eq('id',d.id).eq('user_id',userId)
      if(error){setMsg(t.error)}
      else{setMsg(t.saved);setEditandoId(null)}
    }
    setSalvandoId('')
    setTimeout(()=>setMsg(''),3000)
  }
  // Fecha a edicao sem salvar - item novo (nunca persistido) e removido da lista; item ja
  // existente recarrega do banco pra descartar qualquer alteracao nao confirmada.
  function cancelarEdicao(d:any){
    if(d._novo){
      setDestaques(prev=>prev.filter(x=>x.id!==d.id))
    } else {
      load()
    }
    setEditandoId(null)
  }
  async function excluirDestaque(id:string){
    if(!(await validarSessao()))return
    if(!window.confirm(t.confirmItem))return
    if(!id.startsWith('novo-')){
      const {error}=await supabase.from('pagina_destaques').delete().eq('id',id).eq('user_id',userId)
      if(error){setMsg(t.error);return}
    }
    setDestaques(prev=>prev.filter(d=>d.id!==id))
    if(editandoId===id)setEditandoId(null)
  }
  // Move o item na lista e reatribui a ordem sequencial de todos, persistindo no banco
  // (so os itens ja salvos - itens "novo-" ainda nem existem la).
  async function mover(id:string,direcao:'up'|'down'){
    if(!(await validarSessao()))return
    const idx=destaques.findIndex(d=>d.id===id)
    if(idx<0)return
    const novoIdx=direcao==='up'?idx-1:idx+1
    if(novoIdx<0||novoIdx>=destaques.length)return
    const copia=[...destaques]
    ;[copia[idx],copia[novoIdx]]=[copia[novoIdx],copia[idx]]
    const comOrdem=copia.map((item,i)=>({...item,ordem:i}))
    setDestaques(comOrdem)
    for(const item of comOrdem){
      if(!item.id.startsWith('novo-')){
        const {error}=await supabase.from('pagina_destaques').update({ordem:item.ordem}).eq('id',item.id).eq('user_id',userId)
        if(error){await load();setMsg(t.error);return}
      }
    }
  }
  function abrirUpload(id:string){uploadTarget.current=id;imgRef.current?.click()}
  async function uploadImagem(e:React.ChangeEvent<HTMLInputElement>){
    const file=e.target.files?.[0];const id=uploadTarget.current
    e.target.value=''
    if(!file||!id)return
    if(!(await validarSessao()))return
    const allowedTypes=['image/jpeg','image/jpg','image/png','image/webp']
    if(!allowedTypes.includes(file.type)){setMsg(t.invalidImage);return}
    if(file.size>5*1024*1024){setMsg(t.sizeImage);return}
    setUploadingId(id)
    const arquivo = await otimizarImagemNova(file, 'destaque')
    const ext=arquivo.name.split('.').pop()?.toLowerCase()||'png'
    const path=`destaques/${userId}-${Date.now()}.${ext}`
    const {error:uploadError}=await supabase.storage.from('fotos').upload(path,arquivo,{upsert:true,contentType:arquivo.type,cacheControl:'3600'})
    if(uploadError){setMsg(t.error);setUploadingId('');if(imgRef.current)imgRef.current.value='';return}
    const {data}=supabase.storage.from('fotos').getPublicUrl(path)
    editarDestaque(id,'imagem_url',data.publicUrl)
    // Se o destaque ainda nao existe no banco (ID temporario "novo-..."), salva um
    // RASCUNHO minimo automaticamente assim que a imagem principal for definida - mesmo
    // padrao ja aplicado e validado no Catalogo, adaptado aos campos dos Destaques.
    if(id.startsWith('novo-')){
      await salvarRascunhoSeNecessario(id,data.publicUrl)
    } else {
      setMsg(t.imageOk)
      setTimeout(()=>setMsg(''),3500)
    }
    setUploadingId('')
    if(imgRef.current)imgRef.current.value=''
  }

  // Insere um rascunho minimo no banco (o titulo e opcional, ate no "Salvar destaque") -
  // existe so pra dar um ID real ao destaque logo apos a imagem
  // principal ser definida. Preserva todos os campos ja preenchidos localmente (titulo,
  // descricao, link, preco, selo etc) - mesma logica de conversao ja usada em salvarDestaque.
  async function salvarRascunhoSeNecessario(idTemporario:string,imagemUrl:string):Promise<string|null>{
    const destaqueAtual=destaques.find(x=>x.id===idTemporario)
    if(!destaqueAtual||!destaqueAtual._novo)return null
    const payload={
      user_id:userId,secao_id:secaoId,
      titulo:destaqueAtual.titulo?.trim()||'',
      descricao:destaqueAtual.descricao?.trim()||null,
      texto_botao:destaqueAtual.texto_botao?.trim()||t.more,
      url:normalizarLinkDestaque(destaqueAtual.url)||null,
      imagem_url:imagemUrl,
      ativo:false, // rascunho comeca inativo - so fica visivel na pagina publica apos "Salvar destaque" de verdade
      ordem:destaqueAtual.ordem||0,
      preco: destaqueAtual.preco_exibicao==='mostrar'&&destaqueAtual.preco!==''&&destaqueAtual.preco!==null&&destaqueAtual.preco!==undefined ? parseFloat(String(destaqueAtual.preco).replace(',','.'))||null : null,
      preco_anterior: destaqueAtual.preco_exibicao==='mostrar'&&destaqueAtual.preco_anterior!==''&&destaqueAtual.preco_anterior!==null&&destaqueAtual.preco_anterior!==undefined ? parseFloat(String(destaqueAtual.preco_anterior).replace(',','.'))||null : null,
      preco_exibicao: destaqueAtual.preco_exibicao||'nao_mostrar',
      preco_texto_personalizado: destaqueAtual.preco_exibicao==='texto_personalizado' ? (destaqueAtual.preco_texto_personalizado?.trim()||null) : null,
      selo_tipo: destaqueAtual.selo_tipo||null,
      selo_texto: destaqueAtual.selo_tipo==='outros' ? (destaqueAtual.selo_texto?.trim().slice(0,20)||null) : null,
    }
    const {data,error}=await supabase.from('pagina_destaques').insert(payload).select().single()
    if(error){setMsg(t.error);return null}
    // Substitui o ID temporario pelo real, preservando tudo que ja estava preenchido
    // localmente. _novo precisa virar false aqui: o destaque ja existe de verdade no banco
    // agora, entao o proximo "Salvar destaque" precisa fazer UPDATE, nunca outro INSERT
    // (senao duplicaria).
    // IMPORTANTE: preserva x.ativo (a escolha visual do usuario, sempre true por padrao
    // pra destaque novo) em vez de aceitar o "ativo:false" que vem de "data" - o rascunho
    // no banco fica inativo de proposito (pra nao vazar item incompleto), mas isso NUNCA
    // deve sobrescrever o status visual que o usuario ve na tela. Sem essa correcao, o
    // destaque virava "Oculto" sozinho so por ter enviado uma imagem, e o proximo "Salvar"
    // acabava persistindo esse ativo:false por engano.
    setDestaques(prev=>prev.map(x=>x.id===idTemporario?{...x,...data,ativo:x.ativo,_novo:false}:x))
    // O destaque trocou de ID (temporario -> real do banco) - se ainda estava em edicao pelo
    // ID antigo, acompanha a troca. Sem isso, editandoId fica "orfao" apontando pro ID que
    // nao existe mais, e o card parece fechar sozinho mesmo sem o usuario clicar em Salvar.
    setEditandoId(atual=>atual===idTemporario?(data.id as string):atual)
    setMsg(t.imageOk)
    setTimeout(()=>setMsg(''),4500)
    return data.id as string
  }


  async function toggleItem(d:any){
    if(!(await validarSessao()))return
    setSalvandoId(d.id)
    const {error}=await supabase.from('pagina_destaques').update({ativo:!d.ativo}).eq('id',d.id).eq('user_id',userId)
    if(error)setMsg(t.error);else editarDestaque(d.id,'ativo',!d.ativo)
    setSalvandoId('')
  }
  if(carregando)return <div className="mp36" role="status">{t.loading}</div>
  const busy=!!(salvandoId||gerandoPreviaId||uploadingId||enviandoGaleriaId)
  const badges=[['',t.noBadge],['oferta',t.offer],['novo',t.new],['destaque',t.highlight],['promocao',t.promo],['patrocinado',t.sponsored],['lancamento',t.launch],['outros',t.custom]]
  return <div style={{display:'flex',minHeight:'100vh',width:'100%'}}><PainelSidebar tituloMobile={t.page}/><div className="psb-main"><main className="mp36"><div className="mp36-body"><BloqueioPorPlano permitido={permiteDestaques(planoTipo)} titulo={t.needPlan} descricao={t.planDesc}>
    <Link className="mp36-back" href="/painel/perfil/destaques"><ArrowLeft size={15}/>{t.page}</Link>
    {!secao?<div className="mp36-card">{t.notFound}</div>:<><header className="mp36-header"><h1>{secao.titulo||t.page}</h1><div className="mp36-row"><>{perfilPreview?.slug&&<a className="mp36-btn" href={'/'+encodeURIComponent(perfilPreview.slug)} target="_blank" rel="noopener noreferrer">{t.viewPage} ↗</a>}</><button className="mp36-primary" disabled={!!editandoId||busy} onClick={novoDestaque}>+ {t.newItem}</button></div></header>
    {msg&&<div className="mp36-msg" role="status">{msg}</div>}
    <div className="mp36-tabs"><button aria-pressed={mode==='edit'} onClick={()=>setMode('edit')}>{t.editMode}</button><button aria-pressed={mode==='preview'} onClick={()=>setMode('preview')}>{t.viewMode}</button></div>
    <div className="mp36-grid" data-mode={mode}><div className="mp36-stack">
    <div className="mp36-card mp36-stack"><strong>{t.format}</strong><div className="mp36-format">{(['vertical','carrossel','grade'] as const).map(f=><button key={f} disabled={salvandoFormato} aria-pressed={formato===f} onClick={()=>selecionarFormato(f)}>{f==='vertical'?t.vertical:f==='carrossel'?t.carousel:t.grid}</button>)}</div>{formato!==((secao.formato==='horizontal'||secao.formato==='carrossel')?'carrossel':secao.formato==='grade'?'grade':'vertical')&&<div className="mp36-row mp36-actions"><button className="mp36-primary" disabled={salvandoFormato} onClick={salvarFormato}>{salvandoFormato?t.saving:t.saveFormat}</button></div>}</div>
    {!destaques.length&&<div className="mp36-card">{t.emptyItems}</div>}
    {destaques.map((d,i)=>{const gallery=galeriaEfetivaDestaque(d);const cover=editandoId===d.id?d.imagem_url:(d.imagem_url||gallery.find(g=>g.is_capa)?.imagem_url||gallery[0]?.imagem_url);const disabled=!!editandoId||busy;
    if(editandoId!==d.id)return <div className="mp36-card mp36-row" key={d.id}><div className="mp36-arrows"><button disabled={disabled||i===0} aria-label={t.up} onClick={()=>mover(d.id,'up')}><ArrowUp size={14}/></button><button disabled={disabled||i===destaques.length-1} aria-label={t.down} onClick={()=>mover(d.id,'down')}><ArrowDown size={14}/></button></div>{cover?<img className="mp36-thumb" src={cover} alt=""/>:<div className="mp36-thumb"/>}<div className="mp36-grow"><strong>{d.titulo||t.untitled}</strong>{d.descricao&&<div><small>{String(d.descricao).slice(0,100)}</small></div>}</div><div className="mp36-row mp36-item-actions"><button className="mp36-switch" role="switch" aria-checked={!!d.ativo} aria-label={d.ativo?t.active:t.hidden} disabled={disabled} onClick={()=>toggleItem(d)}><span/></button><button className="mp36-icon" disabled={disabled} aria-label={t.edit} title={t.edit} onClick={()=>setEditandoId(d.id)}><Pencil size={16}/></button><button className="mp36-icon mp36-danger" disabled={disabled} aria-label={t.delete} title={t.delete} onClick={()=>excluirDestaque(d.id)}><Trash2 size={16}/></button></div></div>
    return <div className="mp36-card mp36-stack" key={d.id}><div className="mp36-row"><h2 className="mp36-grow">{d._novo?t.newItem:t.edit}</h2><button className="mp36-icon" aria-label={t.close} disabled={busy} onClick={()=>cancelarEdicao(d)}>×</button></div>
    <div><label>{t.image}</label>{cover?<img className="mp36-image" src={cover} alt=""/>:<div className="mp36-image" style={{display:'grid',placeItems:'center'}}><UploadCloud size={30}/></div>}<div className="mp36-row" style={{marginTop:8}}><button disabled={busy} onClick={()=>abrirUpload(d.id)}>{uploadingId===d.id?t.uploading:cover?t.replace:t.upload}</button>{d.imagem_url&&<button disabled={busy} onClick={()=>editarDestaque(d.id,'imagem_url','')}>{t.remove}</button>}</div><small>{t.imageHint}</small></div>
    <div><label htmlFor={'title-'+d.id}>{t.title}</label><input id={'title-'+d.id} value={d.titulo||''} onChange={e=>editarDestaque(d.id,'titulo',e.target.value)}/></div>
    <div><label htmlFor={'url-'+d.id}>{t.url}</label><input id={'url-'+d.id} value={d.url||''} onChange={e=>editarDestaque(d.id,'url',e.target.value)} placeholder="https://…"/><button style={{marginTop:8}} disabled={busy} onClick={()=>gerarPreviaDestaque(d)}>{gerandoPreviaId===d.id?t.fetching:t.import}</button></div>
    <details><summary>{t.optional}</summary><div className="mp36-stack"><div><label>{t.description}</label><textarea value={d.descricao||''} onChange={e=>editarDestaque(d.id,'descricao',e.target.value)} rows={3}/></div><div><label>{t.button}</label><input value={d.texto_botao||''} onChange={e=>editarDestaque(d.id,'texto_botao',e.target.value)}/></div><div><label>{t.price}</label><select value={d.preco_exibicao||'nao_mostrar'} onChange={e=>editarDestaque(d.id,'preco_exibicao',e.target.value)}><option value="nao_mostrar">{t.noPrice}</option><option value="mostrar">{t.showPrice}</option><option value="texto_personalizado">{t.custom}</option></select></div>{d.preco_exibicao==='mostrar'&&<div className="mp36-fields"><div><label>{t.current}</label><input value={d.preco??''} onChange={e=>editarDestaque(d.id,'preco',e.target.value)}/></div><div><label>{t.previous}</label><input value={d.preco_anterior??''} onChange={e=>editarDestaque(d.id,'preco_anterior',e.target.value)}/></div></div>}{d.preco_exibicao==='texto_personalizado'&&<input aria-label={t.custom} value={d.preco_texto_personalizado||''} onChange={e=>editarDestaque(d.id,'preco_texto_personalizado',e.target.value)}/>}<div><label>{t.badge}</label><select value={d.selo_tipo||''} onChange={e=>editarDestaque(d.id,'selo_tipo',e.target.value)}>{badges.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></div>{d.selo_tipo==='outros'&&<input aria-label={t.custom} maxLength={20} value={d.selo_texto||''} onChange={e=>editarDestaque(d.id,'selo_texto',e.target.value)}/>}</div></details>
    {d.imagem_url&&<details><summary>{t.gallery} · {gallery.length}/8</summary><div className="mp36-stack"><small>{t.galleryNote}</small><div className="mp36-gallery">{[...gallery].sort((a,b)=>a.ordem-b.ordem).map((img,idx)=><div key={img.id}><img src={img.imagem_url} alt=""/>{img.is_capa?<small>{t.cover}</small>:<button disabled={busy} onClick={()=>definirComoCapaDestaque(d,img)}>{t.setCover}</button>}<div className="mp36-row" style={{flexWrap:'nowrap',gap:4}}><button disabled={busy||idx===0||img._legado} aria-label={t.up} onClick={()=>moverImagemGaleriaDestaque(d,img,'up')}>←</button><button disabled={busy||idx===gallery.length-1||img._legado} aria-label={t.down} onClick={()=>moverImagemGaleriaDestaque(d,img,'down')}>→</button></div><button disabled={busy} onClick={()=>{if(window.confirm(t.remove+'?'))removerImagemGaleriaDestaque(d,img)}}>{t.remove}</button></div>)}</div><button disabled={busy||gallery.length>=8} onClick={()=>galeriaFileRefs.current[d.id]?.click()}><UploadCloud size={15}/>{enviandoGaleriaId===d.id?t.uploading:t.addImages}</button><input ref={el=>{galeriaFileRefs.current[d.id]=el}} type="file" accept="image/*" onChange={e=>adicionarImagemGaleriaDestaque(d,e)} hidden/></div></details>}
    <div className="mp36-row"><button className="mp36-switch" role="switch" aria-checked={!!d.ativo} aria-label={d.ativo?t.active:t.hidden} disabled={busy} onClick={()=>editarDestaque(d.id,'ativo',!d.ativo)}><span/></button><small>{d.ativo?t.active:t.hidden}</small><div className="mp36-grow"/><button className="mp36-primary" disabled={busy} onClick={()=>salvarDestaque(d)}>{salvandoId===d.id?t.saving:t.save}</button></div></div>
    })}</div><Preview36 perfil={perfilPreview} secoes={[{...secao,formato}]} itens={destaques} t={t} draft={!!editandoId}/></div><input ref={imgRef} type="file" accept="image/*" onChange={uploadImagem} hidden/></>}
    </BloqueioPorPlano></div></main></div></div>
}
