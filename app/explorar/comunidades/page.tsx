import type {Metadata} from 'next'
import {notFound} from 'next/navigation'
import MP3PublicClubs from '../../components/MP3PublicClubs'
import '../../painel/comunidades/communities.css'
export const dynamic='force-dynamic'
export const metadata:Metadata={robots:{index:false,follow:false},referrer:'no-referrer'}
export default async function Clubs({searchParams}:{searchParams:Promise<{id?:string|string[]}>}){
 if(process.env.MP3_COMMUNITIES_ENABLED!=='true'||process.env.MP3_B80DEF_ENABLED!=='true'||process.env.MP3_B80DEF_PUBLIC_ENABLED!=='true')notFound()
 const {id}=await searchParams;if(id!==undefined&&(typeof id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)))notFound()
 return <main><MP3PublicClubs clubId={typeof id==='string'?id:null}/></main>
}
