'use client'
import { otimizarImagemNova } from '@/app/lib/b135-media-upload'
import { useEffect, useState, useRef } from 'react'
import { supabase } from '../../lib/supabase'
import { podeUsarProfissionais, obterLimiteProfissionais, obterNomePlano } from '../../lib/planos'
import Link from 'next/link'
import { useIdiomaGlobal } from '@/app/components/IdiomaProviderGlobal'
import { texto41 } from '@/app/lib/i18n-global/gestao-41'
import PainelSidebar from '@/app/components/PainelSidebar'

const G='#C9FA45'
const AV='#34313D'

const CSS=`
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
html,body{overflow-x:hidden;width:100%;max-width:100%;background:#0B0A10}
input,select,textarea{color-scheme:dark}
select option{background:#17151E;color:#F8F4F7}
.pg{background:#0B0A10;min-height:100vh;overflow-x:hidden}
.bdy{max-width:1200px;margin:0 auto;padding:28px 32px 80px;width:100%;box-sizing:border-box}
.crd{background:#17151E;border:1.5px solid #302D38;border-radius:18px;box-shadow:0 20px 48px rgba(0,0,0,.34),inset 0 1px 0 rgba(255,255,255,.04)}
.btn-p{background:${G};color:#101010;border:1px solid rgba(255,255,255,.12);border-radius:14px;height:46px;padding:0 20px;font-size:13px;font-weight:700;box-shadow:none;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;transition:all .18s;font-family:inherit;cursor:pointer;text-decoration:none}
.btn-p:hover{transform:translateY(-1px)}
.btn-s{background:rgba(24,16,27,.88);color:#AAA6B3;border:1px solid #302D38;border-radius:12px;height:42px;padding:0 16px;font-size:13px;font-weight:600;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;transition:all .18s;font-family:inherit;cursor:pointer;text-decoration:none}
.btn-s:hover{border-color:rgba(201,250,69,0.22);color:#F8F4F7}
.inp{width:100%;background:rgba(24,16,27,.88);border:1px solid #302D38;border-radius:14px;padding:0 14px;height:48px;font-size:14px;color:#F8F4F7;outline:none;font-family:inherit;transition:border-color .2s,box-shadow .2s;display:block;box-sizing:border-box}
.inp:focus{border-color:rgba(201,250,69,0.22);box-shadow:0 0 0 3px rgba(201,250,69,0.14)}
.lbl{font-size:11px;font-weight:700;color:#AAA6B3;text-transform:uppercase;letter-spacing:.08em;display:block;margin-bottom:7px}
.kpi-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:22px}
.prof-card{background:#17151E;border:1.5px solid #302D38;border-radius:18px;padding:18px;margin-bottom:8px;transition:all .18s;overflow:hidden}
.prof-card:hover{border-color:rgba(201,250,69,0.22);box-shadow:0 0 28px rgba(201,250,69,0.12);transform:translateY(-1px)}
.pill{padding:0 14px;border-radius:999px;font-size:12px;font-weight:600;cursor:pointer;border:1px solid #302D38;transition:all .18s;white-space:nowrap;background:rgba(24,16,27,.72);color:#AAA6B3;height:34px;display:inline-flex;align-items:center}
.pill:hover{border-color:rgba(201,250,69,0.22);color:#F8F4F7}
.pill.on{background:#C9FA45;border:1px solid transparent;color:#101010}
.srch{width:100%;background:rgba(24,16,27,.88);border:1px solid #302D38;border-radius:14px;padding:0 16px 0 42px;height:48px;font-size:14px;color:#F8F4F7;outline:none;font-family:inherit;transition:border-color .2s,box-shadow .2s}
.srch:focus{border-color:rgba(201,250,69,0.22);box-shadow:0 0 0 3px rgba(201,250,69,0.14)}
.pact{border-radius:8px;padding:0 10px;font-size:11px;font-weight:600;cursor:pointer;border:1px solid transparent;transition:all .2s;font-family:inherit;display:inline-flex;align-items:center;gap:3px;white-space:nowrap;height:30px}
.pact:hover{filter:brightness(1.1)}
.pact-edit:hover{border-color:rgba(201,250,69,0.22)!important;background:rgba(201,250,69,0.08)!important}
.pact-toggle:hover{border-color:rgba(250,204,21,.28)!important;background:rgba(250,204,21,.08)!important;color:#FACC15!important}
.pact-del:hover{border-color:rgba(239,68,68,.35)!important;background:rgba(239,68,68,.08)!important;color:#EF4444!important}
.fg2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
@media(max-width:1023px){
  .bdy{padding:14px 16px 80px!important}
  .kpi-grid{grid-template-columns:1fr 1fr!important;gap:8px!important}
  .hdr-row{flex-direction:column!important;align-items:stretch!important;gap:10px!important}
  .hdr-btns button{width:100%!important;justify-content:center!important}
  .pills-row{overflow-x:auto!important;display:flex!important;gap:5px!important;flex-wrap:nowrap!important;scrollbar-width:none!important;padding-bottom:2px!important}
  .pills-row::-webkit-scrollbar{display:none!important}
  .fg2{grid-template-columns:1fr!important}
  .prof-card-inner{flex-direction:column!important;gap:10px!important}
  .prof-acts{display:grid!important;grid-template-columns:1fr 1fr!important;gap:6px!important;width:100%!important}
  .prof-acts .pact{width:100%!important;height:34px!important;font-size:12px!important;justify-content:center!important}
}
@media(max-width:480px){.kpi-grid{grid-template-columns:1fr!important}}
.pg .bdy{min-width:0}.pg .crd,.pg .prof-card,.pg .sv-card{min-width:0;box-shadow:none}.pg .btn-p,.pg .btn-s,.pg .pact,.pg .pill{white-space:normal;line-height:1.25;min-height:40px;height:auto;padding-block:9px;text-align:center;justify-content:center}.pg .inp,.pg .srch{min-width:0;max-width:100%}.pg .lbl{text-transform:none;letter-spacing:0;font-size:12px}.pg p,.pg h1,.pg h2,.pg label,.pg summary,.pg span{overflow-wrap:anywhere}.mp41-back{display:inline-flex;gap:6px;align-items:center;color:#AAA6B3;text-decoration:none;font-size:13px;margin-bottom:14px}.mp41-extra{border-top:1px solid #302D38;padding-top:14px;margin:14px 0}.mp41-extra summary{cursor:pointer;color:#F8F4F7;font-size:13px;font-weight:600;line-height:1.4;padding:8px 0}.mp41-extra[open] summary{margin-bottom:14px}.mp41-summary{color:#AAA6B3;font-size:13px;margin:0 0 16px}.pg button:focus-visible,.pg a:focus-visible,.pg summary:focus-visible{outline:2px solid #C9FA45;outline-offset:2px}.pg button:disabled{opacity:.5;cursor:not-allowed}.pg .sv-acoes button,.pg .prof-acts button{white-space:normal!important;min-height:42px;height:auto!important}.pg .prof-card-inner>div{min-width:0}.pg .prof-acts{max-width:100%}.pg .dia-btn{min-height:42px;min-width:42px}.pg .dia-btn.on{background:#C9FA45;color:#101010}.pg .sv-card p{white-space:normal!important}.mp41-hours-row input{min-width:0;width:100%;max-width:100%}.mp41-hours-row{display:grid!important;grid-template-columns:44px minmax(0,1fr) auto minmax(0,1fr);align-items:center}.mp41-toast{max-width:calc(100vw - 24px);white-space:normal!important;overflow-wrap:anywhere}.mp41-footer{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
@media(max-width:600px){.pg .bdy{padding:14px 12px 100px!important}.pg .crd,.pg .prof-card,.pg .sv-card{padding:14px!important}.pg .fg2,.pg .fg3{grid-template-columns:minmax(0,1fr)!important}.pg .prof-card-inner{align-items:flex-start!important}.pg .prof-card-inner>div{width:100%}.pg .prof-card-inner>div:first-child{width:52px}.pg .prof-acts,.pg .sv-acoes{grid-template-columns:repeat(2,minmax(0,1fr))!important}.pg .sv-acoes .sv-excluir{grid-column:1/-1}.pg .pills-row{flex-wrap:wrap!important;overflow:visible!important}.pg .fil-sv{grid-template-columns:repeat(3,minmax(0,1fr))}.pg .fil-sv .pill{height:auto!important;padding:8px 4px;min-height:40px}.pg .dia-btn{padding:8px 10px}.mp41-hours-row{grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:8px!important}.mp41-hours-row>span:first-child{grid-column:1/-1;width:auto!important}.mp41-footer>*{flex:1 1 100%;justify-content:center}.pg .hdr-btns,.pg .topo-r>div:last-child{width:100%}.pg .topo-r .btn-p{width:100%}.pg input[type=time]{font-size:13px}}

`

type Prof={id:string;nome:string;cargo:string;whatsapp:string;email:string;foto_url:string|null;ativo:boolean;perfil_id:string|null;user_id:string;servicos_nomes:string|null;created_at:string}

export default function Profissionais(){
  const { idioma } = useIdiomaGlobal()
  const tr = (texto: string) => texto41(idioma, texto)
  const [bloqueadoMiniPage, setBloqueadoMiniPage] = useState(false)
  const [verificandoPlanoMiniPage, setVerificandoPlanoMiniPage] = useState(true)
  useEffect(() => {
    async function verificarPlanoMiniPage() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setVerificandoPlanoMiniPage(false); return }
      const { data: perfil } = await supabase.from('perfis').select('plano_tipo').eq('user_id', user.id).maybeSingle()
      if (!perfil || !podeUsarProfissionais(perfil.plano_tipo)) setBloqueadoMiniPage(true)
      setVerificandoPlanoMiniPage(false)
    }
    verificarPlanoMiniPage()
  }, [])
  const [perfil,setPerfil]=useState<any>(null)
  const [profs,setProfs]=useState<Prof[]>([])
  const [loading,setLoading]=useState(true)
  const [msg,setMsg]=useState('')
  const [salvando,setSalvando]=useState(false)
  const [showForm,setShowForm]=useState(false)
  const [editId,setEditId]=useState<string|null>(null)
  const [busca,setBusca]=useState('')
  const [filtro,setFiltro]=useState('todos')
  const fileRef=useRef<HTMLInputElement>(null)
  const [fNome,setFNome]=useState('')
  const [fCargo,setFCargo]=useState('')
  const [fWpp,setFWpp]=useState('')
  const [fEmail,setFEmail]=useState('')
  const [fAtivo,setFAtivo]=useState(true)
  const [fFoto,setFFoto]=useState<File|null>(null)
  const [fFotoPreview,setFFotoPreview]=useState<string|null>(null)
  const [acessosEquipe,setAcessosEquipe]=useState<Record<string,{email:string;ativo:boolean}>>({})
  const [criandoAcessoId,setCriandoAcessoId]=useState<string|null>(null)
  const [emailAcesso,setEmailAcesso]=useState('')
  const [criandoAcessoLoading,setCriandoAcessoLoading]=useState(false)
  const [senhaGerada,setSenhaGerada]=useState<{nome:string;email:string;senha:string}|null>(null)

  useEffect(()=>{load()},[])

  async function load(){
    const {data:{user}}=await supabase.auth.getUser()
    if(!user){window.location.href='/login';return}

    // ✅ CORRIGIDO: .maybeSingle() para evitar erro 406
    const {data:p,error:perfilError}=await supabase.from('perfis').select('*').eq('user_id',user.id).maybeSingle()
    if(perfilError){console.error('Erro ao carregar perfil:',perfilError)}

    if(!p){
      console.warn('Perfil não encontrado para user_id:',user.id)
      setPerfil(null);setProfs([]);setLoading(false)
      setMsg('Complete o perfil do negócio antes de cadastrar profissionais.')
      return
    }

    setPerfil(p)
    // Nao consultar nem mostrar os registros a um plano sem acesso ao recurso.
    if (!podeUsarProfissionais(p.plano_tipo)) {
      setProfs([]);setLoading(false);return
    }

    // ✅ CORRIGIDO: busca por perfil_id (não user_id)
    const {data:ps,error:profsError}=await supabase
      .from('profissionais')
      .select('*')
      .eq('perfil_id',p.id)
      .order('nome')

    if(profsError){console.error('Erro ao carregar profissionais:',profsError)}

    setProfs(ps||[]);setLoading(false)

    const {data:{session}}=await supabase.auth.getSession()
    const token=session?.access_token
    if(token && p.plano_tipo === 'equipe'){
      try{
        const res=await fetch('/api/equipe/criar-acesso',{headers:{'Authorization':'Bearer '+token}})
        const data=await res.json()
        if(res.ok && data.membros){
          const mapa:Record<string,{email:string;ativo:boolean}>={}
          data.membros.forEach((m:any)=>{mapa[m.profissional_id]={email:m.email,ativo:m.ativo}})
          setAcessosEquipe(mapa)
        }
      }catch(e){console.warn('Erro ao carregar acessos da equipe:',e)}
    }
  }

  function resetForm(){
    setFNome('');setFCargo('');setFWpp('');setFEmail('');setFAtivo(true)
    setFFoto(null);setFFotoPreview(null);setEditId(null)
  }

  function abrirForm(p?:Prof){
    if (!p && profs.length >= obterLimiteProfissionais(perfil?.plano_tipo)) {
      setMsg('O limite do seu plano foi atingido. Voce pode editar o responsavel cadastrado.');
      return
    }
    if(p){
      setFNome(p.nome);setFCargo(p.cargo||'');setFWpp(p.whatsapp||'')
      setFEmail(p.email||'');setFAtivo(p.ativo!==false)
      setFFotoPreview(p.foto_url||null);setEditId(p.id)
    } else resetForm()
    setShowForm(true)
    setTimeout(()=>document.querySelector('.form-nome')?.scrollIntoView({behavior:'smooth',block:'center'}),100)
  }

  function onFoto(e:React.ChangeEvent<HTMLInputElement>){
    const f=e.target.files?.[0]
    if(!f) return
    setFFoto(f)
    setFFotoPreview(URL.createObjectURL(f))
  }

  async function salvar(){
    if(!fNome.trim()){setMsg('⚠ Informe o nome.');return}
    if(!perfil?.id){setMsg('⚠ Perfil do negócio não encontrado. Salve o perfil primeiro.');return}

    // Conferir o limite inclusive no clique de salvar; client-side nao substitui RLS.
    if (!podeUsarProfissionais(perfil?.plano_tipo)) {
      setMsg('Seu plano nao permite cadastrar profissionais.');return
    }
    if(!editId){
      const limiteAtual = obterLimiteProfissionais(perfil?.plano_tipo)
      // Busca autoritativa das contagens antes de salvar para reduzir divergencia de abas.
      const { data: { user: usuarioAtual } } = await supabase.auth.getUser()
      if(!usuarioAtual){setMsg('Sessao expirada. Entre novamente.');return}
      const {count,error:erroContagem}=await supabase.from('profissionais')
        .select('id',{count:'exact',head:true})
        .eq('perfil_id',perfil.id)
      if(erroContagem || count === null){setMsg('Nao foi possivel conferir o limite de profissionais. Tente novamente.');return}
      if(count>=limiteAtual){
        setMsg(tr('Limite de profissionais do plano:')+' '+limiteAtual)
        setTimeout(()=>setMsg(''),5000);return
      }
    }

    setSalvando(true)
    const {data:{user}}=await supabase.auth.getUser()
    if(!user){setSalvando(false);return}

    let foto_url:string|null=null
    if(fFoto){
      const arquivo = await otimizarImagemNova(fFoto, 'profissional')
      const ext=arquivo.name.split('.').pop()
      const path=`profissionais/${user.id}/${Date.now()}.${ext}`
      const {error:upErr}=await supabase.storage.from('fotos').upload(path,arquivo,{upsert:true,contentType:arquivo.type})
      if(!upErr){
        const {data:pub}=supabase.storage.from('fotos').getPublicUrl(path)
        foto_url=pub.publicUrl
      }
    }

    // ✅ CORRIGIDO: payload inclui perfil_id obrigatoriamente
    const payload:any={
      perfil_id: perfil.id,
      user_id: user.id,
      nome: fNome.trim(),
      cargo: fCargo.trim()||null,
      whatsapp: fWpp.replace(/\D/g,'')||null,
      email: fEmail.trim()||null,
      ativo: fAtivo,
      aparece_na_agenda: fAtivo,
    }
    if(foto_url) payload.foto_url=foto_url


    if(editId){
      const {error:updateError}=await supabase.from('profissionais').update(payload).eq('id',editId).eq('perfil_id',perfil.id).eq('user_id',user.id)
      if(updateError){
        console.error('Erro ao atualizar profissional:',updateError)
        setMsg('Erro ao atualizar: '+updateError.message)
        setSalvando(false);return
      }
      setProfs(prev=>prev.map(p=>p.id===editId?{...p,...payload,id:editId}:p).sort((a,b)=>a.nome.localeCompare(b.nome)))
      setMsg('Profissional atualizado! ✓')
    } else {
      const {data:novo,error:insertError}=await supabase.from('profissionais').insert(payload).select('*').single()
      if(insertError){
        console.error('Erro ao cadastrar profissional:',insertError)
        setMsg('Erro ao cadastrar: '+insertError.message)
        setSalvando(false);return
      }
      if(novo) setProfs(prev=>[...prev,novo].sort((a,b)=>a.nome.localeCompare(b.nome)))
      setMsg('Profissional cadastrado! ✓')
    }

    resetForm();setShowForm(false)
    setTimeout(()=>setMsg(''),2500);setSalvando(false)
  }

  async function excluir(id:string,nome:string){
    if(!confirm(tr('Remover profissional?')+' '+nome+'\n\n'+tr('Ele pode estar vinculado a agendamentos existentes.'))) return
    const {data:{user}}=await supabase.auth.getUser()
    if(!user || !perfil?.id){setMsg('Sessao expirada.');return}
    const {error}=await supabase.from('profissionais').delete().eq('id',id).eq('perfil_id',perfil.id).eq('user_id',user.id)
    if(error){setMsg('Nao foi possivel remover o profissional.');return}
    await load()
    setMsg('Removido.');setTimeout(()=>setMsg(''),2000)
  }

  async function toggleAtivo(p:Prof){
    const {data:{user}}=await supabase.auth.getUser()
    if(!user || !perfil?.id){setMsg('Sessao expirada.');return}
    const {error}=await supabase.from('profissionais').update({ativo:!p.ativo,aparece_na_agenda:!p.ativo})
      .eq('id',p.id).eq('perfil_id',perfil.id).eq('user_id',user.id)
    if(error){setMsg('Nao foi possivel alterar o status.');return}
    setProfs(prev=>prev.map(x=>x.id===p.id?{...x,ativo:!p.ativo}:x))
    setMsg(p.ativo?'Profissional desativado.':'Profissional ativado.');setTimeout(()=>setMsg(''),2000)
  }

  async function confirmarCriarAcesso(p:Prof){
    const planoTipoAtual = perfil?.plano_tipo === 'equipe' ? 'equipe' : 'essencial'
    if(planoTipoAtual!=='equipe'){
      setMsg('Login individual para profissionais está disponível no Plano Equipe.')
      setTimeout(()=>setMsg(''),5000)
      return
    }
    if(!emailAcesso.trim()||!emailAcesso.includes('@')){setMsg('⚠ Informe um e-mail válido.');return}
    setCriandoAcessoLoading(true)
    const {data:{session}}=await supabase.auth.getSession()
    const token=session?.access_token
    if(!token){setMsg('Sessão expirada. Faça login novamente.');setCriandoAcessoLoading(false);return}
    try{
      const res=await fetch('/api/equipe/criar-acesso',{
        method:'POST',
        headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},
        body:JSON.stringify({profissional_id:p.id,email:emailAcesso.trim()})
      })
      const data=await res.json()
      if(!res.ok){
        setMsg(data.error||'Erro ao criar acesso.')
        setTimeout(()=>setMsg(''),5000)
        setCriandoAcessoLoading(false)
        return
      }
      setAcessosEquipe(prev=>({...prev,[p.id]:{email:data.email,ativo:true}}))
      setSenhaGerada({nome:p.nome,email:data.email,senha:data.senha_temporaria})
      setCriandoAcessoId(null)
      setEmailAcesso('')
    }catch(e){
      setMsg('Erro ao criar acesso. Tente novamente.')
      setTimeout(()=>setMsg(''),5000)
    }
    setCriandoAcessoLoading(false)
  }

  const filtrados=profs.filter(p=>{
    const q=busca.toLowerCase()
    const mb=!busca||(p.nome?.toLowerCase().includes(q)||p.cargo?.toLowerCase().includes(q))
    if(!mb) return false
    if(filtro==='ativos') return p.ativo!==false
    if(filtro==='inativos') return p.ativo===false
    return true
  })

  const nome=perfil?.nome_negocio||''
  const ini=(nome||'P').charAt(0).toUpperCase()
  const planoAtual = String(perfil?.plano_tipo || 'free').toLowerCase().trim()
  const limitePlano = obterLimiteProfissionais(planoAtual)
  const planoIndividual = limitePlano === 1
  const noLimite = profs.length >= limitePlano

  if(loading)return(<div style={{minHeight:'100vh',background:'#0B0A10',display:'flex',alignItems:'center',justifyContent:'center',fontFamily:'system-ui'}}><p style={{color:'#AAA6B3',fontSize:'14px'}}>{tr("Carregando...")}</p></div>)

  if (!verificandoPlanoMiniPage && bloqueadoMiniPage) {
    return (
      <div style={{display:'flex',minHeight:'100vh',background:'#0B0A10'}}>
        <PainelSidebar nome={nome} tituloMobile={tr("Profissionais")}/>
        <div className="psb-main">
          <div style={{minHeight:'60vh',display:'flex',alignItems:'center',justifyContent:'center',padding:'24px'}}>
            <div style={{maxWidth:'460px',textAlign:'center',background:'radial-gradient(circle at top left,rgba(201,250,69,0.09),transparent 60%),linear-gradient(145deg,#17151E,#17151E)',border:'1.5px solid #302D38',borderRadius:'22px',padding:'44px 32px'}}>
              <p style={{fontSize:'19px',fontWeight:800,color:'#F8F4F7',marginBottom:'10px'}}>{tr("Profissionais disponíveis a partir do Plano Agenda.")}</p>
              <p style={{fontSize:'14px',color:'#AAA6B3',lineHeight:1.6,marginBottom:'26px'}}>{tr("Cadastre até 3 profissionais e use o Financeiro de atendimentos nos planos Agenda, Loja e Pro.")}</p>
              <div style={{display:'flex',gap:'10px',justifyContent:'center',flexWrap:'wrap'}}>
                <a href="/painel/plano" style={{background:'#C9FA45',color:'#101010',border:'1px solid rgba(255,255,255,.12)',borderRadius:'12px',padding:'12px 24px',fontSize:'14px',fontWeight:700,textDecoration:'none',display:'inline-block'}}>{tr("Ver planos")}</a>
                <a href="/painel" style={{background:'rgba(24,16,27,.92)',color:'#F8F4F7',border:'1px solid rgba(201,250,69,0.22)',borderRadius:'12px',padding:'12px 24px',fontSize:'14px',fontWeight:600,textDecoration:'none',display:'inline-block'}}>{tr("Voltar ao início")}</a>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return(
    <div style={{display:'flex',minHeight:'100vh',background:'#0B0A10',fontFamily:'-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif',overflowX:'hidden',width:'100%',position:'relative'}}>
      <style dangerouslySetInnerHTML={{__html:CSS}}/>

      <PainelSidebar nome={nome} tituloMobile={tr("Profissionais")} />

      <div className="psb-main">
        <div className="pg"><div className="bdy">

          {msg&&<div className="mp41-toast" style={{position:'fixed',top:'20px',left:'50%',transform:'translateX(-50%)',background:'rgba(201,250,69,0.18)',border:'1px solid rgba(201,250,69,0.22)',borderRadius:'10px',padding:'10px 20px',zIndex:99,color:'#C9FA45',fontSize:'13px',fontWeight:700,backdropFilter:'blur(20px)',whiteSpace:'nowrap'}}>{tr(msg)}</div>}

          {senhaGerada&&(
            <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,.65)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:200,padding:'20px'}}>
              <div className="crd" style={{maxWidth:'440px',width:'100%',padding:'28px',border:'1.5px solid rgba(201,250,69,0.22)'}}>
                <p style={{fontSize:'17px',fontWeight:800,color:'#F8F4F7',marginBottom:'6px'}}>{tr("🔑 Acesso criado para")} {senhaGerada.nome}</p>
                <p style={{fontSize:'13px',color:'#AAA6B3',marginBottom:'6px',lineHeight:1.5}}>{tr("Copie e envie esses dados com segurança. Por segurança, a senha não ficará salva em lugar nenhum — se perder, será necessário gerar um novo acesso.")}</p>
                <p style={{fontSize:'12px',color:'#C9FA45',marginBottom:'18px',lineHeight:1.5}}>{tr("A profissional poderá alterar essa senha após o primeiro acesso, em \"Alterar senha\" no menu dela.")}</p>
                <div style={{background:'rgba(8,6,10,.6)',border:'1px solid #302D38',borderRadius:'12px',padding:'16px',marginBottom:'20px'}}>
                  <p style={{fontSize:'11px',color:'#AAA6B3',textTransform:'uppercase' as const,letterSpacing:'.06em',marginBottom:'4px'}}>{tr("E-mail de acesso")}</p>
                  <p style={{fontSize:'14px',color:'#F8F4F7',fontWeight:600,marginBottom:'14px'}}>{senhaGerada.email}</p>
                  <p style={{fontSize:'11px',color:'#AAA6B3',textTransform:'uppercase' as const,letterSpacing:'.06em',marginBottom:'4px'}}>{tr("Senha temporária")}</p>
                  <p style={{fontSize:'18px',color:'#C9FA45',fontWeight:800,letterSpacing:'.04em',fontFamily:'monospace'}}>{senhaGerada.senha}</p>
                </div>
                <button onClick={()=>setSenhaGerada(null)} className="btn-p" style={{width:'100%',justifyContent:'center',height:'44px'}}>{tr("Entendi, já anotei")}</button>
              </div>
            </div>
          )}

          <div className="hdr-row" style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',gap:'16px',flexWrap:'wrap',marginBottom:'24px'}}>
            <div>
              <Link href="/painel/agendamentos" style={{display:"inline-block",color:"#C9FA45",fontSize:13,marginBottom:12}}>{tr("← Voltar à agenda")}</Link>
              <h1 style={{fontSize:'24px',fontWeight:800,color:'#F8F4F7',letterSpacing:'-0.04em',marginBottom:'5px'}}>{tr("Profissionais")}</h1>
              <p style={{fontSize:'13px',color:'#AAA6B3',lineHeight:1.5}}>{planoIndividual?tr("Responsável pelos atendimentos."):tr("Organize sua equipe de atendimento.")}</p>
            </div>
            <div className="hdr-btns">
              <button onClick={()=>abrirForm()} disabled={noLimite} className="btn-p" style={{opacity:noLimite?.5:1,cursor:noLimite?'not-allowed':'pointer'}}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                {showForm&&!editId?tr("Cancelar"):planoIndividual?tr("Cadastrar responsável"):tr("Novo profissional")}
              </button>
            </div>
          </div>

          <div className="crd" style={{padding:'14px 20px',marginBottom:'20px',display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:'10px',border:noLimite?'1.5px solid rgba(201,250,69,0.22)':'1.5px solid #302D38'}}>
            <div style={{display:'flex',alignItems:'center',gap:'10px',flexWrap:'wrap'}}>
              <span style={{fontSize:'11px',fontWeight:700,padding:'4px 12px',borderRadius:'999px',background:planoAtual==='equipe'?'rgba(201,250,69,0.16)':'rgba(201,250,69,0.14)',color:planoAtual==='equipe'?'#C9FA45':'#C9FA45',border:`1px solid ${planoAtual==='equipe'?'rgba(201,250,69,0.22)':'rgba(201,250,69,0.22)'}`}}>
                {obterNomePlano(planoAtual)}
              </span>
              <span style={{fontSize:'13px',color:'#AAA6B3'}}>{tr("Profissionais cadastrados:")} <strong style={{color:noLimite?'#F87171':'#F8F4F7'}}>{profs.length}</strong> {tr("de")} {limitePlano}
              </span>
            </div>
            {noLimite&&planoIndividual&&<span style={{fontSize:'12px',color:'#C9FA45'}}>{tr("Para alterar o profissional, use Editar abaixo.")}</span>}
          </div>

          {showForm&&(
            <div className="crd" style={{padding:'24px',marginBottom:'20px',border:'1.5px solid rgba(201,250,69,0.22)'}}>
              <p style={{fontSize:'14px',fontWeight:700,color:'#C9FA45',marginBottom:'4px',display:'flex',alignItems:'center',gap:'7px'}}>
                
                {editId?tr("Editar profissional"):tr("Adicionar profissional")}
              </p>
              
              <div className="fg2" style={{marginBottom:'12px'}}>
                <div><label className="lbl">{tr("Nome *")}</label><input className="inp form-nome" type="text" placeholder={tr("Nome completo...")} value={fNome} onChange={e=>setFNome(e.target.value)}/></div>
                <div><label className="lbl">{tr("Cargo / Função")}</label><input className="inp" type="text" placeholder={tr("Ex: Cabeleireiro, Dentista, Esteticista...")} value={fCargo} onChange={e=>setFCargo(e.target.value)}/></div>
              </div>
              <div style={{marginBottom:'16px'}}>
                <label className="lbl">{tr("Foto do profissional (opcional)")}</label>
                <div style={{display:'flex',alignItems:'center',gap:'14px',flexWrap:'wrap'}}>
                  {fFotoPreview?(
                    <img src={fFotoPreview} alt="preview" style={{width:'60px',height:'60px',borderRadius:'50%',objectFit:'cover',border:'2px solid rgba(201,250,69,0.22)',flexShrink:0}}/>
                  ):(
                    <div style={{width:'60px',height:'60px',borderRadius:'50%',background:'rgba(201,250,69,0.12)',border:'1.5px dashed rgba(201,250,69,0.22)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'24px',flexShrink:0,color:'#C9FA45'}}>👤</div>
                  )}
                  <div onClick={()=>fileRef.current?.click()} style={{flex:1,minWidth:'160px',background:'rgba(24,16,27,.6)',border:'1.5px dashed #302D38',borderRadius:'14px',padding:'14px 18px',cursor:'pointer',transition:'all .18s',textAlign:'center'}}
                    onMouseEnter={e=>{(e.currentTarget as HTMLDivElement).style.borderColor='rgba(201,250,69,0.22)';(e.currentTarget as HTMLDivElement).style.background='rgba(201,250,69,0.06)'}}
                    onMouseLeave={e=>{(e.currentTarget as HTMLDivElement).style.borderColor='#302D38';(e.currentTarget as HTMLDivElement).style.background='rgba(24,16,27,.6)'}}>
                    <p style={{fontSize:'13px',color:'#AAA6B3',marginBottom:'2px'}}>{tr("Clique para enviar uma foto")}</p>
                    <p style={{fontSize:'11px',color:'#AAA6B3'}}>{tr("Proporção 1:1 · JPG, PNG ou WEBP · Máx. 3 MB")}</p>
                  </div>
                  <input ref={fileRef} type="file" accept="image/*" style={{display:'none'}} onChange={onFoto}/>
                </div>
              </div>
              <details className="mp41-extra"><summary>{tr("Contato (opcional)")}</summary>              <div className="fg2" style={{marginBottom:'12px'}}>
                <div><label className="lbl">{tr("WhatsApp")}</label><input className="inp" type="tel" placeholder="(11) 99999-9999" value={fWpp} onChange={e=>setFWpp(e.target.value)}/></div>
                <div><label className="lbl">{tr("E-mail")}</label><input className="inp" type="email" placeholder="email@exemplo.com" value={fEmail} onChange={e=>setFEmail(e.target.value)}/></div>
              </div>
</details>
              <div style={{display:'flex',alignItems:'center',gap:'12px',marginBottom:'20px'}}>
                <button onClick={()=>setFAtivo(!fAtivo)} style={{display:'flex',alignItems:'center',gap:'8px',background:'none',border:'none',cursor:'pointer',fontFamily:'inherit',padding:0}}>
                  <div style={{width:'40px',height:'22px',borderRadius:'999px',background:fAtivo?'#C9FA45':'rgba(255,255,255,.15)',transition:'background .2s',position:'relative',flexShrink:0}}>
                    <span style={{position:'absolute',top:'3px',left:fAtivo?'21px':'3px',width:'16px',height:'16px',borderRadius:'50%',background:'#101010',transition:'left .2s'}}/>
                  </div>
                  <span style={{fontSize:'13px',color:'#AAA6B3'}}>{tr("Profissional ativo")}</span>
                </button>
              </div>
              <div className="mp41-footer">
                <button onClick={salvar} disabled={salvando} className="btn-p" style={{opacity:salvando?.7:1}}>{salvando?tr("Salvando..."):'✓ '+(editId?tr('Salvar alterações'):tr('Adicionar profissional'))}</button>
                <button onClick={()=>{setShowForm(false);resetForm()}} className="btn-s">{tr("Cancelar")}</button>
              </div>
            </div>
          )}

          <div className="crd" style={{padding:'16px 18px',marginBottom:'16px'}}>
            <div style={{position:'relative',marginBottom:'10px'}}>
              <svg style={{position:'absolute',left:'14px',top:'50%',transform:'translateY(-50%)',color:'#AAA6B3',pointerEvents:'none'}} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              <input className="srch" placeholder={tr("Buscar profissional, função ou cargo...")} value={busca} onChange={e=>setBusca(e.target.value)}/>
            </div>
            <div className="pills-row" style={{display:'flex',gap:'6px',flexWrap:'wrap'}}>
              {[{v:'todos',l:'Todos'},{v:'ativos',l:'Ativos'},{v:'inativos',l:'Inativos'}].map(f=>(
                <button key={f.v} className={`pill${filtro===f.v?' on':''}`} onClick={()=>setFiltro(f.v)}>{tr(f.l)}</button>
              ))}
            </div>
          </div>

          <div>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'14px'}}>
              <p style={{fontSize:'14px',fontWeight:700,color:'#F8F4F7'}}>{tr("Profissionais cadastrados")}</p>
              <span style={{fontSize:'12px',color:'#AAA6B3'}}>{filtrados.length} {tr(filtrados.length===1?'cadastrado':'cadastrados')}</span>
            </div>
            {filtrados.length===0?(
              <div style={{background:'radial-gradient(circle at center,rgba(201,250,69,0.08),transparent 35%),linear-gradient(145deg,#17151E,#17151E)',border:'1.5px solid #302D38',borderRadius:'20px',padding:'60px 24px',textAlign:'center'}}>
                <div style={{width:'58px',height:'58px',borderRadius:'16px',background:'rgba(201,250,69,0.12)',border:'1px solid rgba(201,250,69,0.22)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'26px',margin:'0 auto 16px'}}>👤</div>
                <p style={{fontSize:'16px',fontWeight:700,color:'#F8F4F7',marginBottom:'6px'}}>{busca?tr("Nenhum profissional encontrado"):tr("Nenhum profissional cadastrado")}</p>
                <p style={{fontSize:'13px',color:'#AAA6B3',lineHeight:1.5,maxWidth:'300px',margin:'0 auto 20px'}}>{busca?tr("Tente outro termo."):planoIndividual?tr("Cadastre o responsável pelos serviços e agendamentos online."):tr("Cadastre profissionais para organizar agenda, serviços, horários e atendimentos.")}</p>
                {!busca&&<button onClick={()=>abrirForm()} disabled={noLimite} className="btn-p" style={{display:'inline-flex',opacity:noLimite?.5:1}}>+ {planoIndividual?tr("Cadastrar responsável"):tr("Adicionar primeiro profissional")}</button>}
              </div>
            ):(
              filtrados.map(p=>{
                const ini2=(p.nome||'?').charAt(0).toUpperCase()
                return(
                  <div key={p.id} className="prof-card">
                    <div className="prof-card-inner" style={{display:'flex',alignItems:'center',gap:'14px'}}>
                      {p.foto_url?(
                        <img src={p.foto_url} alt={p.nome} style={{width:'52px',height:'52px',borderRadius:'50%',objectFit:'cover',border:'1px solid rgba(255,255,255,.12)',flexShrink:0}}/>
                      ):(
                        <div style={{width:'52px',height:'52px',borderRadius:'50%',background:AV,border:'1px solid rgba(255,255,255,.12)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'20px',fontWeight:800,color:'#fff',flexShrink:0}}>{ini2}</div>
                      )}
                      <div style={{flex:1,minWidth:0}}>
                        <div style={{display:'flex',alignItems:'center',gap:'8px',marginBottom:'3px',flexWrap:'wrap'}}>
                          <p style={{fontSize:'15px',fontWeight:700,color:'#F8F4F7'}}>{p.nome}</p>
                          <span style={{fontSize:'10px',fontWeight:600,padding:'2px 8px',borderRadius:'999px',background:p.ativo!==false?'rgba(34,197,94,.14)':'rgba(42,26,47,.14)',color:p.ativo!==false?'#22C55E':'#AAA6B3',border:`1px solid ${p.ativo!==false?'rgba(34,197,94,.32)':'rgba(42,26,47,.28)'}`}}>{p.ativo!==false?tr("Ativo"):tr("Inativo")}</span>
                        </div>
                        {p.cargo&&<p style={{fontSize:'12px',color:'#AAA6B3',marginBottom:'2px'}}>{p.cargo}</p>}
                        <div style={{display:'flex',gap:'10px',flexWrap:'wrap'}}>
                          {p.whatsapp&&<p style={{fontSize:'11px',color:'#AAA6B3'}}>📱 {p.whatsapp}</p>}
                          {p.email&&<p style={{fontSize:'11px',color:'#AAA6B3'}}>✉ {p.email}</p>}
                        </div>
                      </div>
                      <div className="prof-acts" style={{display:'flex',gap:'5px',flexShrink:0,flexWrap:'wrap',justifyContent:'flex-end'}}>
                        <button onClick={()=>abrirForm(p)} className="pact pact-edit" style={{background:'rgba(24,16,27,.85)',border:'1px solid #302D38',color:'#F8F4F7'}}>{tr("✏ Editar")}</button>
                        <button onClick={()=>toggleAtivo(p)} className="pact pact-toggle" style={{background:'rgba(24,16,27,.85)',border:'1px solid #302D38',color:'#F8F4F7'}}>{p.ativo!==false?tr("Desativar"):tr("Ativar")}</button>
                        {acessosEquipe[p.id]?(
                          <span style={{fontSize:'10px',fontWeight:600,padding:'6px 10px',borderRadius:'8px',background:'rgba(201,250,69,0.12)',color:'#C9FA45',border:'1px solid rgba(201,250,69,0.22)'}}>🔑 {acessosEquipe[p.id].email}</span>
                        ):planoAtual==='equipe'?(
                          <button onClick={()=>{setCriandoAcessoId(criandoAcessoId===p.id?null:p.id);setEmailAcesso(p.email||'')}} className="pact" style={{background:'rgba(201,250,69,0.1)',border:'1px solid rgba(201,250,69,0.22)',color:'#C9FA45'}}>{tr("🔑 Criar acesso")}</button>
                        ):null}
                        <button onClick={()=>excluir(p.id,p.nome)} className="pact pact-del" style={{background:'rgba(24,16,27,.85)',border:'1px solid #302D38',color:'#AAA6B3'}}>{tr("Excluir")}</button>
                      </div>
                    </div>
                    {criandoAcessoId===p.id&&(
                      <div style={{marginTop:'12px',paddingTop:'12px',borderTop:'1px solid #302D38',display:'flex',gap:'8px',flexWrap:'wrap',alignItems:'center'}}>
                        <input type="email" value={emailAcesso} onChange={e=>setEmailAcesso(e.target.value)} placeholder="email@profissional.com" style={{flex:'1 1 220px',background:'rgba(24,16,27,.88)',border:'1px solid rgba(42,26,47,.30)',borderRadius:'10px',padding:'10px 14px',color:'#F8F4F7',fontSize:'13px',fontFamily:'inherit',outline:'none'}}/>
                        <button onClick={()=>confirmarCriarAcesso(p)} disabled={criandoAcessoLoading} className="btn-p" style={{height:'38px',fontSize:'12px',padding:'0 16px',opacity:criandoAcessoLoading?.7:1}}>{criandoAcessoLoading?tr("Criando..."):tr("Confirmar")}</button>
                        <button onClick={()=>setCriandoAcessoId(null)} className="btn-s" style={{height:'38px',fontSize:'12px',padding:'0 14px'}}>{tr("Cancelar")}</button>
                      </div>
                    )}
                  </div>
                )
              })
            )}
          </div>

        </div></div>
      </div>
    </div>
  )
}
