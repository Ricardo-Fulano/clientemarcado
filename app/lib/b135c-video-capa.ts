// B135C: new video covers only. Existing URLs are preserved, never deleted here.
export const CAPA_VIDEO_MAX_INPUT = 25 * 1024 * 1024
export const CAPA_VIDEO_MAX_OUTPUT = 3 * 1024 * 1024
export const CAPA_VIDEO_MAX_SECONDS = 15
export const CAPA_VIDEO_MAX_DIMENSION = 960

export type PerfilVideoCapa = {
  user_id: unknown; plano_tipo: unknown; status_acesso: unknown
  modalidade_acesso: unknown; primeiro_pagamento_confirmado: unknown
}

// Same verified lifecycle as the existing MP3 advanced entitlement, explicitly
// preserving the retired Equipe tier. Unknown plans and unpaid checkout fail closed.
export function permiteNovoVideoCapa(perfil: PerfilVideoCapa | null, userId: string): boolean {
  if (!perfil || !userId || perfil.user_id !== userId) return false
  if (perfil.plano_tipo !== 'essencial' && perfil.plano_tipo !== 'equipe') return false
  const mode = perfil.modalidade_acesso
  if (mode !== null && mode !== 'comercial' && mode !== 'parceria' && mode !== 'cortesia' && mode !== 'interno') return false
  const special = mode === 'parceria' || mode === 'cortesia' || mode === 'interno'
  const paid = perfil.primeiro_pagamento_confirmado === true
  if (perfil.status_acesso !== 'ativo' && !(perfil.status_acesso === 'em_atraso' && !special && paid)) return false
  return special || paid
}

export function exigePermissaoVideoCapa(antes: Record<string,unknown>, depois: Record<string,unknown>): boolean {
  // A change to an active video or new URL is restricted. Keeping the exact
  // existing reference, replacing it with an image or clearing it stays possible.
  const desktop = depois.banner_tipo === 'video' &&
    (antes.banner_tipo !== 'video' || (!!depois.banner_video_url && depois.banner_video_url !== antes.banner_video_url))
  const mobile = depois.topo_mobile_tipo === 'video' &&
    (antes.topo_mobile_tipo !== 'video' || (!!depois.topo_mobile_url && depois.topo_mobile_url !== antes.topo_mobile_url))
  return desktop || mobile
}
