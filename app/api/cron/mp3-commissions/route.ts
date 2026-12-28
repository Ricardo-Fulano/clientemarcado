import 'server-only'
import {NextResponse} from 'next/server'
import {timingSafeEqual} from 'node:crypto'
import {createClient} from '@supabase/supabase-js'
import {moduleEnabled} from '../../../lib/mp3/access-server'
import {autoReferenceEnabled,runReferenceJob} from '../../../lib/mp3/b1364-auto-server'

export const runtime='nodejs'
export const dynamic='force-dynamic'
export const maxDuration=30
const reply=(d:unknown,status=200)=>NextResponse.json(d,{status,headers:{'Cache-Control':'no-store'}})

// Independent, optional scheduler. A dedicated server-only secret isolates it from existing cron jobs.
export async function GET(req:Request){
 const secret=process.env.MP3_B1364_CRON_SECRET
 if(!secret||secret.length<32)return reply({ok:false},503)
 const a=Buffer.from(req.headers.get('authorization')||''),b=Buffer.from('Bearer '+secret)
 if(a.length!==b.length||!timingSafeEqual(a,b))return reply({ok:false},401)
 if(!moduleEnabled('commerce')||!autoReferenceEnabled())return reply({ok:true,enabled:false})
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY
 if(!url||!key)return reply({ok:false},503)
 try{
  const c=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
  const result=await runReferenceJob(c)
  return reply({ok:result!=='unavailable',enabled:result!=='disabled',result},result==='unavailable'?503:200)
 }catch{return reply({ok:false},503)}
}
