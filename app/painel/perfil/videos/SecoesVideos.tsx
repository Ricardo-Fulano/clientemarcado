'use client'
import '../midia-38.css'
import { midia38 } from '@/app/lib/i18n-global/midia-38'
import { useIdiomaGlobal } from '@/app/components/IdiomaProviderGlobal'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowUp, ArrowDown } from 'lucide-react'
import { supabase } from '../../../lib/supabase'
import { organizarVideosSemSecao } from '../../../lib/smart-import-pendente'
import PainelSidebar from '@/app/components/PainelSidebar'
import VerMiniPageButton from '@/app/components/VerMiniPageButton'

const G = '#C9FA45'
const botoes = {background:'#24212B',border:'1px solid #302D38',borderRadius:'8px',color:'#BDB7C6',cursor:'pointer',fontFamily:'inherit'} as const

type Secao = { id:string; user_id:string; titulo:string; subtitulo:string|null; ordem:number; ativo:boolean }

export default function SecoesVideos(){
  const {idioma}=useIdiomaGlobal()
  const t=(v:string)=>midia38(idioma,v)
  const [userId,setUserId] = useState('')
  const [secoes,setSecoes] = useState<Secao[]>([])
  const [contagens,setContagens] = useState<Record<string,number>>({})
  const [carregando,setCarregando] = useState(true)
  const [salvando,setSalvando] = useState(false)
  const [editando,setEditando] = useState<Secao|'novo'|null>(null)
  const [titulo,setTitulo] = useState('')
  const [subtitulo,setSubtitulo] = useState('')
  const [msg,setMsg] = useState('')
  const [semSecao,setSemSecao]=useState(0)

  useEffect(()=>{ void carregar() },[])

  async function carregar(){
    const {data:{user}} = await supabase.auth.getUser()
    if(!user){ window.location.href='/login';return }
    setUserId(user.id)
    const [{data:secs,error:erroSecoes},{data:videos,error:erroVideos}] = await Promise.all([
      supabase.from('pagina_videos_secoes').select('id,user_id,titulo,subtitulo,ordem,ativo').eq('user_id',user.id).order('ordem').order('created_at'),
      supabase.from('pagina_videos').select('secao_id').eq('user_id',user.id),
    ])
    if(erroSecoes || erroVideos){setMsg(t("Não foi possível carregar as seções. Atualize a página."));setCarregando(false);return}
    setSecoes((secs||[]) as Secao[])
    const contagem:Record<string,number>={}
    ;(videos||[]).forEach(v=>{ if(v.secao_id)contagem[v.secao_id]=(contagem[v.secao_id]||0)+1 })
    setContagens(contagem)
    setSemSecao((videos||[]).filter(v=>v.secao_id==null).length)
    setCarregando(false)
  }

  async function validarSessao(){
    const {data:{user}}=await supabase.auth.getUser()
    if(!user){window.location.href='/login';return false}
    if(user.id!==userId){setMsg(t("Sua sessão mudou. Atualize a página."));return false}
    return true
  }
  function editar(sec:Secao|'novo'){
    setEditando(sec);setTitulo(sec==='novo'?'':sec.titulo);setSubtitulo(sec==='novo'?'':sec.subtitulo||'')
  }
  function fechar(){setEditando(null);setTitulo('');setSubtitulo('')}

  async function salvar(){
    if(!(await validarSessao())||!editando)return
    if(!titulo.trim()){setMsg(t("Informe o título da seção."));return}
    setSalvando(true)
    const dados={titulo:titulo.trim(),subtitulo:subtitulo.trim()||null}
    if(editando==='novo'){
      const {error}=await supabase.from('pagina_videos_secoes').insert({...dados,user_id:userId,ativo:true,ordem:secoes.length})
      if(error){setMsg(t("Não foi possível criar a seção: ")+error.message)}
      else{fechar();setMsg(t("Seção criada."));await carregar()}
    }else{
      const {error}=await supabase.from('pagina_videos_secoes').update(dados).eq('id',editando.id).eq('user_id',userId)
      if(error)setMsg(t("Não foi possível editar: ")+error.message)
      else{setSecoes(prev=>prev.map(sec=>sec.id===editando.id?{...sec,...dados}:sec));fechar();setMsg(t("Seção atualizada."))}
    }
    setSalvando(false)
  }
  async function visibilidade(sec:Secao){
    if(!(await validarSessao()))return
    const {error}=await supabase.from('pagina_videos_secoes').update({ativo:!sec.ativo}).eq('id',sec.id).eq('user_id',userId)
    if(error){setMsg(t("Não foi possível atualizar a visibilidade: ")+error.message);return}
    setSecoes(prev=>prev.map(s=>s.id===sec.id?{...s,ativo:!s.ativo}:s))
  }
  async function excluir(sec:Secao){
    if(!(await validarSessao()))return
    if((contagens[sec.id]||0)>0){setMsg(t("Esta seção possui vídeos. Exclua ou mova os vídeos antes de excluí-la."));return}
    if(!window.confirm(`${t("Excluir a seção")} "${sec.titulo}"?`))return
    const {error}=await supabase.from('pagina_videos_secoes').delete().eq('id',sec.id).eq('user_id',userId)
    if(error){setMsg(t("Não foi possível excluir. Confirme que a seção não possui vídeos."));return}
    setSecoes(prev=>prev.filter(s=>s.id!==sec.id))
  }
  async function mover(sec:Secao,direcao:-1|1){
    if(!(await validarSessao()))return
    const index=secoes.findIndex(s=>s.id===sec.id),novo=index+direcao
    if(index<0||novo<0||novo>=secoes.length)return
    const itens=[...secoes];[itens[index],itens[novo]]=[itens[novo],itens[index]]
    const ordenados=itens.map((s,i)=>({...s,ordem:i}))
    // Só atualiza a interface depois de todas as gravações confirmadas.
    for(const item of ordenados){
      const {error}=await supabase.from('pagina_videos_secoes').update({ordem:item.ordem}).eq('id',item.id).eq('user_id',userId)
      if(error){setMsg(t("Erro ao reordenar. Recarregando..."));await carregar();return}
    }
    setSecoes(ordenados)
  }

  if(carregando)return <div style={{minHeight:'100vh',background:'#0B0A10',color:'#BDB7C6',padding:32}}>{t("Carregando seções...")}</div>
  return <div style={{display:'flex',minHeight:'100vh',background:'#0B0A10',fontFamily:'system-ui,sans-serif',width:'100%',overflowX:'hidden'}}>
    <PainelSidebar tituloMobile={t("Vídeos")}/>
    <div className="psb-main mp38"><div className="pg"><div className="bdy">
      <Link href="/painel/perfil" style={{display:'inline-flex',alignItems:'center',gap:6,fontSize:13,color:'#BDB7C6',textDecoration:'none',marginBottom:18}}><ArrowLeft size={15}/> {t("Voltar para Configurações")}</Link>
      <h1 style={{fontSize:32,fontWeight:800,color:'#FFFFFF',marginBottom:8}}>{t('Vídeos')}</h1>
      
      {msg&&<p role="status" style={{background:'#24212B',color:'#FFFFFF',padding:12,borderRadius:10,marginBottom:16,fontSize:13}}>{msg}</p>}
      {editando&&<div className="crd" style={{padding:18,marginBottom:20}}>
        <h2 style={{color:'#FFFFFF',fontSize:15,marginBottom:14}}>{editando==='novo'?t("Nova seção"):t("Editar seção")}</h2>
        <div className="fg2" style={{marginBottom:14}}>
          <div><label className="lbl">{t("Título *")}</label><input className="inp" value={titulo} onChange={e=>setTitulo(e.target.value)} maxLength={120} placeholder={t("Ex.: Tutoriais")}/></div>
          <div><label className="lbl">{t("Subtítulo (opcional)")}</label><input className="inp" value={subtitulo} onChange={e=>setSubtitulo(e.target.value)} maxLength={250} placeholder={t("Ex.: Aprenda passo a passo")}/></div>
        </div>
        <div style={{display:'flex',gap:8}}>
          <button type="button" onClick={fechar} style={{...botoes,padding:'9px 15px'}}>{t("Cancelar")}</button>
          <button type="button" disabled={salvando} onClick={()=>void salvar()} style={{background:G,color:'#0B0A10',border:0,borderRadius:8,padding:'9px 15px',cursor:'pointer'}}>{salvando?t("Salvando..."):t("Salvar seção")}</button>
        </div>
      </div>}
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,flexWrap:'wrap',marginBottom:18}}>
        
        <div style={{display:'flex',gap:10,alignItems:'center'}}><VerMiniPageButton/><Link href="/painel/perfil/videos/importar" style={{...botoes,padding:'10px 14px',textDecoration:'none'}}>{t("Importar YouTube")}</Link><button type="button" onClick={()=>editar('novo')} style={{background:G,border:0,borderRadius:10,padding:'10px 18px',color:'#0B0A10',fontWeight:700,cursor:'pointer'}}>{t("+ Nova seção")}</button></div>
      </div>
      {semSecao>0&&<div className="crd" style={{padding:16,marginBottom:14}}><p style={{color:'#BDB7C6',marginBottom:10}}>{semSecao} {t("vídeo(s) sem seção, provenientes de uma versão anterior ou do plano Free.")}</p><button type="button" disabled={salvando} style={{...botoes,padding:'10px 14px'}} onClick={async()=>{if(!await validarSessao())return;setSalvando(true);try{await organizarVideosSemSecao(userId);setMsg(t("Vídeos organizados sem duplicação."));await carregar()}catch{setMsg(t("Não foi possível organizar os vídeos. Tente novamente."))}finally{setSalvando(false)}}}>{t("Organizar vídeos existentes")}</button></div>}
      {secoes.length===0&&<p style={{fontSize:13,color:'#BDB7C6'}}>{t("Nenhuma seção cadastrada.")}</p>}
      <div style={{display:'flex',flexDirection:'column',gap:12}}>
        {secoes.map((sec,i)=><div className="crd mp38-section" key={sec.id} style={{padding:16,display:'flex',gap:12}}>
          <div style={{display:'flex',flexDirection:'column',gap:5}}>
            <button type="button" aria-label={t("Subir seção")} disabled={i===0} onClick={()=>void mover(sec,-1)} style={{...botoes,width:28,height:28,opacity:i===0?.4:1}}><ArrowUp size={14}/></button>
            <button type="button" aria-label={t("Descer seção")} disabled={i===secoes.length-1} onClick={()=>void mover(sec,1)} style={{...botoes,width:28,height:28,opacity:i===secoes.length-1?.4:1}}><ArrowDown size={14}/></button>
          </div>
          <div style={{flex:1,minWidth:0}}>
            <p style={{color:'#FFFFFF',fontSize:15,fontWeight:700}}>{sec.titulo}</p>
            {sec.subtitulo&&<p style={{color:'#BDB7C6',fontSize:12,marginTop:3}}>{sec.subtitulo}</p>}
            <p style={{color:'#A49AAD',fontSize:12,marginTop:7,marginBottom:13}}>{contagens[sec.id]||0} {t('Vídeos')}</p>
            <div style={{display:'flex',gap:7,flexWrap:'wrap'}}>
              <Link href={`/painel/perfil/videos/${sec.id}`} style={{background:'#24212B',color:'#FFFFFF',borderRadius:8,padding:'8px 14px',fontSize:12,fontWeight:700,textDecoration:'none'}}>{t("Gerenciar vídeos")}</Link>
              <button type="button" onClick={()=>editar(sec)} style={{...botoes,padding:'8px 14px'}}>{t("Editar")}</button>
              <button type="button" role="switch" aria-label={t("Ativo")} aria-checked={sec.ativo} onClick={()=>void visibilidade(sec)} style={{...botoes,padding:'8px 14px',color:sec.ativo?'#22C55E':'#BDB7C6'}}>{sec.ativo?t("Ativo"):t("Oculto")}</button>
              <button type="button" onClick={()=>void excluir(sec)} style={{...botoes,padding:'8px 14px',color:'#EF4444'}}>{t("Excluir")}</button>
            </div>
          </div>
        </div>)}
      </div>
    </div></div></div>
  </div>
}
