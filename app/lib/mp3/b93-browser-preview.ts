export type BrowserPreviewResult={ok:boolean;code?:string;destination?:string;title?:string;price?:string;image?:string|null;terms?:unknown;indicators?:unknown}
export function requestBrowserPreview(source:string,signal:AbortSignal):Promise<BrowserPreviewResult>{
 return new Promise(resolve=>{
  if(signal.aborted||!(location.origin==='http://localhost:3010'||location.origin==='https://minipage.pro'&&location.pathname==='/painel/produtos')){resolve({ok:false,code:'unavailable'});return}
  const id=crypto.randomUUID();let done=false,acked=false,timer:ReturnType<typeof setTimeout>;
  const finish=(value:BrowserPreviewResult)=>{if(done)return;done=true;clearTimeout(timer);window.removeEventListener('message',listener);signal.removeEventListener('abort',abort);resolve(value)};
  const abort=()=>finish({ok:false,code:'cancelled'});
  const listener=(e:MessageEvent)=>{const m=e.data;if(e.source!==window||e.origin!==location.origin||m?.type!=='MP93_PREVIEW_RESULT'||m.id!==id)return;
   if(m.ack===true){if(acked)return;acked=true;clearTimeout(timer);timer=setTimeout(()=>finish({ok:false,code:'timeout'}),19000);return}
   if(!acked)return;finish(m.ok===true?{ok:true,destination:m.destination,title:m.title,price:m.price,image:m.image,terms:m.terms,indicators:m.indicators}:{ok:false,code:m.code||'not_found'});
  };
  timer=setTimeout(()=>finish({ok:false,code:'extension'}),1800);signal.addEventListener('abort',abort,{once:true});window.addEventListener('message',listener);
  window.postMessage({type:'MP93_PREVIEW',id,source},location.origin);
 });
}
