// B79G: bounded client-side queue. No media persistence; server rechecks every read.
export function createMediaQueue(max=2){
 let active=0;const waiting:Array<()=>void>=[]
 function next(){while(active<max&&waiting.length)waiting.shift()?.()}
 function run<T>(signal:AbortSignal,job:()=>Promise<T>):Promise<T>{
  return new Promise<T>((resolve,reject)=>{
   const abort=()=>{const i=waiting.indexOf(start);if(i>=0){waiting.splice(i,1);reject(new DOMException('Aborted','AbortError'))}}
   const start=()=>{signal.removeEventListener('abort',abort);if(signal.aborted){reject(new DOMException('Aborted','AbortError'));return}active++;void Promise.resolve().then(()=>{if(signal.aborted)throw new DOMException('Aborted','AbortError');return job()}).then(resolve,reject).finally(()=>{active--;next()})}
   if(signal.aborted){reject(new DOMException('Aborted','AbortError'));return}
   signal.addEventListener('abort',abort,{once:true});waiting.push(start);next()
  })
 }
 return {run}
}
export const feedMediaQueue=createMediaQueue(2)
