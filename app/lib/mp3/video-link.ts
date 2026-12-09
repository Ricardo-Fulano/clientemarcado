// Only canonical, provider-controlled public video URLs; no server-side fetch.
export function videoLink(value:unknown):string|null {
 if(typeof value!=='string'||value.length>300||/[\s\\]/.test(value))return null
 try {const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password||u.port)return null
 const h=u.hostname.toLowerCase();let id:string|null=null
 if(h==='youtu.be'&&/^\/[A-Za-z0-9_-]{11}$/.test(u.pathname))id=u.pathname.slice(1)
 if(['youtube.com','www.youtube.com','m.youtube.com'].includes(h)){
 if(u.pathname==='/watch'&&u.searchParams.getAll('v').length===1)id=u.searchParams.get('v')
 else if(/^\/(shorts|live)\/[A-Za-z0-9_-]{11}$/.test(u.pathname))id=u.pathname.split('/')[2]}
 if(id&&/^[A-Za-z0-9_-]{11}$/.test(id))return 'https://www.youtube.com/watch?v='+id
 if(['vimeo.com','www.vimeo.com'].includes(h)&&/^\/[0-9]{1,12}$/.test(u.pathname)&&!u.search&&!u.hash)return 'https://vimeo.com'+u.pathname
 return null}catch{return null}
}
export function videoEmbed(value:unknown):string|null {const url=videoLink(value);if(!url)return null;return url.startsWith('https://www.youtube.com/')?'https://www.youtube-nocookie.com/embed/'+url.slice(-11):'https://player.vimeo.com/video/'+url.split('/').pop()}
