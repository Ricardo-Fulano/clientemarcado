'use client'
import MP3Share,{type ShareItem} from './MP3Share'
import type {Idioma} from '../lib/i18n-global/idiomas'
type Props={product:ShareItem;idioma:Idioma;studio:boolean;share:boolean;feedHref?:string;onClose:()=>void;onAction?:(kind:'copy'|'share',channel?:string)=>void}
export default function MP3Promotion(props:Props){return <MP3Share {...props} offerTools/>}
