'use client'
import PainelSidebar from '../../../components/PainelSidebar'
import MP3Commerce from '../../../components/MP3Commerce'
import {useIdiomaGlobal} from '../../../components/IdiomaProviderGlobal'
import {studioText} from '../../../lib/mp3/studio-copy'
import '../../comunidades/communities.css'
export default function ImportPanel(){const {idioma}=useIdiomaGlobal();return <><PainelSidebar/><main className="psb-main"><div className="mp3-communities"><header className="mp3-header"><h1>{studioText(idioma,'import')}</h1></header><MP3Commerce importTarget/></div></main></>}
