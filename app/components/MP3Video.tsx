'use client'
import {useState} from 'react'
import {Play,ExternalLink} from 'lucide-react'
import {videoLink,videoEmbed} from '../lib/mp3/video-link'
import {evolutionText} from '../lib/mp3/evolution-copy'
export default function MP3Video({url,locale}:{url:string;locale:unknown}){
 const [playing,setPlaying]=useState(false),link=videoLink(url),embed=videoEmbed(url),t=(k:Parameters<typeof evolutionText>[1])=>evolutionText(locale,k)
 if(!link||!embed)return null
 return <div className="mp3-video"><div className="mp3-video-frame">{playing?<iframe title={t('watch')} src={embed} referrerPolicy="strict-origin-when-cross-origin" allow="encrypted-media; fullscreen; picture-in-picture" allowFullScreen sandbox="allow-scripts allow-same-origin allow-presentation" loading="lazy"/>:<button type="button" onClick={()=>setPlaying(true)}><span className="mp3-play"><Play size={28}/></span><strong>{t('watch')}</strong><small>{link.includes('youtube.com')?'YouTube':'Vimeo'}</small></button>}</div>{!playing&&<small>{t('privacy')}</small>}<a href={link} target="_blank" rel="noopener noreferrer nofollow"><ExternalLink size={14}/>{t('external')}</a></div>
}
