import type {Metadata} from 'next'
import {notFound} from 'next/navigation'
import {moduleEnabled} from '../../../lib/mp3/access-server'
import ImportPanel from './ImportPanel'
export const dynamic='force-dynamic'
export const metadata:Metadata={manifest:'/painel/commerce/importar/manifest.webmanifest',robots:{index:false,follow:false},referrer:'no-referrer'}
export default function ImportPage(){if(!moduleEnabled('commerce')||!moduleEnabled('share')||process.env.MP3_SHARE_TARGET_ENABLED!=='true')notFound();return <ImportPanel/>}
