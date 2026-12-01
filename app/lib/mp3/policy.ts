// B56: pure policy for NEW modules only. Never use legacy normalizarPlano here.
export const modules = ['communities','commerce','share','studio','radar','explore','connect','feed'] as const
export type Module = typeof modules[number]
export type Capability = 'publicRead'|'social'|'member'|'admin'|'commercial'|'advanced'
export type Profile = { user_id: string; plano_tipo: unknown; status_acesso: unknown; modalidade_acesso: unknown; primeiro_pagamento_confirmado: unknown }
const paid = ['minipage','agenda','loja','essencial']
const known = ['free',...paid]
const allowed: Record<Module, readonly Capability[]> = {communities:['member','admin'],commerce:['commercial'],share:['commercial'],studio:['commercial','advanced'],radar:['commercial','advanced'],explore:['publicRead','social'],connect:['social'],feed:['publicRead','social']}
export function eligible(profile: Profile|null, userId: string, capability: Capability): boolean {
 if (!profile || !userId || profile.user_id !== userId || typeof profile.plano_tipo !== 'string' || !known.includes(profile.plano_tipo)) return false
 const mode = profile.modalidade_acesso
 if (mode !== null && !['comercial','parceria','cortesia','interno'].includes(String(mode))) return false
 const plan = profile.plano_tipo
 const special = mode === 'parceria' || mode === 'cortesia' || mode === 'interno'
 const status = profile.status_acesso
 // Existing lifecycle keeps the paid plan during verified renewal arrears until downgrade.
 if (status !== 'ativo' && !(status === 'em_atraso' && !special && profile.primeiro_pagamento_confirmado === true && paid.includes(plan))) return false
 if (plan !== 'free' && !special && profile.primeiro_pagamento_confirmado !== true) return false
 if (capability === 'social') return true
 if (capability === 'member') return paid.includes(plan)
 if (capability === 'commercial') return plan === 'loja' || plan === 'essencial'
 if (capability === 'advanced' || capability === 'admin') return plan === 'essencial'
 return false
}
export function capabilityMatches(module: Module, capability: Capability): boolean { return allowed[module]?.includes(capability) === true }
