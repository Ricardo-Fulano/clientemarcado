'use client'
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import PainelSidebar from '@/app/components/PainelSidebar'
import { useIdiomaGlobal } from '@/app/components/IdiomaProviderGlobal'
import { texto42, type Chave42 } from '@/app/lib/i18n-global/financeiro-42'
import { supabase } from '@/app/lib/supabase'
import { ehPlanoComGestao } from '@/app/lib/planos'
import './financeiro-42.css'

type Periodo = 'today'|'week'|'month'|'year'|'custom'
type Linha = {id:string; data_hora:string; status:string|null; valor:unknown; servico_id:string|null; profissional_id:string|null; servicos?:{nome?:string;preco?:unknown}|null; profissionais?:{nome?:string}|null}
type Origem = 'recorded'|'catalog'|'noValue'
const finalizados = new Set(['realizado','concluido','concluído','finalizado','finalizada'])
const status = (a:Linha) => String(a.status||'').trim().toLowerCase()
const mesLocal = () => {const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`}
function intervalo(p:Periodo, mes:string) {
 const now=new Date(); const dia=new Date(now.getFullYear(),now.getMonth(),now.getDate()); let ini=new Date(dia), fim=new Date(dia)
 if(p==='today') fim.setDate(fim.getDate()+1)
 else if(p==='week'){ini.setDate(ini.getDate()-((ini.getDay()+6)%7));fim=new Date(ini);fim.setDate(fim.getDate()+7)}
 else if(p==='year'){ini=new Date(now.getFullYear(),0,1);fim=new Date(now.getFullYear()+1,0,1)}
 else {const [a,m]=p==='custom'?mes.split('-').map(Number):[now.getFullYear(),now.getMonth()+1];ini=new Date(a,m-1,1);fim=new Date(a,m,1)}
 return {ini,fim}
}
function numero(v:unknown):number|null {if((typeof v!=='number'&&typeof v!=='string')||String(v).trim()==='')return null;const n=Number(v);return Number.isFinite(n)&&n>=0?n:null}
function valor(a:Linha):{n:number|null;origem:Origem}{const v=numero(a.valor);if(v!==null)return {n:v,origem:'recorded'};const c=numero(a.servicos?.preco);return {n:c,origem:c===null?'noValue':'catalog'}}
function csvCell(v:unknown){let s=String(v??'');if(/^[\s]*[=+\-@\t\r\n]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}
function chave(a:Linha,tipo:'service'|'professional'){return (tipo==='service'?a.servico_id:a.profissional_id)||'__unknown__'}
export default function Financeiro(){
 const {idioma}=useIdiomaGlobal();const t=(k:Chave42)=>texto42(idioma,k)
 const [periodo,setPeriodo]=useState<Periodo>('month'),[mes,setMes]=useState(mesLocal),[retry,setRetry]=useState(0)
 const [servico,setServico]=useState(''),[prof,setProf]=useState(''),[limite,setLimite]=useState(12)
 const [resultado,setResultado]=useState<{key:string;estado:'loading'|'erro'|'ok'|'access';linhas:Linha[]}>({key:'',estado:'loading',linhas:[]})
 const datas=useMemo(()=>intervalo(periodo,mes),[periodo,mes,retry]);const key=`${datas.ini.toISOString()}|${datas.fim.toISOString()}|${retry}`
 const estado=resultado.key===key?resultado.estado:'loading';const linhas=resultado.key===key&&estado==='ok'?resultado.linhas:[]
 useEffect(()=>{let alive=true;setResultado({key,estado:'loading',linhas:[]});setServico('');setProf('');setLimite(12)
  async function load(){try{
   const {data:{user},error:ae}=await supabase.auth.getUser();if(ae||!user)throw Error()
   const {data:p,error:pe}=await supabase.from('perfis').select('plano_tipo').eq('user_id',user.id).maybeSingle();if(pe||!p)throw Error()
   if(!ehPlanoComGestao(p.plano_tipo)){if(alive)setResultado({key,estado:'access',linhas:[]});return}
   const todos:Linha[]=[];const lote=500
   for(let offset=0;;offset+=lote){
    const {data,error}=await supabase.from('agendamentos').select('id,data_hora,status,valor,servico_id,profissional_id,servicos(nome,preco),profissionais(nome)').eq('user_id',user.id).gte('data_hora',datas.ini.toISOString()).lt('data_hora',datas.fim.toISOString()).order('id').range(offset,offset+lote-1)
    if(error)throw Error();if(!alive)return;const rows=(data||[]) as unknown as Linha[];todos.push(...rows);if(rows.length<lote)break
   }
   if(alive)setResultado({key,estado:'ok',linhas:todos})
  }catch{if(alive)setResultado({key,estado:'erro',linhas:[]})}}void load();return()=>{alive=false}
 },[key,datas])
 const moeda=(v:number)=>new Intl.NumberFormat(idioma,{style:'currency',currency:'BRL'}).format(v)
 const fmt=(d:Date,opts:Intl.DateTimeFormatOptions)=>new Intl.DateTimeFormat(idioma,opts).format(d)
 const nome=(a:Linha,tipo:'service'|'professional')=>(tipo==='service'?a.servicos?.nome:a.profissionais?.nome)||t('unknown')
 const opcoes=(tipo:'service'|'professional')=>Array.from(new Map(linhas.map(a=>[chave(a,tipo),nome(a,tipo)])).entries()).sort((a,b)=>a[1].localeCompare(b[1],idioma))
 const filtradas=linhas.filter(a=>(!servico||chave(a,'service')===servico)&&(!prof||chave(a,'professional')===prof))
 const concluidas=filtradas.filter(a=>finalizados.has(status(a))).sort((a,b)=>Date.parse(b.data_hora)-Date.parse(a.data_hora)||a.id.localeCompare(b.id))
 const itens=concluidas.map(a=>({a,...valor(a)}));const conhecidos=itens.filter(a=>a.n!==null).length;const total=itens.reduce((s,a)=>s+(a.n??0),0)
 const estimados=itens.filter(a=>a.origem==='catalog').length, faltantes=itens.length-conhecidos, compareceram=filtradas.filter(a=>status(a)==='compareceu').length
 const parcial=estimados>0||faltantes>0
 const grupos=(tipo:'service'|'professional')=>{const m=new Map<string,{nome:string;qtd:number;total:number;conhecidos:number}>();for(const i of itens){const k=chave(i.a,tipo);const g=m.get(k)||{nome:nome(i.a,tipo),qtd:0,total:0,conhecidos:0};g.qtd++;g.total+=i.n??0;if(i.n!==null)g.conhecidos++;m.set(k,g)}return Array.from(m.entries()).sort((a,b)=>b[1].qtd-a[1].qtd||b[1].total-a[1].total)}
 const barras=Array.from({length:periodo==='today'?4:periodo==='week'?7:periodo==='year'?12:Math.ceil((new Date(datas.ini.getFullYear(),datas.ini.getMonth()+1,0).getDate())/7)},(_,i)=>{const d=new Date(datas.ini);if(periodo==='year')d.setMonth(i);else if(periodo==='today')d.setHours(i*6);else d.setDate(d.getDate()+i*(periodo==='week'?1:7));return {rotulo:fmt(d,periodo==='today'?{hour:'2-digit',minute:'2-digit'}:periodo==='year'?{month:'short'}:periodo==='week'?{weekday:'short'}:{day:'numeric',month:'numeric'}),n:0,known:0}})
 for(const i of itens){const d=new Date(i.a.data_hora);const idx=periodo==='today'?Math.floor(d.getHours()/6):periodo==='year'?d.getMonth():periodo==='week'?(d.getDay()+6)%7:Math.floor((d.getDate()-1)/7);if(barras[idx]&&i.n!==null){barras[idx].n+=i.n;barras[idx].known++}}
 const max=Math.max(1,...barras.map(b=>b.n));const fimIncl=new Date(datas.fim);fimIncl.setDate(fimIncl.getDate()-1);const periodoTexto=fmt(datas.ini,{dateStyle:'medium'})+(periodo==='today'?'':' – '+fmt(fimIncl,{dateStyle:'medium'}))
 function exportar(){if(estado!=='ok'||!itens.length)return;const rows=[[t('date'),t('service'),t('professional'),t('value')+' (BRL)',t('source')],...itens.map(i=>[fmt(new Date(i.a.data_hora),{dateStyle:'short',timeStyle:'short'}),nome(i.a,'service'),nome(i.a,'professional'),i.n===null?'':i.n.toFixed(2).replace('.',idioma==='en-US'?'.':','),t(i.origem)])];const blob=new Blob(['\ufeff'+rows.map(r=>r.map(csvCell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='minipage-financeiro-'+mesLocal()+'.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 const resumo=(tipo:'service'|'professional')=><section className="mp42-card"><h2>{t(tipo==='service'?'byservice':'byprofessional')}</h2>{!itens.length?<p className="mp42-muted">{t('empty')}</p>:<div className="mp42-rank">{grupos(tipo).map(([k,g])=><div className="mp42-rank-item" key={k}><div><strong>{g.nome}</strong><small>{g.qtd} · {t('count')}</small></div><strong>{g.conhecidos?moeda(g.total):'—'}</strong><div className="mp42-track"><span style={{width:`${100*g.qtd/Math.max(1,itens.length)}%`}}/></div></div>)}</div>}</section>
 return <div className="mp42"><PainelSidebar tituloMobile={t('title')}/><main className="psb-main"><div className="mp42-wrap">
 <header className="mp42-header"><div><Link href="/painel/agendamentos" className="mp42-back">← {t('back')}</Link><h1>{t('title')}</h1><p>{t('subtitle')}</p></div><button className="mp42-button" disabled={estado!=='ok'||!itens.length} onClick={exportar}>{t('export')}</button></header>
 <div className="mp42-toolbar"><div className="mp42-period" role="group" aria-label={t('filters')}>{(['today','week','month','year','custom'] as Periodo[]).map(p=><button key={p} type="button" aria-pressed={periodo===p} onClick={()=>{setPeriodo(p);setLimite(12)}}>{t(p)}</button>)}</div>{periodo==='custom'&&<label className="mp42-field">{t('custom')}<input type="month" value={mes} onChange={e=>{if(/^\d{4}-(0[1-9]|1[0-2])$/.test(e.target.value)&&Number(e.target.value.slice(0,4))>=1000)setMes(e.target.value)}}/></label>}<p className="mp42-muted">{periodoTexto}</p></div>
 {estado==='loading'?<p role="status" className="mp42-card">{t('loading')}</p>:estado==='access'?<div className="mp42-card"><p>{t('access')}</p><Link className="mp42-back" href="/painel/plano">{t('plans')}</Link></div>:estado==='erro'?<div className="mp42-card" role="alert"><p>{t('error')}</p><button className="mp42-button" onClick={()=>setRetry(x=>x+1)}>{t('retry')}</button></div>:<>
 <details className="mp42-filters"><summary>{t('filters')}{(servico||prof)?' •':''}</summary><div className="mp42-filter-grid"><label className="mp42-field">{t('service')}<select value={servico} onChange={e=>{setServico(e.target.value);setLimite(12)}}><option value="">{t('all')}</option>{opcoes('service').map(([k,n])=><option key={k} value={k}>{n}</option>)}</select></label><label className="mp42-field">{t('professional')}<select value={prof} onChange={e=>{setProf(e.target.value);setLimite(12)}}><option value="">{t('all')}</option>{opcoes('professional').map(([k,n])=><option key={k} value={k}>{n}</option>)}</select></label><button className="mp42-button" onClick={()=>{setServico('');setProf('');setLimite(12)}}>{t('clear')}</button></div></details>
 <section className="mp42-card mp42-hero"><p className="mp42-muted">{t('revenue')}</p><strong className="mp42-total">{conhecidos||!itens.length?moeda(total):'—'}</strong>{parcial&&<span className="mp42-warning">{t('partial')}</span>}<p className="mp42-muted">{t('known')}</p><div className="mp42-kpis"><div><small>{t('completed')}</small><strong>{itens.length}</strong></div><div><small>{t('average')}</small><strong>{conhecidos?moeda(total/conhecidos):'—'}</strong></div></div>{(parcial||compareceram>0)&&<div className="mp42-notes">{estimados>0&&<p>{estimados} · {t('estimated')}</p>}{faltantes>0&&<p>{faltantes} · {t('missing')}</p>}{compareceram>0&&<p>{compareceram} · {t('attendance')}</p>}</div>}</section>
 {!!itens.length&&<section className="mp42-card"><h2>{t('trend')}</h2><div className="mp42-chart">{barras.map((b,i)=><div className="mp42-chart-col" key={i}><small>{b.known?moeda(b.n):'—'}</small><div className="mp42-bar-space"><span style={{height:`${b.n/max*100}%`}}/></div><small>{b.rotulo}</small></div>)}</div></section>}
 <div className="mp42-summary-grid">{resumo('service')}{resumo('professional')}</div>
 <section className="mp42-card"><h2>{t('history')}</h2>{!itens.length?<p className="mp42-muted">{t('empty')}</p>:<><div className="mp42-history">{itens.slice(0,limite).map(i=><div className="mp42-history-row" key={i.a.id}><div><strong>{nome(i.a,'service')}</strong><small>{nome(i.a,'professional')} · {fmt(new Date(i.a.data_hora),{dateStyle:'short',timeStyle:'short'})}</small></div><div><strong>{i.n===null?'—':moeda(i.n)}</strong><small className={i.origem==='recorded'?'':'mp42-warning'}>{t(i.origem)}</small></div></div>)}</div>{itens.length>limite&&<button className="mp42-button mp42-more" onClick={()=>setLimite(n=>n+12)}>{t('more')} ({itens.length-limite})</button>}</>}</section><p className="mp42-muted">{t('currency')}</p>
 </>}
 </div></main></div>
}
