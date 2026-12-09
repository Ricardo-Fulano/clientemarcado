import 'server-only'
import {NextResponse} from 'next/server'
import {createClient} from '@supabase/supabase-js'
import sharp from 'sharp'
import {usuarioDoBearer} from '../../../lib/auth-bearer-servidor'
import {moduleEnabled} from '../../../lib/mp3/access-server'
import {lerJsonLimitado,criarLimitadorConcorrencia} from '../../../lib/preview-link-limite'
import {parseFeedCommand} from '../../../lib/mp3/feed-input'
import {imageBytes,imageLimit,mediaId} from '../../../lib/mp3/feed-media-input'
import {b79Enabled,coverAllowed,coverPath,coverHash,validCoverBytes} from '../../../lib/mp3/b79-cover'
import {resolvedCoverPath,feedReadPath} from '../../../lib/mp3/b79h-path'
import {approvedImage,remotePublicationAllowed} from '../../../lib/mp3/universal-policy'
export const runtime='nodejs'
export const dynamic='force-dynamic'
const headers={'Cache-Control':'private, no-store, max-age=0','Vary':'Authorization','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; sandbox"}
const reply=(d:unknown,status=200)=>NextResponse.json(d,{status,headers})
const fail=(code:string,status:number)=>reply({ok:false,code},status)
const slots=criarLimitadorConcorrencia(3)
export async function POST(req:Request){
 if(!moduleEnabled('feed')||process.env.MP3_FEED_MEDIA_ENABLED!=='true')return fail('unavailable',404)
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))return fail('invalid',415)
 const release=slots.tentar();if(!release)return fail('limit',429)
 try{
  const user=await usuarioDoBearer(req.headers.get('Authorization'));if(!user)return fail('session',401)
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return fail('unavailable',503)
  const d=await lerJsonLimitado(req,2810000,15000);if(!d)return fail('invalid',400)
  const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}}),storage=client.storage.from('mp3-feed-pilot')
  async function rpc(op:string,args:Record<string,unknown>={}){const {data,error}=await client.rpc(b79Enabled()?'mp3f_b79_media_command':'mp3f_media_command',{p_actor:user!.id,p_op:op,p_data:args});if(error||!data||data.ok!==true)throw Error(data?.code||'unavailable');return data}
  if(d.op==='options'){const r=await rpc('options');if(!moduleEnabled('commerce')){r.commercial=false;r.items=[]}else if(b79Enabled()&&Array.isArray(r.items)){r.items=r.items.map((p:{id:string;title:string;marketplace:string;cover:boolean;coverOriginal:string;coverRemoteSource:string|null;coverRemote:boolean;body?:string;price?:string|null})=>({id:p.id,title:p.title,marketplace:p.marketplace,body:typeof p.body==='string'&&!/(https?:\/\/|www\.|[\w.%+-]+@[\w.-]+\.[a-z]{2,}|[\x00-\x08\x0b\x0c\x0e-\x1f\x7f])/i.test(p.body)?p.body.slice(0,1500):'',price:typeof p.price==='string'?p.price.slice(0,60):null,cover:r.image===true&&process.env.MP3_COMMERCE_GALLERY_ENABLED==='true'&&p.cover===true&&(!p.coverRemote||remotePublicationAllowed(p.coverOriginal)&&approvedImage(p.coverRemoteSource||'',p.coverOriginal,true))}))}return reply(r)}
  if(d.op==='readImage'&&mediaId(d.id)){const m=await rpc('readImage',{id:d.id});if(b79Enabled()&&m.cover){
   if(!moduleEnabled('commerce')||process.env.MP3_COMMERCE_GALLERY_ENABLED!=='true'||!coverAllowed(m.cover)||typeof m.cover.sha256!=='string')throw Error('denied');
   const mediaPath=feedReadPath(m.cover);const object=await client.storage.from('mp3-commerce-v1').download(mediaPath);if(object.error||!object.data||object.data.size>307200)throw Error('unavailable');
   const bytes=Buffer.from(await object.data.arrayBuffer());if(!validCoverBytes(bytes)||coverHash(bytes)!==m.cover.sha256)throw Error('denied');
   const second=await rpc('recheckCover',{id:d.id});if(!coverAllowed(second.cover)||coverPath(second.cover)!==coverPath(m.cover)||second.cover.sha256!==m.cover.sha256||second.cover.original!==m.cover.original||second.cover.source!==m.cover.source||feedReadPath(second.cover)!==mediaPath)throw Error('denied');
   return new Response(new Uint8Array(bytes),{headers:{...headers,'Content-Type':'image/webp','Content-Disposition':'inline'}})
  }if(!mediaId(m.id))throw Error('unavailable');const {data,error}=await storage.download(m.id);if(error||!data||data.size!==m.bytes||data.size>imageLimit)throw Error('unavailable');const second=await rpc('readImage',{id:d.id});if(second.id!==m.id)throw Error('denied');return new Response(await data.arrayBuffer(),{headers:{...headers,'Content-Type':'image/jpeg','Content-Disposition':'inline'}})}
  if(d.op!=='create'||d.community!=null)return fail('invalid',400)
  const cmd=parseFeedCommand(d);if(!cmd)return fail('invalid',400)
  const product=d.productId??null;if(product!==null&&(!moduleEnabled('commerce')||!mediaId(product)||d.productConsent!==true))return fail('invalid',400)
  let cover:unknown=null,hash:string|null=null;
  if(d.useCover===true){
   if(!b79Enabled()||process.env.MP3_COMMERCE_GALLERY_ENABLED!=='true'||!product||d.image!=null||d.productConsent!==true)return fail('invalid',400);
   const source=await rpc('coverSource',{productId:product});if(!coverAllowed(source.cover))throw Error('denied');
   const obj=await client.storage.from('mp3-commerce-v1').download(await resolvedCoverPath(client,source.cover));if(obj.error||!obj.data||obj.data.size>307200)throw Error('unavailable');
   const bytes=Buffer.from(await obj.data.arrayBuffer());if(!validCoverBytes(bytes))throw Error('invalid');cover=source.cover;hash=coverHash(bytes);
  }
  let mid:string|null=null
  if(d.image!=null){if(d.rights!==true)return fail('invalid',400);const raw=imageBytes(d.image);if(!raw)return fail('invalid',400)
   const opt=await rpc('options');if(!opt.image)throw Error('denied');let jpeg:Buffer
   try{const source=sharp(raw,{limitInputPixels:16000000,failOn:'error'});const meta=await source.metadata();if(!meta.format||!['jpeg','png','webp'].includes(meta.format)||(meta.pages??1)>1||!meta.width||!meta.height||meta.width*meta.height>16000000)return fail('invalid',400);jpeg=await source.rotate().resize({width:1400,height:1400,fit:'inside',withoutEnlargement:true}).flatten({background:'#ffffff'}).jpeg({quality:76}).toBuffer();if(jpeg.length>imageLimit)jpeg=await sharp(jpeg).resize({width:1000,height:1000,fit:'inside',withoutEnlargement:true}).jpeg({quality:65}).toBuffer()}catch{return fail('invalid',400)}
   if(jpeg.length>imageLimit)return fail('invalid',400);const m=await rpc('reserve',{bytes:jpeg.length,rights:true});const reservedId:unknown=m.id;if(!mediaId(reservedId))throw Error('unavailable');mid=reservedId
   const {error}=await storage.upload(reservedId,jpeg,{contentType:'image/jpeg',upsert:false});if(error){/* reservation retained for manual reconciliation; no unsafe deletion on ambiguous response */throw Error('unavailable')}
  }
  // If RPC outcome is ambiguous, retain the reservation/object. Never delete a possibly committed attachment.
  return reply(await rpc('create',{...cmd.data,mediaId:mid,productId:product,productConsent:d.productConsent===true,...(hash?{cover,coverHash:hash,coverConsent:true}:{})}))
 }catch(e){const code=e instanceof Error?e.message:'unavailable';return fail(['denied','limit','invalid','unavailable'].includes(code)?code:'unavailable',code==='limit'?429:code==='invalid'?400:code==='denied'?403:503)}finally{release()}
}
