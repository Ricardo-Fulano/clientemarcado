import type {Metadata} from 'next'
import {notFound} from 'next/navigation'
import MP3Explore from '../../components/MP3Explore'
import '../../painel/comunidades/communities.css'
import '../../painel/explorar/explore.css'
export const dynamic='force-dynamic'
export const metadata:Metadata={robots:{index:false,follow:false}}
export default function PublicExplore(){if(process.env.MP3_EXPLORE_ENABLED!=='true'||process.env.MP3_EXPLORE_PUBLIC_ENABLED!=='true')notFound();return <main><MP3Explore clubsEnabled={process.env.MP3_COMMUNITIES_ENABLED==='true'&&process.env.MP3_B80DEF_ENABLED==='true'&&process.env.MP3_B80DEF_PUBLIC_ENABLED==='true'} publicPage offersEnabled={process.env.MP3_B80BC_ENABLED==='true'&&process.env.MP3_B80C_PUBLIC_ENABLED==='true'&&process.env.MP3_B80A_ENABLED==='true'&&!!process.env.MP3_B80A_ALLOWED_HOSTS?.trim()&&process.env.MP3_FEED_ENABLED==='true'&&process.env.MP3_EXPLORE_ENABLED==='true'}/></main>}
