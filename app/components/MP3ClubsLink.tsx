'use client'
import Link from 'next/link'
import {useIdiomaGlobal} from './IdiomaProviderGlobal'
import {readyText} from '../lib/mp3/b80def-copy'
export default function MP3ClubsLink(){const {idioma}=useIdiomaGlobal();return <div className="mp3-communities" style={{minHeight:0,paddingBlock:12}}><Link href="/explorar/comunidades">{readyText(idioma,'clubs')} ↗</Link></div>}
