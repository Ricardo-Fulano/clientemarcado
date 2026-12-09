import 'server-only'
import sharp from 'sharp'
export async function normalizeSmartImage(raw:Buffer):Promise<Buffer>{
 if(raw.length<12||raw.length>5242880)throw Error('invalid')
 const source=sharp(raw,{limitInputPixels:16000000,failOn:'error'}),m=await source.metadata()
 const avif=m.format==='heif'&&raw.toString('ascii',4,8)==='ftyp'&&raw.toString('ascii',8,12)==='avif'
 if((!m.format||!['jpeg','png','webp'].includes(m.format))&&!avif)throw Error('invalid')
 if((m.pages??1)>1||!m.width||!m.height||m.width*m.height>16000000)throw Error('invalid')
 let output=await source.rotate().resize({width:1600,height:1600,fit:'inside',withoutEnlargement:true}).webp({quality:78}).toBuffer()
 if(output.length>1048576)output=await sharp(output).resize({width:1100,height:1100,fit:'inside',withoutEnlargement:true}).webp({quality:65}).toBuffer()
 if(output.length>1048576)throw Error('invalid')
 return output
}
