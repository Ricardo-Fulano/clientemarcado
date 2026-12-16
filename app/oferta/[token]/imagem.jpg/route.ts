import {servePreview} from '../../../lib/mp3/b130z8-server'
export const runtime='nodejs'
export const dynamic='force-dynamic'
type Context={params:Promise<{token:string}>}
export async function GET(_req:Request,{params}:Context){return servePreview((await params).token,true)}
export async function HEAD(_req:Request,{params}:Context){return servePreview((await params).token,true,true)}
