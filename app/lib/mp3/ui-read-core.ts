// B79G: only explicitly allowed UI reads, not authorization decisions or mutations.
export const uiReadSpecs={
 notifications:{path:'/api/notificacoes',ttl:20000,post:false},
 smart:{path:'/api/mp3/smart-import',ttl:20000,post:false},
 feed:{path:'/api/mp3/feed',ttl:20000,post:true},
 explore:{path:'/api/mp3/explore',ttl:20000,post:true},
 commerce:{path:'/api/mp3/commerce?mode=availability',ttl:20000,post:false},
 communities:{path:'/api/mp3/communities?mode=availability',ttl:20000,post:false},
 affiliate:{path:'/api/afiliado/me',ttl:20000,post:false},
 team:{path:'/api/equipe/meu-vinculo',ttl:0,post:false},
} as const
export type UiReadKind=keyof typeof uiReadSpecs
type Entry={promise:Promise<Response>;expires:number;pending:boolean}
export function createUiReader(request:typeof fetch=(...args)=>fetch(...args),now=()=>Date.now()){
 let token:string|null|undefined=undefined,epoch=0
 const entries=new Map<UiReadKind,Entry>()
 const versions=new Map<UiReadKind,number>()
 function session(next:string|null){if(token!==next){token=next;epoch++;entries.clear()}}
 function invalidate(kind?:UiReadKind){if(kind){versions.set(kind,(versions.get(kind)||0)+1);entries.delete(kind)}else{epoch++;entries.clear();versions.clear()}}
 async function read(kind:UiReadKind,bearer:string):Promise<Response>{
  if(!bearer||token===null||(token!==undefined&&token!==bearer))throw Error('session');if(token===undefined)session(bearer)
  const spec=uiReadSpecs[kind];if(!spec)throw Error('invalid read')
  const version=epoch,revision=versions.get(kind)||0;const current=now();for(const [k,v] of entries)if(!v.pending&&v.expires<=current)entries.delete(k)
  let entry=entries.get(kind)
  if(!entry){
   const item:Entry={promise:Promise.resolve(null as unknown as Response),pending:true,expires:0}
   item.promise=(async()=>{
    try{
     const res=await request(spec.path,{method:spec.post?'POST':'GET',headers:{Authorization:'Bearer '+bearer,...(spec.post?{'Content-Type':'application/json'}:{})},...(spec.post?{body:JSON.stringify({op:'availability'})}:{}),cache:'no-store'});
     const content=await res.text();const copy=new Response(content||null,{status:res.status,statusText:res.statusText,headers:{'Content-Type':res.headers.get('content-type')||'application/json'}})
     let valid=false;try{const json=JSON.parse(content);valid=!!json&&typeof json==='object'&&json.ok!==false}catch{}
     if(entries.get(kind)===item){item.pending=false;item.expires=now()+spec.ttl;if(!res.ok||!valid||!spec.ttl)entries.delete(kind)}
     return copy
    }catch(e){if(entries.get(kind)===item)entries.delete(kind);throw e}
   })();entries.set(kind,item);entry=item
  }
  const response=await entry.promise
  if(token!==bearer||epoch!==version||(versions.get(kind)||0)!==revision)throw Error('session')
  return response.clone()
 }
 return {read,session,invalidate}
}
