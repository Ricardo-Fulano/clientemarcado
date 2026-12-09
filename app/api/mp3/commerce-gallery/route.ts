import 'server-only'
import {NextResponse} from 'next/server'
import {createClient} from '@supabase/supabase-js'
import sharp from 'sharp'
import {createHash} from 'node:crypto'
import {usuarioDoBearer} from '../../../lib/auth-bearer-servidor'
import {moduleEnabled} from '../../../lib/mp3/access-server'
import {sharedRefs,resolvedPath,refKey,sharedEnabled} from '../../../lib/mp3/b79h-path'
import {validId} from '../../../lib/mp3/community-input'
import {lerJsonLimitado,criarLimitadorConcorrencia} from '../../../lib/preview-link-limite'
import {normalizeSmartImage} from '../../../lib/mp3/providers/smart-image'
import {approvedImage,verifyImageProof,remotePublicationAllowed} from '../../../lib/mp3/universal-policy'
import {criarFetchSeguro} from '../../../lib/seguranca/fetch-seguro'
import {validarUrlExterna} from '../../../lib/seguranca/url-externa'
export const runtime='nodejs'
export const dynamic='force-dynamic'
const slots=criarLimitadorConcorrencia(2)
const reply=(d:unknown,status=200)=>NextResponse.json(d,{status,headers:{'Cache-Control':'private, no-store','Vary':'Authorization','X-Content-Type-Options':'nosniff'}})
const fail=(code:string,status=400)=>{console.warn('[mp3 gallery]',{stage:'response',code,status});return reply({ok:false,code},status)}
export async function POST(req:Request){
 if(!moduleEnabled('commerce')||process.env.MP3_COMMERCE_GALLERY_ENABLED!=='true')return fail('unavailable',404)
 const user=await usuarioDoBearer(req.headers.get('authorization'));if(!user)return fail('session',401)
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))return fail('invalid',415)
 const release=slots.tentar();if(!release)return fail('limit',429)
 try{
 const b=await lerJsonLimitado(req,7100000,15000);if(!b||!validId(b.id))return fail('invalid')
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return fail('unavailable',503)
 const c=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}}),bucket=c.storage.from('mp3-commerce-v1')
 const {data:a,error:ae}=await c.rpc('mp3x_command',{p_actor:user.id,p_op:'availability',p_data:{}});if(ae||!a?.available||!a?.commercial){console.warn('[mp3 gallery]',{stage:'availability',code:ae?.code||'denied'});return fail('denied',403)}
 // mp3x_links intentionally denies direct grants, including service_role. The owner-scoped RPC is the authorized read path.
 const {data:owned,error:pe}=await c.rpc('mp3x_command',{p_actor:user.id,p_op:'library',p_data:{}});
 if(pe||owned?.ok!==true||!Array.isArray(owned.links)){console.warn('[mp3 gallery]',{stage:'owner_library',code:pe?.code||'denied'});return fail('denied',403)}
 const p=(owned.links as {id:string;original_url:string;state:string}[]).find(x=>x.id===b.id&&x.state==='active'&&typeof x.original_url==='string');
 if(!p){console.warn('[mp3 gallery]',{stage:'owner_product',code:'denied'});return fail('denied',403)}
 const refs=await sharedRefs(c,user.id,[p.id]);
 const readPath=(n:number,remote=false)=>resolvedPath(refs,{owner:user.id,link:p.id,slot:n,remote,original:p.original_url});
 const path=(n:number,remote=false)=>`${user.id}/${p.id}/${remote?'remote':'local'}-${n}.webp`
 async function rpc(op:string,args:Record<string,unknown>={}){const {data,error}=await c.rpc('mp3v1_gallery_command',{p_actor:user!.id,p_id:p!.id,p_url:p!.original_url,p_op:op,...args});if(error||!data?.ok){console.warn('[mp3 gallery]',{stage:'rpc',op,code:error?.code||data?.code||'unavailable'});throw Error(data?.code||'unavailable')}}
 if(b.op==='order'&&Array.isArray(b.slots)&&b.slots.length<=8&&b.slots.every((n:unknown)=>Number.isInteger(n)&&Number(n)>=1&&Number(n)<=8)){await rpc('order',{p_slots:b.slots});return reply({ok:true})}
 if(b.op==='price'&&(b.price===null||typeof b.price==='string'&&b.price.trim().length>=1&&b.price.length<=60&&!/[\u0000-\u001f\u007f]/.test(b.price))){await rpc('price',{p_price:typeof b.price==='string'?b.price.trim():null});return reply({ok:true})}
 if(b.op==='catalogCopy'&&b.rights===true&&validId(b.catalog)){
  const cat=await c.from('pagina_catalogos').select('id').eq('id',b.catalog).eq('user_id',user.id).maybeSingle();if(cat.error||!cat.data)return fail('denied',403)
  const g=await c.from('mp3v1_gallery').select('slots,remote_slots,remote_sources').eq('link_id',p.id).eq('owner_id',user.id).eq('original_url',p.original_url).maybeSingle();const ns=(g.data?.slots||[]) as number[];if(g.error||!ns.length||ns.length>8||!ns.every(n=>Number.isInteger(n)&&n>=1&&n<=8))return fail('invalid');const selected=b.all===true?ns:ns.slice(0,1);
  const result:string[]=[];for(const n of selected){const remote=g.data?.remote_slots?.includes(n)===true;if(remote&&(!remotePublicationAllowed(p.original_url)||!approvedImage(g.data?.remote_sources?.[String(n)]||'',p.original_url,true)))return fail('denied',403);}
  await rpc('reserve',{p_slot:selected[0]});
  for(const n of selected){const remote=g.data?.remote_slots?.includes(n)===true;const src=await bucket.download(readPath(n,remote));if(src.error||!src.data||src.data.size>307200)return fail('unavailable',503);
   const bytes=Buffer.from(await src.data.arrayBuffer()),hash=createHash('sha256').update(bytes).digest('hex').slice(0,24),storage=c.storage.from('fotos'),dest=`catalogo/${user.id}-mp3v1-${p.id}-${hash}.webp`;
   const prior=await storage.download(dest);if(prior.data){if(prior.data.size!==bytes.length||!Buffer.from(await prior.data.arrayBuffer()).equals(bytes))return fail('unavailable',503)}else{const up=await storage.upload(dest,bytes,{contentType:'image/webp',upsert:false,cacheControl:'3600'});if(up.error){const old=await storage.download(dest);if(old.error||!old.data||old.data.size!==bytes.length||!Buffer.from(await old.data.arrayBuffer()).equals(bytes))return fail('unavailable',503)}}result.push(storage.getPublicUrl(dest).data.publicUrl)}
  return reply({ok:true,image:result[0],images:[...new Set(result)]})
 }
 const product=p;
 async function writeImage(b:Record<string,unknown>){
 if((b.op!=='upload'&&b.op!=='remote')||b.rights!==true||typeof b.slot!=='number'||!Number.isInteger(b.slot)||b.slot<1||b.slot>8)return fail('invalid')
 const slot=Number(b.slot);let raw:Buffer;let existingLocal=false
 if(b.op==='upload'){
  if(typeof b.image!=='string'||b.image.length>6990512||b.image.length%4||!/^[A-Za-z0-9+/]+={0,2}$/.test(b.image))return fail('invalid')
  raw=Buffer.from(b.image,'base64');if(raw.toString('base64')!==b.image||raw.length>5242880)return fail('invalid')
  const g=await c.from('mp3v1_gallery').select('slots,remote_slots').eq('link_id',product.id).eq('owner_id',user!.id).eq('original_url',product.original_url).maybeSingle();
  existingLocal=!refs.has(refKey(product.id,slot))&&!g.error&&g.data?.slots?.includes(slot)===true&&!g.data?.remote_slots?.includes(slot);
  if(!existingLocal)await rpc('reserve',{p_slot:slot})
 }else{
  if(typeof b.image!=='string'||!verifyImageProof(b.proof,user!.id,product.original_url,b.image))return fail('denied',403)
  await rpc('reserve',{p_slot:slot})
  const safe=criarFetchSeguro({validarUrl:s=>{const r=validarUrlExterna(s);if(!r.ok)return r;if(!approvedImage(s,product.original_url,true)||s!==b.image)return {ok:false,motivo:'host'};return r}})
  const r=await safe(b.image,{imagens:true,maxBytes:5242880,timeoutMs:6000,maxRedirecionamentos:0,headers:{Accept:'image/jpeg,image/png,image/webp,image/avif'}});if(!r.ok||!r.bytes)return fail('unavailable',503);raw=await r.bytes()
 }
 let output:Buffer;try{const normalized=await normalizeSmartImage(raw);output=await sharp(normalized).resize({width:1200,height:1200,fit:'inside',withoutEnlargement:true}).webp({quality:73}).toBuffer();if(output.length>307200)output=await sharp(output).resize({width:900,height:900,fit:'inside',withoutEnlargement:true}).webp({quality:58}).toBuffer();if(output.length>307200)return fail('invalid')}catch{console.warn('[mp3 gallery]',{stage:'normalize',code:'invalid'});return fail('invalid')}
 // Local retries with exactly the same normalized image do not consume another upload reservation.
 if(b.op==='upload'&&existingLocal){
  const prior=await bucket.download(path(slot));if(!prior.error&&prior.data&&prior.data.size===output.length&&Buffer.from(await prior.data.arrayBuffer()).equals(output))return reply({ok:true,reused:true});
  await rpc('reserve',{p_slot:slot})
 }
 const up=await bucket.upload(path(slot,b.op==='remote'),output,{contentType:'image/webp',upsert:true,cacheControl:'0'});if(up.error){console.warn('[mp3 gallery]',{stage:'storage_upload',code:up.error.name||'unavailable'});return fail('unavailable',503)}
 const recorded=await c.rpc('mp79h_record',{p_actor:user!.id,p_id:product.id,p_url:product.original_url,p_slot:slot,p_remote:b.op==='remote',p_source:b.op==='remote'?b.image:null});if(recorded.error&&!sharedEnabled()&&!refs.has(refKey(product.id,slot))&&['PGRST202','42883'].includes(recorded.error.code)){await rpc('record',{p_slot:slot,p_remote:b.op==='remote',p_source:b.op==='remote'?b.image:null})}else if(recorded.error||recorded.data?.ok!==true)throw Error(recorded.data?.code||'unavailable');return reply({ok:true})
 }
 if(b.op==='batch'){
  // One authenticated owner context, at most two distinct slots, sequential writes. Never retry partial batches automatically.
  if(!Array.isArray(b.items)||b.items.length<1||b.items.length>2||Buffer.byteLength(JSON.stringify(b),'utf8')>3800000)return fail('invalid');
  const items=b.items as unknown[];const seen=new Set<number>();
  for(const x of items){if(!x||typeof x!=='object'||Array.isArray(x))return fail('invalid');const item=x as Record<string,unknown>;if((item.op!=='upload'&&item.op!=='remote')||item.rights!==true||typeof item.slot!=='number'||!Number.isInteger(item.slot)||item.slot<1||item.slot>8||seen.has(item.slot))return fail('invalid');seen.add(item.slot)}
  const started=Date.now();let completed=0;
  try{for(const x of items){const response=await writeImage(x as Record<string,unknown>);if(!response.ok)return response;completed++}return reply({ok:true,completed})}finally{if(process.env.NODE_ENV==='development')console.info('[mp3 gallery batch]',{completed,total:items.length,ms:Date.now()-started})}
 }
 return await writeImage(b);
 }catch(e){const code=e instanceof Error?e.message:'unavailable';console.warn('[mp3 gallery]',{stage:'request',code:['limit','invalid','denied'].includes(code)?code:'unavailable'});return fail(['limit','invalid','denied'].includes(code)?code:'unavailable',code==='limit'?429:code==='invalid'?400:code==='denied'?403:503)}finally{release()}
}
