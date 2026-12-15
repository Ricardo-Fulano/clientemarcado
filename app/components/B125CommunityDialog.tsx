'use client'
import {useEffect,useId,useRef,type ReactNode} from 'react'
import {X} from 'lucide-react'
export default function B125CommunityDialog({title,closeLabel,busy,onClose,children}:{title:string;closeLabel:string;busy:boolean;onClose:()=>void;children:ReactNode}){
 const ref=useRef<HTMLDialogElement>(null),id=useId()
 useEffect(()=>{const el=ref.current;if(!el)return;el.showModal();return()=>{if(el.open)el.close()}},[])
 return <dialog ref={ref} className="b125-dialog" aria-labelledby={id} onCancel={e=>{e.preventDefault();if(!busy)onClose()}}><div className="b125-dialog-head"><h2 id={id}>{title}</h2><button type="button" aria-label={closeLabel} disabled={busy} onClick={onClose}><X size={22}/></button></div>{children}</dialog>
}
