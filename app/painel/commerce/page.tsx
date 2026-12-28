'use client'
import {useEffect,useState} from 'react'
import PainelSidebar from '../../components/PainelSidebar'
import MP3OfferGroup from '../../components/MP3OfferGroup'
import MP3PrivateOffer from '../../components/MP3PrivateOffer'
import {supabase} from '../../lib/supabase'
import {useIdiomaGlobal} from '../../components/IdiomaProviderGlobal'
import {shopsText} from '../../lib/mp3/b90-shops'
import '../comunidades/communities.css'
export default function Commerce(){const {idioma}=useIdiomaGlobal();const [actor,setActor]=useState(''),[failed,setFailed]=useState(false),[privateId,setPrivateId]=useState<string|null|undefined>(undefined)
 useEffect(()=>{const params=new URLSearchParams(location.search);setPrivateId(params.has('ofertaPrivada')?params.get('ofertaPrivada')||'':null);let active=true;void supabase.auth.getSession().then(({data,error})=>{if(active){setActor(data.session?.user.id||'');setFailed(!!error||!data.session)}}).catch(()=>{if(active)setFailed(true)});const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{if(active){setActor(session?.user.id||'');setFailed(!session)}});return()=>{active=false;subscription.unsubscribe()}},[])
 return <><PainelSidebar/><main className="psb-main"><div className="mp3-communities"><header className="mp3-header"><h1>{shopsText(idioma,'title')}</h1></header>{actor&&privateId!==undefined?(privateId===null?<MP3OfferGroup key={actor} actor={actor} locale={idioma}/>:<MP3PrivateOffer key={actor+':'+privateId} actor={actor} id={privateId} locale={idioma}/>):<p role="status">{shopsText(idioma,failed?'session':'loading')}</p>}</div></main></>}
