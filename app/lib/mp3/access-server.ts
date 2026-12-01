import 'server-only'
import { createClient } from '@supabase/supabase-js'
import { extrairBearer, usuarioDoBearer } from '../auth-bearer-servidor'
import { capabilityMatches, eligible, type Capability, type Module } from './policy'
const flags: Record<Module,string> = {communities:'MP3_COMMUNITIES_ENABLED',commerce:'MP3_COMMERCE_ENABLED',share:'MP3_SHARE_ENABLED',studio:'MP3_STUDIO_ENABLED',radar:'MP3_RADAR_ENABLED',explore:'MP3_EXPLORE_ENABLED',connect:'MP3_CONNECT_ENABLED',feed:'MP3_FEED_ENABLED'}
export function moduleEnabled(module: Module): boolean {return !!flags[module] && process.env[flags[module]] === 'true'}
// Capability preflight only. Does NOT authorize a resource, publication or community.
// B58+ must add resource-specific RLS and ownership/membership checks before any data is returned.
export async function capabilityPreflight(header: string|null, module: Module, capability: Capability): Promise<{userId:string}|null> {
 if (!moduleEnabled(module) || !capabilityMatches(module,capability) || capability === 'publicRead') return null
 const token = extrairBearer(header)
 const user = await usuarioDoBearer(header)
 const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
 if (!token || !user || !url || !key) return null
 try {
  const client = createClient(url,key,{global:{headers:{Authorization:`Bearer ${token}`}},auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
  const {data,error} = await client.from('perfis').select('user_id,plano_tipo,status_acesso,modalidade_acesso,primeiro_pagamento_confirmado').eq('user_id',user.id).maybeSingle()
  return !error && eligible(data,user.id,capability) ? {userId:user.id} : null
 } catch { return null }
}
// No community objects exist in B56. Fail closed until B58 implements real scoped checks.
export async function authorizeCommunityResource(): Promise<null> { return null }
