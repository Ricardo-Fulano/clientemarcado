import PainelSidebar from '../../components/PainelSidebar'
import MP3Explore from '../../components/MP3Explore'
import '../comunidades/communities.css'
import './explore.css'
export default function ExplorePage(){return <><PainelSidebar/><main className="psb-main"><MP3Explore clubsEnabled={process.env.MP3_COMMUNITIES_ENABLED==='true'&&process.env.MP3_B80DEF_ENABLED==='true'&&process.env.MP3_B80DEF_PUBLIC_ENABLED==='true'} offersEnabled={process.env.MP3_B80BC_ENABLED==='true'&&process.env.MP3_B80C_PUBLIC_ENABLED==='true'&&process.env.MP3_B80A_ENABLED==='true'&&!!process.env.MP3_B80A_ALLOWED_HOSTS?.trim()&&process.env.MP3_FEED_ENABLED==='true'&&process.env.MP3_EXPLORE_ENABLED==='true'}/></main></>}
