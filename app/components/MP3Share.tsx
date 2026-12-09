'use client'
import {useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import Link from 'next/link'
import {supabase} from '../lib/supabase'
import {ready84Text,readyCaption,type ReadyStyle} from '../lib/mp3/b8384-ready'
import {b80Text} from '../lib/mp3/b80-share-copy'
import {readSavedMedia,canNativeShare,type SavedMediaKind} from '../lib/mp3/b80-share'
import {X,Share2,Images,Users,Ellipsis,Check,ClipboardCopy,ChevronDown,Pencil,ArrowLeft,ExternalLink} from 'lucide-react'
import {ICONES_MARCAS} from '../lib/marcas'
import {IDIOMAS,type Idioma} from '../lib/i18n-global/idiomas'
import {shareText} from '../lib/mp3/share-copy'
import {favoriteChannels,readFavorites,writeFavorites,sameFavorites,type Channel} from '../lib/mp3/share-favorites'
import {expressChannels,readProgress,writeProgress,browserProgress,hasTextConsent,rememberTextConsent,forgetTextConsent} from '../lib/mp3/share-express'
import {studioText} from '../lib/mp3/studio-copy'
import {studioTemplate} from '../lib/mp3/studio-templates'
import {productVideoText} from './MP3ProductVideo'
import {shareMessage,shareDestination,mediaAllowed} from '../lib/mp3/share-local'
import {privateOffer,privateMessage,offerShareText} from '../lib/mp3/b87k-share'
import {quickText,savedOfferCaption} from '../lib/mp3/b87m-quick'
import MP3ConvertLink from './MP3ConvertLink'
import './mp3-share.css'
export type ShareItem={title:string;original_url:string;body?:string;price?:string|null;shareScope?:string;publishImage?:string|null;savedText?:boolean;videoUrl?:string|null;savedPhotos?:{slot:number;url:string|null}[]}
type Props={offerTools?:boolean;product:ShareItem;idioma:Idioma;studio?:boolean;share?:boolean;profile?:boolean;feedHref?:string;onClose:()=>void;onAction?:(kind:'copy'|'share',channel?:string)=>void}
const channels=favoriteChannels
const mainChannels:Channel[]=['WhatsApp','WhatsAppStatus','Stories','Instagram','Facebook','Feed']
// Brand paths: existing Simple Icons data in marcas.ts; LinkedIn: Font Awesome Free 6.7.2, CC BY 4.0. See CREDITOS.txt.
function Brand({channel}:{channel:Channel}){
 if(channel==='LinkedIn')return <svg aria-hidden="true" className="mp3-share-brand" viewBox="0 0 448 512" fill="#0A66C2"><path d="M416 32H31.9C14.3 32 0 46.5 0 64.3v383.4C0 465.5 14.3 480 31.9 480H416c17.6 0 32-14.5 32-32.3V64.3c0-17.8-14.4-32.3-32-32.3zM135.4 416H69V202.2h66.5V416zm-33.2-243c-21.3 0-38.5-17.3-38.5-38.5S80.9 96 102.2 96c21.2 0 38.5 17.3 38.5 38.5 0 21.3-17.2 38.5-38.5 38.5zm282.1 243h-66.4V312c0-24.8-.5-56.7-34.5-56.7-34.6 0-39.9 27-39.9 54.9V416h-66.4V202.2h63.7v29.2h.9c8.9-16.8 30.6-34.5 62.9-34.5 67.2 0 79.7 44.3 79.7 101.9V416z"/></svg>
 const brand=ICONES_MARCAS[channel==='WhatsAppStatus'?'whatsapp':channel==='Stories'?'instagram':channel.toLowerCase()];
 if(brand)return <svg aria-hidden="true" className="mp3-share-brand" viewBox="0 0 24 24" fill={brand.cor==='#000000'?'#fff':brand.cor}><path d={brand.d}/></svg>
 const Icon=channel==='Stories'?Images:channel==='Feed'?Users:Ellipsis;return <Icon aria-hidden="true" className="mp3-share-brand mp3-share-internal"/>
}
export default function MP3Share({product,idioma,studio=false,share=true,profile=false,offerTools=false,feedHref,onClose,onAction}:Props){
 const t=(k:Parameters<typeof shareText>[1])=>shareText(idioma,k),s=(k:Parameters<typeof studioText>[1])=>studioText(idioma,k)
 const [caption,setCaption]=useState(()=>offerTools?savedOfferCaption(product.title,product.price,product.body,idioma):[product.title,product.price?`${product.price} · ${t('priceNote')}`:'',product.body||''].filter(Boolean).join('\n').slice(0,3000)),[selected,setSelected]=useState<Channel[]>([]),[prepared,setPrepared]=useState<Channel[]>([]),[requested,setRequested]=useState<Channel[]>([]),[rights,setRights]=useState(profile||product.savedText===true),[file,setFile]=useState<File|null>(null),[manualMedia,setManualMedia]=useState(false),[preview,setPreview]=useState(''),[status,setStatus]=useState(''),[fallback,setFallback]=useState(''),[busy,setBusy]=useState(false),[format,setFormat]=useState('square')
 const [favorites,setFavorites]=useState<Channel[]>([]),[storyFile,setStoryFile]=useState<File|null>(null),[storyPreview,setStoryPreview]=useState('')
 const dialog=useRef<HTMLDialogElement>(null),mounted=useRef(false),lock=useRef(false),body=useRef<HTMLDivElement>(null),heading=useRef<HTMLHeadingElement>(null)
 const scope=product.shareScope||'', signature=JSON.stringify([product.title,product.original_url,product.body||'',product.price||''])
 const [resume,setResume]=useState<ReturnType<typeof readProgress>>(null),[sent,setSent]=useState<Channel[]>([]),[photo,setPhoto]=useState<HTMLImageElement|null>(null)
 const [advanced,setAdvanced]=useState(!share),[photoSlot,setPhotoSlot]=useState('');
 const quickAbort=useRef<AbortController|null>(null);
 const q=(k:Parameters<typeof b80Text>[1])=>b80Text(idioma,k)
 const ready=prepared.length>0, quick=share&&!advanced&&!ready
 const photos=(product.savedPhotos||[]).filter((x):x is {slot:number;url:string}=>!!x.url);const savedPhoto=photos.find(x=>String(x.slot)===photoSlot)||photos[0]
 useEffect(()=>()=>quickAbort.current?.abort(),[])
 const savedText=product.savedText===true&&!!scope
 const progressRef=useRef<{selected:Channel[];requested:Channel[];confirmed:Channel[]}>({selected:[],requested:[],confirmed:[]})
 const persist=(list:Channel[],opened:Channel[],confirmed:Channel[],active=true)=>{progressRef.current={selected:list,requested:opened,confirmed};if(scope&&!profile)writeProgress(browserProgress(),scope,list,opened,confirmed,active)}
 const complete=()=>{const p=progressRef.current;persist(p.selected,p.requested,p.confirmed,false);onClose()}
 useEffect(()=>{if(!scope||profile)return;const progress=readProgress(browserProgress(),scope);setResume(progress?.active?progress:null);if(progress){progressRef.current=progress;setRequested(progress.requested);setSent(progress.confirmed);if(progress.active){setSelected(progress.selected);if(savedText)setPrepared(progress.selected)}}setRights(savedText||hasTextConsent(scope,signature))},[scope,profile,savedText])
 useEffect(()=>{if(!profile&&!savedText&&!manualMedia)setRights(hasTextConsent(scope,signature))},[scope,signature,profile,savedText,manualMedia])
 useEffect(()=>{setPhoto(null);if(quick||!product.publishImage)return;let active=true;const img=new Image();img.crossOrigin='anonymous';img.referrerPolicy='no-referrer';img.onload=()=>{if(active)setPhoto(img)};img.onerror=()=>{};img.src=product.publishImage;return()=>{active=false;img.onload=null;img.onerror=null}},[product.publishImage,quick])
 useEffect(()=>{if(profile)return;try{const saved=readFavorites(window.localStorage);setFavorites(saved);if(!scope||!readProgress(browserProgress(),scope)?.active)setSelected(saved.length?saved:expressChannels)}catch{}},[profile,scope])
 const fallbackRef=useRef<HTMLTextAreaElement>(null)
 useEffect(()=>{if(fallback)fallbackRef.current?.scrollIntoView({block:'nearest'})},[fallback])
 useEffect(()=>{if(body.current)body.current.scrollTop=0;if(ready)heading.current?.focus()},[ready])
 useEffect(()=>{mounted.current=true;const el=dialog.current;el?.showModal();return()=>{mounted.current=false;el?.close()}},[])
 useEffect(()=>{if(!file){setPreview('');return}const url=URL.createObjectURL(file);setPreview(url);return()=>URL.revokeObjectURL(url)},[file])
 useEffect(()=>{if(!storyFile){setStoryPreview('');return}const url=URL.createObjectURL(storyFile);setStoryPreview(url);return()=>URL.revokeObjectURL(url)},[storyFile])
 const [personalLink,setPersonalLink]=useState(''),[personalCoupon,setPersonalCoupon]=useState(''),[personalRedeem,setPersonalRedeem]=useState(''),[personalConfirmed,setPersonalConfirmed]=useState(false)
 const o=(k:Parameters<typeof offerShareText>[1])=>offerShareText(idioma,k)
 const offer=privateOffer(product.original_url,personalLink,personalCoupon,personalRedeem,personalConfirmed)
 const destination=offer.url
 const valid=offer.allowed,allowed=valid&&rights,available=channels.filter(c=>c==='Feed'?!!feedHref&&!offer.active:share&&((c!=='Stories'&&c!=='WhatsAppStatus')||studio||!!file||!profile))
 const activeSelected=selected.filter(c=>available.includes(c))
 const nextChannel=prepared.find(c=>available.includes(c)&&!requested.includes(c))
 const label=(c:Channel)=>c==='WhatsAppStatus'?t('waStatus'):c==='Stories'?t('igStories'):c==='WhatsApp'?t('waGroups'):c==='Feed'?t('feed'):c==='Other'?t('others'):c
 // Append only the selected exact URL; the Feed uses the saved URL and is unavailable during temporary overrides.
 const text=offer.active?privateMessage(caption,s('disclosure'),offer,idioma):shareMessage([caption.trim(),!profile?s('disclosure'):''].filter(Boolean).join('\n'),product.original_url)
 const favoriteMatch=!profile&&favorites.length>0&&sameFavorites(activeSelected,favorites.filter(c=>available.includes(c)))
 const quickUrl=!resume&&!profile&&!file&&!requested.includes('WhatsApp')&&activeSelected.includes('WhatsApp')&&allowed?shareDestination('WhatsApp',text,destination):null
 function saveFavorites(){if(profile||!activeSelected.length)return;try{writeFavorites(window.localStorage,activeSelected);setFavorites([...activeSelected]);setStatus(t('favoritesSaved'))}catch{setStatus(t('favoritesUnavailable'))}}
 function prepare(list=activeSelected,previous:Channel[]=requested){if(!allowed||busy||!list.length)return;const opened=Array.from(new Set([...progressRef.current.requested,...previous]));setPrepared(list);setRequested(opened);persist(list,opened,progressRef.current.confirmed);setResume(null);setStatus('');setFallback('');setStoryFile(null);if(!file&&studio&&!profile&&list.some(c=>c==='Stories'||c==='WhatsAppStatus')){try{setStoryFile(renderArt('vertical'))}catch{setStatus(s('unavailable'))}}}
 const reset=()=>{setStoryFile(null);setPrepared([]);setStatus('');setFallback('');setResume(null);const p=progressRef.current;if(p.selected.length)persist(p.selected,p.requested,p.confirmed,false)}
 const mark=(c:Channel,list=prepared.length?prepared:activeSelected)=>{const p=progressRef.current;const opened=Array.from(new Set([...p.requested,c]));persist(list,opened,p.confirmed);setRequested(opened);setStatus('')}
 const confirmSent=(c:Channel)=>{const p=progressRef.current;const next=p.confirmed.includes(c)?p.confirmed.filter(x=>x!==c):[...p.confirmed,c];persist(p.selected,p.requested,next);setSent(next)}
 function toggle(c:Channel){setSelected(old=>old.includes(c)?old.filter(x=>x!==c):[...old,c]);reset()}
 async function copy(value:string){if(!allowed)return;try{if(!navigator.clipboard?.writeText)throw Error();await navigator.clipboard.writeText(value);if(mounted.current){setStatus(s('copied'));onAction?.('copy')}}catch{if(mounted.current){setFallback(value);setStatus(t('manual'))}}}
 async function native(c:Channel){if(!allowed||lock.current)return;setStatus('');if(!navigator.share){setStatus(t('manual'));setFallback(text);return}const media=file||((c==='Stories'||c==='WhatsAppStatus')?storyFile:null);const data:ShareData=media?{files:[media],text}:{text};if(media&&(!navigator.canShare||!navigator.canShare({files:[media]}))||navigator.canShare&&!navigator.canShare(data)){setStatus(t('manual'));setFallback(text);return}lock.current=true;setBusy(true);try{const before=progressRef.current;const pending=navigator.share(data);mark(c);try{await pending}catch(e){persist(before.selected,before.requested,before.confirmed);if(mounted.current)setRequested(before.requested);throw e}if(mounted.current)onAction?.('share','native')}catch(e){if(mounted.current&&!(e instanceof Error&&e.name==='AbortError')){setStatus(t('manual'));setFallback(text)}}finally{lock.current=false;if(mounted.current)setBusy(false)}}
 function renderArt(shape:string){const c=document.createElement('canvas');c.width=1080;c.height=shape==='vertical'?1920:shape==='portrait'?1350:1080;const ctx=c.getContext('2d');if(!ctx)throw Error();ctx.fillStyle='#0B0A10';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#C9FA45';ctx.fillRect(72,90,936,12);ctx.font='bold 32px sans-serif';ctx.fillText('MiniPage Pro',80,155);ctx.fillStyle='#C9FA45';ctx.font='bold 64px sans-serif';ctx.textBaseline='top';let y=210,line='',lines:string[]=[];if(photo&&shape==='vertical'){const scale=Math.min(936/photo.naturalWidth,900/photo.naturalHeight);const w=photo.naturalWidth*scale,h=photo.naturalHeight*scale;ctx.drawImage(photo,(1080-w)/2,190+(900-h)/2,w,h);y=1150;}for(const word of product.title.slice(0,160).split(/\s+/)){const next=line?line+' '+word:word;if(ctx.measureText(next).width>900&&line){lines.push(line);line=word}else line=next}if(line)lines.push(line);for(const l of lines.slice(0,shape==='square'?5:photo&&shape==='vertical'?4:7)){ctx.fillText(l,80,y,920);y+=82}if(product.price){ctx.font='bold 54px sans-serif';ctx.fillText(product.price.slice(0,60),80,Math.min(y+32,c.height-270),920);ctx.font='28px sans-serif';ctx.fillText(t('priceNote'),80,Math.min(y+100,c.height-200),920)}ctx.fillStyle='#FFFFFF';ctx.font='30px sans-serif';ctx.fillText(s('disclosure'),80,c.height-100,920);const encoded=c.toDataURL('image/png').split(',')[1];if(!encoded)throw Error();const bytes=Uint8Array.from(atob(encoded),x=>x.charCodeAt(0));return new File([bytes],'minipage-oferta.png',{type:'image/png'})}
 useEffect(()=>{if(!ready||file||!studio||profile||!prepared.some(c=>c==='Stories'||c==='WhatsAppStatus'))return;try{setStoryFile(renderArt('vertical'))}catch{}},[ready,studio,profile,file,photo,product.title,product.price])
 async function useSavedVideo(){if(!allowed||!product.videoUrl||lock.current)return;lock.current=true;setBusy(true);try{const r=await fetch(product.videoUrl,{cache:'no-store',referrerPolicy:'no-referrer'});if(!r.ok||r.headers.get('content-type')?.split(';')[0]!=='video/mp4')throw Error();const b=await r.blob();if(!b.size||b.size>3*1024*1024)throw Error();if(mounted.current){setFile(new File([b],'minipage-video.mp4',{type:'video/mp4'}));setManualMedia(false);reset()}}catch{if(mounted.current)setStatus(s('unavailable'))}finally{lock.current=false;if(mounted.current)setBusy(false)}}
 async function quickMedia(kind:SavedMediaKind){
  const raw=kind==='photo'?savedPhoto?.url:product.videoUrl;if(!allowed||profile||!raw||lock.current||!scope||!window.confirm(q('rights')))return
  const abort=new AbortController();quickAbort.current?.abort();quickAbort.current=abort;lock.current=true;setBusy(true);setStatus(q('preparing'));setFallback('');
  const timer=window.setTimeout(()=>abort.abort(),15000)
  try{const {data:{session}}=await supabase.auth.getSession();if(!session||scope.split(':')[0]!==session.user.id||abort.signal.aborted)throw Error();const result=await readSavedMedia(raw,kind,process.env.NEXT_PUBLIC_SUPABASE_URL||'',abort.signal);const {data:{session:current}}=await supabase.auth.getSession();if(!current||current.user.id!==session.user.id||abort.signal.aborted||!mounted.current)throw Error();setFile(result);setManualMedia(false);setStatus(q('ready'))}catch{if(mounted.current)setStatus(q('fail'))}finally{clearTimeout(timer);lock.current=false;if(mounted.current)setBusy(false)}
 }
 async function quickNative(){if(!allowed||lock.current)return;setFallback('');setStatus('');const data:ShareData=file?{files:[file],text}:{text};if(!canNativeShare(navigator,data)){setFallback(text);setStatus(file?q('fallback'):t('manual'));return}lock.current=true;setBusy(true);try{await navigator.share(data);if(mounted.current){setStatus(q('opened'));onAction?.('share','native')}}catch(e){if(mounted.current&&!(e instanceof Error&&e.name==='AbortError')){setStatus(file?q('fallback'):t('manual'));setFallback(text)}}finally{lock.current=false;if(mounted.current)setBusy(false)}}
 function art(){if(!allowed||!studio)return;try{setFile(renderArt(format));setManualMedia(false);reset()}catch{setStatus(s('unavailable'))}}
 if(typeof document==='undefined')return null
 const channelButton=(c:Channel)=><button type="button" key={c} aria-pressed={activeSelected.includes(c)} onClick={()=>toggle(c)}><Brand channel={c}/><span>{label(c)}</span>{activeSelected.includes(c)&&<Check size={15} className="mp3-share-check"/>}</button>
 return createPortal(<dialog ref={dialog} className="mp3-share-dialog" aria-label={profile?t('profile'):s('share')} onCancel={e=>{e.preventDefault();e.stopPropagation();onClose()}} onClick={e=>{if(e.target===e.currentTarget)onClose()}}><div className="mp3-share-inner">
 <header><h2 ref={heading} tabIndex={-1}>{quick&&!profile?q('title'):ready?t('prepared'):profile?t('profile'):s('share')}</h2><button type="button" onClick={onClose} aria-label={s('cancel')}><X size={21}/></button></header>
 <div className="mp3-share-scroll" ref={body}>
 <div className="mp3-share-product">{(quick?savedPhoto?.url:photo&&product.publishImage)?<img src={quick?savedPhoto?.url:product.publishImage||undefined} alt="" referrerPolicy="no-referrer"/>:<Share2 size={21}/>}<div><strong>{product.title}</strong>{product.price&&<small>{product.price}</small>}</div></div>
 {quick?<>
 {offerTools&&!profile&&<><MP3ConvertLink original={product.original_url} locale={idioma} disabled={busy}/><details className="mp3-share-disclosure" open={offer.active||undefined}><summary><span>{o('title')}</span><ChevronDown size={16}/></summary>
 <small>{o('original')}</small>
 <label>{o('link')}<input type="url" value={personalLink} maxLength={2048} placeholder="https://…" disabled={busy} onChange={e=>{setPersonalLink(e.target.value);setPersonalConfirmed(false);setFallback('');setStatus('')}}/></label>
 {personalLink.trim()&&!offer.linkStatus&&<small role="alert">{o('invalid')}</small>}{offer.linkStatus==='manual'&&<small>{o('manual')}</small>}{personalLink.trim()&&offer.linkStatus&&<a href={offer.url} target="_blank" rel="noopener noreferrer">{o('open')} ↗</a>}
 <label>{o('coupon')}<input value={personalCoupon} maxLength={40} disabled={busy} onChange={e=>{setPersonalCoupon(e.target.value);setPersonalConfirmed(false);setFallback('');setStatus('')}}/></label>
 <label>{o('redeem')}<input type="url" value={personalRedeem} maxLength={1024} placeholder="https://…" disabled={busy} onChange={e=>{setPersonalRedeem(e.target.value);setPersonalConfirmed(false);setFallback('');setStatus('')}}/></label>
 {!offer.couponValid&&<small role="alert">{o('invalidCoupon')}</small>}{offer.active&&<><label className="mp3-share-rights"><input type="checkbox" disabled={busy} checked={personalConfirmed} onChange={e=>{setPersonalConfirmed(e.target.checked);setFallback('');setStatus('')}}/>{o('check')}</label><small>{o('note')}</small>{offer.allowed&&<><label>{o('preview')}<textarea rows={4} readOnly value={text}/></label>{(offer.coupon||offer.rescue)&&<small>{o('textOnly')}</small>}</>}<button type="button" disabled={busy} onClick={()=>{setPersonalLink('');setPersonalCoupon('');setPersonalRedeem('');setPersonalConfirmed(false);setFallback('');setStatus('')}}>{o('reset')}</button></>}
 </details></>}
 {!profile&&<details className="mp3-share-disclosure"><summary>{ready84Text(idioma,'ready')}<ChevronDown size={16}/></summary><div className="mp3-share-row">{(['original','recommend','offer','short'] as const).map(k=><button key={k} type="button" disabled={busy} onClick={()=>{setCaption(k==='original'?[product.title,product.price?`${product.price} · ${t('priceNote')}`:'',product.body||''].filter(Boolean).join('\n').slice(0,3000):savedOfferCaption(readyCaption(idioma,k as ReadyStyle,product.title),product.price,product.body,idioma));if(!savedText||manualMedia)setRights(false);reset()}}>{ready84Text(idioma,k)}</button>)}</div><label>{s('caption')}<textarea rows={3} maxLength={3500} value={caption} onChange={e=>{setCaption(e.target.value);if(!savedText||manualMedia)setRights(false);reset()}}/></label><small>{s('preserved')}</small></details>}
 <div className="mp3-share-quick-grid">{(['WhatsApp','Telegram','Facebook'] as Channel[]).map(c=>{const href=allowed&&!busy?shareDestination(c,text,destination):null;return href?<a key={c} href={href} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" onClick={()=>onAction?.('share',c)}><Brand channel={c}/><span>{c}</span></a>:<button key={c} type="button" disabled><Brand channel={c}/><span>{c}</span></button>})}<button type="button" disabled={!allowed||busy} onClick={()=>void quickNative()}><Share2 size={25}/><span>{file?q('media'):q('native')}</span></button></div>
 {file&&<small>{q('textOnly')} · WhatsApp / Telegram / Facebook</small>}
 {!profile&&(!savedText||manualMedia)&&<label className="mp3-share-rights"><input type="checkbox" checked={rights} disabled={busy} onChange={e=>setRights(e.target.checked)}/>{t('reuseRights')}</label>}
 {!profile&&(savedPhoto||product.videoUrl)&&<div className="mp3-share-quick-media">{photos.length>1&&!file&&<label>{q('choose')}<select value={String(savedPhoto?.slot||'')} disabled={busy} onChange={e=>setPhotoSlot(e.target.value)}>{photos.map((p,i)=><option key={p.slot} value={p.slot}>{i+1} / {photos.length}</option>)}</select></label>}{!file?<div className="mp3-share-row">{savedPhoto&&<button type="button" disabled={!allowed||busy} onClick={()=>void quickMedia('photo')}><Images size={17}/>{q('photo')}</button>}{product.videoUrl&&<button type="button" disabled={!allowed||busy} onClick={()=>void quickMedia('video')}>{productVideoText(idioma,'use')}</button>}</div>:<><div className="mp3-share-media">{preview&&(file.type.startsWith('image/')?<img src={preview} alt=""/>:<video src={preview} controls playsInline preload="metadata"/>)}</div><div className="mp3-share-row">{preview&&<a href={preview} download={file.name}>{s('download')}</a>}<button type="button" disabled={busy} onClick={()=>{setFile(null);setManualMedia(false);setRights(savedText);setStatus('')}}>{q('remove')}</button></div></>}</div>}
 {feedHref&&!offer.active&&allowed&&!busy&&<Link className="mp3-share-feed-link" prefetch={false} href={feedHref} onClick={onClose}><Users size={17}/>{t('feed')}</Link>}
 <small>{q('appNote')}</small>
 <button type="button" disabled={busy||offer.active} className="mp3-share-advanced" onClick={()=>{setAdvanced(true);setStatus('');setFallback('')}}><Pencil size={16}/>{q('advanced')}<ChevronDown size={16}/></button>
 </>:!ready?<>
 {share&&<><div className="mp3-share-choose"><h3>{favoriteMatch?t('favorites'):t('choose')}</h3>{!profile&&activeSelected.length>0&&!favoriteMatch&&<button type="button" onClick={saveFavorites}>{t('saveFavorites')}</button>}</div><div className="mp3-share-grid">{mainChannels.filter(c=>available.includes(c)).map(channelButton)}</div><details className="mp3-share-disclosure"><summary><Ellipsis size={19}/><span>{t('others')}{activeSelected.some(c=>!mainChannels.includes(c))&&` (${activeSelected.filter(c=>!mainChannels.includes(c)).length})`}</span><ChevronDown size={16}/></summary><div className="mp3-share-grid">{available.filter(c=>!mainChannels.includes(c)&&c!=='Other').map(channelButton)}{available.includes('Other')&&<button type="button" aria-pressed={activeSelected.includes('Other')} onClick={()=>toggle('Other')}><Brand channel="Other"/><span>{t('devicePicker')}</span>{activeSelected.includes('Other')&&<Check size={15} className="mp3-share-check"/>}</button>}</div></details></>}
 <details className="mp3-share-disclosure" open={!share||undefined}><summary><Pencil size={17}/><span>{t('customize')}</span><ChevronDown size={16}/></summary><label>{s('caption')}<textarea rows={3} maxLength={3500} value={caption} onChange={e=>{setCaption(e.target.value);if(!savedText||manualMedia)setRights(false);reset()}}/></label><small>{s('preserved')}</small>{!profile&&!savedText&&rights&&!file&&<button type="button" onClick={()=>{setRights(false);if(scope)forgetTextConsent(scope);reset()}}>{t('reviewRights')}</button>}
 {!profile&&(studio||share)&&<div className="mp3-share-edit-media"><h3>{t('optionalMedia')}</h3>{product.videoUrl&&<button type="button" disabled={busy||!allowed} onClick={()=>void useSavedVideo()}>{productVideoText(idioma,'use')}</button>}{share&&<><input type="file" aria-label={s('localFile')} accept="image/png,image/jpeg,image/webp,video/mp4,video/webm,video/quicktime" onChange={e=>{const f=e.target.files?.[0];setFile(f&&mediaAllowed(f)?f:null);setManualMedia(!!f&&mediaAllowed(f));setRights(f&&mediaAllowed(f)?false:savedText||profile);reset();if(f&&!mediaAllowed(f))setStatus(s('unavailable'));e.target.value=''}}/><small>{s('fileHelp')}</small></>}{studio&&<><div className="mp3-share-row">{(['recommend','offer','script','prompt'] as const).map(k=><button type="button" key={k} onClick={()=>{setCaption(studioTemplate(idioma,k,product.title));if(!savedText||manualMedia)setRights(false);reset()}}>{s(k)}</button>)}</div><div className="mp3-share-row"><select aria-label={s('art')} value={format} onChange={e=>setFormat(e.target.value)}><option value="square">1:1 · {s('square')}</option><option value="portrait">4:5</option><option value="vertical">9:16 · {s('vertical')}</option></select><button type="button" disabled={!allowed} onClick={art}>{s('saveArt')}</button></div></>}</div>}
 {file&&preview&&<div className="mp3-share-media">{file.type.startsWith('image/')?<img src={preview} alt={file.name}/>:<video src={preview} controls preload="metadata"/>}<div className="mp3-share-row"><a href={preview} download={file.name}>{s('download')}</a><button type="button" onClick={()=>{setFile(null);setManualMedia(false);setRights(savedText||profile);reset()}}>{s('cancel')}</button></div></div>}

 </details>
 {share&&<button type="button" className="mp3-share-advanced" disabled={busy} onClick={()=>{reset();setAdvanced(false)}}><ArrowLeft size={16}/>{q('title')}</button>}
 {!profile&&(!savedText||manualMedia)&&(!rights||manualMedia)&&<label className="mp3-share-rights"><input type="checkbox" checked={rights} onChange={e=>{const checked=e.target.checked;setRights(checked);if(scope&&!file&&caption===[product.title,product.price?`${product.price} · ${t('priceNote')}`:'',product.body||''].filter(Boolean).join('\n').slice(0,3000)){if(checked)rememberTextConsent(scope,signature);else forgetTextConsent(scope)}if(!checked)reset()}}/>{manualMedia?t('mediaRights'):t('reuseRights')}</label>}

 </>:<section className="mp3-share-queue" aria-label={t('prepared')}><small>{t('assisted')}</small>{prepared.filter(c=>available.includes(c)).map(c=>{let url:string|null=null;try{if(allowed&&!file)url=shareDestination(c,text,destination)}catch{};return <div key={c} className={`mp3-share-destination${c===nextChannel?' mp3-share-next':''}`}><Brand channel={c}/><div className="mp3-share-destination-name"><strong>{label(c)}</strong>{requested.includes(c)&&<small>{sent.includes(c)?t('sentToday'):t('openedToday')}</small>}</div>{c==='Feed'&&feedHref&&allowed&&!offer.active?<Link href={feedHref} prefetch={false} onClick={()=>{mark(c);complete()}}>{t(requested.includes(c)?'again':c===nextChannel?'continueNext':'openShort')}</Link>:url?<a href={url} target="_blank" rel="noopener noreferrer" onClick={()=>{mark(c);onAction?.('share',c)}}>{t(requested.includes(c)?'again':c===nextChannel?'continueNext':'openShort')} <ExternalLink size={13}/></a>:<button type="button" disabled={!allowed||busy} onClick={()=>void native(c)}>{t(requested.includes(c)?'again':c===nextChannel?'continueNext':'devicePicker')}</button>}{requested.includes(c)&&c!=='Feed'&&<button type="button" className="mp3-share-confirm" aria-pressed={sent.includes(c)} onClick={()=>confirmSent(c)}>{t(sent.includes(c)?'sentToday':'confirmSent')}</button>}{c==='Feed'&&feedHref?<small className="mp3-share-destination-note">{t('feedNote')}</small>:!url?<small className="mp3-share-destination-note">{c==='WhatsAppStatus'?t('statusNote'):c==='Stories'?t('storyNote'):t('pickerNote')}</small>:null}</div>})}</section>}
 {ready&&storyFile&&storyPreview&&!file&&<div className="mp3-share-media"><img src={storyPreview} alt={t('storyArt')}/><small>{t('storyArt')}</small><div className="mp3-share-row"><a href={storyPreview} download={storyFile.name}>{s('download')}</a></div></div>}
 {ready&&file&&preview&&<div className="mp3-share-row"><a href={preview} download={file.name}>{s('download')}</a></div>}
 {fallback&&<textarea ref={fallbackRef} readOnly value={fallback} aria-label={s('copy')} onFocus={e=>e.target.select()}/>}
 </div>
 <footer><small role="status" className="mp3-share-status">{status}</small>{quick?<><button type="button" className="mp3-share-primary" disabled={!allowed||busy} onClick={()=>void copy(text)}><ClipboardCopy size={16}/>{s('copy')}</button><div className="mp3-share-footer-actions"><button type="button" disabled={!allowed||busy} onClick={()=>void copy(destination)}><ClipboardCopy size={15}/>{s('copyLink')}</button></div></>:ready?<><button type="button" className="mp3-share-primary" onClick={complete}>{s('done')}</button><div className="mp3-share-footer-actions"><button type="button" onClick={reset}><ArrowLeft size={15}/>{s('back')}</button><button type="button" disabled={!allowed} onClick={()=>void copy(text)}><ClipboardCopy size={15}/>{s('copy')}</button><button type="button" disabled={!allowed} onClick={()=>void copy(destination)}>{s('copyLink')}</button></div></>:<>{share&&(quickUrl?<a className="mp3-share-primary mp3-share-quick" href={quickUrl} target="_blank" rel="noopener noreferrer" onClick={()=>{prepare();mark('WhatsApp',activeSelected);onAction?.('share','WhatsApp')}}>{t('quickShare')} ({activeSelected.length})</a>:<button type="button" className="mp3-share-primary" disabled={!allowed||busy||!activeSelected.length} onClick={()=>prepare(activeSelected,resume?.requested||[])}>{resume?t('resume'):t('quickShare')} ({activeSelected.length})</button>)}{share&&<small>{quickUrl?t('quickNote'):t('assisted')}</small>}<div className="mp3-share-footer-actions"><button type="button" disabled={!allowed} onClick={()=>void copy(text)}><ClipboardCopy size={15}/>{s('copy')}</button><button type="button" disabled={!allowed} onClick={()=>void copy(destination)}>{s('copyLink')}</button></div></>}</footer>
 </div></dialog>,document.body)
}

// B89: compact text-only entry point of the existing Share. It never imports a
// product, saves a gallery, rewrites a link, or claims that a message was sent.
const mp94PhotoCopy={
 share:['Compartilhar com imagem','Share with image','Compartir con imagen','Partager avec image','Mit Bild teilen','Condividi con immagine'],
 copy:['Copiar imagem','Copy image','Copiar imagen','Copier l’image','Bild kopieren','Copia immagine'],
 copied:['Imagem copiada. Cole no aplicativo e adicione a legenda.','Image copied. Paste it in the app and add the caption.','Imagen copiada. Pégala en la aplicación y añade el texto.','Image copiée. Collez-la dans l’application et ajoutez la légende.','Bild kopiert. In die App einfügen und Text ergänzen.','Immagine copiata. Incollala nell’app e aggiungi la didascalia.'],
 error:['Não foi possível copiar a imagem.','Could not copy the image.','No se pudo copiar la imagen.','Impossible de copier l’image.','Bild konnte nicht kopiert werden.','Impossibile copiare l’immagine.']
} as const;
export function MP3CompactTextShare({idioma,message,url,canShare:allowed,offerPhoto}:{idioma:Idioma;message:string;url:string;canShare:()=>boolean;offerPhoto?:{actor:string;postId:string;image:string}}){
 const [status,setStatus]=useState(''),[fallback,setFallback]=useState(false),[busy,setBusy]=useState(false)
 const lock=useRef(false)
 const s=(k:Parameters<typeof studioText>[1])=>studioText(idioma,k)
 const q=(k:Parameters<typeof b80Text>[1])=>b80Text(idioma,k)
 const t=(k:Parameters<typeof shareText>[1])=>shareText(idioma,k)
 const o=(k:Parameters<typeof offerShareText>[1])=>offerShareText(idioma,k)
 const copyLabel=quickText(idioma,'copyOffer')
 const photoLabel=(k:keyof typeof mp94PhotoCopy)=>mp94PhotoCopy[k][IDIOMAS.indexOf(idioma)]
 const photoActor=offerPhoto?.actor,photoId=offerPhoto?.postId,photoUrl=offerPhoto?.image,photoKey=photoActor&&photoId&&photoUrl?photoActor+':'+photoId+':'+photoUrl:''
 const [photo,setPhoto]=useState<{key:string;file:File}|null>(null)
 const file=photo?.key===photoKey?photo.file:null
 const canCopyPhoto=typeof navigator!=='undefined'&&typeof ClipboardItem!=='undefined'&&typeof navigator.clipboard?.write==='function'&&typeof createImageBitmap==='function'
 useEffect(()=>{
  if(!photoKey||!photoActor||!photoId||typeof navigator==='undefined')return;
  if(!canCopyPhoto&&!(typeof navigator.share==='function'&&typeof navigator.canShare==='function'))return;
  const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),8500);
  void (async()=>{try{const {data:{session}}=await supabase.auth.getSession();if(controller.signal.aborted||session?.user.id!==photoActor)return;
   const r=await fetch('/api/mp3/offer-group',{method:'POST',headers:{Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({op:'share_image',id:photoId}),signal:controller.signal,cache:'no-store'});
   if(!r.ok||r.headers.get('content-type')?.split(';')[0]!=='image/webp'||Number(r.headers.get('content-length'))>1048576){await r.body?.cancel().catch(()=>{});return}
   const blob=await r.blob();if(controller.signal.aborted||!blob.size||blob.size>1048576)return;setPhoto({key:photoKey,file:new File([blob],'oferta.webp',{type:'image/webp'})});
  }catch{/* Text and link remain available. The photo is optional. */}finally{clearTimeout(timer)}})();
  return()=>{controller.abort();clearTimeout(timer)};
 },[photoKey,photoActor,photoId,canCopyPhoto]);
 const nativePhoto=!!file&&typeof navigator!=='undefined'&&canNativeShare(navigator,{files:[file],text:message});
 async function copyPhoto(){if(!allowed()||!file||!canCopyPhoto||lock.current)return;lock.current=true;setBusy(true);try{
  const png=(async()=>{const bitmap=await createImageBitmap(file);try{if(bitmap.width*bitmap.height>2560000)throw Error('size');const c=document.createElement('canvas');c.width=bitmap.width;c.height=bitmap.height;const ctx=c.getContext('2d');if(!ctx)throw Error('canvas');ctx.drawImage(bitmap,0,0);return await new Promise<Blob>((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('image')),'image/png'))}finally{bitmap.close()}})();
  await navigator.clipboard.write([new ClipboardItem({'image/png':png})]);setStatus(photoLabel('copied'));
 }catch{setStatus(photoLabel('error'))}finally{lock.current=false;setBusy(false)}}
 async function copy(){if(!allowed())return;try{await navigator.clipboard.writeText(message);setStatus(s('copied'));setFallback(false)}catch{setFallback(true);setStatus(t('manual'))}}
 async function native(){if(!allowed()||lock.current)return;const data:ShareData=nativePhoto&&file?{text:message,files:[file]}:{text:message};if(!canNativeShare(navigator,data)){setFallback(true);setStatus(t('manual'));return}lock.current=true;setBusy(true);try{await navigator.share(data);setStatus(q('opened'))}catch(e){if(!(e instanceof Error&&e.name==='AbortError')){setFallback(true);setStatus(t('manual'))}}finally{lock.current=false;setBusy(false)}}
 return <div className="mp89-share-compact">
  <button type="button" className="mp89-primary" disabled={busy||!message} onClick={()=>void copy()}><ClipboardCopy size={17}/>{copyLabel}</button>
  <div className="mp89-destinations">{(['WhatsApp','Telegram','Facebook'] as const).map(c=>{const href=shareDestination(c,message,url);return href?<a key={c} href={href} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" onClick={e=>{if(busy||!allowed()){e.preventDefault();return}setStatus(c==='Facebook'?o('textOnly'):q('opened'))}}><Brand channel={c}/><span>{c}</span></a>:null})}</div>
  {typeof navigator!=='undefined'&&(nativePhoto||canNativeShare(navigator,{text:message}))&&<button type="button" className="mp89-quiet" disabled={busy||!message} onClick={()=>void native()}><Share2 size={16}/>{nativePhoto?photoLabel('share'):q('native')}</button>}
  {file&&canCopyPhoto&&<button type="button" className="mp89-quiet" disabled={busy} onClick={()=>void copyPhoto()}><Images size={16}/>{photoLabel('copy')}</button>}
  {fallback&&<textarea readOnly rows={4} value={message} aria-label={copyLabel} onFocus={e=>e.target.select()}/>}
  <small>{t('assisted')}</small>{status&&<small role="status">{status}</small>}
 </div>
}
