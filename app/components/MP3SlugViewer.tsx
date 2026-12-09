'use client'
import {useEffect,useLayoutEffect,useRef,useState,type KeyboardEvent} from 'react'
import {X,ChevronLeft,ChevronRight,MessageCircle,Share2,Bookmark,Lock,ShoppingBag,FileText,Play,Ellipsis,ExternalLink} from 'lucide-react'
import {supabase} from '../lib/supabase'
import {slugSocialText} from '../lib/mp3/slug-social-copy'
import {premiumText} from '../lib/mp3/premium-copy'
import {feedText} from '../lib/mp3/feed-copy'
import {reportReasons} from '../lib/mp3/feed-input'
import {mediaText} from '../lib/mp3/feed-media-copy'
import {inspectProductUrl} from '../lib/mp3/commerce-url'
import {FeedImage,marketLabel,type FeedProduct} from './MP3FeedMedia'
import MP3Share from './MP3Share'
import {normalizarIdioma} from '../lib/i18n-global/idiomas'
import {shareText} from '../lib/mp3/share-copy'
import {ReactionButton,CommentRow,CommentComposer,type Reaction,type SocialStats,type SocialComment} from './MP3SocialActions'

type Post={id:string;title:string;body:string;created_at:string;video_url:string|null;has_image:boolean;discoverable:boolean;product:FeedProduct|null;} & SocialStats
type Comment=SocialComment
type Props={post:Post;actor:string;slug:string;locale:string;name:string;avatar?:string;own:boolean;imageSrc:string;close:()=>void;previous?:()=>void;next?:()=>void;onReaction:(id:string,stats:SocialStats)=>void}
export default function MP3SlugViewer({post,actor,slug,locale,name,avatar,own,imageSrc,close,previous,next,onReaction}:Props){
 const dialog=useRef<HTMLDialogElement>(null),closeButton=useRef<HTMLButtonElement>(null)
 const onClose=useRef(close);onClose.current=close;const doubleLike=useRef<(()=>void)|null>(null)
 const t=(key:Parameters<typeof slugSocialText>[1])=>slugSocialText(locale,key)
 useLayoutEffect(()=>{const el=dialog.current;if(!el)return;const opener=document.activeElement instanceof HTMLElement?document.activeElement:null;const overflow=document.body.style.overflow;el.showModal();document.body.style.overflow='hidden';closeButton.current?.focus({preventScroll:true});return()=>{if(el.open)el.close();document.body.style.overflow=overflow;if(opener?.isConnected)opener.focus({preventScroll:true})}},[])
 function keyboard(e:KeyboardEvent<HTMLDialogElement>){if(!e.currentTarget.contains(e.target as Node))return;if(e.target instanceof HTMLElement&&e.target.closest('input,textarea,select,[contenteditable=true]'))return;if(e.key==='ArrowLeft'&&previous){e.preventDefault();previous()}else if(e.key==='ArrowRight'&&next){e.preventDefault();next()}}
 return <dialog ref={dialog} className="mp3-sv-dialog" aria-label={t('open')} onCancel={e=>{e.preventDefault();onClose.current()}} onClick={e=>{if(e.target===e.currentTarget)onClose.current()}} onKeyDown={keyboard}>
  <div className="mp3-sv-shell">
   <button className="mp3-sv-close" type="button" ref={closeButton} aria-label={t('collapse')} title={t('collapse')} onClick={close}><X size={23}/></button>
   <div className={'mp3-sv-layout'+(!post.has_image&&!post.product?.offerImage&&!post.video_url?' mp3-sv-text-only':'')}>
    <div className="mp3-sv-media" key={post.id} onDoubleClick={e=>{if(e.target instanceof HTMLImageElement)doubleLike.current?.()}}>
     {post.product?.offerImage?<img src={post.product.offerImage} alt={post.title} decoding="async" referrerPolicy="no-referrer" onError={e=>{e.currentTarget.hidden=true}}/>:post.has_image?(imageSrc?<img src={imageSrc} alt={post.title} decoding="async"/>:<FeedImage id={post.id} locale={locale}/>):<div className="mp3-sv-no-media">{post.video_url?<Play size={42}/>:post.product?<ShoppingBag size={42}/>:<FileText size={42}/>}<h2>{post.title}</h2>{post.video_url&&<a href={post.video_url} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">{t('video')} <ExternalLink size={15}/></a>}</div>}
     {previous&&<button className="mp3-sv-arrow mp3-sv-prev" type="button" onClick={previous} aria-label={t('previous')} title={t('previous')}><ChevronLeft size={25}/></button>}
     {next&&<button className="mp3-sv-arrow mp3-sv-next" type="button" onClick={next} aria-label={t('next')} title={t('next')}><ChevronRight size={25}/></button>}
    </div>
    <ViewerDetails key={post.id} {...{post,actor,slug,locale,name,avatar,own,onReaction,doubleLike}}/>
   </div>
  </div>
 </dialog>
}
function ViewerDetails({post,actor,slug,locale,name,avatar,own,onReaction,doubleLike}:Pick<Props,'post'|'actor'|'slug'|'locale'|'name'|'avatar'|'own'|'onReaction'>&{doubleLike:{current:(()=>void)|null}}){
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[commentOpen,setCommentOpen]=useState(false),[comments,setComments]=useState<Comment[]>([]),[page,setPage]=useState(0),[more,setMore]=useState(false),[draft,setDraft]=useState(''),[avatarFailed,setAvatarFailed]=useState(false),[replyTo,setReplyTo]=useState<Comment|null>(null)
 const [sharing,setSharing]=useState(false)
 const lock=useRef(false),live=useRef(false),controller=useRef<AbortController|null>(null)
 useEffect(()=>{live.current=true;const abort=new AbortController();controller.current=abort;return()=>{live.current=false;abort.abort()}},[])
 const t=(key:Parameters<typeof slugSocialText>[1])=>slugSocialText(locale,key),pt=(key:Parameters<typeof premiumText>[1])=>premiumText(locale,key),ft=(key:Parameters<typeof feedText>[1])=>feedText(locale,key)
 const product=post.product&&inspectProductUrl(post.product.url)?.market===post.product.marketplace?post.product:null
 async function call(op:string,data:Record<string,unknown>={}){const signal=controller.current?.signal;const {data:{session}}=await supabase.auth.getSession();if(!live.current||!session||session.user.id!==actor||signal?.aborted)throw Error();const res=await fetch('/api/mp3/feed',{method:'POST',cache:'no-store',signal:op==='comments'?signal:undefined,headers:{Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({op,id:post.id,community:null,...data})});const result=await res.json();if(!res.ok||result.ok!==true)throw Error();return result}
 async function run(fn:()=>Promise<void>){if(lock.current)return;lock.current=true;setBusy(true);setNotice('');try{await fn()}catch{if(live.current)setNotice(t('error'))}finally{lock.current=false;if(live.current)setBusy(false)}}
 function react(kind:'like'|'save',enabled:boolean,emoji?:Reaction){void run(async()=>{const d=await call('react',{reaction:kind,enabled,...(emoji?{emoji}:{})});if(d.stats)onReaction(post.id,d.stats)})}
 useEffect(()=>{doubleLike.current=()=>{if(!post.liked)react('like',true,'love')};return()=>{doubleLike.current=null}},[post.liked,post.id,actor])
 function commentLike(c:Comment){void run(async()=>{const d=await call('commentReact',{commentId:c.id,enabled:!c.liked});if(live.current&&d.comment)setComments(old=>old.map(x=>x.id===c.id?{...x,...d.comment}:x))})}
 async function loadComments(p:number){const result=await call('comments',{page:p});if(!Array.isArray(result.items))throw Error();if(live.current){setComments(old=>p===0?result.items:[...old,...result.items.filter((x:Comment)=>!old.some(y=>y.id===x.id))]);setPage(p);setMore(result.more===true);setCommentOpen(true)}}
 function comment(){if(!draft.trim())return;void run(async()=>{const d=await call('comment',{body:draft,parentId:replyTo?.id});if(d.stats)onReaction(post.id,d.stats);if(live.current){setDraft('');setReplyTo(null);if(d.item)setComments(old=>[...old.filter(x=>x.id!==d.item.id),d.item]);else await loadComments(0)}})}

 return <div className="mp3-sv-details">{sharing&&<MP3Share product={{title:name,original_url:'https://minipage.pro/'+encodeURIComponent(slug)}} idioma={normalizarIdioma(locale)} profile onClose={()=>setSharing(false)}/>}
  <header className="mp3-sv-header"><span className="mp3-sv-avatar">{avatar&&!avatarFailed?<img src={avatar} alt="" decoding="async" referrerPolicy="no-referrer" onError={()=>setAvatarFailed(true)}/>:name.charAt(0).toUpperCase()}</span><div className="mp3-sv-identity"><strong>{name}</strong><small>@{slug}</small></div>{!own&&<details className="mp3-sv-menu"><summary aria-label={ft('report')} title={ft('report')}><Ellipsis size={22}/></summary><div>{reportReasons.map(reason=><button key={reason} type="button" disabled={busy} onClick={()=>void run(async()=>{await call('report',{reason});if(live.current)setNotice(ft('done'))})}>{ft(reason)}</button>)}</div></details>}</header>
  <div className="mp3-sv-content">
   <div className="mp3-sv-meta"><time dateTime={post.created_at}>{new Date(post.created_at).toLocaleDateString(locale)}</time>{!post.discoverable&&<span><Lock size={12}/>{t('exclusive')}</span>}</div>
   {(post.has_image||post.video_url)&&(!product||post.title!==product.title)&&<h2>{post.title}</h2>}
   {post.body&&post.body!==post.title&&<p className="mp3-sv-caption">{post.body}</p>}
   {product&&<div className="mp3-sv-offer"><div><small>{marketLabel(product.marketplace,locale)}</small><strong>{product.title}</strong>{product.price&&<b title={mediaText(locale,'price')}>{product.price}</b>}</div><a href={product.url} target="_blank" rel="noopener noreferrer sponsored" referrerPolicy="no-referrer">{mediaText(locale,'offer')} <ExternalLink size={15}/></a><small className="mp3-sv-disclosure">{mediaText(locale,'disclosure')}</small></div>}
   {post.has_image&&post.video_url&&<a className="mp3-sv-video-link" href={post.video_url} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">{t('video')} <ExternalLink size={14}/></a>}
   {commentOpen&&<section className="mp3-sv-comments" aria-label={ft('comments')}><h3>{ft('comments')}</h3>{comments.map(c=><CommentRow key={c.id} item={c} locale={locale} busy={busy} onReply={()=>setReplyTo(c)} onLike={()=>commentLike(c)} extra={c.own?<button type="button" disabled={busy} onClick={()=>void run(async()=>{if(!window.confirm(ft('confirmRemove')))return;await call('removeComment',{commentId:c.id});if(live.current){setComments(old=>old.filter(x=>x.id!==c.id));setReplyTo(null);onReaction(post.id,{comments:Math.max(0,(post.comments||0)-1)})}})}>{ft('remove')}</button>:<details><summary>{ft('report')}</summary>{reportReasons.map(reason=><button key={reason} type="button" disabled={busy} onClick={()=>void run(async()=>{await call('report',{commentId:c.id,reason});if(live.current)setNotice(ft('done'))})}>{ft(reason)}</button>)}</details>}/>)}{more&&<button type="button" disabled={busy} onClick={()=>void run(()=>loadComments(page+1))}>{ft('more')}</button>}</section>}
  </div>
  <footer className="mp3-sv-footer">
   <div className="mp3-sv-actions"><ReactionButton stats={post} locale={locale} busy={busy} onReact={(k,enabled)=>react('like',enabled,k)}/><button type="button" aria-label={ft('comments')} title={ft('comments')} aria-expanded={commentOpen} disabled={busy} onClick={()=>commentOpen?(setCommentOpen(false),setReplyTo(null)):void run(()=>loadComments(0))}><MessageCircle size={24}/></button>{Number(post.comments)>0&&<small>{post.comments}</small>}<button type="button" aria-label={shareText(locale,'profile')} title={shareText(locale,'profile')} onClick={()=>setSharing(true)}><Share2 size={22}/></button>{<button className="mp3-sv-save" type="button" aria-label={pt(post.saved?'saved':'save')} title={pt(post.saved?'saved':'save')} aria-pressed={post.saved} disabled={busy} onClick={()=>react('save',!post.saved)}><Bookmark size={24} fill={post.saved?'currentColor':'none'}/></button>}</div>
   {commentOpen&&<CommentComposer locale={locale} busy={busy} value={draft} setValue={setDraft} reply={replyTo} cancel={()=>setReplyTo(null)} send={comment}/>}
   {notice&&<small role="status" className="mp3-sv-notice">{notice}</small>}
  </footer>
 </div>
}
