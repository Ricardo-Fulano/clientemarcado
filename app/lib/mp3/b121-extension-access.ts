import 'server-only'
import {createClient} from '@supabase/supabase-js'
import {extrairBearer} from '../auth-bearer-servidor'
import {eligible} from './policy'
// Caller must already authenticate the bearer and obtain actor on the server.
export async function proExtensionEligible(header:string|null,actor:string):Promise<boolean>{
 const token=extrairBearer(header),url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 if(!token||!actor||!url||!key)return false;
 try{const c=createClient(url,key,{global:{headers:{Authorization:`Bearer ${token}`}},auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 const {data,error}=await c.from('perfis').select('user_id,plano_tipo,status_acesso,modalidade_acesso,primeiro_pagamento_confirmado').eq('user_id',actor).maybeSingle();
 return !error&&eligible(data,actor,'advanced');}catch{return false;}
}
