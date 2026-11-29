'use client'
import {getTema,resolverTema} from '../../../lib/tema-publico'
import type {Albuns37} from '../../../lib/i18n-global/albuns-37'
const ratios:Record<string,string>={'1:1':'1/1','4:5':'4/5','3:4':'3/4','16:9':'16/9'}
export function Preview37({perfil,albuns,fotos,t}:{perfil:any;albuns:any[];fotos:any[];t:Albuns37}){
 const tema=getTema(resolverTema(perfil?.public_theme||perfil?.tema_publico||perfil?.tema_cor||'modelo2'))
 const visiveis=albuns.filter(a=>a.ativo!==false&&fotos.some(f=>f.album_id===a.id&&f.ativo&&f.imagem_url))
 return <aside className="mp37-card mp37-preview"><h2>{t.previewTitle}</h2><div className="mp37-phone"><div className="mp37-public" style={{background:tema.bg,color:tema.text}}>{perfil?.foto_perfil_url&&<img className="mp37-avatar" src={perfil.foto_perfil_url} alt=""/>}<strong>{perfil?.nome_negocio||''}</strong>{perfil?.slug&&<small style={{color:tema.textMuted}}>@{perfil.slug}</small>}{visiveis.map(a=><section key={a.id}><strong>{a.titulo}</strong>{a.subtitulo&&<div style={{fontSize:12,color:tema.textMuted}}>{a.subtitulo}</div>}<div className="mp37-public-photos" data-format={a.formato_exibicao==='grade'?'grade':'carrossel'}>{fotos.filter(f=>f.album_id===a.id&&f.ativo&&f.imagem_url).map(f=><img key={f.id} src={f.imagem_url} alt={f.titulo||''} loading="lazy" style={{aspectRatio:ratios[a.proporcao]||'1/1'}}/>)}</div></section>)}{!visiveis.length&&<small style={{color:tema.textMuted}}>{t.noVisible}</small>}</div></div><p className="mp37-note">{t.previewNote}</p></aside>
}
