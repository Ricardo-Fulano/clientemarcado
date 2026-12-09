'use client'
import {supabase} from '../supabase'
import {createUiReader,type UiReadKind} from './ui-read-core'
const reader=createUiReader()
let listening=false
export function readUi(kind:UiReadKind,token:string){
 if(!listening){listening=true;supabase.auth.onAuthStateChange((_event,session)=>reader.session(session?.access_token||null))}
 return reader.read(kind,token)
}
export const invalidateUiRead=reader.invalidate
