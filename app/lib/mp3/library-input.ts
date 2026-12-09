export const validFileId=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)
export function fileBytes(data:unknown,mime:unknown):Buffer|null{
 if(typeof data!=='string'||data.length>2796204||!data.length||data.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(data))return null
 const bytes=Buffer.from(data,'base64');if(bytes.length<8||bytes.length>2097152||bytes.toString('base64')!==data)return null
 if(mime==='application/pdf'&&bytes.subarray(0,5).toString('ascii')==='%PDF-'&&bytes.subarray(-1024).toString('latin1').includes('%%EOF'))return bytes
 if(mime==='image/png'&&bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&bytes.subarray(-12,-4).equals(Buffer.from([0,0,0,0,73,69,78,68])))return bytes
 if(mime==='image/jpeg'&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255&&bytes[bytes.length-2]===255&&bytes[bytes.length-1]===217)return bytes
 return null
}
