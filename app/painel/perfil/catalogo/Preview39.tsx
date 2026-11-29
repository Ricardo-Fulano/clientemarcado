'use client'
import { getTema, resolverTema } from '../../../lib/tema-publico'
import type { Catalogo39 } from '../../../lib/i18n-global/catalogo-39'
export function price39(it:any){
  if(it.preco_exibicao==='nao_mostrar')return ''
  if(it.preco_exibicao==='texto_personalizado')return it.preco_texto_personalizado||''
  if(it.preco==null||it.preco==='')return ''
  const n=Number(String(it.preco).replace(',','.'))
  return Number.isFinite(n)?new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(n):''
}
export function Preview39({perfil,catalogos,itens,t,draft=false}:{perfil:any;catalogos:any[];itens:any[];t:Catalogo39;draft?:boolean}){
 const tema=getTema(resolverTema(perfil?.public_theme||perfil?.tema_publico||perfil?.tema_cor||'modelo2'))
 return <aside className="mp39-card mp39-preview"><h2>{t.preview}</h2><div className="mp39-phone"><div className="mp39-public" style={{background:tema.bg,color:tema.text}}>{perfil?.foto_perfil_url&&<img className="mp39-avatar" src={perfil.foto_perfil_url} alt=""/>}<strong>{perfil?.nome_negocio||''}</strong>{perfil?.slug&&<small style={{color:tema.textMuted}}>@{perfil.slug}</small>}{catalogos.filter(c=>c?.ativo).map(c=>{const produtos=itens.filter(it=>it.catalogo_id===c.id&&it.ativo);if(!produtos.length)return null;return <section key={c.id} className="mp39-public-section"><strong>{c.titulo}</strong>{c.subtitulo&&<div style={{fontSize:12,color:tema.textMuted}}>{c.subtitulo}</div>}<div className="mp39-public-items">{produtos.map(it=><div key={it.id} className="mp39-public-card" style={{background:tema.card,borderColor:tema.cardBorder}}><div className="mp39-public-image">{it.imagem_url&&<img src={it.imagem_url} alt=""/>}</div><div><strong>{it.titulo||t.untitled}</strong>{price39(it)&&<div style={{color:tema.accent}}>{price39(it)}</div>}{price39(it)&&(it.preco_exibicao||'mostrar')==='mostrar'&&Number(it.preco_anterior)>0&&<del style={{color:tema.textMuted}}>{price39({...it,preco:it.preco_anterior})}</del>}<div style={{fontSize:11,color:tema.textMuted}}>{it.botao_texto||t.more}</div></div></div>)}</div></section>})}</div></div><p className="mp39-note">{draft?t.draft:t.previewNote}</p></aside>
}
