import { ofertaTextos,type OfertaPublica } from '../lib/oferta-publica'
import type { Idioma } from '../lib/i18n-publico'

export default function OfertaPublicaPiloto({oferta:o,idioma}:{oferta:OfertaPublica,idioma:Idioma}){
 const t=ofertaTextos[idioma]
 return <main style={{minHeight:'100dvh',background:'#0B0A10',color:'#FFFFFF',padding:'24px 16px',display:'grid',placeItems:'center'}}>
  <article style={{width:'100%',maxWidth:420,background:'#17141D',border:'1px solid #39333F',borderRadius:20,overflow:'hidden'}}>
   <header style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'16px 20px',fontWeight:700}}><span>MiniPage <span style={{color:'#C9FA45'}}>Pro</span></span><span style={{fontSize:13,color:'#BDB7C6'}}>{o.shop}</span></header>
   {o.image&&<img src={o.image} alt={o.title} referrerPolicy="no-referrer" style={{display:'block',width:'100%',maxHeight:340,objectFit:'contain',background:'#0B0A10'}}/>}
   <div style={{padding:20,display:'grid',gap:12}}>
    <h1 style={{fontSize:20,lineHeight:1.3,margin:0,overflowWrap:'anywhere'}}>{o.title}</h1>
    {o.price?<strong style={{fontSize:26,color:'#C9FA45'}}>{o.price}</strong>:<p style={{color:'#BDB7C6',fontSize:14}}>{t.priceMissing}</p>}
    <a href={o.url} rel="sponsored noopener noreferrer" referrerPolicy="no-referrer" style={{display:'block',textAlign:'center',background:'#C9FA45',color:'#0B0A10',fontWeight:800,padding:'14px 12px',borderRadius:12,textDecoration:'none'}}>{t.buy} · {o.shop}</a>
    <small style={{color:'#BDB7C6',lineHeight:1.5}}>{t.disclosure}{o.price&&<> · {t.note}</>}</small>
    <a href={'/'+encodeURIComponent(o.slug)} style={{color:'#FFFFFF',fontSize:14,textAlign:'center'}}>{t.back}</a>
   </div>
  </article>
 </main>
}
