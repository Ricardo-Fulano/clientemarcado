'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { useIdiomaGlobal } from '@/app/components/IdiomaProviderGlobal'
import { texto41 } from '@/app/lib/i18n-global/gestao-41'
import PainelSidebar from '@/app/components/PainelSidebar'

const G='#C9FA45'
const DIAS=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb']
const INTERVALOS=['15 min','30 min','45 min','1 hora']
const ANTECEDENCIAS=['Sem restrição','1 hora antes','2 horas antes','4 horas antes','1 dia antes']

const CSS=`
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
html,body{overflow-x:hidden;width:100%;max-width:100%;background:#0B0A10}
input,select,textarea{color-scheme:dark}
.pg{background:#0B0A10;min-height:100vh}
.bdy{max-width:820px;margin:0 auto;padding:28px 32px 80px;width:100%}
.crd{background:#17151E;border:1.5px solid #302D38;border-radius:18px;padding:24px}
.lbl{display:block;font-size:11px;font-weight:700;color:#AAA6B3;text-transform:uppercase;letter-spacing:.05em;margin-bottom:6px}
.inp{width:100%;background:rgba(24,16,27,.92);border:1.5px solid #302D38;border-radius:10px;padding:10px 12px;color:#F8F4F7;font-size:13px;font-family:inherit}
.inp:focus{outline:none;border-color:rgba(201,250,69,0.22)}
.fg2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.dia-btn{background:rgba(24,16,27,.9);border:1px solid #302D38;color:#AAA6B3;border-radius:10px;padding:8px 14px;font-size:13px;font-weight:700;cursor:pointer;font-family:inherit}
.dia-btn.on{background:#C9FA45;color:#101010;border-color:transparent}
@media(max-width:767px){.psb-main .bdy{padding:14px 14px 80px!important}.fg2{grid-template-columns:1fr!important}}
.pg .bdy{min-width:0}.pg .crd,.pg .prof-card,.pg .sv-card{min-width:0;box-shadow:none}.pg .btn-p,.pg .btn-s,.pg .pact,.pg .pill{white-space:normal;line-height:1.25;min-height:40px;height:auto;padding-block:9px;text-align:center;justify-content:center}.pg .inp,.pg .srch{min-width:0;max-width:100%}.pg .lbl{text-transform:none;letter-spacing:0;font-size:12px}.pg p,.pg h1,.pg h2,.pg label,.pg summary,.pg span{overflow-wrap:anywhere}.mp41-back{display:inline-flex;gap:6px;align-items:center;color:#AAA6B3;text-decoration:none;font-size:13px;margin-bottom:14px}.mp41-extra{border-top:1px solid #302D38;padding-top:14px;margin:14px 0}.mp41-extra summary{cursor:pointer;color:#F8F4F7;font-size:13px;font-weight:600;line-height:1.4;padding:8px 0}.mp41-extra[open] summary{margin-bottom:14px}.mp41-summary{color:#AAA6B3;font-size:13px;margin:0 0 16px}.pg button:focus-visible,.pg a:focus-visible,.pg summary:focus-visible{outline:2px solid #C9FA45;outline-offset:2px}.pg button:disabled{opacity:.5;cursor:not-allowed}.pg .sv-acoes button,.pg .prof-acts button{white-space:normal!important;min-height:42px;height:auto!important}.pg .prof-card-inner>div{min-width:0}.pg .prof-acts{max-width:100%}.pg .dia-btn{min-height:42px;min-width:42px}.pg .dia-btn.on{background:#C9FA45;color:#101010}.pg .sv-card p{white-space:normal!important}.mp41-hours-row input{min-width:0;width:100%;max-width:100%}.mp41-hours-row{display:grid!important;grid-template-columns:44px minmax(0,1fr) auto minmax(0,1fr);align-items:center}.mp41-toast{max-width:calc(100vw - 24px);white-space:normal!important;overflow-wrap:anywhere}.mp41-footer{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
@media(max-width:600px){.pg .bdy{padding:14px 12px 100px!important}.pg .crd,.pg .prof-card,.pg .sv-card{padding:14px!important}.pg .fg2,.pg .fg3{grid-template-columns:minmax(0,1fr)!important}.pg .prof-card-inner{align-items:flex-start!important}.pg .prof-card-inner>div{width:100%}.pg .prof-card-inner>div:first-child{width:52px}.pg .prof-acts,.pg .sv-acoes{grid-template-columns:repeat(2,minmax(0,1fr))!important}.pg .sv-acoes .sv-excluir{grid-column:1/-1}.pg .pills-row{flex-wrap:wrap!important;overflow:visible!important}.pg .fil-sv{grid-template-columns:repeat(3,minmax(0,1fr))}.pg .fil-sv .pill{height:auto!important;padding:8px 4px;min-height:40px}.pg .dia-btn{padding:8px 10px}.mp41-hours-row{grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:8px!important}.mp41-hours-row>span:first-child{grid-column:1/-1;width:auto!important}.mp41-footer>*{flex:1 1 100%;justify-content:center}.pg .hdr-btns,.pg .topo-r>div:last-child{width:100%}.pg .topo-r .btn-p{width:100%}.pg input[type=time]{font-size:13px}}

`

export default function GerenciarAgenda(){
  const { idioma } = useIdiomaGlobal()
  const tr = (texto: string) => texto41(idioma, texto)
  const [userId,setUserId]=useState('')
  const [nome,setNome]=useState('')
  const [carregando,setCarregando]=useState(true)
  const [salvando,setSalvando]=useState(false)
  const [msg,setMsg]=useState('')

  const [diasAtivos,setDiasAtivos]=useState([false,true,true,true,true,true,true])
  const [horarios,setHorarios]=useState(DIAS.map(()=>({abertura:'08:00',fechamento:'18:00'})))
  const [intervalo,setIntervalo]=useState('30 min')
  const [abertura,setAbertura]=useState('08:00')
  const [fechamento,setFechamento]=useState('18:00')
  const [antecedencia,setAntecedencia]=useState('Sem restrição')

  useEffect(()=>{load()},[])

  async function load(){
    const {data:{user}}=await supabase.auth.getUser()
    if(!user){window.location.href='/login';return}
    setUserId(user.id)
    const {data:p}=await supabase.from('perfis').select('nome_negocio,dias_ativos,horarios,intervalo,abertura_geral,fechamento_geral,antecedencia').eq('user_id',user.id).maybeSingle()
    if(p){
      setNome(p.nome_negocio||'')
      if(p.dias_ativos) setDiasAtivos(p.dias_ativos)
      if(p.horarios) setHorarios(p.horarios)
      if(p.intervalo) setIntervalo(p.intervalo)
      if(p.abertura_geral) setAbertura(p.abertura_geral)
      if(p.fechamento_geral) setFechamento(p.fechamento_geral)
      if(p.antecedencia) setAntecedencia(p.antecedencia)
    }
    setCarregando(false)
  }

  function toggleDia(i:number){setDiasAtivos(prev=>prev.map((v,j)=>j===i?!v:v))}
  function setHor(i:number,campo:'abertura'|'fechamento',val:string){setHorarios(prev=>prev.map((h,j)=>j===i?{...h,[campo]:val}:h))}

  async function salvar(){
    const {data:{user}}=await supabase.auth.getUser()
    if(!user){window.location.href='/login';return}
    if(user.id!==userId){setMsg('A sessão mudou. Recarregue a página antes de salvar.');return}
    setSalvando(true)
    const {error}=await supabase.from('perfis').update({
      dias_ativos:diasAtivos,
      horarios:horarios,
      intervalo:intervalo,
      abertura_geral:abertura,
      fechamento_geral:fechamento,
      antecedencia:antecedencia,
    }).eq('user_id',userId)
    setSalvando(false)
    if(error){setMsg('Erro ao salvar: '+error.message);return}
    setMsg('Agenda salva com sucesso!')
    setTimeout(()=>setMsg(''),3000)
  }

  if(carregando)return(<div style={{minHeight:'100vh',background:'#0B0A10',display:'flex',alignItems:'center',justifyContent:'center',fontFamily:'system-ui'}}><p style={{color:'#AAA6B3',fontSize:'14px'}}>{tr("Carregando...")}</p></div>)

  return(
    <div style={{display:'flex',minHeight:'100vh',background:'#0B0A10',fontFamily:'-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif',overflowX:'hidden',width:'100%'}}>
      <style dangerouslySetInnerHTML={{__html:CSS}}/>
      <PainelSidebar nome={nome} tituloMobile={tr("Agenda")}/>
      <div className="psb-main">
        <div className="pg"><div className="bdy">

          {msg&&(
            <div className="mp41-toast" style={{position:'fixed',top:'20px',left:'50%',transform:'translateX(-50%)',background:msg.includes('rro')?'rgba(239,68,68,.16)':'rgba(34,197,94,.16)',border:`1px solid ${msg.includes('rro')?'rgba(239,68,68,.36)':'rgba(34,197,94,.36)'}`,borderRadius:'10px',padding:'10px 20px',zIndex:99,color:msg.includes('rro')?'#EF4444':'#22C55E',fontSize:'13px',fontWeight:700,backdropFilter:'blur(20px)',whiteSpace:'nowrap'}}>
              {tr(msg)}
            </div>
          )}

          <Link href="/painel/agendamentos" style={{display:'inline-flex',alignItems:'center',gap:'6px',fontSize:'13px',color:'#AAA6B3',textDecoration:'none',marginBottom:'18px'}}><ArrowLeft size={15}/>{tr("Voltar à agenda")}</Link>

          <p style={{fontSize:'22px',fontWeight:800,color:'#F8F4F7',letterSpacing:'-0.02em',marginBottom:'8px'}}>{tr("Agenda e horários")}</p>
          <p style={{fontSize:'13px',color:'#AAA6B3',marginBottom:'24px'}}>{tr("Defina sua disponibilidade.")}</p>

          <div className="crd" style={{marginBottom:'20px'}}>
            <p style={{fontSize:'15px',fontWeight:700,color:'#F8F4F7',marginBottom:'4px'}}>{tr("Dias e horários de atendimento")}</p>
            
            <div style={{display:'flex',gap:'6px',flexWrap:'wrap',marginBottom:'18px'}}>
              {DIAS.map((d,i)=>(
                <button key={d} onClick={()=>toggleDia(i)} aria-pressed={!!diasAtivos[i]} className={`dia-btn${diasAtivos[i]?' on':''}`}>{tr(d)}</button>
              ))}
            </div>
            {DIAS.map((d,i)=>{
              if(!diasAtivos[i])return null
              return(
                <div key={d} className="mp41-hours-row" style={{display:'flex',alignItems:'center',gap:'12px',marginBottom:'10px',padding:'12px 14px',background:'rgba(255,255,255,.03)',borderRadius:'10px',border:'1px solid rgba(255,255,255,.06)',flexWrap:'wrap'}}>
                  <span style={{fontSize:'12px',fontWeight:700,color:'#C9FA45',width:'32px',flexShrink:0}}>{tr(d)}</span>
                  <input type="time" value={horarios[i]?.abertura||'08:00'} onChange={e=>setHor(i,'abertura',e.target.value)} style={{background:'rgba(24,16,27,.88)',border:'1px solid #302D38',borderRadius:'8px',padding:'6px 10px',fontSize:'13px',color:'#F8F4F7',outline:'none',fontFamily:'inherit',cursor:'pointer'}}/>
                  <span style={{fontSize:'12px',color:'#AAA6B3'}}>{tr("até")}</span>
                  <input type="time" value={horarios[i]?.fechamento||'18:00'} onChange={e=>setHor(i,'fechamento',e.target.value)} style={{background:'rgba(24,16,27,.88)',border:'1px solid #302D38',borderRadius:'8px',padding:'6px 10px',fontSize:'13px',color:'#F8F4F7',outline:'none',fontFamily:'inherit',cursor:'pointer'}}/>
                </div>
              )
            })}
          </div>

          <details className="crd mp41-extra">
            <summary>{tr("Configurações da agenda")}</summary>
            
            <div className="fg2" style={{marginBottom:'14px'}}>
              <div><label className="lbl">{tr("Intervalo entre horários")}</label><select className="inp" style={{cursor:'pointer'}} value={intervalo} onChange={e=>setIntervalo(e.target.value)}>{INTERVALOS.map(v=><option key={v} value={v}>{tr(v)}</option>)}</select></div>
              <div><label className="lbl">{tr("Antecedência mínima")}</label><select className="inp" style={{cursor:'pointer'}} value={antecedencia} onChange={e=>setAntecedencia(e.target.value)}>{ANTECEDENCIAS.map(v=><option key={v} value={v}>{tr(v)}</option>)}</select></div>
            </div>
            <div className="fg2">
              <div><label className="lbl">{tr("Abertura geral")}</label><input className="inp" type="time" value={abertura} onChange={e=>setAbertura(e.target.value)}/></div>
              <div><label className="lbl">{tr("Fechamento geral")}</label><input className="inp" type="time" value={fechamento} onChange={e=>setFechamento(e.target.value)}/></div>
            </div>
          </details>

          <button onClick={salvar} disabled={salvando} style={{width:'100%',marginTop:24,background:G,color:'#101010',border:'1px solid rgba(255,255,255,.12)',borderRadius:'14px',height:'52px',fontSize:'15px',fontWeight:800,cursor:salvando?'not-allowed':'pointer',fontFamily:'inherit',boxShadow:'0 12px 32px rgba(201,250,69,0.22),0 0 28px rgba(201,250,69,0.22)',opacity:salvando?.7:1,transition:'all .18s'}}>
            {salvando?tr("Salvando..."):tr("Salvar agenda")}
          </button>

        </div></div>
      </div>
    </div>
  )
}
