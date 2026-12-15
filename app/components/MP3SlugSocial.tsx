'use client'
import {useCallback,useEffect,useRef,useState,type ReactNode} from 'react'
import {Link2,LayoutGrid,Play,ShoppingBag,MessageCircle,Bookmark,Share2,ExternalLink,Lock,Ellipsis} from 'lucide-react'
import {supabase} from '../lib/supabase'
import {emPreviaInterna43} from '../lib/preview-interna-43'
import {slugSocialText,type SlugSocialKey} from '../lib/mp3/slug-social-copy'
import {FeedImage,FeedAvatar,marketLabel,type FeedProduct} from './MP3FeedMedia'
import {inspectProductUrl} from '../lib/mp3/commerce-url'
import {mediaText} from '../lib/mp3/feed-media-copy'
import {composerTitle} from '../lib/mp3/composer-copy'
import {normalizarIdioma,IDIOMAS} from '../lib/i18n-global/idiomas'
import MP3SlugViewer from './MP3SlugViewer'
import {ReactionButton,CommentRow,CommentComposer,type SocialStats,type SocialComment,type Reaction} from './MP3SocialActions'
import {feedText} from '../lib/mp3/feed-copy'
import {premiumText} from '../lib/mp3/premium-copy'
import {shareText} from '../lib/mp3/share-copy'
import {reportReasons} from '../lib/mp3/feed-input'
import MP3Share from './MP3Share'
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
   {loading?<p role="status">{t('loading')}</p>:state.items.length===0?<p>{t('empty')}</p>:<><div className="mp3-ss-grid b130m-slug-feed">{state.items.map(p=><SlugTile key={(identity.current||'')+':'+p.id} post={p} locale={idioma} name={authorName||slug} avatar={authorAvatar} actor={identity.current!} slug={slug} open={()=>setOpened(p.id)} remember={rememberSource} onReaction={updateReaction}/>)}</div>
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
function SlugTile({post:p,locale,name,avatar,actor,slug,open,remember,onReaction}:{post:Post;locale:string;name:string;avatar?:string;actor:string;slug:string;open:()=>void;remember:(id:string,src:string)=>void;onReaction:(id:string,stats:SocialStats)=>void}){
 const onSource=useCallback((src:string)=>remember(p.id,src),[p.id,remember]);const t=(key:SlugSocialKey)=>slugSocialText(locale,key)
 const product=p.product&&inspectProductUrl(p.product.url)?.market===p.product.marketplace?p.product:null
 const ordinary=!p.product
 const label=product?.title||p.title||t('open')
 return <article className={'mp3-ss-tile b130n-social-card'+(ordinary?' b130m-regular-post':product?' mp3-ss-offer-tile':'')}>
  <header className="b130n-author"><FeedAvatar name={name} avatar={avatar}/><div><strong>{name}</strong><small>@{slug} · <time dateTime={p.created_at}>{new Date(p.created_at).toLocaleDateString(locale)}</time></small></div>{!p.discoverable&&<span title={t('exclusive')} aria-label={t('exclusive')}><Lock size={14}/></span>}<button type="button" onClick={open} title={t('open')} aria-label={t('open')}><Ellipsis size={20}/></button></header>
  {ordinary&&p.title&&(!p.body||p.title!==composerTitle(p.body))&&<h3 className="b130m-post-title">{p.title}</h3>}
  {ordinary&&p.body&&<p className="b130m-post-body">{p.body}</p>}
  {p.product?.offerImage?<div className="feed-image-frame"><button type="button" className="mp3-ss-image-open" aria-label={t('open')+' — '+p.title} onClick={open}><img src={p.product.offerImage} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={e=>{e.currentTarget.hidden=true}}/></button></div>:p.has_image?<FeedImage id={p.id} locale={locale} openLabel={t('open')+' — '+p.title} onOpen={open} onSource={onSource}/>:!ordinary?<button type="button" className="mp3-ss-placeholder" aria-label={t('open')+' — '+p.title} onClick={open}><ShoppingBag/><span>{p.title}</span></button>:null}
  {product?<div className="b130n-offer"><span className="mp3-ss-offer-market">{marketLabel(product.marketplace,locale)}</span><strong>{label}</strong><span className="mp3-ss-offer-price" title={product.price||undefined}>{tileOfferPrice(product.price,locale)}</span>{product.price&&<small>{mediaText(locale,'price')}</small>}<small>{mediaText(locale,'disclosure')}</small><a className="b130n-product-link" href={product.url} target="_blank" rel="noopener noreferrer sponsored" referrerPolicy="no-referrer">{mediaText(locale,'offer')} <ExternalLink size={14}/></a></div>:!ordinary&&<button className="mp3-ss-tile-title" type="button" onClick={open}>{p.title||t('open')}</button>}
  {p.video_url&&<button type="button" className="b130m-post-open" onClick={open}><Play size={16}/><span>{t('video')}</span></button>}
  <SlugInlineActions post={p} actor={actor} slug={slug} locale={locale} name={name} onReaction={onReaction}/>
 </article>
}

// B130N: use the same authenticated feed operations and social components as the existing viewer.
function SlugInlineActions({post,actor,slug,locale,name,onReaction}:{post:Post;actor:string;slug:string;locale:string;name:string;onReaction:(id:string,stats:SocialStats)=>void}){
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[expanded,setExpanded]=useState(false),[comments,setComments]=useState<SocialComment[]>([]),[page,setPage]=useState(0),[more,setMore]=useState(false),[draft,setDraft]=useState(''),[replyTo,setReplyTo]=useState<SocialComment|null>(null),[sharing,setSharing]=useState(false),[visible,setVisible]=useState(false)
 const host=useRef<HTMLDivElement>(null),lock=useRef(false),live=useRef(false),controller=useRef<AbortController|null>(null)
 const t=(k:SlugSocialKey)=>slugSocialText(locale,k),ft=(k:Parameters<typeof feedText>[1])=>feedText(locale,k),pt=(k:Parameters<typeof premiumText>[1])=>premiumText(locale,k)
 useEffect(()=>{live.current=true;const abort=new AbortController();controller.current=abort;return()=>{live.current=false;abort.abort()}},[])
 useEffect(()=>{const el=host.current;if(!el||typeof IntersectionObserver==='undefined'){setVisible(true);return}const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){setVisible(true);observer.disconnect()}},{rootMargin:'80px'});observer.observe(el);return()=>observer.disconnect()},[])
 const call=useCallback(async(op:string,data:Record<string,unknown>={},signal?:AbortSignal)=>{const {data:{session}}=await supabase.auth.getSession();if(!live.current||!session||session.user.id!==actor||signal?.aborted)throw Error();const res=await fetch('/api/mp3/feed',{method:'POST',cache:'no-store',signal,headers:{Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({op,id:post.id,community:null,...data})});const result=await res.json();if(!res.ok||result.ok!==true)throw Error();return result},[actor,post.id])
 // Only request a short visible preview when the post has comments. Explicit opening always refreshes.
 useEffect(()=>{if(!visible||expanded||!Number(post.comments)){if(!Number(post.comments))setComments([]);return}const abort=new AbortController();void call('comments',{page:0},abort.signal).then(d=>{if(live.current&&!abort.signal.aborted&&Array.isArray(d.items))setComments(d.items.slice(0,2))}).catch(()=>{});return()=>abort.abort()},[visible,expanded,post.comments,call])
 async function run(fn:()=>Promise<void>){if(lock.current||!actor)return;lock.current=true;setBusy(true);setNotice('');try{await fn()}catch{if(live.current)setNotice(t('error'))}finally{lock.current=false;if(live.current)setBusy(false)}}
 function react(kind:'like'|'save',enabled:boolean,emoji?:Reaction){void run(async()=>{const d=await call('react',{reaction:kind,enabled,...(emoji?{emoji}:{})});if(live.current&&d.stats)onReaction(post.id,d.stats)})}
 async function loadComments(p:number){const d=await call('comments',{page:p},controller.current?.signal);if(!Array.isArray(d.items))throw Error();if(live.current){setComments(old=>p===0?d.items:[...old,...d.items.filter((x:SocialComment)=>!old.some(y=>y.id===x.id))]);setPage(p);setMore(d.more===true)}}
 function toggleComments(){if(expanded){setExpanded(false);setReplyTo(null);return}setExpanded(true);void run(()=>loadComments(0))}
 function comment(){if(!draft.trim())return;void run(async()=>{const d=await call('comment',{body:draft,parentId:replyTo?.id});if(!live.current)return;if(d.stats)onReaction(post.id,d.stats);setDraft('');setReplyTo(null);if(d.item)setComments(old=>[...old.filter(x=>x.id!==d.item.id),d.item]);else await loadComments(0)})}
 function commentLike(c:SocialComment){void run(async()=>{const d=await call('commentReact',{commentId:c.id,enabled:!c.liked});if(live.current&&d.comment)setComments(old=>old.map(x=>x.id===c.id?{...x,...d.comment}:x))})}
 function reply(c:SocialComment){setReplyTo(c);if(!expanded){setExpanded(true);void run(()=>loadComments(0))}}
 function remove(c:SocialComment){if(!window.confirm(ft('confirmRemove')))return;void run(async()=>{const d=await call('removeComment',{commentId:c.id});if(!live.current)return;setComments(old=>old.filter(x=>x.id!==c.id));setReplyTo(null);onReaction(post.id,d.stats||{comments:Math.max(0,(post.comments||0)-1)});await loadComments(0)})}
 return <div ref={host} className="b130n-social" aria-busy={busy}>
  {sharing&&<MP3Share product={{title:name,original_url:'https://minipage.pro/'+encodeURIComponent(slug)}} idioma={normalizarIdioma(locale)} profile onClose={()=>setSharing(false)}/>}
  <div className="b130n-actions"><ReactionButton stats={post} locale={locale} busy={busy} onReact={(k,v)=>react('like',v,k)}/><button type="button" aria-label={ft('comments')} title={ft('comments')} aria-expanded={expanded} disabled={busy} onClick={toggleComments}><MessageCircle size={20}/>{Number(post.comments)>0&&<small>{post.comments}</small>}</button><button type="button" aria-label={shareText(locale,'profile')} title={shareText(locale,'profile')} onClick={()=>setSharing(true)}><Share2 size={19}/></button><button type="button" aria-label={pt(post.saved?'saved':'save')} title={pt(post.saved?'saved':'save')} aria-pressed={!!post.saved} disabled={busy} onClick={()=>react('save',!post.saved)}><Bookmark size={20} fill={post.saved?'currentColor':'none'}/></button></div>
  {(expanded||comments.length>0)&&<section className="b130n-comments" aria-label={ft('comments')}>
   {(expanded?comments:comments.slice(0,2)).map(c=><CommentRow key={c.id} item={c} locale={locale} busy={busy} onReply={()=>reply(c)} onLike={()=>commentLike(c)} extra={expanded?(c.own?<button type="button" disabled={busy} onClick={()=>remove(c)}>{ft('remove')}</button>:<details><summary>{ft('report')}</summary>{reportReasons.map(reason=><button key={reason} type="button" disabled={busy} onClick={()=>void run(async()=>{await call('report',{commentId:c.id,reason});if(live.current)setNotice(ft('done'))})}>{ft(reason)}</button>)}</details>):undefined}/>)}
   {!expanded&&Number(post.comments)>comments.length&&<button className="b130n-comments-more" type="button" disabled={busy} onClick={toggleComments}>{ft('comments')} ({post.comments})</button>}
   {expanded&&more&&<button className="b130n-comments-more" type="button" disabled={busy} onClick={()=>void run(()=>loadComments(page+1))}>{ft('more')}</button>}
   {expanded&&<CommentComposer locale={locale} busy={busy} value={draft} setValue={setDraft} reply={replyTo} cancel={()=>setReplyTo(null)} send={comment}/>}
  </section>}
  {notice&&<p role="status" className="b130n-notice">{notice}</p>}
 </div>
}
