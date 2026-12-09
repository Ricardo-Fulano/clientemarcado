'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { ehPlanoMiniPage, permiteFinanceiro } from '../../lib/planos'
import { Sparkles, Search, Plus, Pencil, Power, Trash2, Wallet } from 'lucide-react'
import Link from 'next/link'
import { useIdiomaGlobal } from '@/app/components/IdiomaProviderGlobal'
import { texto42 } from '@/app/lib/i18n-global/financeiro-42'
import { texto41 } from '@/app/lib/i18n-global/gestao-41'
import PainelSidebar from '@/app/components/PainelSidebar'
const G='#C9FA45'
const FILTROS=['Todos','Ativos','Inativos']
const CATEGORIAS=['Barbearia / Salão','Estética','Clínica','Odontologia','Outro']
const DURACOES=['10 min','15 min','20 min','30 min','45 min','60 min','90 min','120 min','Sem duração']
const CSS=`
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
html,body{overflow-x:hidden;width:100%;max-width:100%;background:#0B0A10}
input,select,textarea{color-scheme:dark}
select option{background:#17151E;color:#F8F4F7}
.pg{background:#0B0A10;min-height:100vh;overflow-x:hidden}
.bdy{max-width:1200px;margin:0 auto;padding:28px 32px 80px;width:100%;box-sizing:border-box}
.crd{background:#17151E;border:1px solid #302D38;border-radius:16px;box-shadow:0 4px 20px rgba(0,0,0,.28)}
.btn-p{background:${G};color:#101010;border:1px solid rgba(255,255,255,.12);border-radius:12px;height:44px;padding:0 20px;font-size:13px;font-weight:700;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;transition:all .18s;font-family:inherit;cursor:pointer;text-decoration:none;box-shadow:none}
.btn-p:hover{transform:translateY(-1px)}
.kpi-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:24px}
.pill{padding:7px 14px;border-radius:999px;font-size:12px;font-weight:600;cursor:pointer;border:1.5px solid #302D38;background:rgba(24,16,27,.86);color:#AAA6B3;white-space:nowrap;flex-shrink:0;transition:all .18s;font-family:inherit}.fil-sv{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:20px;width:100%;max-width:480px}.fil-sv .pill{flex-shrink:0;text-align:center;justify-content:center;display:flex;align-items:center;white-space:normal;font-size:12px;height:36px;padding:0 8px}@media(max-width:767px){.fil-sv{max-width:100%}.fil-sv .pill{height:40px!important;font-size:12px!important}}
.pill:hover{background:rgba(201,250,69,0.1);border-color:rgba(201,250,69,0.22);color:#F8F4F7}
.pill.on{background:${G};border-color:transparent;color:#fff}
.inp{width:100%;background:rgba(24,16,27,.88);border:1.5px solid #302D38;border-radius:12px;padding:0 14px;height:46px;font-size:14px;color:#F8F4F7;outline:none;font-family:inherit;transition:border-color .2s;display:block;box-sizing:border-box}
.inp:focus{border-color:rgba(201,250,69,0.22);box-shadow:0 0 0 3px rgba(201,250,69,0.12)}
.lbl{font-size:11px;font-weight:700;color:#AAA6B3;text-transform:uppercase;letter-spacing:.08em;display:block;margin-bottom:6px}
.sv-card{width:100%;box-sizing:border-box;padding:18px 20px}
.sv-acoes{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
.sv-excluir:hover{background:rgba(239,68,68,.08)!important;border-color:rgba(239,68,68,.35)!important;color:#EF4444!important}
@media(max-width:1023px){
  .psb-main .bdy{padding:14px 16px 80px!important}
  .kpi-grid{grid-template-columns:1fr 1fr!important;gap:10px!important}
  .topo-r{flex-direction:column!important;align-items:stretch!important;gap:10px!important}
  .fg2{grid-template-columns:1fr!important}
  .fg3{grid-template-columns:1fr!important}
  .sv-acoes{display:grid!important;grid-template-columns:1fr 1fr!important;gap:8px!important}
  .sv-acoes button{width:100%!important;justify-content:center!important}
  .sv-excluir{grid-column:1/-1!important}
}
@media(max-width:480px){.kpi-grid{grid-template-columns:1fr!important}}
.pg .bdy{min-width:0}.pg .crd,.pg .prof-card,.pg .sv-card{min-width:0;box-shadow:none}.pg .btn-p,.pg .btn-s,.pg .pact,.pg .pill{white-space:normal;line-height:1.25;min-height:40px;height:auto;padding-block:9px;text-align:center;justify-content:center}.pg .inp,.pg .srch{min-width:0;max-width:100%}.pg .lbl{text-transform:none;letter-spacing:0;font-size:12px}.pg p,.pg h1,.pg h2,.pg label,.pg summary,.pg span{overflow-wrap:anywhere}.mp41-back{display:inline-flex;gap:6px;align-items:center;color:#AAA6B3;text-decoration:none;font-size:13px;margin-bottom:14px}.mp41-extra{border-top:1px solid #302D38;padding-top:14px;margin:14px 0}.mp41-extra summary{cursor:pointer;color:#F8F4F7;font-size:13px;font-weight:600;line-height:1.4;padding:8px 0}.mp41-extra[open] summary{margin-bottom:14px}.mp41-summary{color:#AAA6B3;font-size:13px;margin:0 0 16px}.pg button:focus-visible,.pg a:focus-visible,.pg summary:focus-visible{outline:2px solid #C9FA45;outline-offset:2px}.pg button:disabled{opacity:.5;cursor:not-allowed}.pg .sv-acoes button,.pg .prof-acts button{white-space:normal!important;min-height:42px;height:auto!important}.pg .prof-card-inner>div{min-width:0}.pg .prof-acts{max-width:100%}.pg .dia-btn{min-height:42px;min-width:42px}.pg .dia-btn.on{background:#C9FA45;color:#101010}.pg .sv-card p{white-space:normal!important}.mp41-hours-row input{min-width:0;width:100%;max-width:100%}.mp41-hours-row{display:grid!important;grid-template-columns:44px minmax(0,1fr) auto minmax(0,1fr);align-items:center}.mp41-toast{max-width:calc(100vw - 24px);white-space:normal!important;overflow-wrap:anywhere}.mp41-footer{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
@media(max-width:600px){.pg .bdy{padding:14px 12px 100px!important}.pg .crd,.pg .prof-card,.pg .sv-card{padding:14px!important}.pg .fg2,.pg .fg3{grid-template-columns:minmax(0,1fr)!important}.pg .prof-card-inner{align-items:flex-start!important}.pg .prof-card-inner>div{width:100%}.pg .prof-card-inner>div:first-child{width:52px}.pg .prof-acts,.pg .sv-acoes{grid-template-columns:repeat(2,minmax(0,1fr))!important}.pg .sv-acoes .sv-excluir{grid-column:1/-1}.pg .pills-row{flex-wrap:wrap!important;overflow:visible!important}.pg .fil-sv{grid-template-columns:repeat(3,minmax(0,1fr))}.pg .fil-sv .pill{height:auto!important;padding:8px 4px;min-height:40px}.pg .dia-btn{padding:8px 10px}.mp41-hours-row{grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:8px!important}.mp41-hours-row>span:first-child{grid-column:1/-1;width:auto!important}.mp41-footer>*{flex:1 1 100%;justify-content:center}.pg .hdr-btns,.pg .topo-r>div:last-child{width:100%}.pg .topo-r .btn-p{width:100%}.pg input[type=time]{font-size:13px}}

`
type Servico={id:string;nome:string;descricao?:string;preco?:number;duracao?:number;duracao_minutos?:number;categoria?:string;profissional_nome?:string;profissionais_ids?:string[];ativo:boolean}
type Profissional={id:string;nome:string}
export default function Servicos(){
  const { idioma } = useIdiomaGlobal()
  const tr = (texto: string) => texto41(idioma, texto)
  const [bloqueadoMiniPage, setBloqueadoMiniPage] = useState(false)
  const [verificandoPlanoMiniPage, setVerificandoPlanoMiniPage] = useState(true)
  useEffect(() => {
    async function verificarPlanoMiniPage() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setVerificandoPlanoMiniPage(false); return }
      const { data: perfil } = await supabase.from('perfis').select('plano_tipo').eq('user_id', user.id).maybeSingle()
      if (perfil && ehPlanoMiniPage(perfil.plano_tipo)) setBloqueadoMiniPage(true)
      setVerificandoPlanoMiniPage(false)
    }
    verificarPlanoMiniPage()
  }, [])
  const [perfil,setPerfil]=useState<any>(null)
  const [servicos,setServicos]=useState<Servico[]>([])
  const [profs,setProfs]=useState<Profissional[]>([])
  const [loading,setLoading]=useState(true)
  const [busca,setBusca]=useState('')
  const [filtro,setFiltro]=useState('Todos')
  const [showForm,setShowForm]=useState(false)
  const [editId,setEditId]=useState<string|null>(null)
  const [msg,setMsg]=useState('')
  const [salvando,setSalvando]=useState(false)
  const [fNome,setFNome]=useState('')
  const [fDesc,setFDesc]=useState('')
  const [fPreco,setFPreco]=useState('')
  const [fDur,setFDur]=useState('30 min')
  const [fCat,setFCat]=useState('Beleza')
  const [fProfTipo,setFProfTipo]=useState<'todos'|'especificos'>('especificos')
  const [fProfIds,setFProfIds]=useState<string[]>([])
  const financeiroCentral = !!perfil && permiteFinanceiro(perfil.plano_tipo)
  // Compatibilidade para contas legadas que nao possuem acesso ao Financeiro.
  // Resumo operacional: leitura direta dos agendamentos, sem criar recebimentos.
  const [finPeriodo,setFinPeriodo]=useState<'hoje'|'semana'|'mes'|'historico'>('hoje')
  const [finMes,setFinMes]=useState(()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`})
  const [finAgendamentos,setFinAgendamentos]=useState<any[]>([])
  const [finCarregando,setFinCarregando]=useState(true)
  const [finErro,setFinErro]=useState('')
  const mesesHistorico=Array.from({length:24},(_,i)=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-i);return {valor:`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`,rotulo:d.toLocaleDateString(idioma,{month:'long',year:'numeric'})}})
  useEffect(()=>{
    if (!perfil || financeiroCentral || bloqueadoMiniPage) return
    let cancelado=false
    async function buscarResumo(){
      setFinCarregando(true);setFinErro('')
      const {data:{user},error:erroAuth}=await supabase.auth.getUser()
      if(cancelado)return
      if(erroAuth||!user){setFinErro('Não foi possível consultar o resumo. Entre novamente na sua conta.');setFinCarregando(false);return}
      const agora=new Date()
      let inicio=new Date(agora.getFullYear(),agora.getMonth(),agora.getDate())
      let fim=new Date(inicio)
      if(finPeriodo==='hoje'){fim.setDate(fim.getDate()+1)}
      else if(finPeriodo==='semana'){
        inicio.setDate(inicio.getDate()-((inicio.getDay()+6)%7))
        fim=new Date(inicio);fim.setDate(fim.getDate()+7)
      }else{
        let ano=agora.getFullYear(),mes=agora.getMonth()
        if(finPeriodo==='historico'){
          if(!mesesHistorico.some(m=>m.valor===finMes)){setFinErro('Selecione um mês dos últimos 24 meses.');setFinCarregando(false);return}
          const [a,m]=finMes.split('-').map(Number);ano=a;mes=m-1
        }
        inicio=new Date(ano,mes,1);fim=new Date(ano,mes+1,1)
      }
      const todos:any[]=[]
      for(let pagina=0;pagina<100;pagina++){
        const {data,error}=await supabase.from('agendamentos')
          .select('*,servicos(nome,preco)')
          .eq('user_id',user.id)
          .gte('data_hora',inicio.toISOString())
          .lt('data_hora',fim.toISOString())
          .order('data_hora',{ascending:true})
          .order('id',{ascending:true})
          .range(pagina*1000,pagina*1000+999)
        if(cancelado)return
        if(error){setFinErro('Não foi possível carregar os atendimentos deste período.');setFinCarregando(false);return}
        todos.push(...(data||[]))
        if((data||[]).length<1000){setFinAgendamentos(todos);setFinCarregando(false);return}
      }
      setFinErro('O período possui muitos registros. Não foi possível conferir o total completo.');setFinCarregando(false)
    }
    buscarResumo()
    return ()=>{cancelado=true}
  },[finPeriodo,finMes,perfil,financeiroCentral,bloqueadoMiniPage])
  // Apenas status explicitamente concluídos. 'Compareceu' não comprova realização.
  const finRealizados=finAgendamentos.filter(a=>['realizado','concluido','concluído','finalizado','finalizada'].includes(String(a.status||'').trim().toLowerCase()))
  const finGrupos=new Map<string,{nome:string,qtd:number,total:number,semValor:number}>()
  let finSemValor=0,finPrecoCatalogo=0,finTotal=0
  for(const a of finRealizados){
    const nome=String(a.servicos?.nome||a.servico_nome||tr('Serviço não identificado'))
    const id=String(a.servico_id||nome)
    const atual=finGrupos.get(id)||{nome,qtd:0,total:0,semValor:0}
    atual.qtd++
    // Preferir valor gravado no atendimento. Fallback para o preço ATUAL do catálogo;
    // nesse caso o painel sinaliza expressamente que não é histórico congelado.
    // A coluna real da tabela agendamentos é "valor". Prioridade absoluta ao
    // preço congelado, inclusive zero. Usar catálogo apenas para registros antigos.
    const valorRegistro=a.valor!==null&&a.valor!==undefined&&a.valor!==''&&Number.isFinite(Number(a.valor))&&Number(a.valor)>=0 ? a.valor : undefined
    const valorCatalogo=a.servicos?.preco
    const temValor=valorRegistro!==undefined||(valorCatalogo!==null&&valorCatalogo!==undefined&&valorCatalogo!==''&&Number.isFinite(Number(valorCatalogo)))
    if(temValor){const valor=Number(valorRegistro!==undefined?valorRegistro:valorCatalogo);finTotal+=valor;atual.total+=valor;if(valorRegistro===undefined)finPrecoCatalogo++}
    else{atual.semValor++;finSemValor++}
    finGrupos.set(id,atual)
  }
  useEffect(()=>{load()},[])
  async function load(){
    const {data:{user}}=await supabase.auth.getUser()
    if(!user){window.location.href='/login';return}
    const [{data:p},{data:svs},{data:pr}]=await Promise.all([
      supabase.from('perfis').select('*').eq('user_id',user.id).single(),
      supabase.from('servicos').select('*').eq('user_id',user.id).order('nome'),
      supabase.from('profissionais').select('id,nome').eq('user_id',user.id).order('nome'),
    ])
    setPerfil(p);setServicos(svs||[]);setProfs(pr||[]);setLoading(false)
  }
  function resetForm(){setFNome('');setFDesc('');setFPreco('');setFDur('30 min');setFCat('Beleza');setFProfTipo('especificos');setFProfIds([]);setEditId(null)}
  function abrirEditar(s:Servico){
    setEditId(s.id);setFNome(s.nome);setFDesc(s.descricao||'')
    setFPreco(s.preco&&s.preco>0?String(s.preco):'')
    const durVal=s.duracao||s.duracao_minutos;setFDur(durVal?String(durVal).includes('min')?String(durVal):String(durVal)+' min':'30 min');setFCat(s.categoria||'Beleza')
    if(s.profissionais_ids&&s.profissionais_ids.length>0){setFProfTipo('especificos');setFProfIds(s.profissionais_ids)}
    else{setFProfTipo('especificos');setFProfIds([])}
    setShowForm(true);window.scrollTo({top:0,behavior:'smooth'})
  }
  function toggleProfId(id:string){setFProfIds(prev=>prev.includes(id)?prev.filter(x=>x!==id):[...prev,id])}
  async function salvar(){
    if(!fNome.trim()){setMsg('Informe o nome do servico.');return}
    if(fProfIds.length===0){setMsg('Selecione pelo menos um profissional para este servico.');setSalvando(false);return}
    setSalvando(true)
    const {data:{user}}=await supabase.auth.getUser()
    if(!user){setSalvando(false);return}
    const profNome=fProfTipo==='todos'?'Todos os profissionais':(fProfIds.length>0?`${fProfIds.length} profissional(is)`:null)
    const precoVal=parseFloat((fPreco||'0').replace(',','.'))||0
    const payload:any={
      nome:fNome.trim(),
      descricao:fDesc.trim()||null,
      preco:precoVal,
      duracao_minutos:parseInt(fDur)||null,duracao:parseInt(fDur)||null,
      categoria:fCat,
      profissional_nome:profNome,
      profissionais_ids:fProfIds.length>0?fProfIds:null,
    }
    let error:any=null
    if(editId){
      const {error:e}=await supabase.from('servicos').update(payload).eq('id',editId)
      error=e
    } else {
      const {error:e}=await supabase.from('servicos').insert({user_id:user.id,ativo:true,...payload})
      error=e
    }
    if(error){
      console.error('Erro ao salvar servico:',error)
      if(error.code==='PGRST204'||error.message?.includes('profissionais_ids')){
        delete payload.profissionais_ids
        if(editId){await supabase.from('servicos').update(payload).eq('id',editId)}
        else{await supabase.from('servicos').insert({user_id:user.id,ativo:true,...payload})}
      } else {
        setMsg('Erro ao salvar servico.');setSalvando(false);return
      }
    }
    await load();resetForm();setShowForm(false);setSalvando(false)
    setMsg(editId?'Servico atualizado!':'Servico cadastrado!');setTimeout(()=>setMsg(''),3000)
  }
  async function toggleAtivo(s:Servico){
    await supabase.from('servicos').update({ativo:!s.ativo}).eq('id',s.id);await load()
  }
  async function excluir(id:string){
    if(!confirm(tr('Excluir este servico?')))return
    await supabase.from('servicos').delete().eq('id',id);await load()
  }
  const nome=perfil?.nome_negocio||''
  const fBRL=(v:number)=>`R$ ${(v||0).toLocaleString(idioma,{minimumFractionDigits:2})}`
  const ativos=servicos.filter(s=>s.ativo).length
  const filtrados=servicos.filter(s=>{
    const CATS_MAIN=['Barbearia / Salão','Estética','Clínica','Odontologia'];const passaF=filtro==='Todos'||(filtro==='Ativos'&&s.ativo)||(filtro==='Inativos'&&!s.ativo)||(filtro==='Outros'&&(!s.categoria||!CATS_MAIN.includes(s.categoria)))||s.categoria===filtro
    const passaB=!busca||[s.nome,s.descricao,s.categoria,s.profissional_nome].some(v=>v?.toLowerCase().includes(busca.toLowerCase()))
    return passaF&&passaB
  })
  if(loading)return(<div style={{minHeight:'100vh',background:'#0B0A10',display:'flex',alignItems:'center',justifyContent:'center',fontFamily:'system-ui'}}><p style={{color:'#AAA6B3',fontSize:'14px'}}>{tr("Carregando...")}</p></div>)
  if (!verificandoPlanoMiniPage && bloqueadoMiniPage) {
    return (
      <div style={{display:'flex',minHeight:'100vh',background:'#0B0A10'}}>
        <PainelSidebar nome={nome} tituloMobile={tr("Serviços")}/>
        <div className="psb-main">
          <div style={{minHeight:'60vh',display:'flex',alignItems:'center',justifyContent:'center',padding:'24px'}}>
            <div style={{maxWidth:'460px',textAlign:'center',background:'radial-gradient(circle at top left,rgba(201,250,69,0.09),transparent 60%),linear-gradient(145deg,#17151E,#17151E)',border:'1.5px solid #302D38',borderRadius:'22px',padding:'44px 32px'}}>
              <p style={{fontSize:'19px',fontWeight:800,color:'#F8F4F7',marginBottom:'10px'}}>{tr("Este recurso está disponível no Plano Profissional.")}</p>
              <p style={{fontSize:'14px',color:'#AAA6B3',lineHeight:1.6,marginBottom:'26px'}}>{tr("Sua MiniPage está ativa. Agendamento, serviços e Financeiro de atendimentos estão disponíveis a partir do plano Agenda.")}</p>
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
    <div style={{display:'flex',minHeight:'100vh',background:'#0B0A10',fontFamily:'-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif',overflowX:'hidden',width:'100%'}}>
      <style dangerouslySetInnerHTML={{__html:CSS}}/>
      <PainelSidebar nome={nome} tituloMobile={tr("Serviços")}/>
      <div className="psb-main">
        <div className="pg"><div className="bdy">
          {msg&&<div className="mp41-toast" style={{position:'fixed',top:'72px',left:'50%',transform:'translateX(-50%)',background:'rgba(201,250,69,0.18)',border:'1px solid rgba(201,250,69,0.22)',borderRadius:'10px',padding:'10px 20px',zIndex:99,color:'#C9FA45',fontSize:'13px',fontWeight:700,backdropFilter:'blur(20px)',whiteSpace:'nowrap'}}>{tr(msg)}</div>}
          <div className="topo-r" style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',gap:'16px',flexWrap:'wrap',marginBottom:'24px'}}>
            <div>
              <Link href="/painel/agendamentos" className="mp41-back">{tr("← Voltar à agenda")}</Link><h1 style={{fontSize:'22px',fontWeight:800,color:'#F8F4F7',letterSpacing:'-0.04em',marginBottom:'5px'}}>{tr("Serviços")}</h1>
              <p style={{fontSize:'13px',color:'#AAA6B3'}}>{tr("Organize seus serviços e preços.")}</p>
            </div>
            <div style={{flexShrink:0}}>
              <button onClick={()=>{resetForm();setShowForm(!showForm)}} className="btn-p"><Plus size={15}/>{tr("Novo servico")}</button>
            </div>
          </div>
          {showForm&&(
            <div className="crd" style={{padding:'24px',marginBottom:'20px',border:'1.5px solid rgba(201,250,69,0.22)'}}>
              <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'18px'}}>
                <p style={{fontSize:'15px',fontWeight:700,color:'#C9FA45'}}>{editId?tr("Editar servico"):tr("Novo servico")}</p>
                <button onClick={()=>{resetForm();setShowForm(false)}} style={{background:'none',border:'none',color:'#AAA6B3',cursor:'pointer',fontSize:'22px',lineHeight:1}}>×</button>
              </div>
              <div className="fg2" style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'14px',marginBottom:'14px'}}>
                <div><label className="lbl">{tr("Nome do servico *")}</label><input className="inp" type="text" placeholder={tr("Ex: Alongamento de unhas, Design de sobrancelhas, Limpeza de pele...")} value={fNome} onChange={e=>setFNome(e.target.value)}/></div>
                <div>
                  <label className="lbl">{tr("Valor (R$)")} <span style={{fontWeight:400,textTransform:'none',letterSpacing:0,color:'#AAA6B3'}}>{tr("— opcional")}</span></label>
                  <div style={{position:'relative'}}>
                    <span style={{position:'absolute',left:'12px',top:'50%',transform:'translateY(-50%)',fontSize:'13px',color:'#AAA6B3',fontWeight:600}}>R$</span>
                    <input className="inp" type="text" inputMode="decimal" placeholder="0,00" value={fPreco} onChange={e=>setFPreco(e.target.value)} style={{paddingLeft:'36px'}}/>
                  </div>
                  <p style={{fontSize:'11px',color:'#AAA6B3',marginTop:'5px',lineHeight:1.5}}>{tr("Deixe vazio para retornos, avaliações ou atendimentos sem cobrança.")}</p>
                </div>
              </div>
              <div className="fg2" style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'14px',marginBottom:'14px'}}>
                <div style={{maxWidth:'260px'}}><label className="lbl">{tr("Duracao")}</label><select className="inp" style={{cursor:'pointer'}} value={fDur} onChange={e=>setFDur(e.target.value)}>{DURACOES.map(d=><option key={d} value={d}>{tr(d)}</option>)}</select></div>
              </div>
              <div style={{marginBottom:'14px'}}>
                <label className="lbl">{tr("Profissionais que realizam esse servico")}</label>
                  <div style={{display:'flex',flexDirection:'column',gap:'8px',padding:'14px',background:'rgba(201,250,69,0.08)',border:'1px solid rgba(201,250,69,0.18)',borderRadius:'10px'}}>
                    {profs.length===0?<p style={{fontSize:'12px',color:'#AAA6B3'}}>{tr("Nenhum profissional cadastrado ainda.")}</p>
                    :profs.map(p=>(
                      <label key={p.id} style={{display:'flex',alignItems:'center',gap:'10px',cursor:'pointer'}}>
                        <input type="checkbox" checked={fProfIds.includes(p.id)} onChange={()=>toggleProfId(p.id)}
                          style={{width:'16px',height:'16px',accentColor:'#C9FA45',cursor:'pointer'}}/>
                        <span style={{fontSize:'13px',color:'#F8F4F7',fontWeight:500}}>{p.nome}</span>
                      </label>
                    ))}
                  </div>
              </div>
              <details className="mp41-extra"><summary>{tr("Opções adicionais")}</summary>              <div style={{marginBottom:'16px'}}><label className="lbl">{tr("Descricao (opcional)")}</label><input className="inp" type="text" placeholder={tr("Detalhes extras sobre o servico ou procedimento...")} value={fDesc} onChange={e=>setFDesc(e.target.value)}/></div></details>
              <div className="mp41-footer">
                <button onClick={salvar} disabled={salvando} className="btn-p" style={{opacity:salvando?.7:1}}>{salvando?tr("Salvando..."):tr("Salvar servico")}</button>
                <button onClick={()=>{resetForm();setShowForm(false)}} style={{background:'rgba(24,16,27,.88)',border:'1px solid #302D38',borderRadius:'10px',height:'44px',padding:'0 16px',fontSize:'13px',fontWeight:600,color:'#AAA6B3',cursor:'pointer',fontFamily:'inherit'}}>{tr("Cancelar")}</button>
              </div>
            </div>
          )}
          <p className="mp41-summary">{servicos.length} {tr('serviços')} · {ativos} {tr('ativos')}</p>
          {/* Resumo financeiro básico do plano Agenda: sem cobrança, sem criação de lançamentos. */}
          <div style={{position:'relative',marginBottom:'12px'}}>
            <Search size={15} color="#AAA6B3" style={{position:'absolute',left:'14px',top:'50%',transform:'translateY(-50%)',pointerEvents:'none'}}/>
            <input type="text" placeholder={tr("Buscar servico, categoria ou profissional...")} value={busca} onChange={e=>setBusca(e.target.value)}
              style={{width:'100%',background:'rgba(24,16,27,.88)',border:'1.5px solid #302D38',borderRadius:'12px',padding:'11px 16px 11px 42px',fontSize:'13px',color:'#F8F4F7',outline:'none',fontFamily:'inherit',boxSizing:'border-box'}}/>
          </div>
          <div className="fil-sv">
            {FILTROS.map(f=>(<button key={f} onClick={()=>setFiltro(f)} className={`pill${filtro===f?' on':''}`}>{tr(f)}</button>))}
          </div>
          {filtrados.length===0?(
            <div className="crd" style={{padding:'56px 24px',textAlign:'center'}}>
              <div style={{width:'60px',height:'60px',borderRadius:'18px',background:'rgba(201,250,69,0.1)',border:'1px solid rgba(201,250,69,0.22)',display:'flex',alignItems:'center',justifyContent:'center',margin:'0 auto 18px'}}><Sparkles size={26} color="#C9FA45"/></div>
              <p style={{fontSize:'16px',fontWeight:700,color:'#F8F4F7',marginBottom:'8px'}}>{tr("Nenhum servico cadastrado")}</p>
              <p style={{fontSize:'13px',color:'#AAA6B3',lineHeight:1.6,marginBottom:'24px',maxWidth:'380px',margin:'0 auto 24px'}}>{tr("Cadastre um serviço para começar.")}</p>
              <button onClick={()=>{resetForm();setShowForm(true)}} className="btn-p" style={{display:'inline-flex'}}><Plus size={15}/>{tr("Novo servico")}</button>
            </div>
          ):(
            <div style={{display:'flex',flexDirection:'column',gap:'10px'}}>
              {filtrados.map(s=>{
                const profLabel=s.profissional_nome||'Todos os profissionais'
                const ehGratuito=!s.preco||s.preco===0
                return(
                  <div key={s.id} className="crd sv-card" style={{background:s.ativo?'radial-gradient(circle at top left,rgba(201,250,69,0.08),transparent 38%),linear-gradient(145deg,#17151E,#17151E)':'linear-gradient(145deg,rgba(24,16,27,.98),#17151E)',border:`1.5px solid ${s.ativo?'#302D38':'#302D38'}`}}>
                    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:'8px',marginBottom:'10px',flexWrap:'wrap'}}>
                      <div style={{display:'flex',alignItems:'center',gap:'10px',minWidth:0}}>
                        <div style={{width:'38px',height:'38px',borderRadius:'10px',background:'rgba(201,250,69,0.12)',border:'1px solid rgba(201,250,69,0.22)',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}><Sparkles size={18} color="#C9FA45"/></div>
                        <p style={{fontSize:'15px',fontWeight:700,color:'#F8F4F7',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{s.nome}</p>
                      </div>
                      <div style={{display:'flex',gap:'6px',alignItems:'center',flexShrink:0}}>
                        {ehGratuito&&<span style={{fontSize:'10px',fontWeight:700,padding:'3px 8px',borderRadius:'999px',background:'#302D38',color:'#AAA6B3',border:'1px solid #302D38'}}>{tr("Gratuito")}</span>}
                        <span style={{fontSize:'11px',fontWeight:700,padding:'4px 12px',borderRadius:'999px',background:s.ativo?'rgba(34,197,94,.14)':'#302D38',color:s.ativo?'#22C55E':'#AAA6B3',border:`1px solid ${s.ativo?'rgba(34,197,94,.28)':'#302D38'}`}}>{s.ativo?tr("Ativo"):tr("Inativo")}</span>
                      </div>
                    </div>
                    {!ehGratuito&&<p style={{fontSize:'20px',fontWeight:800,color:'#C9FA45',marginBottom:'8px'}}>{fBRL(s.preco||0)}</p>}
                    <div style={{display:'flex',flexWrap:'wrap',gap:'6px',marginBottom:'12px'}}>
                      {s.duracao&&<span style={{fontSize:'11px',color:'#AAA6B3',background:'rgba(255,255,255,.05)',border:'1px solid rgba(255,255,255,.07)',borderRadius:'6px',padding:'3px 10px'}}>{typeof s.duracao==='number'?s.duracao+' min':String(s.duracao).includes('min')?s.duracao:s.duracao+' min'}</span>}
                      {s.categoria&&<span style={{fontSize:'11px',color:'#AAA6B3',background:'rgba(255,255,255,.05)',border:'1px solid rgba(255,255,255,.07)',borderRadius:'6px',padding:'3px 10px'}}>{s.categoria}</span>}
                      <span style={{fontSize:'11px',color:'#AAA6B3',background:'rgba(255,255,255,.05)',border:'1px solid rgba(255,255,255,.07)',borderRadius:'6px',padding:'3px 10px'}}>{s.profissionais_ids?.length ? `${s.profissionais_ids.length} · ${tr("Profissionais")}` : tr(profLabel)}</span>
                      {s.descricao&&<span style={{fontSize:'11px',color:'#AAA6B3',fontStyle:'italic'}}>{s.descricao}</span>}
                    </div>
                    <div className="sv-acoes">
                      <button onClick={()=>abrirEditar(s)} style={{height:'36px',padding:'0 14px',background:'rgba(24,16,27,.85)',border:'1px solid #302D38',borderRadius:'8px',fontSize:'12px',fontWeight:600,color:'#F8F4F7',cursor:'pointer',fontFamily:'inherit',display:'flex',alignItems:'center',gap:'4px',whiteSpace:'nowrap'}}><Pencil size={13}/>{tr("Editar")}</button>
                      <button onClick={()=>toggleAtivo(s)} style={{height:'36px',padding:'0 14px',background:'rgba(24,16,27,.85)',border:'1px solid #302D38',borderRadius:'8px',fontSize:'12px',fontWeight:600,color:'#F8F4F7',cursor:'pointer',fontFamily:'inherit',display:'flex',alignItems:'center',gap:'4px',whiteSpace:'nowrap'}}><Power size={13}/>{s.ativo?tr("Desativar"):tr("Ativar")}</button>
                      <button className="sv-excluir" onClick={()=>excluir(s.id)} style={{height:'36px',padding:'0 14px',background:'rgba(24,16,27,.85)',border:'1px solid #302D38',borderRadius:'8px',color:'#F8F4F7',cursor:'pointer',fontFamily:'inherit',display:'flex',alignItems:'center',justifyContent:'center',gap:'4px',fontSize:'12px',fontWeight:600}}><Trash2 size={13}/>{tr("Excluir")}</button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
          {financeiroCentral ? <Link href="/painel/financeiro" className="crd" style={{display:'flex',alignItems:'center',gap:12,padding:16,marginBottom:24,color:'#F8F4F7',textDecoration:'none',fontSize:13,fontWeight:600}}><Wallet size={20} color="#C9FA45" style={{flexShrink:0}}/><span style={{flex:1,minWidth:0}}>{texto42(idioma,'open')}</span><span aria-hidden="true">›</span></Link> : <details className="crd mp41-extra" style={{padding:'20px',marginBottom:24,border:'1px solid rgba(201,250,69,0.22)'}}>
            <summary>{tr("Resumo financeiro dos atendimentos")}</summary><div style={{display:'flex',alignItems:'center',gap:10,marginBottom:12}}>
              <Wallet size={20} color="#C9FA45"/>
              <div>
                
                <p style={{color:'#AAA6B3',fontSize:12,marginTop:3}}>{tr("Valores dos procedimentos marcados como realizados. Não representa pagamentos recebidos.")}</p>
              </div>
            </div>
            <div style={{display:'flex',gap:8,flexWrap:'wrap',marginBottom:14}}>
              {([['hoje','Hoje'],['semana','Semana'],['mes','Mês'],['historico','Consultar mês']] as const).map(([chave,rotulo])=>(
                <button key={chave} type="button" onClick={()=>setFinPeriodo(chave)} className={'pill'+(finPeriodo===chave?' on':'')} style={{borderRadius:9}}>{tr(rotulo)}</button>
              ))}
            </div>
            {finPeriodo==='historico'&&(
              <div style={{maxWidth:310,marginBottom:14}}>
                <label htmlFor="fin-mes" className="lbl">{tr("Mês e ano (últimos 24 meses)")}</label>
                <select id="fin-mes" className="inp" value={finMes} onChange={e=>setFinMes(e.target.value)}>
                  {mesesHistorico.map(m=><option key={m.valor} value={m.valor}>{m.rotulo}</option>)}
                </select>
              </div>
            )}
            {finErro?<p role="alert" style={{fontSize:13,color:'#FCA5A5'}}>{tr(finErro)}</p>:finCarregando?<p style={{fontSize:13,color:'#AAA6B3'}}>{tr("Consultando atendimentos...")}</p>:(
              <>
                <div className="fg2" style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,marginBottom:14}}>
                  <div style={{background:'rgba(34,197,94,.07)',border:'1px solid rgba(34,197,94,.20)',padding:16,borderRadius:12}}>
                    <p className="lbl">{tr("Atendimentos realizados")}</p><p style={{fontSize:26,fontWeight:800,color:'#4ADE80'}}>{finRealizados.length}</p>
                  </div>
                  <div style={{background:'rgba(201,250,69,0.09)',border:'1px solid rgba(201,250,69,0.22)',padding:16,borderRadius:12}}>
                    <p className="lbl">{tr("Valor dos serviços realizados")}</p><p style={{fontSize:26,fontWeight:800,color:'#C9FA45'}}>{fBRL(finTotal)}</p>
                  </div>
                </div>
                {finRealizados.length===0?<p style={{fontSize:13,color:'#AAA6B3'}}>{tr("Nenhum atendimento realizado neste período.")}</p>:(
                  <div style={{overflowX:'auto'}}>
                    <table style={{width:'100%',borderCollapse:'collapse',fontSize:13,color:'#F8F4F7'}}>
                      <thead><tr style={{color:'#AAA6B3',textAlign:'left',borderBottom:'1px solid #302D38'}}><th style={{padding:'10px 8px'}}>{tr("Procedimento")}</th><th style={{padding:'10px 8px',textAlign:'center'}}>{tr("Qtd.")}</th><th style={{padding:'10px 8px',textAlign:'right'}}>{tr("Valor")}</th></tr></thead>
                      <tbody>{Array.from(finGrupos.entries()).sort((a,b)=>a[1].nome.localeCompare(b[1].nome)).map(([chave,g])=>(
                        <tr key={chave} style={{borderBottom:'1px solid #302D38'}}><td style={{padding:'10px 8px'}}>{g.nome}</td><td style={{padding:'10px 8px',textAlign:'center'}}>{g.qtd}</td><td style={{padding:'10px 8px',textAlign:'right'}}>{fBRL(g.total)}{g.semValor>0?' *':''}</td></tr>
                      ))}</tbody>
                    </table>
                  </div>
                )}
                {finPrecoCatalogo>0&&<p style={{fontSize:11,color:'#FCD34D',marginTop:12}}>{tr("Atenção:")} {finPrecoCatalogo}{tr("atendimento(s) usam o preço atual do cadastro do serviço. Alterações de preço podem modificar esses totais históricos; não são valores congelados na data do atendimento.")}</p>}
                {finSemValor>0&&<p style={{fontSize:11,color:'#FCD34D',marginTop:8}}>* {finSemValor}{tr("atendimento(s) sem valor registrado não foram somados. O total monetário é parcial.")}</p>}
              </>
            )}
          </details>}

        </div></div>
      </div>
    </div>
  )
}
