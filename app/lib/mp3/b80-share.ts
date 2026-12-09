// Browser-only media reuse: accept only existing signed URLs from our storage.
export type SavedMediaKind='photo'|'video'
const specs={photo:{bucket:'mp3-commerce-v1',type:'image/webp',name:'minipage-foto.webp',max:307200},video:{bucket:'mp3-commerce-video',type:'video/mp4',name:'minipage-video.mp4',max:3*1024*1024}} as const
export function savedMediaSpec(kind:SavedMediaKind){return specs[kind]}
export function isSavedMediaUrl(raw:string,kind:SavedMediaKind,project:string){
 try{const u=new URL(raw),p=new URL(project),s=specs[kind];return u.protocol==='https:'&&p.protocol==='https:'&&u.origin===p.origin&&!u.username&&!u.password&&!u.hash&&u.pathname.startsWith('/storage/v1/object/sign/'+s.bucket+'/')&&u.searchParams.getAll('token').length===1&&!!u.searchParams.get('token')&&Array.from(u.searchParams.keys()).every(k=>k==='token')&&u.pathname.toLowerCase().endsWith(kind==='photo'?'.webp':'.mp4')}catch{return false}
}
export async function readSavedMedia(raw:string,kind:SavedMediaKind,project:string,signal:AbortSignal):Promise<File>{
 if(!isSavedMediaUrl(raw,kind,project))throw Error('media');const s=specs[kind];
 const r=await fetch(raw,{signal,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store'});
 if(!r.ok||r.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase()!==s.type||Number(r.headers.get('content-length'))>s.max||!r.body){await r.body?.cancel().catch(()=>{});throw Error('media')}
 const reader=r.body.getReader(),chunks:Uint8Array<ArrayBuffer>[]= [];let total=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>s.max)throw Error('media');chunks.push(new Uint8Array(value))}if(!total||signal.aborted)throw Error('media');return new File(chunks,s.name,{type:s.type})}catch(e){await reader.cancel().catch(()=>{});throw e}finally{reader.releaseLock()}
}
export function canNativeShare(nav:Pick<Navigator,'share'|'canShare'>,data:ShareData){try{return typeof nav.share==='function'&&(!data.files?.length||typeof nav.canShare==='function')&&(!nav.canShare||nav.canShare(data))}catch{return false}}
