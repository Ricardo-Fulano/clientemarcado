import 'server-only'
import {NextResponse} from 'next/server'
import {timingSafeEqual} from 'node:crypto'
import {createClient} from '@supabase/supabase-js'
import {moduleEnabled} from '../../../lib/mp3/access-server'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export const maxDuration=30
const reply=(d:unknown,status=200)=>NextResponse.json(d,{status,headers:{'Cache-Control':'no-store'}})
export async function GET(req:Request){
 const secret=process.env.CRON_SECRET;if(!secret)return reply({ok:false},503)
 const a=Buffer.from(req.headers.get('authorization')||''),b=Buffer.from(`Bearer ${secret}`);if(a.length!==b.length||!timingSafeEqual(a,b))return reply({ok:false},401)
 if(process.env.MP3_B86_ENABLED!=='true'||process.env.MP3_B86_SCHEDULE_ENABLED!=='true'||!moduleEnabled('commerce')||!moduleEnabled('share')||!moduleEnabled('feed')||process.env.MP3_FEED_MEDIA_ENABLED!=='true'||process.env.MP3_B79_ENABLED!=='true')return reply({ok:true,enabled:false})
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return reply({ok:false},503)
 try{const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});const {data,error}=await client.rpc('mp86_run');if(error||!data||data.ok!==true)return reply({ok:false},503);return reply(data)}catch{return reply({ok:false},503)}
}
