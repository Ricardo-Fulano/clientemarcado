// Estado local de telemetria, nunca usado para autorizacao de acesso.
// A pagina publica informa o resultado da verificacao antes de habilitar seus rastreadores.
export type Modo52 = 'pendente' | 'visitante' | 'proprietario' | 'previa' | 'indisponivel'
let atual: { perfilId: string; caminho: string; modo: Modo52 } | null = null
export function definirModo52(perfilId: string, modo: Modo52) {
  if (typeof window !== 'undefined') atual = { perfilId, caminho: window.location.pathname, modo }
}
export function limparModo52(perfilId: string) {
  if (atual?.perfilId === perfilId) atual = null
}
export function bloquearEvento52(perfilId: string): boolean {
  if (typeof window === 'undefined') return false
  return !!atual && atual.perfilId === perfilId && atual.caminho === window.location.pathname && atual.modo !== 'visitante'
}
export function urlPublica52(slug: string): string {
  return 'https://minipage.pro/' + encodeURIComponent(slug.replace(/^@/, ''))
}
