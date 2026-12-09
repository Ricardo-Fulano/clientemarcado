// B77.4: bounded MP4 container inspection. Not a full decoder or malware scan.
export const productVideoMax=3*1024*1024
export const productVideoSeconds=30
export function validProductVideo(b:Buffer):boolean {
 if(b.length<64||b.length>productVideoMax)return false
 let count=0
 type Box={type:string;start:number;end:number}
 function boxes(start:number,end:number):Box[]{const list:Box[]=[];while(start<end){if(++count>12000||end-start<8)throw Error('box');const size=b.readUInt32BE(start),type=b.toString('ascii',start+4,start+8);if(size<8||size>end-start)throw Error('size');list.push({type,start:start+8,end:start+size});start+=size}return list}
 const child=(x:Box,t:string)=>boxes(x.start,x.end).filter(y=>y.type===t)
 const one=(xs:Box[])=>{if(xs.length!==1)throw Error('missing');return xs[0]}
 function seconds(x:Box){const p=x.start;if(x.end-p<20)throw Error('time');const v=b[p];if(v===0){const scale=b.readUInt32BE(p+12);return scale?b.readUInt32BE(p+16)/scale:Infinity}if(v===1&&x.end-p>=32){const scale=b.readUInt32BE(p+20);return scale?Number(b.readBigUInt64BE(p+24))/scale:Infinity}throw Error('time')}
 try{const top=boxes(0,b.length);if(top[0]?.type!=='ftyp'||top.some(x=>!['ftyp','moov','mdat','free','skip','wide'].includes(x.type)))return false;const moov=one(top.filter(x=>x.type==='moov'));if(!top.some(x=>x.type==='mdat'&&x.end>x.start))return false;const dur=seconds(one(child(moov,'mvhd')));if(!(dur>0&&dur<=30.1))return false;let videos=0,audios=0;for(const track of child(moov,'trak')){const mdia=one(child(track,'mdia')),mdhd=one(child(mdia,'mdhd')),handler=one(child(mdia,'hdlr'));if(handler.end-handler.start<12)return false;const type=b.toString('ascii',handler.start+8,handler.start+12);const d=seconds(mdhd);if(!(d>0&&d<=30.1))return false;const stbl=one(child(one(child(mdia,'minf')),'stbl'));const stsd=one(child(stbl,'stsd'));if(stsd.end-stsd.start<8||b.readUInt32BE(stsd.start+4)!==1)return false;const entry=one(boxes(stsd.start+8,stsd.end));if(type==='vide'){videos++;if(entry.type!=='avc1'||entry.end-entry.start<78)return false;const w=b.readUInt16BE(entry.start+24),h=b.readUInt16BE(entry.start+26);if(w<2||h<2||Math.max(w,h)>720||Math.min(w,h)>720)return false}else if(type==='soun'){audios++;if(entry.type!=='mp4a')return false}else return false}return videos===1&&audios<=1}catch{return false}
}
