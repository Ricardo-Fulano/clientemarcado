'use client'
import {useCallback,useEffect,useRef,useState,type ReactNode} from 'react'
import {Link2,LayoutGrid,Play,ShoppingBag,FileText} from 'lucide-react'
import {supabase} from '../lib/supabase'
import {emPreviaInterna43} from '../lib/preview-interna-43'
import {slugSocialText,type SlugSocialKey} from '../lib/mp3/slug-social-copy'
import {FeedImage,marketLabel,type FeedProduct} from './MP3FeedMedia'
import {inspectProductUrl} from '../lib/mp3/commerce-url'
import {mediaText} from '../lib/mp3/feed-media-copy'
import {normalizarIdioma,IDIOMAS} from '../lib/i18n-global/idiomas'
import MP3SlugViewer from './MP3SlugViewer'
import type {SocialStats} from './MP3SocialActions'
import './mp3-slug-social.css'
type Post={id:string;title:string;body:string;created_at:string;video_url:string|null;has_image:boolean;discoverable:boolean;product:FeedProduct|null;} & SocialStats
type Snapshot={visible:true;own:boolean;followed:boolean;followers:number;following:number;items:Post[];hasMore:boolean}
type Cursor={before:string;beforeId:string}
export default function MP3SlugSocial({slug,idioma,buttonText,authorName,authorAvatar,enabled,children}:{slug:string;idioma:string;buttonText:string;authorName?:string;authorAvatar?:string;enabled:boolean;children:ReactNode}){
 const [state,setState]=useState<Snapshot|null>(null),[tab,setTab]=useState<'links'|'posts'>('links'),[opened,setOpened]=useState<string|null>(null),[busy,setBusy]=useState(false),[loading,setLoading]=useState(false),[error,setError]=useState(false),[refresh,setRefresh]=useState(0),[cursors,setCursors]=useState<(Cursor|null)[]>([null])
 const identity=useRef<string|null>(null),mutation=useRef(false),epoch=useRef(0),sources=useRef(new Map<string,string>())
 const rememberSource=useCallback((id:string,src:string)=>{if(src)sources.current.set(id,src);else sources.current.delete(id)},[])
 const t=(key:SlugSocialKey)=>slugSocialText(idioma,key),cursor=cursors[cursors.length-1]
 useEffect(()=>{if(!enabled||emPreviaInterna43())return;let active=true;const abort=new AbortController();const version=++epoch.current
  setLoading(true);setError(false);setOpened(null)
  async function load(){try{const {data:{session}}=await supabase.auth.getSession();if(!active||version!==epoch.current)return;identity.current=session?.user.id??null;if(!session){setState(null);setTab('links');return}
   const res=await fetch('/api/mp3/slug-social',{method:'POST',cache:'no-store',signal:abort.signal,headers:{Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({slug,...cursor})})
   const data=await res.json();if(!active||version!==epoch.current)return;if(res.ok&&data.ok===true&&data.visible===true)setState(data as Snapshot);else{setState(null);setTab('links')}
  }catch{if(active&&version===epoch.current){setState(null);setTab('links')}}finally{if(active&&version===epoch.current)setLoading(false)}}
  const {data:{subscription}}=supabase.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT'||(event==='SIGNED_IN'&&identity.current!==session?.user.id)){++epoch.current;abort.abort();identity.current=null;setState(null);setTab('links');setOpened(null);setBusy(false);setError(false);setCursors([null]);setRefresh(v=>v+1)}})
  void load();return()=>{active=false;abort.abort();subscription.unsubscribe();++epoch.current}
 },[slug,refresh,cursor,enabled])
 async function follow(){if(!state||state.own||mutation.current||loading)return;mutation.current=true;setBusy(true);setError(false);const version=epoch.current
  try{const {data:{session}}=await supabase.auth.getSession();if(!session||session.user.id!==identity.current||version!==epoch.current)throw Error()
   const r=await fetch('/api/mp3/explore',{method:'POST',cache:'no-store',headers:{Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({op:state.followed?'unfollow':'follow',slug})});const d=await r.json();if(!r.ok||d.ok!==true)throw Error();if(version===epoch.current){setState(null);setTab('links');setCursors([null]);setRefresh(v=>v+1)}
  }catch{if(version===epoch.current)setError(true)}finally{mutation.current=false;if(version===epoch.current)setBusy(false)}}
 const format=(n:number)=>Number(n).toLocaleString(idioma),showPosts=enabled&&!!state&&tab==='posts',selected=state?.items.find(p=>p.id===opened),selectedIndex=state?.items.findIndex(p=>p.id===opened)??-1
 const viewerEpoch=epoch.current
 function updateReaction(id:string,stats:SocialStats){if(epoch.current!==viewerEpoch)return;setState(old=>old?{...old,items:old.items.map(p=>p.id===id?{...p,...stats}:p)}:old)}
 function move(delta:number){const p=state?.items[selectedIndex+delta];if(p)setOpened(p.id)}
 function next(){const last=state?.items[state.items.length-1];if(last&&!loading){setOpened(null);setLoading(true);setCursors(v=>[...v,{before:last.created_at,beforeId:last.id}])}}
 return <>
  {enabled&&state&&<section className="mp3-slug-social" aria-label={t('posts')}>
   <div className="mp3-ss-bar"><div className="mp3-ss-counts"><span><strong>{format(state.followers)}</strong> {t('followers')}</span><span><strong>{format(state.following)}</strong> {t('following')}</span></div>
    {!state.own&&<button type="button" className={'mp3-ss-action'+(state.followed?'':' mp3-ss-primary')} style={!state.followed?{color:buttonText}:undefined} disabled={busy||loading} aria-pressed={state.followed} onClick={()=>void follow()}>{busy?t('loading'):state.followed?t('unfollow'):t('follow')}</button>}
   </div>
   {error&&<p role="alert">{t('error')}</p>}
   <nav className="mp3-ss-tabs" aria-label={t('posts')}><button type="button" aria-pressed={tab==='links'} onClick={()=>{setTab('links');setOpened(null)}}><Link2 size={18}/>{t('links')}</button><button type="button" aria-pressed={tab==='posts'} onClick={()=>setTab('posts')}><LayoutGrid size={18}/>{t('posts')}</button></nav>
  </section>}
  {!showPosts&&children}
  {showPosts&&state&&<section className="mp3-slug-social mp3-ss-content" aria-label={t('posts')} aria-busy={loading}>
   {loading?<p role="status">{t('loading')}</p>:state.items.length===0?<p>{t('empty')}</p>:<><div className="mp3-ss-grid">{state.items.map(p=><SlugTile key={p.id} post={p} locale={idioma} open={()=>setOpened(p.id)} remember={rememberSource}/>)}</div>
   {selected&&identity.current&&<MP3SlugViewer key="slug-viewer" post={selected} actor={identity.current} slug={slug} locale={idioma} name={authorName||slug} avatar={authorAvatar} own={state.own} imageSrc={sources.current.get(selected.id)||''} close={()=>setOpened(null)} onReaction={updateReaction} previous={selectedIndex>0?()=>move(-1):undefined} next={selectedIndex<state.items.length-1?()=>move(1):undefined}/>}

   </>}
   <div className="mp3-ss-pages">{cursors.length>1&&<button type="button" className="mp3-ss-action" disabled={loading} onClick={()=>{setLoading(true);setOpened(null);setCursors(v=>v.slice(0,-1))}}>{t('previous')}</button>}{state.hasMore&&<button type="button" className="mp3-ss-action" disabled={loading} onClick={next}>{t('next')}</button>}</div>
  </section>}
 </>
}

// B104B: presentation only; retain the original price and author URL in the post.
function tileOfferPrice(price:FeedProduct['price'],locale:string){
 const raw=typeof price==='string'?price.trim():''
 const i=IDIOMAS.indexOf(normalizarIdioma(locale))
 if(!raw)return ['Consulte o preço na loja','Check price at the store','Consulta el precio en la tienda','Voir le prix en boutique','Preis im Shop prüfen','Verifica il prezzo nel negozio'][i]
 // Only collapse an unambiguous, ascending BRL range; preserve all other price formats.
 const m=raw.match(/^(R\$\s*(?:\d{1,3}(?:\.\d{3})+|\d+),\d{2})\s*[-–—]\s*(R\$\s*(?:\d{1,3}(?:\.\d{3})+|\d+),\d{2})$/)
 if(!m)return raw
 const cents=(v:string)=>Number(v.replace(/[^0-9]/g,''))
 if(!Number.isSafeInteger(cents(m[1]))||!Number.isSafeInteger(cents(m[2]))||cents(m[1])<=0||cents(m[1])>=cents(m[2]))return raw
 return ['A partir de','From','Desde','À partir de','Ab','Da'][i]+' '+m[1]
}
function SlugTile({post:p,locale,open,remember}:{post:Post;locale:string;open:()=>void;remember:(id:string,src:string)=>void}){
 const onSource=useCallback((src:string)=>remember(p.id,src),[p.id,remember]);const t=(key:SlugSocialKey)=>slugSocialText(locale,key)
 const product=p.product&&inspectProductUrl(p.product.url)?.market===p.product.marketplace?p.product:null
 const label=product?.title||p.title||t('open')
 return <article className={"mp3-ss-tile"+(product?" mp3-ss-offer-tile":"")}>
  {p.product?.offerImage?<div className="feed-image-frame"><button type="button" className="mp3-ss-image-open" aria-label={t('open')+' — '+p.title} onClick={open}><img src={p.product.offerImage} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={e=>{e.currentTarget.hidden=true}}/></button></div>:p.has_image?<FeedImage id={p.id} locale={locale} openLabel={t('open')+' — '+p.title} onOpen={open} onSource={onSource}/>:<button type="button" className="mp3-ss-placeholder" aria-label={t('open')+' — '+p.title} onClick={open}>{p.video_url?<Play/>:p.product?<ShoppingBag/>:<FileText/>}<span>{p.title}</span></button>}
  {product?<button className="mp3-ss-offer-info" type="button" aria-label={t('open')+' — '+label+' — '+tileOfferPrice(product.price,locale)} onClick={open}>
   <span className="mp3-ss-offer-market">{marketLabel(product.marketplace,locale)}</span>
   <strong className="mp3-ss-offer-title" title={label}>{label}</strong>
   <span className="mp3-ss-offer-price" title={product.price||undefined}>{tileOfferPrice(product.price,locale)}</span>
   {product.price&&<small className="mp3-ss-offer-note">{mediaText(locale,'price')}</small>}
  </button>:(p.has_image||p.product?.offerImage)&&<button className="mp3-ss-tile-title" type="button" aria-label={t('open')+' — '+p.title} onClick={open}>{p.title||t('open')}</button>}
 </article>
}
