'use client'
import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import {Lock,Copy,Link2,ArrowLeft} from 'lucide-react'
import {supabase} from '../lib/supabase'
import {IDIOMAS,normalizarIdioma} from '../lib/i18n-global/idiomas'
import {offerPriceLabel} from '../lib/mp3/b94-offer-price'
import {b136Uuid} from '../lib/mp3/b136-scope'
import type {B136PrivateView} from '../lib/mp3/b136-scope'

const copy={
 back:['Voltar às comunidades','Back to communities','Volver a comunidades','Retour aux communautés','Zurück zu Communitys','Torna alle community'],
 private:['Oferta exclusiva da comunidade','Community-exclusive deal','Oferta exclusiva de la comunidad','Offre exclusive de la communauté','Exklusives Community-Angebot','Offerta esclusiva della community'],
 loading:['Carregando oferta…','Loading deal…','Cargando oferta…','Chargement de l’offre…','Angebot wird geladen…','Caricamento offerta…'],
 denied:['Oferta indisponível ou acesso não autorizado.','Deal unavailable or access not authorized.','Oferta no disponible o acceso no autorizado.','Offre indisponible ou accès non autorisé.','Angebot nicht verfügbar oder Zugriff nicht erlaubt.','Offerta non disponibile o accesso non autorizzato.'],
 generate:['Gerar meu link','Generate my link','Generar mi enlace','Générer mon lien','Meinen Link erstellen','Genera il mio link'],
 copy:['Copiar oferta','Copy deal','Copiar oferta','Copier l’offre','Angebot kopieren','Copia offerta'],
 copied:['Oferta copiada com seu link.','Deal copied with your link.','Oferta copiada con tu enlace.','Offre copiée avec votre lien.','Angebot mit deinem Link kopiert.','Offerta copiata con il tuo link.'],
 generated:['Seu link está pronto.','Your link is ready.','Tu enlace está listo.','Votre lien est prêt.','Dein Link ist fertig.','Il tuo link è pronto.'],
 noGenerate:['A geração de links depende do acesso comercial da sua conta.','Link generation depends on your account’s commercial access.','La generación de enlaces depende de tu acceso comercial.','La génération dépend de votre accès commercial.','Die Linkerstellung hängt von deinem kommerziellen Zugang ab.','La generazione dipende dal tuo accesso commerciale.'],
 reference:['Configure sua conta de afiliado em Produtos.','Configure your affiliate account in Products.','Configura tu cuenta de afiliado en Productos.','Configurez votre compte affilié dans Produits.','Richte dein Partnerkonto unter Produkte ein.','Configura il tuo account affiliato in Prodotti.'],
 configure:['Configurar conta','Configure account','Configurar cuenta','Configurer le compte','Konto einrichten','Configura account'],
 destination:['Não foi possível gerar o link com os dados desta oferta. Peça ao mentor uma nova captura.','A link cannot be generated from this deal. Ask your mentor for a new capture.','No se pudo generar el enlace. Pide al mentor una nueva captura.','Lien impossible à générer. Demandez une nouvelle capture au mentor.','Link nicht erstellbar. Bitte deinen Mentor um eine neue Erfassung.','Impossibile generare il link. Chiedi una nuova acquisizione al mentor.'],
 retry:['Não foi possível concluir. Tente novamente.','Could not finish. Try again.','No se pudo completar. Inténtalo de nuevo.','Impossible de terminer. Réessayez.','Nicht abgeschlossen. Versuche es erneut.','Impossibile completare. Riprova.'],
 from:['A partir de','From','Desde','À partir de','Ab','A partire da'],
 coupon:['Preço com cupom','Coupon price','Precio con cupón','Prix avec coupon','Preis mit Gutschein','Prezzo con coupon'],
 reported:['Preço divulgado pelo mentor','Price reported by the mentor','Precio anunciado por el mentor','Prix annoncé par le mentor','Vom Mentor angegebener Preis','Prezzo indicato dal mentor']
} as const
type CopyKey=keyof typeof copy
async function request(actor:string,id:string,op:'read'|'generate',signal?:AbortSignal){
 const {data:{session}}=await supabase.auth.getSession()
 if(!session||session.user.id!==actor)throw Error('session')
 const r=await fetch('/api/mp3/mentor-offers',{method:'POST',headers:{Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({id,op}),cache:'no-store',signal})
 const d=await r.json();if(!r.ok||d?.ok!==true)throw Error(typeof d?.code==='string'?d.code:'unavailable')
 return d
}
export default function MP3PrivateOffer({actor,id,locale}:{actor:string;id:string;locale:unknown}){
 const lang=normalizarIdioma(locale),i=IDIOMAS.indexOf(lang)
 const t=(key:CopyKey)=>copy[key][i]||copy[key][0]
 const [offer,setOffer]=useState<B136PrivateView|null>(null),[canGenerate,setCanGenerate]=useState(false),[loading,setLoading]=useState(true)
 const [own,setOwn]=useState(''),[status,setStatus]=useState<CopyKey|null>(null),[busy,setBusy]=useState(false)
 const mounted=useRef(false),lock=useRef(false)
 useEffect(()=>{
  mounted.current=true
  const controller=new AbortController()
  setOffer(null);setOwn('');setCanGenerate(false);setStatus(null);setLoading(true)
  if(!b136Uuid(id)){setStatus('denied');setLoading(false);return()=>{mounted.current=false;controller.abort()}}
  void request(actor,id,'read',controller.signal).then(d=>{
   if(!mounted.current||controller.signal.aborted)return
   if(!d.offer||d.offer.id!==id.toLowerCase()||!b136Uuid(d.offer.community_id))throw Error('denied')
   setOffer(d.offer);setCanGenerate(d.canGenerate===true)
  }).catch(()=>{if(mounted.current&&!controller.signal.aborted)setStatus('denied')}).finally(()=>{if(mounted.current&&!controller.signal.aborted)setLoading(false)})
  return()=>{mounted.current=false;controller.abort()}
 },[actor,id])
 const value=offer?(offer.price==null&&offer.price_min!=null?t('from')+' '+offerPriceLabel({price:offer.price_min},lang):offerPriceLabel(offer,lang)):''
 const coupon=offer?.couponPrice!=null?offerPriceLabel({price:offer.couponPrice},lang):''
 async function generate(andCopy:boolean){
  if(!offer||!canGenerate||lock.current)return
  lock.current=true;setBusy(true);setStatus(null)
  try{
   // Always revalidate membership/entitlement and rebuild from the current user's reference.
   const d=await request(actor,id,'generate')
   if(!mounted.current)return
   if(typeof d.url!=='string'||!d.url.startsWith('https://')||d.url.length>2048)throw Error('unavailable')
   setOwn(d.url)
   if(andCopy){await navigator.clipboard.writeText([offer.title,value,coupon?t('coupon')+': '+coupon:'',d.url].filter(Boolean).join('\n\n'));if(mounted.current)setStatus('copied')}
   else setStatus('generated')
  }catch(e){
   if(!mounted.current)return
   setOwn('')
   const code=e instanceof Error?e.message:''
   setStatus(code==='reference_required'?'reference':code==='destination_unavailable'?'destination':code==='denied'?'denied':'retry')
   if(code==='denied'){setOffer(null);setCanGenerate(false)}
  }finally{lock.current=false;if(mounted.current)setBusy(false)}
 }
 return <section className="mp3-item" style={{maxWidth:600,margin:'0 auto',display:'grid',gap:12,padding:18}}>
  <Link href="/painel/comunidades" className="mp3-meta"><ArrowLeft size={15}/>{t('back')}</Link>
  <small style={{display:'flex',alignItems:'center',gap:6,color:'#C9FA45'}}><Lock size={14}/>{t('private')}</small>
  {loading?<p role="status">{t('loading')}</p>:offer?<><h2>{offer.title}</h2>
   {offer.image&&<img src={offer.image} alt="" referrerPolicy="no-referrer" onError={e=>{e.currentTarget.hidden=true}} style={{maxWidth:'100%',width:280,aspectRatio:'1',objectFit:'contain',borderRadius:12}}/>}
   <small>{offer.market==='shopee'?'Shopee':'Mercado Livre'}</small>
   {offer.previous!=null&&<s>{offerPriceLabel({price:offer.previous},lang)}</s>}
   <strong style={{fontSize:24,color:'#C9FA45'}}>{value}</strong>
   {coupon&&<small>{t('coupon')}: <strong>{coupon}</strong></small>}
   <small>{t('reported')}</small>
   {canGenerate?<><button className="mp3-primary" type="button" disabled={busy} onClick={()=>void generate(false)}><Link2 size={17}/>{t('generate')}</button>
    {own&&<button className="mp3-primary" type="button" disabled={busy} onClick={()=>void generate(true)}><Copy size={17}/>{t('copy')}</button>}</>:<p>{t('noGenerate')}</p>}
   {status==='reference'&&<a href="/painel/produtos">{t('configure')} ↗</a>}
  </>:null}
  {status&&<p role="status">{t(status)}</p>}
 </section>
}
