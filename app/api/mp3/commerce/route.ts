import 'server-only'
import {communityPlan} from '../../../lib/mp3/b129-community-plan'
import {NextRequest,NextResponse} from 'next/server'
import {createClient} from '@supabase/supabase-js'
import {usuarioDoBearer} from '../../../lib/auth-bearer-servidor'
import {moduleEnabled} from '../../../lib/mp3/access-server'
import {validId} from '../../../lib/mp3/community-input'
import {shopeePilot,imageAllowed,persistAllowed,publishAllowed} from '../../../lib/mp3/providers/shopee-server'
import {shopeePrice,authorizedShopeeImage,type ShopeeDetails} from '../../../lib/mp3/providers/shopee-normalize'
import {approvedImage,remotePublicationAllowed} from '../../../lib/mp3/universal-policy'
import {podeUsarCatalogo} from '../../../lib/planos'
import {sharedEnabled,sharedHosts,sharedRefs,resolvedPath} from '../../../lib/mp3/b79h-path'
import {parseCommerceCommand} from '../../../lib/mp3/commerce-input'
import {catalogHosts} from '../../../lib/mp3/b80a-identity'
export const runtime='nodejs'
export const dynamic='force-dynamic'
const headers={'Cache-Control':'private, no-store, max-age=0','Vary':'Authorization','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}
const reply=(data:unknown,status=200)=>NextResponse.json(data,{headers,status})
const fail=(code:string,status:number)=>reply({ok:false,code},status)
async function run(req:NextRequest,op:string,payload:Record<string,unknown>,handoff?:string){
 if(!moduleEnabled('commerce'))return fail('unavailable',404)
 if((payload.community||payload.campaignItem)&&!moduleEnabled('communities'))return fail('unavailable',404)
 const user=await usuarioDoBearer(req.headers.get('Authorization'));if(!user)return fail('session',401)
 if(payload.community||payload.campaignItem){const plan=await communityPlan(req.headers.get('Authorization'),user.id);if(!plan.member||!plan.pro&&op!=='community'&&op!=='save')return fail('upgrade',403)}
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return fail('unavailable',503)
 try{const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});const {data,error}=op==='collectionBatch'?await client.rpc('mp3x_collection_batch',{p_actor:user.id,p_data:payload}):await client.rpc('mp3x_command',{p_actor:user.id,p_op:op,p_data:payload});if(error||!data||typeof data!=='object'){console.error('[mp3x] RPC',error?.code||'invalid_response');return fail('unavailable',503)}if(data.ok!==true){const statuses:Record<string,number>={denied:403,upgrade:403,invalid:400,duplicate:409,limit:429};const code=typeof data.code==='string'&&Object.hasOwn(statuses,data.code)?data.code:'denied';return fail(code,statuses[code])}if(op==='library'){
  if(handoff){data.links=(Array.isArray(data.links)?data.links:[]).filter((row:{id:string;state:string})=>row.id===handoff&&row.state==='active');if(!data.links.length)return fail('denied',403);const linked=data.links[0].catalog_item_id;data.catalog=(Array.isArray(data.catalog)?data.catalog:[]).filter((row:{id:string})=>row.id===linked);data.collections=[];}
  // Catalog destinations are sections, not product IDs. Read only for the authenticated owner.
  const profile=await client.from('perfis').select('plano_tipo').eq('user_id',user.id).maybeSingle();
  data.catalogAllowed=!profile.error&&podeUsarCatalogo(profile.data?.plano_tipo);
  data.catalogTargets=[];
  if(data.catalogAllowed&&!handoff){const cats=await client.from('pagina_catalogos').select('id,titulo,subtitulo,ativo').eq('user_id',user.id).order('ordem').limit(100);if(cats.error){data.catalogAllowed=false}else data.catalogTargets=(cats.data||[]).filter(c=>validId(c.id));}
  // RPC already validates ownership, pilot and plan. Enrich only the actor's own catalog, without changing stored links.
  const catalogIds=(Array.isArray(data.catalog)?data.catalog:[]).map((row:{id:string})=>row.id).filter(validId).slice(0,100)
  const {data:details}=catalogIds.length?await client.from('pagina_catalogo_itens').select('id,descricao_curta,descricao_completa,imagem_url,preco,preco_exibicao,preco_texto_personalizado').eq('user_id',user.id).in('id',catalogIds):{data:[]}
  const byId=new Map<string,{descricao_curta?:string|null;descricao_completa?:string|null;imagem_url?:string|null;preco?:number|string|null;preco_exibicao?:string|null;preco_texto_personalizado?:string|null}>((details||[]).map(row=>[row.id,row]));const origin=new URL(url).origin
  data.catalog=(Array.isArray(data.catalog)?data.catalog:[]).map((row:{id:string;titulo:string;destino_url:string})=>{const d=byId.get(row.id);let image:null|string=null;try{const im=new URL(d?.imagem_url||'');if(im.origin===origin&&im.protocol==='https:'&&im.pathname.startsWith('/storage/v1/object/public/')&&!im.search&&!im.hash)image=im.href}catch{};return {...row,body:(d?.descricao_curta||d?.descricao_completa||'').slice(0,2000),image,price:d?.preco_exibicao==='texto_personalizado'?d.preco_texto_personalizado||null:d?.preco_exibicao==='nao_mostrar'||d?.preco==null||!Number.isFinite(Number(d.preco))?null:new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(Number(d.preco))}})
  if(shopeePilot(user.id)&&persistAllowed()){
   const {data:raw,error:detailError}=await client.rpc('mp3k_details',{p_actor:user.id})
   if(!detailError&&Array.isArray(raw)){
    const products=new Map<string,{details:ShopeeDetails;customImage:boolean}>(raw.filter((x:{id:string})=>validId(x.id)&&(!handoff||x.id===handoff)).map((x:{id:string;details:ShopeeDetails;customImage:boolean})=>[x.id,x]))
    const paths=raw.filter((x:{id:string;customImage:boolean})=>x.customImage===true&&validId(x.id)&&(!handoff||x.id===handoff)).map((x:{id:string})=>`${user.id}/${x.id}.webp`)
    const signed=paths.length?await client.storage.from('mp3-commerce-pilot').createSignedUrls(paths,600):null
    const privateImages=new Map((signed?.data||[]).filter(x=>x.path&&x.signedUrl).map(x=>[x.path,x.signedUrl]))
    data.links=(Array.isArray(data.links)?data.links:[]).map((row:{id:string})=>{const p=products.get(row.id);if(!p)return row;const d=p.details,image=imageAllowed()?authorizedShopeeImage(d.image):null;return {...row,smart:{...d,image},image:privateImages.get(`${user.id}/${row.id}.webp`)||image,customImage:p.customImage===true,price:shopeePrice(d,'pt-BR'),publishImage:p.customImage?null:publishAllowed()?image:null}})
   }
  }
  const galleryEnabled=process.env.MP3_COMMERCE_GALLERY_ENABLED==='true';
  if(galleryEnabled){
   let galleryQuery=client.from('mp3v1_gallery').select('link_id,original_url,slots,remote_slots,remote_sources,price').eq('owner_id',user.id);if(handoff)galleryQuery=galleryQuery.eq('link_id',handoff);const rows=await galleryQuery.limit(handoff?1:200);
   if(rows.error)return fail('unavailable',503);
   type GalleryRow={link_id:string;original_url:string;slots:number[];remote_slots:number[];remote_sources:Record<string,string>;price:string|null};const map=new Map<string,GalleryRow>((rows.data||[]).map((x:GalleryRow)=>[x.link_id,x]));
   const refs=await sharedRefs(client,user.id,Array.from(map.keys()));
   const photoPath=(row:{id:string;original_url:string},slot:number,remote:boolean)=>resolvedPath(refs,{owner:user.id,link:row.id,slot,remote,original:row.original_url});
   // Sign cover only for the list; all selected gallery thumbnails use bounded signed URLs.
   const paths:string[]=[];for(const row of data.links||[]){const g=map.get(row.id);if(!g||g.original_url!==row.original_url)continue;for(const n of handoff?(g.slots||[]).slice(0,1):(g.slots||[])){const remote=g.remote_slots?.includes(n);if(remote&&(!remotePublicationAllowed(row.original_url)||!approvedImage(g.remote_sources?.[String(n)]||'',row.original_url,true)))continue;paths.push(photoPath(row,n,!!remote))}}
   const uniquePaths=[...new Set(paths)];const images=new Map<string,string>();for(let i=0;i<uniquePaths.length;i+=100){const signed=await client.storage.from('mp3-commerce-v1').createSignedUrls(uniquePaths.slice(i,i+100),600);for(const x of signed.data||[]){if(x.path&&x.signedUrl)images.set(x.path,x.signedUrl)}}
   data.links=(data.links||[]).map((row:{id:string;original_url:string;price?:string|null;image?:string|null;publishImage?:string|null})=>{const g=map.get(row.id);if(!g||g.original_url!==row.original_url)return row;const gallery=(g.slots||[]).map((slot:number)=>({slot,url:images.get(photoPath(row,slot,!!g.remote_slots?.includes(slot)))||null}));const cover=gallery[0]?.url||null;return {...row,gallery,manualPrice:g.price||null,price:g.price||row.price||null,image:cover||row.image||null,shareImage:cover||null,galleryCover:!!cover}})
  }
  const videoEnabled=galleryEnabled&&process.env.MP3_COMMERCE_VIDEO_ENABLED==='true';
  if(videoEnabled&&!handoff){const rows=await client.from('mp3v2_video_slots').select('link_id,original_url').eq('owner_id',user.id).eq('ready',true).limit(20);if(rows.error)return fail('unavailable',503);const active=new Map<string,string>((rows.data||[]).map(r=>[r.link_id,r.original_url]));const ids=(data.links||[]).filter((r:{id:string;original_url:string;state:string})=>r.state==='active'&&active.get(r.id)===r.original_url).map((r:{id:string})=>r.id);const paths=ids.map((id:string)=>`${user.id}/${id}.mp4`);const signed=paths.length?await client.storage.from('mp3-commerce-video').createSignedUrls(paths,600):{data:[]};const byPath=new Map((signed.data||[]).map(r=>[r.path,r.signedUrl]));data.links=(data.links||[]).map((r:{id:string})=>({...r,videoUrl:byPath.get(`${user.id}/${r.id}.mp4`)||null}));}
  const collectiveHosts=process.env.MP3_B80A_ENABLED==='true'?(process.env.MP3_B80A_ALLOWED_HOSTS||'').split(',').map(x=>x.trim().toLowerCase()).filter(x=>catalogHosts.some(h=>h===x)):[];
  data.tools={b87b:process.env.MP3_B87B_ENABLED==='true',curation:process.env.MP3_B87B_ENABLED==='true'&&user.id===process.env.MP3_B87B_ADMIN_ID,collectiveHosts,collective:collectiveHosts.length>0,shared:sharedEnabled()&&moduleEnabled('communities')&&galleryEnabled&&sharedHosts().length>0,b79:process.env.MP3_B79_ENABLED==='true',video:videoEnabled,gallery:galleryEnabled,feed:moduleEnabled('feed'),radar:moduleEnabled('radar'),studio:moduleEnabled('studio'),share:moduleEnabled('share'),target:moduleEnabled('share')&&process.env.MP3_SHARE_TARGET_ENABLED==='true'}
 }return reply(data)}catch{return fail('unavailable',503)}
}
export async function GET(req:NextRequest){const q=req.nextUrl.searchParams,mode=q.get('mode')||'library',community=q.get('community');if(mode==='availability'||mode==='library')return run(req,mode,{});const id=q.get('id');if(mode==='handoff'&&validId(id))return run(req,'library',{},id);if(mode==='community'&&validId(community))return run(req,mode,{community});return fail('invalid',400)}
export async function POST(req:NextRequest){if(!moduleEnabled('commerce'))return fail('unavailable',404);if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))return fail('invalid',415);try{const limit=16384,len=Number(req.headers.get('content-length')||0);if(!req.body||!Number.isFinite(len)||len>limit)return fail('invalid',400);const reader=req.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});let text='',size=0;try{while(true){const r=await reader.read();if(r.done)break;size+=r.value.byteLength;if(size>limit){await reader.cancel();return fail('invalid',400)}text+=decoder.decode(r.value,{stream:true})}text+=decoder.decode()}finally{reader.releaseLock()}const cmd=parseCommerceCommand(JSON.parse(text));if(!cmd)return fail('invalid',400);return run(req,cmd.op,cmd.data)}catch{return fail('invalid',400)}}
